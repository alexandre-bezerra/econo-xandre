from __future__ import annotations

import asyncio
import csv
import io
import json
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.responses import StreamingResponse
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.config import settings
from app.db import db_session, get_db, sqlite_write_lock
from app.market.alerts import evaluate_alerts
from app.market.calendars import infer_calendar_and_currency
from app.market.ingestion import refresh_market_data
from app.market.lakehouse import lakehouse
from app.market.metrics import get_asset_history_payload
from app.market.models import (
    AlertEvent,
    AssetMetadata,
    CorporateAction,
    MarketAlert,
    MarketQuoteCache,
    Portfolio,
    PortfolioAsset,
    PortfolioTransaction,
    TradeJournalEntry,
)
from app.market.portfolio_engine import evaluate_real_transaction_portfolio, evaluate_weighted_selection
from app.market.providers import tesouro_provider, yahoo_provider
from app.market.quant_lab import (
    optimize_portfolio,
    run_macro_factor_regression,
    run_stress_and_monte_carlo,
    scan_cointegrated_pairs,
)
from app.market.trader_ops import (
    build_asset_diagnosis,
    calculate_position_sizing,
    compute_journal_analytics,
    compute_market_regime,
    compute_rrg,
)
from app.market.schemas import (
    AlertCreate,
    AssetCreate,
    AssetUpdate,
    JournalEntryClose,
    JournalEntryCreate,
    MacroFactorRequest,
    OptimizationRequest,
    PairsScanRequest,
    PortfolioCreate,
    PortfolioUpdate,
    PositionSizeRequest,
    RefreshRequest,
    ScreenerFilter,
    StressMonteCarloRequest,
    TransactionCreate,
)

router = APIRouter(prefix="/api/market", tags=["Market Terminal & Quant"])


def _serialize_asset(a: AssetMetadata) -> dict[str, Any]:
    return {
        "id": a.id,
        "ticker": a.ticker,
        "normalized_symbol": a.normalized_symbol,
        "name": a.name,
        "asset_class": a.asset_class,
        "exchange": a.exchange,
        "calendar_code": a.calendar_code,
        "currency": a.currency,
        "yahoo_sector": a.yahoo_sector,
        "yahoo_industry": a.yahoo_industry,
        "custom_sector": a.custom_sector,
        "custom_segment": a.custom_segment,
        "sector": a.effective_sector,
        "segment": a.effective_segment,
        "is_active": a.is_active,
    }


def _build_snapshot_rows(
    db: Session,
    portfolio_id: int | None = None,
    sector: str | None = None,
    segment: str | None = None,
    exchange: str | None = None,
    asset_class: str | None = None,
    currency: str | None = None,
    q: str | None = None,
) -> list[dict[str, Any]]:
    weights_map: dict[str, float | None] = {}
    allowed_tickers: set[str] | None = None

    if portfolio_id is not None:
        p = db.get(Portfolio, portfolio_id)
        if not p:
            raise HTTPException(status_code=404, detail="Carteira não encontrada.")
        allowed_tickers = set()
        for pa in p.assets:
            if pa.asset:
                allowed_tickers.add(pa.asset.ticker)
                weights_map[pa.asset.ticker] = pa.weight
        for tx in p.transactions:
            if tx.ticker and tx.ticker != "CASH":
                allowed_tickers.add(tx.ticker)

    assets = db.execute(select(AssetMetadata).where(AssetMetadata.is_active == True).order_by(AssetMetadata.ticker.asc())).scalars().all()  # noqa: E712
    quotes = {
        qc.ticker: qc
        for qc in db.execute(select(MarketQuoteCache)).scalars().all()
    }

    rows = []
    q_low = q.strip().lower() if q else None
    for a in assets:
        if allowed_tickers is not None and a.ticker not in allowed_tickers:
            continue
        if sector and a.effective_sector.lower() != sector.lower():
            continue
        if segment and a.effective_segment.lower() != segment.lower():
            continue
        if exchange and a.exchange.lower() != exchange.lower():
            continue
        if asset_class and a.asset_class.lower() != asset_class.lower():
            continue
        if currency and a.currency.lower() != currency.lower():
            continue
        if q_low and (q_low not in a.ticker.lower() and q_low not in (a.name or "").lower() and q_low not in a.effective_sector.lower()):
            continue

        qc = quotes.get(a.ticker)
        spark = []
        if qc and qc.sparkline_json:
            try:
                spark = json.loads(qc.sparkline_json)
            except Exception:
                spark = []
        rows.append(
            {
                "id": a.id,
                "ticker": a.ticker,
                "symbol": a.normalized_symbol,
                "name": a.name,
                "asset_class": a.asset_class,
                "exchange": a.exchange,
                "currency": a.currency,
                "sector": a.effective_sector,
                "segment": a.effective_segment,
                "custom_sector": a.custom_sector,
                "custom_segment": a.custom_segment,
                "weight": weights_map.get(a.ticker),
                "last_price": qc.last_price if qc else None,
                "prev_close": qc.prev_close if qc else None,
                "open_price": qc.open_price if qc else None,
                "day_high": qc.day_high if qc else None,
                "day_low": qc.day_low if qc else None,
                "change_pct": qc.change_pct if qc else None,
                "gap_pct": qc.gap_pct if qc else None,
                "intraday_range_pct": qc.intraday_range_pct if qc else None,
                "volume": qc.volume if qc else None,
                "avg_volume_20d": qc.avg_volume_20d if qc else None,
                "rel_volume": qc.rel_volume if qc else None,
                "rsi_14": qc.rsi_14 if qc else None,
                "sparkline": spark,
                "market_state": qc.market_state if qc else "NO_DATA",
                "is_delayed": qc.is_delayed if qc else True,
                "fetched_at": qc.fetched_at.isoformat() if (qc and qc.fetched_at) else None,
            }
        )
    return rows


# ---------------------------------------------------------------------------
# Assets Metadata CRUD
# ---------------------------------------------------------------------------
@router.get("/assets")
def list_assets(include_inactive: bool = False, db: Session = Depends(get_db)):
    stmt = select(AssetMetadata).order_by(AssetMetadata.ticker.asc())
    if not include_inactive:
        stmt = stmt.where(AssetMetadata.is_active == True)  # noqa: E712
    items = db.execute(stmt).scalars().all()
    return {"assets": [_serialize_asset(a) for a in items]}


@router.post("/assets", status_code=201)
def create_asset(payload: AssetCreate, db: Session = Depends(get_db)):
    ticker = payload.ticker.strip().upper()
    if not ticker:
        raise HTTPException(status_code=400, detail="Ticker inválido.")
    existing = db.execute(select(AssetMetadata).where(AssetMetadata.ticker == ticker)).scalar_one_or_none()
    if existing:
        raise HTTPException(status_code=409, detail=f"Ticker {ticker} já cadastrado.")

    inf_ex, inf_cal, inf_ccy = infer_calendar_and_currency(ticker)
    asset = AssetMetadata(
        ticker=ticker,
        normalized_symbol=ticker.replace(".SA", "").replace("=X", "").replace("=F", "").replace("^", ""),
        name=payload.name or ticker,
        asset_class=payload.asset_class,
        exchange=payload.exchange or inf_ex,
        calendar_code=payload.calendar_code or inf_cal,
        currency=payload.currency or inf_ccy,
        custom_sector=payload.custom_sector,
        custom_segment=payload.custom_segment,
        is_active=True,
    )
    with sqlite_write_lock:
        db.add(asset)
        db.commit()
        db.refresh(asset)
    return _serialize_asset(asset)


@router.patch("/assets/{ticker}")
def update_asset(ticker: str, payload: AssetUpdate, db: Session = Depends(get_db)):
    asset = db.execute(select(AssetMetadata).where(AssetMetadata.ticker == ticker.upper())).scalar_one_or_none()
    if not asset:
        raise HTTPException(status_code=404, detail=f"Ativo {ticker} não encontrado.")
    data = payload.model_dump(exclude_unset=True)
    with sqlite_write_lock:
        for k, v in data.items():
            setattr(asset, k, v)
        db.commit()
        db.refresh(asset)
    return _serialize_asset(asset)


# ---------------------------------------------------------------------------
# Portfolios & Real Transactions CRUD
# ---------------------------------------------------------------------------
@router.get("/portfolios")
def list_portfolios(db: Session = Depends(get_db)):
    ports = db.execute(select(Portfolio).order_by(Portfolio.id.asc())).scalars().all()
    out = []
    for p in ports:
        out.append(
            {
                "id": p.id,
                "name": p.name,
                "description": p.description,
                "portfolio_type": p.portfolio_type,
                "benchmark_ticker": p.benchmark_ticker,
                "base_currency": p.base_currency,
                "asset_count": len(p.assets),
                "tx_count": len(p.transactions),
                "assets": [
                    {"ticker": pa.asset.ticker, "weight": pa.weight}
                    for pa in p.assets
                    if pa.asset is not None
                ],
            }
        )
    return {"portfolios": out}


@router.post("/portfolios", status_code=201)
def create_portfolio(payload: PortfolioCreate, db: Session = Depends(get_db)):
    exists = db.execute(select(Portfolio).where(Portfolio.name == payload.name.strip())).scalar_one_or_none()
    if exists:
        raise HTTPException(status_code=409, detail="Já existe carteira com este nome.")

    p = Portfolio(
        name=payload.name.strip(),
        description=payload.description,
        portfolio_type=payload.portfolio_type,
        benchmark_ticker=payload.benchmark_ticker.strip().upper(),
        base_currency=payload.base_currency,
    )
    with sqlite_write_lock:
        db.add(p)
        db.flush()
        if payload.portfolio_type == "paper" and (payload.initial_cash or 0) > 0:
            db.add(
                PortfolioTransaction(
                    portfolio_id=p.id,
                    ticker="CASH",
                    tx_type="CASH_IN",
                    trade_date=datetime.now().strftime("%Y-%m-%d"),
                    quantity=1.0,
                    price=float(payload.initial_cash),
                    fees=0.0,
                    currency=payload.base_currency,
                    fx_rate=1.0,
                    notes="Aporte virtual inicial (Paper)",
                )
            )
        for item in payload.assets:
            t = item.ticker.strip().upper()
            asset = db.execute(select(AssetMetadata).where(AssetMetadata.ticker == t)).scalar_one_or_none()
            if not asset:
                ex, cal, ccy = infer_calendar_and_currency(t)
                asset = AssetMetadata(
                    ticker=t,
                    normalized_symbol=t.replace(".SA", ""),
                    name=t,
                    exchange=ex,
                    calendar_code=cal,
                    currency=ccy,
                )
                db.add(asset)
                db.flush()
            db.add(PortfolioAsset(portfolio_id=p.id, asset_id=asset.id, weight=item.weight))
        db.commit()
        db.refresh(p)
    return {"id": p.id, "name": p.name, "portfolio_type": p.portfolio_type, "benchmark_ticker": p.benchmark_ticker, "base_currency": p.base_currency}


@router.patch("/portfolios/{portfolio_id}")
def update_portfolio(portfolio_id: int, payload: PortfolioUpdate, db: Session = Depends(get_db)):
    p = db.get(Portfolio, portfolio_id)
    if not p:
        raise HTTPException(status_code=404, detail="Carteira não encontrada.")
    with sqlite_write_lock:
        if payload.name is not None:
            p.name = payload.name.strip()
        if payload.description is not None:
            p.description = payload.description
        if payload.portfolio_type is not None:
            p.portfolio_type = payload.portfolio_type
        if payload.benchmark_ticker is not None:
            p.benchmark_ticker = payload.benchmark_ticker.strip().upper()
        if payload.base_currency is not None:
            p.base_currency = payload.base_currency
        if payload.assets is not None:
            db.execute(delete(PortfolioAsset).where(PortfolioAsset.portfolio_id == p.id))
            for item in payload.assets:
                t = item.ticker.strip().upper()
                asset = db.execute(select(AssetMetadata).where(AssetMetadata.ticker == t)).scalar_one_or_none()
                if not asset:
                    ex, cal, ccy = infer_calendar_and_currency(t)
                    asset = AssetMetadata(ticker=t, normalized_symbol=t.replace(".SA", ""), name=t, exchange=ex, calendar_code=cal, currency=ccy)
                    db.add(asset)
                    db.flush()
                db.add(PortfolioAsset(portfolio_id=p.id, asset_id=asset.id, weight=item.weight))
        db.commit()
    return {"status": "updated", "id": p.id}


@router.delete("/portfolios/{portfolio_id}")
def delete_portfolio(portfolio_id: int, db: Session = Depends(get_db)):
    p = db.get(Portfolio, portfolio_id)
    if not p:
        raise HTTPException(status_code=404, detail="Carteira não encontrada.")
    with sqlite_write_lock:
        db.delete(p)
        db.commit()
    return {"status": "deleted", "id": portfolio_id}


@router.get("/portfolios/{portfolio_id}/transactions")
def list_transactions(
    portfolio_id: int,
    export: str | None = Query(default=None),
    db: Session = Depends(get_db),
):
    p = db.get(Portfolio, portfolio_id)
    if not p:
        raise HTTPException(status_code=404, detail="Carteira não encontrada.")
    txs = db.execute(
        select(PortfolioTransaction)
        .where(PortfolioTransaction.portfolio_id == portfolio_id)
        .order_by(PortfolioTransaction.trade_date.desc(), PortfolioTransaction.id.desc())
    ).scalars().all()
    rows = [
        {
            "id": tx.id,
            "portfolio_id": tx.portfolio_id,
            "ticker": tx.ticker,
            "tx_type": tx.tx_type,
            "trade_date": tx.trade_date,
            "quantity": tx.quantity,
            "price": tx.price,
            "fees": tx.fees,
            "currency": tx.currency,
            "fx_rate": tx.fx_rate,
            "gross_value": round(tx.quantity * tx.price * tx.fx_rate, 2),
            "notes": tx.notes,
        }
        for tx in txs
    ]
    if export == "csv":
        buf = io.StringIO()
        writer = csv.DictWriter(buf, fieldnames=list(rows[0].keys()) if rows else ["trade_date", "ticker", "tx_type", "quantity", "price", "fees"])
        writer.writeheader()
        writer.writerows(rows)
        buf.seek(0)
        return StreamingResponse(
            iter([buf.getvalue()]),
            media_type="text/csv",
            headers={"Content-Disposition": f"attachment; filename=portfolio_{portfolio_id}_transactions.csv"},
        )
    return {"portfolio_id": portfolio_id, "transactions": rows}


@router.post("/portfolios/{portfolio_id}/transactions", status_code=201)
def create_transaction(portfolio_id: int, payload: TransactionCreate, db: Session = Depends(get_db)):
    p = db.get(Portfolio, portfolio_id)
    if not p:
        raise HTTPException(status_code=404, detail="Carteira não encontrada.")

    ticker = payload.ticker.strip().upper() or "CASH"
    asset_id = None
    with sqlite_write_lock:
        if ticker != "CASH":
            asset = db.execute(select(AssetMetadata).where(AssetMetadata.ticker == ticker)).scalar_one_or_none()
            if not asset:
                ex, cal, ccy = infer_calendar_and_currency(ticker)
                asset = AssetMetadata(
                    ticker=ticker,
                    normalized_symbol=ticker.replace(".SA", ""),
                    name=ticker,
                    exchange=ex,
                    calendar_code=cal,
                    currency=payload.currency or ccy,
                )
                db.add(asset)
                db.flush()
            asset_id = asset.id
            # Ensure link in portfolio_assets for snapshot filtering
            link = db.execute(
                select(PortfolioAsset).where(PortfolioAsset.portfolio_id == p.id, PortfolioAsset.asset_id == asset.id)
            ).scalar_one_or_none()
            if not link:
                db.add(PortfolioAsset(portfolio_id=p.id, asset_id=asset.id, weight=None))

        tx = PortfolioTransaction(
            portfolio_id=p.id,
            asset_id=asset_id,
            ticker=ticker,
            tx_type=payload.tx_type,
            trade_date=payload.trade_date,
            quantity=payload.quantity,
            price=payload.price,
            fees=payload.fees,
            currency=payload.currency,
            fx_rate=payload.fx_rate,
            notes=payload.notes,
        )
        db.add(tx)
        db.commit()
        db.refresh(tx)
    return {"id": tx.id, "status": "created"}


@router.delete("/portfolios/{portfolio_id}/transactions/{tx_id}")
def delete_transaction(portfolio_id: int, tx_id: int, db: Session = Depends(get_db)):
    tx = db.execute(
        select(PortfolioTransaction).where(
            PortfolioTransaction.id == tx_id, PortfolioTransaction.portfolio_id == portfolio_id
        )
    ).scalar_one_or_none()
    if not tx:
        raise HTTPException(status_code=404, detail="Transação não encontrada.")
    with sqlite_write_lock:
        db.delete(tx)
        db.commit()
    return {"status": "deleted", "id": tx_id}


@router.get("/portfolios/{portfolio_id}/performance")
def get_portfolio_performance(
    portfolio_id: int,
    start_date: str | None = Query(default=None),
    end_date: str | None = Query(default=None),
    real_ipca: bool = Query(default=False),
    risk_free_rate: float | None = Query(default=None),
    db: Session = Depends(get_db),
):
    p = db.get(Portfolio, portfolio_id)
    if not p:
        raise HTTPException(status_code=404, detail="Carteira não encontrada.")
    if p.portfolio_type in ("transactions", "paper") and p.transactions:
        res = evaluate_real_transaction_portfolio(
            db, p, start_date=start_date, end_date=end_date, real_ipca=real_ipca, static_rf=risk_free_rate
        )
        res["is_paper"] = p.portfolio_type == "paper"
        return res
    tickers = [pa.asset.ticker for pa in p.assets if pa.asset]
    weights = {pa.asset.ticker: pa.weight for pa in p.assets if pa.asset and pa.weight is not None}
    return evaluate_weighted_selection(
        db,
        tickers=tickers,
        weights=weights or None,
        benchmark_ticker=p.benchmark_ticker,
        base_currency=p.base_currency,
        start_date=start_date,
        end_date=end_date,
        real_ipca=real_ipca,
        static_rf=risk_free_rate,
    )


# ---------------------------------------------------------------------------
# Snapshot, Metrics, History & Refresh
# ---------------------------------------------------------------------------
@router.get("/snapshot")
def get_market_snapshot(
    portfolio_id: int | None = Query(default=None),
    sector: str | None = Query(default=None),
    segment: str | None = Query(default=None),
    exchange: str | None = Query(default=None),
    asset_class: str | None = Query(default=None),
    currency: str | None = Query(default=None),
    q: str | None = Query(default=None),
    export: str | None = Query(default=None),
    db: Session = Depends(get_db),
):
    rows = _build_snapshot_rows(db, portfolio_id, sector, segment, exchange, asset_class, currency, q)
    if export == "csv":
        buf = io.StringIO()
        cols = ["ticker", "name", "asset_class", "exchange", "currency", "sector", "segment", "last_price", "change_pct", "gap_pct", "intraday_range_pct", "volume", "rel_volume", "rsi_14", "market_state"]
        writer = csv.DictWriter(buf, fieldnames=cols, extrasaction="ignore")
        writer.writeheader()
        writer.writerows(rows)
        buf.seek(0)
        return StreamingResponse(
            iter([buf.getvalue()]),
            media_type="text/csv",
            headers={"Content-Disposition": "attachment; filename=market_snapshot.csv"},
        )

    # Distinct filter facets from all active assets
    all_assets = db.execute(select(AssetMetadata).where(AssetMetadata.is_active == True)).scalars().all()  # noqa: E712
    facets = {
        "sectors": sorted({a.effective_sector for a in all_assets}),
        "segments": sorted({a.effective_segment for a in all_assets}),
        "exchanges": sorted({a.exchange for a in all_assets}),
        "asset_classes": sorted({a.asset_class for a in all_assets}),
        "currencies": sorted({a.currency for a in all_assets}),
    }
    return {
        "count": len(rows),
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "breaker_status": yahoo_provider.breaker.status,
        "facets": facets,
        "items": rows,
    }


@router.get("/metrics")
def get_market_metrics(
    portfolio_id: int | None = Query(default=None),
    tickers: str | None = Query(default=None, description="Comma-separated tickers"),
    sector: str | None = Query(default=None),
    segment: str | None = Query(default=None),
    exchange: str | None = Query(default=None),
    benchmark: str = Query(default="^BVSP"),
    base_currency: str = Query(default="BRL"),
    start_date: str | None = Query(default=None),
    end_date: str | None = Query(default=None),
    real_ipca: bool = Query(default=False),
    risk_free_rate: float | None = Query(default=None),
    db: Session = Depends(get_db),
):
    if portfolio_id is not None and not tickers:
        p = db.get(Portfolio, portfolio_id)
        if not p:
            raise HTTPException(status_code=404, detail="Carteira não encontrada.")
        if p.portfolio_type in ("transactions", "paper") and p.transactions:
            return evaluate_real_transaction_portfolio(
                db, p, start_date=start_date, end_date=end_date, real_ipca=real_ipca, static_rf=risk_free_rate
            )
        t_list = [pa.asset.ticker for pa in p.assets if pa.asset]
        w_map = {pa.asset.ticker: pa.weight for pa in p.assets if pa.asset and pa.weight is not None}
        return evaluate_weighted_selection(
            db,
            tickers=t_list,
            weights=w_map or None,
            benchmark_ticker=p.benchmark_ticker or benchmark,
            base_currency=p.base_currency or base_currency,
            start_date=start_date,
            end_date=end_date,
            real_ipca=real_ipca,
            static_rf=risk_free_rate,
        )

    if tickers:
        t_list = [t.strip().upper() for t in tickers.split(",") if t.strip()]
    else:
        snap = _build_snapshot_rows(db, portfolio_id=None, sector=sector, segment=segment, exchange=exchange)
        t_list = [r["ticker"] for r in snap[:30]]

    return evaluate_weighted_selection(
        db,
        tickers=t_list,
        benchmark_ticker=benchmark,
        base_currency=base_currency,
        start_date=start_date,
        end_date=end_date,
        real_ipca=real_ipca,
        static_rf=risk_free_rate,
    )


@router.get("/history/{ticker}")
def get_market_history(
    ticker: str,
    start_date: str | None = Query(default=None),
    end_date: str | None = Query(default=None),
    interval: str = Query(default="1d"),
    adjusted: bool = Query(default=True),
    real_ipca: bool = Query(default=False),
    currency: str | None = Query(default=None),
    export: str | None = Query(default=None),
    db: Session = Depends(get_db),
):
    t_up = ticker.strip().upper()
    asset = db.execute(select(AssetMetadata).where(AssetMetadata.ticker == t_up)).scalar_one_or_none()
    asset_ccy = asset.currency if asset else "BRL"
    payload = get_asset_history_payload(
        db=db,
        ticker=t_up,
        start_date=start_date,
        end_date=end_date,
        interval=interval,
        adjusted=adjusted,
        real_ipca=real_ipca,
        currency=currency,
        asset_currency=asset_ccy,
    )
    actions = db.execute(
        select(CorporateAction).where(CorporateAction.ticker == t_up).order_by(CorporateAction.ex_date.asc())
    ).scalars().all()
    payload["corporate_actions"] = [
        {"ex_date": a.ex_date, "action_type": a.action_type, "value": a.value, "currency": a.currency}
        for a in actions
    ]
    payload["asset"] = _serialize_asset(asset) if asset else {"ticker": t_up, "name": t_up, "currency": asset_ccy}

    if export == "csv":
        buf = io.StringIO()
        bars = payload.get("bars", [])
        cols = list(bars[0].keys()) if bars else ["date", "open", "high", "low", "close", "volume"]
        writer = csv.DictWriter(buf, fieldnames=cols)
        writer.writeheader()
        writer.writerows(bars)
        buf.seek(0)
        return StreamingResponse(
            iter([buf.getvalue()]),
            media_type="text/csv",
            headers={"Content-Disposition": f"attachment; filename={t_up}_{interval}.csv"},
        )
    return payload


@router.post("/refresh")
def post_refresh_market(payload: RefreshRequest, db: Session = Depends(get_db)):
    res = refresh_market_data(
        db=db,
        tickers=payload.tickers,
        period=payload.period,
        include_intraday=payload.include_intraday,
        intraday_interval=payload.intraday_interval,
        enrich_metadata=payload.enrich_metadata,
        market_hours_only=False,
    )
    triggered = evaluate_alerts(db)
    res["triggered_alerts"] = triggered
    res["lakehouse"] = lakehouse.get_stats()
    return res


# ---------------------------------------------------------------------------
# Fast DuckDB Screener, Lakehouse Stats & Tesouro Direto Yield Curve
# ---------------------------------------------------------------------------
@router.post("/screener")
def post_fast_screener(payload: ScreenerFilter, db: Session = Depends(get_db)):
    stmt = select(AssetMetadata).where(AssetMetadata.is_active == True)  # noqa: E712
    assets = db.execute(stmt).scalars().all()
    meta_map = {}
    filtered_tickers = []
    for a in assets:
        if payload.asset_class and a.asset_class.lower() != payload.asset_class.lower():
            continue
        if payload.exchange and a.exchange.lower() != payload.exchange.lower():
            continue
        if payload.sector and a.effective_sector.lower() != payload.sector.lower():
            continue
        if payload.segment and a.effective_segment.lower() != payload.segment.lower():
            continue
        if payload.currency and a.currency.lower() != payload.currency.lower():
            continue
        meta_map[a.ticker] = a
        filtered_tickers.append(a.ticker)

    rows = lakehouse.fast_screen(
        tickers=filtered_tickers,
        min_ret_21d=payload.min_ret_21d,
        max_ret_21d=payload.max_ret_21d,
        min_ret_252d=payload.min_ret_252d,
        min_rsi_14=payload.min_rsi_14,
        max_rsi_14=payload.max_rsi_14,
        min_rel_volume=payload.min_rel_volume,
        max_vol_60d=payload.max_vol_60d,
        above_sma_50=payload.above_sma_50,
        above_sma_200=payload.above_sma_200,
        sort_by=payload.sort_by,
        sort_dir=payload.sort_dir,
        limit=payload.limit,
    )
    for r in rows:
        a = meta_map.get(r["ticker"])
        if a:
            r["name"] = a.name
            r["sector"] = a.effective_sector
            r["segment"] = a.effective_segment
            r["exchange"] = a.exchange
            r["currency"] = a.currency
            r["asset_class"] = a.asset_class
    return {"count": len(rows), "engine": "duckdb-parquet", "items": rows}


@router.get("/lakehouse/stats")
def get_lakehouse_stats():
    return {"lakehouse": lakehouse.get_stats(), "breaker_status": yahoo_provider.breaker.status}


@router.get("/yield-curve")
def get_yield_curve(force_refresh: bool = Query(default=False)):
    return tesouro_provider.get_yield_curve(force_refresh=force_refresh)


# ---------------------------------------------------------------------------
# Trader Sênior & Escola: Regime Macro, Diagnóstico, Position Sizing, RRG & Diário
# ---------------------------------------------------------------------------
@router.get("/regime")
def get_market_regime(db: Session = Depends(get_db)):
    return compute_market_regime(db)


@router.get("/diagnosis/{ticker}")
def get_asset_diagnosis(
    ticker: str,
    benchmark: str = Query(default="^BVSP"),
    db: Session = Depends(get_db),
):
    return build_asset_diagnosis(db, ticker=ticker, benchmark=benchmark)


@router.post("/risk/position-size")
def post_position_size(payload: PositionSizeRequest, db: Session = Depends(get_db)):
    try:
        return calculate_position_sizing(
            db=db,
            ticker=payload.ticker,
            direction=payload.direction,
            capital=payload.capital,
            risk_pct=payload.risk_pct,
            entry_price=payload.entry_price,
            stop_price=payload.stop_price,
            atr_multiple=payload.atr_multiple,
            target_price=payload.target_price,
            portfolio_id=payload.portfolio_id,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.get("/rrg")
def get_rrg(
    benchmark: str = Query(default="^BVSP"),
    group_by: str = Query(default="sector"),
    trail_weeks: int = Query(default=5, ge=2, le=12),
    db: Session = Depends(get_db),
):
    return compute_rrg(db, benchmark=benchmark, group_by=group_by, trail_weeks=trail_weeks)


@router.get("/journal")
def get_trade_journal(portfolio_id: int | None = Query(default=None), db: Session = Depends(get_db)):
    return compute_journal_analytics(db, portfolio_id=portfolio_id)


@router.post("/journal", status_code=201)
def create_journal_entry(payload: JournalEntryCreate, db: Session = Depends(get_db)):
    ticker = payload.ticker.strip().upper()
    status = "CLOSED" if (payload.exit_price is not None and payload.exit_date) else "OPEN"
    entry = TradeJournalEntry(
        portfolio_id=payload.portfolio_id,
        ticker=ticker,
        direction=payload.direction,
        setup_name=payload.setup_name.strip() or "Geral",
        entry_date=payload.entry_date,
        entry_price=payload.entry_price,
        stop_price=payload.stop_price,
        target_price=payload.target_price,
        exit_date=payload.exit_date if status == "CLOSED" else None,
        exit_price=payload.exit_price if status == "CLOSED" else None,
        quantity=payload.quantity,
        fees=payload.fees,
        status=status,
        discipline_tag=payload.discipline_tag,
        thesis=payload.thesis.strip(),
        post_mortem=payload.post_mortem.strip(),
    )
    with sqlite_write_lock:
        db.add(entry)
        # Optionally mirror BUY/SELL into the Paper/Transaction portfolio ledger
        if payload.also_record_paper_tx and payload.portfolio_id is not None:
            p = db.get(Portfolio, payload.portfolio_id)
            if p:
                asset = db.execute(select(AssetMetadata).where(AssetMetadata.ticker == ticker)).scalar_one_or_none()
                if not asset:
                    ex, cal, ccy = infer_calendar_and_currency(ticker)
                    asset = AssetMetadata(ticker=ticker, normalized_symbol=ticker.replace(".SA", ""), name=ticker, exchange=ex, calendar_code=cal, currency=ccy)
                    db.add(asset)
                    db.flush()
                db.add(
                    PortfolioTransaction(
                        portfolio_id=p.id,
                        asset_id=asset.id,
                        ticker=ticker,
                        tx_type="BUY" if payload.direction == "LONG" else "SELL",
                        trade_date=payload.entry_date,
                        quantity=payload.quantity,
                        price=payload.entry_price,
                        fees=payload.fees,
                        currency=p.base_currency,
                        fx_rate=1.0,
                        notes=f"[Journal:{payload.setup_name}] Stop {payload.stop_price} | Alvo {payload.target_price or '—'}",
                    )
                )
        db.commit()
        db.refresh(entry)
    return {"id": entry.id, "status": entry.status}


@router.patch("/journal/{entry_id}/close")
def close_journal_entry(entry_id: int, payload: JournalEntryClose, db: Session = Depends(get_db)):
    entry = db.get(TradeJournalEntry, entry_id)
    if not entry:
        raise HTTPException(status_code=404, detail="Entrada do diário não encontrada.")
    with sqlite_write_lock:
        entry.exit_date = payload.exit_date
        entry.exit_price = payload.exit_price
        entry.fees = float(entry.fees or 0.0) + float(payload.fees or 0.0)
        entry.status = "CLOSED"
        if payload.discipline_tag:
            entry.discipline_tag = payload.discipline_tag
        if payload.post_mortem:
            entry.post_mortem = payload.post_mortem
        db.commit()
    return {"id": entry.id, "status": "CLOSED"}


@router.delete("/journal/{entry_id}")
def delete_journal_entry(entry_id: int, db: Session = Depends(get_db)):
    entry = db.get(TradeJournalEntry, entry_id)
    if not entry:
        raise HTTPException(status_code=404, detail="Entrada do diário não encontrada.")
    with sqlite_write_lock:
        db.delete(entry)
        db.commit()
    return {"status": "deleted", "id": entry_id}


# ---------------------------------------------------------------------------
# Quant Lab: Optimization, Macro-Factor OLS, Pairs Trading, Stress/Monte Carlo
# ---------------------------------------------------------------------------
@router.post("/quant/optimize")
def post_quant_optimize(payload: OptimizationRequest, db: Session = Depends(get_db)):
    try:
        return optimize_portfolio(
            db=db,
            tickers=payload.tickers,
            method=payload.method,
            start_date=payload.start_date,
            end_date=payload.end_date,
            risk_free_rate=payload.risk_free_rate,
            base_currency=payload.base_currency,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.post("/quant/macro-factors")
def post_quant_macro_factors(payload: MacroFactorRequest):
    try:
        return run_macro_factor_regression(
            target_ticker=payload.target_ticker,
            factor_tickers=payload.factor_tickers,
            start_date=payload.start_date,
            end_date=payload.end_date,
            hac_lags=payload.hac_lags,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.post("/quant/pairs")
def post_quant_pairs(payload: PairsScanRequest):
    return scan_cointegrated_pairs(
        tickers=payload.tickers,
        lookback_days=payload.lookback_days,
        z_window=payload.z_window,
        max_pvalue=payload.max_pvalue,
    )


@router.post("/quant/stress")
def post_quant_stress(payload: StressMonteCarloRequest, db: Session = Depends(get_db)):
    tickers = payload.tickers or []
    weights = payload.weights
    if payload.portfolio_id is not None and not tickers:
        p = db.get(Portfolio, payload.portfolio_id)
        if not p:
            raise HTTPException(status_code=404, detail="Carteira não encontrada.")
        tickers = [pa.asset.ticker for pa in p.assets if pa.asset]
        w_raw = [pa.weight for pa in p.assets if pa.asset]
        if all(w is not None for w in w_raw) and sum(w_raw) > 0:
            weights = [float(w) for w in w_raw]
    if not tickers:
        raise HTTPException(status_code=400, detail="Informe portfolio_id ou lista de tickers.")
    try:
        return run_stress_and_monte_carlo(
            tickers=tickers,
            weights=weights,
            horizon_days=payload.horizon_days,
            n_sims=payload.n_sims,
            block_size=payload.block_size,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


# ---------------------------------------------------------------------------
# Alerts CRUD & Events
# ---------------------------------------------------------------------------
@router.get("/alerts")
def list_alerts(db: Session = Depends(get_db)):
    alerts = db.execute(select(MarketAlert).order_by(MarketAlert.id.desc())).scalars().all()
    events = db.execute(select(AlertEvent).order_by(AlertEvent.triggered_at.desc()).limit(30)).scalars().all()
    return {
        "alerts": [
            {
                "id": a.id,
                "ticker": a.ticker,
                "metric": a.metric,
                "operator": a.operator,
                "threshold": a.threshold,
                "label": a.label,
                "is_active": a.is_active,
                "last_triggered_at": a.last_triggered_at.isoformat() if a.last_triggered_at else None,
            }
            for a in alerts
        ],
        "events": [
            {
                "id": e.id,
                "alert_id": e.alert_id,
                "ticker": e.ticker,
                "message": e.message,
                "observed_value": e.observed_value,
                "triggered_at": e.triggered_at.isoformat(),
            }
            for e in events
        ],
    }


@router.post("/alerts", status_code=201)
def create_alert(payload: AlertCreate, db: Session = Depends(get_db)):
    alert = MarketAlert(
        ticker=payload.ticker.strip().upper(),
        metric=payload.metric,
        operator=payload.operator,
        threshold=payload.threshold,
        label=payload.label,
        is_active=True,
    )
    with sqlite_write_lock:
        db.add(alert)
        db.commit()
        db.refresh(alert)
    return {"id": alert.id, "ticker": alert.ticker, "status": "created"}


@router.delete("/alerts/{alert_id}")
def delete_alert(alert_id: int, db: Session = Depends(get_db)):
    a = db.get(MarketAlert, alert_id)
    if not a:
        raise HTTPException(status_code=404, detail="Alerta não encontrado.")
    with sqlite_write_lock:
        db.delete(a)
        db.commit()
    return {"status": "deleted", "id": alert_id}


# ---------------------------------------------------------------------------
# SSE Real-Time Delta Stream (Market-Hours Aware)
# ---------------------------------------------------------------------------
@router.get("/stream")
async def stream_market_deltas(
    request: Request,
    interval: int = Query(default=20, ge=5, le=120),
    portfolio_id: int | None = Query(default=None),
    auto_fetch: bool = Query(default=True),
    max_events: int | None = Query(default=None, description="Optional cap useful for automated tests"),
):
    """Server-Sent Events streaming ONLY changed quote deltas + triggered alerts."""

    async def event_generator():
        last_fingerprints: dict[str, tuple] = {}
        emitted = 0

        # Initial snapshot
        with db_session() as db:
            rows = _build_snapshot_rows(db, portfolio_id=portfolio_id)
            for r in rows:
                last_fingerprints[r["ticker"]] = (r["last_price"], r["change_pct"], r["volume"], r["fetched_at"])
        yield f"event: snapshot\ndata: {json.dumps({'count': len(rows), 'items': rows, 'ts': datetime.now(timezone.utc).isoformat()})}\n\n"
        emitted += 1
        if max_events is not None and emitted >= max_events:
            return

        while True:
            if await request.is_disconnected():
                break
            await asyncio.sleep(interval)
            if await request.is_disconnected():
                break

            deltas = []
            triggered = []
            refresh_meta = None
            if auto_fetch:
                t_list = list(last_fingerprints.keys()) or None

                def _bg_refresh():
                    with db_session() as bg_db:
                        return refresh_market_data(
                            bg_db,
                            t_list,
                            "5d",
                            False,
                            "15m",
                            False,
                            True,  # market_hours_only=True
                        )

                try:
                    refresh_meta = await asyncio.to_thread(_bg_refresh)
                except Exception as exc:
                    refresh_meta = {"status": f"error: {type(exc).__name__}"}

            with db_session() as db:
                triggered = evaluate_alerts(db)
                rows = _build_snapshot_rows(db, portfolio_id=portfolio_id)
                for r in rows:
                    fp = (r["last_price"], r["change_pct"], r["volume"], r["fetched_at"])
                    if last_fingerprints.get(r["ticker"]) != fp:
                        last_fingerprints[r["ticker"]] = fp
                        deltas.append(r)

            if deltas or triggered:
                payload = {
                    "deltas": deltas,
                    "alerts": triggered,
                    "refresh_status": refresh_meta.get("status") if refresh_meta else "cache",
                    "ts": datetime.now(timezone.utc).isoformat(),
                }
                yield f"event: delta\ndata: {json.dumps(payload)}\n\n"
            else:
                yield f"event: heartbeat\ndata: {json.dumps({'status': 'alive', 'refresh_status': refresh_meta.get('status') if refresh_meta else 'idle', 'ts': datetime.now(timezone.utc).isoformat()})}\n\n"

            emitted += 1
            if max_events is not None and emitted >= max_events:
                break

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "Connection": "keep-alive", "X-Accel-Buffering": "no"},
    )
