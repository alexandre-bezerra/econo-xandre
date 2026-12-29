from __future__ import annotations

import logging
from datetime import date, datetime, timedelta, timezone
from typing import Any

import httpx
import numpy as np
import pandas as pd
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.models import MacroSeriesPoint
from app.db import sqlite_write_lock

logger = logging.getLogger(__name__)

# Curated catalog of key Brazilian macro series (BCB SGS)
BCB_PRESETS: dict[str, dict[str, Any]] = {
    "selic_diaria": {"code": 11, "name": "Taxa Selic Diária (% a.d.)", "freq": "D"},
    "cdi_diario": {"code": 12, "name": "Taxa CDI Diária (% a.d.)", "freq": "D"},
    "selic_meta": {"code": 432, "name": "Taxa Selic Meta (% a.a.)", "freq": "D"},
    "ipca_mensal": {"code": 433, "name": "IPCA Mensal (%)", "freq": "M"},
    "igpm_mensal": {"code": 189, "name": "IGP-M Mensal (%)", "freq": "M"},
    "ptax_venda": {"code": 1, "name": "Dólar PTAX Venda (BRL/USD)", "freq": "D"},
    "ibc_br": {"code": 24363, "name": "IBC-Br Dessazonalizado", "freq": "M"},
}


def _parse_bcb_date(d_str: str) -> str:
    # BCB returns dd/MM/yyyy
    dt = datetime.strptime(d_str.strip(), "%d/%m/%Y")
    return dt.strftime("%Y-%m-%d")


def _synthetic_macro_fallback(series_code: int, start_date: str, end_date: str) -> pd.DataFrame:
    """Deterministic fallback when offline so local analytics & tests never crash."""
    start = pd.to_datetime(start_date)
    end = pd.to_datetime(end_date)
    if series_code in (433, 189, 24363):  # Monthly
        dates = pd.date_range(start=start, end=end, freq="MS")
        if series_code == 433:  # IPCA ~0.42%/mo
            vals = np.full(len(dates), 0.42)
        elif series_code == 189:  # IGP-M ~0.48%/mo
            vals = np.full(len(dates), 0.48)
        else:
            vals = np.linspace(140.0, 152.0, len(dates))
    else:  # Business daily
        dates = pd.bdate_range(start=start, end=end)
        if series_code in (11, 12):  # Daily CDI/Selic % a.d. (~10.75% a.a.)
            daily_pct = ((1.0 + 0.1075) ** (1.0 / 252.0) - 1.0) * 100.0
            vals = np.full(len(dates), round(daily_pct, 6))
        elif series_code == 432:
            vals = np.full(len(dates), 10.75)
        elif series_code == 1:
            vals = np.full(len(dates), 5.50)
        else:
            vals = np.full(len(dates), 1.0)
    return pd.DataFrame({"date": [d.strftime("%Y-%m-%d") for d in dates], "value": vals})


def fetch_bcb_sgs(
    db: Session,
    series_code: int,
    start_date: str | None = None,
    end_date: str | None = None,
    series_name: str = "",
    force_refresh: bool = False,
    allow_fallback: bool = True,
) -> dict[str, Any]:
    """Fetch BCB SGS time series with SQLite TTL cache (12h) and graceful offline fallback."""
    end_dt = date.fromisoformat(end_date) if end_date else date.today()
    start_dt = date.fromisoformat(start_date) if start_date else (end_dt - timedelta(days=365 * 5))
    code_str = str(series_code)

    # Check cache first
    if not force_refresh:
        rows = db.execute(
            select(MacroSeriesPoint)
            .where(
                MacroSeriesPoint.source == "bcb_sgs",
                MacroSeriesPoint.series_code == code_str,
                MacroSeriesPoint.ref_date >= start_dt.isoformat(),
                MacroSeriesPoint.ref_date <= end_dt.isoformat(),
            )
            .order_by(MacroSeriesPoint.ref_date.asc())
        ).scalars().all()
        if rows:
            latest_fetch = max(r.fetched_at for r in rows)
            if latest_fetch.tzinfo is None:
                latest_fetch = latest_fetch.replace(tzinfo=timezone.utc)
            if (datetime.now(timezone.utc) - latest_fetch) < timedelta(hours=12):
                return {
                    "source": "bcb_sgs",
                    "series_code": series_code,
                    "series_name": series_name or rows[0].series_name or f"BCB SGS {series_code}",
                    "cached": True,
                    "is_fallback": False,
                    "points": [{"date": r.ref_date, "value": r.value} for r in rows],
                }

    # Live fetch from BCB API (chunked to respect BCB 10-year window limit on daily series)
    points: list[dict[str, Any]] = []
    is_fallback = False
    try:
        chunks: list[tuple[date, date]] = []
        cursor = start_dt
        while cursor <= end_dt:
            chunk_end = min(end_dt, cursor + timedelta(days=365 * 5))
            chunks.append((cursor, chunk_end))
            cursor = chunk_end + timedelta(days=1)

        with httpx.Client(timeout=15.0, follow_redirects=True) as client:
            for c_start, c_end in chunks:
                url = (
                    f"https://api.bcb.gov.br/dados/serie/bcdata.sgs.{series_code}/dados"
                    f"?formato=json&dataInicial={c_start.strftime('%d/%m/%Y')}&dataFinal={c_end.strftime('%d/%m/%Y')}"
                )
                resp = client.get(url, headers={"Accept": "application/json", "User-Agent": "eco_workbench/2.0"})
                resp.raise_for_status()
                raw = resp.json()
                if isinstance(raw, list):
                    for item in raw:
                        if "data" in item and "valor" in item and item["valor"] not in (None, ""):
                            points.append(
                                {
                                    "date": _parse_bcb_date(item["data"]),
                                    "value": float(str(item["valor"]).replace(",", ".")),
                                }
                            )
    except Exception as exc:
        logger.warning("BCB SGS %s fetch failed (%s); attempting cache/fallback.", series_code, exc)
        # Try stale cache first
        rows = db.execute(
            select(MacroSeriesPoint)
            .where(
                MacroSeriesPoint.source == "bcb_sgs",
                MacroSeriesPoint.series_code == code_str,
                MacroSeriesPoint.ref_date >= start_dt.isoformat(),
                MacroSeriesPoint.ref_date <= end_dt.isoformat(),
            )
            .order_by(MacroSeriesPoint.ref_date.asc())
        ).scalars().all()
        if rows:
            return {
                "source": "bcb_sgs",
                "series_code": series_code,
                "series_name": series_name or rows[0].series_name or f"BCB SGS {series_code}",
                "cached": True,
                "is_fallback": False,
                "points": [{"date": r.ref_date, "value": r.value} for r in rows],
            }
        if allow_fallback:
            df_fb = _synthetic_macro_fallback(series_code, start_dt.isoformat(), end_dt.isoformat())
            points = df_fb.to_dict(orient="records")
            is_fallback = True
        else:
            raise

    # Deduplicate and sort
    dedup = {p["date"]: p["value"] for p in points}
    sorted_points = [{"date": d, "value": dedup[d]} for d in sorted(dedup.keys())]

    if sorted_points and not is_fallback:
        now = datetime.now(timezone.utc)
        existing_map = {
            r.ref_date: r
            for r in db.execute(
                select(MacroSeriesPoint).where(
                    MacroSeriesPoint.source == "bcb_sgs",
                    MacroSeriesPoint.series_code == code_str,
                    MacroSeriesPoint.ref_date >= sorted_points[0]["date"],
                    MacroSeriesPoint.ref_date <= sorted_points[-1]["date"],
                )
            ).scalars().all()
        }
        with sqlite_write_lock:
            for p in sorted_points:
                row = existing_map.get(p["date"])
                if row:
                    row.value = p["value"]
                    row.fetched_at = now
                else:
                    db.add(
                        MacroSeriesPoint(
                            source="bcb_sgs",
                            series_code=code_str,
                            series_name=series_name or f"BCB SGS {series_code}",
                            ref_date=p["date"],
                            value=p["value"],
                            fetched_at=now,
                        )
                    )
            db.commit()

    return {
        "source": "bcb_sgs",
        "series_code": series_code,
        "series_name": series_name or f"BCB SGS {series_code}",
        "cached": False,
        "is_fallback": is_fallback,
        "points": sorted_points,
    }


def fetch_ibge_sidra(
    table_code: str = "1737",
    variable: str = "63",
    territorial_level: str = "1",
    ibge_territory_code: str = "all",
    period: str = "last 36",
) -> dict[str, Any]:
    """Fetch IBGE SIDRA JSON API directly (default: Table 1737 IPCA monthly %)."""
    period_path = period.replace(" ", "%20")
    url = (
        f"https://apisidra.ibge.gov.br/values/t/{table_code}"
        f"/n{territorial_level}/{ibge_territory_code}"
        f"/v/{variable}/p/{period_path}"
    )
    try:
        with httpx.Client(timeout=15.0, follow_redirects=True) as client:
            resp = client.get(url, headers={"Accept": "application/json", "User-Agent": "eco_workbench/2.0"})
            resp.raise_for_status()
            rows = resp.json()
        if not isinstance(rows, list) or len(rows) < 2:
            return {"source": "ibge_sidra", "table": table_code, "points": [], "is_fallback": False}

        header = rows[0]
        points = []
        for item in rows[1:]:
            val_raw = item.get("V")
            period_code = str(item.get("D3C") or item.get("D2C") or "")
            period_label = str(item.get("D3N") or item.get("D2N") or period_code)
            try:
                val = float(str(val_raw).replace(",", "."))
            except (TypeError, ValueError):
                continue
            # Convert YYYYMM -> YYYY-MM-01 if applicable
            iso_date = f"{period_code[:4]}-{period_code[4:6]}-01" if len(period_code) == 6 and period_code.isdigit() else period_code
            points.append({"date": iso_date, "label": period_label, "value": val})
        return {
            "source": "ibge_sidra",
            "table": table_code,
            "variable": variable,
            "header": header,
            "is_fallback": False,
            "points": points,
        }
    except Exception as exc:
        logger.warning("IBGE SIDRA t/%s failed: %s", table_code, exc)
        return {
            "source": "ibge_sidra",
            "table": table_code,
            "variable": variable,
            "error": str(exc),
            "is_fallback": True,
            "points": [],
        }
