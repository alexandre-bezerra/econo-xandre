from __future__ import annotations

from typing import Any

import numpy as np
import pandas as pd
from sqlalchemy.orm import Session

from app.core.analytics import build_price_index_from_monthly_pct
from app.core.bcb_ibge import fetch_bcb_sgs
from app.market.lakehouse import MarketLakehouse, lakehouse as default_lakehouse


def compute_technical_indicators(df: pd.DataFrame) -> pd.DataFrame:
    """
    Compute EMA 9/21, SMA 50/200, RSI 14 (Wilder), ATR 14, Bollinger Bands (20, 2),
    MACD (12/26/9), relative volume 20d, gap % and intraday amplitude %.
    Expects columns: open, high, low, close, adj_close, volume.
    """
    if df is None or df.empty:
        return pd.DataFrame()
    out = df.copy()
    close = out["close"].astype(float)
    high = out["high"].astype(float)
    low = out["low"].astype(float)
    open_p = out["open"].astype(float)
    vol = out["volume"].astype(float)

    prev_close = close.shift(1)
    out["ret_1d_pct"] = (close / prev_close - 1.0) * 100.0
    out["gap_pct"] = (open_p / prev_close - 1.0) * 100.0
    out["intraday_range_pct"] = (high - low) / low.replace(0, np.nan) * 100.0
    avg_vol_20 = vol.shift(1).rolling(20, min_periods=5).mean()
    out["rel_volume"] = vol / avg_vol_20.replace(0, np.nan)

    # Moving averages
    out["ema_9"] = close.ewm(span=9, adjust=False).mean()
    out["ema_21"] = close.ewm(span=21, adjust=False).mean()
    out["sma_50"] = close.rolling(50, min_periods=10).mean()
    out["sma_200"] = close.rolling(200, min_periods=20).mean()

    # RSI 14 (Wilder smoothing)
    delta = close.diff()
    gain = delta.clip(lower=0.0)
    loss = (-delta).clip(lower=0.0)
    avg_gain = gain.ewm(alpha=1.0 / 14.0, adjust=False).mean()
    avg_loss = loss.ewm(alpha=1.0 / 14.0, adjust=False).mean()
    rs = avg_gain / avg_loss.replace(0, np.nan)
    out["rsi_14"] = 100.0 - (100.0 / (1.0 + rs))
    out.loc[(avg_loss == 0) & (avg_gain > 0), "rsi_14"] = 100.0
    out.loc[(avg_loss == 0) & (avg_gain == 0), "rsi_14"] = 50.0

    # ATR 14
    tr = pd.concat(
        [
            high - low,
            (high - prev_close).abs(),
            (low - prev_close).abs(),
        ],
        axis=1,
    ).max(axis=1)
    out["atr_14"] = tr.ewm(alpha=1.0 / 14.0, adjust=False).mean()

    # Bollinger Bands (20, 2)
    bb_mid = close.rolling(20, min_periods=10).mean()
    bb_std = close.rolling(20, min_periods=10).std(ddof=0)
    out["bb_upper"] = bb_mid + 2.0 * bb_std
    out["bb_lower"] = bb_mid - 2.0 * bb_std

    # MACD (12, 26, 9)
    ema12 = close.ewm(span=12, adjust=False).mean()
    ema26 = close.ewm(span=26, adjust=False).mean()
    out["macd"] = ema12 - ema26
    out["macd_signal"] = out["macd"].ewm(span=9, adjust=False).mean()
    out["macd_hist"] = out["macd"] - out["macd_signal"]

    return out


def get_fx_series(
    lh: MarketLakehouse,
    start_date: str | None = None,
    end_date: str | None = None,
    pair: str = "USDBRL=X",
) -> pd.Series:
    df = lh.get_daily_history(pair, start_date=start_date, end_date=end_date)
    if df.empty:
        return pd.Series(dtype=float)
    s = df.set_index("trade_date")["close"].astype(float).sort_index()
    return s[~s.index.duplicated(keep="last")]


def convert_price_series_currency(
    series: pd.Series,
    from_ccy: str,
    to_ccy: str,
    usdbrl_series: pd.Series | None = None,
) -> pd.Series:
    """Explicit FX conversion between BRL and USD aligned by trading dates."""
    if series.empty or from_ccy == to_ccy:
        return series
    if usdbrl_series is None or usdbrl_series.empty:
        return series

    fx = usdbrl_series.reindex(series.index).ffill().bfill()
    if from_ccy == "USD" and to_ccy == "BRL":
        return series * fx
    if from_ccy == "BRL" and to_ccy == "USD":
        return series / fx.replace(0, np.nan)
    return series


def deflate_price_series_ipca(
    db: Session,
    series: pd.Series,
) -> pd.Series:
    """Deflate a BRL price/NAV series to real purchasing power (latest date = 1.0) using BCB IPCA (433)."""
    if series.empty:
        return series
    start_s = (series.index.min() - pd.Timedelta(days=45)).strftime("%Y-%m-%d")
    end_s = series.index.max().strftime("%Y-%m-%d")
    ipca_res = fetch_bcb_sgs(db, series_code=433, start_date=start_s, end_date=end_s, series_name="IPCA Mensal (%)")
    cpi = build_price_index_from_monthly_pct(ipca_res["points"])
    if cpi.empty:
        return series
    full_idx = pd.date_range(min(series.index.min(), cpi.index.min()), max(series.index.max(), cpi.index.max()), freq="D")
    cpi_daily = cpi.reindex(full_idx).interpolate(method="time").bfill().ffill()
    aligned = cpi_daily.reindex(series.index).ffill().bfill()
    base = float(aligned.iloc[-1])
    return series * (base / aligned)


def get_dynamic_daily_rf_series(
    db: Session,
    dates: pd.DatetimeIndex,
    base_currency: str = "BRL",
    static_rf: float | None = None,
) -> tuple[pd.Series, str]:
    """
    Returns daily risk-free return series aligned to `dates`.
    For BRL (when static_rf is None), pulls historical BCB CDI daily (series 12) for true excess returns.
    """
    if len(dates) == 0:
        return pd.Series(dtype=float), "static"

    if static_rf is not None:
        daily_rf = (1.0 + static_rf) ** (1.0 / 252.0) - 1.0
        return pd.Series(daily_rf, index=dates), f"static ({static_rf*100:.2f}% a.a.)"

    if base_currency == "BRL":
        start_s = dates.min().strftime("%Y-%m-%d")
        end_s = dates.max().strftime("%Y-%m-%d")
        cdi = fetch_bcb_sgs(db, series_code=12, start_date=start_s, end_date=end_s, series_name="CDI Diário")
        if cdi["points"]:
            cdf = pd.DataFrame(cdi["points"])
            cdf["date"] = pd.to_datetime(cdf["date"])
            s = cdf.set_index("date")["value"].astype(float) / 100.0
            aligned = s.reindex(dates).ffill().bfill().fillna(0.0)
            label = "BCB CDI Diário (fallback)" if cdi.get("is_fallback") else "BCB CDI Diário (SGS 12)"
            return aligned, label

    # Default USD T-Bill proxy ~4.5% a.a.
    usd_rf = (1.0 + 0.045) ** (1.0 / 252.0) - 1.0
    return pd.Series(usd_rf, index=dates), "USD T-Bill Proxy (4.50% a.a.)"


def compute_return_risk_stats(
    returns: pd.Series,
    rf_daily: pd.Series | float = 0.0,
    benchmark_returns: pd.Series | None = None,
    periods_per_year: int = 252,
) -> dict[str, Any]:
    """Comprehensive institutional risk/return statistics on a daily return series."""
    r = returns.replace([np.inf, -np.inf], np.nan).dropna()
    if len(r) < 3:
        return {
            "obs": int(len(r)),
            "cum_return_pct": None,
            "cagr_pct": None,
            "vol_ann_pct": None,
            "max_drawdown_pct": None,
            "sharpe": None,
            "sortino": None,
            "calmar": None,
            "var_95_pct": None,
            "cvar_95_pct": None,
            "beta": None,
            "alpha_ann_pct": None,
            "win_rate_pct": None,
        }

    equity = (1.0 + r).cumprod()
    cum_ret = float(equity.iloc[-1] - 1.0)
    n_years = max((r.index[-1] - r.index[0]).days / 365.25, len(r) / periods_per_year)
    cagr = float((equity.iloc[-1] ** (1.0 / n_years)) - 1.0) if n_years > 0 and equity.iloc[-1] > 0 else None

    vol_ann = float(r.std(ddof=1) * np.sqrt(periods_per_year))
    running_max = equity.cummax()
    drawdown = equity / running_max - 1.0
    max_dd = float(drawdown.min())

    if isinstance(rf_daily, pd.Series):
        rf_aligned = rf_daily.reindex(r.index).ffill().bfill().fillna(0.0)
        excess = r - rf_aligned
    else:
        excess = r - float(rf_daily)

    ex_std = float(excess.std(ddof=1))
    sharpe = float((excess.mean() / ex_std) * np.sqrt(periods_per_year)) if ex_std > 1e-12 else None

    downside = excess[excess < 0]
    down_std = float(np.sqrt(np.mean(downside ** 2))) if len(downside) > 0 else 0.0
    sortino = float((excess.mean() / down_std) * np.sqrt(periods_per_year)) if down_std > 1e-12 else None

    calmar = float(cagr / abs(max_dd)) if (cagr is not None and max_dd < -1e-6) else None

    var_95 = float(np.percentile(r, 5))
    tail = r[r <= var_95]
    cvar_95 = float(tail.mean()) if len(tail) > 0 else var_95

    beta: float | None = None
    alpha_ann: float | None = None
    if benchmark_returns is not None and not benchmark_returns.empty:
        aligned = pd.concat([r.rename("p"), benchmark_returns.rename("b")], axis=1).dropna()
        if len(aligned) >= 10:
            cov_pb = float(np.cov(aligned["p"], aligned["b"], ddof=1)[0, 1])
            var_b = float(np.var(aligned["b"], ddof=1))
            if var_b > 1e-12:
                beta = cov_pb / var_b
                if isinstance(rf_daily, pd.Series):
                    rf_m = float(rf_daily.reindex(aligned.index).mean())
                else:
                    rf_m = float(rf_daily)
                alpha_daily = (float(aligned["p"].mean()) - rf_m) - beta * (float(aligned["b"].mean()) - rf_m)
                alpha_ann = alpha_daily * periods_per_year

    return {
        "obs": int(len(r)),
        "cum_return_pct": round(cum_ret * 100.0, 2),
        "cagr_pct": round(cagr * 100.0, 2) if cagr is not None else None,
        "vol_ann_pct": round(vol_ann * 100.0, 2),
        "max_drawdown_pct": round(max_dd * 100.0, 2),
        "sharpe": round(sharpe, 3) if sharpe is not None else None,
        "sortino": round(sortino, 3) if sortino is not None else None,
        "calmar": round(calmar, 3) if calmar is not None else None,
        "var_95_pct": round(var_95 * 100.0, 2),
        "cvar_95_pct": round(cvar_95 * 100.0, 2),
        "beta": round(beta, 3) if beta is not None else None,
        "alpha_ann_pct": round(alpha_ann * 100.0, 2) if alpha_ann is not None else None,
        "win_rate_pct": round(float((r > 0).mean() * 100.0), 2),
    }


def get_asset_history_payload(
    db: Session,
    ticker: str,
    start_date: str | None = None,
    end_date: str | None = None,
    interval: str = "1d",
    adjusted: bool = True,
    real_ipca: bool = False,
    currency: str | None = None,
    asset_currency: str = "BRL",
    lh: MarketLakehouse | None = None,
) -> dict[str, Any]:
    """Return full OHLCV + indicators payload for Lightweight Charts v5 multi-pane & fallback."""
    store = lh or default_lakehouse
    if interval != "1d":
        df_intra = store.get_intraday_history(ticker, interval=interval, limit=600)
        if df_intra.empty:
            return {"ticker": ticker, "interval": interval, "bars": []}
        df_intra["adj_close"] = df_intra["close"]
        enriched = compute_technical_indicators(df_intra)
        bars = []
        for _, row in enriched.iterrows():
            ts = pd.to_datetime(row["ts"])
            bars.append(
                {
                    "time": int(ts.timestamp()),
                    "date": ts.strftime("%Y-%m-%d %H:%M"),
                    "open": round(float(row["open"]), 4),
                    "high": round(float(row["high"]), 4),
                    "low": round(float(row["low"]), 4),
                    "close": round(float(row["close"]), 4),
                    "volume": float(row["volume"]),
                    "ema_9": round(float(row["ema_9"]), 4) if pd.notna(row["ema_9"]) else None,
                    "ema_21": round(float(row["ema_21"]), 4) if pd.notna(row["ema_21"]) else None,
                    "rsi_14": round(float(row["rsi_14"]), 2) if pd.notna(row["rsi_14"]) else None,
                    "atr_14": round(float(row["atr_14"]), 4) if pd.notna(row["atr_14"]) else None,
                }
            )
        return {"ticker": ticker, "interval": interval, "bars": bars}

    df = store.get_daily_history(ticker, start_date=start_date, end_date=end_date)
    if df.empty:
        return {"ticker": ticker, "interval": "1d", "bars": []}

    work = df.copy().set_index("trade_date")
    if adjusted:
        ratio = (work["adj_close"] / work["close"].replace(0, np.nan)).fillna(1.0)
        for col in ("open", "high", "low", "close"):
            work[col] = work[col] * ratio

    target_ccy = currency or asset_currency
    if target_ccy != asset_currency:
        fx = get_fx_series(store, start_date=start_date, end_date=end_date)
        if not fx.empty:
            for col in ("open", "high", "low", "close", "adj_close"):
                work[col] = convert_price_series_currency(work[col], asset_currency, target_ccy, fx)

    if real_ipca and target_ccy == "BRL":
        deflated_close = deflate_price_series_ipca(db, work["close"])
        factor = (deflated_close / work["close"].replace(0, np.nan)).fillna(1.0)
        for col in ("open", "high", "low", "close", "adj_close"):
            work[col] = work[col] * factor

    work = work.reset_index()
    enriched = compute_technical_indicators(work)

    def _f(v, nd=4):
        return round(float(v), nd) if pd.notna(v) and np.isfinite(v) else None

    bars = []
    for _, row in enriched.iterrows():
        dt_str = pd.to_datetime(row["trade_date"]).strftime("%Y-%m-%d")
        bars.append(
            {
                "time": dt_str,
                "date": dt_str,
                "open": _f(row["open"]),
                "high": _f(row["high"]),
                "low": _f(row["low"]),
                "close": _f(row["close"]),
                "adj_close": _f(row["adj_close"]),
                "volume": float(row["volume"]) if pd.notna(row["volume"]) else 0.0,
                "ema_9": _f(row["ema_9"]),
                "ema_21": _f(row["ema_21"]),
                "sma_50": _f(row["sma_50"]),
                "sma_200": _f(row["sma_200"]),
                "bb_upper": _f(row["bb_upper"]),
                "bb_lower": _f(row["bb_lower"]),
                "rsi_14": _f(row["rsi_14"], 2),
                "atr_14": _f(row["atr_14"]),
                "macd": _f(row["macd"]),
                "macd_signal": _f(row["macd_signal"]),
                "macd_hist": _f(row["macd_hist"]),
                "rel_volume": _f(row["rel_volume"], 2),
            }
        )
    return {
        "ticker": ticker,
        "interval": "1d",
        "adjusted": adjusted,
        "real_ipca": real_ipca,
        "currency": target_ccy,
        "bars": bars,
    }
