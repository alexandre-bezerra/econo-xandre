from __future__ import annotations

from typing import Any

import numpy as np
import pandas as pd
from scipy.cluster.hierarchy import leaves_list, linkage
from scipy.optimize import minimize
from scipy.spatial.distance import squareform
from sqlalchemy import select
from sqlalchemy.orm import Session
from statsmodels.tsa.stattools import coint

from app.core.analytics import run_ols_regression
from app.market.lakehouse import MarketLakehouse, lakehouse as default_lakehouse
from app.market.metrics import convert_price_series_currency, get_fx_series
from app.market.models import AssetMetadata


def _hrp_weights(cov: pd.DataFrame, corr: pd.DataFrame) -> np.ndarray:
    """Lopez de Prado Hierarchical Risk Parity (HRP) — fast, exact, zero matrix inversion instability."""
    n = len(cov)
    if n == 1:
        return np.array([1.0])
    if n == 2:
        ivp = 1.0 / np.clip(np.diag(cov.values), 1e-10, None)
        return ivp / ivp.sum()

    dist = np.sqrt(np.clip(0.5 * (1.0 - corr.values), 0.0, 1.0))
    np.fill_diagonal(dist, 0.0)
    link = linkage(squareform(dist, checks=False), method="ward")
    sort_ix = list(leaves_list(link))

    w = pd.Series(1.0, index=sort_ix)
    clusters = [sort_ix]
    cov_arr = cov.values

    def _cluster_var(items: list[int]) -> float:
        sub_cov = cov_arr[np.ix_(items, items)]
        diag = np.clip(np.diag(sub_cov), 1e-10, None)
        ivp = (1.0 / diag) / np.sum(1.0 / diag)
        return float(ivp @ sub_cov @ ivp)

    while clusters:
        next_clusters = []
        for cluster in clusters:
            if len(cluster) <= 1:
                continue
            split = len(cluster) // 2
            left = cluster[:split]
            right = cluster[split:]
            v_left = _cluster_var(left)
            v_right = _cluster_var(right)
            alpha = 1.0 - v_left / (v_left + v_right + 1e-12)
            w[left] *= alpha
            w[right] *= (1.0 - alpha)
            if len(left) > 1:
                next_clusters.append(left)
            if len(right) > 1:
                next_clusters.append(right)
        clusters = next_clusters

    w_ordered = w.sort_index().values
    return w_ordered / w_ordered.sum()


def optimize_portfolio(
    db: Session,
    tickers: list[str],
    method: str = "hrp",
    start_date: str | None = None,
    end_date: str | None = None,
    risk_free_rate: float = 0.1075,
    base_currency: str = "BRL",
    lh: MarketLakehouse | None = None,
) -> dict[str, Any]:
    """Optimize portfolio weights on CPU: HRP, Min-Vol, Min-CVaR (95%), Max-Sharpe, Equal-Weight."""
    store = lh or default_lakehouse
    clean = list(dict.fromkeys([t.strip().upper() for t in tickers if t.strip()]))
    prices = store.get_multi_ticker_prices(clean, start_date=start_date, end_date=end_date, price_col="adj_close")
    if prices.empty:
        raise ValueError("Sem histórico suficiente no Lakehouse para os tickers selecionados.")

    assets_meta = {
        a.ticker: a
        for a in db.execute(select(AssetMetadata).where(AssetMetadata.ticker.in_(clean))).scalars().all()
    }
    fx = get_fx_series(store, start_date=start_date, end_date=end_date)
    conv = pd.DataFrame(index=prices.index)
    for t in clean:
        if t in prices.columns:
            ccy = assets_meta[t].currency if t in assets_meta else "BRL"
            conv[t] = convert_price_series_currency(prices[t], ccy, base_currency, fx)

    rets = conv.pct_change().dropna(how="all").ffill().dropna()
    avail = list(rets.columns)
    if len(avail) < 2 or len(rets) < 20:
        raise ValueError("Necessário ao menos 2 ativos com >= 20 pregões sobrepostos.")

    mu = rets.mean().values * 252.0
    cov_df = rets.cov() * 252.0
    cov = cov_df.values
    corr_df = rets.corr().fillna(0.0)
    n = len(avail)
    bounds = tuple((0.0, 1.0) for _ in range(n))
    cons = ({"type": "eq", "fun": lambda w: np.sum(w) - 1.0},)
    x0 = np.full(n, 1.0 / n)

    if method == "equal_weight":
        w_opt = x0
    elif method == "hrp":
        w_opt = _hrp_weights(cov_df, corr_df)
    elif method == "min_vol":
        res = minimize(lambda w: float(np.sqrt(w @ cov @ w)), x0, method="SLSQP", bounds=bounds, constraints=cons)
        w_opt = res.x if res.success else x0
    elif method == "max_sharpe":
        def _neg_sharpe(w):
            vol = np.sqrt(max(float(w @ cov @ w), 1e-12))
            return -((float(w @ mu) - risk_free_rate) / vol)
        res = minimize(_neg_sharpe, x0, method="SLSQP", bounds=bounds, constraints=cons)
        w_opt = res.x if res.success else x0
    elif method == "min_cvar":
        ret_mat = rets.values
        def _cvar_obj(w):
            pr = ret_mat @ w
            q = np.percentile(pr, 5)
            tail = pr[pr <= q]
            return -float(np.mean(tail)) if len(tail) > 0 else -float(q)
        res = minimize(_cvar_obj, x0, method="SLSQP", bounds=bounds, constraints=cons)
        w_opt = res.x if res.success else x0
    else:
        w_opt = x0

    w_opt = np.clip(w_opt, 0.0, 1.0)
    w_opt = w_opt / w_opt.sum()

    exp_ret = float(w_opt @ mu)
    exp_vol = float(np.sqrt(max(float(w_opt @ cov @ w_opt), 1e-12)))
    sharpe = (exp_ret - risk_free_rate) / exp_vol if exp_vol > 1e-8 else 0.0
    port_r = rets.values @ w_opt
    var95 = float(np.percentile(port_r, 5))
    cvar95 = float(np.mean(port_r[port_r <= var95]))

    # Random Monte Carlo cloud for visual Efficient Frontier chart (CPU < 5ms)
    rng = np.random.default_rng(42)
    rand_w = rng.dirichlet(np.ones(n), size=250)
    cloud = []
    for rw in rand_w:
        r_m = float(rw @ mu)
        v_m = float(np.sqrt(max(float(rw @ cov @ rw), 1e-12)))
        cloud.append({"vol_pct": round(v_m * 100.0, 2), "ret_pct": round(r_m * 100.0, 2)})

    weights_out = [
        {"ticker": t, "weight_pct": round(float(w * 100.0), 2), "weight": round(float(w), 6)}
        for t, w in sorted(zip(avail, w_opt), key=lambda kv: kv[1], reverse=True)
    ]

    return {
        "method": method,
        "base_currency": base_currency,
        "obs": int(len(rets)),
        "expected_return_pct": round(exp_ret * 100.0, 2),
        "expected_vol_pct": round(exp_vol * 100.0, 2),
        "sharpe": round(sharpe, 3),
        "daily_var_95_pct": round(var95 * 100.0, 2),
        "daily_cvar_95_pct": round(cvar95 * 100.0, 2),
        "weights": weights_out,
        "frontier_cloud": cloud,
    }


def run_macro_factor_regression(
    target_ticker: str,
    factor_tickers: list[str],
    start_date: str | None = None,
    end_date: str | None = None,
    hac_lags: int = 5,
    lh: MarketLakehouse | None = None,
) -> dict[str, Any]:
    """Regress target asset daily returns against macro/market factors using OLS with Newey-West HAC SEs."""
    store = lh or default_lakehouse
    factors = [f.strip().upper() for f in factor_tickers if f.strip() and f.strip().upper() != target_ticker.upper()]
    all_t = [target_ticker.upper()] + factors
    prices = store.get_multi_ticker_prices(all_t, start_date=start_date, end_date=end_date, price_col="adj_close")
    if prices.empty or target_ticker.upper() not in prices.columns:
        raise ValueError(f"Sem histórico para {target_ticker}.")

    avail_factors = [f for f in factors if f in prices.columns]
    if not avail_factors:
        raise ValueError("Nenhum fator macro encontrado no Lakehouse.")

    rets = prices[[target_ticker.upper()] + avail_factors].pct_change().dropna()
    if len(rets) < 20:
        raise ValueError("Menos de 20 pregões alinhados entre o ativo e os fatores.")

    ols = run_ols_regression(
        y=rets[target_ticker.upper()].tolist(),
        x_matrix={f: rets[f].tolist() for f in avail_factors},
        add_constant=True,
        hac_lags=hac_lags,
    )
    # Annualize alpha (const)
    alpha_ann = None
    for c in ols["coefficients"]:
        if c["variable"] == "const":
            alpha_ann = round(c["coef"] * 252.0 * 100.0, 2)
    ols["target_ticker"] = target_ticker.upper()
    ols["factors"] = avail_factors
    ols["alpha_ann_pct"] = alpha_ann
    return ols


def scan_cointegrated_pairs(
    tickers: list[str],
    lookback_days: int = 252,
    z_window: int = 20,
    max_pvalue: float = 0.10,
    lh: MarketLakehouse | None = None,
) -> dict[str, Any]:
    """
    Engle-Granger cointegration + Ornstein-Uhlenbeck Half-Life + real-time spread Z-Score scanner.
    Optimized for CPU over pairs of assets.
    """
    store = lh or default_lakehouse
    clean = list(dict.fromkeys([t.strip().upper() for t in tickers if t.strip()]))[:25]
    prices = store.get_multi_ticker_prices(clean, price_col="adj_close")
    if prices.empty:
        return {"pairs": [], "scanned": 0}

    prices = prices.tail(lookback_days)
    avail = [c for c in prices.columns if prices[c].notna().sum() >= 60]
    results = []
    scanned = 0

    for i in range(len(avail)):
        for j in range(i + 1, len(avail)):
            t1, t2 = avail[i], avail[j]
            pair_df = np.log(prices[[t1, t2]].dropna())
            if len(pair_df) < 60:
                continue
            scanned += 1
            y = pair_df[t1].values
            x = pair_df[t2].values
            try:
                t_stat, pval, _ = coint(y, x)
            except Exception:
                continue
            if not np.isfinite(pval) or pval > max_pvalue:
                continue

            # OLS hedge ratio: log(Y) = alpha + beta * log(X) + spread
            X_mat = np.column_stack([np.ones(len(x)), x])
            beta_hat = np.linalg.lstsq(X_mat, y, rcond=None)[0]
            spread = y - (beta_hat[0] + beta_hat[1] * x)

            # Half-life via AR(1) on spread diff: dS = lambda * S_{t-1} + c
            s_lag = spread[:-1]
            ds = np.diff(spread)
            X_hl = np.column_stack([np.ones(len(s_lag)), s_lag])
            lam = float(np.linalg.lstsq(X_hl, ds, rcond=None)[0][1])
            half_life = float(-np.log(2.0) / lam) if lam < -1e-6 else None

            s_series = pd.Series(spread, index=pair_df.index)
            roll_mean = s_series.rolling(z_window).mean()
            roll_std = s_series.rolling(z_window).std(ddof=1).replace(0, np.nan)
            z_series = (s_series - roll_mean) / roll_std
            last_z = float(z_series.iloc[-1]) if pd.notna(z_series.iloc[-1]) else 0.0

            signal = "NEUTRO"
            if last_z >= 2.0:
                signal = f"SHORT {t1} / LONG {t2}"
            elif last_z <= -2.0:
                signal = f"LONG {t1} / SHORT {t2}"

            results.append(
                {
                    "asset_a": t1,
                    "asset_b": t2,
                    "pvalue": round(float(pval), 4),
                    "coint_tstat": round(float(t_stat), 3),
                    "hedge_ratio": round(float(beta_hat[1]), 4),
                    "half_life_days": round(half_life, 1) if (half_life and half_life < 500) else None,
                    "z_score": round(last_z, 2),
                    "signal": signal,
                    "obs": int(len(pair_df)),
                    "spread_tail": [
                        {"date": dt.strftime("%Y-%m-%d"), "z": round(float(zv), 2)}
                        for dt, zv in z_series.dropna().tail(60).items()
                    ],
                }
            )

    results.sort(key=lambda r: (abs(r["z_score"]), -r["pvalue"]), reverse=True)
    return {"scanned": scanned, "cointegrated_count": len(results), "pairs": results}


def run_stress_and_monte_carlo(
    tickers: list[str],
    weights: list[float] | None = None,
    horizon_days: int = 126,
    n_sims: int = 500,
    block_size: int = 10,
    lh: MarketLakehouse | None = None,
) -> dict[str, Any]:
    """
    1. Parametric & historical scenario stress tests (COVID-2020, 2008 GFC, Joesley Day, Selic Shock, Vol Spike)
    2. Stationary Block-Bootstrap Monte Carlo preserving fat tails & volatility clustering (fast on CPU)
    """
    store = lh or default_lakehouse
    clean = list(dict.fromkeys([t.strip().upper() for t in tickers if t.strip()]))
    prices = store.get_multi_ticker_prices(clean, price_col="adj_close")
    if prices.empty:
        raise ValueError("Sem histórico para simular Stress/Monte Carlo.")

    rets_df = prices.pct_change().dropna(how="all")
    avail = [t for t in clean if t in rets_df.columns and rets_df[t].notna().sum() >= 20]
    if not avail:
        raise ValueError("Ativos sem dados suficientes.")

    if weights and len(weights) == len(clean):
        w_map = dict(zip(clean, weights))
        w = np.array([max(0.0, float(w_map.get(t, 0.0))) for t in avail], dtype=float)
        w = w / w.sum() if w.sum() > 0 else np.full(len(avail), 1.0 / len(avail))
    else:
        w = np.full(len(avail), 1.0 / len(avail))

    port_r = rets_df[avail].fillna(0.0).values @ w
    n_obs = len(port_r)
    vol_d = float(np.std(port_r, ddof=1))
    worst_1d = float(np.min(port_r))
    worst_21d = float(pd.Series(port_r).rolling(21).apply(lambda x: np.prod(1 + x) - 1, raw=True).min()) if n_obs >= 21 else worst_1d

    # Stress scenarios calibrated to portfolio empirical volatility
    ann_vol = vol_d * np.sqrt(252.0)
    beta_scale = max(0.35, min(2.5, ann_vol / 0.22))
    scenarios = [
        {"name": "Choque COVID-19 (Mar/2020)", "shock_pct": round(-36.0 * beta_scale, 2), "duration_days": 22},
        {"name": "Joesley Day / Risco Fiscal BR", "shock_pct": round(-14.5 * beta_scale, 2), "duration_days": 5},
        {"name": "Crise Global 2008 (GFC)", "shock_pct": round(-48.0 * beta_scale, 2), "duration_days": 120},
        {"name": "Choque de Juros (+300bps Curva)", "shock_pct": round(-18.0 * beta_scale, 2), "duration_days": 63},
        {"name": "Pior Pregão Histórico (amostra)", "shock_pct": round(worst_1d * 100.0, 2), "duration_days": 1},
        {"name": "Pior Mês (21d) na Amostra", "shock_pct": round(worst_21d * 100.0, 2), "duration_days": 21},
    ]

    # Stationary Block-Bootstrap Monte Carlo (vectorized numpy on CPU)
    rng = np.random.default_rng(2026)
    paths = np.empty((n_sims, horizon_days), dtype=float)
    n_blocks = int(np.ceil(horizon_days / block_size))
    max_start = max(1, n_obs - block_size)

    for s in range(n_sims):
        starts = rng.integers(0, max_start, size=n_blocks)
        sampled = np.concatenate([port_r[st : st + block_size] for st in starts])[:horizon_days]
        paths[s] = 100.0 * np.cumprod(1.0 + sampled)

    days = list(range(1, horizon_days + 1))
    p5 = np.percentile(paths, 5, axis=0)
    p25 = np.percentile(paths, 25, axis=0)
    p50 = np.percentile(paths, 50, axis=0)
    p75 = np.percentile(paths, 75, axis=0)
    p95 = np.percentile(paths, 95, axis=0)

    terminal = paths[:, -1]
    prob_loss = float(np.mean(terminal < 100.0) * 100.0)

    return {
        "tickers": avail,
        "horizon_days": horizon_days,
        "n_sims": n_sims,
        "block_size": block_size,
        "scenarios": scenarios,
        "terminal_summary": {
            "p5_index": round(float(p5[-1]), 2),
            "p25_index": round(float(p25[-1]), 2),
            "median_index": round(float(p50[-1]), 2),
            "p75_index": round(float(p75[-1]), 2),
            "p95_index": round(float(p95[-1]), 2),
            "prob_loss_pct": round(prob_loss, 2),
        },
        "fan_chart": [
            {
                "day": d,
                "p5": round(float(p5[i]), 2),
                "p25": round(float(p25[i]), 2),
                "p50": round(float(p50[i]), 2),
                "p75": round(float(p75[i]), 2),
                "p95": round(float(p95[i]), 2),
            }
            for i, d in enumerate(days)
        ],
    }
