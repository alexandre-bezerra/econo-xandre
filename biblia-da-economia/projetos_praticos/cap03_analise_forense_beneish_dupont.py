#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
================================================================================
A BÍBLIA INTEGRADA DA ECONOMIA, FINANÇAS E INTELIGÊNCIA DECISÓRIA
Capítulo 3 — Contabilidade Financeira, Societária, IFRS 18 e Análise Forense
Projeto Prático: Motor Integrado de Diagnóstico Contábil, IFRS 18 e Forense
================================================================================

Descrição:
    Sistema modular de auditoria analítica e contabilidade forense que integra:
    1. Coleta de dados (interface pronta para dados reais via API/JSON da CVM
       ou SEC EDGAR, com fallback determinístico offline de alta fidelidade).
    2. Reclassificação de Demonstração do Resultado (DRE) para o padrão
       IFRS 18 (vigência obrigatória em 1º de janeiro de 2027), incluindo os
       2 novos subtotais obrigatórios e nota de reconciliação de MPMs
       (Management-Defined Performance Measures).
    3. Análise Estrutural e de Liquidez Dinâmica: Decomposição DuPont (3 e 5
       fatores), ROA, ROIC contábil, FCF Conversion, Sloan Accruals Ratio,
       Ciclo de Conversão de Caixa (CCC) e Modelo Fleuriet (CDG, NCG, T e
       diagnóstico do Efeito Tesoura).
    4. Detecção Estatística de Manipulação de Lucros: Beneish M-Score completo
       (8 índices) com probabilidade implícita via CDF Normal.
    5. Modelagem de Risco de Insolvência: Altman Z''-Score (serviços e mercados
       emergentes) e mapeamento para EM-Score / Rating Sintético.
    6. Auditoria Digital de Lançamentos: Lei de Benford (primeiro dígito) com
       teste Qui-Quadrado (chi^2), p-valor exato e MAD de Nigrini.
    7. Simulação de Impacto do Split Payment (Reforma Tributária — LC 214/2025)
       sobre o Capital de Giro (NCG), Ciclo de Conversão de Caixa (CCC), Saldo
       de Tesouraria (Fleuriet) e necessidade de linhas de financiamento.

Dependências:
    - Apenas Biblioteca Padrão Python 3.9+ (math, json, urllib, random, dataclasses).
    - Suporte opcional a NumPy para aceleração vetorial (com fallback automático).

Execução:
    python cap03_analise_forense_beneish_dupont.py
    python cap03_analise_forense_beneish_dupont.py --modo online --ticker PETR4
"""

from __future__ import annotations

import argparse
import json
import math
import random
import urllib.error
import urllib.request
from dataclasses import dataclass, field
from typing import Dict, List, Optional, Tuple

try:
    import numpy as np  # type: ignore

    HAS_NUMPY = True
except ImportError:
    HAS_NUMPY = False


# ==============================================================================
# 1. ESTRUTURAS DE DADOS CONTÁBEIS E DEMONSTRAÇÕES FINANCEIRAS
# ==============================================================================


@dataclass
class FinancialStatementPeriod:
    """Representa um exercício fiscal completo (em R$ milhões)."""

    ano: int
    # --- DRE (Demonstração do Resultado do Exercício) ---
    receita_liquida: float
    cmv: float  # Custo das Mercadorias/Produtos Vendidos (valor positivo)
    despesas_vendas_gerais_adm: float  # SG&A (inclui D&A operacional ou separado)
    depreciacao_amortizacao: float  # D&A total no resultado (já incluída em CMV/SGA)
    outras_despesas_operacionais_liquidas: float  # + despesa, - receita (ex: reestruturação)
    resultado_equivalencia_patrimonial: float  # Categoria Investimento (IFRS 18)
    receitas_financeiras_aplicacoes: float  # Categoria Investimento (IFRS 18)
    despesas_financeiras_divida: float  # Categoria Financiamento (IFRS 18, valor positivo)
    ir_csll: float  # Tributos sobre o lucro (valor positivo = despesa)
    resultado_operacoes_descontinuadas: float = 0.0
    # Ajustes reportados pela administração para MPM (ex: itens não recorrentes)
    ajustes_mpm_reestruturacao: float = 0.0
    efeito_tributario_mpm: float = 0.0
    participacao_nao_controladores_mpm: float = 0.0

    # --- Balanço Patrimonial (Ativo) ---
    caixa_equivalentes: float = 0.0
    aplicacoes_financeiras_cp: float = 0.0
    contas_a_receber: float = 0.0
    estoques: float = 0.0
    outros_ativos_circulantes_operacionais: float = 0.0
    imobilizado_liquido: float = 0.0  # PP&E líquido
    ativo_direito_uso_ifrs16: float = 0.0  # ROU Asset (IFRS 16)
    intangivel_e_goodwill: float = 0.0
    outros_ativos_nao_circulantes: float = 0.0  # Investimentos, IR diferido etc.

    # --- Balanço Patrimonial (Passivo e PL) ---
    fornecedores: float = 0.0
    risco_sacado_embutido_fornecedores: float = 0.0  # Parcela suspeita/não reclassificada
    salarios_impostos_operacionais_cp: float = 0.0
    emprestimos_financiamentos_cp: float = 0.0
    arrendamentos_cp: float = 0.0
    emprestimos_financiamentos_lp: float = 0.0
    arrendamentos_lp: float = 0.0
    outros_passivos_nao_circulantes: float = 0.0
    patrimonio_liquido: float = 0.0
    lucros_acumulados_reservas: float = 0.0

    # --- Fluxo de Caixa (DFC) ---
    fluxo_caixa_operacional: float = 0.0  # FCO
    capex: float = 0.0  # Saída de caixa para imobilizado/intangível (valor positivo)

    @property
    def lucro_bruto(self) -> float:
        return self.receita_liquida - self.cmv

    @property
    def lucro_operacional_ifrs18(self) -> float:
        """Subtotal obrigatório #1 da IFRS 18 (Operating Profit)."""
        return (
            self.lucro_bruto
            - self.despesas_vendas_gerais_adm
            - self.outras_despesas_operacionais_liquidas
        )

    @property
    def resultado_categoria_investimento(self) -> float:
        """Categoria Investimento da IFRS 18 (MEP + rendimentos de caixa/aplicações)."""
        return self.resultado_equivalencia_patrimonial + self.receitas_financeiras_aplicacoes

    @property
    def lucro_antes_financiamento_ir_ifrs18(self) -> float:
        """Subtotal obrigatório #2 da IFRS 18 (Profit before financing and income taxes)."""
        return self.lucro_operacional_ifrs18 + self.resultado_categoria_investimento

    @property
    def lair(self) -> float:
        """Lucro Antes do IR/CSLL (Categoria Financiamento deduzida)."""
        return self.lucro_antes_financiamento_ir_ifrs18 - self.despesas_financeiras_divida

    @property
    def lucro_liquido(self) -> float:
        return self.lair - self.ir_csll + self.resultado_operacoes_descontinuadas

    @property
    def ativo_circulante_financeiro(self) -> float:
        return self.caixa_equivalentes + self.aplicacoes_financeiras_cp

    @property
    def ativo_circulante_operacional(self) -> float:
        return (
            self.contas_a_receber
            + self.estoques
            + self.outros_ativos_circulantes_operacionais
        )

    @property
    def ativo_circulante(self) -> float:
        return self.ativo_circulante_financeiro + self.ativo_circulante_operacional

    @property
    def ativo_nao_circulante(self) -> float:
        return (
            self.imobilizado_liquido
            + self.ativo_direito_uso_ifrs16
            + self.intangivel_e_goodwill
            + self.outros_ativos_nao_circulantes
        )

    @property
    def ativo_total(self) -> float:
        return self.ativo_circulante + self.ativo_nao_circulante

    @property
    def passivo_circulante_operacional(self) -> float:
        return self.fornecedores + self.salarios_impostos_operacionais_cp

    @property
    def passivo_circulante_financeiro(self) -> float:
        return self.emprestimos_financiamentos_cp + self.arrendamentos_cp

    @property
    def passivo_circulante(self) -> float:
        return self.passivo_circulante_operacional + self.passivo_circulante_financeiro

    @property
    def passivo_nao_circulante(self) -> float:
        return (
            self.emprestimos_financiamentos_lp
            + self.arrendamentos_lp
            + self.outros_passivos_nao_circulantes
        )

    @property
    def passivo_total(self) -> float:
        return self.passivo_circulante + self.passivo_nao_circulante

    @property
    def divida_bruta(self) -> float:
        return (
            self.emprestimos_financiamentos_cp
            + self.arrendamentos_cp
            + self.emprestimos_financiamentos_lp
            + self.arrendamentos_lp
        )

    @property
    def divida_liquida(self) -> float:
        return self.divida_bruta - self.ativo_circulante_financeiro

    @property
    def capital_investido(self) -> float:
        """Capital Investido Contábil = Dívida Líquida + Patrimônio Líquido."""
        return self.divida_liquida + self.patrimonio_liquido

    @property
    def free_cash_flow(self) -> float:
        return self.fluxo_caixa_operacional - self.capex


@dataclass
class CompanyCase:
    """Agrupa dois exercícios consecutivos (t-1 e t) e razão contábil de lançamentos."""

    nome: str
    setor: str
    ticker: str
    prev: FinancialStatementPeriod
    curr: FinancialStatementPeriod
    lancamentos_notas_fiscais: List[float] = field(default_factory=list)


# ==============================================================================
# 2. CAMADA DE INGESTÃO DE DADOS (API REAL COM FALLBACK OFFLINE DETERMINÍSTICO)
# ==============================================================================


class RealFinancialDataFetcher:
    """
    Interface padrão para captura de demonstrações reais via APIs públicas
    (ex.: brapi.dev / Dados Abertos CVM / SEC EDGAR).
    Em ambientes sem acesso à rede ou sem chave, faz fallback limpo e
    determinístico para os estudos de caso calibrados do capítulo.
    """

    BRAPI_ENDPOINT = "https://brapi.dev/api/quote/{ticker}?fundamental=true"

    @classmethod
    def tentar_buscar_snapshot_real(cls, ticker: str, timeout: int = 5) -> Optional[Dict]:
        url = cls.BRAPI_ENDPOINT.format(ticker=ticker.upper())
        req = urllib.request.Request(
            url,
            headers={"User-Agent": "BibliaEconomiaQuantitativa/1.0 (Academic Research)"},
        )
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                if resp.status == 200:
                    payload = json.loads(resp.read().decode("utf-8"))
                    results = payload.get("results", [])
                    if results:
                        return results[0]
        except (urllib.error.URLError, TimeoutError, ValueError, OSError):
            return None
        return None


def gerar_amostra_benford_honesta(n: int = 2500, seed: int = 42) -> List[float]:
    """
    Gera valores monetários de notas fiscais seguindo processo multiplicativo
    (distribuição log-uniforme em múltiplas ordens de grandeza), que
    naturalmente converge para a Lei de Benford.
    """
    rng = random.Random(seed)
    valores: List[float] = []
    for _ in range(n):
        expoente = rng.uniform(2.0, 6.0)  # 4 décadas inteiras exatas (R$ 100 a R$ 1.000.000)
        valores.append(round(10 ** expoente, 2))
    return valores


def gerar_amostra_benford_adulterada(n: int = 2500, seed: int = 99) -> List[float]:
    """
    Simula um razão contábil onde gestores fracionam lançamentos de despesas
    e notas fiscais logo abaixo de alçadas de aprovação (R$ 5.000, R$ 8.000,
    R$ 9.500) e criam receitas artificiais arredondadas, violando Benford.
    """
    rng = random.Random(seed)
    valores = gerar_amostra_benford_honesta(int(n * 0.72), seed=seed)
    # Injeção de 28% de lançamentos artificiais concentrados em dígitos 4, 7, 8 e 9
    # (fracionamento abaixo de alçadas de R$ 5.000 e R$ 10.000)
    faixas_suspeitas = [(4500.0, 4990.0), (7500.0, 7990.0), (8500.0, 8990.0), (9200.0, 9950.0)]
    for _ in range(n - len(valores)):
        lo, hi = rng.choice(faixas_suspeitas)
        valores.append(round(rng.uniform(lo, hi), 2))
    rng.shuffle(valores)
    return valores


def construir_casos_estudo_offline() -> Tuple[CompanyCase, CompanyCase]:
    """
    Constrói duas companhias arquetípicas calibradas com integridade contábil
    rigorosa (Ativo == Passivo + PL em ambos os exercícios):

    1) Alpha Industrial S.A. (ALPH3):
       Empresa industrial bem gerida, margens estáveis, alta conversão de caixa,
       alavancagem moderada, CDG > NCG (Saldo de Tesouraria positivo) e lançamentos
       fiscais perfeitamente aderentes à Lei de Benford.

    2) Beta Varejo S.A. (BETA3):
       Empresa varejista exibindo sintomas clássicos de "Financial Shenanigans":
       - Crescimento explosivo de receita impulsionado por contas a receber (DSRI alto);
       - Compressão da margem bruta (GMI > 1);
       - Capitalização agressiva de custos operacionais em intangíveis/outros ativos (AQI alto);
       - Alongamento artificial de vida útil de ativos (DEPI > 1);
       - Divergência severa entre lucro contábil crescente e FCO negativo (TATA alto);
       - Risco sacado (forfait) de R$ 620 mi oculto na rubrica Fornecedores;
       - Lançamentos contábeis com fracionamento sistemático abaixo de alçadas.
    """
    # --- EMPRESA A: ALPHA INDUSTRIAL S.A. ---
    alpha_2025 = FinancialStatementPeriod(
        ano=2025,
        receita_liquida=2400.0,
        cmv=1488.0,  # Margem Bruta = 38,0%
        despesas_vendas_gerais_adm=456.0,  # 19,0% da receita
        depreciacao_amortizacao=130.0,
        outras_despesas_operacionais_liquidas=12.0,
        resultado_equivalencia_patrimonial=24.0,
        receitas_financeiras_aplicacoes=48.0,
        despesas_financeiras_divida=72.0,
        ir_csll=112.0,
        ajustes_mpm_reestruturacao=10.0,
        efeito_tributario_mpm=-3.4,
        # Balanço Ativo (Total = 2.600,0)
        caixa_equivalentes=320.0,
        aplicacoes_financeiras_cp=180.0,
        contas_a_receber=295.0,
        estoques=265.0,
        outros_ativos_circulantes_operacionais=40.0,
        imobilizado_liquido=1180.0,
        ativo_direito_uso_ifrs16=90.0,
        intangivel_e_goodwill=150.0,
        outros_ativos_nao_circulantes=80.0,
        # Balanço Passivo + PL (Total = 2.600,0)
        fornecedores=210.0,
        risco_sacado_embutido_fornecedores=0.0,
        salarios_impostos_operacionais_cp=120.0,
        emprestimos_financiamentos_cp=110.0,
        arrendamentos_cp=25.0,
        emprestimos_financiamentos_lp=520.0,
        arrendamentos_lp=75.0,
        outros_passivos_nao_circulantes=90.0,
        patrimonio_liquido=1450.0,
        lucros_acumulados_reservas=780.0,
        fluxo_caixa_operacional=445.0,
        capex=155.0,
    )

    alpha_2026 = FinancialStatementPeriod(
        ano=2026,
        receita_liquida=2640.0,  # +10,0% orgânico
        cmv=1610.4,  # Margem Bruta = 39,0% (melhora operacional)
        despesas_vendas_gerais_adm=488.4,  # 18,5% da receita (alavancagem operacional)
        depreciacao_amortizacao=145.0,
        outras_despesas_operacionais_liquidas=15.0,
        resultado_equivalencia_patrimonial=28.0,
        receitas_financeiras_aplicacoes=56.0,
        despesas_financeiras_divida=70.0,
        ir_csll=135.0,
        ajustes_mpm_reestruturacao=12.0,
        efeito_tributario_mpm=-4.1,
        # Balanço Ativo (Total = 2.840,0)
        caixa_equivalentes=390.0,
        aplicacoes_financeiras_cp=210.0,
        contas_a_receber=315.0,
        estoques=280.0,
        outros_ativos_circulantes_operacionais=45.0,
        imobilizado_liquido=1265.0,
        ativo_direito_uso_ifrs16=85.0,
        intangivel_e_goodwill=160.0,
        outros_ativos_nao_circulantes=90.0,
        # Balanço Passivo + PL (Total = 2.840,0)
        fornecedores=235.0,
        risco_sacado_embutido_fornecedores=0.0,
        salarios_impostos_operacionais_cp=135.0,
        emprestimos_financiamentos_cp=100.0,
        arrendamentos_cp=25.0,
        emprestimos_financiamentos_lp=490.0,
        arrendamentos_lp=65.0,
        outros_passivos_nao_circulantes=95.0,
        patrimonio_liquido=1695.0,
        lucros_acumulados_reservas=995.0,
        fluxo_caixa_operacional=540.0,
        capex=170.0,
    )

    # --- EMPRESA B: BETA VAREJO S.A. ---
    beta_2025 = FinancialStatementPeriod(
        ano=2025,
        receita_liquida=3000.0,
        cmv=2040.0,  # Margem Bruta = 32,0%
        despesas_vendas_gerais_adm=720.0,  # 24,0% da receita
        depreciacao_amortizacao=140.0,
        outras_despesas_operacionais_liquidas=30.0,
        resultado_equivalencia_patrimonial=0.0,
        receitas_financeiras_aplicacoes=18.0,
        despesas_financeiras_divida=165.0,
        ir_csll=18.0,
        ajustes_mpm_reestruturacao=45.0,
        efeito_tributario_mpm=-15.3,
        # Balanço Ativo (Total = 3.100,0)
        caixa_equivalentes=180.0,
        aplicacoes_financeiras_cp=70.0,
        contas_a_receber=390.0,
        estoques=560.0,
        outros_ativos_circulantes_operacionais=110.0,
        imobilizado_liquido=860.0,
        ativo_direito_uso_ifrs16=420.0,
        intangivel_e_goodwill=310.0,
        outros_ativos_nao_circulantes=200.0,
        # Balanço Passivo + PL (Total = 3.100,0)
        fornecedores=690.0,
        risco_sacado_embutido_fornecedores=240.0,
        salarios_impostos_operacionais_cp=150.0,
        emprestimos_financiamentos_cp=290.0,
        arrendamentos_cp=110.0,
        emprestimos_financiamentos_lp=840.0,
        arrendamentos_lp=350.0,
        outros_passivos_nao_circulantes=120.0,
        patrimonio_liquido=550.0,
        lucros_acumulados_reservas=90.0,
        fluxo_caixa_operacional=85.0,
        capex=190.0,
    )

    beta_2026 = FinancialStatementPeriod(
        ano=2026,
        receita_liquida=3960.0,  # +32,0% (expansão agressiva / channel stuffing)
        cmv=2851.2,  # Margem Bruta cai de 32,0% para 28,0%
        despesas_vendas_gerais_adm=792.0,  # 20,0% (parte capitalizada indevidamente!)
        depreciacao_amortizacao=105.0,  # Queda de D&A via extensão artificial da vida útil
        outras_despesas_operacionais_liquidas=55.0,
        resultado_equivalencia_patrimonial=0.0,
        receitas_financeiras_aplicacoes=12.0,
        despesas_financeiras_divida=235.0,
        ir_csll=11.0,
        ajustes_mpm_reestruturacao=145.0,  # Ajuste agressivo de EBITDA ("recorrente")
        efeito_tributario_mpm=-49.3,
        # Balanço Ativo (Total = 4.650,0)
        caixa_equivalentes=95.0,
        aplicacoes_financeiras_cp=25.0,
        contas_a_receber=860.0,  # Explode +120% (receita inflada sem caixa)
        estoques=920.0,  # Acúmulo severo de estoque encalhado
        outros_ativos_circulantes_operacionais=240.0,  # Verbas de propaganda a receber (VPC)
        imobilizado_liquido=810.0,
        ativo_direito_uso_ifrs16=460.0,
        intangivel_e_goodwill=740.0,  # Capitalização agressiva de despesas operacionais
        outros_ativos_nao_circulantes=500.0,  # Créditos fiscais/outros ativos de baixa qualidade
        # Balanço Passivo + PL (Total = 4.650,0)
        fornecedores=1120.0,  # Inclui R$ 620 mi de risco sacado mascarado!
        risco_sacado_embutido_fornecedores=620.0,
        salarios_impostos_operacionais_cp=190.0,
        emprestimos_financiamentos_cp=680.0,
        arrendamentos_cp=145.0,
        emprestimos_financiamentos_lp=1420.0,
        arrendamentos_lp=395.0,
        outros_passivos_nao_circulantes=170.0,
        patrimonio_liquido=530.0,
        lucros_acumulados_reservas=35.0,
        fluxo_caixa_operacional=-245.0,  # FCO fortemente negativo enquanto reporta lucro!
        capex=280.0,
    )

    # Validação da Equação Fundamental do Patrimônio (A = P + PL)
    for label, st in [
        ("Alpha 2025", alpha_2025),
        ("Alpha 2026", alpha_2026),
        ("Beta 2025", beta_2025),
        ("Beta 2026", beta_2026),
    ]:
        diff = abs(st.ativo_total - (st.passivo_total + st.patrimonio_liquido))
        assert diff < 1e-6, f"Balanço desbalanceado em {label}: diferença = {diff}"

    alpha_case = CompanyCase(
        nome="Alpha Industrial S.A.",
        setor="Manufatura & Bens de Capital",
        ticker="ALPH3",
        prev=alpha_2025,
        curr=alpha_2026,
        lancamentos_notas_fiscais=gerar_amostra_benford_honesta(n=2500, seed=42),
    )

    beta_case = CompanyCase(
        nome="Beta Varejo S.A.",
        setor="Varejo Omnichannel",
        ticker="BETA3",
        prev=beta_2025,
        curr=beta_2026,
        lancamentos_notas_fiscais=gerar_amostra_benford_adulterada(n=2500, seed=99),
    )

    return alpha_case, beta_case


# ==============================================================================
# 3. MOTOR IFRS 18 (DRE ESTRUTURADA + NOTA DE RECONCILIAÇÃO DE MPMs)
# ==============================================================================


def gerar_relatorio_ifrs18(st: FinancialStatementPeriod) -> Dict[str, float]:
    """
    Reclassifica a DRE para as 5 categorias obrigatórias da IFRS 18
    (Operacional, Investimento, Financiamento, Tributos, Descontinuadas),
    calcula os 2 subtotais mandatórios e reconcilia o MPM (EBITDA Ajustado).
    """
    ebitda_contabil = st.lucro_operacional_ifrs18 + st.depreciacao_amortizacao
    mpm_ebitda_ajustado = ebitda_contabil + st.ajustes_mpm_reestruturacao
    peso_ajuste_sobre_ebitda = (
        (st.ajustes_mpm_reestruturacao / mpm_ebitda_ajustado)
        if mpm_ebitda_ajustado != 0
        else 0.0
    )

    return {
        "receita_liquida": st.receita_liquida,
        "lucro_bruto": st.lucro_bruto,
        "subtotal_1_lucro_operacional": st.lucro_operacional_ifrs18,
        "categoria_investimento": st.resultado_categoria_investimento,
        "subtotal_2_lucro_antes_fin_ir": st.lucro_antes_financiamento_ir_ifrs18,
        "categoria_financiamento": -st.despesas_financeiras_divida,
        "lair": st.lair,
        "categoria_tributos": -st.ir_csll,
        "categoria_descontinuadas": st.resultado_operacoes_descontinuadas,
        "lucro_liquido": st.lucro_liquido,
        "ebitda_contabil": ebitda_contabil,
        "ajustes_mpm": st.ajustes_mpm_reestruturacao,
        "mpm_ebitda_ajustado": mpm_ebitda_ajustado,
        "efeito_tributario_mpm": st.efeito_tributario_mpm,
        "participacao_nc_mpm": st.participacao_nao_controladores_mpm,
        "pct_ajuste_no_mpm": peso_ajuste_sobre_ebitda * 100.0,
    }


# ==============================================================================
# 4. DUPONT 5 FATORES, MODELO FLEURIET, CCC E QUALIDADE DOS LUCROS (SLOAN)
# ==============================================================================


def analisar_dupont_e_rentabilidade(case: CompanyCase) -> Dict[str, float]:
    """
    Calcula DuPont 3 fatores, DuPont 5 fatores (usando médias de balanço para
    coerência fluxo/estoque), ROA, ROIC contábil, FCF Conversion e Sloan Ratio.
    """
    prev, curr = case.prev, case.curr

    ativo_medio = 0.5 * (prev.ativo_total + curr.ativo_total)
    pl_medio = 0.5 * (prev.patrimonio_liquido + curr.patrimonio_liquido)
    ci_medio = 0.5 * (prev.capital_investido + curr.capital_investido)

    # Usamos EBIT (Lucro Antes de Financiamento e IR - IFRS 18) para coerência com LAIR
    ebit = curr.lucro_antes_financiamento_ir_ifrs18
    lair = curr.lair
    ll = curr.lucro_liquido
    rec = curr.receita_liquida

    carga_tributaria = ll / lair if lair != 0 else 0.0
    carga_juros = lair / ebit if ebit != 0 else 0.0
    margem_ebit = ebit / rec if rec != 0 else 0.0
    giro_ativo = rec / ativo_medio if ativo_medio != 0 else 0.0
    alavancagem = ativo_medio / pl_medio if pl_medio != 0 else 0.0

    # DuPont 3 fatores
    margem_liquida = ll / rec if rec != 0 else 0.0
    roe_3f = margem_liquida * giro_ativo * alavancagem
    roe_5f = carga_tributaria * carga_juros * margem_ebit * giro_ativo * alavancagem

    roa = ll / ativo_medio if ativo_medio != 0 else 0.0

    # ROIC Contábil = NOPAT / Capital Investido Médio
    aliquota_efetiva = max(0.0, min(0.45, curr.ir_csll / lair)) if lair > 0 else 0.34
    nopat = curr.lucro_operacional_ifrs18 * (1.0 - aliquota_efetiva)
    roic = nopat / ci_medio if ci_medio > 0 else 0.0

    # FCF Conversion e Razão de Accruals de Sloan (1996)
    fcf_conversion = curr.free_cash_flow / ll if ll != 0 else float("nan")
    fco_sobre_ll = curr.fluxo_caixa_operacional / ll if ll != 0 else float("nan")
    sloan_accruals = (ll - curr.fluxo_caixa_operacional) / ativo_medio

    return {
        "carga_tributaria": carga_tributaria,
        "carga_juros": carga_juros,
        "margem_ebit": margem_ebit,
        "margem_liquida": margem_liquida,
        "giro_ativo": giro_ativo,
        "alavancagem": alavancagem,
        "roe_3f": roe_3f,
        "roe_5f": roe_5f,
        "roa": roa,
        "roic": roic,
        "nopat": nopat,
        "fcf": curr.free_cash_flow,
        "fcf_conversion": fcf_conversion,
        "fco_sobre_ll": fco_sobre_ll,
        "sloan_accruals": sloan_accruals,
    }


def analisar_fleuriet_e_ccc(case: CompanyCase) -> Dict[str, object]:
    """
    Calcula o Modelo Dinâmico de Capital de Giro (Fleuriet):
      - CDG (Capital de Giro) = Passivo Permanente - Ativo Permanente
                              = Ativo Circulante - Passivo Circulante
      - NCG (Necessidade de Capital de Giro) = ACO - PCO
      - T   (Saldo de Tesouraria) = CDG - NCG = ACF - PCF
    Avalia o Efeito Tesoura (dNCG/dt > dCDG/dt com T < 0 crescente) e calcula
    o Ciclo de Conversão de Caixa (CCC) reportado e ajustado pelo Risco Sacado.
    """
    prev, curr = case.prev, case.curr

    def calc_fleuriet(st: FinancialStatementPeriod, reclassificar_risco_sacado: bool = False):
        pco = st.passivo_circulante_operacional
        pcf = st.passivo_circulante_financeiro
        if reclassificar_risco_sacado:
            pco -= st.risco_sacado_embutido_fornecedores
            pcf += st.risco_sacado_embutido_fornecedores
        cdg = (st.ativo_circulante_operacional + st.ativo_circulante_financeiro) - (pco + pcf)
        ncg = st.ativo_circulante_operacional - pco
        saldo_t = cdg - ncg  # equivalente a ACF - PCF
        return cdg, ncg, saldo_t

    cdg_prev, ncg_prev, t_prev = calc_fleuriet(prev, reclassificar_risco_sacado=False)
    cdg_curr, ncg_curr, t_curr = calc_fleuriet(curr, reclassificar_risco_sacado=False)

    # Cenário Forense: reclassificando Risco Sacado de Fornecedores (PCO) para Dívida (PCF)
    cdg_adj, ncg_adj, t_adj = calc_fleuriet(curr, reclassificar_risco_sacado=True)

    # Diagnóstico do Efeito Tesoura
    delta_ncg = ncg_curr - ncg_prev
    delta_cdg = cdg_curr - cdg_prev
    efeito_tesoura = (t_curr < 0 and t_curr < t_prev and delta_ncg > delta_cdg)

    # Tipologia Fleuriet (simplificada para o cenário reportado)
    if cdg_curr > 0 and ncg_curr > 0 and t_curr > 0:
        tipo_fleuriet = "Tipo 2 — Sólida (CDG > 0, NCG > 0, T > 0)"
    elif cdg_curr > 0 and ncg_curr < 0 and t_curr > 0:
        tipo_fleuriet = "Tipo 1 — Excelente (CDG > 0, NCG < 0, T > 0)"
    elif cdg_curr > 0 and ncg_curr > 0 and t_curr < 0:
        tipo_fleuriet = "Tipo 3 — Insatisfatória / Risco de Efeito Tesoura (CDG > 0, NCG > 0, T < 0)"
    elif cdg_curr < 0 and ncg_curr > 0 and t_curr < 0:
        tipo_fleuriet = "Tipo 4 — Péssima / Pré-Insolvência (CDG < 0, NCG > 0, T < 0)"
    else:
        tipo_fleuriet = "Tipo 5/6 — Alto Risco ou Financiada por Fornecedores"

    # Ciclo de Conversão de Caixa (base 365 dias)
    pme = (curr.estoques / curr.cmv) * 365.0
    pmr = (curr.contas_a_receber / curr.receita_liquida) * 365.0
    pmp_reportado = (curr.fornecedores / curr.cmv) * 365.0
    ccc_reportado = pme + pmr - pmp_reportado

    fornecedores_reais = curr.fornecedores - curr.risco_sacado_embutido_fornecedores
    pmp_real = (fornecedores_reais / curr.cmv) * 365.0
    ccc_real = pme + pmr - pmp_real

    return {
        "cdg_prev": cdg_prev,
        "ncg_prev": ncg_prev,
        "t_prev": t_prev,
        "cdg_curr": cdg_curr,
        "ncg_curr": ncg_curr,
        "t_curr": t_curr,
        "cdg_adj_risco_sacado": cdg_adj,
        "ncg_adj_risco_sacado": ncg_adj,
        "t_adj_risco_sacado": t_adj,
        "delta_ncg": delta_ncg,
        "delta_cdg": delta_cdg,
        "efeito_tesoura": efeito_tesoura,
        "tipo_fleuriet": tipo_fleuriet,
        "pme": pme,
        "pmr": pmr,
        "pmp_reportado": pmp_reportado,
        "ccc_reportado": ccc_reportado,
        "pmp_real": pmp_real,
        "ccc_real": ccc_real,
        "risco_sacado_oculto": curr.risco_sacado_embutido_fornecedores,
    }


# ==============================================================================
# 5. BENEISH M-SCORE (1999) — DETECÇÃO DE MANIPULAÇÃO DE LUCROS
# ==============================================================================


def normal_cdf(x: float) -> float:
    """CDF da Distribuição Normal Padrão usando math.erf (stdlib pura)."""
    return 0.5 * (1.0 + math.erf(x / math.sqrt(2.0)))


def calcular_beneish_m_score(case: CompanyCase) -> Dict[str, object]:
    """
    Implementação rigorosa do modelo Beneish (1999) de 8 variáveis:
        M = -4.84 + 0.920*DSRI + 0.528*GMI + 0.404*AQI + 0.892*SGI
            + 0.115*DEPI - 0.172*SGAI + 4.679*TATA - 0.327*LVGI

    Limiar de corte padrão: M > -1.78 indica forte probabilidade de manipulação.
    """
    p, c = case.prev, case.curr

    # 1. DSRI (Days Sales in Receivables Index)
    dsri = (c.contas_a_receber / c.receita_liquida) / (p.contas_a_receber / p.receita_liquida)

    # 2. GMI (Gross Margin Index) = Margem Bruta(t-1) / Margem Bruta(t)
    gm_prev = p.lucro_bruto / p.receita_liquida
    gm_curr = c.lucro_bruto / c.receita_liquida
    gmi = gm_prev / gm_curr

    # 3. AQI (Asset Quality Index)
    # Qualidade do ativo: 1 - (Ativo Circulante + Imobilizado Líquido) / Ativo Total
    aq_prev = 1.0 - (p.ativo_circulante + p.imobilizado_liquido) / p.ativo_total
    aq_curr = 1.0 - (c.ativo_circulante + c.imobilizado_liquido) / c.ativo_total
    aqi = aq_curr / aq_prev if aq_prev > 0 else 1.0

    # 4. SGI (Sales Growth Index)
    sgi = c.receita_liquida / p.receita_liquida

    # 5. DEPI (Depreciation Index) = Taxa Dep(t-1) / Taxa Dep(t)
    dep_rate_prev = p.depreciacao_amortizacao / (p.depreciacao_amortizacao + p.imobilizado_liquido)
    dep_rate_curr = c.depreciacao_amortizacao / (c.depreciacao_amortizacao + c.imobilizado_liquido)
    depi = dep_rate_prev / dep_rate_curr

    # 6. SGAI (Sales, General and Administrative Expenses Index)
    sgai = (c.despesas_vendas_gerais_adm / c.receita_liquida) / (
        p.despesas_vendas_gerais_adm / p.receita_liquida
    )

    # 7. LVGI (Leverage Index) = (PC + Dívida LP) / Ativo Total em t sobre t-1
    lev_prev = (p.passivo_circulante + p.passivo_nao_circulante) / p.ativo_total
    lev_curr = (c.passivo_circulante + c.passivo_nao_circulante) / c.ativo_total
    lvgi = lev_curr / lev_prev

    # 8. TATA (Total Accruals to Total Assets) = (Lucro Operacional/Líquido - FCO) / Ativo Total
    # Na formulação clássica operacional de Beneish (lucro das operações continuadas - FCO) / AT:
    tata = (c.lucro_liquido - c.fluxo_caixa_operacional) / c.ativo_total

    m_score = (
        -4.84
        + 0.920 * dsri
        + 0.528 * gmi
        + 0.404 * aqi
        + 0.892 * sgi
        + 0.115 * depi
        - 0.172 * sgai
        + 4.679 * tata
        - 0.327 * lvgi
    )

    prob_manipulacao = normal_cdf(m_score) * 100.0
    if m_score > -1.78:
        veredito = "ALERTA CRÍTICO — Provável Manipulador de Lucros (M > -1,78)"
    elif m_score > -2.22:
        veredito = "ZONA DE ATENÇÃO — Sinais Moderados de Agressividade Contábil"
    else:
        veredito = "CONFORME — Baixa Probabilidade de Manipulação (M <= -2,22)"

    return {
        "DSRI": dsri,
        "GMI": gmi,
        "AQI": aqi,
        "SGI": sgi,
        "DEPI": depi,
        "SGAI": sgai,
        "LVGI": lvgi,
        "TATA": tata,
        "M_SCORE": m_score,
        "PROB_MANIPULACAO_PCT": prob_manipulacao,
        "VEREDITO": veredito,
    }


# ==============================================================================
# 6. ALTMAN Z''-SCORE (SERVIÇOS E MERCADOS EMERGENTES)
# ==============================================================================


def calcular_altman_z_double_prime(st: FinancialStatementPeriod) -> Dict[str, object]:
    """
    Calcula o Altman Z''-Score (1995) para empresas não-manufatureiras e
    mercados emergentes (sem dependência de valor de mercado/giro industrial):
        Z''      = 6.56*X1 + 3.26*X2 + 6.72*X3 + 1.05*X4
        EM-Score = Z'' + 3.25   (Altman, Hartzell & Peck, 1995)

    Onde:
        X1 = Capital de Giro Líquido (AC - PC) / Ativo Total
        X2 = Lucros Acumulados e Reservas / Ativo Total
        X3 = EBIT (Lucro Operacional) / Ativo Total
        X4 = Patrimônio Líquido Contábil / Passivo Total
    """
    x1 = (st.ativo_circulante - st.passivo_circulante) / st.ativo_total
    x2 = st.lucros_acumulados_reservas / st.ativo_total
    x3 = st.lucro_operacional_ifrs18 / st.ativo_total
    x4 = st.patrimonio_liquido / st.passivo_total

    z_double_prime = 6.56 * x1 + 3.26 * x2 + 6.72 * x3 + 1.05 * x4
    em_score = z_double_prime + 3.25

    if z_double_prime > 2.60:
        zona = "ZONA SEGURA (Z'' > 2,60) — Baixo Risco de Insolvência"
    elif z_double_prime >= 1.10:
        zona = "ZONA CINZENTA (1,10 <= Z'' <= 2,60) — Monitoramento Necessário"
    else:
        zona = "ZONA DE ESTRESSE (Z'' < 1,10) — Alto Risco de Falência/RJ"

    # Mapeamento simplificado de EM-Score para Rating S&P (Altman et al.)
    if em_score >= 8.15:
        rating_sintetico = "AAA"
    elif em_score >= 7.00:
        rating_sintetico = "AA / AA-"
    elif em_score >= 6.25:
        rating_sintetico = "A / A-"
    elif em_score >= 5.65:
        rating_sintetico = "BBB / BBB-"
    elif em_score >= 4.95:
        rating_sintetico = "BB / BB-"
    elif em_score >= 4.15:
        rating_sintetico = "B / B-"
    elif em_score >= 3.20:
        rating_sintetico = "CCC+"
    else:
        rating_sintetico = "CCC- / D (Distressed)"

    return {
        "X1_cgl_at": x1,
        "X2_la_at": x2,
        "X3_ebit_at": x3,
        "X4_pl_pt": x4,
        "Z_DOUBLE_PRIME": z_double_prime,
        "EM_SCORE": em_score,
        "ZONA": zona,
        "RATING_SINTETICO": rating_sintetico,
    }


# ==============================================================================
# 7. AUDITORIA DIGITAL VIA LEI DE BENFORD (QUI-QUADRADO + MAD DE NIGRINI)
# ==============================================================================


def _chi2_survival_df8(chi2_val: float) -> float:
    """
    Calcula o p-valor exato P(Chi^2_8 >= x) em forma fechada!
    Para df = 8 (k = df/2 = 4 inteiro), a função de sobrevivência da
    distribuição Qui-Quadrado é exatamente:
        S(x) = exp(-x/2) * sum_{j=0}^{3} ((x/2)^j / j!)
    Sem necessidade de scipy!
    """
    if chi2_val <= 0.0:
        return 1.0
    z = chi2_val / 2.0
    if z > 700.0:
        return 0.0
    soma = 1.0 + z + (z ** 2) / 2.0 + (z ** 3) / 6.0
    return math.exp(-z) * soma


def auditar_lei_de_benford(valores: List[float]) -> Dict[str, object]:
    """
    Aplica o teste do primeiro dígito da Lei de Benford:
        P(d) = log10(1 + 1/d), para d in {1, ..., 9}
    Calcula:
      - Distribuição observada vs. esperada
      - Estatística Qui-Quadrado (df = 8; crítico 5% = 15,507; 1% = 20,090)
      - p-valor exato
      - MAD (Mean Absolute Deviation) segundo os limiares de Nigrini (2012)
    """
    contagens = {d: 0 for d in range(1, 10)}
    validos = 0
    for v in valores:
        v_abs = abs(v)
        if v_abs == 0:
            continue
        # Extrai o primeiro dígito significativo independentemente da ordem de grandeza
        expoente = math.floor(math.log10(v_abs))
        primeiro_digito = int(v_abs / (10 ** expoente))
        if 1 <= primeiro_digito <= 9:
            contagens[primeiro_digito] += 1
            validos += 1

    probs_teoricas = {d: math.log10(1.0 + 1.0 / d) for d in range(1, 10)}
    probs_observadas = {d: contagens[d] / validos for d in range(1, 10)}
    esperados = {d: probs_teoricas[d] * validos for d in range(1, 10)}

    if HAS_NUMPY:
        obs_arr = np.array([contagens[d] for d in range(1, 10)], dtype=float)
        esp_arr = np.array([esperados[d] for d in range(1, 10)], dtype=float)
        chi2 = float(np.sum(((obs_arr - esp_arr) ** 2) / esp_arr))
        mad = float(
            np.mean(
                np.abs(
                    np.array([probs_observadas[d] for d in range(1, 10)])
                    - np.array([probs_teoricas[d] for d in range(1, 10)])
                )
            )
        )
    else:
        chi2 = sum(((contagens[d] - esperados[d]) ** 2) / esperados[d] for d in range(1, 10))
        mad = sum(abs(probs_observadas[d] - probs_teoricas[d]) for d in range(1, 10)) / 9.0

    p_valor = _chi2_survival_df8(chi2)

    # Classificação MAD de Nigrini (2012) para primeiro dígito
    if mad < 0.006:
        status_mad = "CONFORMIDADE ESTREITA (MAD < 0,006)"
    elif mad < 0.012:
        status_mad = "CONFORMIDADE ACEITÁVEL (0,006 <= MAD < 0,012)"
    elif mad < 0.015:
        status_mad = "CONFORMIDADE MARGINAL (0,012 <= MAD < 0,015)"
    else:
        status_mad = "NÃO CONFORMIDADE — FORTE INDÍCIO DE ADULTERAÇÃO (MAD >= 0,015)"

    # Identifica os 2 dígitos mais anômalos (excesso positivo)
    desvios = sorted(
        [(d, (probs_observadas[d] - probs_teoricas[d]) * 100.0) for d in range(1, 10)],
        key=lambda item: abs(item[1]),
        reverse=True,
    )

    return {
        "n_amostra": validos,
        "contagens": contagens,
        "probs_teoricas": probs_teoricas,
        "probs_observadas": probs_observadas,
        "chi2": chi2,
        "p_valor": p_valor,
        "rejeita_h0_5pct": chi2 > 15.507,
        "rejeita_h0_1pct": chi2 > 20.090,
        "mad": mad,
        "status_mad": status_mad,
        "maiores_desvios": desvios[:3],
    }


# ==============================================================================
# 8. SIMULAÇÃO DE IMPACTO DO SPLIT PAYMENT (LC 214/2025) NO CAPITAL DE GIRO
# ==============================================================================


@dataclass
class SplitPaymentConfig:
    """Parâmetros regulatórios e operacionais para o estresse do Split Payment."""

    aliquota_iva_ref: float = 0.265  # Alíquota de referência IBS + CBS (26,5%)
    parcela_receita_domestica: float = 1.0  # Exportações são imunes (alíquota 0% com crédito)
    razao_insumos_creditaveis_cmv: float = 0.80  # Parcela do CMV/insumos com crédito pleno
    pmt_fiscal_legado_dias: float = 35.0  # Prazo médio legado entre faturamento e recolhimento
    dias_ressarcimento_creditos: float = 20.0  # Descasamento residual de créditos/exportação
    taxa_linha_giro_aa: float = 0.145  # Custo nominal de capital de giro bancário (ex: CDI + 2,5%)
    aliquota_ir_csll: float = 0.34  # Benefício fiscal sobre despesa financeira adicional


def simular_impacto_split_payment_lc214(
    case: CompanyCase,
    fleuriet: Dict[str, object],
    config: Optional[SplitPaymentConfig] = None,
) -> Dict[str, object]:
    """
    Quantifica o impacto financeiro da eliminação do float tributário sob o
    mecanismo de Split Payment (arts. 31-35 da LC 214/2025 — Reforma Tributária):

      1. Float Tributário Legado (embutido no PCO):
         Float = T_liq_anual * (PMT_fiscal_legado / 365)
         onde T_liq_anual = tau_IVA * max(0, Receita_Dom - Insumos_Creditaveis_Dom)

      2. Aumento da NCG sob fase de transição (fator de absorção do split s in [0, 1]):
         Delta_NCG = s * Float + Delta_ACO_creditos_em_transito

      3. Drenagem no Saldo de Tesouraria Real (partindo do T já ajustado por Risco Sacado):
         T_pos_split = T_real - Delta_NCG

      4. Necessidade de Linha de Capital de Giro Adicional e Custo Financeiro Líquido:
         - Se T_pos_split < 0, quantifica o déficit adicional a ser financiado (ou a
           reposição integral de liquidez equivalente a Delta_NCG).
         - Custo líquido anual após IR/CSLL = Delta_NCG * k_giro * (1 - t_IR).
    """
    curr = case.curr
    if config is None:
        # Calibração setorial realista:
        # Indústria exportadora (40% exportação -> 60% receita doméstica, insumos 72% creditáveis)
        # Varejo doméstico (100% doméstico, mercadorias 85% creditáveis)
        is_varejo = "Varejo" in case.setor
        config = SplitPaymentConfig(
            aliquota_iva_ref=0.265,
            parcela_receita_domestica=1.00 if is_varejo else 0.60,
            razao_insumos_creditaveis_cmv=0.85 if is_varejo else 0.72,
            pmt_fiscal_legado_dias=35.0,
            dias_ressarcimento_creditos=15.0 if is_varejo else 30.0,
            taxa_linha_giro_aa=0.165 if is_varejo else 0.135,
            aliquota_ir_csll=0.34,
        )

    rec_dom = curr.receita_liquida * config.parcela_receita_domestica
    rec_exp = curr.receita_liquida * (1.0 - config.parcela_receita_domestica)
    insumos_cred_total = curr.cmv * config.razao_insumos_creditaveis_cmv
    # Parcela dos insumos associada às vendas domésticas vs. exportações
    insumos_cred_dom = insumos_cred_total * config.parcela_receita_domestica
    insumos_cred_exp = insumos_cred_total * (1.0 - config.parcela_receita_domestica)

    va_tributavel_dom = max(0.0, rec_dom - insumos_cred_dom)
    tributo_liq_anual = va_tributavel_dom * config.aliquota_iva_ref

    # Float tributário legado retido temporariamente no PCO entre venda e recolhimento
    float_tributario_legado = tributo_liq_anual * (config.pmt_fiscal_legado_dias / 365.0)

    # Créditos em trânsito (exportação + ajustes operacionais de compensação no split)
    creditos_exp_anual = insumos_cred_exp * config.aliquota_iva_ref
    aco_creditos_transito_pleno = creditos_exp_anual * (config.dias_ressarcimento_creditos / 365.0)

    ncg_base = float(fleuriet["ncg_adj_risco_sacado"])
    t_base = float(fleuriet["t_adj_risco_sacado"])
    ccc_base = float(fleuriet["ccc_real"])
    receita_diaria = curr.receita_liquida / 365.0

    # Três marcos da transição da Reforma Tributária (EC 132/2023 + LC 214/2025)
    fases = [
        ("2026 — Fase de Testes (IBS 0,1% + CBS 0,9%)", 0.010 / config.aliquota_iva_ref, 0.0),
        ("2029 — Transição Parcial (50% Split Pleno)", 0.50, 0.50),
        ("2033 — Vigência Plena (100% Split Payment)", 1.00, 1.00),
    ]

    cenarios: List[Dict[str, object]] = []
    for nome_fase, frac_split, frac_cred_transito in fases:
        perda_float_pco = float_tributario_legado * frac_split
        aco_extra = aco_creditos_transito_pleno * frac_cred_transito
        delta_ncg = perda_float_pco + aco_extra
        ncg_pos = ncg_base + delta_ncg
        t_pos = t_base - delta_ncg
        delta_ccc_dias = delta_ncg / receita_diaria if receita_diaria > 0 else 0.0
        ccc_pos = ccc_base + delta_ccc_dias

        # Linha de capital de giro bancária necessária para evitar déficit de caixa / manter liquidez
        # Se T_base >= 0 e T_pos < 0: precisa financiar |T_pos|; se T_base < 0: precisa financiar +delta_ncg
        if t_base < 0.0:
            linha_emergencial = delta_ncg
        elif t_pos < 0.0:
            linha_emergencial = -t_pos
        else:
            linha_emergencial = 0.0

        custo_fin_bruto_aa = delta_ncg * config.taxa_linha_giro_aa
        custo_fin_liq_aa = custo_fin_bruto_aa * (1.0 - config.aliquota_ir_csll)
        impacto_ll_pct = (
            (custo_fin_liq_aa / curr.lucro_liquido) * 100.0
            if curr.lucro_liquido > 0
            else float("nan")
        )

        cenarios.append(
            {
                "fase": nome_fase,
                "frac_split": frac_split,
                "perda_float_pco": perda_float_pco,
                "aco_extra_creditos": aco_extra,
                "delta_ncg": delta_ncg,
                "ncg_pos": ncg_pos,
                "t_pos": t_pos,
                "delta_ccc_dias": delta_ccc_dias,
                "ccc_pos": ccc_pos,
                "linha_emergencial": linha_emergencial,
                "custo_fin_bruto_aa": custo_fin_bruto_aa,
                "custo_fin_liq_aa": custo_fin_liq_aa,
                "impacto_ll_pct": impacto_ll_pct,
            }
        )

    pleno = cenarios[-1]
    if float(pleno["t_pos"]) > 0.0:
        diagnostico = (
            "RESILIENTE — Folga de tesouraria (T > 0) absorve a perda do float sem "
            "exigir endividamento emergencial de curto prazo."
        )
    elif t_base >= 0.0 and float(pleno["t_pos"]) < 0.0:
        diagnostico = (
            "ALERTA DE TRANSIÇÃO — Split Payment inverte o Saldo de Tesouraria para "
            "negativo; requer alongamento de dívida (CDG) antes de 2029."
        )
    else:
        diagnostico = (
            "CRÍTICO — Empresa já com T < 0; Split Payment agrava o Efeito Tesoura e "
            "exige linha dedicada de capital de giro / reestruturação imediata de prazos."
        )

    return {
        "config": config,
        "receita_domestica": rec_dom,
        "receita_exportacao": rec_exp,
        "va_tributavel_dom": va_tributavel_dom,
        "tributo_liq_anual": tributo_liq_anual,
        "float_tributario_legado": float_tributario_legado,
        "aco_creditos_transito_pleno": aco_creditos_transito_pleno,
        "ncg_base": ncg_base,
        "t_base": t_base,
        "ccc_base": ccc_base,
        "cenarios": cenarios,
        "pleno": pleno,
        "diagnostico": diagnostico,
    }


# ==============================================================================
# 9. GERADOR DE RELATÓRIO EXECUTIVO FORENSE NO TERMINAL
# ==============================================================================


def imprimir_linha(char: str = "=", largura: int = 92) -> None:
    print(char * largura)


def imprimir_relatorio_empresa(case: CompanyCase) -> Dict[str, object]:
    ifrs18 = gerar_relatorio_ifrs18(case.curr)
    dupont = analisar_dupont_e_rentabilidade(case)
    fleuriet = analisar_fleuriet_e_ccc(case)
    beneish = calcular_beneish_m_score(case)
    altman = calcular_altman_z_double_prime(case.curr)
    benford = auditar_lei_de_benford(case.lancamentos_notas_fiscais)
    split_lc214 = simular_impacto_split_payment_lc214(case, fleuriet)

    imprimir_linha("=")
    print(f"DOSSIÊ CONTÁBIL E FORENSE: {case.nome.upper()} ({case.ticker}) — {case.setor}")
    print(f"Exercícios Analisados: {case.prev.ano} -> {case.curr.ano} | Valores em R$ milhões")
    imprimir_linha("=")

    # --- BLOCO 1: IFRS 18 ---
    print("\n[1] DRE RECLASSIFICADA NO PADRÃO IFRS 18 (VIGÊNCIA 2027) & NOTA DE MPM")
    imprimir_linha("-")
    print(f"  Receita Líquida                                : R$ {ifrs18['receita_liquida']:>10,.1f}")
    print(f"  Lucro Bruto                                    : R$ {ifrs18['lucro_bruto']:>10,.1f}")
    print(
        f"  (+) SUBTOTAL MANDATÓRIO 1 — Lucro Operacional  : R$ {ifrs18['subtotal_1_lucro_operacional']:>10,.1f}"
    )
    print(
        f"  (+) Categoria Investimento (MEP + Aplicações)  : R$ {ifrs18['categoria_investimento']:>10,.1f}"
    )
    print(
        f"  (=) SUBTOTAL MANDATÓRIO 2 — Lucro antes Fin/IR : R$ {ifrs18['subtotal_2_lucro_antes_fin_ir']:>10,.1f}"
    )
    print(
        f"  (-) Categoria Financiamento (Juros Dívida/Arr) : R$ {ifrs18['categoria_financiamento']:>10,.1f}"
    )
    print(f"  (=) Lucro Antes dos Tributos (LAIR)            : R$ {ifrs18['lair']:>10,.1f}")
    print(f"  (-) Categoria Tributos sobre o Lucro (IR/CSLL) : R$ {ifrs18['categoria_tributos']:>10,.1f}")
    print(f"  (=) LUCRO LÍQUIDO DO EXERCÍCIO                 : R$ {ifrs18['lucro_liquido']:>10,.1f}")
    print("  --- Reconciliação Auditada de MPM (IFRS 18, §§117-125) ---")
    print(f"  EBITDA Contábil (Lucro Operacional + D&A)      : R$ {ifrs18['ebitda_contabil']:>10,.1f}")
    print(f"  (+) Ajustes da Administração (Não Recorrentes) : R$ {ifrs18['ajustes_mpm']:>10,.1f}")
    print(f"  (=) MPM: EBITDA Ajustado Recorrente            : R$ {ifrs18['mpm_ebitda_ajustado']:>10,.1f}")
    print(
        f"      Efeito Tributário sobre Ajustes MPM        : R$ {ifrs18['efeito_tributario_mpm']:>10,.1f}"
    )
    print(
        f"      Peso dos Ajustes no EBITDA Ajustado        :    {ifrs18['pct_ajuste_no_mpm']:>10.1f}%"
    )

    # --- BLOCO 2: DUPONT 5 FATORES & QUALIDADE DOS LUCROS ---
    print("\n[2] DECOMPOSIÇÃO DUPONT (3 E 5 FATORES), ROIC E QUALIDADE DOS LUCROS")
    imprimir_linha("-")
    print(f"  Carga Tributária (LL / LAIR)                   : {dupont['carga_tributaria']:>8.3f}x")
    print(f"  Carga de Juros   (LAIR / EBIT)                 : {dupont['carga_juros']:>8.3f}x")
    print(f"  Margem EBIT      (EBIT / Receita)              : {dupont['margem_ebit']*100:>7.2f}%")
    print(f"  Giro do Ativo    (Receita / Ativo Médio)       : {dupont['giro_ativo']:>8.3f}x")
    print(f"  Alavancagem      (Ativo Médio / PL Médio)      : {dupont['alavancagem']:>8.3f}x")
    print(
        f"  => ROE (5 Fatores) = {dupont['roe_5f']*100:>6.2f}%  |  ROA = {dupont['roa']*100:>5.2f}%  |  ROIC = {dupont['roic']*100:>5.2f}%"
    )
    print(
        f"  FCF = R$ {dupont['fcf']:>7,.1f} mi  |  FCO/LL = {dupont['fco_sobre_ll']:>6.2f}x  |  Sloan Accruals = {dupont['sloan_accruals']*100:>+6.2f}%"
    )

    # --- BLOCO 3: FLEURIET & CICLO DE CONVERSÃO DE CAIXA ---
    print("\n[3] MODELO FLEURIET (DINÂMICA DO CAPITAL DE GIRO) E CICLO DE CAIXA (CCC)")
    imprimir_linha("-")
    print(
        f"  {case.prev.ano}: CDG = R$ {fleuriet['cdg_prev']:>7,.1f} | NCG = R$ {fleuriet['ncg_prev']:>7,.1f} | Saldo Tesouraria (T) = R$ {fleuriet['t_prev']:>8,.1f}"
    )
    print(
        f"  {case.curr.ano}: CDG = R$ {fleuriet['cdg_curr']:>7,.1f} | NCG = R$ {fleuriet['ncg_curr']:>7,.1f} | Saldo Tesouraria (T) = R$ {fleuriet['t_curr']:>8,.1f}"
    )
    print(f"  Classificação Fleuriet : {fleuriet['tipo_fleuriet']}")
    print(
        f"  Diagnóstico Tesoura    : {'SIM — EFEITO TESOURA DETECTADO!' if fleuriet['efeito_tesoura'] else 'NÃO — Estrutura de Giro Sob Controle'}"
    )
    print(
        f"  Ciclo Reportado (dias) : PME = {fleuriet['pme']:>5.1f}d | PMR = {fleuriet['pmr']:>5.1f}d | PMP = {fleuriet['pmp_reportado']:>5.1f}d => CCC = {fleuriet['ccc_reportado']:>6.1f} dias"
    )
    if float(fleuriet["risco_sacado_oculto"]) > 0:
        print(
            f"  [!] AJUSTE FORENSE DE RISCO SACADO (R$ {fleuriet['risco_sacado_oculto']:,.1f} mi reclassificados de Fornecedores -> Dívida CP):"
        )
        print(
            f"      NCG Real = R$ {fleuriet['ncg_adj_risco_sacado']:>7,.1f} | Saldo T Real = R$ {fleuriet['t_adj_risco_sacado']:>8,.1f}"
        )
        print(
            f"      PMP Real = {fleuriet['pmp_real']:>5.1f}d => CCC Real salta para {fleuriet['ccc_real']:>6.1f} dias (+{float(fleuriet['ccc_real'])-float(fleuriet['ccc_reportado']):.1f}d)!"
        )

    # --- BLOCO 4: BENEISH M-SCORE ---
    print("\n[4] BENEISH M-SCORE (MODELO DE 8 VARIÁVEIS — CORTE: -1,78)")
    imprimir_linha("-")
    print(
        f"  DSRI = {beneish['DSRI']:>6.3f} | GMI  = {beneish['GMI']:>6.3f} | AQI  = {beneish['AQI']:>6.3f} | SGI  = {beneish['SGI']:>6.3f}"
    )
    print(
        f"  DEPI = {beneish['DEPI']:>6.3f} | SGAI = {beneish['SGAI']:>6.3f} | LVGI = {beneish['LVGI']:>6.3f} | TATA = {beneish['TATA']:>+6.3f}"
    )
    print(
        f"  => M-SCORE = {beneish['M_SCORE']:>+6.3f}  (Prob. Implícita = {beneish['PROB_MANIPULACAO_PCT']:>5.2f}%)"
    )
    print(f"  => VEREDITO: {beneish['VEREDITO']}")

    # --- BLOCO 5: ALTMAN Z''-SCORE ---
    print("\n[5] ALTMAN Z''-SCORE (INSOLVÊNCIA — MERCADOS EMERGENTES E SERVIÇOS)")
    imprimir_linha("-")
    print(
        f"  X1 (CGL/AT) = {altman['X1_cgl_at']:>+6.3f} | X2 (LA/AT) = {altman['X2_la_at']:>+6.3f} | X3 (EBIT/AT) = {altman['X3_ebit_at']:>+6.3f} | X4 (PL/PT) = {altman['X4_pl_pt']:>+6.3f}"
    )
    print(
        f"  => Z''-SCORE = {altman['Z_DOUBLE_PRIME']:>6.3f}  |  EM-SCORE = {altman['EM_SCORE']:>6.3f}  |  Rating Sintético: {altman['RATING_SINTETICO']}"
    )
    print(f"  => ZONA: {altman['ZONA']}")

    # --- BLOCO 6: LEI DE BENFORD ---
    print(f"\n[6] AUDITORIA DIGITAL VIA LEI DE BENFORD (N = {benford['n_amostra']:,} lançamentos)")
    imprimir_linha("-")
    print("  Dígito | Esperado (%) | Observado (%) | Desvio (p.p.) | Gráfico Observado")
    for d in range(1, 10):
        esp = benford["probs_teoricas"][d] * 100.0
        obs = benford["probs_observadas"][d] * 100.0
        diff = obs - esp
        barra = "#" * int(round(obs))
        flag = "  <-- ANOMALIA" if abs(diff) >= 2.5 else ""
        print(f"    {d}    |    {esp:5.2f}%    |     {obs:5.2f}%    |    {diff:+6.2f}     | {barra}{flag}")
    print(
        f"  => Qui-Quadrado (df=8) = {benford['chi2']:>7.2f}  |  p-valor = {benford['p_valor']:.6f}  |  Crítico (5%) = 15,51"
    )
    print(f"  => MAD (Nigrini)       = {benford['mad']:>7.4f}  |  {benford['status_mad']}")

    # --- BLOCO 7: SIMULAÇÃO DE SPLIT PAYMENT (LC 214/2025) ---
    cfg = split_lc214["config"]
    pleno = split_lc214["pleno"]
    print("\n[7] SIMULAÇÃO DE IMPACTO DO SPLIT PAYMENT (REFORMA TRIBUTÁRIA — LC 214/2025)")
    imprimir_linha("-")
    print(
        f"  Base Doméstica: R$ {split_lc214['receita_domestica']:,.1f} mi ({cfg.parcela_receita_domestica*100:.0f}% da Rec.) | "
        f"IVA Ref.: {cfg.aliquota_iva_ref*100:.1f}% | PMT Fiscal Legado: {cfg.pmt_fiscal_legado_dias:.0f}d"
    )
    print(
        f"  VA Tributável Doméstico : R$ {split_lc214['va_tributavel_dom']:>8,.1f} mi  |  "
        f"IBS/CBS Líquido Anual : R$ {split_lc214['tributo_liq_anual']:>7,.1f} mi"
    )
    print(
        f"  Float Tributário Legado : R$ {split_lc214['float_tributario_legado']:>8,.1f} mi  |  "
        f"Créd. Trânsito (Exp.) : R$ {split_lc214['aco_creditos_transito_pleno']:>7,.1f} mi"
    )
    print("  --------------------------------------------------------------------------------------")
    print(
        f"  {'Fase de Transição':<42} | {'dNCG':>8} | {'T Pós-Split':>11} | {'dCCC':>6} | {'Custo Líq/a':>11}"
    )
    for cen in split_lc214["cenarios"]:
        print(
            f"  {str(cen['fase']):<42} | {float(cen['delta_ncg']):>+7,.1f} | "
            f"{float(cen['t_pos']):>11,.1f} | {float(cen['delta_ccc_dias']):>+5.1f}d | "
            f"R$ {float(cen['custo_fin_liq_aa']):>7,.2f}"
        )
    print("  --------------------------------------------------------------------------------------")
    print(
        f"  Cenário Pleno (2033): NCG Real R$ {split_lc214['ncg_base']:,.1f} -> R$ {pleno['ncg_pos']:,.1f} mi "
        f"(+{pleno['delta_ncg']:,.1f} mi) | CCC {split_lc214['ccc_base']:.1f}d -> {pleno['ccc_pos']:.1f}d"
    )
    print(
        f"  Linha de Giro Emergencial (para cobrir T < 0): R$ {pleno['linha_emergencial']:,.1f} mi | "
        f"Custo Líq. Anual (Taxa {cfg.taxa_linha_giro_aa*100:.1f}%): R$ {pleno['custo_fin_liq_aa']:,.2f} mi "
        f"({pleno['impacto_ll_pct']:.2f}% do LL)"
    )
    print(f"  => DIAGNÓSTICO TESOURARIA: {split_lc214['diagnostico']}")
    print()

    return {
        "ifrs18": ifrs18,
        "dupont": dupont,
        "fleuriet": fleuriet,
        "beneish": beneish,
        "altman": altman,
        "benford": benford,
        "split_lc214": split_lc214,
    }


def imprimir_quadro_comparativo(
    res_a: Dict[str, object], res_b: Dict[str, object], nome_a: str, nome_b: str
) -> None:
    imprimir_linha("=")
    print("PAINEL EXECUTIVO COMPARATIVO — SÍNTESE PARA COMITÊ DE INVESTIMENTOS / AUDITORIA")
    imprimir_linha("=")
    header = f"{'INDICADOR CHAVE':<42} | {nome_a[:20]:>20} | {nome_b[:20]:>20}"
    print(header)
    imprimir_linha("-")
    linhas = [
        (
            "Lucro Operacional (IFRS 18) [R$ mi]",
            f"{res_a['ifrs18']['subtotal_1_lucro_operacional']:,.1f}",
            f"{res_b['ifrs18']['subtotal_1_lucro_operacional']:,.1f}",
        ),
        (
            "Ajustes MPM / EBITDA Ajustado [%]",
            f"{res_a['ifrs18']['pct_ajuste_no_mpm']:.1f}%",
            f"{res_b['ifrs18']['pct_ajuste_no_mpm']:.1f}%",
        ),
        (
            "ROE (DuPont 5 Fatores) [%]",
            f"{res_a['dupont']['roe_5f']*100:.2f}%",
            f"{res_b['dupont']['roe_5f']*100:.2f}%",
        ),
        (
            "ROIC Contábil [%]",
            f"{res_a['dupont']['roic']*100:.2f}%",
            f"{res_b['dupont']['roic']*100:.2f}%",
        ),
        (
            "Sloan Accruals Ratio [(LL-FCO)/AT]",
            f"{res_a['dupont']['sloan_accruals']*100:+.2f}%",
            f"{res_b['dupont']['sloan_accruals']*100:+.2f}%",
        ),
        (
            "Saldo de Tesouraria Real (T) [R$ mi]",
            f"{res_a['fleuriet']['t_adj_risco_sacado']:,.1f}",
            f"{res_b['fleuriet']['t_adj_risco_sacado']:,.1f}",
        ),
        (
            "Ciclo de Conversão de Caixa Real [dias]",
            f"{res_a['fleuriet']['ccc_real']:.1f} d",
            f"{res_b['fleuriet']['ccc_real']:.1f} d",
        ),
        (
            "Beneish M-Score (Corte: -1,78)",
            f"{res_a['beneish']['M_SCORE']:+.3f}",
            f"{res_b['beneish']['M_SCORE']:+.3f}",
        ),
        (
            "Altman Z''-Score (Segura > 2,60)",
            f"{res_a['altman']['Z_DOUBLE_PRIME']:.3f} ({res_a['altman']['RATING_SINTETICO']})",
            f"{res_b['altman']['Z_DOUBLE_PRIME']:.3f} ({res_b['altman']['RATING_SINTETICO']})",
        ),
        (
            "Lei de Benford — Chi² (Crítico 15,51)",
            f"{res_a['benford']['chi2']:.2f} (p={res_a['benford']['p_valor']:.3f})",
            f"{res_b['benford']['chi2']:.2f} (p={res_b['benford']['p_valor']:.4f})",
        ),
        (
            "Lei de Benford — MAD de Nigrini",
            f"{res_a['benford']['mad']:.4f}",
            f"{res_b['benford']['mad']:.4f}",
        ),
        (
            "Split Payment (2033) — dNCG [R$ mi]",
            f"+{res_a['split_lc214']['pleno']['delta_ncg']:,.1f}",
            f"+{res_b['split_lc214']['pleno']['delta_ncg']:,.1f}",
        ),
        (
            "Saldo Tesouraria Pós-Split (T) [R$ mi]",
            f"{res_a['split_lc214']['pleno']['t_pos']:,.1f}",
            f"{res_b['split_lc214']['pleno']['t_pos']:,.1f}",
        ),
        (
            "Linha Giro Emergencial Split [R$ mi]",
            f"{res_a['split_lc214']['pleno']['linha_emergencial']:,.1f}",
            f"{res_b['split_lc214']['pleno']['linha_emergencial']:,.1f}",
        ),
    ]
    for metrica, val_a, val_b in linhas:
        print(f"{metrica:<42} | {val_a:>20} | {val_b:>20}")
    imprimir_linha("=")


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Motor de Análise Contábil, IFRS 18 e Auditoria Forense (Capítulo 3)."
    )
    parser.add_argument(
        "--modo",
        choices=["offline", "online"],
        default="offline",
        help="Modo 'offline' usa os casos determinísticos; 'online' consulta snapshot de mercado.",
    )
    parser.add_argument(
        "--ticker",
        default="WEGE3",
        help="Ticker B3 para consulta opcional no modo online (ex: WEGE3, PETR4).",
    )
    args = parser.parse_args()

    print("\n" + "=" * 92)
    print("MOTOR INTEGRADO DE CONTABILIDADE SOCIETÁRIA (IFRS 18) E AUDITORIA FORENSE")
    print(f"Backend Numérico: {'NumPy habilitado' if HAS_NUMPY else 'Python Stdlib Pura (Zero Dependências)'}")
    print("=" * 92)

    if args.modo == "online":
        print(f"\n[INFO] Tentando coletar snapshot público de mercado para {args.ticker}...")
        snapshot = RealFinancialDataFetcher.tentar_buscar_snapshot_real(args.ticker)
        if snapshot:
            print(
                f"[OK] Snapshot obtido: {snapshot.get('longName', args.ticker)} | "
                f"Preço: R$ {snapshot.get('regularMarketPrice', 'N/A')} | "
                f"P/L: {snapshot.get('priceEarnings', 'N/A')}"
            )
            print("[INFO] Prosseguindo com o diagnóstico forense completo nos balanços estruturados.\n")
        else:
            print("[AVISO] Sem acesso à API pública; ativando modo offline determinístico.\n")

    alpha, beta = construir_casos_estudo_offline()
    res_alpha = imprimir_relatorio_empresa(alpha)
    res_beta = imprimir_relatorio_empresa(beta)
    imprimir_quadro_comparativo(res_alpha, res_beta, alpha.nome, beta.nome)


if __name__ == "__main__":
    main()
