"""
Módulo 5 — FP&A & Finanças Corporativas:
- Ciclos Operacional e Financeiro (PMRE, PMRV, PMPC, CCC) e NCG (Necessidade de Capital de Giro)
- Ponto de Equilíbrio (Break-even Contábil, Financeiro, Econômico) e Margem de Segurança
- ROIC e Decomposição ROE DuPont (3 e 5 fatores)
- Bridge de EBITDA (reconciliação exata Orçado -> Volume -> Preço -> Custo Variável -> Custo Fixo -> Real)
"""

from __future__ import annotations

from typing import Any

from .conventions import arredondar


def calcular_ciclos_ncg(
    receita_anual: float,
    cmv_anual: float,
    compras_anuais: float | None,
    estoques: float,
    contas_a_receber: float,
    fornecedores: float,
    outros_ativos_operacionais: float = 0.0,
    outros_passivos_operacionais: float = 0.0,
    base_dias: int = 360,
) -> dict[str, Any]:
    """Calcula PMRE, PMRV, PMPC, Ciclo Operacional, Ciclo de Conversão de Caixa (CCC) e NCG."""
    if receita_anual <= 0 or cmv_anual <= 0:
        raise ValueError("receita_anual e cmv_anual devem ser maiores que zero.")
    compras = compras_anuais if (compras_anuais is not None and compras_anuais > 0) else cmv_anual

    pmre = (estoques / cmv_anual) * base_dias
    pmrv = (contas_a_receber / receita_anual) * base_dias
    pmpc = (fornecedores / compras) * base_dias

    ciclo_operacional = pmre + pmrv
    ccc = ciclo_operacional - pmpc

    aco = estoques + contas_a_receber + outros_ativos_operacionais
    pco = fornecedores + outros_passivos_operacionais
    ncg = aco - pco
    ncg_sobre_receita = (ncg / receita_anual) * 100.0

    return {
        "resultado": {
            "pmre_dias": arredondar(pmre, 2),
            "pmrv_dias": arredondar(pmrv, 2),
            "pmpc_dias": arredondar(pmpc, 2),
            "ciclo_operacional_dias": arredondar(ciclo_operacional, 2),
            "ciclo_conversao_caixa_ccc_dias": arredondar(ccc, 2),
            "ativo_circulante_operacional": arredondar(aco, 2),
            "passivo_circulante_operacional": arredondar(pco, 2),
            "ncg": arredondar(ncg, 2),
            "ncg_pct_receita": arredondar(ncg_sobre_receita, 2),
        },
        "formula_latex": r"CCC = PMRE + PMRV - PMPC \;;\; NCG = ACO - PCO",
        "premissas": {
            "base_dias_ano": base_dias,
            "compras_utilizadas": arredondar(compras, 2),
        },
        "serie_ou_tabela": [
            {"etapa": "PMRE (Estocagem)", "dias": arredondar(pmre, 2)},
            {"etapa": "PMRV (Recebimento)", "dias": arredondar(pmrv, 2)},
            {"etapa": "PMPC (Pagamento)", "dias": arredondar(-pmpc, 2)},
            {"etapa": "CCC (Ciclo Financeiro)", "dias": arredondar(ccc, 2)},
        ],
    }


def calcular_breakeven(
    preco_unitario: float,
    custo_variavel_unitario: float,
    custos_fixos_totais: float,
    depreciacao_nao_caixa: float = 0.0,
    lucro_alvo: float = 0.0,
    volume_atual_unidades: float | None = None,
) -> dict[str, Any]:
    """Calcula Ponto de Equilíbrio Contábil, Financeiro e Econômico + Margem de Segurança."""
    mc_unit = preco_unitario - custo_variavel_unitario
    if mc_unit <= 0:
        raise ValueError("Margem de contribuição unitária (Preço − Custo Variável) deve ser positiva.")
    if custos_fixos_totais < 0:
        raise ValueError("custos_fixos_totais não pode ser negativo.")

    mc_pct = (mc_unit / preco_unitario) * 100.0
    pe_contabil_un = custos_fixos_totais / mc_unit
    pe_financeiro_un = max(0.0, custos_fixos_totais - depreciacao_nao_caixa) / mc_unit
    pe_economico_un = (custos_fixos_totais + lucro_alvo) / mc_unit

    margem_seg_un: float | None = None
    margem_seg_pct: float | None = None
    if volume_atual_unidades is not None and volume_atual_unidades > 0:
        margem_seg_un = volume_atual_unidades - pe_contabil_un
        margem_seg_pct = (margem_seg_un / volume_atual_unidades) * 100.0

    return {
        "resultado": {
            "margem_contribuicao_unitaria": arredondar(mc_unit, 2),
            "margem_contribuicao_pct": arredondar(mc_pct, 2),
            "pe_contabil_unidades": arredondar(pe_contabil_un, 2),
            "pe_contabil_receita": arredondar(pe_contabil_un * preco_unitario, 2),
            "pe_financeiro_unidades": arredondar(pe_financeiro_un, 2),
            "pe_financeiro_receita": arredondar(pe_financeiro_un * preco_unitario, 2),
            "pe_economico_unidades": arredondar(pe_economico_un, 2),
            "pe_economico_receita": arredondar(pe_economico_un * preco_unitario, 2),
            "margem_seguranca_unidades": arredondar(margem_seg_un, 2) if margem_seg_un is not None else None,
            "margem_seguranca_pct": arredondar(margem_seg_pct, 2) if margem_seg_pct is not None else None,
        },
        "formula_latex": r"PE_{\text{cont}} = \frac{CF}{P - CV_u} \;;\; PE_{\text{fin}} = \frac{CF - \text{Depr.}}{P - CV_u} \;;\; PE_{\text{econ}} = \frac{CF + L_{\text{alvo}}}{P - CV_u}",
        "premissas": {
            "preco_unitario": preco_unitario,
            "custo_variavel_unitario": custo_variavel_unitario,
            "depreciacao_nao_caixa": depreciacao_nao_caixa,
            "lucro_alvo": lucro_alvo,
        },
        "serie_ou_tabela": [
            {"tipo": "PE Financeiro", "unidades": arredondar(pe_financeiro_un, 2), "receita": arredondar(pe_financeiro_un * preco_unitario, 2)},
            {"tipo": "PE Contábil", "unidades": arredondar(pe_contabil_un, 2), "receita": arredondar(pe_contabil_un * preco_unitario, 2)},
            {"tipo": "PE Econômico", "unidades": arredondar(pe_economico_un, 2), "receita": arredondar(pe_economico_un * preco_unitario, 2)},
        ],
    }


def calcular_roic_dupont(
    receita_liquida: float,
    ebit: float,
    lair: float,
    lucro_liquido: float,
    ativo_total: float,
    patrimonio_liquido: float,
    capital_investido: float,
    aliquota_ir_efetiva_pct: float = 34.0,
) -> dict[str, Any]:
    """ROIC (NOPAT / Capital Investido) e decomposição DuPont do ROE (3 e 5 fatores)."""
    if any(v <= 0 for v in (receita_liquida, ativo_total, patrimonio_liquido, capital_investido)):
        raise ValueError("Receita, Ativo Total, Patrimônio Líquido e Capital Investido devem ser maiores que zero.")

    nopat = ebit * (1.0 - aliquota_ir_efetiva_pct / 100.0)
    roic = (nopat / capital_investido) * 100.0

    # DuPont 3 fatores: ROE = Margem Líquida * Giro do Ativo * Multiplicador de Alavancagem
    margem_liquida = lucro_liquido / receita_liquida
    giro_ativo = receita_liquida / ativo_total
    alavancagem = ativo_total / patrimonio_liquido
    roe = margem_liquida * giro_ativo * alavancagem * 100.0

    # DuPont 5 fatores: Carga Tributária * Carga de Juros * Margem EBIT * Giro * Alavancagem
    carga_tributaria = (lucro_liquido / lair) if abs(lair) > 1e-9 else 0.0
    carga_juros = (lair / ebit) if abs(ebit) > 1e-9 else 0.0
    margem_ebit = ebit / receita_liquida

    return {
        "resultado": {
            "nopat": arredondar(nopat, 2),
            "roic_pct": arredondar(roic, 4),
            "roe_pct": arredondar(roe, 4),
            "roa_pct": arredondar((lucro_liquido / ativo_total) * 100.0, 4),
            "margem_liquida_pct": arredondar(margem_liquida * 100.0, 4),
            "margem_ebit_pct": arredondar(margem_ebit * 100.0, 4),
            "giro_ativo": arredondar(giro_ativo, 4),
            "multiplicador_alavancagem": arredondar(alavancagem, 4),
            "carga_tributaria_fator": arredondar(carga_tributaria, 4),
            "carga_juros_fator": arredondar(carga_juros, 4),
        },
        "formula_latex": r"ROIC = \frac{EBIT(1-T)}{\text{Capital Investido}} \;;\; ROE = \underbrace{\frac{LL}{LAIR}}_{\text{IR}} \cdot \underbrace{\frac{LAIR}{EBIT}}_{\text{Juros}} \cdot \underbrace{\frac{EBIT}{Rec}}_{\text{Mg. EBIT}} \cdot \underbrace{\frac{Rec}{Ativo}}_{\text{Giro}} \cdot \underbrace{\frac{Ativo}{PL}}_{\text{Alav.}}",
        "premissas": {
            "aliquota_ir_efetiva_pct": aliquota_ir_efetiva_pct,
        },
        "serie_ou_tabela": [
            {"fator": "Margem Líquida (%)", "valor": arredondar(margem_liquida * 100.0, 2)},
            {"fator": "Giro do Ativo (x)", "valor": arredondar(giro_ativo, 4)},
            {"fator": "Alavancagem (Ativo/PL)", "valor": arredondar(alavancagem, 4)},
            {"fator": "ROE (%)", "valor": arredondar(roe, 2)},
            {"fator": "ROIC (%)", "valor": arredondar(roic, 2)},
        ],
    }


def calcular_bridge_ebitda(
    volume_orcado: float,
    preco_orcado: float,
    custo_var_unit_orcado: float,
    custo_fixo_orcado: float,
    volume_real: float,
    preco_real: float,
    custo_var_unit_real: float,
    custo_fixo_real: float,
) -> dict[str, Any]:
    """
    Bridge (Ponte) de EBITDA com reconciliação algébrica EXATA entre EBITDA Orçado e EBITDA Real:
      EBITDA_Orçado
      + Efeito Volume  = (V_real - V_orç) * (P_orç - CV_orç)
      + Efeito Preço   = V_real * (P_real - P_orç)
      + Efeito Custo Variável = -V_real * (CV_real - CV_orç)
      + Efeito Custo Fixo     = -(CF_real - CF_orç)
      == EBITDA_Real (identidade exata!)
    """
    ebitda_orcado = volume_orcado * (preco_orcado - custo_var_unit_orcado) - custo_fixo_orcado
    ebitda_real = volume_real * (preco_real - custo_var_unit_real) - custo_fixo_real

    efeito_volume = (volume_real - volume_orcado) * (preco_orcado - custo_var_unit_orcado)
    efeito_preco = volume_real * (preco_real - preco_orcado)
    efeito_custo_var = -volume_real * (custo_var_unit_real - custo_var_unit_orcado)
    efeito_custo_fixo = -(custo_fixo_real - custo_fixo_orcado)

    variacao_total = ebitda_real - ebitda_orcado
    reconciliado = ebitda_orcado + efeito_volume + efeito_preco + efeito_custo_var + efeito_custo_fixo
    diferenca_reconciliacao = abs(ebitda_real - reconciliado)

    bridge = [
        {"etapa": "EBITDA Orçado", "valor": arredondar(ebitda_orcado, 2), "tipo": "BASE"},
        {"etapa": "Efeito Volume", "valor": arredondar(efeito_volume, 2), "tipo": "DELTA"},
        {"etapa": "Efeito Preço", "valor": arredondar(efeito_preco, 2), "tipo": "DELTA"},
        {"etapa": "Efeito Custo Variável", "valor": arredondar(efeito_custo_var, 2), "tipo": "DELTA"},
        {"etapa": "Efeito Custo Fixo", "valor": arredondar(efeito_custo_fixo, 2), "tipo": "DELTA"},
        {"etapa": "EBITDA Real", "valor": arredondar(ebitda_real, 2), "tipo": "TOTAL"},
    ]

    return {
        "resultado": {
            "ebitda_orcado": arredondar(ebitda_orcado, 2),
            "efeito_volume": arredondar(efeito_volume, 2),
            "efeito_preco": arredondar(efeito_preco, 2),
            "efeito_custo_variavel": arredondar(efeito_custo_var, 2),
            "efeito_custo_fixo": arredondar(efeito_custo_fixo, 2),
            "ebitda_real": arredondar(ebitda_real, 2),
            "variacao_total_rs": arredondar(variacao_total, 2),
            "variacao_total_pct": arredondar((variacao_total / abs(ebitda_orcado)) * 100.0, 2) if abs(ebitda_orcado) > 1e-9 else None,
            "erro_reconciliacao": arredondar(diferenca_reconciliacao, 8),
        },
        "formula_latex": r"\Delta EBITDA = \underbrace{(V_r - V_o)(P_o - CV_o)}_{\text{Volume}} + \underbrace{V_r(P_r - P_o)}_{\text{Preço}} - \underbrace{V_r(CV_r - CV_o)}_{\text{Custo Var.}} - \underbrace{(CF_r - CF_o)}_{\text{Custo Fixo}}",
        "premissas": {
            "metodo_decomposicao": "Decomposição exata com volume realizado no efeito preço/custo (sem resíduo de mix)",
        },
        "serie_ou_tabela": bridge,
    }
