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

# 22 Live-verified Brazilian Macro Series (BCB SGS) grouped by category
BCB_PRESETS: dict[str, dict[str, Any]] = {
    # Juros & Política Monetária
    "selic_meta": {"code": 432, "name": "Taxa Selic Meta (% a.a.)", "category": "Juros & Monetária", "freq": "D", "unit": "% a.a.", "chart": "step"},
    "selic_diaria": {"code": 11, "name": "Taxa Selic Diária (% a.d.)", "category": "Juros & Monetária", "freq": "D", "unit": "% a.d.", "chart": "line"},
    "cdi_diario": {"code": 12, "name": "Taxa CDI Diária (% a.d.)", "category": "Juros & Monetária", "freq": "D", "unit": "% a.d.", "chart": "line"},
    "selic_mensal": {"code": 4390, "name": "Selic Acumulada no Mês (%)", "category": "Juros & Monetária", "freq": "M", "unit": "% a.m.", "chart": "bar"},
    "cdi_mensal": {"code": 4391, "name": "CDI Acumulado no Mês (%)", "category": "Juros & Monetária", "freq": "M", "unit": "% a.m.", "chart": "bar"},
    # Inflação
    "ipca_12m": {"code": 13522, "name": "IPCA Acumulado 12 Meses (%)", "category": "Inflação", "freq": "M", "unit": "% 12m", "chart": "line"},
    "ipca_mensal": {"code": 433, "name": "IPCA Mensal (%)", "category": "Inflação", "freq": "M", "unit": "% a.m.", "chart": "bar"},
    "ipca15_mensal": {"code": 7478, "name": "IPCA-15 Mensal (%)", "category": "Inflação", "freq": "M", "unit": "% a.m.", "chart": "bar"},
    "ipca_nucleo_ex0": {"code": 11427, "name": "Núcleo IPCA EX0 (%)", "category": "Inflação", "freq": "M", "unit": "% a.m.", "chart": "bar"},
    "igpm_mensal": {"code": 189, "name": "IGP-M Mensal (%)", "category": "Inflação", "freq": "M", "unit": "% a.m.", "chart": "bar"},
    "inpc_mensal": {"code": 188, "name": "INPC Mensal (%)", "category": "Inflação", "freq": "M", "unit": "% a.m.", "chart": "bar"},
    # Câmbio & Setor Externo
    "ptax_venda": {"code": 1, "name": "Dólar PTAX Venda (BRL/USD)", "category": "Câmbio & Externo", "freq": "D", "unit": "R$", "chart": "line"},
    "ptax_eur": {"code": 21619, "name": "Euro PTAX Venda (BRL/EUR)", "category": "Câmbio & Externo", "freq": "D", "unit": "R$", "chart": "line"},
    "balanca_comercial": {"code": 22707, "name": "Balança Comercial Mensal (US$ mi)", "category": "Câmbio & Externo", "freq": "M", "unit": "US$ mi", "chart": "bar"},
    # Atividade & Confiança
    "ibc_br": {"code": 24363, "name": "IBC-Br Dessazonalizado (Proxy PIB)", "category": "Atividade & PIB", "freq": "M", "unit": "Índice", "chart": "line"},
    "pib_anual": {"code": 7326, "name": "PIB Variação Real Anual (%)", "category": "Atividade & PIB", "freq": "A", "unit": "% a.a.", "chart": "bar"},
    "icc_consumidor": {"code": 4393, "name": "Índice de Confiança do Consumidor (ICC)", "category": "Atividade & PIB", "freq": "M", "unit": "Pontos", "chart": "line"},
    "desocupacao_pnad": {"code": 24369, "name": "Taxa de Desocupação — PNAD Contínua (%)", "category": "Atividade & PIB", "freq": "M", "unit": "%", "chart": "line"},
    # Fiscal & Crédito
    "divida_bruta_pib": {"code": 13762, "name": "Dívida Bruta Gov. Geral — DBGG (% PIB)", "category": "Fiscal & Crédito", "freq": "M", "unit": "% PIB", "chart": "line"},
    "divida_liquida_pib": {"code": 4513, "name": "Dívida Líquida Setor Público — DLSP (% PIB)", "category": "Fiscal & Crédito", "freq": "M", "unit": "% PIB", "chart": "line"},
    "resultado_primario_12m": {"code": 5793, "name": "Resultado Primário Setor Público (12m, % PIB)", "category": "Fiscal & Crédito", "freq": "M", "unit": "% PIB", "chart": "bar"},
    "endividamento_familias": {"code": 29037, "name": "Endividamento das Famílias com SFN (% renda 12m)", "category": "Fiscal & Crédito", "freq": "M", "unit": "% renda", "chart": "line"},
    "credito_total": {"code": 20539, "name": "Saldo Total de Crédito SFN (R$ mi)", "category": "Fiscal & Crédito", "freq": "M", "unit": "R$ mi", "chart": "line"},
    "juros_credito": {"code": 20714, "name": "Taxa Média de Juros — Crédito (% a.a.)", "category": "Fiscal & Crédito", "freq": "M", "unit": "% a.a.", "chart": "line"},
    "inadimplencia": {"code": 21082, "name": "Inadimplência Total SFN (%)", "category": "Fiscal & Crédito", "freq": "M", "unit": "%", "chart": "line"},
}

BCB_CODE_TO_META: dict[int, dict[str, Any]] = {v["code"]: {**v, "key": k} for k, v in BCB_PRESETS.items()}

# 6 Live-verified IBGE SIDRA Presets
SIDRA_PRESETS: dict[str, dict[str, Any]] = {
    "ipca_var_mensal": {
        "name": "IBGE · IPCA Variação Mensal (%)",
        "category": "Inflação (IBGE)",
        "table_code": "1737",
        "variable": "63",
        "territorial_level": "1",
        "ibge_territory_code": "all",
        "classification": "",
        "period": "last 60",
        "unit": "% a.m.",
        "chart": "bar",
    },
    "ipca15_var_mensal": {
        "name": "IBGE · IPCA-15 Variação Mensal (%)",
        "category": "Inflação (IBGE)",
        "table_code": "7062",
        "variable": "355",
        "territorial_level": "1",
        "ibge_territory_code": "all",
        "classification": "c315/7169",
        "period": "last 60",
        "unit": "% a.m.",
        "chart": "bar",
    },
    "pnad_desemprego": {
        "name": "IBGE PNAD · Taxa de Desocupação (%)",
        "category": "Mercado de Trabalho (IBGE)",
        "table_code": "6381",
        "variable": "4099",
        "territorial_level": "1",
        "ibge_territory_code": "all",
        "classification": "",
        "period": "last 60",
        "unit": "%",
        "chart": "line",
    },
    "pib_trimestral_indice": {
        "name": "IBGE Contas Nacionais · PIB Trimestral Dessaz. (Base 1995=100)",
        "category": "Atividade (IBGE)",
        "table_code": "1621",
        "variable": "584",
        "territorial_level": "1",
        "ibge_territory_code": "all",
        "classification": "c11255/90707",
        "period": "last 40",
        "unit": "Índice",
        "chart": "line",
    },
    "pmc_varejo_yoy": {
        "name": "IBGE PMC · Vendas no Varejo (Var. % 12m)",
        "category": "Atividade (IBGE)",
        "table_code": "8880",
        "variable": "11709",
        "territorial_level": "1",
        "ibge_territory_code": "all",
        "classification": "c11046/56734",
        "period": "last 48",
        "unit": "% YoY",
        "chart": "bar",
    },
    "pim_industria_mom": {
        "name": "IBGE PIM-PF · Produção Industrial Dessaz. (Var. % M/M-1)",
        "category": "Atividade (IBGE)",
        "table_code": "8888",
        "variable": "11601",
        "territorial_level": "1",
        "ibge_territory_code": "all",
        "classification": "c544/129314",
        "period": "last 48",
        "unit": "% M/M",
        "chart": "bar",
    },
}


def _parse_bcb_date(d_str: str) -> str:
    dt = datetime.strptime(d_str.strip(), "%d/%m/%Y")
    return dt.strftime("%Y-%m-%d")


def _synthetic_macro_fallback(series_code: int, start_date: str, end_date: str) -> pd.DataFrame:
    """Deterministic fallback when completely offline so local analytics & tests never crash."""
    start = pd.to_datetime(start_date)
    end = pd.to_datetime(end_date)
    meta = BCB_CODE_TO_META.get(series_code, {})
    freq = meta.get("freq", "M" if series_code in (433, 189, 24363) else "D")
    if freq == "M":
        dates = pd.date_range(start=start, end=end, freq="MS")
        vals = np.full(len(dates), 0.42 if series_code == 433 else 0.48 if series_code == 189 else 100.0)
    else:
        dates = pd.bdate_range(start=start, end=end)
        if series_code in (11, 12):
            daily_pct = ((1.0 + 0.1075) ** (1.0 / 252.0) - 1.0) * 100.0
            vals = np.full(len(dates), round(daily_pct, 6))
        elif series_code == 432:
            vals = np.full(len(dates), 10.75)
        elif series_code == 1:
            vals = np.full(len(dates), 5.50)
        else:
            vals = np.full(len(dates), 1.0)
    return pd.DataFrame({"date": [d.strftime("%Y-%m-%d") for d in dates], "value": vals})


def compute_series_stats(points: list[dict[str, Any]]) -> dict[str, Any]:
    """Compute trajectory KPIs (latest, prev, delta, min, max, mean, period_change)."""
    if not points:
        return {"count": 0}
    vals = [float(p["value"]) for p in points if p.get("value") is not None and np.isfinite(p["value"])]
    if not vals:
        return {"count": 0}
    valid_pts = [p for p in points if p.get("value") is not None and np.isfinite(p["value"])]
    first_p, last_p = valid_pts[0], valid_pts[-1]
    prev_p = valid_pts[-2] if len(valid_pts) >= 2 else None
    min_p = min(valid_pts, key=lambda p: p["value"])
    max_p = max(valid_pts, key=lambda p: p["value"])
    delta = (last_p["value"] - prev_p["value"]) if prev_p else None
    period_diff = last_p["value"] - first_p["value"]
    period_pct = ((last_p["value"] / first_p["value"]) - 1.0) * 100.0 if abs(first_p["value"]) > 1e-9 else None

    return {
        "count": len(valid_pts),
        "start_date": first_p["date"],
        "end_date": last_p["date"],
        "latest_value": round(float(last_p["value"]), 4),
        "latest_date": last_p["date"],
        "prev_value": round(float(prev_p["value"]), 4) if prev_p else None,
        "delta": round(float(delta), 4) if delta is not None else None,
        "min_value": round(float(min_p["value"]), 4),
        "min_date": min_p["date"],
        "max_value": round(float(max_p["value"]), 4),
        "max_date": max_p["date"],
        "mean_value": round(float(np.mean(vals)), 4),
        "period_diff": round(float(period_diff), 4),
        "period_pct": round(float(period_pct), 2) if period_pct is not None else None,
    }


def transform_macro_points(
    points: list[dict[str, Any]],
    transform: str = "raw",
    freq: str = "M",
) -> tuple[list[dict[str, Any]], str]:
    """
    Apply analytical transformations to a macro time series:
    - raw: original trajectory
    - acc_12m: compounded 12-period accumulation (ideal for monthly % rates like IPCA/IGP-M/Selic)
    - yoy: 12-period % change (or 4-period for quarterly / 252 for daily)
    - index_100: rebased to 100 at start
    - ma_3 / ma_12: moving average smoothing
    """
    if not points or transform == "raw":
        return points, ""

    df = pd.DataFrame(points)
    vals = pd.to_numeric(df["value"], errors="coerce")

    if transform == "acc_12m":
        win = 12 if freq == "M" else 4 if freq == "Q" else 252
        factors = 1.0 + (vals / 100.0)
        acc = factors.rolling(win, min_periods=win).apply(lambda x: (np.prod(x) - 1.0) * 100.0, raw=True)
        df["value"] = acc
        suffix = f" (Acum. {win}p %)"
    elif transform == "yoy":
        lag = 12 if freq == "M" else 4 if freq == "Q" else 252
        df["value"] = (vals / vals.shift(lag).replace(0, np.nan) - 1.0) * 100.0
        suffix = " (Var. % 12m YoY)"
    elif transform == "index_100":
        first_valid = vals.dropna().iloc[0] if not vals.dropna().empty else 1.0
        df["value"] = (vals / first_valid) * 100.0 if abs(first_valid) > 1e-9 else vals
        suffix = " (Base 100)"
    elif transform == "ma_3":
        df["value"] = vals.rolling(3, min_periods=2).mean()
        suffix = " (MM 3p)"
    elif transform == "ma_12":
        df["value"] = vals.rolling(12, min_periods=3).mean()
        suffix = " (MM 12p)"
    else:
        return points, ""

    df = df.dropna(subset=["value"])
    out = []
    for _, row in df.iterrows():
        item = {"date": row["date"], "value": round(float(row["value"]), 4)}
        if "label" in df.columns and pd.notna(row.get("label")):
            item["label"] = row["label"]
        out.append(item)
    return out, suffix


def fetch_bcb_sgs(
    db: Session,
    series_code: int,
    start_date: str | None = None,
    end_date: str | None = None,
    series_name: str = "",
    force_refresh: bool = False,
    allow_fallback: bool = True,
    transform: str = "raw",
) -> dict[str, Any]:
    """
    Fetch BCB SGS time series with coverage-aware SQLite TTL cache (12h).
    CRITICAL FIX: Verifies that cached rows actually cover [start_date, end_date] so a short
    previous query (e.g. 1 month for a chart) NEVER truncates a full 5-year trajectory!
    """
    today = date.today()
    end_dt = min(date.fromisoformat(end_date), today) if end_date else today
    start_dt = date.fromisoformat(start_date) if start_date else (end_dt - timedelta(days=365 * 5))
    if start_dt > end_dt:
        start_dt = end_dt - timedelta(days=365)

    code_str = str(series_code)
    meta = BCB_CODE_TO_META.get(series_code, {})
    eff_name = series_name or meta.get("name") or f"BCB SGS {series_code}"
    freq = meta.get("freq", "M")
    unit = meta.get("unit", "")
    chart_type = meta.get("chart", "line")

    # Coverage-aware cache check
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
            is_fresh = (datetime.now(timezone.utc) - latest_fetch) < timedelta(hours=12)

            first_cached = date.fromisoformat(rows[0].ref_date)
            last_cached = date.fromisoformat(rows[-1].ref_date)
            # Tolerance: 45d for monthly/quarterly/annual, 10d for daily
            start_tol = timedelta(days=10 if freq == "D" else 65 if freq == "M" else 370)
            end_tol = timedelta(days=10 if freq == "D" else 75 if freq == "M" else 400)
            covers_start = first_cached <= (start_dt + start_tol)
            covers_end = last_cached >= (end_dt - end_tol)
            enough_points = len(rows) >= (2 if (end_dt - start_dt).days > 45 else 1)

            if is_fresh and covers_start and covers_end and enough_points:
                raw_pts = [{"date": r.ref_date, "value": r.value} for r in rows]
                pts, t_suffix = transform_macro_points(raw_pts, transform=transform, freq=freq)
                return {
                    "source": "bcb_sgs",
                    "series_code": series_code,
                    "series_name": eff_name + t_suffix,
                    "unit": "%" if transform in ("acc_12m", "yoy") else "Índice" if transform == "index_100" else unit,
                    "freq": freq,
                    "chart_type": chart_type if transform == "raw" else "line",
                    "transform": transform,
                    "cached": True,
                    "is_fallback": False,
                    "stats": compute_series_stats(pts),
                    "points": pts,
                }

    # Live fetch from BCB API (chunked <= 5 years to respect BCB daily-series 10y cap)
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
                resp = client.get(url, headers={"Accept": "application/json", "User-Agent": "Mozilla/5.0 eco_workbench/2.0"})
                if resp.status_code == 404:
                    continue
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
            raw_pts = [{"date": r.ref_date, "value": r.value} for r in rows]
            pts, t_suffix = transform_macro_points(raw_pts, transform=transform, freq=freq)
            return {
                "source": "bcb_sgs",
                "series_code": series_code,
                "series_name": eff_name + t_suffix,
                "unit": unit,
                "freq": freq,
                "chart_type": chart_type,
                "transform": transform,
                "cached": True,
                "is_fallback": False,
                "stats": compute_series_stats(pts),
                "points": pts,
            }
        if allow_fallback:
            df_fb = _synthetic_macro_fallback(series_code, start_dt.isoformat(), end_dt.isoformat())
            points = df_fb.to_dict(orient="records")
            is_fallback = True
        else:
            raise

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
                            series_name=eff_name,
                            ref_date=p["date"],
                            value=p["value"],
                            fetched_at=now,
                        )
                    )
            db.commit()

    pts, t_suffix = transform_macro_points(sorted_points, transform=transform, freq=freq)
    return {
        "source": "bcb_sgs",
        "series_code": series_code,
        "series_name": eff_name + t_suffix,
        "unit": "%" if transform in ("acc_12m", "yoy") else "Índice" if transform == "index_100" else unit,
        "freq": freq,
        "chart_type": chart_type if transform == "raw" else "line",
        "transform": transform,
        "cached": False,
        "is_fallback": is_fallback,
        "stats": compute_series_stats(pts),
        "points": pts,
    }


def _parse_sidra_period(period_code: str, period_header: str) -> tuple[str, str]:
    """Convert SIDRA period code (YYYYMM or YYYY0Q) cleanly into sortable ISO date + human label."""
    code = str(period_code).strip()
    hdr_low = (period_header or "").lower()
    if len(code) == 6 and code.isdigit():
        yr = code[:4]
        sub = int(code[4:6])
        if "trimestre" in hdr_low and "móvel" not in hdr_low and 1 <= sub <= 4:
            # Quarterly: YYYY01..YYYY04 -> quarter end month (03, 06, 09, 12)
            q_month = sub * 3
            return f"{yr}-{q_month:02d}-01", f"{yr}-T{sub}"
        if 1 <= sub <= 12:
            return f"{yr}-{sub:02d}-01", f"{yr}-{sub:02d}"
    if len(code) == 4 and code.isdigit():
        return f"{code}-01-01", code
    return code, code


def fetch_ibge_sidra(
    table_code: str = "1737",
    variable: str = "63",
    territorial_level: str = "1",
    ibge_territory_code: str = "all",
    period: str = "last 48",
    classification: str = "",
    series_name: str = "",
    transform: str = "raw",
) -> dict[str, Any]:
    """
    Fetch IBGE SIDRA JSON API with full classification support (e.g. c11255/90707 for PIB,
    c11046/56734 for PMC Varejo, c544/129314 for PIM Indústria) and clean monthly/quarterly parsing.
    """
    period_path = period.strip().replace(" ", "%20")
    cls_part = f"/{classification.strip().strip('/')}" if classification and classification.strip() else ""
    url = (
        f"https://apisidra.ibge.gov.br/values/t/{table_code}"
        f"/n{territorial_level}/{ibge_territory_code}"
        f"/v/{variable}/p/{period_path}{cls_part}"
    )
    try:
        with httpx.Client(timeout=18.0, follow_redirects=True) as client:
            resp = client.get(url, headers={"Accept": "application/json", "User-Agent": "Mozilla/5.0 eco_workbench/2.0"})
            resp.raise_for_status()
            rows = resp.json()
        if not isinstance(rows, list) or len(rows) < 2:
            return {"source": "ibge_sidra", "table": table_code, "points": [], "stats": {"count": 0}, "is_fallback": False}

        header = rows[0]
        # Identify which D* column holds the period (Mês, Trimestre, Ano)
        period_c_key, period_n_key, period_hdr_name = "D3C", "D3N", ""
        for k, v in header.items():
            if k.startswith("D") and k.endswith("N"):
                v_low = str(v).lower()
                if any(w in v_low for w in ("mês", "mes", "trimestre", "ano", "semestre")):
                    period_n_key = k
                    period_c_key = k[:-1] + "C"
                    period_hdr_name = str(v)
                    break

        is_quarterly = ("trimestre" in period_hdr_name.lower()) and ("móvel" not in period_hdr_name.lower())
        freq = "Q" if is_quarterly else "M"

        points = []
        unit = ""
        inferred_name = ""
        for item in rows[1:]:
            val_raw = item.get("V")
            if not unit and item.get("MN"):
                unit = str(item["MN"])
            if not inferred_name and item.get("D2N"):
                inferred_name = str(item["D2N"])
            try:
                val = float(str(val_raw).replace(",", "."))
            except (TypeError, ValueError):
                continue
            p_code = str(item.get(period_c_key) or "")
            p_label_raw = str(item.get(period_n_key) or p_code)
            iso_date, short_lbl = _parse_sidra_period(p_code, period_hdr_name)
            points.append({"date": iso_date, "label": p_label_raw or short_lbl, "value": val})

        # Deduplicate & sort chronologically
        dedup = {p["date"]: p for p in points}
        sorted_pts = [dedup[d] for d in sorted(dedup.keys())]
        pts, t_suffix = transform_macro_points(sorted_pts, transform=transform, freq=freq)

        return {
            "source": "ibge_sidra",
            "table": table_code,
            "variable": variable,
            "classification": classification,
            "series_name": (series_name or inferred_name or f"IBGE SIDRA t/{table_code}") + t_suffix,
            "unit": unit,
            "freq": freq,
            "transform": transform,
            "is_fallback": False,
            "stats": compute_series_stats(pts),
            "points": pts,
        }
    except Exception as exc:
        logger.warning("IBGE SIDRA t/%s failed: %s", table_code, exc)
        return {
            "source": "ibge_sidra",
            "table": table_code,
            "variable": variable,
            "series_name": series_name or f"IBGE SIDRA t/{table_code}",
            "error": str(exc),
            "is_fallback": True,
            "stats": {"count": 0},
            "points": [],
        }


def compute_real_interest_trajectory(
    db: Session,
    start_date: str | None = None,
    end_date: str | None = None,
) -> dict[str, Any]:
    """
    Computes Brazil Ex-Post Real Interest Rate trajectory:
    Selic Meta (BCB 432) vs IPCA 12m (BCB 13522) -> Fisher Real Rate = ((1+Selic)/(1+IPCA12m) - 1) * 100.
    """
    selic = fetch_bcb_sgs(db, series_code=432, start_date=start_date, end_date=end_date)
    ipca12 = fetch_bcb_sgs(db, series_code=13522, start_date=start_date, end_date=end_date)

    if not selic["points"] or not ipca12["points"]:
        return {"points": [], "stats": {"count": 0}}

    s_df = pd.DataFrame(selic["points"]).assign(date=lambda d: pd.to_datetime(d["date"])).set_index("date")["value"].resample("MS").last()
    i_df = pd.DataFrame(ipca12["points"]).assign(date=lambda d: pd.to_datetime(d["date"])).set_index("date")["value"].resample("MS").last()
    joined = pd.concat([s_df.rename("selic"), i_df.rename("ipca12")], axis=1).ffill().dropna()

    pts = []
    real_only = []
    for dt, row in joined.iterrows():
        s_v = float(row["selic"])
        i_v = float(row["ipca12"])
        real_v = ((1.0 + s_v / 100.0) / (1.0 + i_v / 100.0) - 1.0) * 100.0
        d_str = dt.strftime("%Y-%m-%d")
        pts.append({"date": d_str, "selic": round(s_v, 2), "ipca_12m": round(i_v, 2), "real_rate": round(real_v, 2)})
        real_only.append({"date": d_str, "value": round(real_v, 2)})

    return {
        "series_name": "Juro Real Ex-Post Brasil (Selic Meta vs. IPCA 12m)",
        "unit": "% a.a.",
        "stats": compute_series_stats(real_only),
        "points": pts,
    }
