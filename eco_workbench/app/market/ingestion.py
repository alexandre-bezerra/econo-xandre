from __future__ import annotations

import json
import logging
import threading
from datetime import datetime, timedelta, timezone
from typing import Any

import numpy as np
import pandas as pd
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings
from app.db import sqlite_write_lock
from app.market.calendars import get_market_state
from app.market.lakehouse import MarketLakehouse, lakehouse as default_lakehouse
from app.market.models import AssetMetadata, CorporateAction, MarketQuoteCache
from app.market.providers import stooq_provider, yahoo_provider

logger = logging.getLogger(__name__)

# Global ingestion lock to prevent concurrent batch floods / Yahoo 429 bursts
_ingestion_lock = threading.Lock()


def _compute_rsi_last(closes: np.ndarray, period: int = 14) -> float | None:
    if len(closes) < period + 2:
        return None
    diffs = np.diff(closes)
    gains = np.where(diffs > 0, diffs, 0.0)
    losses = np.where(diffs < 0, -diffs, 0.0)
    avg_gain = pd.Series(gains).ewm(alpha=1.0 / period, adjust=False).mean().iloc[-1]
    avg_loss = pd.Series(losses).ewm(alpha=1.0 / period, adjust=False).mean().iloc[-1]
    if avg_loss == 0 and avg_gain == 0:
        return 50.0
    if avg_loss == 0:
        return 100.0
    rs = avg_gain / avg_loss
    return round(float(100.0 - (100.0 / (1.0 + rs))), 2)


def rebuild_quotes_cache_from_lakehouse(
    db: Session,
    tickers: list[str] | None = None,
    lh: MarketLakehouse | None = None,
    provider_name: str = "yahoo",
) -> int:
    """Compute fresh MarketQuoteCache rows directly from DuckDB daily series (including sparkline & RSI14)."""
    store = lh or default_lakehouse
    df = store.get_latest_snapshots_from_daily(tickers=tickers)
    if df.empty:
        return 0

    assets_map = {
        a.ticker: a
        for a in db.execute(select(AssetMetadata)).scalars().all()
    }
    now_utc = datetime.now(timezone.utc)
    updated = 0

    with sqlite_write_lock:
        for ticker, grp in df.groupby("ticker"):
            grp = grp.sort_values("trade_date")
            last = grp.iloc[-1]
            close_v = float(last["close"])
            prev_c = float(last["prev_close"]) if pd.notna(last["prev_close"]) else None
            open_v = float(last["open"]) if pd.notna(last["open"]) else None
            high_v = float(last["high"]) if pd.notna(last["high"]) else None
            low_v = float(last["low"]) if pd.notna(last["low"]) else None
            vol_v = float(last["volume"]) if pd.notna(last["volume"]) else 0.0
            avg_v20 = float(last["avg_vol_20d"]) if pd.notna(last["avg_vol_20d"]) and last["avg_vol_20d"] > 0 else None

            change_pct = round(((close_v / prev_c) - 1.0) * 100.0, 2) if prev_c and prev_c > 0 else None
            gap_pct = round(((open_v / prev_c) - 1.0) * 100.0, 2) if (open_v and prev_c and prev_c > 0) else None
            range_pct = round(((high_v - low_v) / low_v) * 100.0, 2) if (high_v and low_v and low_v > 0) else None
            rel_vol = round(vol_v / avg_v20, 2) if (avg_v20 and avg_v20 > 0) else None

            closes = grp["close"].astype(float).values
            spark = [round(float(x), 4) for x in closes[-20:]]
            rsi_14 = _compute_rsi_last(closes, period=14)

            asset = assets_map.get(str(ticker))
            cal_code = asset.calendar_code if asset else "XNYS"
            m_state, _ = get_market_state(cal_code, now_utc=now_utc)
            is_delayed = (cal_code in ("BVMF", "XCME")) or (m_state != "REGULAR")

            row = db.get(MarketQuoteCache, str(ticker))
            if row is None:
                row = MarketQuoteCache(ticker=str(ticker), last_price=close_v)
                db.add(row)
            row.last_price = round(close_v, 4)
            row.prev_close = round(prev_c, 4) if prev_c is not None else None
            row.open_price = round(open_v, 4) if open_v is not None else None
            row.day_high = round(high_v, 4) if high_v is not None else None
            row.day_low = round(low_v, 4) if low_v is not None else None
            row.volume = vol_v
            row.avg_volume_20d = round(avg_v20, 2) if avg_v20 is not None else None
            row.change_pct = change_pct
            row.gap_pct = gap_pct
            row.intraday_range_pct = range_pct
            row.rel_volume = rel_vol
            row.rsi_14 = rsi_14
            row.sparkline_json = json.dumps(spark)
            row.market_state = m_state
            row.is_delayed = is_delayed
            row.provider = provider_name
            row.fetched_at = now_utc
            updated += 1
        db.commit()
    return updated


def refresh_market_data(
    db: Session,
    tickers: list[str] | None = None,
    period: str = "2y",
    include_intraday: bool = False,
    intraday_interval: str = "15m",
    enrich_metadata: bool = False,
    market_hours_only: bool = False,
    lh: MarketLakehouse | None = None,
) -> dict[str, Any]:
    """
    Coordinated batch refresh guarded by lock:
    1. Resolves active tickers (optionally skipping closed exchanges when polling via SSE)
    2. Downloads daily OHLCV (+ corporate actions) via YahooProvider with Stooq fallback
    3. Optionally downloads intraday bars into DuckDB/Parquet
    4. Rebuilds MarketQuoteCache and optionally enriches stale Yahoo sector/industry metadata
    """
    store = lh or default_lakehouse
    if not _ingestion_lock.acquire(blocking=False):
        return {"status": "busy", "message": "Atualização em lote já em andamento.", "updated_quotes": 0}

    try:
        query = select(AssetMetadata).where(AssetMetadata.is_active == True)  # noqa: E712
        if tickers:
            clean = [t.strip().upper() for t in tickers if t.strip()]
            query = query.where(AssetMetadata.ticker.in_(clean))
        assets = db.execute(query).scalars().all()
        if not assets:
            return {"status": "empty", "updated_quotes": 0, "daily_rows": 0}

        now_utc = datetime.now(timezone.utc)
        target_assets = []
        skipped_closed = 0
        for a in assets:
            if market_hours_only:
                _, is_open = get_market_state(a.calendar_code, now_utc=now_utc)
                if not is_open:
                    skipped_closed += 1
                    continue
            target_assets.append(a)

        if not target_assets:
            return {
                "status": "market_closed",
                "skipped_closed": skipped_closed,
                "updated_quotes": 0,
                "daily_rows": 0,
                "breaker_status": yahoo_provider.breaker.status,
            }

        target_tickers = [a.ticker for a in target_assets]
        currency_map = {a.ticker: a.currency for a in target_assets}

        df_daily, actions = yahoo_provider.download_daily_batch(target_tickers, period=period)
        fetched_tickers = set(df_daily["ticker"].unique()) if not df_daily.empty else set()
        missing_tickers = [t for t in target_tickers if t not in fetched_tickers]

        # Stooq fallback for up to 10 missing tickers when Yahoo skips/rate-limits
        fallback_frames = []
        for mt in missing_tickers[:10]:
            fb = stooq_provider.download_daily(mt)
            if not fb.empty:
                fallback_frames.append(fb)
        if fallback_frames:
            df_fb = pd.concat(fallback_frames, ignore_index=True)
            df_daily = pd.concat([df_daily, df_fb], ignore_index=True) if not df_daily.empty else df_fb

        daily_rows = 0
        if not df_daily.empty:
            df_daily["currency"] = df_daily["ticker"].map(currency_map).fillna("BRL")
            daily_rows = store.upsert_daily_prices(df_daily, sync_parquet=True)

        # Save corporate actions (dividends / splits)
        actions_saved = 0
        if actions:
            with sqlite_write_lock:
                for act in actions:
                    exists = db.execute(
                        select(CorporateAction).where(
                            CorporateAction.ticker == act["ticker"],
                            CorporateAction.ex_date == act["ex_date"],
                            CorporateAction.action_type == act["action_type"],
                        )
                    ).scalar_one_or_none()
                    if exists is None:
                        db.add(
                            CorporateAction(
                                ticker=act["ticker"],
                                ex_date=act["ex_date"],
                                action_type=act["action_type"],
                                value=act["value"],
                                currency=currency_map.get(act["ticker"], "BRL"),
                            )
                        )
                        actions_saved += 1
                    else:
                        exists.value = act["value"]
                db.commit()

        intraday_rows = 0
        if include_intraday:
            df_intra = yahoo_provider.download_intraday_batch(target_tickers, period="5d", interval=intraday_interval)
            if not df_intra.empty:
                intraday_rows = store.upsert_intraday_prices(df_intra, sync_parquet=True)

        updated_quotes = rebuild_quotes_cache_from_lakehouse(db, tickers=target_tickers, lh=store)

        # Lazy metadata enrichment (rate-limit safe: max 8 stale assets per refresh call)
        enriched = 0
        if enrich_metadata:
            ttl_cutoff = now_utc - timedelta(days=settings.metadata_ttl_days)
            stale = [
                a
                for a in target_assets
                if a.metadata_fetched_at is None
                or (a.metadata_fetched_at.replace(tzinfo=timezone.utc) if a.metadata_fetched_at.tzinfo is None else a.metadata_fetched_at) < ttl_cutoff
            ][:8]
            for a in stale:
                meta = yahoo_provider.fetch_metadata_single(a.ticker)
                if meta:
                    with sqlite_write_lock:
                        if not a.name or a.name == a.ticker:
                            a.name = meta["name"]
                        if meta.get("yahoo_sector"):
                            a.yahoo_sector = meta["yahoo_sector"]
                        if meta.get("yahoo_industry"):
                            a.yahoo_industry = meta["yahoo_industry"]
                        a.metadata_fetched_at = now_utc
                        db.commit()
                    enriched += 1

        return {
            "status": "ok",
            "requested_tickers": len(target_tickers),
            "skipped_closed": skipped_closed,
            "daily_rows": daily_rows,
            "intraday_rows": intraday_rows,
            "corporate_actions_added": actions_saved,
            "updated_quotes": updated_quotes,
            "metadata_enriched": enriched,
            "breaker_status": yahoo_provider.breaker.status,
            "timestamp": now_utc.isoformat(),
        }
    finally:
        _ingestion_lock.release()
