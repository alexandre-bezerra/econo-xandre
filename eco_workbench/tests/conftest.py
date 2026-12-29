from __future__ import annotations

from datetime import datetime, timedelta
from pathlib import Path

import numpy as np
import pandas as pd
import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import sessionmaker

import app.db as app_db
import app.market.ingestion as m_ing
import app.market.lakehouse as m_lh
import app.market.metrics as m_metrics
import app.market.portfolio_engine as m_port
import app.market.quant_lab as m_quant
import app.market.router as m_router
import app.market.trader_ops as m_tops
import app.ai.copilot as m_copilot
from app.main import app
from app.market.lakehouse import MarketLakehouse
from app.market.seed import seed_initial_data


def _make_synthetic_ohlcv(tickers: list[str], n_days: int = 320, seed: int = 42) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    dates = pd.bdate_range(end=datetime(2026, 12, 24), periods=n_days)
    frames = []

    # Shared market factor so correlations & cointegration are realistic
    market_shock = rng.normal(0.0004, 0.011, size=n_days)
    base_itub = 30.0 * np.exp(np.cumsum(market_shock + rng.normal(0.0, 0.006, size=n_days)))

    for idx, t in enumerate(tickers):
        if t == "ITUB4.SA":
            close = base_itub
        elif t == "BBDC4.SA":
            # Explicitly cointegrated with ITUB4.SA (mean-reverting spread)
            spread = np.zeros(n_days)
            for k in range(1, n_days):
                spread[k] = 0.78 * spread[k - 1] + rng.normal(0.0, 0.015)
            close = 0.55 * base_itub * np.exp(spread)
        elif t == "USDBRL=X":
            close = 5.0 + np.cumsum(rng.normal(0.001, 0.025, size=n_days))
            close = np.clip(close, 4.2, 6.8)
        elif t == "^BVSP":
            close = 120000.0 * np.exp(np.cumsum(market_shock + rng.normal(0.0, 0.004, size=n_days)))
        else:
            drift = 0.0003 + (idx % 5) * 0.00015
            vol = 0.012 + (idx % 4) * 0.004
            beta = 0.4 + (idx % 5) * 0.25
            r = drift + beta * market_shock + rng.normal(0.0, vol, size=n_days)
            start_px = 25.0 + (idx % 10) * 15.0
            close = start_px * np.exp(np.cumsum(r))

        high = close * (1.0 + np.abs(rng.normal(0.008, 0.004, size=n_days)))
        low = close * (1.0 - np.abs(rng.normal(0.008, 0.004, size=n_days)))
        open_p = close * (1.0 + rng.normal(0.0, 0.004, size=n_days))
        vol_arr = rng.integers(500_000, 12_000_000, size=n_days).astype(float)
        # Simulate dividend adjustment ratio slightly drifting over time
        adj_close = close * np.linspace(0.94, 1.0, n_days)

        frames.append(
            pd.DataFrame(
                {
                    "ticker": t,
                    "trade_date": dates.date,
                    "open": open_p,
                    "high": np.maximum(high, np.maximum(open_p, close)),
                    "low": np.minimum(low, np.minimum(open_p, close)),
                    "close": close,
                    "adj_close": adj_close,
                    "volume": vol_arr,
                    "currency": "USD" if (not t.endswith(".SA") and t not in ("^BVSP", "USDBRL=X", "EURBRL=X")) else "BRL",
                    "source": "synthetic",
                }
            )
        )
    return pd.concat(frames, ignore_index=True)


@pytest.fixture()
def isolated_env(tmp_path: Path, monkeypatch):
    """Provides isolated SQLite WAL + DuckDB/Parquet lakehouse populated with synthetic data."""
    sqlite_file = tmp_path / "test_eco.db"
    test_engine = app_db.build_engine(f"sqlite:///{sqlite_file.as_posix()}")
    TestSession = sessionmaker(bind=test_engine, autoflush=False, autocommit=False, expire_on_commit=False)

    monkeypatch.setattr(app_db, "engine", test_engine)
    monkeypatch.setattr(app_db, "SessionLocal", TestSession)
    app_db.init_db(test_engine)

    test_lh = MarketLakehouse(duckdb_path=tmp_path / "test_analytics.duckdb", lakehouse_dir=tmp_path / "lakehouse")
    for mod in (m_lh, m_ing, m_metrics, m_port, m_quant, m_router, m_tops, m_copilot):
        if hasattr(mod, "lakehouse"):
            monkeypatch.setattr(mod, "lakehouse", test_lh)
        if hasattr(mod, "default_lakehouse"):
            monkeypatch.setattr(mod, "default_lakehouse", test_lh)

    # Seed metadata & starter portfolios
    with TestSession() as db:
        seed_initial_data(db)
        tickers = [
            "^BVSP", "^GSPC", "USDBRL=X", "BZ=F", "GC=F",
            "PETR4.SA", "VALE3.SA", "ITUB4.SA", "BBDC4.SA", "BBAS3.SA",
            "WEGE3.SA", "ELET3.SA", "TAEE11.SA", "IVVB11.SA", "AAPL", "MSFT", "NVDA",
        ]
        df_daily = _make_synthetic_ohlcv(tickers, n_days=320)
        test_lh.upsert_daily_prices(df_daily, sync_parquet=True)

        # Also add intraday 15m bars for PETR4.SA
        ts_idx = pd.date_range(end=datetime(2026, 12, 24, 17, 0), periods=80, freq="15min")
        base_px = np.linspace(37.5, 39.2, len(ts_idx))
        df_intra = pd.DataFrame(
            {
                "ticker": "PETR4.SA",
                "ts": ts_idx,
                "interval": "15m",
                "open": base_px - 0.05,
                "high": base_px + 0.12,
                "low": base_px - 0.10,
                "close": base_px,
                "volume": np.full(len(ts_idx), 180000.0),
            }
        )
        test_lh.upsert_intraday_prices(df_intra, sync_parquet=True)
        m_ing.rebuild_quotes_cache_from_lakehouse(db, tickers=tickers, lh=test_lh)

    def _override_get_db():
        db = TestSession()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[app_db.get_db] = _override_get_db
    client = TestClient(app)

    yield {"client": client, "Session": TestSession, "lakehouse": test_lh, "tmp_path": tmp_path}

    app.dependency_overrides.clear()
    test_lh.close()
    test_engine.dispose()
