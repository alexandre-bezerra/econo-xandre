#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Capítulo 1 — Projeto Prático "Mãos-à-Obra"
Simulador Macroeconômico Integrado: Solow-Swan, Contabilidade do Crescimento,
Filtro de Hodrick-Prescott (HP) e Lei de Okun.

Obra: "A Bíblia Integrada da Economia, Finanças e Inteligência Decisória"

Arquitetura:
    1. Camada de Dados: suporte opcional a coleta via API pública do Banco Mundial
       (World Bank Open Data API v2) com fallback determinístico offline calibrado
       com séries históricas estilizadas (Brasil vs. Coreia do Sul, 1980-2025).
    2. Motor Solow-Swan: estado estacionário analítico, Regra de Ouro do capital,
       velocidade de convergência (meia-vida) e simulação dinâmica de choques na
       taxa de poupança (s) e na Produtividade Total dos Fatores (PTF / taxa g).
    3. Motor de Contabilidade do Crescimento: decomposição do crescimento do PIB
       real em Capital Físico (K), Trabalho/Capital Humano (hL) e Resíduo de Solow (PTF).
    4. Motor de Ciclos Reais: Filtro de Hodrick-Prescott resolvido algebricamente
       via sistema linear pentadiagonal (I + lambda * D'D) * tau = y, extração do
       hiato do produto e estimação OLS da Lei de Okun.
    5. Motor 4 (Fronteiras 2025-2026): Teorema de Hulten aplicado à IA (Acemoglu
       vs. Brynjolfsson/Aghion com Curva-J) acoplado à Transição Demográfica
       (taxa n decrescente e impacto sobre r*) + Equação de Ramsey climática
       (Debate Stern vs. Nordhaus).
    6. Relatório Executivo: impressão formatada com tabelas, mini-gráficos ASCII
       e recomendações práticas para Administrador, Investidor, Policymaker e Quant.

Requisitos:
    - Python 3.9+ (funciona com stdlib pura; utiliza NumPy automaticamente se disponível).

Uso:
    python cap01_simulador_solow_ciclos.py
    python cap01_simulador_solow_ciclos.py --online --pais BRA
"""

from __future__ import annotations

import argparse
import json
import math
import statistics
import sys
import urllib.error
import urllib.request
from dataclasses import dataclass
from typing import Dict, List, Optional, Sequence, Tuple

try:
    import numpy as np  # type: ignore

    HAS_NUMPY = True
except ImportError:
    np = None
    HAS_NUMPY = False


# =============================================================================
# 1. ESTRUTURAS DE DADOS E PARÂMETROS
# =============================================================================


@dataclass(frozen=True)
class SolowParams:
    """Parâmetros estruturais do modelo de Solow-Swan com progresso tecnológico."""

    alpha: float = 0.35        # Elasticidade do produto ao capital físico
    s: float = 0.18            # Taxa de poupança / investimento agregado (I/Y)
    delta: float = 0.05        # Taxa anual de depreciação do capital físico
    n: float = 0.010           # Taxa anual de crescimento populacional / força de trabalho
    g: float = 0.015           # Taxa anual de progresso tecnológico aumentador de trabalho
    A0: float = 1.0            # Nível inicial da eficiência tecnológica A(0)
    L0: float = 1.0            # População / força de trabalho inicial L(0)


@dataclass
class SolowSteadyState:
    """Variáveis de estado estacionário e benchmark da Regra de Ouro."""

    k_star: float              # Capital por trabalhador efetivo no estado estacionário
    y_star: float              # Produto por trabalhador efetivo no estado estacionário
    c_star: float              # Consumo por trabalhador efetivo no estado estacionário
    i_star: float              # Investimento por trabalhador efetivo no estado estacionário
    mpk_star: float            # Produto marginal do capital bruto no estado estacionário
    k_gold: float              # Capital da Regra de Ouro (maximiza consumo estacionário)
    c_gold: float              # Consumo máximo sustentável (Regra de Ouro)
    s_gold: float              # Taxa de poupança da Regra de Ouro (= alpha na Cobb-Douglas)
    lambda_conv: float         # Taxa anual de convergência linearizada
    half_life_years: float     # Meia-vida da convergência (anos)
    dynamically_efficient: bool  # True se k* <= k_gold (sem sobreacumulação de capital)


@dataclass
class SolowTrajectory:
    """Trajetória temporal simulada pelo modelo de Solow-Swan."""

    anos: List[int]
    k_eff: List[float]         # Capital por unidade de trabalho efetivo K / (A * L)
    y_eff: List[float]         # Produto por unidade de trabalho efetivo Y / (A * L)
    c_eff: List[float]         # Consumo por unidade de trabalho efetivo C / (A * L)
    y_per_capita: List[float]  # PIB per capita Y / L = A * y_eff
    c_per_capita: List[float]  # Consumo per capita C / L = A * c_eff
    g_y_pc: List[float]        # Crescimento percentual anual do PIB per capita (%)


@dataclass
class GrowthAccountingRow:
    """Resultado agregado da decomposição da Contabilidade do Crescimento."""

    pais: str
    periodo: str
    cresc_pib_aa: float        # % ao ano (log-diferença média anualizada)
    contrib_capital: float     # Pontos percentuais ao ano (alpha * dln K)
    contrib_trabalho: float    # Pontos percentuais ao ano ((1-alpha) * dln hL)
    contrib_ptf: float         # Pontos percentuais ao ano (Resíduo de Solow)
    share_ptf_pct: float       # Participação percentual da PTF no crescimento do PIB


@dataclass
class CycleAnalysisResult:
    """Saída do Filtro HP e estimação da Lei de Okun."""

    pais: str
    anos: List[int]
    log_pib: List[float]
    tendencia_hp: List[float]
    hiato_pct: List[float]
    desemprego: List[float]
    okun_intercepto: float
    okun_beta: float           # Queda em p.p. no desemprego para +1 p.p. de crescimento do PIB
    okun_r2: float
    okun_cresc_neutro: float   # Crescimento mínimo do PIB para manter desemprego constante (%)
    hiato_atual_pct: float
    regime_atual: str


@dataclass(frozen=True)
class HultenSector:
    """Setor produtivo para aplicação empírica do Teorema de Hulten (IA)."""

    nome: str
    peso_domar: float          # Receita Bruta_i / PIB (soma > 1 por insumos intermediários)
    fracao_tarefas_ia: float   # Fração de tarefas efetivamente automatizáveis em 10 anos
    economia_custo: float      # Redução percentual de custo médio nas tarefas afetadas


@dataclass
class AIDemographicsScenario:
    """Trajetória 2025-2055 combinando choque de IA na PTF e transição demográfica."""

    nome: str
    anos: List[int]
    n_path: List[float]        # Crescimento anual da força de trabalho (%)
    g_ptf_path: List[float]    # Crescimento anual da PTF / A (%)
    pib_total: List[float]     # Índice do PIB Real Total (2025 = 100)
    pib_per_worker: List[float]  # Índice do PIB por Trabalhador Y/L (2025 = 100)
    r_star_pct: List[float]    # Taxa neutra implícita de juros r* (% a.a.)
    cresc_medio_pib_30a: float
    cresc_medio_yl_30a: float
    ganho_ptf_10a_pct: float


@dataclass(frozen=True)
class RamseyClimateRow:
    """Calibração da Equação de Ramsey (r_s = rho + eta * g) para danos climáticos."""

    escola: str
    rho: float                 # Taxa pura de preferência intertemporal
    eta: float                 # Elasticidade da utilidade marginal do consumo
    g: float                   # Crescimento esperado do consumo per capita
    r_social: float            # Taxa de desconto social r_s = rho + eta * g
    vp_dano_100a_mi: float     # Valor presente hoje (R$ mi) de R$ 1.000 mi de dano em 100 anos


# =============================================================================
# 2. CAMADA DE DADOS: API WORLD BANK (ONLINE) + BENCHMARK OFFLINE DETERMINÍSTICO
# =============================================================================


def buscar_serie_world_bank(
    codigo_pais: str,
    indicador: str,
    ano_inicio: int = 1980,
    ano_fim: int = 2025,
    timeout: int = 6,
) -> Optional[Dict[int, float]]:
    """
    Consulta a API pública World Bank Open Data v2.
    Exemplos de indicadores:
        - 'NY.GDP.MKTP.KD': PIB real (US$ constantes de 2015)
        - 'SL.UEM.TOTL.ZS': Taxa de desemprego (% da força de trabalho total)
    Retorna dicionário {ano: valor} ou None em caso de indisponibilidade.
    """
    url = (
        f"https://api.worldbank.org/v2/country/{codigo_pais}/indicator/{indicador}"
        f"?date={ano_inicio}:{ano_fim}&format=json&per_page=100"
    )
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "BibliaEconomiaQuantitativa/1.0"},
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            payload = json.loads(resp.read().decode("utf-8"))
        if not isinstance(payload, list) or len(payload) < 2 or not payload[1]:
            return None
        serie: Dict[int, float] = {}
        for item in payload[1]:
            val = item.get("value")
            ano_str = item.get("date")
            if val is not None and ano_str is not None:
                serie[int(ano_str)] = float(val)
        return serie if len(serie) >= 15 else None
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError, ValueError):
        return None


def gerar_base_historica_estilizada() -> Dict[str, Dict[str, List[float]]]:
    """
    Gera séries históricas determinísticas estilizadas (1980-2025, T = 46 anos)
    calibradas sobre ordens de grandeza reais da Penn World Table (PWT 10.01) e
    do Banco Mundial para Brasil e Coreia do Sul.

    Variáveis por país:
        - anos: 1980..2025
        - Y: Índice de PIB Real (1980 = 100)
        - K: Índice de Estoque de Capital Físico Real (1980 = 100)
        - hL: Índice de Trabalho Ajustado por Capital Humano (1980 = 100)
        - u: Taxa de Desemprego (%)
    """
    anos = list(range(1980, 2026))
    t_len = len(anos)

    # Perfis anuais estilizados de crescimento do PIB real (%) — Brasil
    # Refletem: década perdida (1981-92), Plano Real (1994-97), boom de commodities
    # (2004-10), recessão 2015-16, pandemia 2020 e retomada 2021-25.
    br_g_y = [
        0.0, -4.3, 0.8, -2.9, 5.4, 7.9, 7.5, 3.5, -0.1, 3.2,
        -4.3, 1.0, -0.5, 4.7, 5.3, 4.4, 2.2, 3.4, 0.3, 0.5,
        4.4, 1.4, 3.1, 1.1, 5.8, 3.2, 4.0, 6.1, 5.1, -0.1,
        7.5, 4.0, 1.9, 3.0, 0.5, -3.5, -3.3, 1.3, 1.8, 1.2,
        -3.3, 4.8, 3.0, 2.9, 3.2, 2.3,
    ]
    # Crescimento do estoque de capital e trabalho ajustado (hL) no Brasil
    br_g_k = [
        0.0, 2.1, 1.8, 0.8, 1.6, 2.9, 3.5, 2.8, 1.9, 2.0,
        0.9, 1.2, 0.7, 2.0, 2.8, 3.0, 2.5, 2.9, 2.2, 1.6,
        2.4, 2.0, 2.1, 1.8, 3.1, 2.9, 3.4, 4.3, 4.6, 3.0,
        4.8, 4.2, 3.5, 3.6, 2.6, 0.5, -0.6, 0.2, 0.9, 1.1,
        0.4, 1.9, 2.1, 2.0, 2.2, 2.0,
    ]
    br_g_hl = [
        0.0, 2.5, 2.6, 2.4, 2.8, 3.0, 2.9, 2.7, 2.5, 2.6,
        2.3, 2.4, 2.2, 2.5, 2.6, 2.5, 2.4, 2.4, 2.2, 2.3,
        2.5, 2.4, 2.5, 2.3, 2.6, 2.5, 2.4, 2.5, 2.4, 2.1,
        2.4, 2.2, 2.0, 1.9, 1.7, 1.0, 0.8, 1.2, 1.4, 1.3,
        0.2, 1.8, 1.9, 1.6, 1.5, 1.3,
    ]

    # Perfis anuais estilizados de crescimento do PIB real (%) — Coreia do Sul
    # Refletem: industrialização orientada a exportação (1980-96), crise asiática (1998),
    # salto em semicondutores/TI (1999-2010) e maturidade de fronteira tecnológica (2011-25).
    kr_g_y = [
        0.0, 7.2, 8.3, 13.4, 10.6, 7.8, 11.3, 12.7, 12.0, 7.1,
        9.9, 10.8, 6.2, 6.9, 9.3, 9.6, 7.9, 6.2, -5.1, 11.5,
        9.1, 4.9, 7.7, 3.1, 5.2, 4.3, 5.3, 5.8, 3.0, 0.8,
        6.8, 3.7, 2.4, 3.2, 3.2, 2.8, 2.9, 3.2, 2.9, 2.2,
        -0.7, 4.3, 2.6, 1.4, 2.2, 2.1,
    ]
    kr_g_k = [
        0.0, 9.2, 9.6, 11.0, 10.4, 9.5, 10.8, 11.5, 11.2, 10.5,
        11.0, 10.6, 9.0, 8.8, 9.5, 9.2, 8.6, 7.5, 2.0, 5.4,
        6.8, 5.8, 6.0, 5.2, 5.4, 5.0, 5.1, 5.2, 4.4, 3.6,
        4.6, 4.1, 3.7, 3.8, 3.8, 3.6, 3.5, 3.8, 3.4, 3.1,
        2.6, 3.2, 3.0, 2.7, 2.8, 2.6,
    ]
    kr_g_hl = [
        0.0, 2.8, 3.0, 3.2, 3.1, 3.0, 3.2, 3.3, 3.1, 2.9,
        3.0, 2.9, 2.6, 2.5, 2.7, 2.6, 2.4, 2.2, 0.4, 2.1,
        2.3, 2.0, 2.1, 1.7, 1.8, 1.7, 1.7, 1.6, 1.4, 1.1,
        1.5, 1.4, 1.2, 1.2, 1.1, 1.0, 0.9, 0.9, 0.8, 0.7,
        0.2, 0.8, 0.7, 0.5, 0.5, 0.4,
    ]

    assert (
        len(br_g_y) == len(br_g_k) == len(br_g_hl)
        == len(kr_g_y) == len(kr_g_k) == len(kr_g_hl) == t_len
    )

    def acumular(taxas_pct: Sequence[float], base: float = 100.0) -> List[float]:
        serie = [base]
        for g in taxas_pct[1:]:
            serie.append(serie[-1] * (1.0 + g / 100.0))
        return serie

    def simular_desemprego(
        taxas_pib: Sequence[float],
        u_inicial: float,
        u_estrutural: float,
        beta_okun: float,
        g_potencial: float,
        choques: Dict[int, float],
    ) -> List[float]:
        """Gera trajetória realista de desemprego coerente com a Lei de Okun."""
        u = [u_inicial]
        for idx in range(1, len(taxas_pib)):
            # Reversão parcial à NAIRU + resposta de Okun + choque específico de regime
            du = (
                -beta_okun * (taxas_pib[idx] - g_potencial)
                + 0.12 * (u_estrutural - u[-1])
                + choques.get(anos[idx], 0.0)
            )
            u_next = max(2.0, min(16.0, u[-1] + du))
            u.append(round(u_next, 2))
        return u

    br_u = simular_desemprego(
        br_g_y,
        u_inicial=6.8,
        u_estrutural=8.5,
        beta_okun=0.36,
        g_potencial=2.3,
        choques={1999: 0.9, 2015: 1.1, 2016: 1.5, 2020: 1.2, 2022: -1.1, 2024: -0.7},
    )
    kr_u = simular_desemprego(
        kr_g_y,
        u_inicial=4.5,
        u_estrutural=3.4,
        beta_okun=0.22,
        g_potencial=4.2,
        choques={1998: 2.8, 1999: -0.8, 2000: -1.2, 2020: 0.4},
    )

    return {
        "BRA": {
            "anos": [float(a) for a in anos],
            "Y": acumular(br_g_y),
            "K": acumular(br_g_k),
            "hL": acumular(br_g_hl),
            "u": br_u,
        },
        "KOR": {
            "anos": [float(a) for a in anos],
            "Y": acumular(kr_g_y),
            "K": acumular(kr_g_k),
            "hL": acumular(kr_g_hl),
            "u": kr_u,
        },
    }


# =============================================================================
# 3. MOTOR 1: MODELO DE SOLOW-SWAN COM PROGRESSO TECNOLÓGICO
# =============================================================================


def calcular_estado_estacionario_solow(params: SolowParams) -> SolowSteadyState:
    """
    Resolve analiticamente o estado estacionário do modelo de Solow-Swan
    com função de produção Cobb-Douglas: Y = K^alpha * (A * L)^(1 - alpha).

    Em unidades de trabalho efetivo (y = k^alpha):
        k* = [ s / (delta + n + g) ]^(1 / (1 - alpha))
        y* = (k*)^alpha
        c* = (1 - s) * y*

    Regra de Ouro (maximiza consumo estacionário c = f(k) - (delta+n+g)k):
        f'(k_gold) = alpha * k_gold^(alpha - 1) = delta + n + g
        => k_gold = [ alpha / (delta + n + g) ]^(1 / (1 - alpha))
        => s_gold = alpha
    """
    taxa_diluicao = params.delta + params.n + params.g
    exp_k = 1.0 / (1.0 - params.alpha)

    k_star = (params.s / taxa_diluicao) ** exp_k
    y_star = k_star ** params.alpha
    c_star = (1.0 - params.s) * y_star
    i_star = params.s * y_star
    mpk_star = params.alpha * (k_star ** (params.alpha - 1.0))

    k_gold = (params.alpha / taxa_diluicao) ** exp_k
    y_gold = k_gold ** params.alpha
    c_gold = y_gold - taxa_diluicao * k_gold
    s_gold = params.alpha

    # Taxa de convergência local linearizada em torno de k*:
    # lambda = (1 - alpha) * (delta + n + g)
    lambda_conv = (1.0 - params.alpha) * taxa_diluicao
    half_life = math.log(2.0) / lambda_conv

    return SolowSteadyState(
        k_star=k_star,
        y_star=y_star,
        c_star=c_star,
        i_star=i_star,
        mpk_star=mpk_star,
        k_gold=k_gold,
        c_gold=c_gold,
        s_gold=s_gold,
        lambda_conv=lambda_conv,
        half_life_years=half_life,
        dynamically_efficient=(k_star <= k_gold + 1e-12),
    )


def simular_solow_transicao(
    params_iniciais: SolowParams,
    horizonte: int = 60,
    ano_choque: Optional[int] = None,
    novo_s: Optional[float] = None,
    salto_A_mult: float = 1.0,
    novo_g: Optional[float] = None,
) -> SolowTrajectory:
    """
    Simula a trajetória discreta do modelo de Solow-Swan partindo do estado
    estacionário inicial, permitindo choques permanentes na taxa de poupança (s),
    no nível tecnológico (A) e/ou na taxa de progresso tecnológico (g).

    Equação de acumulação em tempo discreto:
        k_{t+1} = [ s_t * k_t^alpha + (1 - delta) * k_t ] / [ (1 + n) * (1 + g_t) ]
    """
    ss0 = calcular_estado_estacionario_solow(params_iniciais)

    k = ss0.k_star
    A = params_iniciais.A0
    s_atual = params_iniciais.s
    g_atual = params_iniciais.g

    anos: List[int] = []
    k_eff: List[float] = []
    y_eff: List[float] = []
    c_eff: List[float] = []
    y_pc: List[float] = []
    c_pc: List[float] = []
    g_y_pc: List[float] = []

    for t in range(horizonte + 1):
        if ano_choque is not None and t == ano_choque:
            if novo_s is not None:
                s_atual = novo_s
            if novo_g is not None:
                g_atual = novo_g
            if salto_A_mult != 1.0:
                # Choque instantâneo em A preserva o estoque físico K_t,
                # logo k_t = K_t / (A_t * L_t) cai proporcionalmente a 1 / salto_A_mult
                A *= salto_A_mult
                k /= salto_A_mult

        y = k ** params_iniciais.alpha
        c = (1.0 - s_atual) * y
        y_per_cap = A * y
        c_per_cap = A * c

        anos.append(t)
        k_eff.append(k)
        y_eff.append(y)
        c_eff.append(c)
        y_pc.append(y_per_cap)
        c_pc.append(c_per_cap)

        if t == 0:
            g_y_pc.append(g_atual * 100.0)
        else:
            g_y_pc.append(((y_per_cap / y_pc[t - 1]) - 1.0) * 100.0)

        # Evolução para t + 1
        k_next = (s_atual * y + (1.0 - params_iniciais.delta) * k) / (
            (1.0 + params_iniciais.n) * (1.0 + g_atual)
        )
        A = A * (1.0 + g_atual)
        k = k_next

    return SolowTrajectory(
        anos=anos,
        k_eff=k_eff,
        y_eff=y_eff,
        c_eff=c_eff,
        y_per_capita=y_pc,
        c_per_capita=c_pc,
        g_y_pc=g_y_pc,
    )


# =============================================================================
# 4. MOTOR 2: CONTABILIDADE DO CRESCIMENTO (RESÍDUO DE SOLOW / PTF)
# =============================================================================


def decompor_contabilidade_crescimento(
    pais: str,
    anos: Sequence[int],
    Y: Sequence[float],
    K: Sequence[float],
    hL: Sequence[float],
    alpha: float = 0.35,
) -> GrowthAccountingRow:
    """
    Aplica a identidade exata de Contabilidade do Crescimento (Solow, 1957):
        g_Y = alpha * g_K + (1 - alpha) * g_hL + g_PTF
    usando taxas logarítmicas médias anualizadas entre t_0 e t_T.
    """
    n_periodos = len(anos) - 1
    assert n_periodos > 0

    g_y = (math.log(Y[-1]) - math.log(Y[0])) / n_periodos * 100.0
    g_k = (math.log(K[-1]) - math.log(K[0])) / n_periodos * 100.0
    g_hl = (math.log(hL[-1]) - math.log(hL[0])) / n_periodos * 100.0

    contrib_k = alpha * g_k
    contrib_hl = (1.0 - alpha) * g_hl
    contrib_ptf = g_y - contrib_k - contrib_hl
    share_ptf = (contrib_ptf / g_y * 100.0) if abs(g_y) > 1e-9 else 0.0

    return GrowthAccountingRow(
        pais=pais,
        periodo=f"{anos[0]}-{anos[-1]}",
        cresc_pib_aa=g_y,
        contrib_capital=contrib_k,
        contrib_trabalho=contrib_hl,
        contrib_ptf=contrib_ptf,
        share_ptf_pct=share_ptf,
    )


# =============================================================================
# 5. MOTOR 3: FILTRO DE HODRICK-PRESCOTT E LEI DE OKUN
# =============================================================================


def _resolver_sistema_linear_puro(A: List[List[float]], b: List[float]) -> List[float]:
    """
    Fallback em Python puro: resolve Ax = b via eliminação gaussiana com
    pivoteamento parcial. Adequado para séries macroeconômicas (T <= 500).
    """
    n = len(b)
    M = [row[:] + [b[i]] for i, row in enumerate(A)]

    for col in range(n):
        # Pivoteamento parcial
        pivo = max(range(col, n), key=lambda r: abs(M[r][col]))
        if abs(M[pivo][col]) < 1e-14:
            raise ValueError("Matriz singular encontrada no solver linear.")
        if pivo != col:
            M[col], M[pivo] = M[pivo], M[col]

        diag = M[col][col]
        for j in range(col, n + 1):
            M[col][j] /= diag

        for r in range(col + 1, n):
            fator = M[r][col]
            if abs(fator) > 1e-15:
                for j in range(col, n + 1):
                    M[r][j] -= fator * M[col][j]

    # Substituição regressiva
    x = [0.0] * n
    for i in range(n - 1, -1, -1):
        soma = sum(M[i][j] * x[j] for j in range(i + 1, n))
        x[i] = M[i][n] - soma
    return x


def filtro_hodrick_prescott(
    y: Sequence[float],
    lamb: float = 100.0,
) -> Tuple[List[float], List[float]]:
    """
    Decompõe uma série temporal y_t = tau_t + c_t resolvendo exatamente o
    problema de otimização convexa de Hodrick & Prescott (1997):

        min_{tau} sum_{t=1}^T (y_t - tau_t)^2
                + lambda * sum_{t=2}^{T-1} [(tau_{t+1} - tau_t) - (tau_t - tau_{t-1})]^2

    Condição de primeira ordem matricial:
        (I + lambda * D'D) * tau = y

    Convenções clássicas de lambda:
        - Dados anuais: lambda = 100 (Ravn-Uhlig sugere 6.25; exibimos 100 como padrão clássico)
        - Dados trimestrais: lambda = 1600
        - Dados mensais: lambda = 14400
    """
    T = len(y)
    if T < 4:
        raise ValueError("O filtro HP requer pelo menos 4 observações.")

    if HAS_NUMPY:
        I = np.eye(T, dtype=float)
        D = np.zeros((T - 2, T), dtype=float)
        for i in range(T - 2):
            D[i, i] = 1.0
            D[i, i + 1] = -2.0
            D[i, i + 2] = 1.0
        A = I + lamb * (D.T @ D)
        tau = np.linalg.solve(A, np.asarray(y, dtype=float))
        ciclo = np.asarray(y, dtype=float) - tau
        return tau.tolist(), ciclo.tolist()

    # Construção explícita da matriz pentadiagonal (I + lambda * D'D) sem NumPy
    A_mat = [[0.0] * T for _ in range(T)]
    for i in range(T):
        A_mat[i][i] = 1.0

    # Cada linha r de D tem [1, -2, 1] nas colunas (r, r+1, r+2)
    coeffs = (1.0, -2.0, 1.0)
    for r in range(T - 2):
        for di, ci in enumerate(coeffs):
            for dj, cj in enumerate(coeffs):
                A_mat[r + di][r + dj] += lamb * ci * cj

    tau_list = _resolver_sistema_linear_puro(A_mat, list(y))
    ciclo_list = [y[i] - tau_list[i] for i in range(T)]
    return tau_list, ciclo_list


def estimar_lei_de_okun(
    anos: Sequence[int],
    Y: Sequence[float],
    u: Sequence[float],
    lamb_hp: float = 100.0,
    pais: str = "BRA",
) -> CycleAnalysisResult:
    """
    Aplica o Filtro HP sobre ln(Y_t) para extrair PIB potencial e hiato do produto,
    e estima por Mínimos Quadrados Ordinários (OLS) a Lei de Okun em diferenças:
        Delta u_t = a - beta * g_Y,t + eps_t
    """
    log_y = [math.log(val) for val in Y]
    tendencia, ciclo = filtro_hodrick_prescott(log_y, lamb=lamb_hp)
    hiato_pct = [c * 100.0 for c in ciclo]

    # Séries em primeiras diferenças para regressão de Okun
    g_y = [(log_y[t] - log_y[t - 1]) * 100.0 for t in range(1, len(log_y))]
    du = [u[t] - u[t - 1] for t in range(1, len(u))]

    mean_g = statistics.mean(g_y)
    mean_du = statistics.mean(du)

    sxx = sum((x - mean_g) ** 2 for x in g_y)
    sxy = sum((x - mean_g) * (y_val - mean_du) for x, y_val in zip(g_y, du))
    syy = sum((y_val - mean_du) ** 2 for y_val in du)

    slope = sxy / sxx if sxx > 1e-12 else 0.0
    intercepto = mean_du - slope * mean_g
    beta_okun = -slope  # Convencionalmente positivo na forma du = a - beta * g_Y

    # R^2 da regressão
    ss_res = sum((y_val - (intercepto + slope * x)) ** 2 for x, y_val in zip(g_y, du))
    r2 = max(0.0, 1.0 - ss_res / syy) if syy > 1e-12 else 0.0

    # Crescimento neutro do PIB (onde Delta u = 0): g* = a / beta
    cresc_neutro = (intercepto / beta_okun) if abs(beta_okun) > 1e-9 else float("nan")

    hiato_atual = hiato_pct[-1]
    if hiato_atual > 0.75:
        regime = "SUPERAQUECIMENTO (hiato positivo > +0.75%)"
    elif hiato_atual < -0.75:
        regime = "OCIOSIDADE / RECESSÃO (hiato negativo < -0.75%)"
    else:
        regime = "PRÓXIMO AO POTENCIAL (equilíbrio cíclico)"

    return CycleAnalysisResult(
        pais=pais,
        anos=list(anos),
        log_pib=log_y,
        tendencia_hp=tendencia,
        hiato_pct=hiato_pct,
        desemprego=list(u),
        okun_intercepto=intercepto,
        okun_beta=beta_okun,
        okun_r2=r2,
        okun_cresc_neutro=cresc_neutro,
        hiato_atual_pct=hiato_atual,
        regime_atual=regime,
    )


# =============================================================================
# 6. MOTOR 4 (FRONTEIRAS 2025-2026): IA (HULTEN / CURVA-J), DEMOGRAFIA E CLIMA
# =============================================================================


def calcular_teorema_hulten_ia() -> Tuple[List[HultenSector], float, float]:
    """
    Aplica o Teorema de Hulten (1978) conforme formalizado por Daron Acemoglu
    ("The Simple Macroeconomics of AI", NBER 2024 / Economic Policy 2025):

        Delta ln(PTF)_10a = sum_i [ Domar_i * fracao_tarefas_IA_i * economia_custo_i ]

    Retorna:
        - lista de setores calibrados (soma dos pesos de Domar ~ 1.82 > 1)
        - ganho acumulado da PTF em 10 anos (em %, ex: ~0.66%)
        - impacto anualizado equivalente na PTF (em p.p./ano)
    """
    # Calibração estilizada consistente com Acemoglu (2024):
    # ~4.6% das tarefas totais afetadas com viabilidade econômica em 10 anos
    # e economia média de custos de ~14% a 16% nas tarefas impactadas.
    setores = [
        HultenSector("Finanças, TI e Mídia", peso_domar=0.28, fracao_tarefas_ia=0.055, economia_custo=0.145),
        HultenSector("Serviços Profissionais", peso_domar=0.34, fracao_tarefas_ia=0.044, economia_custo=0.140),
        HultenSector("Manufatura e Logística", peso_domar=0.52, fracao_tarefas_ia=0.020, economia_custo=0.115),
        HultenSector("Saúde, Educação e Gov.", peso_domar=0.38, fracao_tarefas_ia=0.018, economia_custo=0.105),
        HultenSector("Agro, Energia e Constr.", peso_domar=0.30, fracao_tarefas_ia=0.012, economia_custo=0.100),
    ]
    ganho_ptf_10a = sum(
        s.peso_domar * s.fracao_tarefas_ia * s.economia_custo for s in setores
    )
    ganho_ptf_10a_pct = ganho_ptf_10a * 100.0
    ganho_anual_pp = ((1.0 + ganho_ptf_10a) ** (1.0 / 10.0) - 1.0) * 100.0
    return setores, ganho_ptf_10a_pct, ganho_anual_pp


def simular_ia_e_demografia(
    horizonte: int = 30,
    ano_inicial: int = 2025,
    alpha: float = 0.35,
    s_base: float = 0.19,
    delta: float = 0.05,
    g_estrutural_base: float = 0.010,
    acemoglu_anual_bonus: float = 0.00066,
) -> List[AIDemographicsScenario]:
    """
    Simula 3 cenários de crescimento de longo prazo (2025-2055) em um modelo
    de Solow-Swan com população/força de trabalho envelhecendo (n_t decrescente
    de +0.80% em 2025 para -0.40% em 2055) e taxa neutra r*_t endógena:

      1. Baseline Demográfico (sem choque adicional de IA);
      2. Cenário Acemoglu Conservador (Hulten: +0.066 p.p./ano na PTF -> ~+0.66% em 10a);
      3. Cenário Brynjolfsson-Aghion (Curva-J: -0.15 p.p./ano nos anos 1-3 por
         investimento em capital intangível não mensurado, seguido de aceleração
         endógena de P&D de +0.65 a +0.95 p.p./ano).

    Nota sobre r*_t: aproximamos a taxa neutra real pela combinação da produtividade
    marginal líquida do capital com o efeito de oferta de poupança/demografia
    (r*_t = rho_pref + eta_eis * g_yl_t - pressao_poupanca_demog), coerente com
    a Equação de Ramsey e a literatura de estagnação secular (Summers / Rachel-Summers).
    """
    anos = [ano_inicial + t for t in range(horizonte + 1)]
    # Transição demográfica suave: n(t) cai de +0.80% (2025) até -0.40% (2055)
    n_path_dec = [0.008 - 0.012 * (t / horizonte) for t in range(horizonte + 1)]

    def rodar_cenario(nome: str, bonus_g_fn) -> AIDemographicsScenario:
        # Estado inicial estacionário em t = 0
        dil0 = delta + n_path_dec[0] + g_estrutural_base
        k = (s_base / dil0) ** (1.0 / (1.0 - alpha))
        A = 1.0
        L = 1.0
        y0_total = A * L * (k ** alpha)
        y0_worker = A * (k ** alpha)

        pib_tot: List[float] = []
        pib_wk: List[float] = []
        g_ptf_list: List[float] = []
        r_star_list: List[float] = []

        A_10 = 1.0
        for t in range(horizonte + 1):
            n_t = n_path_dec[t]
            # Choque em A (Harrod-neutral equivalente: g_A = g_PTF / (1 - alpha) na
            # decomposição Y = K^alpha (AL)^(1-alpha), logo g_PTF = (1-alpha)*g_A)
            g_ptf_t = g_estrutural_base * (1.0 - alpha) + bonus_g_fn(t)
            g_A_t = g_ptf_t / (1.0 - alpha)

            y_eff = k ** alpha
            Y_t = A * L * y_eff
            YL_t = A * y_eff

            pib_tot.append((Y_t / y0_total) * 100.0)
            pib_wk.append((YL_t / y0_worker) * 100.0)
            g_ptf_list.append(g_ptf_t * 100.0)

            # Taxa neutra de juros r*_t via Ramsey + componente demográfico
            # (envelhecimento reduz n_t e inicialmente eleva poupança desejada,
            # pressionando r* para baixo; aceleração de PTF eleva g e puxa r* para cima)
            g_yl_esperado = g_A_t
            r_ramsey = 0.015 + 1.5 * g_yl_esperado + 0.50 * n_t
            r_star_list.append(r_ramsey * 100.0)

            if t == 10:
                A_10 = A

            # Avança t -> t + 1
            k = (s_base * y_eff + (1.0 - delta) * k) / ((1.0 + n_t) * (1.0 + g_A_t))
            A *= 1.0 + g_A_t
            L *= 1.0 + n_t

        cresc_pib = ((pib_tot[-1] / pib_tot[0]) ** (1.0 / horizonte) - 1.0) * 100.0
        cresc_yl = ((pib_wk[-1] / pib_wk[0]) ** (1.0 / horizonte) - 1.0) * 100.0
        # Ganho acumulado de PTF (Hicks-neutral) em 10 anos: (A_10 / A_0)^(1-alpha) - 1
        ganho_ptf_10a = ((A_10 ** (1.0 - alpha)) - 1.0) * 100.0

        return AIDemographicsScenario(
            nome=nome,
            anos=anos,
            n_path=[v * 100.0 for v in n_path_dec],
            g_ptf_path=g_ptf_list,
            pib_total=pib_tot,
            pib_per_worker=pib_wk,
            r_star_pct=r_star_list,
            cresc_medio_pib_30a=cresc_pib,
            cresc_medio_yl_30a=cresc_yl,
            ganho_ptf_10a_pct=ganho_ptf_10a,
        )

    def bonus_baseline(t: int) -> float:
        return 0.0

    def bonus_acemoglu(t: int) -> float:
        # Ganho modesto e constante consistente com Teorema de Hulten (~+0.66% PTF em 10a)
        return acemoglu_anual_bonus if t >= 1 else 0.0

    def bonus_aghion_curva_j(t: int) -> float:
        # Curva-J (Brynjolfsson-Rock-Syverson) + IA acelerando P&D (Aghion-Jones-Jones):
        # Anos 1-3: vale de investimento intangível; Ano 4: inflexão; Anos 5+: aceleração forte
        if t == 0:
            return 0.0
        if t <= 3:
            return -0.0015
        if t == 4:
            return 0.0020
        if t <= 10:
            return 0.0065
        return 0.0090

    return [
        rodar_cenario("1. Baseline Demográfico (Sem IA)", bonus_baseline),
        rodar_cenario("2. Acemoglu Conservador (Hulten)", bonus_acemoglu),
        rodar_cenario("3. Brynjolfsson-Aghion (Curva-J + P&D)", bonus_aghion_curva_j),
    ]


def calcular_ramsey_climatico(dano_futuro_mi: float = 1000.0, horizonte_anos: int = 100) -> List[RamseyClimateRow]:
    """
    Calcula a Taxa de Desconto Social pela Equação de Ramsey:
        r_s = rho + eta * g
    comparando a calibração ética de Nicholas Stern (2007) com a calibração
    descritiva de mercado de William Nordhaus (Prêmio Nobel 2018) e um cenário
    intermediário contemporâneo (Drupp et al. / consensos 2024-2025).
    """
    configs = [
        ("Nicholas Stern (2007 — Ética Intergeracional)", 0.001, 1.00, 0.013),
        ("Consenso Intermediário (Drupp et al. / 2025)", 0.005, 1.35, 0.015),
        ("William Nordhaus (DICE — Taxa de Mercado)", 0.015, 1.45, 0.019),
    ]
    rows: List[RamseyClimateRow] = []
    for escola, rho, eta, g in configs:
        r_s = rho + eta * g
        vp = dano_futuro_mi / ((1.0 + r_s) ** horizonte_anos)
        rows.append(
            RamseyClimateRow(
                escola=escola,
                rho=rho,
                eta=eta,
                g=g,
                r_social=r_s,
                vp_dano_100a_mi=vp,
            )
        )
    return rows


# =============================================================================
# 7. VISUALIZAÇÃO ASCII E RELATÓRIO EXECUTIVO
# =============================================================================


def renderizar_barra_hiato(valor_pct: float, largura_meia: int = 16) -> str:
    """Renderiza uma barra horizontal ASCII centrada em zero para o hiato do produto."""
    escala = 6.0  # +/- 6% ocupa toda a largura
    blocos = int(round(min(abs(valor_pct), escala) / escala * largura_meia))
    if valor_pct < 0:
        esq = " " * (largura_meia - blocos) + "#" * blocos
        dir_ = " " * largura_meia
    else:
        esq = " " * largura_meia
        dir_ = "#" * blocos + " " * (largura_meia - blocos)
    return f"[{esq}|{dir_}]"


def imprimir_relatorio_executivo(
    params_base: SolowParams,
    ss_base: SolowSteadyState,
    ss_s_alto: SolowSteadyState,
    traj_base: SolowTrajectory,
    traj_choque_s: SolowTrajectory,
    traj_choque_ptf: SolowTrajectory,
    contabilidade: Sequence[GrowthAccountingRow],
    ciclo_br: CycleAnalysisResult,
    ciclo_kr: CycleAnalysisResult,
    hulten_setores: Sequence[HultenSector],
    hulten_ptf_10a_pct: float,
    hulten_anual_pp: float,
    cenarios_ia_demog: Sequence[AIDemographicsScenario],
    ramsey_clima: Sequence[RamseyClimateRow],
    fonte_dados: str,
) -> None:
    """Imprime o relatório executivo estruturado no terminal."""
    sep = "=" * 86
    sub = "-" * 86

    print(sep)
    print("  A BÍBLIA INTEGRADA DA ECONOMIA, FINANÇAS E INTELIGÊNCIA DECISÓRIA")
    print("  CAPÍTULO 1 — SIMULADOR DE SOLOW-SWAN, CONTABILIDADE DO CRESCIMENTO E CICLOS (HP)")
    print(sep)
    print(f"  Motor numérico : {'NumPy' if HAS_NUMPY else 'Python Stdlib Puro (fallback linear exato)'}")
    print(f"  Fonte de dados : {fonte_dados}")
    print(sub)

    # --- BLOCO 1: SOLOW-SWAN ---
    print("\n[1] MODELO DE SOLOW-SWAN: ESTADO ESTACIONÁRIO E REGRA DE OURO")
    print(sub)
    print(
        f"  Parâmetros Base: alpha={params_base.alpha:.2f} | s={params_base.s*100:.1f}% | "
        f"delta={params_base.delta*100:.1f}% | n={params_base.n*100:.1f}% | g={params_base.g*100:.1f}%"
    )
    print(
        f"  Estado Estacionário Base  : k* = {ss_base.k_star:6.3f} | y* = {ss_base.y_star:6.3f} | "
        f"c* = {ss_base.c_star:6.3f} | PMgK* = {ss_base.mpk_star*100:5.2f}%"
    )
    print(
        f"  Regra de Ouro (Benchmark) : k_gold = {ss_base.k_gold:6.3f} | c_gold = {ss_base.c_gold:6.3f} | "
        f"s_gold = {ss_base.s_gold*100:4.1f}%"
    )
    print(
        f"  Dinâmica de Convergência  : lambda = {ss_base.lambda_conv*100:4.2f}% a.a. | "
        f"Meia-vida = {ss_base.half_life_years:5.1f} anos"
    )
    ef_txt = "EFICIENTE (subacumulação: elevar poupança aumenta c*)" if ss_base.dynamically_efficient else "INEFICIENTE (sobreacumulação)"
    print(f"  Eficiência Dinâmica       : {ef_txt}")
    print(
        f"  Novo Estado Estac. (s=28%): k* = {ss_s_alto.k_star:6.3f} | y* = {ss_s_alto.y_star:6.3f} | "
        f"c* = {ss_s_alto.c_star:6.3f} (+{(ss_s_alto.c_star/ss_base.c_star - 1)*100:.1f}% vs. base)"
    )

    print("\n  Dinâmica de Transição (Choques aplicados em t = 10):")
    print("  • Cenário S  : Poupança sobe de 18% -> 28% (efeito de NÍVEL permanente, crescimento volta a 1.5%)")
    print("  • Cenário PTF: Salto de +15% em A e aceleração de g de 1.5% -> 2.5% (efeito de TAXA permanente)")
    print(
        f"  {'Ano':>4} | {'Y/L Base':>9} | {'Y/L Ch.S':>9} | {'g(Y/L) S':>8} | "
        f"{'C/L Ch.S':>9} | {'Y/L PTF':>9} | {'g(Y/L) PTF':>10}"
    )
    print("  " + "-" * 74)
    for t in (0, 9, 10, 11, 15, 20, 30, 45, 60):
        print(
            f"  {t:>4d} | {traj_base.y_per_capita[t]:>9.3f} | "
            f"{traj_choque_s.y_per_capita[t]:>9.3f} | {traj_choque_s.g_y_pc[t]:>7.2f}% | "
            f"{traj_choque_s.c_per_capita[t]:>9.3f} | "
            f"{traj_choque_ptf.y_per_capita[t]:>9.3f} | {traj_choque_ptf.g_y_pc[t]:>9.2f}%"
        )

    # --- BLOCO 2: CONTABILIDADE DO CRESCIMENTO ---
    print("\n[2] CONTABILIDADE DO CRESCIMENTO (DECOMPOSIÇÃO DO RESÍDUO DE SOLOW — PTF)")
    print(sub)
    print(
        f"  {'Economia':<16} | {'Período':<9} | {'PIB a.a.':>8} | "
        f"{'Capital':>8} | {'Trab+CH':>8} | {'PTF':>8} | {'% PTF':>7}"
    )
    print("  " + "-" * 76)
    for row in contabilidade:
        print(
            f"  {row.pais:<16} | {row.periodo:<9} | {row.cresc_pib_aa:>7.2f}% | "
            f"{row.contrib_capital:>7.2f}pp | {row.contrib_trabalho:>7.2f}pp | "
            f"{row.contrib_ptf:>7.2f}pp | {row.share_ptf_pct:>6.1f}%"
        )

    # --- BLOCO 3: FILTRO HP E LEI DE OKUN ---
    print("\n[3] DECOMPOSIÇÃO TENDÊNCIA-CICLO (FILTRO HP, lambda=100) E LEI DE OKUN")
    print(sub)
    for res in (ciclo_br, ciclo_kr):
        print(
            f"  >> {res.pais:<14} | Lei de Okun: Delta u = {res.okun_intercepto:+.2f} "
            f"- {res.okun_beta:.2f} * g_Y  (R^2 = {res.okun_r2:.2f})"
        )
        print(
            f"     Crescimento neutro do desemprego : {res.okun_cresc_neutro:.2f}% a.a. | "
            f"Hiato ({res.anos[-1]}): {res.hiato_atual_pct:+.2f}%"
        )
        print(f"     Regime cíclico atual             : {res.regime_atual}")

    print("\n  Mapa Recente do Hiato do Produto — Brasil (2014–2025):")
    for idx in range(len(ciclo_br.anos) - 12, len(ciclo_br.anos)):
        ano = ciclo_br.anos[idx]
        gap = ciclo_br.hiato_pct[idx]
        u_val = ciclo_br.desemprego[idx]
        barra = renderizar_barra_hiato(gap)
        print(f"    {ano} | Hiato: {gap:+6.2f}%  {barra}  Desemp.: {u_val:5.2f}%")

    # --- BLOCO 4: FRONTEIRAS 2025-2026 (IA, DEMOGRAFIA E CLIMA) ---
    print("\n[4] FRONTEIRAS 2025–2026: MACROECONOMIA DA IA, TRANSIÇÃO DEMOGRÁFICA E CLIMA")
    print(sub)
    soma_domar = sum(s.peso_domar for s in hulten_setores)
    print(
        f"  4A. Teorema de Hulten aplicado à IA (Acemoglu 2024/2025) | Soma Pesos Domar = {soma_domar:.2f}"
    )
    print(
        f"  {'Setor':<26} | {'Domar_i':>7} | {'Tarefas IA':>10} | {'Econ.Custo':>10} | {'Contrib.PTF 10a':>15}"
    )
    print("  " + "-" * 78)
    for st in hulten_setores:
        contrib_10a = st.peso_domar * st.fracao_tarefas_ia * st.economia_custo * 100.0
        print(
            f"  {st.nome:<26} | {st.peso_domar:>7.2f} | {st.fracao_tarefas_ia*100:>9.1f}% | "
            f"{st.economia_custo*100:>9.1f}% | {contrib_10a:>+14.3f}%"
        )
    print("  " + "-" * 78)
    print(
        f"  >> Ganho Acumulado PTF (10 anos, Hulten): +{hulten_ptf_10a_pct:.2f}% "
        f"(+{hulten_anual_pp:.3f} p.p./ano) — exatamente na faixa [0.55%, 0.71%] de Acemoglu!"
    )

    print(
        "\n  4B. Choque de IA (Acemoglu vs. Brynjolfsson/Aghion Curva-J) + Envelhecimento (n: +0.8% -> -0.4%)"
    )
    print(
        f"  {'Cenário (2025–2055)':<39} | {'PIB 2055':>8} | {'Y/L 2055':>8} | "
        f"{'g(PIB)30a':>9} | {'r* 2025':>7} | {'r* 2055':>7}"
    )
    print("  " + "-" * 86)
    for sc in cenarios_ia_demog:
        print(
            f"  {sc.nome:<39} | {sc.pib_total[-1]:>8.1f} | {sc.pib_per_worker[-1]:>8.1f} | "
            f"{sc.cresc_medio_pib_30a:>8.2f}% | {sc.r_star_pct[0]:>6.2f}% | {sc.r_star_pct[-1]:>6.2f}%"
        )
    sc_base, sc_acem, sc_agh = cenarios_ia_demog[0], cenarios_ia_demog[1], cenarios_ia_demog[2]
    print(
        f"  >> Curva-J (2028, t=3): PIB Aghion={sc_agh.pib_total[3]:.2f} vs. Base={sc_base.pib_total[3]:.2f} "
        f"({(sc_agh.pib_total[3]/sc_base.pib_total[3]-1)*100:+.2f}% vale intangível)"
    )
    print(
        f"  >> Longo Prazo (2055) : PIB Acemoglu vs Base = {(sc_acem.pib_total[-1]/sc_base.pib_total[-1]-1)*100:+.1f}% | "
        f"PIB Aghion vs Base = {(sc_agh.pib_total[-1]/sc_base.pib_total[-1]-1)*100:+.1f}%"
    )

    print("\n  4C. Economia Climática — Equação de Ramsey (r_s = rho + eta*g): VP de R$ 1.000 mi em 100 anos")
    print(
        f"  {'Calibração':<45} | {'rho':>5} | {'eta':>4} | {'g':>5} | {'r_s':>6} | {'VP Hoje (R$ mi)':>15}"
    )
    print("  " + "-" * 86)
    for rc in ramsey_clima:
        print(
            f"  {rc.escola:<45} | {rc.rho*100:>4.1f}% | {rc.eta:>4.2f} | {rc.g*100:>4.1f}% | "
            f"{rc.r_social*100:>5.2f}% | R$ {rc.vp_dano_100a_mi:>11.2f}"
        )
    razao_vp = ramsey_clima[0].vp_dano_100a_mi / max(ramsey_clima[-1].vp_dano_100a_mi, 1e-9)
    print(
        f"  >> Razão Stern / Nordhaus no Valor Presente do dano em 100 anos: {razao_vp:.1f}x!"
    )

    # --- BLOCO 5: DIAGNÓSTICO DECISÓRIO INTEGRADO ---
    print("\n[5] DIAGNÓSTICO DECISÓRIO INTEGRADO (OS 4 PERFIS)")
    print(sub)
    print(
        f"  • Administrador Corporativo: Com o hiato do Brasil em {ciclo_br.hiato_atual_pct:+.2f}% "
        f"({ciclo_br.regime_atual.split('(')[0].strip()}), decisões de CAPEX devem diferenciar\n"
        "    expansão cíclica de demanda de ganho estrutural de produtividade; sob restrição\n"
        "    de PTF agregada, margens sustentáveis dependem de automação e capital humano."
    )
    print(
        f"  • Investidor / Alocador    : Em economias com s < s_gold ({params_base.s*100:.0f}% < {ss_base.s_gold*100:.0f}%), "
        f"o produto marginal do capital (PMgK* = {ss_base.mpk_star*100:.1f}%) é\n"
        "    elevado, mas a compressão de PTF limita o crescimento de lucros reais no longo prazo.\n"
        "    Priorize ativos ligados a vetores de PTF (inovação, infraestrutura e escala global)."
    )
    print(
        f"  • Formador de Políticas    : Elevar apenas a taxa de poupança de 18% para 28% gera\n"
        f"    sacrifício imediato de consumo (-{(1 - traj_choque_s.c_per_capita[10]/traj_base.c_per_capita[10])*100:.1f}% em t=10) "
        "e retorno decrescente; só reformas que\n"
        "    destravem PTF (instituições, competição, educação) elevam o crescimento permanente."
    )
    print(
        f"  • Consultor / Quant        : A meia-vida de Solow (~{ss_base.half_life_years:.1f} anos) alerta contra "
        "extrapolar booms de 3-5 anos como tendência permanente;\n"
        "    combine o Filtro HP (ciente do viés de ponta) com indicadores de mercado de trabalho\n"
        f"    via Lei de Okun (beta_BR = {ciclo_br.okun_beta:.2f}) para calibrar modelos de receita e risco."
    )
    print(sep)


# =============================================================================
# 7. PONTO DE ENTRADA (CLI)
# =============================================================================


def executar_simulacao(usar_online: bool = False, codigo_pais_online: str = "BRA") -> None:
    """Orquestra os três motores macroeconômicos e imprime o relatório executivo."""
    # 1. Motor Solow-Swan
    params_base = SolowParams(alpha=0.35, s=0.18, delta=0.05, n=0.010, g=0.015)
    params_s_alto = SolowParams(alpha=0.35, s=0.28, delta=0.05, n=0.010, g=0.015)

    ss_base = calcular_estado_estacionario_solow(params_base)
    ss_s_alto = calcular_estado_estacionario_solow(params_s_alto)

    traj_base = simular_solow_transicao(params_base, horizonte=60)
    traj_choque_s = simular_solow_transicao(
        params_base, horizonte=60, ano_choque=10, novo_s=0.28
    )
    traj_choque_ptf = simular_solow_transicao(
        params_base, horizonte=60, ano_choque=10, salto_A_mult=1.15, novo_g=0.025
    )

    # 2. Dados (offline determinístico com opção de sobrescrita online para PIB/Desemprego)
    base = gerar_base_historica_estilizada()
    fonte_dados = "Offline Determinístico (calibrado PWT 10.01 / World Bank 1980-2025)"

    if usar_online:
        pib_wb = buscar_serie_world_bank(codigo_pais_online, "NY.GDP.MKTP.KD", 1991, 2024)
        u_wb = buscar_serie_world_bank(codigo_pais_online, "SL.UEM.TOTL.ZS", 1991, 2024)
        if pib_wb and u_wb:
            anos_comuns = sorted(set(pib_wb.keys()) & set(u_wb.keys()))
            if len(anos_comuns) >= 15 and codigo_pais_online in base:
                base[codigo_pais_online]["anos_ciclo"] = [float(a) for a in anos_comuns]
                base[codigo_pais_online]["Y_ciclo"] = [pib_wb[a] for a in anos_comuns]
                base[codigo_pais_online]["u_ciclo"] = [u_wb[a] for a in anos_comuns]
                fonte_dados = f"World Bank Open Data API v2 ({codigo_pais_online}) + Calibração K/hL"

    # 3. Contabilidade do Crescimento (Brasil vs. Coreia do Sul)
    anos_br = [int(a) for a in base["BRA"]["anos"]]
    anos_kr = [int(a) for a in base["KOR"]["anos"]]

    ca_br_full = decompor_contabilidade_crescimento(
        "Brasil", anos_br, base["BRA"]["Y"], base["BRA"]["K"], base["BRA"]["hL"], alpha=0.35
    )
    ca_kr_full = decompor_contabilidade_crescimento(
        "Coreia do Sul", anos_kr, base["KOR"]["Y"], base["KOR"]["K"], base["KOR"]["hL"], alpha=0.35
    )
    # Subperíodo de divergência recente (2000-2025)
    idx_2000 = anos_br.index(2000)
    ca_br_rec = decompor_contabilidade_crescimento(
        "Brasil (rec.)",
        anos_br[idx_2000:],
        base["BRA"]["Y"][idx_2000:],
        base["BRA"]["K"][idx_2000:],
        base["BRA"]["hL"][idx_2000:],
        alpha=0.35,
    )
    ca_kr_rec = decompor_contabilidade_crescimento(
        "Coreia (rec.)",
        anos_kr[idx_2000:],
        base["KOR"]["Y"][idx_2000:],
        base["KOR"]["K"][idx_2000:],
        base["KOR"]["hL"][idx_2000:],
        alpha=0.35,
    )

    # 4. Filtro HP e Lei de Okun
    anos_c_br = [int(a) for a in base["BRA"].get("anos_ciclo", base["BRA"]["anos"])]
    Y_c_br = base["BRA"].get("Y_ciclo", base["BRA"]["Y"])
    u_c_br = base["BRA"].get("u_ciclo", base["BRA"]["u"])

    anos_c_kr = [int(a) for a in base["KOR"].get("anos_ciclo", base["KOR"]["anos"])]
    Y_c_kr = base["KOR"].get("Y_ciclo", base["KOR"]["Y"])
    u_c_kr = base["KOR"].get("u_ciclo", base["KOR"]["u"])

    ciclo_br = estimar_lei_de_okun(anos_c_br, Y_c_br, u_c_br, lamb_hp=100.0, pais="Brasil")
    ciclo_kr = estimar_lei_de_okun(anos_c_kr, Y_c_kr, u_c_kr, lamb_hp=100.0, pais="Coreia do Sul")

    # 5. Motor 4: Fronteiras 2025-2026 (Teorema de Hulten / IA, Demografia e Clima)
    hulten_setores, hulten_ptf_10a_pct, hulten_anual_pp = calcular_teorema_hulten_ia()
    cenarios_ia_demog = simular_ia_e_demografia(
        horizonte=30,
        ano_inicial=2025,
        alpha=0.35,
        s_base=0.19,
        delta=0.05,
        g_estrutural_base=0.010,
        acemoglu_anual_bonus=hulten_anual_pp / 100.0,
    )
    ramsey_clima = calcular_ramsey_climatico(dano_futuro_mi=1000.0, horizonte_anos=100)

    # 6. Relatório Executivo
    imprimir_relatorio_executivo(
        params_base=params_base,
        ss_base=ss_base,
        ss_s_alto=ss_s_alto,
        traj_base=traj_base,
        traj_choque_s=traj_choque_s,
        traj_choque_ptf=traj_choque_ptf,
        contabilidade=(ca_br_full, ca_kr_full, ca_br_rec, ca_kr_rec),
        ciclo_br=ciclo_br,
        ciclo_kr=ciclo_kr,
        hulten_setores=hulten_setores,
        hulten_ptf_10a_pct=hulten_ptf_10a_pct,
        hulten_anual_pp=hulten_anual_pp,
        cenarios_ia_demog=cenarios_ia_demog,
        ramsey_clima=ramsey_clima,
        fonte_dados=fonte_dados,
    )


def main() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        try:
            sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        except OSError:
            pass

    parser = argparse.ArgumentParser(
        description="Simulador Macroeconômico Integrado (Solow-Swan, PTF, Filtro HP e Lei de Okun)."
    )
    parser.add_argument(
        "--online",
        action="store_true",
        help="Tenta baixar PIB real e desemprego da API do Banco Mundial antes do fallback offline.",
    )
    parser.add_argument(
        "--pais",
        default="BRA",
        choices=["BRA", "KOR"],
        help="Código ISO-3 do país para consulta online (padrão: BRA).",
    )
    args = parser.parse_args()
    executar_simulacao(usar_online=args.online, codigo_pais_online=args.pais)


if __name__ == "__main__":
    main()
