from __future__ import annotations

import json


def test_full_market_api_crud_filters_history_alerts_ai_and_sse(isolated_env):
    client = isolated_env["client"]

    # 1. Health & HTML UI root
    assert client.get("/health").status_code == 200
    r_ui = client.get("/")
    assert r_ui.status_code == 200
    assert "eco_workbench" in r_ui.text

    # 2. Snapshot with combined filters + CSV export
    r_snap = client.get("/api/market/snapshot?exchange=B3&sector=Financeiro")
    assert r_snap.status_code == 200
    items = r_snap.json()["items"]
    assert len(items) >= 3
    assert all(i["exchange"] == "B3" and i["sector"] == "Financeiro" for i in items)

    r_csv = client.get("/api/market/snapshot?exchange=B3&export=csv")
    assert r_csv.status_code == 200
    assert "ticker,name" in r_csv.text

    # 3. Asset taxonomy override
    r_patch = client.patch("/api/market/assets/PETR4.SA", json={"custom_sector": "Oil & Gas Custom", "custom_segment": "Offshore"})
    assert r_patch.status_code == 200
    assert r_patch.json()["sector"] == "Oil & Gas Custom"

    # 4. History (daily + intraday 15m)
    r_hist = client.get("/api/market/history/PETR4.SA?interval=1d&adjusted=true")
    assert r_hist.status_code == 200
    bars = r_hist.json()["bars"]
    assert len(bars) > 200
    assert bars[-1]["ema_9"] is not None
    assert bars[-1]["rsi_14"] is not None

    r_intra = client.get("/api/market/history/PETR4.SA?interval=15m")
    assert r_intra.status_code == 200
    assert len(r_intra.json()["bars"]) == 80

    # 5. Fast Screener API
    r_scr = client.post("/api/market/screener", json={"exchange": "B3", "sort_by": "ret_21d_pct"})
    assert r_scr.status_code == 200
    assert r_scr.json()["engine"] == "duckdb-parquet"
    assert r_scr.json()["count"] >= 5

    # 6. Portfolio CRUD + Real Transaction + Performance
    r_p = client.post("/api/market/portfolios", json={"name": "API Real Port", "portfolio_type": "transactions", "base_currency": "BRL"})
    assert r_p.status_code == 201
    pid = r_p.json()["id"]

    r_tx = client.post(
        f"/api/market/portfolios/{pid}/transactions",
        json={"ticker": "PETR4.SA", "tx_type": "BUY", "trade_date": "2026-01-15", "quantity": 100, "price": 32.0, "fees": 5.0},
    )
    assert r_tx.status_code == 201
    r_perf = client.get(f"/api/market/portfolios/{pid}/performance?risk_free_rate=0.10")
    assert r_perf.status_code == 200
    assert r_perf.json()["summary"]["positions_value"] > 0

    # 7. Alerts creation & evaluation
    r_al = client.post("/api/market/alerts", json={"ticker": "PETR4.SA", "metric": "price", "operator": ">", "threshold": 1.0, "label": "Acima de 1"})
    assert r_al.status_code == 201
    r_als = client.get("/api/market/alerts")
    assert len(r_als.json()["alerts"]) >= 1

    # 8. CPU AI Copilot & BM25 Research Notes
    r_note = client.post("/api/ai/notes", json={"ticker": "VALE3.SA", "title": "Minério de Ferro China", "content": "Estímulo fiscal chinês impulsiona demanda de minério."})
    assert r_note.status_code == 201
    r_search = client.get("/api/ai/notes?q=minerio+china")
    assert r_search.status_code == 200
    assert len(r_search.json()["items"]) >= 1

    r_ask = client.post("/api/ai/ask", json={"question": "Quais ativos estão sobrevendidos por RSI?", "use_ollama": False})
    assert r_ask.status_code == 200
    assert r_ask.json()["engine"] == "deterministic-cpu"
    assert "duckdb_fast_screener" in r_ask.json()["tools_used"]

    # 9. SSE Stream initial snapshot (capped to 1 event for test)
    with client.stream("GET", "/api/market/stream?interval=5&auto_fetch=false&max_events=1") as resp:
        assert resp.status_code == 200
        body = "".join(resp.iter_text())
        assert "event: snapshot" in body
        data_line = [ln for ln in body.splitlines() if ln.startswith("data: ")][0]
        parsed = json.loads(data_line.replace("data: ", ""))
        assert parsed["count"] > 0
