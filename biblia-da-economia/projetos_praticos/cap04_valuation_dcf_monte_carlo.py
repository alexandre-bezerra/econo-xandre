#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Capítulo 4 — Projeto Prático: Motor Integrado de Valuation DCF, WACC Dinâmico,
Simulação de Monte Carlo e Modelagem de Leveraged Buyout (LBO).

Obra: "A Bíblia Integrada da Economia, Finanças e Inteligência Decisória"
Autor: Equipe Interdisciplinar (Economia Quantitativa, CFA, IFRS & ML Engineering)

Funcionalidades:
1. Coleta de dados de mercado (provedor extensível para dados reais via API HTTP
   com fallback determinístico offline para execução universal).
2. Cálculo dinâmico de WACC com Equação de Hamada, Prêmio de Risco-País (CRP) e
   Rating Sintético via Índice de Cobertura de Juros (metodologia Damodaran).
3. Valuation por Fluxo de Caixa Descontado (DCF - FCFF, 5 anos) com Valor Terminal
   por Modelo de Gordon (verificação de ROIC terminal — Koller/McKinsey) e por
   Múltiplo de Saída (EV/EBITDA), além da Ponte EV -> Equity Value -> Preço-Alvo.
4. Matriz de Sensibilidade 2D (WACC vs. Crescimento Perpétuo g).
5. Simulação de Monte Carlo (padrão: 10.000 iterações) sobre variáveis-chave de
   criação de valor (crescimento de receita, margem EBIT, WACC e taxa de
   reinvestimento), retornando percentis, probabilidade de margem de segurança
   e histograma ASCII.
6. Modelo Completo de Leveraged Buyout (LBO - 5 anos) com Sources & Uses,
   cronograma de dívida com Cash Sweep, cálculo de MoIC, TIR (IRR) e decomposição
   das fontes de retorno (Crescimento de EBITDA, Desalavancagem e Múltiplo).
7. Alocação de Capital Multi-Unidade (ROIC vs. WACC divisional, EVA, Matriz
   ROIC x Crescimento e Otimização de Orçamento de Capex sob restrição).
8. Avaliação de Earn-out (Pagamento Contingente em M&A sob IFRS 3) via
   Simulação de Monte Carlo com ajuste ao risco (Bull Call Spread sobre EBITDA).

Uso:
    python cap04_valuation_dcf_monte_carlo.py
    python cap04_valuation_dcf_monte_carlo.py --sims 10000 --seed 42
    python cap04_valuation_dcf_monte_carlo.py --live --ticker WEGE3.SA
"""

from __future__ import annotations

import argparse
import json
import math
import random
import statistics
import urllib.error
import urllib.request
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional, Tuple

# Suporte opcional a NumPy para aceleração vetorial do Monte Carlo
try:
    import numpy as np  # type: ignore

    HAS_NUMPY = True
except ImportError:
    np = None
    HAS_NUMPY = False


# =============================================================================
# 1. ESTRUTURAS DE DADOS E PARÂMETROS CORPORATIVOS
# =============================================================================


@dataclass
class WACCInputs:
    """Parâmetros para estimativa dinâmica de Custo de Capital (WACC)."""

    risk_free_rate: float  # Taxa livre de risco (Rf) - ex: US Treasury 10Y ou NTN-B/DI nominal
    equity_risk_premium: float  # Prêmio de risco de mercado maduro (ERP)
    country_risk_premium: float  # Prêmio de risco-país (CRP / Spread CDS ajustado)
    beta_unlevered: float  # Beta desalavancado setorial (bottom-up beta)
    country_risk_lambda: float  # Exposição (lambda) da receita ao risco-país (Damodaran)
    tax_rate: float  # Alíquota efetiva/marginal de imposto corporativo (T)
    market_value_equity: float  # Valor de mercado do patrimônio líquido (E)
    total_debt: float  # Dívida bruta total (D)
    ebit_ltm: float  # EBIT últimos 12 meses (para rating sintético)
    interest_expense_ltm: float  # Despesa financeira bruta LTM (para rating sintético)
    default_spread_override: Optional[float] = None  # Opcional: sobrepor rating sintético


@dataclass
class CompanyFinancials:
    """Premissas operacionais, patrimoniais e de mercado para Valuation DCF."""

    name: str
    ticker: str
    currency: str
    share_price_market: float
    shares_outstanding: float  # em milhões
    revenue_base: float  # Receita líquida ano base (t=0), em milhões
    ebit_margin_base: float  # Margem EBIT inicial
    ebit_margin_target: float  # Margem EBIT no ano 5 (convergência linear)
    da_pct_revenue: float  # Depreciação & Amortização (% da receita)
    capex_pct_revenue: float  # Capex (% da receita)
    nwc_pct_delta_rev: float  # Necessidade de Capital de Giro (% da variação de receita)
    revenue_growth_path: List[float]  # Vetor de crescimento anual (anos 1 a 5)
    tax_rate: float  # Alíquota de IR/CSLL
    terminal_growth_g: float  # Crescimento perpétuo nominal (g)
    terminal_roic: float  # ROIC incremental na perpetuidade (equação de McKinsey)
    exit_ev_ebitda_multiple: float  # Múltiplo de saída EV/EBITDA no ano 5
    # Ponte EV -> Equity Value (em milhões)
    total_debt: float
    cash_and_equivalents: float
    minority_interest: float
    debt_like_items: float  # Arrendamentos/passivos atuariais/contingências prováveis
    # Parâmetros de WACC
    wacc_inputs: WACCInputs


@dataclass
class LBOInputs:
    """Parâmetros estruturais de uma transação de Leveraged Buyout (5 anos)."""

    target_name: str
    currency: str
    ltm_revenue: float
    ltm_ebitda: float
    entry_ev_ebitda: float
    exit_ev_ebitda: float
    transaction_fees_pct_ev: float  # Taxas de assessoria + estruturação (% do EV)
    # Estrutura de dívida (em múltiplos do EBITDA LTM)
    senior_debt_multiple: float  # Ex.: 3.0x EBITDA (Term Loan com amortização + cash sweep)
    senior_interest_rate: float
    senior_mandatory_amort_pct: float  # % anual do principal inicial
    subordinated_debt_multiple: float  # Ex.: 1.5x EBITDA (Mezzanine / Bullet)
    subordinated_interest_rate: float
    # Operacional (5 anos)
    revenue_growth_path: List[float]
    ebitda_margin_path: List[float]
    da_pct_revenue: float
    capex_pct_revenue: float
    nwc_pct_delta_rev: float
    tax_rate: float
    cash_sweep_pct: float = 1.0  # 100% do FCF livre varrido para pré-pagar dívida sênior
    min_cash_balance: float = 50.0  # Caixa mínimo operacional retido na companhia


@dataclass
class BusinessUnit:
    """Representa uma unidade de negócio (BU) em uma multinacional multidivisional."""

    code: str
    name: str
    invested_capital: float  # Capital Investido atual (R$ mi)
    nopat: float  # NOPAT recorrente anual (R$ mi)
    wacc_divisional: float  # WACC ajustado ao beta/risco específico da divisão
    expected_growth: float  # Taxa de crescimento orgânico projetada do mercado/divisão
    capex_requested: float  # Orçamento de Capex solicitado pela diretoria da BU (R$ mi)
    capex_maintenance_min: float  # Capex mínimo inadiável de manutenção/HSE (R$ mi)
    incremental_roic: float  # ROIC marginal esperado sobre o Capex de expansão
    project_horizon_years: int = 7  # Horizonte econômico médio dos projetos de expansão


@dataclass
class EarnoutInputs:
    """Parâmetros de uma cláusula de Earn-out (Pagamento Contingente — IFRS 3) em M&A."""

    target_name: str
    currency: str
    upfront_price: float  # Pagamento fixo no fechamento (R$ mi)
    ebitda_base: float  # EBITDA LTM da adquirida na data de fechamento (R$ mi)
    expected_cagr_real_world: float  # Crescimento anual composto esperado do EBITDA (mundo real)
    ebitda_volatility: float  # Volatilidade anualizada do EBITDA (sigma)
    maturity_years: int  # Prazo de apuração do earn-out (ex.: 3 anos)
    threshold_ebitda: float  # Piso (Floor K1): abaixo disso, pagamento = 0
    multiple_above_threshold: float  # Multiplicador (alpha) sobre EBITDA excedente a K1
    max_payout_cap: float  # Teto máximo contratual (Cap P_max, em R$ mi)
    risk_free_rate: float  # Taxa livre de risco nominal na moeda da transação
    buyer_credit_spread: float  # Spread de crédito do comprador (risco de contraparte)
    ebitda_risk_premium_lambda: float  # Prêmio de risco sistemático do EBITDA (beta_EBITDA * ERP / sigma)
    wacc_target: float  # WACC da empresa-alvo (para comparação com avaliação determinística ingênua)


# =============================================================================
# 2. PROVEDOR DE DADOS (API REAL COM FALLBACK DETERMINÍSTICO OFFLINE)
# =============================================================================


class MarketDataProvider:
    """
    Provedor de dados financeiros com suporte a consulta ao vivo (Yahoo Finance
    JSON público) e fallback determinístico offline baseado no arquétipo de uma
    companhia industrial brasileira de alta qualidade (estilo WEG S.A.).
    """

    @staticmethod
    def fetch_live_quote(ticker: str, timeout: float = 4.0) -> Optional[Dict[str, Any]]:
        """
        Tenta obter preço de tela e metadados básicos via endpoint público.
        Retorna None silenciosamente em ambientes offline ou em caso de bloqueio.
        """
        url = (
            f"https://query1.finance.yahoo.com/v8/finance/chart/{ticker}"
            "?range=5d&interval=1d"
        )
        req = urllib.request.Request(
            url,
            headers={"User-Agent": "Mozilla/5.0 (Quantitative-Finance-Textbook/1.0)"},
        )
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                payload = json.loads(resp.read().decode("utf-8"))
                meta = payload["chart"]["result"][0]["meta"]
                price = float(meta.get("regularMarketPrice", 0.0))
                currency = str(meta.get("currency", "BRL"))
                if price > 0:
                    return {
                        "ticker": ticker,
                        "price": price,
                        "currency": currency,
                        "exchange": meta.get("exchangeName", "N/A"),
                    }
        except (urllib.error.URLError, KeyError, ValueError, TimeoutError, OSError):
            return None
        return None

    @classmethod
    def load_default_company(
        cls, live: bool = False, ticker: str = "ALPH3.SA"
    ) -> Tuple[CompanyFinancials, str]:
        """
        Retorna o conjunto completo de demonstrações e premissas da empresa-caso.
        Se live=True e houver conectividade, atualiza o preço de mercado do ticker.
        """
        data_source_note = "Modo Offline Determinístico (Arquétipo Industrial Exportador Brasileiro)"
        share_price = 34.80
        currency = "R$"
        company_name = "Alpha Eletromecânica & Automação S.A."
        resolved_ticker = ticker

        if live:
            quote = cls.fetch_live_quote(ticker)
            if quote is not None:
                share_price = quote["price"]
                currency = "R$" if quote["currency"] == "BRL" else quote["currency"]
                company_name = f"Companhia Listada ({ticker} — Preço ao Vivo)"
                data_source_note = (
                    f"Dados ao vivo via API ({quote['exchange']}) para {ticker}; "
                    "premissas operacionais padronizadas."
                )
            else:
                data_source_note = (
                    f"Fallback Offline ativado (sem acesso à API para {ticker})."
                )

        # Premissas financeiras calibradas (valores em R$ milhões)
        # Inspiradas em compounders industriais exportadores (55% receita global -> lambda=0,45)
        shares_m = 2850.0  # milhões de ações (Market Cap ~ R$ 99,2 bi a R$ 34,80)
        market_cap = share_price * shares_m
        revenue_base = 38500.0
        total_debt = 3950.0
        cash = 6800.0
        ebit_ltm = revenue_base * 0.215  # Margem EBIT de 21,5% (~ R$ 8.277,5 mi)
        interest_ltm = total_debt * 0.105  # Custo médio nominal da dívida (~10,5% a.a.)

        wacc_inputs = WACCInputs(
            risk_free_rate=0.0435,  # US Treasury 10Y (4,35%) antes do ajuste de Fisher BRL
            equity_risk_premium=0.0480,  # ERP maduro (Damodaran)
            country_risk_premium=0.0320,  # CRP Brasil (CDS + diferencial de volatilidade)
            beta_unlevered=0.88,  # Beta desalavancado global de equipamentos elétricos
            country_risk_lambda=0.45,  # 55% de receitas em moedas fortes reduz exposição ao CRP
            tax_rate=0.25,  # Alíquota efetiva (combinando incentivos P&D/JCP/mix exterior)
            market_value_equity=market_cap,
            total_debt=total_debt,
            ebit_ltm=ebit_ltm,
            interest_expense_ltm=interest_ltm,
        )

        # Consistência estrita de moeda (Fluxos em BRL -> WACC em BRL) pela Equação de Fisher
        inflation_brl = 0.045
        inflation_usd = 0.023
        rf_brl_equiv = (1.0 + wacc_inputs.risk_free_rate) * (
            (1.0 + inflation_brl) / (1.0 + inflation_usd)
        ) - 1.0
        wacc_inputs.risk_free_rate = rf_brl_equiv  # ~ 6,59% taxa livre de risco nominal BRL

        company = CompanyFinancials(
            name=company_name,
            ticker=resolved_ticker,
            currency=currency,
            share_price_market=share_price,
            shares_outstanding=shares_m,
            revenue_base=revenue_base,
            ebit_margin_base=0.215,
            ebit_margin_target=0.230,
            da_pct_revenue=0.026,
            capex_pct_revenue=0.056,
            nwc_pct_delta_rev=0.16,
            revenue_growth_path=[0.145, 0.130, 0.115, 0.100, 0.090],
            tax_rate=0.25,
            terminal_growth_g=0.062,  # 6,2% nominal BRL (~1,6% real + 4,5% inflação)
            terminal_roic=0.28,  # ROIC marginal sustentável na perpetuidade (moat industrial)
            exit_ev_ebitda_multiple=10.5,  # Múltiplo de saída coerente com Gordon implícito
            total_debt=total_debt,
            cash_and_equivalents=cash,
            minority_interest=420.0,
            debt_like_items=680.0,
            wacc_inputs=wacc_inputs,
        )
        return company, data_source_note

    @staticmethod
    def load_default_lbo() -> LBOInputs:
        """
        Retorna caso realista de LBO (Empresa de Software Industrial & Serviços B2B
        com geração de caixa previsível, adquirida por fundo de Private Equity).
        Valores em R$ milhões.
        """
        return LBOInputs(
            target_name="Nexus Automação & Serviços B2B Ltda.",
            currency="R$",
            ltm_revenue=1800.0,
            ltm_ebitda=450.0,  # Margem EBITDA inicial de 25,0%
            entry_ev_ebitda=9.5,  # EV de entrada = R$ 4.275 mi
            exit_ev_ebitda=10.5,  # Expansão moderada de 1,0x via ganho de escala/qualidade
            transaction_fees_pct_ev=0.025,  # 2,5% do EV em fees de M&A e estruturação
            senior_debt_multiple=3.2,  # 3,2x EBITDA (R$ 1.440 mi)
            senior_interest_rate=0.115,  # 11,5% a.a.
            senior_mandatory_amort_pct=0.05,  # 5% ao ano obrigatório (R$ 72 mi/ano)
            subordinated_debt_multiple=1.3,  # 1,3x EBITDA (R$ 585 mi) — Total Dívida = 4,5x
            subordinated_interest_rate=0.145,  # 14,5% a.a. (Mezzanine)
            revenue_growth_path=[0.095, 0.090, 0.085, 0.080, 0.075],
            ebitda_margin_path=[0.260, 0.270, 0.278, 0.285, 0.290],
            da_pct_revenue=0.038,
            capex_pct_revenue=0.042,
            nwc_pct_delta_rev=0.10,
            tax_rate=0.34,  # Alíquota estatutária IRPJ + CSLL no Brasil
            cash_sweep_pct=1.0,
            min_cash_balance=60.0,
        )

    @staticmethod
    def load_default_business_units() -> Tuple[List[BusinessUnit], float]:
        """
        Retorna as 4 divisões operacionais da multinacional Alpha Eletromecânica
        (cobrindo os 4 quadrantes da Matriz ROIC x Crescimento) e o teto
        orçamentário de Capex aprovado pelo Conselho (R$ 2.600 mi vs. R$ 3.900 mi pedidos).
        """
        units = [
            BusinessUnit(
                code="BU-1",
                name="Automação Digital & Drives",
                invested_capital=6200.0,
                nopat=1984.0,  # ROIC = 32,0%
                wacc_divisional=0.118,
                expected_growth=0.160,
                capex_requested=1400.0,
                capex_maintenance_min=250.0,
                incremental_roic=0.300,
                project_horizon_years=7,
            ),
            BusinessUnit(
                code="BU-2",
                name="Motores Core & Exportação",
                invested_capital=11500.0,
                nopat=2875.0,  # ROIC = 25,0%
                wacc_divisional=0.112,
                expected_growth=0.075,
                capex_requested=1100.0,
                capex_maintenance_min=450.0,
                incremental_roic=0.220,
                project_horizon_years=7,
            ),
            BusinessUnit(
                code="BU-3",
                name="Solar Distribuído & Baterias",
                invested_capital=4800.0,
                nopat=432.0,  # ROIC = 9,0% (< WACC 13,8% -> destrói valor ao crescer!)
                wacc_divisional=0.138,
                expected_growth=0.140,
                capex_requested=950.0,
                capex_maintenance_min=150.0,
                incremental_roic=0.100,
                project_horizon_years=7,
            ),
            BusinessUnit(
                code="BU-4",
                name="Fundição & Legados (Carve-out)",
                invested_capital=3500.0,
                nopat=262.5,  # ROIC = 7,5% (< WACC 12,4% -> candidata a desinvestimento)
                wacc_divisional=0.124,
                expected_growth=0.020,
                capex_requested=450.0,
                capex_maintenance_min=180.0,
                incremental_roic=0.080,
                project_horizon_years=7,
            ),
        ]
        board_capex_budget = 2600.0
        return units, board_capex_budget

    @staticmethod
    def load_default_earnout() -> EarnoutInputs:
        """
        Aquisição bolt-on de software industrial (VoltAI Analytics Ltda.) com
        pagamento fixo (upfront) de R$ 420 mi + Earn-out de 3 anos estruturado
        como trava de alta (Bull Call Spread) sobre o EBITDA do Ano 3.
        """
        return EarnoutInputs(
            target_name="VoltAI Analytics & IIoT Ltda.",
            currency="R$",
            upfront_price=420.0,
            ebitda_base=48.0,
            expected_cagr_real_world=0.180,  # +18% a.a. -> E[EBITDA_3] ~ R$ 78,9 mi
            ebitda_volatility=0.240,  # Volatilidade operacional anual de 24%
            maturity_years=3,
            threshold_ebitda=72.0,  # Piso (Floor K1): R$ 72,0 mi
            multiple_above_threshold=5.0,  # 5,0x sobre o EBITDA acima do piso
            max_payout_cap=180.0,  # Teto (Cap): R$ 180,0 mi (atingido em EBITDA >= R$ 108 mi)
            risk_free_rate=0.0659,  # Rf nominal BRL coerente com Fisher do caso-base
            buyer_credit_spread=0.0145,  # Spread de crédito da compradora (risco de pagamento)
            ebitda_risk_premium_lambda=0.25,  # Ajuste de risco sistemático no drift (lambda * sigma = 6,0%)
            wacc_target=0.145,  # WACC da adquirida para contraste com cálculo determinístico ingênuo
        )


# =============================================================================
# 3. MOTOR DE WACC DINÂMICO (HAMADA + RATING SINTÉTICO DAMODARAN)
# =============================================================================

# Tabela de Rating Sintético (Damodaran — Large Cap Non-Financial Firms)
# Cada tupla: (ICR_minimo, Rating, Spread_Default)
SYNTHETIC_RATING_TABLE: List[Tuple[float, str, float]] = [
    (8.50, "AAA", 0.0065),
    (6.50, "AA", 0.0085),
    (5.50, "A+", 0.0105),
    (4.25, "A", 0.0125),
    (3.00, "A-", 0.0155),
    (2.50, "BBB", 0.0195),
    (2.00, "BB+", 0.0285),
    (1.75, "BB", 0.0360),
    (1.50, "B+", 0.0480),
    (1.25, "B", 0.0620),
    (0.80, "B-", 0.0790),
    (0.65, "CCC", 0.1050),
    (0.20, "CC", 0.1450),
    (-1e9, "D", 0.2000),
]


def estimate_synthetic_rating(ebit: float, interest_expense: float) -> Tuple[float, str, float]:
    """
    Calcula o Índice de Cobertura de Juros (ICR = EBIT / Juros) e mapeia
    para rating sintético e spread de default conforme metodologia de Damodaran.
    """
    if interest_expense <= 1e-6:
        return (999.0, "AAA", 0.0065)
    icr = ebit / interest_expense
    for threshold, rating, spread in SYNTHETIC_RATING_TABLE:
        if icr >= threshold:
            return (icr, rating, spread)
    return (icr, "D", 0.2000)


def compute_wacc(inputs: WACCInputs) -> Dict[str, Any]:
    """
    Calcula o Custo Médio Ponderado de Capital (WACC) com:
      - Equação de Hamada: beta_L = beta_U * [1 + (1 - T) * (D / E)]
      - CAPM ajustado por país: Ke = Rf + beta_L * ERP + CRP
      - Rating sintético para custo da dívida pré-impostos: Kd = Rf + CRP_debt + Spread
      - Ponderação a valores de mercado: WACC = wE * Ke + wD * Kd * (1 - T)
    """
    e_val = max(inputs.market_value_equity, 1e-6)
    d_val = max(inputs.total_debt, 0.0)
    d_to_e = d_val / e_val
    total_cap = e_val + d_val
    w_e = e_val / total_cap
    w_d = d_val / total_cap

    # Equação de Hamada (alavancagem do Beta)
    beta_levered = inputs.beta_unlevered * (1.0 + (1.0 - inputs.tax_rate) * d_to_e)

    # Custo do Capital Próprio (CAPM com Risco-País ponderado por lambda de receita)
    effective_crp = inputs.country_risk_lambda * inputs.country_risk_premium
    cost_of_equity = (
        inputs.risk_free_rate
        + beta_levered * inputs.equity_risk_premium
        + effective_crp
    )

    # Rating Sintético e Custo da Dívida
    icr, rating, spread_default = estimate_synthetic_rating(
        inputs.ebit_ltm, inputs.interest_expense_ltm
    )
    if inputs.default_spread_override is not None:
        spread_default = inputs.default_spread_override
        rating = "Custom"

    # Risco soberano incorporado parcialmente no custo da dívida corporativa (50% CRP soberano)
    kd_pre_tax = inputs.risk_free_rate + 0.50 * inputs.country_risk_premium + spread_default
    kd_after_tax = kd_pre_tax * (1.0 - inputs.tax_rate)

    wacc = w_e * cost_of_equity + w_d * kd_after_tax

    return {
        "beta_unlevered": inputs.beta_unlevered,
        "beta_levered": beta_levered,
        "d_to_e": d_to_e,
        "weight_equity": w_e,
        "weight_debt": w_d,
        "cost_of_equity": cost_of_equity,
        "effective_crp": effective_crp,
        "icr": icr,
        "synthetic_rating": rating,
        "default_spread": spread_default,
        "kd_pre_tax": kd_pre_tax,
        "kd_after_tax": kd_after_tax,
        "wacc": wacc,
    }


# =============================================================================
# 4. MOTOR DE VALUATION DCF (FCFF 5 ANOS + GORDON & EXIT MULTIPLE)
# =============================================================================


def run_dcf_valuation(
    company: CompanyFinancials,
    wacc_override: Optional[float] = None,
    g_override: Optional[float] = None,
    margin_shift: float = 0.0,
    growth_shift: float = 0.0,
    capex_shift: float = 0.0,
) -> Dict[str, Any]:
    """
    Executa projeção explícita de 5 anos de FCFF e calcula Enterprise Value,
    Equity Value e Preço-Alvo por ação usando dois métodos de Valor Terminal:
      1. Modelo de Perpetuidade de Gordon com disciplina de Reinvestimento McKinsey:
         RR_term = g / ROIC_term  =>  FCFF_6 = NOPAT_6 * (1 - g / ROIC_term)
         TV_Gordon = FCFF_6 / (WACC - g)
      2. Múltiplo de Saída (Exit Multiple): TV_Exit = EBITDA_5 * Exit_Multiple
    """
    wacc_report = compute_wacc(company.wacc_inputs)
    wacc = wacc_override if wacc_override is not None else wacc_report["wacc"]
    g_term = g_override if g_override is not None else company.terminal_growth_g

    if wacc <= g_term + 0.005:
        raise ValueError(
            f"Violação de convergência: WACC ({wacc:.2%}) deve superar g ({g_term:.2%})."
        )

    horizon = len(company.revenue_growth_path)
    projections: List[Dict[str, float]] = []

    prev_rev = company.revenue_base
    pv_fcff_sum = 0.0

    for t in range(1, horizon + 1):
        # Crescimento anual com eventual choque (para Monte Carlo)
        g_t = max(-0.20, company.revenue_growth_path[t - 1] + growth_shift)
        rev_t = prev_rev * (1.0 + g_t)
        delta_rev = rev_t - prev_rev

        # Convergência linear da margem EBIT do ano base ao ano 5
        frac = t / horizon
        ebit_margin_t = (
            company.ebit_margin_base
            + frac * (company.ebit_margin_target - company.ebit_margin_base)
            + margin_shift
        )
        ebit_margin_t = max(0.02, min(0.60, ebit_margin_t))

        ebit_t = rev_t * ebit_margin_t
        nopat_t = ebit_t * (1.0 - company.tax_rate)
        da_t = rev_t * company.da_pct_revenue
        ebitda_t = ebit_t + da_t

        capex_pct_t = max(0.01, company.capex_pct_revenue + capex_shift)
        capex_t = rev_t * capex_pct_t
        delta_nwc_t = delta_rev * company.nwc_pct_delta_rev

        # FCFF = NOPAT + D&A - Capex - Delta NWC
        reinvestment_t = (capex_t - da_t) + delta_nwc_t
        fcff_t = nopat_t - reinvestment_t

        discount_factor = 1.0 / ((1.0 + wacc) ** t)
        pv_fcff_t = fcff_t * discount_factor
        pv_fcff_sum += pv_fcff_t

        projections.append(
            {
                "year": float(t),
                "growth": g_t,
                "revenue": rev_t,
                "ebit_margin": ebit_margin_t,
                "ebit": ebit_t,
                "ebitda": ebitda_t,
                "nopat": nopat_t,
                "da": da_t,
                "capex": capex_t,
                "delta_nwc": delta_nwc_t,
                "reinvestment": reinvestment_t,
                "fcff": fcff_t,
                "discount_factor": discount_factor,
                "pv_fcff": pv_fcff_t,
            }
        )
        prev_rev = rev_t

    last_yr = projections[-1]

    # --- Valor Terminal 1: Modelo de Gordon com Fórmula de Valor de McKinsey ---
    # Reinvestimento terminal coerente com crescimento g e ROIC terminal:
    # RR_term = g / ROIC_term (garante que crescimento não surge "do nada")
    nopat_6 = last_yr["nopat"] * (1.0 + g_term)
    rr_terminal = min(0.85, max(0.0, g_term / max(company.terminal_roic, 0.05)))
    fcff_6 = nopat_6 * (1.0 - rr_terminal)
    tv_gordon = fcff_6 / (wacc - g_term)
    pv_tv_gordon = tv_gordon / ((1.0 + wacc) ** horizon)

    ev_gordon = pv_fcff_sum + pv_tv_gordon
    tv_weight_gordon = pv_tv_gordon / ev_gordon

    # --- Valor Terminal 2: Múltiplo de Saída (EV/EBITDA) ---
    tv_exit = last_yr["ebitda"] * company.exit_ev_ebitda_multiple
    pv_tv_exit = tv_exit / ((1.0 + wacc) ** horizon)
    ev_exit = pv_fcff_sum + pv_tv_exit

    # Múltiplo EV/EBITDA implícito pelo Gordon no Ano 5 (verificação de sanidade)
    implied_exit_multiple_gordon = tv_gordon / last_yr["ebitda"]
    # Crescimento perpétuo implícito pelo Múltiplo de Saída
    # tv_exit = fcff_6 / (wacc - g_impl) -> aproximação direta com fcff_6 fixo
    implied_g_from_exit = wacc - (fcff_6 / max(tv_exit, 1e-6))

    # --- Ponte EV -> Equity Value -> Preço por Ação ---
    net_bridge = (
        company.cash_and_equivalents
        - company.total_debt
        - company.minority_interest
        - company.debt_like_items
    )

    equity_gordon = max(0.0, ev_gordon + net_bridge)
    equity_exit = max(0.0, ev_exit + net_bridge)

    price_gordon = equity_gordon / company.shares_outstanding
    price_exit = equity_exit / company.shares_outstanding
    price_blended = 0.5 * (price_gordon + price_exit)

    upside_gordon = (price_gordon / company.share_price_market) - 1.0
    upside_exit = (price_exit / company.share_price_market) - 1.0
    margin_of_safety_gordon = (price_gordon - company.share_price_market) / max(
        price_gordon, 1e-6
    )

    return {
        "wacc_report": wacc_report,
        "wacc_used": wacc,
        "g_used": g_term,
        "rr_terminal": rr_terminal,
        "projections": projections,
        "pv_fcff_sum": pv_fcff_sum,
        "fcff_6": fcff_6,
        "tv_gordon": tv_gordon,
        "pv_tv_gordon": pv_tv_gordon,
        "tv_weight_gordon": tv_weight_gordon,
        "ev_gordon": ev_gordon,
        "tv_exit": tv_exit,
        "pv_tv_exit": pv_tv_exit,
        "ev_exit": ev_exit,
        "implied_exit_multiple_gordon": implied_exit_multiple_gordon,
        "implied_g_from_exit": implied_g_from_exit,
        "net_bridge": net_bridge,
        "equity_gordon": equity_gordon,
        "equity_exit": equity_exit,
        "price_gordon": price_gordon,
        "price_exit": price_exit,
        "price_blended": price_blended,
        "upside_gordon": upside_gordon,
        "upside_exit": upside_exit,
        "margin_of_safety_gordon": margin_of_safety_gordon,
    }


# =============================================================================
# 5. MATRIZ DE SENSIBILIDADE 2D (WACC vs. CRESCIMENTO PERPÉTUO g)
# =============================================================================


def build_sensitivity_matrix(
    company: CompanyFinancials,
    base_wacc: float,
    base_g: float,
    wacc_steps: Tuple[float, ...] = (-0.010, -0.005, 0.0, 0.005, 0.010),
    g_steps: Tuple[float, ...] = (-0.010, -0.005, 0.0, 0.005, 0.010),
) -> Dict[str, Any]:
    """Constrói grade 2D de Preço-Alvo (Gordon) variando WACC e g."""
    wacc_vals = [base_wacc + dw for dw in wacc_steps]
    g_vals = [base_g + dg for dg in g_steps]
    grid: List[List[float]] = []

    for w in wacc_vals:
        row: List[float] = []
        for g in g_vals:
            if w <= g + 0.005:
                row.append(float("nan"))
            else:
                res = run_dcf_valuation(company, wacc_override=w, g_override=g)
                row.append(res["price_gordon"])
        grid.append(row)

    return {"wacc_vals": wacc_vals, "g_vals": g_vals, "grid": grid}


# =============================================================================
# 6. SIMULAÇÃO DE MONTE CARLO (5.000+ ITERAÇÕES)
# =============================================================================


def _percentile(sorted_vals: List[float], pct: float) -> float:
    """Calcula percentil com interpolação linear (compatível com stdlib)."""
    if not sorted_vals:
        return 0.0
    k = (len(sorted_vals) - 1) * (pct / 100.0)
    f = math.floor(k)
    c = math.ceil(k)
    if f == c:
        return sorted_vals[int(k)]
    return sorted_vals[f] + (k - f) * (sorted_vals[c] - sorted_vals[f])


def run_monte_carlo_dcf(
    company: CompanyFinancials,
    base_wacc: float,
    n_sims: int = 10000,
    seed: int = 42,
) -> Dict[str, Any]:
    """
    Executa Simulação de Monte Carlo sobre os 4 direcionadores críticos de valor:
      1. Choque no Crescimento de Receita (Normal: média 0%, dp 2,2% a.a.)
      2. Choque na Margem EBIT (Normal: média 0%, dp 1,6% — correlacionada +0,35 com crescimento)
      3. WACC (Triangular / Normal truncada: média base_wacc, dp 0,85%)
      4. Taxa de Reinvestimento / Capex (Normal: média 0%, dp 0,9% da receita)
      5. Crescimento Perpétuo g (Triangular: [g-1,0%, g, g+0,8%])

    Utiliza vetorização NumPy quando disponível ou motor puro Python determinístico.
    """
    horizon = len(company.revenue_growth_path)
    base_growths = company.revenue_growth_path
    net_bridge = (
        company.cash_and_equivalents
        - company.total_debt
        - company.minority_interest
        - company.debt_like_items
    )

    prices: List[float] = []

    if HAS_NUMPY and np is not None:
        rng = np.random.default_rng(seed)

        # Choques correlacionados entre crescimento e margem (alavancagem operacional)
        z_growth = rng.normal(0.0, 1.0, size=n_sims)
        z_indep = rng.normal(0.0, 1.0, size=n_sims)
        rho = 0.35
        z_margin = rho * z_growth + math.sqrt(1.0 - rho**2) * z_indep

        growth_shift = np.clip(z_growth * 0.022, -0.065, 0.065)
        margin_shift = np.clip(z_margin * 0.016, -0.050, 0.045)
        capex_shift = np.clip(rng.normal(0.0, 0.009, size=n_sims), -0.020, 0.030)
        wacc_draws = np.clip(
            rng.normal(base_wacc, 0.0085, size=n_sims),
            company.terminal_growth_g + 0.020,
            base_wacc + 0.035,
        )
        g_draws = rng.triangular(
            max(0.025, company.terminal_growth_g - 0.010),
            company.terminal_growth_g,
            min(company.terminal_growth_g + 0.008, base_wacc - 0.025),
            size=n_sims,
        )
        # Garante spread mínimo WACC - g >= 2,0%
        g_draws = np.minimum(g_draws, wacc_draws - 0.020)
        roic_term_draws = np.clip(
            rng.normal(company.terminal_roic, 0.035, size=n_sims), 0.12, 0.40
        )

        prev_rev = np.full(n_sims, company.revenue_base, dtype=np.float64)
        pv_fcff = np.zeros(n_sims, dtype=np.float64)
        nopat_last = np.zeros(n_sims, dtype=np.float64)

        for t in range(1, horizon + 1):
            g_t = np.maximum(-0.15, base_growths[t - 1] + growth_shift)
            rev_t = prev_rev * (1.0 + g_t)
            delta_rev = rev_t - prev_rev

            frac = t / horizon
            ebit_m = np.clip(
                company.ebit_margin_base
                + frac * (company.ebit_margin_target - company.ebit_margin_base)
                + margin_shift,
                0.04,
                0.45,
            )
            ebit_t = rev_t * ebit_m
            nopat_t = ebit_t * (1.0 - company.tax_rate)
            da_t = rev_t * company.da_pct_revenue
            capex_t = rev_t * np.maximum(0.015, company.capex_pct_revenue + capex_shift)
            delta_nwc_t = delta_rev * company.nwc_pct_delta_rev

            fcff_t = nopat_t + da_t - capex_t - delta_nwc_t
            pv_fcff += fcff_t / ((1.0 + wacc_draws) ** t)

            prev_rev = rev_t
            nopat_last = nopat_t

        nopat_6 = nopat_last * (1.0 + g_draws)
        rr_term = np.clip(g_draws / roic_term_draws, 0.0, 0.85)
        fcff_6 = nopat_6 * (1.0 - rr_term)
        tv = fcff_6 / (wacc_draws - g_draws)
        pv_tv = tv / ((1.0 + wacc_draws) ** horizon)

        ev = pv_fcff + pv_tv
        eq = np.maximum(0.0, ev + net_bridge)
        price_arr = eq / company.shares_outstanding
        prices = sorted(price_arr.tolist())
    else:
        # Fallback puro Python (stdlib) — 100% determinístico e sem dependências externas
        rng_py = random.Random(seed)
        rho = 0.35
        rho_comp = math.sqrt(1.0 - rho**2)
        for _ in range(n_sims):
            z_g = rng_py.gauss(0.0, 1.0)
            z_m = rho * z_g + rho_comp * rng_py.gauss(0.0, 1.0)

            g_shift = max(-0.065, min(0.065, z_g * 0.022))
            m_shift = max(-0.050, min(0.045, z_m * 0.016))
            c_shift = max(-0.020, min(0.030, rng_py.gauss(0.0, 0.009)))
            w_draw = max(
                company.terminal_growth_g + 0.020,
                min(base_wacc + 0.035, rng_py.gauss(base_wacc, 0.0085)),
            )
            g_draw = rng_py.triangular(
                max(0.025, company.terminal_growth_g - 0.010),
                min(company.terminal_growth_g + 0.008, base_wacc - 0.025),
                company.terminal_growth_g,
            )
            g_draw = min(g_draw, w_draw - 0.020)
            roic_draw = max(0.12, min(0.40, rng_py.gauss(company.terminal_roic, 0.035)))

            prev_rev = company.revenue_base
            pv_fcff = 0.0
            nopat_last = 0.0
            for t in range(1, horizon + 1):
                g_t = max(-0.15, base_growths[t - 1] + g_shift)
                rev_t = prev_rev * (1.0 + g_t)
                d_rev = rev_t - prev_rev
                frac = t / horizon
                ebit_m = max(
                    0.04,
                    min(
                        0.45,
                        company.ebit_margin_base
                        + frac * (company.ebit_margin_target - company.ebit_margin_base)
                        + m_shift,
                    ),
                )
                nopat_t = (rev_t * ebit_m) * (1.0 - company.tax_rate)
                da_t = rev_t * company.da_pct_revenue
                capex_t = rev_t * max(0.015, company.capex_pct_revenue + c_shift)
                d_nwc = d_rev * company.nwc_pct_delta_rev
                fcff_t = nopat_t + da_t - capex_t - d_nwc
                pv_fcff += fcff_t / ((1.0 + w_draw) ** t)
                prev_rev = rev_t
                nopat_last = nopat_t

            nopat_6 = nopat_last * (1.0 + g_draw)
            rr_term = min(0.85, max(0.0, g_draw / roic_draw))
            tv = (nopat_6 * (1.0 - rr_term)) / (w_draw - g_draw)
            ev = pv_fcff + tv / ((1.0 + w_draw) ** horizon)
            eq = max(0.0, ev + net_bridge)
            prices.append(eq / company.shares_outstanding)
        prices.sort()

    mkt = company.share_price_market
    mean_p = statistics.fmean(prices)
    std_p = statistics.stdev(prices)
    p5 = _percentile(prices, 5)
    p10 = _percentile(prices, 10)
    p25 = _percentile(prices, 25)
    p50 = _percentile(prices, 50)
    p75 = _percentile(prices, 75)
    p90 = _percentile(prices, 90)
    p95 = _percentile(prices, 95)

    # Margem de Segurança (Benjamin Graham): (Valor Justo - Preço) / Valor Justo > 20%
    # Equivalente a Valor Justo > Preço / 0.80 = 1.25 * Preço
    threshold_mos_20 = mkt / 0.80
    prob_upside = sum(1 for p in prices if p > mkt) / n_sims
    prob_mos_20 = sum(1 for p in prices if p > threshold_mos_20) / n_sims
    prob_downside_20 = sum(1 for p in prices if p < mkt * 0.80) / n_sims

    return {
        "n_sims": n_sims,
        "engine": "NumPy Vetorizado" if HAS_NUMPY else "Python Stdlib Determinístico",
        "mean": mean_p,
        "std": std_p,
        "cv": std_p / max(mean_p, 1e-6),
        "p5": p5,
        "p10": p10,
        "p25": p25,
        "median": p50,
        "p75": p75,
        "p90": p90,
        "p95": p95,
        "prob_upside": prob_upside,
        "prob_mos_20": prob_mos_20,
        "prob_downside_20": prob_downside_20,
        "threshold_mos_20": threshold_mos_20,
        "prices_sorted": prices,
    }


def render_ascii_histogram(
    sorted_vals: List[float],
    market_price: float,
    bins: int = 12,
    max_width: int = 36,
) -> List[str]:
    """Gera histograma ASCII limpo da distribuição de Monte Carlo (entre P2 e P98)."""
    lo = _percentile(sorted_vals, 2)
    hi = _percentile(sorted_vals, 98)
    width = (hi - lo) / bins if hi > lo else 1.0
    counts = [0] * bins
    for v in sorted_vals:
        if v < lo or v > hi:
            continue
        idx = min(bins - 1, int((v - lo) / width))
        counts[idx] += 1

    peak = max(counts) if counts else 1
    lines: List[str] = []
    for i in range(bins):
        b_lo = lo + i * width
        b_hi = b_lo + width
        bar_len = int(round((counts[i] / peak) * max_width))
        bar = "#" * bar_len
        marker = " <-- Preço de Tela" if (b_lo <= market_price < b_hi) else ""
        pct = counts[i] / len(sorted_vals)
        lines.append(f"  [{b_lo:6.2f} - {b_hi:6.2f}] | {bar:<{max_width}} ({pct:5.1%}){marker}")
    return lines


# =============================================================================
# 7. MODELO DE LEVERAGED BUYOUT (LBO - 5 ANOS COM CASH SWEEP)
# =============================================================================


def solve_irr(cash_flows: List[float]) -> float:
    """
    Calcula a Taxa Interna de Retorno (TIR / IRR) via método robusto de bisseção
    no intervalo [-0.95, 5.00]. Evita divergências de Newton-Raphson.
    """

    def npv(rate: float) -> float:
        return sum(cf / ((1.0 + rate) ** t) for t, cf in enumerate(cash_flows))

    lo, hi = -0.95, 5.00
    f_lo = npv(lo)
    for _ in range(100):
        mid = 0.5 * (lo + hi)
        f_mid = npv(mid)
        if abs(f_mid) < 1e-9:
            return mid
        if (f_lo > 0 and f_mid > 0) or (f_lo < 0 and f_mid < 0):
            lo, f_lo = mid, f_mid
        else:
            hi = mid
    return 0.5 * (lo + hi)


def run_lbo_model(lbo: LBOInputs) -> Dict[str, Any]:
    """
    Executa modelo completo de Leveraged Buyout de 5 anos:
      - Sources & Uses (Enterprise Value, Fees, Dívida Sênior, Dívida Subordinada, Sponsor Equity)
      - Cronograma operacional e serviço da dívida com Cash Sweep na dívida sênior
      - Saída no Ano 5, cálculo de MoIC, TIR (IRR) e Decomposição de Criação de Valor
    """
    entry_ev = lbo.ltm_ebitda * lbo.entry_ev_ebitda
    fees = entry_ev * lbo.transaction_fees_pct_ev
    total_uses = entry_ev + fees + lbo.min_cash_balance

    senior_init = lbo.ltm_ebitda * lbo.senior_debt_multiple
    sub_init = lbo.ltm_ebitda * lbo.subordinated_debt_multiple
    total_debt_init = senior_init + sub_init
    sponsor_equity = total_uses - total_debt_init

    senior_bal = senior_init
    sub_bal = sub_init
    cash_bal = lbo.min_cash_balance
    prev_rev = lbo.ltm_revenue

    schedule: List[Dict[str, float]] = []
    horizon = len(lbo.revenue_growth_path)
    mandatory_amort_annual = senior_init * lbo.senior_mandatory_amort_pct

    for t in range(1, horizon + 1):
        rev_t = prev_rev * (1.0 + lbo.revenue_growth_path[t - 1])
        delta_rev = rev_t - prev_rev
        ebitda_t = rev_t * lbo.ebitda_margin_path[t - 1]
        da_t = rev_t * lbo.da_pct_revenue
        ebit_t = ebitda_t - da_t

        # Juros calculados sobre o saldo inicial da dívida no período (evita circularidade)
        interest_senior = senior_bal * lbo.senior_interest_rate
        interest_sub = sub_bal * lbo.subordinated_interest_rate
        total_interest = interest_senior + interest_sub

        ebt_t = ebit_t - total_interest
        taxes_t = max(0.0, ebt_t * lbo.tax_rate)
        net_income_t = ebt_t - taxes_t

        capex_t = rev_t * lbo.capex_pct_revenue
        delta_nwc_t = delta_rev * lbo.nwc_pct_delta_rev

        # Fluxo de Caixa Disponível para Serviço da Dívida (CFADS)
        cfads = net_income_t + da_t - capex_t - delta_nwc_t

        # 1. Amortização obrigatória da dívida sênior
        mand_amort = min(senior_bal, mandatory_amort_annual)
        senior_after_mand = senior_bal - mand_amort

        # 2. Cash Sweep opcional sobre o excesso de CFADS (pré-pagamento da dívida sênior)
        excess_cash = cfads - mand_amort
        if excess_cash > 0.0:
            optional_sweep = min(senior_after_mand, excess_cash * lbo.cash_sweep_pct)
            senior_end = senior_after_mand - optional_sweep
            cash_end = cash_bal + (excess_cash - optional_sweep)
        else:
            # Déficit coberto por caixa acumulado ou linha rotativa (aqui reduz caixa/aumenta dívida sênior)
            optional_sweep = 0.0
            shortfall = -excess_cash
            draw_cash = min(max(0.0, cash_bal - lbo.min_cash_balance), shortfall)
            cash_end = cash_bal - draw_cash
            senior_end = senior_after_mand + (shortfall - draw_cash)

        total_debt_end = senior_end + sub_bal
        net_debt_end = total_debt_end - cash_end
        leverage_end = net_debt_end / ebitda_t

        schedule.append(
            {
                "year": float(t),
                "revenue": rev_t,
                "ebitda": ebitda_t,
                "ebit": ebit_t,
                "interest": total_interest,
                "taxes": taxes_t,
                "cfads": cfads,
                "mand_amort": mand_amort,
                "cash_sweep": optional_sweep,
                "senior_end": senior_end,
                "sub_end": sub_bal,
                "cash_end": cash_end,
                "net_debt_end": net_debt_end,
                "net_debt_ebitda": leverage_end,
            }
        )

        senior_bal = senior_end
        cash_bal = cash_end
        prev_rev = rev_t

    final_yr = schedule[-1]
    exit_ev = final_yr["ebitda"] * lbo.exit_ev_ebitda
    exit_net_debt = final_yr["net_debt_end"]
    exit_equity = max(0.0, exit_ev - exit_net_debt)

    moic = exit_equity / sponsor_equity
    irr = solve_irr([-sponsor_equity, 0.0, 0.0, 0.0, 0.0, exit_equity])

    # Decomposição da Criação de Valor do Sponsor Equity (Ponte de Atribuição):
    # Total Gain = Exit Equity - Entry Equity
    # 1. Crescimento de EBITDA: (EBITDA_5 - EBITDA_0) * Múltiplo_Entrada
    # 2. Expansão de Múltiplo: (Múltiplo_Saída - Múltiplo_Entrada) * EBITDA_5
    # 3. Desalavancagem / Geração de Caixa: (Dívida_Líquida_0 - Dívida_Líquida_5) - Fees
    entry_net_debt = total_debt_init - lbo.min_cash_balance
    ebitda_growth_contrib = (final_yr["ebitda"] - lbo.ltm_ebitda) * lbo.entry_ev_ebitda
    multiple_exp_contrib = (lbo.exit_ev_ebitda - lbo.entry_ev_ebitda) * final_yr["ebitda"]
    deleveraging_contrib = (entry_net_debt - exit_net_debt) - fees
    total_equity_gain = exit_equity - sponsor_equity

    return {
        "entry_ev": entry_ev,
        "fees": fees,
        "total_uses": total_uses,
        "senior_init": senior_init,
        "sub_init": sub_init,
        "total_debt_init": total_debt_init,
        "sponsor_equity": sponsor_equity,
        "equity_pct": sponsor_equity / total_uses,
        "debt_pct": total_debt_init / total_uses,
        "schedule": schedule,
        "exit_ev": exit_ev,
        "exit_net_debt": exit_net_debt,
        "exit_equity": exit_equity,
        "moic": moic,
        "irr": irr,
        "total_equity_gain": total_equity_gain,
        "ebitda_growth_contrib": ebitda_growth_contrib,
        "multiple_exp_contrib": multiple_exp_contrib,
        "deleveraging_contrib": deleveraging_contrib,
    }


# =============================================================================
# 8. ALOCAÇÃO DE CAPITAL MULTI-UNIDADE (ROIC vs. WACC DIVISIONAL & CAPEX)
# =============================================================================


def _evaluate_expansion_npv(
    capex_amount: float,
    incremental_roic: float,
    wacc_div: float,
    horizon_years: int,
) -> Tuple[float, float]:
    """
    Avalia o VPL e o Índice de Lucratividade (IL) de um pacote de Capex de expansão
    assumindo que o capital investido gera NOPAT incremental constante
    (capex * incremental_roic) por `horizon_years` e recupera valor residual
    econômico igual ao capital investido no fim do horizonte (base de manutenção).
    Algebricamente, com valor residual = I:
        VPL = I * (ROIC_inc - WACC_div) * FVA(WACC_div, n)
    onde FVA = [1 - (1 + WACC_div)^(-n)] / WACC_div.
    Note a elegância: VPL > 0 <=> ROIC_inc > WACC_div!
    """
    if capex_amount <= 0.0:
        return 0.0, 1.0
    fva = (1.0 - (1.0 + wacc_div) ** (-horizon_years)) / wacc_div
    npv = capex_amount * (incremental_roic - wacc_div) * fva
    pi = 1.0 + (npv / capex_amount)
    return npv, pi


def run_multi_unit_capital_allocation(
    units: List[BusinessUnit],
    board_capex_budget: float,
    growth_hurdle: float = 0.10,
) -> Dict[str, Any]:
    """
    Executa diagnóstico de portfólio divisional e alocação ótima de Capex:
      1. Calcula ROIC, Spread (ROIC - WACC_div) e EVA anual de cada unidade.
      2. Classifica cada unidade na Matriz ROIC x Crescimento (4 quadrantes).
      3. Aloca o orçamento restrito do Conselho (board_capex_budget):
         - Passo A: garante Capex mínimo de manutenção/HSE de todas as unidades.
         - Passo B: ranqueia os pacotes de Capex de expansão por Índice de
           Lucratividade (IL) usando o WACC DIVISIONAL, bloqueando projetos
           destruidores de valor (IL < 1,0 / ROIC_inc < WACC_div).
         - Passo C: compara o VPL total criado pela alocação disciplinada vs.
           uma alocação ingênua proporcional ("peanut-butter allocation").
    """
    unit_reports: List[Dict[str, Any]] = []
    total_ic = 0.0
    total_nopat = 0.0
    total_eva = 0.0
    total_requested = 0.0
    total_maint = 0.0

    for u in units:
        roic = u.nopat / u.invested_capital
        spread = roic - u.wacc_divisional
        eva = spread * u.invested_capital
        expansion_req = max(0.0, u.capex_requested - u.capex_maintenance_min)
        npv_exp_req, pi_exp = _evaluate_expansion_npv(
            expansion_req, u.incremental_roic, u.wacc_divisional, u.project_horizon_years
        )

        if spread > 0.0 and u.expected_growth >= growth_hurdle:
            quadrant = "ESTRELA (Compounder)"
            mandate = "Prioridade máxima de Capex e M&A bolt-on"
        elif spread > 0.0:
            quadrant = "GERADORA DE CAIXA (Cash Cow)"
            mandate = "Capex seletivo; drenar caixa para Estrelas/Payout"
        elif u.expected_growth >= growth_hurdle:
            quadrant = "DILEMA (Turnaround)"
            mandate = "CONGELAR expansão; corrigir ROIC ou desinvestir"
        else:
            quadrant = "CARVE-OUT / DESINVESTIMENTO"
            mandate = "Apenas manutenção mínima; preparar venda/spin-off"

        total_ic += u.invested_capital
        total_nopat += u.nopat
        total_eva += eva
        total_requested += u.capex_requested
        total_maint += u.capex_maintenance_min

        unit_reports.append(
            {
                "unit": u,
                "roic": roic,
                "wacc_div": u.wacc_divisional,
                "spread": spread,
                "eva": eva,
                "quadrant": quadrant,
                "mandate": mandate,
                "expansion_requested": expansion_req,
                "pi_expansion": pi_exp,
                "npv_expansion_requested": npv_exp_req,
                "capex_approved": u.capex_maintenance_min,
                "expansion_approved": 0.0,
                "npv_expansion_approved": 0.0,
            }
        )

    # Alocação Disciplinada (Stage-Gate + Ranking por IL com bloqueio de IL <= 1,0)
    remaining_budget = max(0.0, board_capex_budget - total_maint)
    ranked_indices = sorted(
        range(len(unit_reports)),
        key=lambda idx: unit_reports[idx]["pi_expansion"],
        reverse=True,
    )

    for idx in ranked_indices:
        rep = unit_reports[idx]
        if rep["pi_expansion"] <= 1.0 or remaining_budget <= 0.0:
            continue
        alloc = min(rep["expansion_requested"], remaining_budget)
        u = rep["unit"]
        npv_alloc, _ = _evaluate_expansion_npv(
            alloc, u.incremental_roic, u.wacc_divisional, u.project_horizon_years
        )
        rep["expansion_approved"] = alloc
        rep["capex_approved"] = u.capex_maintenance_min + alloc
        rep["npv_expansion_approved"] = npv_alloc
        remaining_budget -= alloc

    total_capex_approved = sum(r["capex_approved"] for r in unit_reports)
    total_npv_disciplined = sum(r["npv_expansion_approved"] for r in unit_reports)

    # Comparação com Alocação Ingênua Proporcional ("Peanut-Butter Allocation")
    # Distribui o orçamento proporcionalmente ao pedido de cada diretoria sem filtro ROIC > WACC
    scale = min(1.0, board_capex_budget / max(total_requested, 1e-6))
    total_npv_naive = 0.0
    for rep in unit_reports:
        u = rep["unit"]
        naive_capex = u.capex_requested * scale
        naive_exp = max(0.0, naive_capex - u.capex_maintenance_min)
        npv_naive, _ = _evaluate_expansion_npv(
            naive_exp, u.incremental_roic, u.wacc_divisional, u.project_horizon_years
        )
        total_npv_naive += npv_naive

    consolidated_roic = total_nopat / max(total_ic, 1e-6)
    weighted_wacc = sum(
        r["wacc_div"] * r["unit"].invested_capital for r in unit_reports
    ) / max(total_ic, 1e-6)

    return {
        "units": unit_reports,
        "total_ic": total_ic,
        "total_nopat": total_nopat,
        "consolidated_roic": consolidated_roic,
        "weighted_wacc": weighted_wacc,
        "total_eva": total_eva,
        "board_capex_budget": board_capex_budget,
        "total_requested": total_requested,
        "total_capex_approved": total_capex_approved,
        "unallocated_cash_for_payout": max(0.0, board_capex_budget - total_capex_approved),
        "total_npv_disciplined": total_npv_disciplined,
        "total_npv_naive": total_npv_naive,
        "governance_value_alpha": total_npv_disciplined - total_npv_naive,
    }


# =============================================================================
# 9. AVALIAÇÃO DE EARN-OUT (PAGAMENTO CONTINGENTE M&A — IFRS 3) VIA MONTE CARLO
# =============================================================================


def run_earnout_monte_carlo(
    earnout: EarnoutInputs,
    n_sims: int = 10000,
    seed: int = 42,
) -> Dict[str, Any]:
    """
    Precifica o Valor Justo (IFRS 3) de um Earn-out estruturado como trava de alta
    (Bull Call Spread) sobre o EBITDA futuro X_T:
        Payoff(X_T) = min(P_max, alpha * max(X_T - K1, 0))

    Metodologia de Fronteira (Opções Reais / Risco Neutro para Variáveis Não Negociadas):
      - O EBITDA segue um Movimento Geométrico Browniano (GBM):
          X_T = X_0 * exp((mu_RN - 0.5 * sigma^2) * T + sigma * sqrt(T) * Z)
        onde mu_RN = mu_real - lambda_EBITDA * sigma é o drift ajustado ao risco
        sistemático do EBITDA (equivalente certo de Hull/Damodaran).
      - Cada payoff simulado é descontado à taxa livre de risco mais o spread
        de crédito do comprador (r_disc = r_f + s_comprador), refletindo risco
        de contraparte da obrigação contingente.
      - Compara o resultado com a avaliação determinística ingênua (plugando
        E[X_T] diretamente no payoff e descontando pelo WACC), expondo o viés
        da não linearidade (Desigualdade de Jensen).
    """
    T = float(earnout.maturity_years)
    sigma = earnout.ebitda_volatility
    # Drift contínuo equivalente no mundo real e no mundo ajustado ao risco
    mu_real = math.log(1.0 + earnout.expected_cagr_real_world)
    risk_drift_adj = earnout.ebitda_risk_premium_lambda * sigma
    mu_rn = mu_real - risk_drift_adj

    # Taxa de desconto para o passivo contingente (taxa livre de risco + spread do comprador)
    discount_rate = earnout.risk_free_rate + earnout.buyer_credit_spread
    discount_factor = 1.0 / ((1.0 + discount_rate) ** T)

    ebitda_draws: List[float]
    payout_draws: List[float]

    if HAS_NUMPY and np is not None:
        rng = np.random.default_rng(seed + 101)
        z = rng.normal(0.0, 1.0, size=n_sims)
        ebitda_arr = earnout.ebitda_base * np.exp(
            (mu_rn - 0.5 * sigma**2) * T + sigma * math.sqrt(T) * z
        )
        raw_payout = earnout.multiple_above_threshold * np.maximum(
            ebitda_arr - earnout.threshold_ebitda, 0.0
        )
        payout_arr = np.minimum(earnout.max_payout_cap, raw_payout)
        ebitda_draws = ebitda_arr.tolist()
        payout_draws = sorted(payout_arr.tolist())
    else:
        rng_py = random.Random(seed + 101)
        ebitda_draws = []
        payout_draws = []
        drift_term = (mu_rn - 0.5 * sigma**2) * T
        vol_term = sigma * math.sqrt(T)
        for _ in range(n_sims):
            z_val = rng_py.gauss(0.0, 1.0)
            eb_t = earnout.ebitda_base * math.exp(drift_term + vol_term * z_val)
            pay = min(
                earnout.max_payout_cap,
                earnout.multiple_above_threshold * max(0.0, eb_t - earnout.threshold_ebitda),
            )
            ebitda_draws.append(eb_t)
            payout_draws.append(pay)
        payout_draws.sort()

    expected_nominal_payout_rn = statistics.fmean(payout_draws)
    fair_value_ifrs3 = expected_nominal_payout_rn * discount_factor

    prob_zero = sum(1 for p in payout_draws if p <= 1e-9) / n_sims
    prob_cap = sum(1 for p in payout_draws if p >= earnout.max_payout_cap - 1e-9) / n_sims
    prob_partial = max(0.0, 1.0 - prob_zero - prob_cap)

    # Avaliação Determinística Ingênua (erro comum em planilhas: usa E[EBITDA_T] no payoff e desconta a WACC)
    expected_ebitda_real = earnout.ebitda_base * ((1.0 + earnout.expected_cagr_real_world) ** T)
    naive_nominal_payout = min(
        earnout.max_payout_cap,
        earnout.multiple_above_threshold * max(0.0, expected_ebitda_real - earnout.threshold_ebitda),
    )
    naive_pv_wacc = naive_nominal_payout / ((1.0 + earnout.wacc_target) ** T)

    total_economic_price = earnout.upfront_price + fair_value_ifrs3
    implied_multiple_total = total_economic_price / earnout.ebitda_base
    implied_multiple_upfront = earnout.upfront_price / earnout.ebitda_base

    return {
        "n_sims": n_sims,
        "mu_real_cont": mu_real,
        "mu_rn_cont": mu_rn,
        "discount_rate": discount_rate,
        "expected_ebitda_real": expected_ebitda_real,
        "mean_ebitda_rn": statistics.fmean(ebitda_draws),
        "expected_nominal_payout_rn": expected_nominal_payout_rn,
        "fair_value_ifrs3": fair_value_ifrs3,
        "naive_nominal_payout": naive_nominal_payout,
        "naive_pv_wacc": naive_pv_wacc,
        "jensen_valuation_gap": fair_value_ifrs3 - naive_pv_wacc,
        "p10_payout": _percentile(payout_draws, 10),
        "p50_payout": _percentile(payout_draws, 50),
        "p90_payout": _percentile(payout_draws, 90),
        "prob_zero": prob_zero,
        "prob_partial": prob_partial,
        "prob_cap": prob_cap,
        "total_economic_price": total_economic_price,
        "implied_multiple_upfront": implied_multiple_upfront,
        "implied_multiple_total": implied_multiple_total,
    }


# =============================================================================
# 10. RELATÓRIO EXECUTIVO FORMATADO NO TERMINAL
# =============================================================================


def print_executive_report(
    company: CompanyFinancials,
    data_source_note: str,
    dcf: Dict[str, Any],
    sens: Dict[str, Any],
    mc: Dict[str, Any],
    lbo_inputs: LBOInputs,
    lbo: Dict[str, Any],
    cap_alloc: Dict[str, Any],
    earnout_inputs: EarnoutInputs,
    earnout_res: Dict[str, Any],
) -> None:
    """Imprime relatório analítico completo no terminal."""
    c = company.currency
    sep = "=" * 86
    sub = "-" * 86

    print(sep)
    print("  BÍBLIA INTEGRADA DE ECONOMIA, FINANÇAS E INTELIGÊNCIA DECISÓRIA — CAPÍTULO 4")
    print("  MOTOR DE VALUATION DCF, WACC DINÂMICO, MONTE CARLO E MODELAGEM DE LBO")
    print(sep)
    print(f"  Ativo Analisado : {company.name} ({company.ticker})")
    print(f"  Fonte de Dados  : {data_source_note}")
    print(f"  Preço de Tela   : {c} {company.share_price_market:,.2f}  |  Ações: {company.shares_outstanding:,.1f} mi")
    print(f"  Market Cap      : {c} {company.share_price_market * company.shares_outstanding:,.1f} mi")
    print(sep)

    # --- SEÇÃO 1: WACC DINÂMICO ---
    w = dcf["wacc_report"]
    print("\n[1] CUSTO MÉDIO PONDERADO DE CAPITAL (WACC) — HAMADA & RATING SINTÉTICO")
    print(sub)
    print(f"  Beta Desalavancado (Setor) : {w['beta_unlevered']:.3f}")
    print(f"  Índice D/E (Mercado)       : {w['d_to_e']:.2%}  (wE = {w['weight_equity']:.2%} | wD = {w['weight_debt']:.2%})")
    print(f"  Beta Alavancado (Hamada)   : {w['beta_levered']:.3f}")
    print(f"  Custo do Equity (Ke)       : {w['cost_of_equity']:.2%}  (Rf={company.wacc_inputs.risk_free_rate:.2%}, ERP={company.wacc_inputs.equity_risk_premium:.2%}, lambda*CRP={w['effective_crp']:.2%})")
    print(f"  Cobertura de Juros (ICR)   : {w['icr']:.1f}x  -> Rating Sintético: {w['synthetic_rating']} (Spread: {w['default_spread']:.2%})")
    print(f"  Custo da Dívida Pré-IR (Kd): {w['kd_pre_tax']:.2%}  |  Após IR Kd(1-T): {w['kd_after_tax']:.2%}")
    print(f"  >>> WACC NOMINAL ESTIMADO  : {w['wacc']:.2%} <<<")

    # --- SEÇÃO 2: PROJEÇÃO FCFF 5 ANOS ---
    print("\n[2] PROJEÇÃO EXPLÍCITA DE FLUXO DE CAIXA LIVRE PARA A FIRMA (FCFF — 5 ANOS)")
    print(sub)
    header = (
        f"  {'Ano':>3} | {'Cresc.':>7} | {'Receita':>10} | {'Mg.EBIT':>7} | "
        f"{'NOPAT':>9} | {'Capex':>8} | {'dNWC':>8} | {'FCFF':>9} | {'VP(FCFF)':>9}"
    )
    print(header)
    print("  " + "-" * 82)
    for row in dcf["projections"]:
        print(
            f"  {int(row['year']):>3} | {row['growth']:>6.1%} | {row['revenue']:>10,.1f} | "
            f"{row['ebit_margin']:>6.1%} | {row['nopat']:>9,.1f} | {row['capex']:>8,.1f} | "
            f"{row['delta_nwc']:>8,.1f} | {row['fcff']:>9,.1f} | {row['pv_fcff']:>9,.1f}"
        )

    # --- SEÇÃO 3: VALOR TERMINAL E PONTE EV -> EQUITY ---
    print("\n[3] VALOR TERMINAL E PONTE ENTERPRISE VALUE -> EQUITY VALUE -> PREÇO-ALVO")
    print(sub)
    print(f"  VP dos FCFFs Explícitos (Anos 1-5)        : {c} {dcf['pv_fcff_sum']:>12,.1f} mi")
    print(f"  Taxa de Reinvestimento Terminal (g/ROIC)  : {dcf['rr_terminal']:.2%}  (g={dcf['g_used']:.2%}, ROIC_term={company.terminal_roic:.1%})")
    print(f"  FCFF Ano 6 (Perpetuidade Disciplinada)    : {c} {dcf['fcff_6']:>12,.1f} mi")
    print(f"  Valor Terminal (Gordon) / VP(TV)          : {c} {dcf['tv_gordon']:>12,.1f} mi  | VP: {c} {dcf['pv_tv_gordon']:>11,.1f} mi ({dcf['tv_weight_gordon']:.1%} do EV)")
    print(f"  Valor Terminal (Exit {company.exit_ev_ebitda_multiple:.1f}x) / VP(TV)   : {c} {dcf['tv_exit']:>12,.1f} mi  | VP: {c} {dcf['pv_tv_exit']:>11,.1f} mi")
    print(f"  Sanity Check -> Múltiplo Implícito Gordon : {dcf['implied_exit_multiple_gordon']:.2f}x EV/EBITDA  |  g Implícito Exit: {dcf['implied_g_from_exit']:.2%}")
    print("  " + "-" * 82)
    print(f"  Enterprise Value (Gordon)                 : {c} {dcf['ev_gordon']:>12,.1f} mi")
    print(f"  (+) Caixa e Equivalentes                  : {c} {company.cash_and_equivalents:>12,.1f} mi")
    print(f"  (-) Dívida Bruta Total                    : {c} {-company.total_debt:>12,.1f} mi")
    print(f"  (-) Participação de Não Controladores     : {c} {-company.minority_interest:>12,.1f} mi")
    print(f"  (-) Passivos Semelhantes à Dívida         : {c} {-company.debt_like_items:>12,.1f} mi")
    print(f"  (=) Equity Value (Gordon)                 : {c} {dcf['equity_gordon']:>12,.1f} mi")
    print("  " + "-" * 82)
    print(f"  PREÇO-ALVO (Gordon)    : {c} {dcf['price_gordon']:>7.2f}  (Upside: {dcf['upside_gordon']:+6.1%} | Margem Seg.: {dcf['margin_of_safety_gordon']:+6.1%})")
    print(f"  PREÇO-ALVO (Exit Mult.): {c} {dcf['price_exit']:>7.2f}  (Upside: {dcf['upside_exit']:+6.1%})")
    print(f"  PREÇO-ALVO (Blended)   : {c} {dcf['price_blended']:>7.2f}")

    # --- SEÇÃO 4: MATRIZ DE SENSIBILIDADE 2D ---
    print("\n[4] MATRIZ DE SENSIBILIDADE 2D — PREÇO-ALVO GORDON (WACC vs. g)")
    print(sub)
    g_header = "  WACC \\ g   |" + "".join(f" {g:>9.2%} |" for g in sens["g_vals"])
    print(g_header)
    print("  " + "-" * (12 + 12 * len(sens["g_vals"])))
    for i, w_val in enumerate(sens["wacc_vals"]):
        row_str = f"  {w_val:>9.2%}  |"
        for j, price_val in enumerate(sens["grid"][i]):
            is_center = i == len(sens["wacc_vals"]) // 2 and j == len(sens["g_vals"]) // 2
            cell = f"[{price_val:6.2f}]" if is_center else f" {price_val:6.2f} "
            row_str += f" {cell:>9} |"
        print(row_str)

    # --- SEÇÃO 5: SIMULAÇÃO DE MONTE CARLO ---
    print(f"\n[5] SIMULAÇÃO DE MONTE CARLO ({mc['n_sims']:,} ITERAÇÕES — {mc['engine']})")
    print(sub)
    print(f"  Média              : {c} {mc['mean']:>7.2f}   |  Desvio-Padrão : {c} {mc['std']:>6.2f} (CV: {mc['cv']:.1%})")
    print(f"  Percentil 10 (P10) : {c} {mc['p10']:>7.2f}   |  Mediana (P50) : {c} {mc['median']:>7.2f}")
    print(f"  Percentil 90 (P90) : {c} {mc['p90']:>7.2f}   |  Intervalo P5-P95: [{c} {mc['p5']:.2f}, {c} {mc['p95']:.2f}]")
    print(f"  Prob(Valor > Preço de Tela {c} {company.share_price_market:.2f})        : {mc['prob_upside']:>6.1%}")
    print(f"  Prob(Margem de Segurança > 20%, V > {c} {mc['threshold_mos_20']:.2f}) : {mc['prob_mos_20']:>6.1%}")
    print(f"  Prob(Perda Intrínseca > 20%, V < {c} {company.share_price_market * 0.80:.2f})   : {mc['prob_downside_20']:>6.1%}")
    print("\n  Distribuição do Preço Justo por Ação (Histograma P2-P98):")
    for line in render_ascii_histogram(mc["prices_sorted"], company.share_price_market):
        print(line)

    # --- SEÇÃO 6: MODELO DE LEVERAGED BUYOUT (LBO) ---
    lc = lbo_inputs.currency
    print(f"\n[6] MODELO DE LEVERAGED BUYOUT (LBO — 5 ANOS): {lbo_inputs.target_name}")
    print(sub)
    print("  SOURCES & USES (em milhões):")
    print(
        f"    EV Entrada ({lbo_inputs.entry_ev_ebitda:.1f}x EBITDA) : {lc} {lbo['entry_ev']:>8,.1f}  |  "
        f"Dívida Sênior ({lbo_inputs.senior_debt_multiple:.1f}x) : {lc} {lbo['senior_init']:>8,.1f}"
    )
    print(
        f"    Fees de Transação      : {lc} {lbo['fees']:>8,.1f}  |  "
        f"Dívida Subord. ({lbo_inputs.subordinated_debt_multiple:.1f}x): {lc} {lbo['sub_init']:>8,.1f}"
    )
    print(
        f"    Caixa Mínimo           : {lc} {lbo_inputs.min_cash_balance:>8,.1f}  |  "
        f"Sponsor Equity ({lbo['equity_pct']:.1%}): {lc} {lbo['sponsor_equity']:>8,.1f}"
    )
    print(
        f"    TOTAL USES             : {lc} {lbo['total_uses']:>8,.1f}  |  "
        f"TOTAL SOURCES        : {lc} {lbo['total_uses']:>8,.1f}"
    )
    print("\n  CRONOGRAMA DE DESALAVANCAGEM COM CASH SWEEP:")
    print(
        f"  {'Ano':>3} | {'Receita':>8} | {'EBITDA':>7} | {'Juros':>7} | {'CFADS':>7} | "
        f"{'Amort+Swp':>9} | {'Dív.Sên.':>8} | {'Dív.Líq.':>8} | {'DL/EBITDA':>9}"
    )
    print("  " + "-" * 82)
    for row in lbo["schedule"]:
        total_repay = row["mand_amort"] + row["cash_sweep"]
        print(
            f"  {int(row['year']):>3} | {row['revenue']:>8,.1f} | {row['ebitda']:>7,.1f} | "
            f"{row['interest']:>7,.1f} | {row['cfads']:>7,.1f} | {total_repay:>9,.1f} | "
            f"{row['senior_end']:>8,.1f} | {row['net_debt_end']:>8,.1f} | {row['net_debt_ebitda']:>8.2f}x"
        )

    gain = max(lbo["total_equity_gain"], 1e-6)
    print("\n  RETORNOS DO PATROCINADOR (PRIVATE EQUITY) E ATRIBUIÇÃO DE VALOR:")
    print(f"    EV Saída ({lbo_inputs.exit_ev_ebitda:.1f}x EBITDA Ano 5) : {lc} {lbo['exit_ev']:>9,.1f} mi")
    print(f"    (-) Dívida Líquida na Saída   : {lc} {-lbo['exit_net_debt']:>9,.1f} mi")
    print(f"    (=) Equity Proceeds (Ano 5)   : {lc} {lbo['exit_equity']:>9,.1f} mi  (vs. {lc} {lbo['sponsor_equity']:,.1f} mi investidos)")
    print(f"    >>> MoIC (Multiple on Invested Capital) : {lbo['moic']:.2f}x   |   TIR (IRR): {lbo['irr']:.2%} a.a. <<<")
    print("    Decomposição do Ganho de Equity:")
    print(f"      - Crescimento de EBITDA     : {lc} {lbo['ebitda_growth_contrib']:>8,.1f} mi ({lbo['ebitda_growth_contrib']/gain:6.1%})")
    print(f"      - Desalavancagem / Caixa    : {lc} {lbo['deleveraging_contrib']:>8,.1f} mi ({lbo['deleveraging_contrib']/gain:6.1%})")
    print(f"      - Expansão de Múltiplo      : {lc} {lbo['multiple_exp_contrib']:>8,.1f} mi ({lbo['multiple_exp_contrib']/gain:6.1%})")

    # --- SEÇÃO 7: ALOCAÇÃO DE CAPITAL MULTI-UNIDADE (ROIC vs. WACC DIVISIONAL) ---
    print("\n[7] ALOCAÇÃO DE CAPITAL MULTI-UNIDADE (MATRIZ ROIC x WACC & ORÇAMENTO DE CAPEX)")
    print(sub)
    print(
        f"  {'Divisão':<30} | {'ROIC':>6} | {'WACC':>6} | {'EVA (mi)':>9} | "
        f"{'Ped.':>6} | {'Aprov.':>6} | {'IL Exp.':>7} | {'Quadrante'}"
    )
    print("  " + "-" * 108)
    for rep in cap_alloc["units"]:
        u = rep["unit"]
        print(
            f"  {u.code + ' ' + u.name[:24]:<30} | {rep['roic']:>5.1%} | {rep['wacc_div']:>5.1%} | "
            f"{rep['eva']:>+9,.1f} | {u.capex_requested:>6,.0f} | {rep['capex_approved']:>6,.0f} | "
            f"{rep['pi_expansion']:>6.2f}x | {rep['quadrant']}"
        )
    print("  " + "-" * 108)
    print(
        f"  Consolidado: Capital Investido = {c} {cap_alloc['total_ic']:,.1f} mi | "
        f"ROIC = {cap_alloc['consolidated_roic']:.2%} vs. WACC Pond. = {cap_alloc['weighted_wacc']:.2%} | "
        f"EVA Anual = {c} {cap_alloc['total_eva']:+,.1f} mi"
    )
    print(
        f"  Teto Capex Conselho: {c} {cap_alloc['board_capex_budget']:,.1f} mi (vs. {c} {cap_alloc['total_requested']:,.1f} mi pedidos) -> "
        f"Aprovado: {c} {cap_alloc['total_capex_approved']:,.1f} mi | Caixa p/ Payout/Recompra: {c} {cap_alloc['unallocated_cash_for_payout']:,.1f} mi"
    )
    print(
        f"  >>> VPL Alocação Disciplinada (Stage-Gate): {c} {cap_alloc['total_npv_disciplined']:+,.1f} mi  |  "
        f"VPL Alocação Ingênua Proporcional: {c} {cap_alloc['total_npv_naive']:+,.1f} mi  |  "
        f"Alpha de Governança: {c} {cap_alloc['governance_value_alpha']:+,.1f} mi <<<"
    )

    # --- SEÇÃO 8: AVALIAÇÃO DE EARN-OUT CONTINGENTE (IFRS 3) VIA MONTE CARLO ---
    ec = earnout_inputs.currency
    print(f"\n[8] AVALIAÇÃO DE EARN-OUT CONTINGENTE (M&A / IFRS 3 — MONTE CARLO): {earnout_inputs.target_name}")
    print(sub)
    print(
        f"  Estrutura: Upfront = {ec} {earnout_inputs.upfront_price:,.1f} mi ({earnout_res['implied_multiple_upfront']:.2f}x EBITDA) | "
        f"EBITDA Base = {ec} {earnout_inputs.ebitda_base:,.1f} mi | Horizonte = {earnout_inputs.maturity_years} anos"
    )
    print(
        f"  Cláusula (Bull Call Spread): Floor K1 = {ec} {earnout_inputs.threshold_ebitda:,.1f} mi | "
        f"Mult. = {earnout_inputs.multiple_above_threshold:.1f}x | Teto (Cap) = {ec} {earnout_inputs.max_payout_cap:,.1f} mi"
    )
    print(
        f"  Parâmetros Risco-Neutro: Drift Real = {earnout_res['mu_real_cont']:.2%} -> "
        f"Drift Ajustado = {earnout_res['mu_rn_cont']:.2%} | Sigma = {earnout_inputs.ebitda_volatility:.1%} | "
        f"Taxa Desconto (Rf+Spread) = {earnout_res['discount_rate']:.2%}"
    )
    print(
        f"  Probabilidades no Ano {earnout_inputs.maturity_years}: "
        f"P(Payoff = 0) = {earnout_res['prob_zero']:.1%} | "
        f"P(Parcial) = {earnout_res['prob_partial']:.1%} | "
        f"P(Teto Máx. {ec} {earnout_inputs.max_payout_cap:,.0f} mi) = {earnout_res['prob_cap']:.1%}"
    )
    print(
        f"  Distribuição Payoff Nominal (RN): P10 = {ec} {earnout_res['p10_payout']:,.1f} | "
        f"Mediana = {ec} {earnout_res['p50_payout']:,.1f} | "
        f"Média = {ec} {earnout_res['expected_nominal_payout_rn']:,.1f} | "
        f"P90 = {ec} {earnout_res['p90_payout']:,.1f} mi"
    )
    print(
        f"  >>> VALOR JUSTO PASSIVO CONTINGENTE (IFRS 3 / Monte Carlo): {ec} {earnout_res['fair_value_ifrs3']:,.1f} mi <<<"
    )
    print(
        f"      (Contraste — Avaliação Ingênua Determinística @ WACC {earnout_inputs.wacc_target:.1%}: "
        f"{ec} {earnout_res['naive_pv_wacc']:,.1f} mi | Viés de Não Linearidade/Desconto: {ec} {earnout_res['jensen_valuation_gap']:+,.1f} mi)"
    )
    print(
        f"  Preço Econômico Total (Upfront + Earn-out IFRS 3): {ec} {earnout_res['total_economic_price']:,.1f} mi "
        f"({earnout_res['implied_multiple_total']:.2f}x EBITDA LTM)"
    )
    print(sep)


# =============================================================================
# 9. PONTO DE ENTRADA (CLI)
# =============================================================================


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Motor Integrado de Valuation DCF, Monte Carlo e LBO (Capítulo 4)."
    )
    parser.add_argument(
        "--sims",
        type=int,
        default=10000,
        help="Número de iterações da Simulação de Monte Carlo (padrão: 10000).",
    )
    parser.add_argument(
        "--seed",
        type=int,
        default=42,
        help="Semente aleatória para reprodutibilidade determinística (padrão: 42).",
    )
    parser.add_argument(
        "--live",
        action="store_true",
        help="Tenta consultar cotação ao vivo via API pública (com fallback offline).",
    )
    parser.add_argument(
        "--ticker",
        type=str,
        default="ALPH3.SA",
        help="Ticker para exibição ou consulta ao vivo (ex.: WEGE3.SA).",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    company, source_note = MarketDataProvider.load_default_company(
        live=args.live, ticker=args.ticker
    )
    dcf_result = run_dcf_valuation(company)
    sens_matrix = build_sensitivity_matrix(
        company,
        base_wacc=dcf_result["wacc_used"],
        base_g=dcf_result["g_used"],
    )
    mc_result = run_monte_carlo_dcf(
        company,
        base_wacc=dcf_result["wacc_used"],
        n_sims=max(5000, args.sims),
        seed=args.seed,
    )
    lbo_inputs = MarketDataProvider.load_default_lbo()
    lbo_result = run_lbo_model(lbo_inputs)
    units, capex_budget = MarketDataProvider.load_default_business_units()
    cap_alloc_result = run_multi_unit_capital_allocation(units, capex_budget)
    earnout_inputs = MarketDataProvider.load_default_earnout()
    earnout_result = run_earnout_monte_carlo(
        earnout_inputs, n_sims=max(5000, args.sims), seed=args.seed
    )

    print_executive_report(
        company=company,
        data_source_note=source_note,
        dcf=dcf_result,
        sens=sens_matrix,
        mc=mc_result,
        lbo_inputs=lbo_inputs,
        lbo=lbo_result,
        cap_alloc=cap_alloc_result,
        earnout_inputs=earnout_inputs,
        earnout_res=earnout_result,
    )


if __name__ == "__main__":
    main()
