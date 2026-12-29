from __future__ import annotations

from collections import defaultdict
from typing import Any

import numpy as np
import pandas as pd
from scipy.cluster.hierarchy import leaves_list, linkage
from scipy.spatial.distance import squareform
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.analytics import calculate_npv_irr
from app.market.lakehouse import MarketLakehouse, lakehouse as default_lakehouse
from app.market.metrics import (
    compute_return_risk_stats,
    convert_price_series_currency,
    deflate_price_series_ipca,
    get_dynamic_daily_rf_series,
    get_fx_series,
)
from app.market.models import AssetMetadata, Portfolio, PortfolioAsset, PortfolioTransaction


def compute_clustered_correlation(returns_df: pd.DataFrame) -> dict[str, Any]:
    """
    Pairwise-complete correlation matrix ordered via Ward hierarchical clustering
    (prevents holiday-induced dropna bias while visually grouping risk clusters).
    """
    clean = returns_df.dropna(how="all", axis=1).dropna(how="all", axis=0)
    if clean.shape[1] < 2 or clean.shape[0] < 5:
        tickers = list(clean.columns)
        return {
            "tickers": tickers,
            "matrix": [[1.0 if i == j else None for j in range(len(tickers))] for i in range(len(tickers))],
            "avg_correlation": None,
        }

    corr = clean.corr(min_periods=10).fillna(0.0)
    tickers = list(corr.columns)

    if len(tickers) >= 3:
        try:
            dist = np.sqrt(np.clip(0.5 * (1.0 - corr.values), 0.0, 1.0))
            np.fill_diagonal(dist, 0.0)
            link = linkage(squareform(dist, checks=False), method="ward")
            order = leaves_list(link)
            tickers = [tickers[i] for i in order]
            corr = corr.loc[tickers, tickers]
        except Exception:
            pass

    vals = corr.values
    mask = ~np.eye(len(tickers), dtype=bool)
    avg_corr = float(np.mean(vals[mask])) if mask.any() else None

    return {
        "tickers": tickers,
        "matrix": [[round(float(corr.iloc[i, j]), 4) for j in range(len(tickers))] for i in range(len(tickers))],
        "avg_correlation": round(avg_corr, 4) if avg_corr is not None else None,
    }


def evaluate_real_transaction_portfolio(
    db: Session,
    portfolio: Portfolio,
    start_date: str | None = None,
    end_date: str | None = None,
    real_ipca: bool = False,
    static_rf: float | None = None,
    lh: MarketLakehouse | None = None,
) -> dict[str, Any]:
    """
    Full real-portfolio accounting & performance engine:
    - Processes BUY, SELL, DIVIDEND, JCP, SPLIT, CASH_IN, CASH_OUT chronologically
    - Tracks average cost, realized/unrealized P&L, dividends/JCP received, cash balance
    - Computes daily NAV curve, TWR (Time-Weighted Return) and MWR (XIRR)
    - Integrates dynamic CDI Sharpe/Sortino, optional IPCA real deflation, and benchmark Beta
    """
    store = lh or default_lakehouse
    txs = db.execute(
        select(PortfolioTransaction)
        .where(PortfolioTransaction.portfolio_id == portfolio.id)
        .order_by(PortfolioTransaction.trade_date.asc(), PortfolioTransaction.id.asc())
    ).scalars().all()

    if not txs:
        return {
            "portfolio_id": portfolio.id,
            "portfolio_name": portfolio.name,
            "mode": "transactions",
            "base_currency": portfolio.base_currency,
            "summary": {"total_equity": 0.0, "cash_balance": 0.0, "positions_value": 0.0},
            "positions": [],
            "metrics": {},
            "equity_curve": [],
            "underwater": [],
            "correlation": {"tickers": [], "matrix": [], "avg_correlation": None},
        }

    asset_tickers = sorted({tx.ticker for tx in txs if tx.ticker and tx.ticker != "CASH"})
    first_tx_date = min(tx.trade_date for tx in txs)
    eff_start = start_date or first_tx_date

    # Fetch unadjusted close prices for mark-to-market (since dividends/splits are booked explicitly in ledger!)
    all_needed = list(dict.fromkeys(asset_tickers + ([portfolio.benchmark_ticker] if portfolio.benchmark_ticker else [])))
    prices_raw = store.get_multi_ticker_prices(all_needed, start_date=first_tx_date, end_date=end_date, price_col="close")
    prices_adj = store.get_multi_ticker_prices(all_needed, start_date=first_tx_date, end_date=end_date, price_col="adj_close")

    assets_meta = {
        a.ticker: a
        for a in db.execute(select(AssetMetadata).where(AssetMetadata.ticker.in_(all_needed))).scalars().all()
    }
    fx_series = get_fx_series(store, start_date=first_tx_date, end_date=end_date)

    # Convert asset price series to portfolio base_currency
    px_base = pd.DataFrame(index=prices_raw.index)
    for t in asset_tickers:
        if t in prices_raw.columns:
            ccy = assets_meta[t].currency if t in assets_meta else "BRL"
            px_base[t] = convert_price_series_currency(prices_raw[t], ccy, portfolio.base_currency, fx_series)

    # Build deduplicated calendar covering all trading dates + tx dates
    tx_dates = pd.DatetimeIndex(sorted({pd.to_datetime(tx.trade_date) for tx in txs}))
    if not px_base.empty:
        all_dates = px_base.index.union(tx_dates).unique().sort_values()
        px_filled = px_base[~px_base.index.duplicated(keep="last")].reindex(all_dates).ffill().bfill()
    else:
        all_dates = tx_dates
        px_filled = pd.DataFrame(index=all_dates)

    # Group transactions by date
    tx_by_date: dict[pd.Timestamp, list[PortfolioTransaction]] = defaultdict(list)
    for tx in txs:
        tx_by_date[pd.to_datetime(tx.trade_date)].append(tx)

    # Ledger state
    qty_map: dict[str, float] = defaultdict(float)
    cost_basis_map: dict[str, float] = defaultdict(float)  # Total cost in base_currency
    realized_pnl_map: dict[str, float] = defaultdict(float)
    dividends_map: dict[str, float] = defaultdict(float)
    last_tx_price: dict[str, float] = {}
    cash_balance = 0.0
    total_net_contributions = 0.0
    total_fees = 0.0

    # External cashflows for XIRR/MWR: negative = investor puts cash in, positive = withdraws
    xirr_dates: list[str] = []
    xirr_cfs: list[float] = []

    nav_records: list[dict[str, Any]] = []
    twr_daily_returns: list[tuple[pd.Timestamp, float]] = []
    prev_nav: float | None = None

    for dt in all_dates:
        ext_flow_today = 0.0
        for tx in tx_by_date.get(dt, []):
            fx = float(tx.fx_rate or 1.0)
            fees_base = float(tx.fees or 0.0) * fx
            total_fees += fees_base
            t = tx.ticker

            if tx.tx_type == "CASH_IN":
                amt = float(tx.quantity or 1.0) * float(tx.price) * fx - fees_base
                cash_balance += amt
                ext_flow_today += amt
                total_net_contributions += amt
                xirr_dates.append(tx.trade_date)
                xirr_cfs.append(-amt)
            elif tx.tx_type == "CASH_OUT":
                amt = float(tx.quantity or 1.0) * float(tx.price) * fx
                cash_balance -= (amt + fees_base)
                ext_flow_today -= amt
                total_net_contributions -= amt
                xirr_dates.append(tx.trade_date)
                xirr_cfs.append(amt)
            elif tx.tx_type == "BUY":
                gross = float(tx.quantity) * float(tx.price) * fx
                total_cost = gross + fees_base
                cash_balance -= total_cost
                # If user didn't log explicit CASH_IN before BUY, treat auto-funding cleanly in XIRR if cash < 0
                if cash_balance < 0 and total_net_contributions == 0:
                    needed = -cash_balance
                    cash_balance = 0.0
                    ext_flow_today += needed
                    total_net_contributions += needed
                    xirr_dates.append(tx.trade_date)
                    xirr_cfs.append(-needed)
                qty_map[t] += float(tx.quantity)
                cost_basis_map[t] += total_cost
                last_tx_price[t] = float(tx.price) * fx
            elif tx.tx_type == "SELL":
                sell_qty = float(tx.quantity)
                proceeds = sell_qty * float(tx.price) * fx - fees_base
                cash_balance += proceeds
                cur_qty = qty_map[t]
                if cur_qty > 0:
                    avg_cost = cost_basis_map[t] / cur_qty
                    sold_cost = avg_cost * min(sell_qty, cur_qty)
                    realized_pnl_map[t] += proceeds - sold_cost
                    qty_map[t] = max(0.0, cur_qty - sell_qty)
                    cost_basis_map[t] = max(0.0, cost_basis_map[t] - sold_cost)
                last_tx_price[t] = float(tx.price) * fx
            elif tx.tx_type in ("DIVIDEND", "JCP"):
                net_div = float(tx.quantity or 1.0) * float(tx.price) * fx - fees_base
                cash_balance += net_div
                dividends_map[t] += net_div
            elif tx.tx_type == "SPLIT":
                ratio = float(tx.price or 1.0)
                if ratio > 0 and qty_map[t] > 0:
                    qty_map[t] *= ratio

        # Mark-to-market open positions on date dt
        pos_val = 0.0
        for t, q in qty_map.items():
            if q <= 1e-9:
                continue
            if t in px_filled.columns and pd.notna(px_filled.at[dt, t]):
                px = float(px_filled.at[dt, t])
            else:
                px = last_tx_price.get(t, 0.0)
            pos_val += q * px

        nav = cash_balance + pos_val

        # Daily Time-Weighted Return (eliminates external cash flow distortion)
        if prev_nav is not None and (prev_nav + ext_flow_today) > 1e-6:
            r_day = (nav - ext_flow_today) / prev_nav - 1.0 if prev_nav > 1e-6 else 0.0
            # Guard against extreme numerical artifact on very first cash-in day
            if np.isfinite(r_day) and abs(r_day) < 0.8:
                twr_daily_returns.append((dt, float(r_day)))
        prev_nav = nav
        nav_records.append(
            {
                "date": dt,
                "nav": nav,
                "cash": cash_balance,
                "positions_val": pos_val,
                "ext_flow": ext_flow_today,
            }
        )

    nav_df = pd.DataFrame(nav_records).set_index("date")
    if start_date:
        nav_df = nav_df[nav_df.index >= pd.to_datetime(eff_start)]

    # Build TWR series (Base 100)
    if twr_daily_returns:
        twr_r = pd.Series({d: v for d, v in twr_daily_returns}).sort_index()
        if start_date:
            twr_r = twr_r[twr_r.index >= pd.to_datetime(eff_start)]
        twr_index = 100.0 * (1.0 + twr_r).cumprod()
    else:
        twr_r = pd.Series(dtype=float)
        twr_index = pd.Series(dtype=float)

    # Optional IPCA real deflation on TWR index
    if real_ipca and portfolio.base_currency == "BRL" and not twr_index.empty:
        twr_index = deflate_price_series_ipca(db, twr_index)
        twr_r = twr_index.pct_change().dropna()

    # Benchmark return series
    bench_r = pd.Series(dtype=float)
    bench_index = pd.Series(dtype=float)
    if portfolio.benchmark_ticker and portfolio.benchmark_ticker in prices_adj.columns and not twr_index.empty:
        b_px = prices_adj[portfolio.benchmark_ticker].dropna()
        b_ccy = assets_meta[portfolio.benchmark_ticker].currency if portfolio.benchmark_ticker in assets_meta else "BRL"
        b_px = convert_price_series_currency(b_px, b_ccy, portfolio.base_currency, fx_series)
        if real_ipca and portfolio.base_currency == "BRL":
            b_px = deflate_price_series_ipca(db, b_px)
        b_aligned = b_px.reindex(twr_index.index).ffill().dropna()
        if len(b_aligned) > 2:
            bench_r = b_aligned.pct_change().dropna()
            bench_index = 100.0 * (b_aligned / float(b_aligned.iloc[0]))

    rf_series, rf_label = get_dynamic_daily_rf_series(db, twr_r.index, portfolio.base_currency, static_rf=static_rf)
    stats = compute_return_risk_stats(twr_r, rf_daily=rf_series, benchmark_returns=bench_r)
    stats["rf_source"] = rf_label

    # MWR / XIRR (investor money-weighted return)
    mwr_pct: float | None = None
    latest_nav = float(nav_df["nav"].iloc[-1]) if not nav_df.empty else 0.0
    if xirr_cfs and latest_nav > 0:
        xirr_dates_full = xirr_dates + [nav_df.index[-1].strftime("%Y-%m-%d")]
        xirr_cfs_full = xirr_cfs + [latest_nav]
        try:
            xirr_res = calculate_npv_irr(xirr_cfs_full, discount_rate=0.10, dates=xirr_dates_full)
            mwr_pct = xirr_res.get("irr_pct")
        except Exception:
            mwr_pct = None
    stats["mwr_xirr_pct"] = mwr_pct

    # Build current open positions breakdown
    positions: list[dict[str, Any]] = []
    total_positions_val = 0.0
    total_unrealized = 0.0
    total_realized = sum(realized_pnl_map.values())
    total_dividends = sum(dividends_map.values())

    for t in sorted(set(list(qty_map.keys()) + list(dividends_map.keys()) + list(realized_pnl_map.keys()))):
        q = qty_map[t]
        if q <= 1e-9 and abs(realized_pnl_map[t]) < 1e-6 and abs(dividends_map[t]) < 1e-6:
            continue
        last_px = (
            float(px_filled[t].dropna().iloc[-1])
            if (t in px_filled.columns and not px_filled[t].dropna().empty)
            else last_tx_price.get(t, 0.0)
        )
        mkt_val = q * last_px
        cost = cost_basis_map[t]
        avg_cost = (cost / q) if q > 1e-9 else 0.0
        unrealized = mkt_val - cost
        unrealized_pct = (unrealized / cost * 100.0) if cost > 1e-6 else 0.0
        total_positions_val += mkt_val
        total_unrealized += unrealized
        meta = assets_meta.get(t)
        positions.append(
            {
                "ticker": t,
                "name": meta.name if meta else t,
                "sector": meta.effective_sector if meta else "Sem Setor",
                "segment": meta.effective_segment if meta else "Geral",
                "quantity": round(q, 6),
                "avg_cost": round(avg_cost, 4),
                "last_price": round(last_px, 4),
                "cost_basis": round(cost, 2),
                "market_value": round(mkt_val, 2),
                "unrealized_pnl": round(unrealized, 2),
                "unrealized_pnl_pct": round(unrealized_pct, 2),
                "realized_pnl": round(realized_pnl_map[t], 2),
                "dividends": round(dividends_map[t], 2),
                "total_pnl": round(unrealized + realized_pnl_map[t] + dividends_map[t], 2),
                "weight_pct": 0.0,
            }
        )

    total_equity = cash_balance + total_positions_val
    for pos in positions:
        pos["weight_pct"] = round((pos["market_value"] / total_equity * 100.0), 2) if total_equity > 1e-6 else 0.0
    positions.sort(key=lambda x: x["market_value"], reverse=True)

    # Underwater drawdown curve
    underwater = []
    equity_curve = []
    if not twr_index.empty:
        rmax = twr_index.cummax()
        dd = (twr_index / rmax - 1.0) * 100.0
        for dt_v in twr_index.index:
            d_str = dt_v.strftime("%Y-%m-%d")
            equity_curve.append(
                {
                    "date": d_str,
                    "twr_index": round(float(twr_index.loc[dt_v]), 4),
                    "benchmark_index": round(float(bench_index.loc[dt_v]), 4) if (not bench_index.empty and dt_v in bench_index.index) else None,
                    "nav": round(float(nav_df.loc[dt_v, "nav"]), 2) if dt_v in nav_df.index else None,
                }
            )
            underwater.append({"date": d_str, "drawdown_pct": round(float(dd.loc[dt_v]), 2)})

    # Correlation across held assets (using adj_close returns for clean total-return correlation)
    corr_tickers = [p["ticker"] for p in positions if p["quantity"] > 0 and p["ticker"] in prices_adj.columns]
    corr_df = prices_adj[corr_tickers].pct_change() if len(corr_tickers) >= 2 else pd.DataFrame()
    corr_payload = compute_clustered_correlation(corr_df)

    return {
        "portfolio_id": portfolio.id,
        "portfolio_name": portfolio.name,
        "mode": "transactions",
        "base_currency": portfolio.base_currency,
        "benchmark_ticker": portfolio.benchmark_ticker,
        "real_ipca": real_ipca,
        "summary": {
            "total_equity": round(total_equity, 2),
            "positions_value": round(total_positions_val, 2),
            "cash_balance": round(cash_balance, 2),
            "net_contributions": round(total_net_contributions, 2),
            "unrealized_pnl": round(total_unrealized, 2),
            "realized_pnl": round(total_realized, 2),
            "total_dividends": round(total_dividends, 2),
            "total_fees": round(total_fees, 2),
            "total_gain": round(total_unrealized + total_realized + total_dividends, 2),
            "twr_pct": stats.get("cum_return_pct"),
            "mwr_xirr_pct": mwr_pct,
        },
        "positions": positions,
        "metrics": stats,
        "equity_curve": equity_curve,
        "underwater": underwater,
        "correlation": corr_payload,
    }


def evaluate_weighted_selection(
    db: Session,
    tickers: list[str],
    weights: dict[str, float] | None = None,
    benchmark_ticker: str = "^BVSP",
    base_currency: str = "BRL",
    start_date: str | None = None,
    end_date: str | None = None,
    real_ipca: bool = False,
    static_rf: float | None = None,
    lh: MarketLakehouse | None = None,
) -> dict[str, Any]:
    """
    Evaluate any filtered selection or static-weight portfolio:
    - Converts all assets to base_currency via USDBRL=X
    - Supports optional IPCA real deflation
    - Calculates portfolio + per-asset metrics, component risk contribution, and clustered correlation
    """
    store = lh or default_lakehouse
    clean_tickers = list(dict.fromkeys([t.strip().upper() for t in tickers if t.strip()]))
    if not clean_tickers:
        return {"tickers": [], "metrics": {}, "per_asset": [], "correlation": {"tickers": [], "matrix": []}}

    all_needed = list(dict.fromkeys(clean_tickers + ([benchmark_ticker] if benchmark_ticker else [])))
    prices = store.get_multi_ticker_prices(all_needed, start_date=start_date, end_date=end_date, price_col="adj_close")
    if prices.empty:
        return {"tickers": clean_tickers, "metrics": {}, "per_asset": [], "correlation": {"tickers": [], "matrix": []}}

    assets_meta = {
        a.ticker: a
        for a in db.execute(select(AssetMetadata).where(AssetMetadata.ticker.in_(all_needed))).scalars().all()
    }
    fx_series = get_fx_series(store, start_date=start_date, end_date=end_date)

    # Convert to base_currency
    converted = pd.DataFrame(index=prices.index)
    for t in all_needed:
        if t in prices.columns:
            ccy = assets_meta[t].currency if t in assets_meta else "BRL"
            s = convert_price_series_currency(prices[t].dropna(), ccy, base_currency, fx_series)
            if real_ipca and base_currency == "BRL":
                s = deflate_price_series_ipca(db, s)
            converted[t] = s

    avail = [t for t in clean_tickers if t in converted.columns and converted[t].notna().sum() >= 5]
    if not avail:
        return {"tickers": clean_tickers, "metrics": {}, "per_asset": [], "correlation": {"tickers": [], "matrix": []}}

    # Compute per-asset returns WITHOUT distorting via global dropna/ffill
    rets = pd.DataFrame({t: converted[t].dropna().pct_change() for t in avail})
    bench_r = converted[benchmark_ticker].dropna().pct_change() if (benchmark_ticker in converted.columns) else None

    # Normalize weights across available tickers
    if weights:
        w_vec = np.array([max(0.0, float(weights.get(t, 0.0) or 0.0)) for t in avail], dtype=float)
        if w_vec.sum() <= 1e-9:
            w_vec = np.full(len(avail), 1.0 / len(avail))
        else:
            w_vec = w_vec / w_vec.sum()
    else:
        w_vec = np.full(len(avail), 1.0 / len(avail))

    # Portfolio daily returns: weighted average over active assets on each trading day (handles holidays cleanly!)
    w_series = pd.Series(w_vec, index=avail)
    valid_mask = rets.notna()
    eff_weights = valid_mask.mul(w_series, axis=1)
    row_w_sum = eff_weights.sum(axis=1)
    port_r = (rets.fillna(0.0).mul(w_series, axis=1).sum(axis=1) / row_w_sum.replace(0, np.nan)).dropna()

    rf_series, rf_label = get_dynamic_daily_rf_series(db, port_r.index, base_currency, static_rf=static_rf)
    port_stats = compute_return_risk_stats(port_r, rf_daily=rf_series, benchmark_returns=bench_r)
    port_stats["rf_source"] = rf_label

    # Risk contribution per asset
    cov_ann = rets.cov(min_periods=10).fillna(0.0).values * 252.0
    port_var = float(w_vec @ cov_ann @ w_vec)
    port_vol = np.sqrt(max(port_var, 1e-12))
    mrc = (cov_ann @ w_vec) / port_vol
    rc_pct = (w_vec * mrc / port_vol) * 100.0

    per_asset = []
    for idx_i, t in enumerate(avail):
        st = compute_return_risk_stats(rets[t].dropna(), rf_daily=rf_series, benchmark_returns=bench_r)
        meta = assets_meta.get(t)
        per_asset.append(
            {
                "ticker": t,
                "name": meta.name if meta else t,
                "sector": meta.effective_sector if meta else "Sem Setor",
                "segment": meta.effective_segment if meta else "Geral",
                "weight_pct": round(float(w_vec[idx_i] * 100.0), 2),
                "risk_contrib_pct": round(float(rc_pct[idx_i]), 2),
                **st,
            }
        )

    # Portfolio equity curve & underwater
    eq = 100.0 * (1.0 + port_r).cumprod()
    dd = (eq / eq.cummax() - 1.0) * 100.0
    b_eq = pd.Series(dtype=float)
    if bench_r is not None and not bench_r.empty:
        b_sub = bench_r.reindex(eq.index).fillna(0.0)
        b_eq = 100.0 * (1.0 + b_sub).cumprod()

    equity_curve = [
        {
            "date": dt_v.strftime("%Y-%m-%d"),
            "portfolio_index": round(float(eq.loc[dt_v]), 4),
            "benchmark_index": round(float(b_eq.loc[dt_v]), 4) if (not b_eq.empty and dt_v in b_eq.index) else None,
        }
        for dt_v in eq.index
    ]
    underwater = [{"date": dt_v.strftime("%Y-%m-%d"), "drawdown_pct": round(float(dd.loc[dt_v]), 2)} for dt_v in dd.index]

    return {
        "mode": "weighted",
        "tickers": avail,
        "base_currency": base_currency,
        "benchmark_ticker": benchmark_ticker,
        "real_ipca": real_ipca,
        "metrics": port_stats,
        "per_asset": per_asset,
        "equity_curve": equity_curve,
        "underwater": underwater,
        "correlation": compute_clustered_correlation(rets),
    }
