from __future__ import annotations

import csv
import io
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.analytics import calculate_npv_irr, deflate_series, run_ols_regression
from app.core.bcb_ibge import BCB_PRESETS, fetch_bcb_sgs, fetch_ibge_sidra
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
def list_bcb_presets() -> dict[str, Any]:
    return {"presets": BCB_PRESETS}


@router.get("/bcb/{series_code}")
def get_bcb_series(
    series_code: int,
    start_date: str | None = Query(default=None),
    end_date: str | None = Query(default=None),
    force_refresh: bool = Query(default=False),
    export: str | None = Query(default=None, description="csv"),
    db: Session = Depends(get_db),
):
    data = fetch_bcb_sgs(db, series_code=series_code, start_date=start_date, end_date=end_date, force_refresh=force_refresh)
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
            headers={"Content-Disposition": f"attachment; filename=bcb_sgs_{series_code}.csv"},
        )
    return data


@router.get("/ibge/sidra")
def get_ibge_sidra(
    table_code: str = Query(default="1737"),
    variable: str = Query(default="63"),
    territorial_level: str = Query(default="1"),
    ibge_territory_code: str = Query(default="all"),
    period: str = Query(default="last 36"),
):
    return fetch_ibge_sidra(
        table_code=table_code,
        variable=variable,
        territorial_level=territorial_level,
        ibge_territory_code=ibge_territory_code,
        period=period,
    )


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
