from __future__ import annotations


def test_all_16_workstation_endpoints_and_scenarios(isolated_env):
    client = isolated_env["client"]

    # Health
    r_h = client.get("/api/workstation/health")
    assert r_h.status_code == 200
    assert len(r_h.json()["modules"]) == 5

    # 1. MatFin (4 ops)
    assert client.post("/api/workstation/matfin/taxas", json={"taxa_anual_pct": 12.0, "dias_periodo": 21, "base": "252", "inflacao_anual_pct": 4.5}).status_code == 200
    r_tvm = client.post("/api/workstation/matfin/tvm", json={"resolver": "FV", "pv": -10000, "pmt": -500, "n": 12, "taxa_periodo_pct": 1.0, "antecipado": True})
    assert r_tvm.status_code == 200
    assert r_tvm.json()["resultado"]["fv"] > 16000
    assert client.post("/api/workstation/matfin/desconto", json={"valor_nominal": 10000, "taxa_anual_pct": 15, "dias": 90, "tipo": "COMERCIAL_SIMPLES"}).status_code == 200
    # Excel pt-BR paste vector test
    r_dur = client.post("/api/workstation/matfin/duration", json={"fluxos": "50,00; 50,00; 1.050,00", "taxa_periodo_pct": 5.0, "periodos_por_ano": 2})
    assert r_dur.status_code == 200
    assert r_dur.json()["resultado"]["duration_macaulay_anos"] > 0

    # 2. Crédito & Capital (3 ops, including zero-rate edge case)
    for sis in ("PRICE", "SAC", "SAM", "AMERICANO"):
        r_am = client.post("/api/workstation/credito/amortizacao", json={"principal": 12000, "taxa_mensal_pct": 0.0, "prazo_meses": 12, "sistema": sis})
        assert r_am.status_code == 200
        assert abs(r_am.json()["resultado"]["total_amortizado"] - 12000.0) < 0.05
    assert client.post("/api/workstation/credito/wacc", json={"valor_patrimonio_e": 600000, "valor_divida_d": 400000, "taxa_livre_risco_pct": 11.0, "beta": 1.15, "premio_risco_mercado_pct": 5.5, "custo_divida_kd_pct": 13.5, "aliquota_ir_pct": 34.0, "premio_risco_pais_pct": 2.0}).status_code == 200
    assert client.post("/api/workstation/credito/alavancagens", json={"receita_liquida": 1000000, "custos_variaveis": 550000, "custos_fixos_operacionais": 250000, "despesas_juros": 60000, "amortizacao_principal_periodo": 80000}).status_code == 200

    # 3. Valuation (3 ops + strict Gordon WACC <= g guard)
    assert client.post("/api/workstation/valuation/projeto", json={"fluxos": "-100000, 35000, 40000, 45000", "taxa_desconto_pct": 12.0}).status_code == 200
    r_dcf = client.post("/api/workstation/valuation/dcf", json={"fluxos_projetados": "120000, 138000, 158000", "taxa_desconto_pct": 13.0, "taxa_crescimento_perpetuo_g_pct": 4.0, "divida_liquida": 250000, "numero_acoes": 100000})
    assert r_dcf.status_code == 200
    assert len(r_dcf.json()["serie_ou_tabela"]) == 5  # 5x5 sensitivity matrix
    r_dcf_bad = client.post("/api/workstation/valuation/dcf", json={"fluxos_projetados": "100, 110", "taxa_desconto_pct": 4.0, "taxa_crescimento_perpetuo_g_pct": 5.0})
    assert r_dcf_bad.status_code == 400
    assert client.post("/api/workstation/valuation/multiplos", json={"preco_acao": 28.5, "numero_acoes": 1000000, "divida_bruta": 12000000, "caixa": 4000000, "receita_liquida": 25000000, "ebitda": 6500000, "lucro_liquido": 3200000, "patrimonio_liquido": 18000000}).status_code == 200

    # 4. Portfólio & Renda Fixa (2 ops)
    assert client.post("/api/workstation/portfolio/analise", json={"retornos_pct": "1.8, -0.9, 2.4, 1.1, -2.2, 3.0", "retornos_benchmark_pct": "1.2, -1.1, 1.9, 0.9, -2.5, 2.2"}).status_code == 200
    r_rf = client.post("/api/workstation/portfolio/renda-fixa", json={"valor_face": 1000, "taxa_anual_pct": 12.0, "dias": 252, "base": "252", "preco_mercado_para_ytm": 890.0})
    assert r_rf.status_code == 200
    assert r_rf.json()["resultado"]["ytm_implicita_anual_pct"] is not None

    # 5. FP&A (4 ops + exact EBITDA bridge reconciliation)
    r_br = client.post("/api/workstation/fpa/bridge-ebitda", json={"volume_orcado": 10000, "preco_orcado": 100, "custo_var_unit_orcado": 60, "custo_fixo_orcado": 200000, "volume_real": 11200, "preco_real": 98, "custo_var_unit_real": 58.5, "custo_fixo_real": 210000})
    assert r_br.status_code == 200
    assert r_br.json()["resultado"]["erro_reconciliacao"] == 0.0
    assert client.post("/api/workstation/fpa/ciclos", json={"receita_anual": 3600000, "cmv_anual": 2160000, "estoques": 270000, "contas_a_receber": 450000, "fornecedores": 210000}).status_code == 200
    assert client.post("/api/workstation/fpa/breakeven", json={"preco_unitario": 150, "custo_variavel_unitario": 90, "custos_fixos_totais": 120000}).status_code == 200
    assert client.post("/api/workstation/fpa/roic-dupont", json={"receita_liquida": 5000000, "ebit": 900000, "lair": 780000, "lucro_liquido": 514800, "ativo_total": 4000000, "patrimonio_liquido": 2200000, "capital_investido": 3100000}).status_code == 200

    # 6. Saved Scenarios CRUD (SQLite)
    r_sc = client.post("/api/workstation/scenarios", json={"title": "DCF Base", "module": "valuation", "operation": "dcf", "summary_note": "Preço Justo: 16,40", "inputs": {"taxa_desconto_pct": 13.0}, "resultado": {"preco_justo_por_acao": 16.4}})
    assert r_sc.status_code == 201
    sc_id = r_sc.json()["id"]
    assert len(client.get("/api/workstation/scenarios").json()["items"]) >= 1
    assert client.delete(f"/api/workstation/scenarios/{sc_id}").status_code == 200

    # 7. Verify all 3 migrated LifeHub BCB indicators exist in /api/core/presets
    presets = client.get("/api/core/presets").json()["presets"]
    codes = {v["code"] for v in presets.values()}
    assert {29037, 24369, 5793, 432, 433, 1, 20539, 20714, 21082, 24363, 13762, 4513}.issubset(codes)
