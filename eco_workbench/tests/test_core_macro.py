from __future__ import annotations

import numpy as np

from app.core.analytics import calculate_npv_irr, deflate_series, run_ols_regression


def test_deflate_series_exact():
    nominal = [
        {"date": "2024-01-01", "value": 100.0},
        {"date": "2024-02-01", "value": 105.0},
        {"date": "2024-03-01", "value": 110.0},
    ]
    # 10% inflation per month
    inflation = [
        {"date": "2024-01-01", "value": 0.0},
        {"date": "2024-02-01", "value": 10.0},
        {"date": "2024-03-01", "value": 10.0},
    ]
    res = deflate_series(nominal, inflation, base_date="2024-03-01")
    pts = res["points"]
    assert len(pts) == 3
    # 100 in Jan deflated to March with 21% cumulative inflation -> 121.0 real BRL
    assert abs(pts[0]["real"] - 121.0) < 0.05
    assert abs(pts[-1]["real"] - 110.0) < 0.01


def test_npv_irr_and_xirr():
    res = calculate_npv_irr([-1000.0, 400.0, 400.0, 400.0], discount_rate=0.10)
    assert res["npv"] < 0  # PV of 400*3 @ 10% = 994.74 < 1000
    assert res["irr"] is not None
    assert 0.09 < res["irr"] < 0.10

    xres = calculate_npv_irr(
        [-1000.0, 1100.0],
        discount_rate=0.05,
        dates=["2024-01-01", "2025-01-01"],
    )
    assert xres["mode"] == "xirr"
    assert abs(xres["irr_pct"] - 10.0) < 0.2


def test_ols_regression_hac():
    rng = np.random.default_rng(7)
    x = rng.normal(0, 1, size=100)
    y = 1.5 + 2.2 * x + rng.normal(0, 0.15, size=100)
    res = run_ols_regression(y.tolist(), {"factor": x.tolist()}, add_constant=True, hac_lags=3)
    assert res["r_squared"] > 0.95
    assert res["cov_type"] == "HAC"
    coefs = {c["variable"]: c["coef"] for c in res["coefficients"]}
    assert abs(coefs["const"] - 1.5) < 0.1
    assert abs(coefs["factor"] - 2.2) < 0.1


def test_core_endpoints(isolated_env):
    client = isolated_env["client"]
    r_presets = client.get("/api/core/presets")
    assert r_presets.status_code == 200
    assert "cdi_diario" in r_presets.json()["presets"]

    r_npv = client.post("/api/core/npv-irr", json={"cashflows": [-1000, 600, 600], "discount_rate": 0.10})
    assert r_npv.status_code == 200
    assert r_npv.json()["npv"] > 0
