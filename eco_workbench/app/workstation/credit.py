"""
Módulo 2 — Crédito, Financiamentos & Estrutura de Capital:
- Sistemas de Amortização: SAC, PRICE, SAM (Misto) e AMERICANO (com taxa zero e amortização extra)
- CET (Custo Efetivo Total) via solver robusto (Brent + Newton-Raphson)
- WACC (Custo Médio Ponderado de Capital com CAPM)
- Alavancagens (GAO, GAF, GAT) e DSCR (Índice de Cobertura do Serviço da Dívida)
"""

from __future__ import annotations

from typing import Any, Literal

import numpy as np

from .conventions import arredondar, solve_rate

SistemaAmortizacao = Literal["SAC", "PRICE", "SAM", "AMERICANO"]


def simular_amortizacao(
    principal: float,
    taxa_mensal_pct: float,
    prazo_meses: int,
    sistema: SistemaAmortizacao = "PRICE",
    tarifa_abertura: float = 0.0,
    seguro_mensal: float = 0.0,
    amortizacao_extra_mensal: float = 0.0,
) -> dict[str, Any]:
    """
    Simula cronograma completo para SAC, PRICE, SAM ou AMERICANO com cálculo exato de CET.
    Garante tratamento explícito para taxa zero (i == 0) e soma de amortizações == principal.
    """
    if principal <= 0:
        raise ValueError("principal deve ser maior que zero.")
    if prazo_meses <= 0:
        raise ValueError("prazo_meses deve ser maior que zero.")
    if taxa_mensal_pct < 0:
        raise ValueError("taxa_mensal_pct não pode ser negativa.")
    if tarifa_abertura < 0 or seguro_mensal < 0 or amortizacao_extra_mensal < 0:
        raise ValueError("Tarifas, seguros e amortizações extras não podem ser negativos.")

    i = taxa_mensal_pct / 100.0
    n = int(prazo_meses)

    # Parcela base Price (trata i == 0 explicitamente)
    if abs(i) < 1e-12:
        pmt_price = principal / n
    else:
        fator = (1.0 + i) ** n
        pmt_price = principal * (i * fator) / (fator - 1.0)

    amort_sac_fixa = principal / n

    saldo = float(principal)
    tabela: list[dict[str, Any]] = []
    fluxos_cet: list[float] = [-(principal - tarifa_abertura)]

    total_juros = 0.0
    total_amort = 0.0
    total_seguros = 0.0
    total_pago = tarifa_abertura

    for m in range(1, n + 1):
        if saldo <= 1e-8:
            break

        juros = saldo * i
        if sistema == "PRICE":
            amort_base = pmt_price - juros
        elif sistema == "SAC":
            amort_base = amort_sac_fixa
        elif sistema == "SAM":
            # SAM = média aritmética entre prestação/amortização do SAC e da Price
            amort_price_m = pmt_price - juros
            amort_base = 0.5 * (amort_sac_fixa + amort_price_m)
        elif sistema == "AMERICANO":
            amort_base = saldo if m == n else 0.0
        else:
            raise ValueError(f"Sistema inválido: {sistema}")

        amort_base = max(0.0, amort_base)
        # Na última parcela, liquida eventual resíduo de arredondamento
        if m == n and amort_base < saldo and sistema != "AMERICANO":
            amort_base = saldo

        extra = min(amortizacao_extra_mensal, max(0.0, saldo - amort_base))
        amort_total = min(saldo, amort_base + extra)
        prestacao = amort_total + juros + seguro_mensal
        saldo = max(0.0, saldo - amort_total)

        total_juros += juros
        total_amort += amort_total
        total_seguros += seguro_mensal
        total_pago += prestacao
        fluxos_cet.append(prestacao)

        tabela.append({
            "mes": m,
            "prestacao": arredondar(prestacao, 2),
            "amortizacao": arredondar(amort_total, 2),
            "juros": arredondar(juros, 2),
            "seguros_tarifas": arredondar(seguro_mensal, 2),
            "saldo_devedor": arredondar(saldo, 2),
        })

    # Cálculo rigoroso do CET mensal e anual via brentq/Newton
    cf_arr = np.asarray(fluxos_cet, dtype=float)
    t_arr = np.arange(len(cf_arr), dtype=float)

    def cet_npv(r: float) -> float:
        return float(np.sum(cf_arr / ((1.0 + r) ** t_arr)))

    def cet_npv_prime(r: float) -> float:
        return float(np.sum(-t_arr[1:] * cf_arr[1:] / ((1.0 + r) ** (t_arr[1:] + 1.0))))

    cet_mensal = solve_rate(cet_npv, cet_npv_prime, low=-0.5, high=5.0, guess=max(i, 0.01))
    if cet_mensal is None:
        cet_mensal = i
    cet_anual = (1.0 + cet_mensal) ** 12 - 1.0

    formula_map = {
        "PRICE": r"PMT = P \cdot \frac{i(1+i)^n}{(1+i)^n - 1} \;;\; A_t = PMT - J_t",
        "SAC": r"A = \frac{P}{n} \;;\; J_t = SD_{t-1}\cdot i \;;\; PMT_t = A + J_t",
        "SAM": r"PMT_t^{\text{SAM}} = \frac{PMT_t^{\text{SAC}} + PMT_t^{\text{PRICE}}}{2}",
        "AMERICANO": r"J_t = P\cdot i \;\; (t < n) \;;\; PMT_n = P(1+i)",
    }

    return {
        "resultado": {
            "sistema": sistema,
            "primeira_parcela": tabela[0]["prestacao"] if tabela else 0.0,
            "ultima_parcela": tabela[-1]["prestacao"] if tabela else 0.0,
            "total_amortizado": arredondar(total_amort, 2),
            "total_juros": arredondar(total_juros, 2),
            "total_seguros_tarifas": arredondar(total_seguros + tarifa_abertura, 2),
            "total_pago": arredondar(total_pago, 2),
            "meses_efetivos": len(tabela),
            "meses_economizados": n - len(tabela),
            "cet_mensal_pct": arredondar(cet_mensal * 100.0, 4),
            "cet_anual_pct": arredondar(cet_anual * 100.0, 4),
        },
        "formula_latex": formula_map[sistema],
        "premissas": {
            "principal": principal,
            "taxa_mensal_pct": taxa_mensal_pct,
            "prazo_contratado_meses": n,
            "tarifa_abertura": tarifa_abertura,
            "seguro_mensal": seguro_mensal,
            "amortizacao_extra_mensal": amortizacao_extra_mensal,
            "calculo_cet": "Taxa interna de retorno do fluxo líquido desembolsado (Resolução CMN 3.517)",
        },
        "serie_ou_tabela": tabela,
    }


def calcular_wacc(
    valor_patrimonio_e: float,
    valor_divida_d: float,
    taxa_livre_risco_pct: float,
    beta: float,
    premio_risco_mercado_pct: float,
    custo_divida_kd_pct: float,
    aliquota_ir_pct: float = 34.0,
    premio_risco_pais_pct: float = 0.0,
) -> dict[str, Any]:
    """WACC com Custo de Capital Próprio (Ke) via CAPM + benefício fiscal da dívida."""
    total = valor_patrimonio_e + valor_divida_d
    if total <= 0:
        raise ValueError("A soma de Patrimônio (E) + Dívida (D) deve ser maior que zero.")
    if valor_patrimonio_e < 0 or valor_divida_d < 0:
        raise ValueError("Patrimônio (E) e Dívida (D) não podem ser negativos.")
    if not (0.0 <= aliquota_ir_pct <= 100.0):
        raise ValueError("aliquota_ir_pct deve estar entre 0 e 100.")

    we = valor_patrimonio_e / total
    wd = valor_divida_d / total
    ke = (taxa_livre_risco_pct + beta * premio_risco_mercado_pct + premio_risco_pais_pct) / 100.0
    kd = custo_divida_kd_pct / 100.0
    tax = aliquota_ir_pct / 100.0
    kd_pos_ir = kd * (1.0 - tax)
    wacc = we * ke + wd * kd_pos_ir

    return {
        "resultado": {
            "wacc_pct": arredondar(wacc * 100.0, 4),
            "ke_capm_pct": arredondar(ke * 100.0, 4),
            "kd_bruto_pct": arredondar(kd * 100.0, 4),
            "kd_pos_ir_pct": arredondar(kd_pos_ir * 100.0, 4),
            "peso_equity_pct": arredondar(we * 100.0, 2),
            "peso_divida_pct": arredondar(wd * 100.0, 2),
            "beneficio_fiscal_divida_pp": arredondar((kd - kd_pos_ir) * 100.0, 4),
        },
        "formula_latex": r"WACC = \frac{E}{E+D}K_e + \frac{D}{E+D}K_d(1-T) \;;\; K_e = R_f + \beta \cdot ERP + R_{\text{país}}",
        "premissas": {
            "aliquota_ir_csll_pct": aliquota_ir_pct,
            "beta_alavancado": beta,
            "modelo_ke": "CAPM com prêmio de risco país",
        },
        "serie_ou_tabela": [
            {"componente": "Capital Próprio (Ke)", "peso_pct": arredondar(we * 100.0, 2), "custo_pct": arredondar(ke * 100.0, 4), "contribuicao_pp": arredondar(we * ke * 100.0, 4)},
            {"componente": "Dívida Pós-IR Kd(1-T)", "peso_pct": arredondar(wd * 100.0, 2), "custo_pct": arredondar(kd_pos_ir * 100.0, 4), "contribuicao_pp": arredondar(wd * kd_pos_ir * 100.0, 4)},
        ],
    }


def calcular_alavancagens_dscr(
    receita_liquida: float,
    custos_variaveis: float,
    custos_fixos_operacionais: float,
    despesas_juros: float,
    amortizacao_principal_periodo: float,
    ebitda: float | None = None,
    impostos_caixa: float = 0.0,
) -> dict[str, Any]:
    """
    Calcula Alavancagem Operacional (GAO), Financeira (GAF), Total (GAT) e
    Índice de Cobertura do Serviço da Dívida (DSCR).
    """
    margem_contribuicao = receita_liquida - custos_variaveis
    ebit = margem_contribuicao - custos_fixos_operacionais
    lair = ebit - despesas_juros

    gao = (margem_contribuicao / ebit) if abs(ebit) > 1e-9 else None
    gaf = (ebit / lair) if abs(lair) > 1e-9 else None
    gat = (gao * gaf) if (gao is not None and gaf is not None) else None

    servico_divida = despesas_juros + amortizacao_principal_periodo
    fluxo_disponivel_servico = (ebitda if ebitda is not None else ebit) - impostos_caixa
    dscr = (fluxo_disponivel_servico / servico_divida) if servico_divida > 1e-9 else None

    status_dscr = (
        "Sem serviço de dívida" if dscr is None
        else "Folga confortável (≥ 1,25x)" if dscr >= 1.25
        else "Atenção (1,00x – 1,25x)" if dscr >= 1.0
        else "Insuficiente (< 1,00x)"
    )

    return {
        "resultado": {
            "margem_contribuicao": arredondar(margem_contribuicao, 2),
            "ebit": arredondar(ebit, 2),
            "lair": arredondar(lair, 2),
            "gao": arredondar(gao, 4) if gao is not None else None,
            "gaf": arredondar(gaf, 4) if gaf is not None else None,
            "gat": arredondar(gat, 4) if gat is not None else None,
            "servico_divida": arredondar(servico_divida, 2),
            "fluxo_disponivel_divida": arredondar(fluxo_disponivel_servico, 2),
            "dscr": arredondar(dscr, 4) if dscr is not None else None,
            "status_dscr": status_dscr,
        },
        "formula_latex": r"GAO = \frac{MC}{EBIT} \;;\; GAF = \frac{EBIT}{LAIR} \;;\; GAT = GAO \times GAF \;;\; DSCR = \frac{EBITDA - IR_{\text{caixa}}}{Juros + Amort.}",
        "premissas": {
            "base_dscr": "EBITDA informado" if ebitda is not None else "EBIT (proxy de geração operacional)",
            "impostos_caixa": impostos_caixa,
        },
        "serie_ou_tabela": [
            {"metrica": "Margem de Contribuição", "valor": arredondar(margem_contribuicao, 2)},
            {"metrica": "EBIT", "valor": arredondar(ebit, 2)},
            {"metrica": "LAIR", "valor": arredondar(lair, 2)},
            {"metrica": "Serviço da Dívida", "valor": arredondar(servico_divida, 2)},
        ],
    }
