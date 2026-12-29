from __future__ import annotations

import csv
import io
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.analytics import calculate_npv_irr, deflate_series, run_ols_regression
from app.core.bcb_ibge import (
    BCB_PRESETS,
    SIDRA_PRESETS,
    compute_real_interest_trajectory,
    fetch_bcb_sgs,
    fetch_ibge_sidra,
)
from app.db import get_db

router = APIRouter(prefix="/api/core", tags=["Macro Core (BCB/IBGE/Econometria)"])


class DeflatePoint(BaseModel):
    date: str
    value: float


class DeflateRequest(BaseModel):
    points: list[DeflatePoint]
    index: str = Field(default="ipca_mensal", description="ipca_mensal | igpm_mensal")
    base_date: str | None = None


class NpvIrrRequest(BaseModel):
    cashflows: list[float]
    discount_rate: float = 0.12
    dates: list[str] | None = None


class OlsRequest(BaseModel):
    y: list[float]
    x_matrix: dict[str, list[float]]
    add_constant: bool = True
    hac_lags: int | None = None


@router.get("/presets")
def list_macro_presets() -> dict[str, Any]:
    return {"presets": BCB_PRESETS, "sidra_presets": SIDRA_PRESETS}


@router.get("/macro-summary")
def get_macro_summary(db: Session = Depends(get_db)) -> dict[str, Any]:
    """Quick live KPI strip for Brazil Macro Core: Selic Meta, IPCA 12m, Ex-Post Real Rate, PTAX USD."""
    real_traj = compute_real_interest_trajectory(db, start_date="2023-01-01")
    ptax = fetch_bcb_sgs(db, series_code=1, start_date="2025-01-01")
    last_r = real_traj["points"][-1] if real_traj["points"] else {}
    return {
        "selic_meta": last_r.get("selic"),
        "ipca_12m": last_r.get("ipca_12m"),
        "real_rate_expost": last_r.get("real_rate"),
        "real_rate_date": last_r.get("date"),
        "ptax_usd": ptax.get("stats", {}).get("latest_value"),
        "ptax_date": ptax.get("stats", {}).get("latest_date"),
    }


@router.get("/real-interest")
def get_real_interest(
    start_date: str | None = Query(default="2018-01-01"),
    end_date: str | None = Query(default=None),
    db: Session = Depends(get_db),
):
    return compute_real_interest_trajectory(db, start_date=start_date, end_date=end_date)


@router.get("/bcb/{series_code}")
def get_bcb_series(
    series_code: int,
    start_date: str | None = Query(default=None),
    end_date: str | None = Query(default=None),
    transform: str = Query(default="raw", description="raw | acc_12m | yoy | index_100 | ma_3 | ma_12"),
    force_refresh: bool = Query(default=False),
    export: str | None = Query(default=None, description="csv"),
    db: Session = Depends(get_db),
):
    data = fetch_bcb_sgs(
        db,
        series_code=series_code,
        start_date=start_date,
        end_date=end_date,
        force_refresh=force_refresh,
        transform=transform,
    )
    if export == "csv":
        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerow(["date", "value"])
        for p in data["points"]:
            writer.writerow([p["date"], p["value"]])
        buf.seek(0)
        return StreamingResponse(
            iter([buf.getvalue()]),
            media_type="text/csv",
            headers={"Content-Disposition": f"attachment; filename=bcb_sgs_{series_code}_{transform}.csv"},
        )
    return data


@router.get("/ibge/sidra")
def get_ibge_sidra(
    preset: str | None = Query(default=None),
    table_code: str = Query(default="1737"),
    variable: str = Query(default="63"),
    territorial_level: str = Query(default="1"),
    ibge_territory_code: str = Query(default="all"),
    period: str = Query(default="last 48"),
    classification: str = Query(default=""),
    transform: str = Query(default="raw"),
    export: str | None = Query(default=None, description="csv"),
):
    series_name = ""
    if preset and preset in SIDRA_PRESETS:
        cfg = SIDRA_PRESETS[preset]
        table_code = cfg["table_code"]
        variable = cfg["variable"]
        territorial_level = cfg["territorial_level"]
        ibge_territory_code = cfg["ibge_territory_code"]
        classification = cfg.get("classification", "")
        period = period or cfg["period"]
        series_name = cfg["name"]

    data = fetch_ibge_sidra(
        table_code=table_code,
        variable=variable,
        territorial_level=territorial_level,
        ibge_territory_code=ibge_territory_code,
        period=period,
        classification=classification,
        series_name=series_name,
        transform=transform,
    )
    if export == "csv":
        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerow(["date", "label", "value"])
        for p in data["points"]:
            writer.writerow([p["date"], p.get("label", ""), p["value"]])
        buf.seek(0)
        return StreamingResponse(
            iter([buf.getvalue()]),
            media_type="text/csv",
            headers={"Content-Disposition": f"attachment; filename=ibge_sidra_{table_code}_{variable}.csv"},
        )
    return data


@router.post("/deflate")
def post_deflate(payload: DeflateRequest, db: Session = Depends(get_db)):
    if not payload.points:
        raise HTTPException(status_code=400, detail="Lista de pontos vazia.")
    preset = BCB_PRESETS.get(payload.index, BCB_PRESETS["ipca_mensal"])
    dates_sorted = sorted(p.date for p in payload.points)
    infl = fetch_bcb_sgs(db, series_code=preset["code"], start_date=dates_sorted[0], end_date=dates_sorted[-1], series_name=preset["name"])
    result = deflate_series(
        [p.model_dump() for p in payload.points],
        infl["points"],
        base_date=payload.base_date,
    )
    result["inflation_index"] = preset["name"]
    return result


@router.post("/npv-irr")
def post_npv_irr(payload: NpvIrrRequest):
    try:
        return calculate_npv_irr(payload.cashflows, payload.discount_rate, payload.dates)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.post("/ols")
def post_ols(payload: OlsRequest):
    try:
        return run_ols_regression(payload.y, payload.x_matrix, payload.add_constant, payload.hac_lags)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
