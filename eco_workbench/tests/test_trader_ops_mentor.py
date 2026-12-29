from __future__ import annotations


def test_regime_diagnosis_sizing_rrg_journal_paper_and_mentor(isolated_env):
    client = isolated_env["client"]

    # 1. Market Pulse / Regime Macro
    r_reg = client.get("/api/market/regime")
    assert r_reg.status_code == 200
    reg = r_reg.json()
    assert reg["regime"] in ("RISK-ON", "NEUTRO", "CAUTELA", "DEFENSIVO")
    assert reg["breadth"]["universe_size"] >= 10
    assert reg["breadth"]["pct_above_sma200"] is not None

    # 2. Plain-Portuguese Diagnosis
    r_diag = client.get("/api/market/diagnosis/PETR4.SA")
    assert r_diag.status_code == 200
    diag = r_diag.json()
    assert diag["available"] is True
    assert len(diag["bullets"]) >= 2
    assert diag["metrics"]["atr_14"] > 0

    # 3. Pre-Trade Risk & Position Sizing (R-Multiple + Guardrails)
    r_sz = client.post(
        "/api/market/risk/position-size",
        json={
            "ticker": "PETR4.SA",
            "direction": "LONG",
            "capital": 100000.0,
            "risk_pct": 1.0,
            "atr_multiple": 2.0,
        },
    )
    assert r_sz.status_code == 200
    sz = r_sz.json()
    assert sz["shares"] > 0
    assert sz["risk_amount"] <= 1050.0
    assert sz["rr_ratio"] >= 2.0
    assert len(sz["guardrails"]) >= 1

    # Verify high-risk & tight-stop guardrails trigger properly
    r_bad = client.post(
        "/api/market/risk/position-size",
        json={
            "ticker": "PETR4.SA",
            "direction": "LONG",
            "capital": 100000.0,
            "risk_pct": 5.0,
            "entry_price": 40.0,
            "stop_price": 39.8,
            "target_price": 40.1,
        },
    )
    assert r_bad.status_code == 200
    codes = {g["code"] for g in r_bad.json()["guardrails"]}
    assert "HIGH_RISK_PCT" in codes
    assert "LOW_RR" in codes

    # 4. RRG 4-Quadrant Sector Rotation
    r_rrg = client.get("/api/market/rrg?benchmark=%5EBVSP&group_by=sector")
    assert r_rrg.status_code == 200
    rrg_items = r_rrg.json()["items"]
    assert len(rrg_items) >= 3
    assert all(it["quadrant"] in ("LIDERANDO", "ENFRAQUECENDO", "ATRASADO", "MELHORANDO") for it in rrg_items)

    # 5. Paper Simulator seeded + Round-Trip Trade Journal + Expectancy + MAE/MFE
    ports = client.get("/api/market/portfolios").json()["portfolios"]
    paper_ports = [p for p in ports if p["portfolio_type"] == "paper"]
    assert len(paper_ports) >= 1
    paper_id = paper_ports[0]["id"]

    r_jc = client.post(
        "/api/market/journal",
        json={
            "portfolio_id": paper_id,
            "ticker": "PETR4.SA",
            "direction": "LONG",
            "setup_name": "Tendência + Pullback",
            "entry_date": "2026-08-03",
            "entry_price": 30.0,
            "stop_price": 28.0,
            "target_price": 35.0,
            "quantity": 100,
            "fees": 5.0,
            "discipline_tag": "SEGUIU_PLANO",
            "thesis": "Teste automatizado Paper + Journal",
            "also_record_paper_tx": True,
        },
    )
    assert r_jc.status_code == 201
    jid = r_jc.json()["id"]

    r_close = client.patch(
        f"/api/market/journal/{jid}/close",
        json={"exit_date": "2026-09-01", "exit_price": 34.5, "post_mortem": "Alvo quase cheio (+2.2R)"},
    )
    assert r_close.status_code == 200

    r_j = client.get("/api/market/journal")
    assert r_j.status_code == 200
    jdata = r_j.json()
    assert jdata["summary"]["closed_trades"] >= 3
    assert jdata["summary"]["expectancy_brl"] is not None
    assert len(jdata["by_setup"]) >= 1
    assert len(jdata["by_discipline"]) >= 1

    # Confirm transaction was mirrored into Paper portfolio
    p_txs = client.get(f"/api/market/portfolios/{paper_id}/transactions").json()["transactions"]
    assert any(tx["ticker"] == "PETR4.SA" and tx["tx_type"] == "BUY" for tx in p_txs)

    # 6. Senior Trader Mentor Pre-Trade Audit (CPU deterministic)
    r_mentor = client.post(
        "/api/ai/mentor/audit",
        json={
            "ticker": "PETR4.SA",
            "direction": "LONG",
            "capital": 100000.0,
            "risk_pct": 1.0,
            "setup_name": "Tendência + Pullback",
            "thesis": "Pullback controlado acima da SMA 200",
            "portfolio_id": paper_id,
            "use_ollama": False,
        },
    )
    assert r_mentor.status_code == 200
    mdata = r_mentor.json()
    assert 0 <= mdata["score"] <= 100
    assert len(mdata["questions"]) >= 1
    assert "Auditoria do Mentor" in mdata["report"]
