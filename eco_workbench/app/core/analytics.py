from __future__ import annotations

from datetime import date
from typing import Any

import numpy as np
import pandas as pd
from scipy.optimize import brentq
import statsmodels.api as sm


def build_price_index_from_monthly_pct(
    monthly_pct_points: list[dict[str, Any]],
    base_value: float = 100.0,
) -> pd.Series:
    """Convert monthly inflation % points [{date, value}] into a cumulative price index Series indexed by datetime."""
    if not monthly_pct_points:
        return pd.Series(dtype=float)
    df = pd.DataFrame(monthly_pct_points)
    df["date"] = pd.to_datetime(df["date"])
    df = df.sort_values("date").drop_duplicates("date")
    factors = 1.0 + (df["value"].astype(float) / 100.0)
    idx = base_value * factors.cumprod()
    idx.index = df["date"]
    return idx


def deflate_series(
    nominal_points: list[dict[str, Any]],
    inflation_pct_points: list[dict[str, Any]],
    base_date: str | None = None,
) -> dict[str, Any]:
    """Deflate a nominal time series to real prices at `base_date` (default: latest observation)."""
    if not nominal_points:
        return {"base_date": base_date, "points": []}

    nom_df = pd.DataFrame(nominal_points)
    nom_df["date"] = pd.to_datetime(nom_df["date"])
    nom_df = nom_df.sort_values("date").drop_duplicates("date")
    nom_series = nom_df.set_index("date")["value"].astype(float)

    cpi = build_price_index_from_monthly_pct(inflation_pct_points)
    if cpi.empty:
        return {
            "base_date": nom_series.index[-1].strftime("%Y-%m-%d"),
            "points": [
                {"date": d.strftime("%Y-%m-%d"), "nominal": float(v), "real": float(v), "deflator": 1.0}
                for d, v in nom_series.items()
            ],
        }

    # Interpolate monthly price index smoothly to daily calendar dates
    full_idx = pd.date_range(min(nom_series.index.min(), cpi.index.min()), max(nom_series.index.max(), cpi.index.max()), freq="D")
    cpi_daily = cpi.reindex(full_idx).interpolate(method="time").bfill().ffill()

    target_dt = pd.to_datetime(base_date) if base_date else nom_series.index[-1]
    if target_dt not in cpi_daily.index:
        nearest_pos = cpi_daily.index.get_indexer([target_dt], method="nearest")[0]
        target_dt = cpi_daily.index[nearest_pos]
    base_cpi = float(cpi_daily.loc[target_dt])

    aligned_cpi = cpi_daily.reindex(nom_series.index).bfill().ffill()
    real_series = nom_series * (base_cpi / aligned_cpi)

    out = []
    for dt in nom_series.index:
        nom_v = float(nom_series.loc[dt])
        real_v = float(real_series.loc[dt])
        defl = float(base_cpi / aligned_cpi.loc[dt])
        out.append(
            {
                "date": dt.strftime("%Y-%m-%d"),
                "nominal": round(nom_v, 6),
                "real": round(real_v, 6),
                "deflator": round(defl, 6),
            }
        )
    return {
        "base_date": target_dt.strftime("%Y-%m-%d"),
        "cumulative_inflation_pct": round(((float(aligned_cpi.iloc[-1]) / float(aligned_cpi.iloc[0])) - 1.0) * 100.0, 4),
        "points": out,
    }


def calculate_npv_irr(
    cashflows: list[float],
    discount_rate: float,
    dates: list[str] | None = None,
) -> dict[str, Any]:
    """Calculate NPV (VPL), IRR (TIR), XIRR (if dates provided), Payback and Profitability Index."""
    if not cashflows or len(cashflows) < 2:
        raise ValueError("Forneça ao menos 2 fluxos de caixa (ex.: investimento inicial negativo + entradas).")

    cf = np.asarray(cashflows, dtype=float)
    periods = np.arange(len(cf), dtype=float)

    if dates and len(dates) == len(cf):
        parsed = [date.fromisoformat(d) for d in dates]
        t0 = parsed[0]
        year_fracs = np.array([(d - t0).days / 365.0 for d in parsed], dtype=float)
    else:
        year_fracs = periods

    npv = float(np.sum(cf / ((1.0 + discount_rate) ** year_fracs)))

    # Solve IRR / XIRR robustly via Brent's method across safe bracket search
    def _npv_fn(r: float) -> float:
        return float(np.sum(cf / ((1.0 + r) ** year_fracs)))

    irr: float | None = None
    if np.any(cf < 0) and np.any(cf > 0):
        grid = [-0.99, -0.9, -0.5, -0.2, 0.0, 0.05, 0.15, 0.3, 0.6, 1.0, 2.0, 5.0, 15.0, 50.0]
        vals = [_npv_fn(g) for g in grid]
        for i in range(len(grid) - 1):
            if np.isfinite(vals[i]) and np.isfinite(vals[i + 1]):
                if vals[i] == 0.0:
                    irr = grid[i]
                    break
                if vals[i] * vals[i + 1] < 0:
                    try:
                        irr = float(brentq(_npv_fn, grid[i], grid[i + 1], maxiter=200))
                        break
                    except Exception:
                        pass

    # Simple & discounted payback (in periods/years)
    cum = np.cumsum(cf)
    disc_cf = cf / ((1.0 + discount_rate) ** year_fracs)
    cum_disc = np.cumsum(disc_cf)

    def _payback(cum_arr: np.ndarray, t_arr: np.ndarray) -> float | None:
        pos = np.where(cum_arr >= 0)[0]
        if len(pos) == 0:
            return None
        idx = int(pos[0])
        if idx == 0:
            return 0.0
        prev_v = float(cum_arr[idx - 1])
        curr_v = float(cum_arr[idx])
        denom = curr_v - prev_v
        frac = (-prev_v / denom) if denom != 0 else 0.0
        return float(t_arr[idx - 1] + frac * (t_arr[idx] - t_arr[idx - 1]))

    neg_pv = float(-np.sum(disc_cf[disc_cf < 0]))
    pos_pv = float(np.sum(disc_cf[disc_cf > 0]))
    profitability_index = (pos_pv / neg_pv) if neg_pv > 0 else None

    return {
        "discount_rate": discount_rate,
        "npv": round(npv, 4),
        "irr": round(irr, 6) if irr is not None else None,
        "irr_pct": round(irr * 100.0, 4) if irr is not None else None,
        "payback": round(pb, 4) if (pb := _payback(cum, year_fracs)) is not None else None,
        "discounted_payback": round(dpb, 4) if (dpb := _payback(cum_disc, year_fracs)) is not None else None,
        "profitability_index": round(profitability_index, 4) if profitability_index is not None else None,
        "mode": "xirr" if (dates and len(dates) == len(cf)) else "periodic",
    }


def run_ols_regression(
    y: list[float],
    x_matrix: dict[str, list[float]],
    add_constant: bool = True,
    hac_lags: int | None = None,
) -> dict[str, Any]:
    """Run OLS regression via statsmodels with optional Newey-West HAC robust standard errors."""
    df = pd.DataFrame(x_matrix, dtype=float)
    df["__y__"] = pd.Series(y, dtype=float)
    df = df.replace([np.inf, -np.inf], np.nan).dropna()
    if len(df) < max(5, len(x_matrix) + 2):
        raise ValueError("Observações insuficientes após remoção de NaNs para estimar OLS.")

    y_clean = df["__y__"]
    X_clean = df.drop(columns=["__y__"])
    if add_constant:
        X_clean = sm.add_constant(X_clean, has_constant="add")

    model = sm.OLS(y_clean, X_clean)
    if hac_lags is not None and hac_lags >= 0:
        res = model.fit(cov_type="HAC", cov_kwds={"maxlags": hac_lags})
    else:
        res = model.fit()

    dw = float(sm.stats.stattools.durbin_watson(res.resid))
    coefs = []
    conf = res.conf_int()
    for name in res.params.index:
        coefs.append(
            {
                "variable": str(name),
                "coef": round(float(res.params[name]), 6),
                "std_err": round(float(res.bse[name]), 6),
                "t_stat": round(float(res.tvalues[name]), 4),
                "p_value": round(float(res.pvalues[name]), 6),
                "ci_low": round(float(conf.loc[name, 0]), 6),
                "ci_high": round(float(conf.loc[name, 1]), 6),
            }
        )

    return {
        "n_obs": int(res.nobs),
        "r_squared": round(float(res.rsquared), 6),
        "adj_r_squared": round(float(res.rsquared_adj), 6),
        "f_stat": round(float(res.fvalue), 4) if res.fvalue is not None and np.isfinite(res.fvalue) else None,
        "f_pvalue": round(float(res.f_pvalue), 6) if res.f_pvalue is not None and np.isfinite(res.f_pvalue) else None,
        "aic": round(float(res.aic), 4),
        "bic": round(float(res.bic), 4),
        "durbin_watson": round(dw, 4),
        "cov_type": res.cov_type,
        "coefficients": coefs,
        "fitted": [round(float(v), 6) for v in res.fittedvalues.tolist()],
        "residuals": [round(float(v), 6) for v in res.resid.tolist()],
    }
