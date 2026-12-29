from __future__ import annotations

from app.market.quant_lab import (
    optimize_portfolio,
    run_macro_factor_regression,
    run_stress_and_monte_carlo,
    scan_cointegrated_pairs,
)


def test_portfolio_optimization_methods(isolated_env):
    Session = isolated_env["Session"]
    lh = isolated_env["lakehouse"]
    tickers = ["PETR4.SA", "VALE3.SA", "ITUB4.SA", "WEGE3.SA", "AAPL"]
    with Session() as db:
        for method in ("hrp", "min_vol", "min_cvar", "max_sharpe", "equal_weight"):
            res = optimize_portfolio(db, tickers=tickers, method=method, lh=lh)
            assert res["method"] == method
            total_w = sum(w["weight"] for w in res["weights"])
            assert abs(total_w - 1.0) < 1e-4
            assert res["expected_vol_pct"] > 0
            assert len(res["frontier_cloud"]) == 250


def test_macro_factor_regression(isolated_env):
    lh = isolated_env["lakehouse"]
    res = run_macro_factor_regression(
        target_ticker="PETR4.SA",
        factor_tickers=["^BVSP", "USDBRL=X", "BZ=F"],
        hac_lags=5,
        lh=lh,
    )
    assert res["n_obs"] > 100
    assert res["cov_type"] == "HAC"
    assert res["alpha_ann_pct"] is not None


def test_cointegration_pairs_scanner(isolated_env):
    lh = isolated_env["lakehouse"]
    # ITUB4.SA and BBDC4.SA are synthetically cointegrated in conftest.py
    res = scan_cointegrated_pairs(
        tickers=["ITUB4.SA", "BBDC4.SA", "PETR4.SA", "WEGE3.SA"],
        lookback_days=252,
        max_pvalue=0.10,
        lh=lh,
    )
    pair_names = {(p["asset_a"], p["asset_b"]) for p in res["pairs"]}
    assert ("ITUB4.SA", "BBDC4.SA") in pair_names or ("BBDC4.SA", "ITUB4.SA") in pair_names


def test_stress_and_block_bootstrap_monte_carlo(isolated_env):
    lh = isolated_env["lakehouse"]
    res = run_stress_and_monte_carlo(
        tickers=["PETR4.SA", "VALE3.SA", "ITUB4.SA"],
        horizon_days=63,
        n_sims=200,
        block_size=8,
        lh=lh,
    )
    assert len(res["scenarios"]) >= 5
    assert len(res["fan_chart"]) == 63
    term = res["terminal_summary"]
    assert term["p5_index"] <= term["median_index"] <= term["p95_index"]
