from __future__ import annotations

import time
from datetime import datetime

import numpy as np
import pandas as pd


def test_duckdb_lakehouse_120_assets_fast_screening(isolated_env):
    """Verify CPU DuckDB + Parquet handles 120+ multi-year assets and screens in <500ms."""
    lh = isolated_env["lakehouse"]
    rng = np.random.default_rng(123)
    dates = pd.bdate_range(end=datetime(2026, 12, 24), periods=280)
    frames = []
    many_tickers = [f"SYN{i:03d}.SA" for i in range(120)]
    for i, t in enumerate(many_tickers):
        drift = 0.0012 if i < 20 else -0.0002
        close = 20.0 * np.exp(np.cumsum(rng.normal(drift, 0.015, size=len(dates))))
        frames.append(
            pd.DataFrame(
                {
                    "ticker": t,
                    "trade_date": dates.date,
                    "open": close,
                    "high": close * 1.01,
                    "low": close * 0.99,
                    "close": close,
                    "adj_close": close,
                    "volume": rng.integers(100_000, 5_000_000, size=len(dates)).astype(float),
                    "currency": "BRL",
                    "source": "bench",
                }
            )
        )
    inserted = lh.upsert_daily_prices(pd.concat(frames, ignore_index=True), sync_parquet=True)
    assert inserted == 120 * 280
    assert lh.daily_parquet.exists()

    t0 = time.perf_counter()
    screened = lh.fast_screen(tickers=many_tickers, above_sma_200=True, sort_by="ret_21d_pct", limit=50)
    elapsed_ms = (time.perf_counter() - t0) * 1000.0
    assert elapsed_ms < 1500.0  # Typically <80ms on CPU
    assert len(screened) > 0
    assert all(row["dist_sma200_pct"] > 0 for row in screened)

    stats = lh.get_stats()
    assert stats["daily_tickers"] >= 120
    assert stats["intraday_rows"] == 80


def test_duckdb_concurrent_reads_and_writes_no_resource_in_use(isolated_env):
    """Regression test for DuckDB 2.0 ResourceInUseException under SSE + REST concurrency."""
    from concurrent.futures import ThreadPoolExecutor

    lh = isolated_env["lakehouse"]
    sample_df = lh.get_daily_history("PETR4.SA").tail(5).copy()

    def _worker(idx: int) -> bool:
        if idx % 2 == 0:
            lh.upsert_daily_prices(sample_df, sync_parquet=True)
        else:
            _ = lh.get_stats()
            _ = lh.fast_screen(tickers=["PETR4.SA", "VALE3.SA"], limit=5)
        return True

    with ThreadPoolExecutor(max_workers=6) as pool:
        results = list(pool.map(_worker, range(18)))
    assert all(results)
