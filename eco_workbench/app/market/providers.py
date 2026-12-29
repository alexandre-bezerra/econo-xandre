from __future__ import annotations

import io
import logging
import threading
import time
from datetime import datetime, timedelta, timezone
from typing import Any

import httpx
import numpy as np
import pandas as pd
import yfinance as yf

try:
    from curl_cffi import requests as cffi_requests
except Exception:
    cffi_requests = None

logger = logging.getLogger(__name__)


class CircuitBreaker:
    """Protects Yahoo Finance against 429 bursts with automatic cooldown."""

    def __init__(self, fail_threshold: int = 3, cooldown_seconds: int = 120) -> None:
        self.fail_threshold = fail_threshold
        self.cooldown_seconds = cooldown_seconds
        self._failures = 0
        self._open_until: float = 0.0
        self._lock = threading.Lock()

    def allow(self) -> bool:
        with self._lock:
            if time.monotonic() < self._open_until:
                return False
            return True

    def record_success(self) -> None:
        with self._lock:
            self._failures = 0
            self._open_until = 0.0

    def record_failure(self, is_rate_limit: bool = False) -> None:
        with self._lock:
            self._failures += 2 if is_rate_limit else 1
            if self._failures >= self.fail_threshold:
                self._open_until = time.monotonic() + self.cooldown_seconds
                logger.warning("Yahoo circuit breaker OPEN for %ss.", self.cooldown_seconds)

    @property
    def status(self) -> str:
        return "OPEN" if not self.allow() else "CLOSED"


class YahooProvider:
    """
    Resilient Yahoo Finance batch adapter:
    - curl_cffi Chrome impersonation to prevent TLS fingerprint 429 blocks
    - explicit auto_adjust=False to preserve raw OHLC and adj_close separately
    - chunked batch downloads with exponential backoff & circuit breaker
    """

    def __init__(self) -> None:
        self.breaker = CircuitBreaker(fail_threshold=3, cooldown_seconds=90)
        self._session = None
        self._session_lock = threading.Lock()

    def _get_session(self):
        if cffi_requests is None:
            return None
        with self._session_lock:
            if self._session is None:
                try:
                    self._session = cffi_requests.Session(impersonate="chrome")
                except Exception:
                    self._session = None
            return self._session

    def download_daily_batch(
        self,
        tickers: list[str],
        period: str = "2y",
        chunk_size: int = 25,
    ) -> tuple[pd.DataFrame, list[dict[str, Any]]]:
        """Download daily OHLCV (raw + Adj Close) and corporate actions in safe chunks."""
        if not tickers or not self.breaker.allow():
            return pd.DataFrame(), []

        all_frames: list[pd.DataFrame] = []
        actions_out: list[dict[str, Any]] = []
        clean_tickers = list(dict.fromkeys([t.strip().upper() for t in tickers if t.strip()]))

        for i in range(0, len(clean_tickers), chunk_size):
            chunk = clean_tickers[i : i + chunk_size]
            df_raw = self._download_with_retry(chunk, period=period, interval="1d", actions=True)
            if df_raw is None or df_raw.empty:
                continue
            parsed_df, parsed_actions = self._normalize_yf_frame(df_raw, chunk, is_intraday=False)
            if not parsed_df.empty:
                all_frames.append(parsed_df)
            actions_out.extend(parsed_actions)
            if i + chunk_size < len(clean_tickers):
                time.sleep(0.4)

        combined = pd.concat(all_frames, ignore_index=True) if all_frames else pd.DataFrame()
        return combined, actions_out

    def download_intraday_batch(
        self,
        tickers: list[str],
        period: str = "5d",
        interval: str = "15m",
        chunk_size: int = 20,
    ) -> pd.DataFrame:
        """Download intraday bars (e.g., 5m, 15m, 60m) in batches for DuckDB lakehouse."""
        if not tickers or not self.breaker.allow():
            return pd.DataFrame()

        all_frames: list[pd.DataFrame] = []
        clean_tickers = list(dict.fromkeys([t.strip().upper() for t in tickers if t.strip()]))
        for i in range(0, len(clean_tickers), chunk_size):
            chunk = clean_tickers[i : i + chunk_size]
            df_raw = self._download_with_retry(chunk, period=period, interval=interval, actions=False)
            if df_raw is None or df_raw.empty:
                continue
            parsed_df, _ = self._normalize_yf_frame(df_raw, chunk, is_intraday=True, interval=interval)
            if not parsed_df.empty:
                all_frames.append(parsed_df)
            if i + chunk_size < len(clean_tickers):
                time.sleep(0.35)
        return pd.concat(all_frames, ignore_index=True) if all_frames else pd.DataFrame()

    def fetch_metadata_single(self, ticker: str) -> dict[str, Any] | None:
        """Lazy single-ticker metadata fetch (sector/industry/name) guarded by circuit breaker."""
        if not self.breaker.allow():
            return None
        try:
            sess = self._get_session()
            t = yf.Ticker(ticker, session=sess) if sess is not None else yf.Ticker(ticker)
            info = t.info or {}
            self.breaker.record_success()
            return {
                "name": info.get("shortName") or info.get("longName") or ticker,
                "yahoo_sector": info.get("sector"),
                "yahoo_industry": info.get("industry"),
                "currency": info.get("currency"),
                "exchange": info.get("exchange"),
            }
        except Exception as exc:
            is_429 = "429" in str(exc) or "RateLimit" in type(exc).__name__
            self.breaker.record_failure(is_rate_limit=is_429)
            logger.warning("Metadata fetch failed for %s: %s", ticker, exc)
            return None

    def _download_with_retry(
        self,
        tickers: list[str],
        period: str,
        interval: str,
        actions: bool,
        max_attempts: int = 3,
    ) -> pd.DataFrame | None:
        for attempt in range(max_attempts):
            if not self.breaker.allow():
                return None
            try:
                sess = self._get_session()
                kwargs: dict[str, Any] = {
                    "tickers": tickers if len(tickers) > 1 else tickers[0],
                    "period": period,
                    "interval": interval,
                    "auto_adjust": False,
                    "actions": actions,
                    "group_by": "ticker",
                    "threads": True,
                    "progress": False,
                }
                if sess is not None:
                    kwargs["session"] = sess
                df = yf.download(**kwargs)
                if df is not None and not df.empty:
                    self.breaker.record_success()
                    return df
                return pd.DataFrame()
            except Exception as exc:
                msg = str(exc)
                is_429 = "429" in msg or "RateLimit" in type(exc).__name__
                self.breaker.record_failure(is_rate_limit=is_429)
                wait = (1.5 ** attempt) + (2.0 if is_429 else 0.5)
                logger.warning("yf.download attempt %d failed (%s); retrying in %.1fs", attempt + 1, msg, wait)
                time.sleep(wait)
        return None

    def _normalize_yf_frame(
        self,
        df: pd.DataFrame,
        tickers: list[str],
        is_intraday: bool,
        interval: str = "15m",
    ) -> tuple[pd.DataFrame, list[dict[str, Any]]]:
        rows: list[pd.DataFrame] = []
        actions_out: list[dict[str, Any]] = []

        def _extract_single(sub: pd.DataFrame, ticker: str) -> None:
            if sub is None or sub.empty:
                return
            sub = sub.copy()
            # Handle MultiIndex columns if still present
            if isinstance(sub.columns, pd.MultiIndex):
                sub.columns = [c[0] if isinstance(c, tuple) else c for c in sub.columns]
            col_map = {str(c).lower(): c for c in sub.columns}
            close_c = col_map.get("close")
            if not close_c:
                return
            adj_c = col_map.get("adj close", close_c)
            open_c = col_map.get("open", close_c)
            high_c = col_map.get("high", close_c)
            low_c = col_map.get("low", close_c)
            vol_c = col_map.get("volume")

            idx = pd.to_datetime(sub.index)
            if idx.tz is not None:
                idx = idx.tz_convert("UTC").tz_localize(None)

            out = pd.DataFrame(
                {
                    "ticker": ticker,
                    "open": pd.to_numeric(sub[open_c], errors="coerce").values,
                    "high": pd.to_numeric(sub[high_c], errors="coerce").values,
                    "low": pd.to_numeric(sub[low_c], errors="coerce").values,
                    "close": pd.to_numeric(sub[close_c], errors="coerce").values,
                    "volume": pd.to_numeric(sub[vol_c], errors="coerce").fillna(0.0).values if vol_c else 0.0,
                }
            )
            if is_intraday:
                out["ts"] = idx
                out["interval"] = interval
            else:
                out["trade_date"] = idx.date
                out["adj_close"] = pd.to_numeric(sub[adj_c], errors="coerce").fillna(out["close"]).values
                out["source"] = "yahoo"

                # Extract dividends & stock splits if available
                div_c = col_map.get("dividends")
                if div_c:
                    divs = pd.to_numeric(sub[div_c], errors="coerce").fillna(0.0)
                    for dt_v, val in zip(idx, divs.values):
                        if val > 0:
                            actions_out.append(
                                {
                                    "ticker": ticker,
                                    "ex_date": dt_v.strftime("%Y-%m-%d"),
                                    "action_type": "dividend",
                                    "value": float(val),
                                }
                            )
                split_c = col_map.get("stock splits")
                if split_c:
                    splits = pd.to_numeric(sub[split_c], errors="coerce").fillna(0.0)
                    for dt_v, val in zip(idx, splits.values):
                        if val > 0 and val != 1.0:
                            actions_out.append(
                                {
                                    "ticker": ticker,
                                    "ex_date": dt_v.strftime("%Y-%m-%d"),
                                    "action_type": "split",
                                    "value": float(val),
                                }
                            )

            out = out.dropna(subset=["close"])
            if not out.empty:
                rows.append(out)

        if isinstance(df.columns, pd.MultiIndex):
            lvl0 = set(df.columns.get_level_values(0))
            lvl1 = set(df.columns.get_level_values(1))
            for t in tickers:
                if t in lvl0:
                    _extract_single(df[t], t)
                elif t in lvl1:
                    _extract_single(df.xs(t, axis=1, level=1), t)
        else:
            if len(tickers) == 1:
                _extract_single(df, tickers[0])

        return (pd.concat(rows, ignore_index=True) if rows else pd.DataFrame()), actions_out


class StooqFallbackProvider:
    """Zero-auth CSV fallback for daily equity/index bars if Yahoo is temporarily rate-limited."""

    def download_daily(self, ticker: str) -> pd.DataFrame:
        stooq_sym = ticker.lower()
        if stooq_sym.endswith(".sa"):
            stooq_sym = stooq_sym[:-3] + ".br"
        elif stooq_sym == "^bvsp":
            stooq_sym = "^bvsp"
        elif stooq_sym == "^gspc":
            stooq_sym = "^spx"
        elif "." not in stooq_sym and not stooq_sym.startswith("^"):
            stooq_sym = f"{stooq_sym}.us"

        url = f"https://stooq.com/q/d/l/?s={stooq_sym}&i=d"
        try:
            with httpx.Client(timeout=10.0, follow_redirects=True) as client:
                resp = client.get(url)
                resp.raise_for_status()
            df = pd.read_csv(io.StringIO(resp.text))
            if df.empty or "Close" not in df.columns:
                return pd.DataFrame()
            return pd.DataFrame(
                {
                    "ticker": ticker,
                    "trade_date": pd.to_datetime(df["Date"]).dt.date,
                    "open": pd.to_numeric(df["Open"], errors="coerce"),
                    "high": pd.to_numeric(df["High"], errors="coerce"),
                    "low": pd.to_numeric(df["Low"], errors="coerce"),
                    "close": pd.to_numeric(df["Close"], errors="coerce"),
                    "adj_close": pd.to_numeric(df["Close"], errors="coerce"),
                    "volume": pd.to_numeric(df.get("Volume", 0.0), errors="coerce").fillna(0.0),
                    "source": "stooq",
                }
            ).dropna(subset=["close"])
        except Exception as exc:
            logger.debug("Stooq fallback failed for %s: %s", ticker, exc)
            return pd.DataFrame()


class TesouroDiretoProvider:
    """
    Official Brazilian sovereign yield curve (Tesouro Transparente CSV) with 6h in-memory TTL cache
    and structured offline fallback so Yield Curve tab always works locally.
    """

    CSV_URL = "https://www.tesourotransparente.gov.br/ckan/dataset/df56aa42-484a-4a59-8184-7676580c81e3/resource/796d2059-14e9-44e3-80c9-2d9e30b405c1/download/PrecoTaxaTesouroDireto.csv"

    def __init__(self) -> None:
        self._cache_data: dict[str, Any] | None = None
        self._cache_at: datetime | None = None

    def get_yield_curve(self, force_refresh: bool = False) -> dict[str, Any]:
        if (
            not force_refresh
            and self._cache_data is not None
            and self._cache_at is not None
            and (datetime.now(timezone.utc) - self._cache_at) < timedelta(hours=6)
        ):
            return self._cache_data

        try:
            if cffi_requests is not None:
                resp = cffi_requests.get(self.CSV_URL, impersonate="chrome", timeout=18)
                resp.raise_for_status()
                csv_text = resp.text
            else:
                with httpx.Client(timeout=18.0, follow_redirects=True) as client:
                    resp = client.get(self.CSV_URL, headers={"User-Agent": "Mozilla/5.0"})
                    resp.raise_for_status()
                    csv_text = resp.text
            df = pd.read_csv(io.StringIO(csv_text), sep=";", decimal=",")
            df["Data Base"] = pd.to_datetime(df["Data Base"], format="%d/%m/%Y", errors="coerce")
            df["Data Vencimento"] = pd.to_datetime(df["Data Vencimento"], format="%d/%m/%Y", errors="coerce")
            df = df.dropna(subset=["Data Base", "Data Vencimento"])
            latest_date = df["Data Base"].max()
            latest = df[df["Data Base"] == latest_date].copy()
            latest["years_to_maturity"] = ((latest["Data Vencimento"] - latest_date).dt.days / 365.25).round(2)
            latest = latest[latest["years_to_maturity"] > 0.1].sort_values("years_to_maturity")

            curves: dict[str, list[dict[str, Any]]] = {"IPCA+": [], "Prefixado": [], "Selic": []}
            for _, row in latest.iterrows():
                t_name = str(row.get("Tipo Titulo", ""))
                rate = float(row.get("Taxa Compra Manha", np.nan))
                pu = float(row.get("PU Compra Manha", np.nan))
                if not np.isfinite(rate):
                    continue
                item = {
                    "title": t_name,
                    "maturity": row["Data Vencimento"].strftime("%Y-%m-%d"),
                    "years": float(row["years_to_maturity"]),
                    "rate_pct": round(rate, 3),
                    "pu": round(pu, 2) if np.isfinite(pu) else None,
                }
                if "IPCA" in t_name:
                    curves["IPCA+"].append(item)
                elif "Prefixado" in t_name:
                    curves["Prefixado"].append(item)
                elif "Selic" in t_name:
                    curves["Selic"].append(item)

            result = {
                "source": "tesouro_transparente",
                "ref_date": latest_date.strftime("%Y-%m-%d"),
                "is_fallback": False,
                "curves": curves,
            }
            self._cache_data = result
            self._cache_at = datetime.now(timezone.utc)
            return result
        except Exception as exc:
            logger.warning("Tesouro Direto fetch failed (%s); returning reference curve fallback.", exc)
            today_yr = datetime.now().year
            return {
                "source": "tesouro_fallback",
                "ref_date": datetime.now().strftime("%Y-%m-%d"),
                "is_fallback": True,
                "curves": {
                    "IPCA+": [
                        {"title": "Tesouro IPCA+", "maturity": f"{today_yr + 3}-05-15", "years": 3.0, "rate_pct": 7.15, "pu": 3120.0},
                        {"title": "Tesouro IPCA+", "maturity": f"{today_yr + 9}-05-15", "years": 9.0, "rate_pct": 6.95, "pu": 2380.0},
                        {"title": "Tesouro IPCA+", "maturity": f"{today_yr + 19}-05-15", "years": 19.0, "rate_pct": 6.82, "pu": 1410.0},
                    ],
                    "Prefixado": [
                        {"title": "Tesouro Prefixado", "maturity": f"{today_yr + 2}-01-01", "years": 2.0, "rate_pct": 14.10, "pu": 768.0},
                        {"title": "Tesouro Prefixado", "maturity": f"{today_yr + 5}-01-01", "years": 5.0, "rate_pct": 14.45, "pu": 510.0},
                    ],
                    "Selic": [
                        {"title": "Tesouro Selic", "maturity": f"{today_yr + 3}-03-01", "years": 3.0, "rate_pct": 0.11, "pu": 15920.0},
                    ],
                },
            }


yahoo_provider = YahooProvider()
stooq_provider = StooqFallbackProvider()
tesouro_provider = TesouroDiretoProvider()
