from __future__ import annotations

import threading
from pathlib import Path
from typing import Any

import duckdb
import numpy as np
import pandas as pd

from app.config import settings


class MarketLakehouse:
    """
    Embedded DuckDB + Apache Parquet OLAP Lakehouse optimized for CPU/RAM.
    Handles hundreds of assets with multi-year daily & intraday OHLCV and sub-50ms screening.
    """

    def __init__(self, duckdb_path: Path | None = None, lakehouse_dir: Path | None = None) -> None:
        self.duckdb_path = Path(duckdb_path or settings.duckdb_path)
        self.lakehouse_dir = Path(lakehouse_dir or settings.lakehouse_dir)
        self.lakehouse_dir.mkdir(parents=True, exist_ok=True)
        self.daily_parquet = self.lakehouse_dir / "prices_daily.parquet"
        self.intraday_parquet = self.lakehouse_dir / "prices_intraday.parquet"
        self._lock = threading.RLock()
        self._conn: duckdb.DuckDBPyConnection | None = None
        self._schema_ready = False

    def _get_conn(self) -> duckdb.DuckDBPyConnection:
        with self._lock:
            if self._conn is None:
                self._conn = duckdb.connect(str(self.duckdb_path))
            if not self._schema_ready:
                self._init_schema()
                self._schema_ready = True
            return self._conn

    def _init_schema(self) -> None:
        with self._lock:
            cur = self._conn.cursor()
            try:
                cur.execute("PRAGMA threads=4;").fetchall()
                cur.execute(
                    """
                    CREATE TABLE IF NOT EXISTS prices_daily (
                        ticker VARCHAR NOT NULL,
                        trade_date DATE NOT NULL,
                        open DOUBLE,
                        high DOUBLE,
                        low DOUBLE,
                        close DOUBLE,
                        adj_close DOUBLE,
                        volume DOUBLE,
                        currency VARCHAR DEFAULT 'BRL',
                        source VARCHAR DEFAULT 'yahoo',
                        PRIMARY KEY (ticker, trade_date)
                    );
                    """
                ).fetchall()
                cur.execute(
                    """
                    CREATE TABLE IF NOT EXISTS prices_intraday (
                        ticker VARCHAR NOT NULL,
                        ts TIMESTAMP NOT NULL,
                        interval VARCHAR NOT NULL,
                        open DOUBLE,
                        high DOUBLE,
                        low DOUBLE,
                        close DOUBLE,
                        volume DOUBLE,
                        PRIMARY KEY (ticker, ts, interval)
                    );
                    """
                ).fetchall()
            finally:
                cur.close()

    def close(self) -> None:
        with self._lock:
            if self._conn is not None:
                try:
                    self._conn.close()
                except Exception:
                    pass
                self._conn = None
                self._schema_ready = False

    def upsert_daily_prices(self, df: pd.DataFrame, sync_parquet: bool = True) -> int:
        """Upsert OHLCV daily rows into DuckDB and optionally snapshot to Parquet."""
        if df is None or df.empty:
            return 0
        work = df.copy()
        work["trade_date"] = pd.to_datetime(work["trade_date"]).dt.date
        if "adj_close" not in work.columns:
            work["adj_close"] = work["close"]
        if "volume" not in work.columns:
            work["volume"] = 0.0
        if "currency" not in work.columns:
            work["currency"] = "BRL"
        if "source" not in work.columns:
            work["source"] = "yahoo"

        cols = ["ticker", "trade_date", "open", "high", "low", "close", "adj_close", "volume", "currency", "source"]
        work = work[cols].dropna(subset=["ticker", "trade_date", "close"])
        work = work.drop_duplicates(subset=["ticker", "trade_date"], keep="last")
        if work.empty:
            return 0

        with self._lock:
            cur = self._get_conn().cursor()
            try:
                cur.register("_tmp_daily", work)
                cur.execute(
                    """
                    INSERT OR REPLACE INTO prices_daily
                    SELECT ticker, trade_date, open, high, low, close, adj_close, volume, currency, source
                    FROM _tmp_daily;
                    """
                ).fetchall()
                cur.unregister("_tmp_daily")
                if sync_parquet:
                    tmp_pq = self.daily_parquet.with_suffix(".tmp.parquet")
                    cur.execute(
                        f"COPY (SELECT * FROM prices_daily ORDER BY ticker, trade_date) "
                        f"TO '{tmp_pq.as_posix()}' (FORMAT PARQUET, COMPRESSION ZSTD);"
                    ).fetchall()
                    tmp_pq.replace(self.daily_parquet)
            finally:
                cur.close()
        return len(work)

    def upsert_intraday_prices(self, df: pd.DataFrame, sync_parquet: bool = True) -> int:
        """Upsert intraday OHLCV bars (e.g. 5m, 15m, 60m) into DuckDB + Parquet."""
        if df is None or df.empty:
            return 0
        work = df.copy()
        work["ts"] = pd.to_datetime(work["ts"]).dt.tz_localize(None)
        if "interval" not in work.columns:
            work["interval"] = "15m"
        if "volume" not in work.columns:
            work["volume"] = 0.0

        cols = ["ticker", "ts", "interval", "open", "high", "low", "close", "volume"]
        work = work[cols].dropna(subset=["ticker", "ts", "close"])
        work = work.drop_duplicates(subset=["ticker", "ts", "interval"], keep="last")
        if work.empty:
            return 0

        with self._lock:
            cur = self._get_conn().cursor()
            try:
                cur.register("_tmp_intraday", work)
                cur.execute(
                    """
                    INSERT OR REPLACE INTO prices_intraday
                    SELECT ticker, ts, interval, open, high, low, close, volume
                    FROM _tmp_intraday;
                    """
                ).fetchall()
                cur.unregister("_tmp_intraday")
                if sync_parquet:
                    tmp_pq = self.intraday_parquet.with_suffix(".tmp.parquet")
                    cur.execute(
                        f"COPY (SELECT * FROM prices_intraday ORDER BY ticker, interval, ts) "
                        f"TO '{tmp_pq.as_posix()}' (FORMAT PARQUET, COMPRESSION ZSTD);"
                    ).fetchall()
                    tmp_pq.replace(self.intraday_parquet)
            finally:
                cur.close()
        return len(work)

    def get_daily_history(
        self,
        ticker: str,
        start_date: str | None = None,
        end_date: str | None = None,
    ) -> pd.DataFrame:
        sql = "SELECT ticker, trade_date, open, high, low, close, adj_close, volume, currency, source FROM prices_daily WHERE ticker = ?"
        params: list[Any] = [ticker]
        if start_date:
            sql += " AND trade_date >= CAST(? AS DATE)"
            params.append(start_date)
        if end_date:
            sql += " AND trade_date <= CAST(? AS DATE)"
            params.append(end_date)
        sql += " ORDER BY trade_date ASC"
        with self._lock:
            cur = self._get_conn().cursor()
            try:
                df = cur.execute(sql, params).df()
            finally:
                cur.close()
        if not df.empty:
            df["trade_date"] = pd.to_datetime(df["trade_date"])
        return df

    def get_intraday_history(
        self,
        ticker: str,
        interval: str = "15m",
        limit: int = 500,
    ) -> pd.DataFrame:
        sql = """
            SELECT ticker, ts, interval, open, high, low, close, volume
            FROM (
                SELECT * FROM prices_intraday
                WHERE ticker = ? AND interval = ?
                ORDER BY ts DESC
                LIMIT ?
            ) sub
            ORDER BY ts ASC
        """
        with self._lock:
            cur = self._get_conn().cursor()
            try:
                df = cur.execute(sql, [ticker, interval, limit]).df()
            finally:
                cur.close()
        return df

    def get_multi_ticker_prices(
        self,
        tickers: list[str],
        start_date: str | None = None,
        end_date: str | None = None,
        price_col: str = "adj_close",
    ) -> pd.DataFrame:
        """Return wide DataFrame indexed by trade_date with columns = tickers."""
        if not tickers:
            return pd.DataFrame()
        col = "adj_close" if price_col not in ("close", "adj_close") else price_col
        placeholders = ",".join(["?"] * len(tickers))
        sql = f"SELECT ticker, trade_date, {col} AS px FROM prices_daily WHERE ticker IN ({placeholders})"
        params: list[Any] = list(tickers)
        if start_date:
            sql += " AND trade_date >= CAST(? AS DATE)"
            params.append(start_date)
        if end_date:
            sql += " AND trade_date <= CAST(? AS DATE)"
            params.append(end_date)
        sql += " ORDER BY trade_date ASC"
        with self._lock:
            cur = self._get_conn().cursor()
            try:
                df = cur.execute(sql, params).df()
            finally:
                cur.close()
        if df.empty:
            return pd.DataFrame()
        df["trade_date"] = pd.to_datetime(df["trade_date"])
        pivoted = df.pivot(index="trade_date", columns="ticker", values="px").sort_index()
        return pivoted

    def get_latest_snapshots_from_daily(self, tickers: list[str] | None = None) -> pd.DataFrame:
        """Compute latest close, prev_close, open, high, low, avg_vol_20d and 20-bar sparkline via DuckDB."""
        where_clause = ""
        params: list[Any] = []
        if tickers:
            placeholders = ",".join(["?"] * len(tickers))
            where_clause = f"WHERE ticker IN ({placeholders})"
            params.extend(tickers)

        sql = f"""
        WITH ranked AS (
            SELECT
                ticker,
                trade_date,
                open,
                high,
                low,
                close,
                adj_close,
                volume,
                ROW_NUMBER() OVER (PARTITION BY ticker ORDER BY trade_date DESC) AS rn,
                LAG(close) OVER (PARTITION BY ticker ORDER BY trade_date ASC) AS prev_close,
                AVG(volume) OVER (
                    PARTITION BY ticker ORDER BY trade_date ASC
                    ROWS BETWEEN 20 PRECEDING AND 1 PRECEDING
                ) AS avg_vol_20d
            FROM prices_daily
            {where_clause}
        )
        SELECT * FROM ranked WHERE rn <= 25 ORDER BY ticker, trade_date ASC
        """
        with self._lock:
            cur = self._get_conn().cursor()
            try:
                return cur.execute(sql, params).df()
            finally:
                cur.close()

    def fast_screen(
        self,
        tickers: list[str] | None = None,
        min_ret_21d: float | None = None,
        max_ret_21d: float | None = None,
        min_ret_252d: float | None = None,
        min_rsi_14: float | None = None,
        max_rsi_14: float | None = None,
        min_rel_volume: float | None = None,
        max_vol_60d: float | None = None,
        above_sma_50: bool | None = None,
        above_sma_200: bool | None = None,
        sort_by: str = "ret_21d_pct",
        sort_dir: str = "desc",
        limit: int = 200,
    ) -> list[dict[str, Any]]:
        """
        Ultra-fast DuckDB vectorized SQL screener across hundreds of assets.
        Computes returns (1d/5d/21d/63d/252d), SMA50/200 distance, RSI14, 60d annualized vol,
        52-week high drawdown, and relative volume in one pass.
        """
        where_clause = ""
        params: list[Any] = []
        if tickers is not None:
            if not tickers:
                return []
            placeholders = ",".join(["?"] * len(tickers))
            where_clause = f"WHERE ticker IN ({placeholders})"
            params.extend(tickers)

        sql = f"""
        WITH base AS (
            SELECT
                ticker,
                trade_date,
                close,
                adj_close,
                volume,
                LAG(adj_close, 1) OVER (PARTITION BY ticker ORDER BY trade_date) AS p1,
                LAG(adj_close, 5) OVER (PARTITION BY ticker ORDER BY trade_date) AS p5,
                LAG(adj_close, 21) OVER (PARTITION BY ticker ORDER BY trade_date) AS p21,
                LAG(adj_close, 63) OVER (PARTITION BY ticker ORDER BY trade_date) AS p63,
                LAG(adj_close, 252) OVER (PARTITION BY ticker ORDER BY trade_date) AS p252,
                AVG(close) OVER (PARTITION BY ticker ORDER BY trade_date ROWS BETWEEN 49 PRECEDING AND CURRENT ROW) AS sma50,
                AVG(close) OVER (PARTITION BY ticker ORDER BY trade_date ROWS BETWEEN 199 PRECEDING AND CURRENT ROW) AS sma200,
                AVG(volume) OVER (PARTITION BY ticker ORDER BY trade_date ROWS BETWEEN 20 PRECEDING AND 1 PRECEDING) AS avg_vol20,
                MAX(adj_close) OVER (PARTITION BY ticker ORDER BY trade_date ROWS BETWEEN 251 PRECEDING AND CURRENT ROW) AS high_52w,
                (adj_close / NULLIF(LAG(adj_close, 1) OVER (PARTITION BY ticker ORDER BY trade_date), 0) - 1.0) AS daily_ret,
                GREATEST(adj_close - COALESCE(LAG(adj_close, 1) OVER (PARTITION BY ticker ORDER BY trade_date), adj_close), 0.0) AS gain,
                GREATEST(COALESCE(LAG(adj_close, 1) OVER (PARTITION BY ticker ORDER BY trade_date), adj_close) - adj_close, 0.0) AS loss
            FROM prices_daily
            {where_clause}
        ),
        enriched AS (
            SELECT
                *,
                STDDEV_SAMP(daily_ret) OVER (PARTITION BY ticker ORDER BY trade_date ROWS BETWEEN 59 PRECEDING AND CURRENT ROW) * SQRT(252.0) * 100.0 AS vol_60d_pct,
                AVG(gain) OVER (PARTITION BY ticker ORDER BY trade_date ROWS BETWEEN 13 PRECEDING AND CURRENT ROW) AS avg_gain14,
                AVG(loss) OVER (PARTITION BY ticker ORDER BY trade_date ROWS BETWEEN 13 PRECEDING AND CURRENT ROW) AS avg_loss14,
                ROW_NUMBER() OVER (PARTITION BY ticker ORDER BY trade_date DESC) AS rn
            FROM base
        )
        SELECT
            ticker,
            CAST(trade_date AS VARCHAR) AS trade_date,
            ROUND(close, 4) AS last_price,
            ROUND((adj_close / NULLIF(p1, 0) - 1.0) * 100.0, 2) AS ret_1d_pct,
            ROUND((adj_close / NULLIF(p5, 0) - 1.0) * 100.0, 2) AS ret_5d_pct,
            ROUND((adj_close / NULLIF(p21, 0) - 1.0) * 100.0, 2) AS ret_21d_pct,
            ROUND((adj_close / NULLIF(p63, 0) - 1.0) * 100.0, 2) AS ret_63d_pct,
            ROUND((adj_close / NULLIF(p252, 0) - 1.0) * 100.0, 2) AS ret_252d_pct,
            ROUND((close / NULLIF(sma50, 0) - 1.0) * 100.0, 2) AS dist_sma50_pct,
            ROUND((close / NULLIF(sma200, 0) - 1.0) * 100.0, 2) AS dist_sma200_pct,
            ROUND(CASE
                WHEN avg_loss14 IS NULL OR avg_gain14 IS NULL THEN NULL
                WHEN avg_loss14 = 0 AND avg_gain14 = 0 THEN 50.0
                WHEN avg_loss14 = 0 THEN 100.0
                ELSE 100.0 - (100.0 / (1.0 + (avg_gain14 / avg_loss14)))
            END, 2) AS rsi_14,
            ROUND(vol_60d_pct, 2) AS vol_60d_pct,
            ROUND((adj_close / NULLIF(high_52w, 0) - 1.0) * 100.0, 2) AS dd_from_52w_pct,
            ROUND(volume / NULLIF(avg_vol20, 0), 2) AS rel_volume
        FROM enriched
        WHERE rn = 1
        """
        with self._lock:
            cur = self._get_conn().cursor()
            try:
                df = cur.execute(sql, params).df()
            finally:
                cur.close()

        if df.empty:
            return []

        # Apply screener predicates cleanly in Pandas
        if min_ret_21d is not None:
            df = df[df["ret_21d_pct"] >= min_ret_21d]
        if max_ret_21d is not None:
            df = df[df["ret_21d_pct"] <= max_ret_21d]
        if min_ret_252d is not None:
            df = df[df["ret_252d_pct"] >= min_ret_252d]
        if min_rsi_14 is not None:
            df = df[df["rsi_14"] >= min_rsi_14]
        if max_rsi_14 is not None:
            df = df[df["rsi_14"] <= max_rsi_14]
        if min_rel_volume is not None:
            df = df[df["rel_volume"] >= min_rel_volume]
        if max_vol_60d is not None:
            df = df[df["vol_60d_pct"] <= max_vol_60d]
        if above_sma_50 is True:
            df = df[df["dist_sma50_pct"] > 0]
        elif above_sma_50 is False:
            df = df[df["dist_sma50_pct"] <= 0]
        if above_sma_200 is True:
            df = df[df["dist_sma200_pct"] > 0]
        elif above_sma_200 is False:
            df = df[df["dist_sma200_pct"] <= 0]

        allowed_sort = {
            "ticker",
            "last_price",
            "ret_1d_pct",
            "ret_5d_pct",
            "ret_21d_pct",
            "ret_63d_pct",
            "ret_252d_pct",
            "dist_sma50_pct",
            "dist_sma200_pct",
            "rsi_14",
            "vol_60d_pct",
            "dd_from_52w_pct",
            "rel_volume",
        }
        col = sort_by if sort_by in allowed_sort else "ret_21d_pct"
        df = df.sort_values(by=col, ascending=(sort_dir == "asc"), na_position="last").head(limit)
        df = df.replace({np.nan: None})
        return df.to_dict(orient="records")

    def get_stats(self) -> dict[str, Any]:
        with self._lock:
            cur = self._get_conn().cursor()
            try:
                d_row = cur.execute(
                    "SELECT COUNT(*), COUNT(DISTINCT ticker), MIN(trade_date), MAX(trade_date) FROM prices_daily"
                ).fetchone()
                i_row = cur.execute(
                    "SELECT COUNT(*), COUNT(DISTINCT ticker), MIN(ts), MAX(ts) FROM prices_intraday"
                ).fetchone()
            finally:
                cur.close()
        return {
            "daily_rows": int(d_row[0] or 0),
            "daily_tickers": int(d_row[1] or 0),
            "daily_min_date": str(d_row[2]) if d_row[2] else None,
            "daily_max_date": str(d_row[3]) if d_row[3] else None,
            "intraday_rows": int(i_row[0] or 0),
            "intraday_tickers": int(i_row[1] or 0),
            "daily_parquet_kb": round(self.daily_parquet.stat().st_size / 1024, 1) if self.daily_parquet.exists() else 0.0,
            "intraday_parquet_kb": round(self.intraday_parquet.stat().st_size / 1024, 1) if self.intraday_parquet.exists() else 0.0,
        }


# Singleton instance (overridden cleanly in tests)
lakehouse = MarketLakehouse()
