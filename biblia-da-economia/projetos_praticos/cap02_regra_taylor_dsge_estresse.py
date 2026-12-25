#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
================================================================================
A BÍBLIA INTEGRADA DA ECONOMIA, FINANÇAS E INTELIGÊNCIA DECISÓRIA
Capítulo 2 — Projeto Prático: Política Monetária, DSGE, Dívida Pública e Câmbio
================================================================================

Arquivo: projetos_praticos/cap02_regra_taylor_dsge_estresse.py
Autoria: Corpo Editorial Interdisciplinar (Economia Quantitativa, CFA, ML)
Requisitos: Python 3.9+ (biblioteca padrão garantida; usa NumPy se disponível)

MÓDULOS IMPLEMENTADOS:
  1. Provedor de Dados Macroeconômicos (Padrão API BCB/SGS & FRED + Modo Offline)
  2. Simulador do Modelo Novo-Keynesiano de 3 Equações (IS Dinâmica + NKPC +
     Regra de Taylor), diagnóstico de determinância (Blanchard-Kahn / Woodford)
     e comparação de regimes: Princípio de Taylor respeitado vs. violado.
  3. Simulador Estocástico de Sustentabilidade da Dívida Pública (Fan Chart /
     Monte Carlo com choques correlacionados via Cholesky e feedback de risco).
  4. Motor de Paridade Coberta/Descoberta de Juros (CIP/UIP), Carry Trade e
     Teste de Estresse de Descasamento Cambial Corporativo (Hedged vs Unhedged).
  5. Módulo Fazenda / Tesouro Nacional (2025-2026): Simulador do Arcabouço
     Fiscal Brasileiro (LC nº 200/2023 — bandas 0,6% a 2,5%, gatilho 70%->50%,
     piso de investimento e compressão discricionária) + Gestão Ativa da Dívida
     Pública (PAF: LFT vs. Prefixado vs. NTN-B sob choques de Selic/IPCA/Câmbio
     e teste de suficiência do Colchão de Liquidez).

Uso via CLI:
  python cap02_regra_taylor_dsge_estresse.py
  python cap02_regra_taylor_dsge_estresse.py --simulations 5000 --seed 42
  python cap02_regra_taylor_dsge_estresse.py --live
================================================================================
"""

from __future__ import annotations

import argparse
import json
import math
import random
import statistics
import sys
import urllib.error
import urllib.request
from dataclasses import dataclass
from typing import Dict, List, Optional, Tuple

try:
    import numpy as np  # type: ignore

    HAS_NUMPY = True
except ImportError:
    np = None  # type: ignore
    HAS_NUMPY = False


# ==============================================================================
# 1. PROVEDOR DE DADOS MACROECONÔMICOS (API REAL + FALLBACK OFFLINE DETERMINÍSTICO)
# ==============================================================================


@dataclass
class MacroSnapshot:
    """Instantâneo macroeconômico para calibração dos modelos do Capítulo 2."""

    source: str
    selic_aa: float          # Taxa básica doméstica (% a.a., em decimal)
    ipca_12m: float          # Inflação doméstica acumulada 12m (decimal)
    meta_inflacao: float     # Meta de inflação do BC (decimal)
    fed_funds_aa: float      # Taxa básica externa - EUA (decimal)
    ptax_spot: float         # Câmbio nominal R$/US$
    divida_bruta_pib: float  # Relação Dívida Bruta / PIB (decimal)
    crescimento_pib: float   # Crescimento real esperado do PIB (decimal)
    primario_pib: float      # Resultado primário estrutural / PIB (decimal)


class MacroDataProvider:
    """
    Cliente para ingestão de séries reais do Banco Central do Brasil (API SGS)
    com fallback offline determinístico calibrado para a economia brasileira.
    """

    BCB_SGS_URL = (
        "https://api.bcb.gov.br/dados/serie/bcdata.sgs.{serie}/dados/ultimos/{n}?formato=json"
    )

    @staticmethod
    def _fetch_bcb_last_value(serie_id: int, timeout: float = 4.0) -> Optional[float]:
        url = MacroDataProvider.BCB_SGS_URL.format(serie=serie_id, n=1)
        req = urllib.request.Request(
            url,
            headers={"User-Agent": "BibliaEconomiaQuantitativa/2.0"},
        )
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                payload = json.loads(resp.read().decode("utf-8"))
                if payload and isinstance(payload, list):
                    return float(str(payload[-1]["valor"]).replace(",", "."))
        except (urllib.error.URLError, TimeoutError, ValueError, KeyError, json.JSONDecodeError):
            return None
        return None

    @classmethod
    def load_snapshot(cls, live: bool = False) -> MacroSnapshot:
        """
        Carrega snapshot macroeconômico. Em modo `live=True`, tenta consultar
        a API pública do BCB/SGS (séries 432=Selic, 13522=IPCA 12m, 1=PTAX,
        13762=DBGG/PIB). Em caso de indisponibilidade ou `live=False`, utiliza
        calibração de referência determinística.
        """
        # Parâmetros de referência realistas (Economia Emergente / Brasil)
        default = MacroSnapshot(
            source="Modo Offline Determinístico (Calibração Referência Brasil)",
            selic_aa=0.1125,          # 11,25% a.a.
            ipca_12m=0.0450,          # 4,50% a.a.
            meta_inflacao=0.0300,     # 3,00% a.a.
            fed_funds_aa=0.0450,      # 4,50% a.a.
            ptax_spot=5.60,           # R$ 5,60 / US$
            divida_bruta_pib=0.780,   # 78,0% do PIB
            crescimento_pib=0.022,    # 2,2% a.a.
            primario_pib=-0.005,      # -0,5% do PIB (déficit primário)
        )

        if not live:
            return default

        selic = cls._fetch_bcb_last_value(432)
        ipca12 = cls._fetch_bcb_last_value(13522)
        ptax = cls._fetch_bcb_last_value(1)
        dbgg = cls._fetch_bcb_last_value(13762)

        fetched_any = any(v is not None for v in (selic, ipca12, ptax, dbgg))
        if not fetched_any:
            return MacroSnapshot(
                source="Fallback Offline (API BCB/SGS indisponível no ambiente)",
                selic_aa=default.selic_aa,
                ipca_12m=default.ipca_12m,
                meta_inflacao=default.meta_inflacao,
                fed_funds_aa=default.fed_funds_aa,
                ptax_spot=default.ptax_spot,
                divida_bruta_pib=default.divida_bruta_pib,
                crescimento_pib=default.crescimento_pib,
                primario_pib=default.primario_pib,
            )

        return MacroSnapshot(
            source="API Real BCB/SGS (com fallback parcial para séries ausentes)",
            selic_aa=(selic / 100.0) if selic is not None else default.selic_aa,
            ipca_12m=(ipca12 / 100.0) if ipca12 is not None else default.ipca_12m,
            meta_inflacao=default.meta_inflacao,
            fed_funds_aa=default.fed_funds_aa,
            ptax_spot=ptax if ptax is not None else default.ptax_spot,
            divida_bruta_pib=(dbgg / 100.0) if dbgg is not None else default.divida_bruta_pib,
            crescimento_pib=default.crescimento_pib,
            primario_pib=default.primario_pib,
        )


# ==============================================================================
# 2. MODELO NOVO-KEYNESIANO DE 3 EQUAÇÕES (IS DINÂMICA + NKPC + REGRA DE TAYLOR)
# ==============================================================================


@dataclass
class NKParameters:
    """
    Parâmetros estruturais do Modelo Novo-Keynesiano (Woodford / Galí / Hall):
      - IS Dinâmica: x_t = E_t[x_{t+1}] - (1/sigma) * (i_t - E_t[pi_{t+1}] - r_star) + e_y
      - NKPC:        pi_t = beta * E_t[pi_{t+1}] + kappa * x_t + u_t
      - Taylor:      i_t = r_star + pi_t + phi_pi * (pi_t - pi_star) + phi_y * x_t
        (Nota: coeficiente total sobre inflação é psi_pi = 1 + phi_pi.
         Princípio de Taylor: phi_pi > 0 <=> psi_pi > 1.)
    """

    beta: float = 0.99       # Fator de desconto intertemporal trimestral
    sigma: float = 1.50      # Aversão relativa ao risco (1/sigma = EIS)
    kappa: float = 0.18      # Inclinação da Curva de Phillips (função da rigidez de Calvo)
    r_star: float = 0.045    # Juro real neutro anualizado (4,5% a.a.)
    pi_star: float = 0.030   # Meta de inflação anualizada (3,0% a.a.)
    rho_u: float = 0.70      # Persistência AR(1) do choque de custos (cost-push)
    omega_adapt: float = 0.65  # Peso inercial/adaptativo no bloco de expectativas híbridas


@dataclass
class NKSimulationResult:
    regime_name: str
    phi_pi: float
    phi_y: float
    psi_pi_total: float
    bullard_mitra_lhs: float
    is_determinate: bool
    eigenvalues_mod: Tuple[float, float]
    muc_pi_coef: Optional[float]
    muc_x_coef: Optional[float]
    periods: List[int]
    pi_path: List[float]        # Inflação anualizada (% em decimal)
    x_path: List[float]         # Hiato do produto (decimal)
    i_path: List[float]         # Juro nominal anualizado (decimal)
    r_real_path: List[float]    # Juro real ex-post (decimal)
    cumulative_output_loss: float
    peak_inflation: float
    terminal_inflation: float


class NewKeynesianSimulator:
    """
    Analisa determinância (condição de Blanchard-Kahn / Bullard-Mitra-Woodford),
    solução analítica sob Expectativas Racionais (Método dos Coeficientes a
    Determinar) e dinâmica temporal sob expectativas híbridas (inércia + ancoragem)
    ante um choque inflacionário adverso (cost-push shock).
    """

    def __init__(self, params: NKParameters) -> None:
        self.p = params

    def check_blanchard_kahn(self, phi_pi: float, phi_y: float) -> Tuple[bool, float, Tuple[float, float]]:
        """
        Verifica a condição exata de determinância de Bullard & Mitra (2002) /
        Woodford (2003) para a regra contemporânea:
          i_t = r* + pi_t + phi_pi*(pi_t - pi*) + phi_y*x_t
        Substituindo na IS e NKPC, obtemos o sistema forward-looking:
          A_0 * z_t = A_1 * E_t[z_{t+1}] + B * shocks_t, com z_t = [x_t, pi_t]'.
        A determinância requer ambos os autovalores de M = A_0^{-1} A_1 dentro
        do círculo unitário (equivalente a ambos os autovalores de A_1^{-1} A_0
        fora do círculo unitário, pois há 2 variáveis jump e 0 pré-determinadas).
        A condição analítica exata é: kappa * phi_pi + (1 - beta) * phi_y > 0.
        """
        p = self.p
        psi_pi = 1.0 + phi_pi
        bm_lhs = p.kappa * phi_pi + (1.0 - p.beta) * phi_y

        # Matriz A_0 = [[1 + phi_y/sigma, psi_pi/sigma], [-kappa, 1]]
        # Matriz A_1 = [[1, 1/sigma], [0, beta]]
        # Calculamos os autovalores de M = A_0^{-1} * A_1 (determinância <=> max|lambda(M)| < 1)
        a00 = 1.0 + phi_y / p.sigma
        a01 = psi_pi / p.sigma
        a10 = -p.kappa
        a11 = 1.0
        det_a0 = a00 * a11 - a01 * a10

        # A_0^{-1}
        inv00 = a11 / det_a0
        inv01 = -a01 / det_a0
        inv10 = -a10 / det_a0
        inv11 = a00 / det_a0

        # M = A_0^{-1} * A_1
        m00 = inv00 * 1.0 + inv01 * 0.0
        m01 = inv00 * (1.0 / p.sigma) + inv01 * p.beta
        m10 = inv10 * 1.0 + inv11 * 0.0
        m11 = inv10 * (1.0 / p.sigma) + inv11 * p.beta

        trace_m = m00 + m11
        det_m = m00 * m11 - m01 * m10
        disc = trace_m * trace_m - 4.0 * det_m

        if disc >= 0.0:
            sq = math.sqrt(disc)
            ev1 = abs(0.5 * (trace_m + sq))
            ev2 = abs(0.5 * (trace_m - sq))
        else:
            mod = math.sqrt(max(det_m, 0.0))
            ev1 = mod
            ev2 = mod

        # Autovalores do sistema na forma forward E_t[z_{t+1}] = M^{-1} z_t:
        inv_ev1 = (1.0 / ev1) if ev1 > 1e-12 else float("inf")
        inv_ev2 = (1.0 / ev2) if ev2 > 1e-12 else float("inf")
        is_det = (bm_lhs > 0.0) and (max(ev1, ev2) < 1.0)
        return is_det, bm_lhs, (min(inv_ev1, inv_ev2), max(inv_ev1, inv_ev2))

    def solve_rational_expectations_muc(
        self, phi_pi: float, phi_y: float
    ) -> Tuple[Optional[float], Optional[float]]:
        """
        Solução de equilíbrio único (Minimum State Variable - MSV) sob Expectativas
        Racionais para choque de custos AR(1): u_t = rho_u * u_{t-1} + eps_t.
        Supõe pi_hat_t = c_pi * u_t e x_t = c_x * u_t.
        """
        is_det, _, _ = self.check_blanchard_kahn(phi_pi, phi_y)
        if not is_det:
            return None, None

        p = self.p
        psi_pi = 1.0 + phi_pi
        # Da IS: (1 - rho_u + phi_y/sigma)*c_x + ((psi_pi - rho_u)/sigma)*c_pi = 0
        # Da NKPC: (1 - beta*rho_u)*c_pi - kappa*c_x = 1
        denom = (1.0 - p.beta * p.rho_u) * (1.0 - p.rho_u + phi_y / p.sigma) + (
            p.kappa * (psi_pi - p.rho_u) / p.sigma
        )
        c_pi = (1.0 - p.rho_u + phi_y / p.sigma) / denom
        c_x = -((psi_pi - p.rho_u) / p.sigma) / denom
        return c_pi, c_x

    def simulate_cost_push_shock(
        self,
        regime_name: str,
        phi_pi: float,
        phi_y: float,
        shock_u0: float = 0.020,   # Choque inflacionário inicial de +2,0 p.p.
        horizon: int = 20,         # 20 trimestres (5 anos)
    ) -> NKSimulationResult:
        """
        Simula a trajetória dinâmica trimestral após um choque de custos (u_0 = +2,0 p.p.)
        com expectativas híbridas (parte ancorada na meta quando há credibilidade,
        parte adaptativa/inercial), evidenciando o mecanismo econômico do Princípio
        de Taylor:
          - Se phi_pi > 0: juro nominal sobe MAIS que a inflação -> juro real SOBE
            -> hiato do produto fica negativo -> inflação converge à meta.
          - Se phi_pi < 0: juro nominal sobe MENOS que a inflação -> juro real CAI
            -> economia superaquece -> espiral inflacionária desancorada.
        """
        p = self.p
        is_det, bm_lhs, evs = self.check_blanchard_kahn(phi_pi, phi_y)
        c_pi, c_x = self.solve_rational_expectations_muc(phi_pi, phi_y)

        # Em regimes sem credibilidade (violação de Taylor), a ancoragem desaparece
        anchor_weight = (1.0 - p.omega_adapt) if is_det else 0.05
        adapt_weight = 1.0 - anchor_weight

        periods: List[int] = []
        pi_path: List[float] = []
        x_path: List[float] = []
        i_path: List[float] = []
        r_real_path: List[float] = []

        # Estado inicial estacionário (t = 0 antes do choque)
        pi_prev = p.pi_star
        x_prev = 0.0
        u_t = shock_u0

        for t in range(1, horizon + 1):
            # Formação de expectativas de inflação e hiato
            pi_exp = anchor_weight * p.pi_star + adapt_weight * pi_prev
            x_exp = 0.50 * x_prev  # Persistência moderada das expectativas de atividade

            # Resolução simultânea em t do sistema linear 2x2 (x_t, pi_t):
            # (1) x_t = x_exp - (1/sigma)*(i_t - pi_exp - r*)
            #     onde i_t = r* + pi_t + phi_pi*(pi_t - pi*) + phi_y*x_t
            #     => (1 + phi_y/sigma)*x_t + ((1 + phi_pi)/sigma)*pi_t
            #        = x_exp + (1/sigma)*(pi_exp + phi_pi*pi*)
            # (2) -kappa*x_t + pi_t = beta*pi_exp + (1 - beta)*pi* + u_t
            #     (nota: termo (1-beta)*pi* garante estado estacionário exato em pi=pi*, x=0)
            a11 = 1.0 + phi_y / p.sigma
            a12 = (1.0 + phi_pi) / p.sigma
            b1 = x_exp + (pi_exp + phi_pi * p.pi_star) / p.sigma

            a21 = -p.kappa
            a22 = 1.0
            b2 = p.beta * pi_exp + (1.0 - p.beta) * p.pi_star + u_t

            det = a11 * a22 - a12 * a21
            x_t = (b1 * a22 - a12 * b2) / det
            pi_t = (a11 * b2 - b1 * a21) / det

            # Regra de Taylor (com piso efetivo do Zero Lower Bound opcional)
            i_t = max(0.0, p.r_star + pi_t + phi_pi * (pi_t - p.pi_star) + phi_y * x_t)
            r_real_t = i_t - pi_t

            periods.append(t)
            pi_path.append(pi_t)
            x_path.append(x_t)
            i_path.append(i_t)
            r_real_path.append(r_real_t)

            # Atualiza estado e decaimento do choque AR(1)
            pi_prev = pi_t
            x_prev = x_t
            u_t *= p.rho_u

        # Custo acumulado de produto (soma de hiato negativo / 4 para equivalência anual)
        cum_loss = sum(min(0.0, x) for x in x_path) / 4.0

        return NKSimulationResult(
            regime_name=regime_name,
            phi_pi=phi_pi,
            phi_y=phi_y,
            psi_pi_total=1.0 + phi_pi,
            bullard_mitra_lhs=bm_lhs,
            is_determinate=is_det,
            eigenvalues_mod=evs,
            muc_pi_coef=c_pi,
            muc_x_coef=c_x,
            periods=periods,
            pi_path=pi_path,
            x_path=x_path,
            i_path=i_path,
            r_real_path=r_real_path,
            cumulative_output_loss=cum_loss,
            peak_inflation=max(pi_path),
            terminal_inflation=pi_path[-1],
        )


# ==============================================================================
# 3. SIMULADOR ESTOCÁSTICO DE SUSTENTABILIDADE DA DÍVIDA PÚBLICA (FAN CHART)
# ==============================================================================


@dataclass
class DebtScenarioConfig:
    """Configuração de um cenário de dinâmica fiscal (Dívida/PIB)."""

    name: str
    b0: float                  # Dívida inicial / PIB (ex: 0.78)
    r_mean: float              # Juro real médio esperado (ex: 0.060)
    g_mean: float              # Crescimento real médio do PIB (ex: 0.022)
    s_mean: float              # Superávit primário médio / PIB (ex: -0.005)
    r_std: float = 0.018       # Volatilidade anual do juro real
    g_std: float = 0.020       # Volatilidade anual do crescimento do PIB
    s_std: float = 0.010       # Volatilidade anual do primário
    # Matriz de correlação macroeconômica realista (r, g, s):
    # Recessão (g cai) -> prêmio de risco sobe (r sobe, rho_rg < 0)
    #                  -> arrecadação cai (s cai, rho_gs > 0)
    rho_rg: float = -0.55
    rho_rs: float = -0.40
    rho_gs: float = 0.60
    # Feedback não-linear de Dominância Fiscal / Prêmio de Risco:
    # Acima de `debt_threshold`, cada +10 p.p. de Dívida/PIB eleva r_t em risk_slope*10 p.p.
    debt_threshold: float = 0.85
    risk_slope: float = 0.12   # +1,2 p.p. de juro real para cada +10 p.p. acima de 85% PIB


@dataclass
class DebtFanChartResult:
    scenario_name: str
    horizon_years: int
    n_simulations: int
    b0: float
    stabilizing_primary_surplus: float
    r_minus_g_spread: float
    years: List[int]
    p10: List[float]
    p25: List[float]
    p50: List[float]
    p75: List[float]
    p90: List[float]
    prob_above_100pct: float
    prob_rising_debt: float
    terminal_mean: float


def _cholesky_3x3(c00: float, c01: float, c02: float, c11: float, c12: float, c22: float) -> Tuple[Tuple[float, ...], ...]:
    """Decomposição de Cholesky exata 3x3 em Python puro (sem dependências externas)."""
    l00 = math.sqrt(c00)
    l10 = c01 / l00
    l20 = c02 / l00
    l11 = math.sqrt(max(c11 - l10 * l10, 1e-12))
    l21 = (c12 - l20 * l10) / l11
    l22 = math.sqrt(max(c22 - l20 * l20 - l21 * l21, 1e-12))
    return (
        (l00, 0.0, 0.0),
        (l10, l11, 0.0),
        (l20, l21, l22),
    )


def _percentile(sorted_vals: List[float], q: float) -> float:
    """Calcula percentil q (0..100) com interpolação linear."""
    n = len(sorted_vals)
    pos = (q / 100.0) * (n - 1)
    lo = int(math.floor(pos))
    hi = int(math.ceil(pos))
    if lo == hi:
        return sorted_vals[lo]
    frac = pos - lo
    return sorted_vals[lo] * (1.0 - frac) + sorted_vals[hi] * frac


class DebtSustainabilitySimulator:
    """
    Simulador Monte Carlo da Equação Dinâmica da Dívida Pública:
      b_t = ((1 + r_t) / (1 + g_t)) * b_{t-1} - s_t
    com choques correlacionados em (r, g, s) e mecanismo de prêmio de risco
    endógeno (dominância fiscal / efeito bola de neve).
    """

    @staticmethod
    def stabilizing_surplus(b0: float, r: float, g: float) -> float:
        """s* = ((r - g) / (1 + g)) * b0."""
        return ((r - g) / (1.0 + g)) * b0

    @classmethod
    def run_monte_carlo(
        cls,
        cfg: DebtScenarioConfig,
        horizon_years: int = 10,
        n_simulations: int = 5000,
        seed: int = 42,
    ) -> DebtFanChartResult:
        s_stab = cls.stabilizing_surplus(cfg.b0, cfg.r_mean, cfg.g_mean)
        L = _cholesky_3x3(1.0, cfg.rho_rg, cfg.rho_rs, 1.0, cfg.rho_gs, 1.0)

        # Armazena trajetórias por ano: trajectories[t] tem tamanho n_simulations
        trajectories: List[List[float]] = [[] for _ in range(horizon_years + 1)]

        if HAS_NUMPY:
            rng = np.random.default_rng(seed)
            L_mat = np.array(L, dtype=float)
            b_curr = np.full(n_simulations, cfg.b0, dtype=float)
            trajectories[0] = b_curr.tolist()

            for t in range(1, horizon_years + 1):
                z = rng.standard_normal((n_simulations, 3))
                corr = z @ L_mat.T
                # Prêmio de risco endógeno quando a dívida ultrapassa o limiar
                risk_addon = np.maximum(0.0, b_curr - cfg.debt_threshold) * cfg.risk_slope
                r_t = cfg.r_mean + risk_addon + cfg.r_std * corr[:, 0]
                g_t = np.maximum(-0.12, cfg.g_mean + cfg.g_std * corr[:, 1])
                s_t = cfg.s_mean + cfg.s_std * corr[:, 2]

                b_curr = ((1.0 + r_t) / (1.0 + g_t)) * b_curr - s_t
                b_curr = np.clip(b_curr, 0.0, 3.0)  # Teto numérico de 300% PIB (default)
                trajectories[t] = b_curr.tolist()
        else:
            rng_py = random.Random(seed)
            b_vec = [cfg.b0] * n_simulations
            trajectories[0] = list(b_vec)

            for t in range(1, horizon_years + 1):
                next_vec = [0.0] * n_simulations
                for i in range(n_simulations):
                    z0 = rng_py.gauss(0.0, 1.0)
                    z1 = rng_py.gauss(0.0, 1.0)
                    z2 = rng_py.gauss(0.0, 1.0)
                    e_r = L[0][0] * z0
                    e_g = L[1][0] * z0 + L[1][1] * z1
                    e_s = L[2][0] * z0 + L[2][1] * z1 + L[2][2] * z2

                    b_prev = b_vec[i]
                    risk_addon = max(0.0, b_prev - cfg.debt_threshold) * cfg.risk_slope
                    r_t = cfg.r_mean + risk_addon + cfg.r_std * e_r
                    g_t = max(-0.12, cfg.g_mean + cfg.g_std * e_g)
                    s_t = cfg.s_mean + cfg.s_std * e_s

                    b_new = ((1.0 + r_t) / (1.0 + g_t)) * b_prev - s_t
                    next_vec[i] = min(3.0, max(0.0, b_new))
                b_vec = next_vec
                trajectories[t] = list(b_vec)

        years = list(range(0, horizon_years + 1))
        p10, p25, p50, p75, p90 = [], [], [], [], []
        for t in years:
            sv = sorted(trajectories[t])
            p10.append(_percentile(sv, 10))
            p25.append(_percentile(sv, 25))
            p50.append(_percentile(sv, 50))
            p75.append(_percentile(sv, 75))
            p90.append(_percentile(sv, 90))

        terminal = trajectories[-1]
        prob_gt_100 = sum(1 for v in terminal if v >= 1.00) / n_simulations
        prob_rising = sum(1 for v in terminal if v > cfg.b0) / n_simulations

        return DebtFanChartResult(
            scenario_name=cfg.name,
            horizon_years=horizon_years,
            n_simulations=n_simulations,
            b0=cfg.b0,
            stabilizing_primary_surplus=s_stab,
            r_minus_g_spread=cfg.r_mean - cfg.g_mean,
            years=years,
            p10=p10,
            p25=p25,
            p50=p50,
            p75=p75,
            p90=p90,
            prob_above_100pct=prob_gt_100,
            prob_rising_debt=prob_rising,
            terminal_mean=statistics.fmean(terminal),
        )


# ==============================================================================
# 4. PARIDADE DE JUROS (CIP/UIP), CARRY TRADE E ESTRESSE DE DESCASAMENTO CAMBIAL
# ==============================================================================


@dataclass
class ParityAnalysis:
    spot: float
    i_dom: float
    i_for: float
    tenor_years: float
    cip_forward: float
    market_forward: float
    cip_basis_bps: float            # Desvio da CIP (cross-currency basis em bps)
    uip_implied_dep: float          # Depreciação cambial implícita pela UIP
    carry_expected_return: float    # Retorno esperado do Carry Trade (se spot estável)
    carry_breakeven_spot: float     # Câmbio que zera o ganho do Carry Trade


@dataclass
class CorporateFXProfile:
    """Perfil financeiro de uma corporação em economia emergente com dívida em US$."""

    company_name: str
    ebitda_brl_mm: float            # EBITDA anual base em R$ milhões
    export_revenue_share: float     # Parcela do EBITDA naturalmente indexada ao US$ (hedge natural)
    debt_brl_mm: float              # Dívida em moeda local (pós-fixada CDI/Selic) em R$ milhões
    debt_usd_mm: float              # Dívida em dólar (US$ milhões)
    cash_brl_mm: float              # Caixa em R$ milhões
    hedge_ratio_usd: float          # Fração da dívida em US$ protegida via Swap/NDF (0 a 1)
    usd_coupon_rate: float          # Taxa da dívida em US$ (ex: SOFR + spread)
    brl_spread_over_selic: float    # Spread da dívida local sobre a Selic
    covenant_max_net_debt_ebitda: float = 3.50


@dataclass
class StressRow:
    scenario: str
    fx_shock_pct: float
    rate_shock_bps: int
    new_fx: float
    unhedged_leverage: float
    hedged_leverage: float
    unhedged_dscr: float
    hedged_dscr: float
    unhedged_breach: bool
    hedged_breach: bool
    equity_hit_unhedged_brl_mm: float


class OpenEconomyStressEngine:
    """
    Calcula Paridade Coberta (CIP), Paridade Descoberta (UIP), Payoff de Carry Trade
    e realiza Testes de Estresse de Descasamento Cambial (Crises de 3ª Geração).
    """

    @staticmethod
    def analyze_interest_parity(
        spot: float,
        i_dom: float,
        i_for: float,
        tenor_years: float = 1.0,
        market_forward_override: Optional[float] = None,
    ) -> ParityAnalysis:
        cip_fwd = spot * ((1.0 + i_dom) ** tenor_years) / ((1.0 + i_for) ** tenor_years)
        # Em escassez de liquidez USD (Du, Tepper & Verdelhan 2018), a taxa sintética
        # em dólar (cupom cambial) supera a taxa externa direta => forward de mercado
        # abaixo do CIP teórico e cross-currency basis NEGATIVO (~ -35 bps).
        mkt_fwd = market_forward_override if market_forward_override is not None else cip_fwd / 1.0035

        # Basis em pontos-base anualizados: taxa implícita de dólar no mercado vs taxa externa
        implied_for = ((1.0 + i_dom) ** tenor_years) * (spot / mkt_fwd) - 1.0
        actual_for = ((1.0 + i_for) ** tenor_years) - 1.0
        basis_bps = ((actual_for - implied_for) / tenor_years) * 10_000.0

        uip_dep = (cip_fwd / spot) - 1.0
        # Carry trade: toma emprestado em moeda externa (i_for) e aplica em doméstica (i_dom)
        # Se spot permanece constante (Random Walk / Puzzle de Fama):
        carry_ret = ((1.0 + i_dom) ** tenor_years) / ((1.0 + i_for) ** tenor_years) - 1.0

        return ParityAnalysis(
            spot=spot,
            i_dom=i_dom,
            i_for=i_for,
            tenor_years=tenor_years,
            cip_forward=cip_fwd,
            market_forward=mkt_fwd,
            cip_basis_bps=basis_bps,
            uip_implied_dep=uip_dep,
            carry_expected_return=carry_ret,
            carry_breakeven_spot=cip_fwd,
        )

    @staticmethod
    def run_corporate_fx_stress(
        corp: CorporateFXProfile,
        spot_base: float,
        selic_base: float,
        cip_forward: float,
    ) -> List[StressRow]:
        """
        Testa choques combinados de desvalorização cambial (ex: Dornbusch overshooting
        / crise de 3ª geração) e aperto monetário emergencial do BC.
        """
        scenarios = [
            ("Base (Sem Choque)", 0.00, 0),
            ("Estresse Moderado (Risk-Off)", 0.15, 150),
            ("Choque Cambial Severo (Overshooting)", 0.30, 350),
            ("Crise Sistêmica (3ª Geração / Sudden Stop)", 0.50, 550),
        ]

        results: List[StressRow] = []
        for label, fx_shock, rate_bps in scenarios:
            new_fx = spot_base * (1.0 + fx_shock)
            new_selic = selic_base + rate_bps / 10_000.0

            # Efeito sobre o EBITDA: parcela exportadora cresce com a depreciação cambial,
            # mas a parcela doméstica sofre contração pela alta de juros.
            domestic_contraction = max(0.75, 1.0 - 0.015 * (rate_bps / 100.0))
            ebitda_stress = corp.ebitda_brl_mm * (
                corp.export_revenue_share * (1.0 + fx_shock)
                + (1.0 - corp.export_revenue_share) * domestic_contraction
            )

            # 1) Cenário SEM HEDGE (Unhedged)
            usd_debt_brl_unh = corp.debt_usd_mm * new_fx
            total_debt_unh = corp.debt_brl_mm + usd_debt_brl_unh
            net_debt_unh = total_debt_unh - corp.cash_brl_mm
            lev_unh = net_debt_unh / ebitda_stress

            interest_unh = (
                corp.debt_brl_mm * (new_selic + corp.brl_spread_over_selic)
                + usd_debt_brl_unh * corp.usd_coupon_rate
            )
            dscr_unh = ebitda_stress / max(interest_unh, 1e-6)

            # Perda patrimonial cambial direta no principal da dívida USD
            fx_loss_unh = corp.debt_usd_mm * (new_fx - spot_base)

            # 2) Cenário COM HEDGE PARCIAL/TOTAL (Swap Dólar -> CDI + NDF no forward CIP)
            hedged_usd = corp.debt_usd_mm * corp.hedge_ratio_usd
            unhedged_usd = corp.debt_usd_mm * (1.0 - corp.hedge_ratio_usd)

            # A parcela hedgeada trava o principal em R$ ao câmbio base e paga taxa local (CDI + spread)
            hedged_principal_brl = hedged_usd * spot_base
            unhedged_principal_brl = unhedged_usd * new_fx
            total_debt_hdg = corp.debt_brl_mm + hedged_principal_brl + unhedged_principal_brl
            net_debt_hdg = total_debt_hdg - corp.cash_brl_mm
            lev_hdg = net_debt_hdg / ebitda_stress

            # Custo financeiro do swap: paga Selic + custo de basis + spread de crédito
            swap_cost_rate = new_selic + corp.brl_spread_over_selic * 0.85
            interest_hdg = (
                corp.debt_brl_mm * (new_selic + corp.brl_spread_over_selic)
                + hedged_principal_brl * swap_cost_rate
                + unhedged_principal_brl * corp.usd_coupon_rate
            )
            dscr_hdg = ebitda_stress / max(interest_hdg, 1e-6)

            results.append(
                StressRow(
                    scenario=label,
                    fx_shock_pct=fx_shock,
                    rate_shock_bps=rate_bps,
                    new_fx=new_fx,
                    unhedged_leverage=lev_unh,
                    hedged_leverage=lev_hdg,
                    unhedged_dscr=dscr_unh,
                    hedged_dscr=dscr_hdg,
                    unhedged_breach=lev_unh > corp.covenant_max_net_debt_ebitda,
                    hedged_breach=lev_hdg > corp.covenant_max_net_debt_ebitda,
                    equity_hit_unhedged_brl_mm=fx_loss_unh,
                )
            )

        return results


# ==============================================================================
# 5. MÓDULO FAZENDA / TESOURO: ARCABOUÇO FISCAL (LC 200/2023) E PAF (DPF)
# ==============================================================================


@dataclass
class FiscalFrameworkYear:
    """Resultado anual do Simulador do Arcabouço Fiscal (LC nº 200/2023)."""

    ano: int
    g_pib_pct: float
    g_rec_real_pct: float
    regra_gamma_pct: float         # 70% (normal) ou 50% (gatilho acionado)
    g_desp_real_pct: float         # Limitado à banda [0.6%, 2.5%]
    rec_pib_pct: float
    desp_pib_pct: float
    primario_pib_pct: float
    meta_primario_pct: float
    cumpriu_banda: bool            # True se primario >= meta - 0.25 p.p.
    discricionaria_pib_pct: float  # Espaço restante após obrigatórias + piso invest.
    dbgg_pib_pct: float


@dataclass
class FiscalFrameworkResult:
    """Trajetória completa de 10 anos sob as regras da LC nº 200/2023."""

    nome: str
    anos: List[FiscalFrameworkYear]
    vezes_gatilho_50: int
    dbgg_final_pct: float
    min_discricionaria_pct: float
    alerta_shutdown: bool


@dataclass(frozen=True)
class DebtPortfolioStrategy:
    """Composição da Dívida Pública Federal (DPF) segundo diretrizes do PAF."""

    nome: str
    share_lft: float               # Pós-fixada Selic (repasse 100% imediato)
    share_ntnb: float              # Indexada ao IPCA + cupom real
    share_pref: float              # Prefixada (LTN / NTN-F)
    share_fx: float                # Cambial / Dívida externa
    rollover_12m_share: float      # Fração da DPF que vence em 12 meses
    avg_maturity_years: float      # Prazo médio da DPF (anos)
    liquidity_buffer_bi: float     # Colchão de liquidez do Tesouro (R$ bi)


@dataclass(frozen=True)
class PAFStressResult:
    """Impacto fiscal em 12 meses de choques macro sobre a composição da DPF."""

    estrategia: str
    cenario: str
    custo_juros_bi: float          # Despesa financeira anualizada (R$ bi)
    delta_custo_bi: float          # Aumento vs. cenário base (R$ bi)
    delta_custo_pib_pct: float     # Aumento em % do PIB
    meses_colchao: float           # Quantos meses de vencimentos o colchão cobre


class TreasuryPolicySimulator:
    """
    Simulador institucional sob a ótica do Ministério da Fazenda e do Tesouro Nacional:
      - 4A: Regras da LC nº 200/2023 (Arcabouço Fiscal): limite real de despesa em
        70% do crescimento real da receita (50% sob gatilho de descumprimento da banda
        de +/- 0,25 p.p.), piso de 0,6%, teto de 2,5%, piso de investimentos (0,6% PIB)
        e rigidez de despesas obrigatórias (risco de compressão discricionária).
      - 4B: Gestão Ativa da Dívida Pública (PAF): custo-risco entre LFT, NTN-B e
        Prefixados sob choques de Selic, IPCA e câmbio, além da cobertura do
        Colchão de Liquidez sobre vencimentos em 12 meses.
    """

    @staticmethod
    def simulate_arcabouco(
        nome: str,
        g_pib_seq: List[float],
        g_rec_real_seq: List[float],
        r_real_seq: List[float],
        g_obrig_real: float = 0.030,
        b0: float = 0.780,
        rec0_pib: float = 0.185,
        desp0_pib: float = 0.190,
        obrig0_pib: float = 0.168,
        piso_invest_pib: float = 0.006,
    ) -> FiscalFrameworkResult:
        # Metas anuais ilustrativas de resultado primário (LDO / trajetória de convergência)
        metas = [0.000, 0.0025, 0.0050, 0.0075, 0.0100, 0.0125, 0.0150, 0.0150, 0.0150, 0.0150]
        banda_tol = 0.0025  # +/- 0,25 p.p. do PIB (LC 200/2023)

        pib = 100.0
        rec = pib * rec0_pib
        desp = pib * desp0_pib
        obrig = pib * obrig0_pib
        dbgg = b0

        gamma_atual = 0.70
        g_rec_lag = g_rec_real_seq[0]
        vezes_gatilho = 0
        rows: List[FiscalFrameworkYear] = []

        for idx in range(len(g_pib_seq)):
            ano = 2025 + idx
            g_y = g_pib_seq[idx]
            g_r = g_rec_real_seq[idx]
            r_t = r_real_seq[idx]
            meta = metas[idx]

            # Regra LC 200/2023: crescimento real da despesa = clip(gamma * g_rec_{t-1}, 0.6%, 2.5%)
            g_desp_raw = gamma_atual * g_rec_lag
            g_desp = max(0.006, min(0.025, g_desp_raw))

            pib *= 1.0 + g_y
            rec *= 1.0 + g_r
            desp *= 1.0 + g_desp
            obrig *= 1.0 + g_obrig_real

            rec_pib = rec / pib
            desp_pib = desp / pib
            primario_pib = rec_pib - desp_pib
            obrig_pib = obrig / pib
            # Espaço discricionário líquido (descontando obrigatórias e piso de investimento)
            disc_pib = desp_pib - obrig_pib - piso_invest_pib

            cumpriu = primario_pib >= (meta - banda_tol - 1e-9)

            # Dinâmica exata da DBGG/PIB
            dbgg = ((1.0 + r_t) / (1.0 + g_y)) * dbgg - primario_pib

            rows.append(
                FiscalFrameworkYear(
                    ano=ano,
                    g_pib_pct=g_y * 100.0,
                    g_rec_real_pct=g_r * 100.0,
                    regra_gamma_pct=gamma_atual * 100.0,
                    g_desp_real_pct=g_desp * 100.0,
                    rec_pib_pct=rec_pib * 100.0,
                    desp_pib_pct=desp_pib * 100.0,
                    primario_pib_pct=primario_pib * 100.0,
                    meta_primario_pct=meta * 100.0,
                    cumpriu_banda=cumpriu,
                    discricionaria_pib_pct=disc_pib * 100.0,
                    dbgg_pib_pct=dbgg * 100.0,
                )
            )

            # Gatilho para o exercício seguinte (LC 200/2023): 70% -> 50% se descumprir piso da banda
            if cumpriu:
                gamma_atual = 0.70
            else:
                gamma_atual = 0.50
                vezes_gatilho += 1
            g_rec_lag = g_r

        min_disc = min(r.discricionaria_pib_pct for r in rows)
        return FiscalFrameworkResult(
            nome=nome,
            anos=rows,
            vezes_gatilho_50=vezes_gatilho,
            dbgg_final_pct=rows[-1].dbgg_pib_pct,
            min_discricionaria_pct=min_disc,
            alerta_shutdown=(min_disc < 0.80),
        )

    @staticmethod
    def simulate_paf_debt_stress(
        dpf_total_bi: float = 7500.0,
        pib_nominal_bi: float = 12500.0,
        selic_base: float = 0.1125,
        ipca_base: float = 0.0450,
        cupom_real_ntnb: float = 0.0620,
        taxa_pref_estoque: float = 0.1150,
        taxa_fx_base: float = 0.0600,
    ) -> Tuple[List[DebtPortfolioStrategy], List[PAFStressResult]]:
        """
        Testa 3 estratégias de composição da DPF (PAF/Tesouro Nacional) diante de
        choques de Selic, IPCA e Câmbio em janela de 12 meses.

        Mecânica institucional realista:
          - LFT (Selic): 100% do estoque reprecifica imediatamente ao choque de Selic.
          - NTN-B (IPCA + cupom): correção do VNA (IPCA) repassa 100% no estoque;
            cupom real só reprecifica na parcela rolada em 12 meses.
          - Prefixado (LTN/NTN-F): taxa travada no estoque; choque de juros só incide
            sobre a fração rolada em 12 meses (`rollover_12m_share` ajustada).
          - Câmbio: choque cambial impacta imediatamente o estoque/serviço em R$.
        """
        estrategias = [
            DebtPortfolioStrategy(
                nome="1. Alta LFT (Estresse / Curto Prazo)",
                share_lft=0.48,
                share_ntnb=0.27,
                share_pref=0.21,
                share_fx=0.04,
                rollover_12m_share=0.24,
                avg_maturity_years=3.9,
                liquidity_buffer_bi=1000.0,
            ),
            DebtPortfolioStrategy(
                nome="2. Alvo PAF (Equilibrada Tesouro)",
                share_lft=0.36,
                share_ntnb=0.28,
                share_pref=0.32,
                share_fx=0.04,
                rollover_12m_share=0.20,
                avg_maturity_years=4.5,
                liquidity_buffer_bi=1050.0,
            ),
            DebtPortfolioStrategy(
                nome="3. Alongada (Baixa LFT / Alta NTN-B)",
                share_lft=0.25,
                share_ntnb=0.35,
                share_pref=0.36,
                share_fx=0.04,
                rollover_12m_share=0.17,
                avg_maturity_years=5.3,
                liquidity_buffer_bi=1100.0,
            ),
        ]

        # (nome_cenario, d_selic, d_ipca, d_pref_nova, d_fx_pct)
        cenarios = [
            ("Base (Selic 11.25% | IPCA 4.5%)", 0.000, 0.000, 0.000, 0.00),
            ("Choque Selic (+300 bps)", 0.030, 0.000, 0.032, 0.00),
            ("Estagflação (+300 IPCA / +250 Selic)", 0.025, 0.030, 0.038, 0.08),
            ("Crise Confiança (+400 Selic/+250 IPCA/+25% FX)", 0.040, 0.025, 0.050, 0.25),
        ]

        resultados: List[PAFStressResult] = []
        for est in estrategias:
            # Custo no cenário base para referência de delta
            custos_est: List[float] = []
            venc_12m = dpf_total_bi * est.rollover_12m_share
            meses_colchao = (est.liquidity_buffer_bi / venc_12m) * 12.0

            for idx_c, (cen_nome, d_selic, d_ipca, d_pref, d_fx) in enumerate(cenarios):
                selic = selic_base + d_selic
                ipca = ipca_base + d_ipca

                # 1. LFT: repasse 100% imediato
                custo_lft = dpf_total_bi * est.share_lft * selic
                # 2. NTN-B: (1 + ipca)*(1 + cupom_real_efetivo) - 1
                # Cupom real reprecifica na fração rolada (~rollover * 0.55 pois NTN-B é mais longa)
                cupom_real_ef = cupom_real_ntnb + (est.rollover_12m_share * 0.55) * (d_pref - d_ipca * 0.5)
                taxa_ntnb = (1.0 + ipca) * (1.0 + max(0.02, cupom_real_ef)) - 1.0
                custo_ntnb = dpf_total_bi * est.share_ntnb * taxa_ntnb
                # 3. Prefixado: apenas parcela rolada em 12m (ajustada para prazo mais curto de LTN)
                frac_pref_rolada = min(1.0, est.rollover_12m_share * 1.35)
                taxa_pref_ef = taxa_pref_estoque + frac_pref_rolada * d_pref
                custo_pref = dpf_total_bi * est.share_pref * taxa_pref_ef
                # 4. Cambial: juros externos + variação cambial sobre o principal em 12m
                custo_fx = dpf_total_bi * est.share_fx * ((1.0 + taxa_fx_base) * (1.0 + d_fx) - 1.0)

                custo_total = custo_lft + custo_ntnb + custo_pref + custo_fx
                custos_est.append(custo_total)
                delta = custo_total - custos_est[0]
                delta_pib = (delta / pib_nominal_bi) * 100.0

                resultados.append(
                    PAFStressResult(
                        estrategia=est.nome,
                        cenario=cen_nome,
                        custo_juros_bi=custo_total,
                        delta_custo_bi=delta,
                        delta_custo_pib_pct=delta_pib,
                        meses_colchao=meses_colchao,
                    )
                )

        return estrategias, resultados


# ==============================================================================
# 6. VISUALIZAÇÃO NO TERMINAL E RELATÓRIO ANALÍTICO INTEGRADO
# ==============================================================================


def _bar(value: float, max_val: float, width: int = 22, char: str = "#") -> str:
    if max_val <= 0:
        return ""
    filled = int(round(max(0.0, min(1.0, value / max_val)) * width))
    return char * filled + "." * (width - filled)


def print_report(
    snap: MacroSnapshot,
    nk_hawk: NKSimulationResult,
    nk_dove: NKSimulationResult,
    debt_base: DebtFanChartResult,
    debt_adj: DebtFanChartResult,
    parity: ParityAnalysis,
    corp: CorporateFXProfile,
    stress_rows: List[StressRow],
    arc_cumprido: FiscalFrameworkResult,
    arc_gatilho: FiscalFrameworkResult,
    paf_estrategias: List[DebtPortfolioStrategy],
    paf_resultados: List[PAFStressResult],
) -> None:
    sep = "=" * 86
    sub = "-" * 86

    print(sep)
    print(" A BÍBLIA INTEGRADA DA ECONOMIA, FINANÇAS E INTELIGÊNCIA DECISÓRIA")
    print(" CAPÍTULO 2 — LABORATÓRIO QUANTITATIVO: DSGE/TAYLOR, DÍVIDA PÚBLICA E CÂMBIO")
    print(sep)
    print(f"Fonte de Dados : {snap.source}")
    print(f"Engine Numérico: {'NumPy acelerado' if HAS_NUMPY else 'Python Padrão (stdlib)'}")
    print(
        f"Snapshot Macro : Selic={snap.selic_aa*100:.2f}% | IPCA 12m={snap.ipca_12m*100:.2f}% | "
        f"Meta={snap.meta_inflacao*100:.2f}% | Fed Funds={snap.fed_funds_aa*100:.2f}%"
    )
    print(
        f"                 PTAX=R${snap.ptax_spot:.2f} | DBGG/PIB={snap.divida_bruta_pib*100:.1f}% | "
        f"PIB g={snap.crescimento_pib*100:.1f}% | Primário={snap.primario_pib*100:+.1f}% PIB"
    )

    # --- BLOCO 1: MODELO NOVO-KEYNESIANO ---
    print("\n" + sep)
    print(" MÓDULO 1 — MODELO NOVO-KEYNESIANO DE 3 EQUAÇÕES (IS + NKPC + REGRA DE TAYLOR)")
    print(" Choque de Custos (Cost-Push): u_0 = +2,00 p.p. com persistência AR(1) rho_u = 0,70")
    print(sep)

    for res in (nk_hawk, nk_dove):
        status = "DETERMINADO (Equilíbrio Único / Ancorado)" if res.is_determinate else "INDETERMINADO (Violação do Princípio de Taylor!)"
        print(f"\nRegime: {res.regime_name}")
        print(
            f"  Parâmetros Taylor : phi_pi={res.phi_pi:+.2f} (resposta total psi_pi={res.psi_pi_total:.2f}), "
            f"phi_y={res.phi_y:.2f}"
        )
        print(
            f"  Diagnóstico B-K   : {status}"
        )
        print(
            f"  Condição Woodford : kappa*phi_pi + (1-beta)*phi_y = {res.bullard_mitra_lhs:+.4f} "
            f"| Autovalores |lambda| = ({res.eigenvalues_mod[0]:.3f}, {res.eigenvalues_mod[1]:.3f})"
        )
        if res.muc_pi_coef is not None and res.muc_x_coef is not None:
            print(
                f"  Solução RE (MSV)  : d(pi)/du = {res.muc_pi_coef:+.3f}, d(x)/du = {res.muc_x_coef:+.3f}"
            )
        else:
            print("  Solução RE (MSV)  : Inexistente equilíbrio único (sujeito a manchas solares / espiral).")

    print("\n" + sub)
    print(" COMPARAÇÃO DAS TRAJETÓRIAS (Trimestres Selecionados — Valores em % a.a. / % PIB)")
    print(sub)
    print(
        f"{'Trim':>4} | {'[TAYLOR ATIVO: pi]':>18} {'[Hiato x]':>10} {'[Juro r]':>9} || "
        f"{'[TAYLOR PASSIVO: pi]':>20} {'[Hiato x]':>10} {'[Juro r]':>9}"
    )
    print(sub)
    for idx in (0, 1, 2, 3, 5, 7, 11, 15, 19):
        t = nk_hawk.periods[idx]
        print(
            f"  T{t:02d} | {nk_hawk.pi_path[idx]*100:>17.2f}% {nk_hawk.x_path[idx]*100:>+9.2f}% "
            f"{nk_hawk.r_real_path[idx]*100:>8.2f}% || "
            f"{nk_dove.pi_path[idx]*100:>19.2f}% {nk_dove.x_path[idx]*100:>+9.2f}% "
            f"{nk_dove.r_real_path[idx]*100:>8.2f}%"
        )
    print(sub)
    print(
        f"Resumo Taylor ATIVO  : Pico Inflação={nk_hawk.peak_inflation*100:.2f}% | "
        f"Inflação T20={nk_hawk.terminal_inflation*100:.2f}% | "
        f"Sacrifício Acum. PIB={nk_hawk.cumulative_output_loss*100:+.2f}%"
    )
    print(
        f"Resumo Taylor PASSIVO: Pico Inflação={nk_dove.peak_inflation*100:.2f}% | "
        f"Inflação T20={nk_dove.terminal_inflation*100:.2f}% | "
        f"Desancoragem Severa (Juro real caiu na subida da inflação!)"
    )

    # --- BLOCO 2: SUSTENTABILIDADE DA DÍVIDA PÚBLICA ---
    print("\n" + sep)
    print(" MÓDULO 2 — SIMULADOR ESTOCÁSTICO DE DÍVIDA PÚBLICA (FAN CHART / MONTE CARLO)")
    print(f" Equação: b_t = ((1 + r_t)/(1 + g_t)) * b_{{t-1}} - s_t | N = {debt_base.n_simulations:,} cenários")
    print(sep)

    for dfc in (debt_base, debt_adj):
        print(f"\nCenário Fiscal: {dfc.scenario_name}")
        print(
            f"  Dívida Inicial b_0        : {dfc.b0*100:.1f}% PIB | Spread (r - g) médio: {dfc.r_minus_g_spread*100:+.2f} p.p."
        )
        print(
            f"  Primário Estabilizador s* : {dfc.stabilizing_primary_surplus*100:+.2f}% PIB ao ano"
        )
        print(
            f"  Risco Explosão (b10>=100%): {dfc.prob_above_100pct*100:.1f}% | "
            f"Prob. Dívida Crescente (b10>b0): {dfc.prob_rising_debt*100:.1f}% | "
            f"Média Ano 10: {dfc.terminal_mean*100:.1f}% PIB"
        )
        print(f"  {'Ano':>4} | {'P10':>7} {'P25':>7} {'P50 (Med)':>10} {'P75':>7} {'P90':>7} | {'Fan Chart P50 (Escala 0-150% PIB)'}")
        for yr in (0, 2, 4, 6, 8, 10):
            bar = _bar(dfc.p50[yr], 1.50, width=24)
            print(
                f"  T+{yr:<2d} | {dfc.p10[yr]*100:>6.1f}% {dfc.p25[yr]*100:>6.1f}% "
                f"{dfc.p50[yr]*100:>9.1f}% {dfc.p75[yr]*100:>6.1f}% {dfc.p90[yr]*100:>6.1f}% | [{bar}]"
            )

    # --- BLOCO 3: CIP/UIP, CARRY TRADE E ESTRESSE CAMBIAL CORPORATIVO ---
    print("\n" + sep)
    print(" MÓDULO 3 — ECONOMIA ABERTA: CIP, UIP, CARRY TRADE E DESCASAMENTO CAMBIAL")
    print(sep)
    print(
        f"Paridade de Juros (Prazo = {parity.tenor_years:.1f} ano): "
        f"Spot = R$ {parity.spot:.2f} | i_dom = {parity.i_dom*100:.2f}% | i_ext = {parity.i_for*100:.2f}%"
    )
    print(
        f"  Câmbio Futuro Teórico (CIP) : R$ {parity.cip_forward:.4f} (Depreciação implícita UIP: {parity.uip_implied_dep*100:+.2f}%)"
    )
    print(
        f"  Câmbio Futuro de Mercado    : R$ {parity.market_forward:.4f} | Cross-Currency Basis: {parity.cip_basis_bps:+.1f} bps"
    )
    print(
        f"  Carry Trade (Spot constante): Retorno Excesso Esperado = {parity.carry_expected_return*100:+.2f}% a.a. "
        f"| Breakeven = R$ {parity.carry_breakeven_spot:.2f}"
    )

    print("\n" + sub)
    print(f" TESTE DE ESTRESSE CORPORATIVO: {corp.company_name}")
    print(
        f" EBITDA Base: R$ {corp.ebitda_brl_mm:.0f}M (Exportação: {corp.export_revenue_share*100:.0f}%) | "
        f"Dívida BRL: R$ {corp.debt_brl_mm:.0f}M | Dívida USD: US$ {corp.debt_usd_mm:.0f}M | "
        f"Hedge Política: {corp.hedge_ratio_usd*100:.0f}% | Covenant: <= {corp.covenant_max_net_debt_ebitda:.2f}x"
    )
    print(sub)
    print(
        f"{'Cenário de Estresse':<42} | {'PTAX':>6} | {'DL/EB Unh':>9} {'DL/EB Hdg':>9} | "
        f"{'DSCR Unh':>8} {'DSCR Hdg':>8} | {'Status Covenant'}"
    )
    print(sub)
    for row in stress_rows:
        st_unh = "QUEBRA" if row.unhedged_breach else "OK"
        st_hdg = "QUEBRA" if row.hedged_breach else "OK"
        print(
            f"{row.scenario:<42} | {row.new_fx:>6.2f} | "
            f"{row.unhedged_leverage:>8.2f}x {row.hedged_leverage:>8.2f}x | "
            f"{row.unhedged_dscr:>7.2f}x {row.hedged_dscr:>7.2f}x | "
            f"Unh:{st_unh:<6} / Hdg:{st_hdg}"
        )
    print(sub)
    worst = stress_rows[-1]
    print(
        f"Impacto Patrimonial Cambial Direto (Unhedged no Sudden Stop): "
        f"-R$ {worst.equity_hit_unhedged_brl_mm:,.1f} milhões no patrimônio líquido."
    )

    # --- BLOCO 4: ARCABOUÇO FISCAL (LC 200/2023) E GESTÃO DA DÍVIDA (PAF/TESOURO) ---
    print("\n" + sep)
    print(" MÓDULO 4 — MINISTÉRIO DA FAZENDA: ARCABOUÇO FISCAL (LC 200/2023) E GESTÃO DA DÍVIDA (PAF)")
    print(sep)
    print(" 4A. Simulador do Arcabouço Fiscal (Banda Real [0,6% a 2,5%], Gatilho 70% -> 50% se Primário < Meta - 0,25 p.p.)")
    for res in (arc_cumprido, arc_gatilho):
        print(f"\nCenário: {res.nome}")
        print(
            f"  Acionamentos Gatilho 50%: {res.vezes_gatilho_50}x | "
            f"DBGG Final (2034): {res.dbgg_final_pct:.1f}% PIB | "
            f"Mín. Discricionária: {res.min_discricionaria_pct:.2f}% PIB "
            f"{'[ALERTA SHUTDOWN!]' if res.alerta_shutdown else '[ESPAÇO PRESERVADO]'}"
        )
        print(
            f"  {'Ano':>4} | {'g(PIB)':>6} {'g(Rec)':>6} | {'Regra':>5} {'g(Desp)':>7} | "
            f"{'Prim.':>6} {'Meta':>6} {'Banda':>6} | {'Discr.':>6} | {'DBGG/PIB':>8}"
        )
        print("  " + "-" * 80)
        for y in res.anos:
            ok_str = "OK" if y.cumpriu_banda else "GATIL."
            print(
                f"  {y.ano:>4d} | {y.g_pib_pct:>5.1f}% {y.g_rec_real_pct:>5.1f}% | "
                f"{y.regra_gamma_pct:>4.0f}% {y.g_desp_real_pct:>6.2f}% | "
                f"{y.primario_pib_pct:>+5.2f}% {y.meta_primario_pct:>+5.2f}% {ok_str:>6} | "
                f"{y.discricionaria_pib_pct:>5.2f}% | {y.dbgg_pib_pct:>7.1f}%"
            )

    print("\n" + sub)
    print(" 4B. Gestão Ativa da Dívida Pública (PAF / Tesouro Nacional — DPF R$ 7,5 tri | PIB R$ 12,5 tri)")
    print(sub)
    print(
        f"{'Estratégia DPF':<38} | {'LFT':>4} {'IPCA':>4} {'Pré':>4} {'FX':>3} | "
        f"{'Prazo':>5} | {'Venc12m':>7} | {'Colchão':>9}"
    )
    print(sub)
    for est in paf_estrategias:
        meses_c = (est.liquidity_buffer_bi / (7500.0 * est.rollover_12m_share)) * 12.0
        print(
            f"{est.nome:<38} | {est.share_lft*100:>3.0f}% {est.share_ntnb*100:>3.0f}% "
            f"{est.share_pref*100:>3.0f}% {est.share_fx*100:>2.0f}% | "
            f"{est.avg_maturity_years:>4.1f}a | {est.rollover_12m_share*100:>6.0f}% | {meses_c:>6.1f} mes"
        )

    print("\n  Sensibilidade do Serviço da Dívida em 12 Meses a Choques Macroeconômicos:")
    print(
        f"  {'Estratégia':<36} | {'Cenário de Choque':<46} | {'Custo':>7} | {'Delta':>7} | {'%PIB':>6}"
    )
    print("  " + "-" * 112)
    for r in paf_resultados:
        if r.cenario.startswith("Base") or "Selic (+300" in r.cenario or "Estagflação" in r.cenario or "Crise" in r.cenario:
            print(
                f"  {r.estrategia:<36} | {r.cenario:<46} | {r.custo_juros_bi:>5.0f}bi | "
                f"{r.delta_custo_bi:>+5.0f}bi | {r.delta_custo_pib_pct:>+5.2f}%"
            )

    print(sep)
    print(" Fim da Execução — Diagnóstico Macro-Financeiro Integrado Concluído com Sucesso.")
    print(sep)


def main() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        try:
            sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        except OSError:
            pass

    parser = argparse.ArgumentParser(
        description="Simulador Macroeconômico Integrado — Capítulo 2 (DSGE, Dívida Pública e Câmbio)"
    )
    parser.add_argument(
        "--live",
        action="store_true",
        help="Tenta buscar dados reais via API pública do BCB/SGS (fallback automático se offline).",
    )
    parser.add_argument(
        "--simulations",
        type=int,
        default=5000,
        help="Número de trajetórias Monte Carlo para o Fan Chart da dívida pública (padrão: 5000).",
    )
    parser.add_argument(
        "--seed",
        type=int,
        default=42,
        help="Semente aleatória para reprodutibilidade determinística (padrão: 42).",
    )
    args = parser.parse_args()

    # 1. Carregar snapshot macroeconômico
    snap = MacroDataProvider.load_snapshot(live=args.live)

    # 2. Simular Modelo Novo-Keynesiano de 3 Equações (Hawkish vs Passive/Dovish)
    nk_params = NKParameters(
        beta=0.99,
        sigma=1.50,
        kappa=0.18,
        r_star=0.045,
        pi_star=snap.meta_inflacao,
        rho_u=0.70,
        omega_adapt=0.65,
    )
    nk_sim = NewKeynesianSimulator(nk_params)
    nk_hawk = nk_sim.simulate_cost_push_shock(
        regime_name="Banco Central Crível (Princípio de Taylor Ativo: Volcker / Metas)",
        phi_pi=0.75,   # Resposta total psi_pi = 1.75 > 1
        phi_y=0.25,
        shock_u0=0.020,
        horizon=20,
    )
    nk_dove = nk_sim.simulate_cost_push_shock(
        regime_name="Banco Central Passivo (Violação de Taylor / Dominância Fiscal)",
        phi_pi=-0.35,  # Resposta total psi_pi = 0.65 < 1
        phi_y=0.25,
        shock_u0=0.020,
        horizon=20,
    )

    # 3. Simular Sustentabilidade da Dívida Pública (Cenário Inercial vs Consolidação Fiscal)
    cfg_base = DebtScenarioConfig(
        name="Trajetória Inercial (Déficit Primário -0,5% PIB, Juro Real 6,0%)",
        b0=snap.divida_bruta_pib,
        r_mean=0.060,
        g_mean=snap.crescimento_pib,
        s_mean=snap.primario_pib,
    )
    cfg_adj = DebtScenarioConfig(
        name="Âncora Fiscal Crível (Superávit Primário +2,0% PIB, Queda de Prêmio r=4,5%)",
        b0=snap.divida_bruta_pib,
        r_mean=0.045,
        g_mean=snap.crescimento_pib + 0.005,
        s_mean=0.020,
    )
    debt_base = DebtSustainabilitySimulator.run_monte_carlo(
        cfg_base, horizon_years=10, n_simulations=args.simulations, seed=args.seed
    )
    debt_adj = DebtSustainabilitySimulator.run_monte_carlo(
        cfg_adj, horizon_years=10, n_simulations=args.simulations, seed=args.seed
    )

    # 4. Análise de Paridade CIP/UIP, Carry Trade e Estresse Cambial Corporativo
    parity = OpenEconomyStressEngine.analyze_interest_parity(
        spot=snap.ptax_spot,
        i_dom=snap.selic_aa,
        i_for=snap.fed_funds_aa,
        tenor_years=1.0,
    )
    corp = CorporateFXProfile(
        company_name="Indústria Vértice Brasil S.A. (Mercado Interno + Dívida Externa)",
        ebitda_brl_mm=950.0,
        export_revenue_share=0.20,
        debt_brl_mm=1200.0,
        debt_usd_mm=350.0,          # ~R$ 1.960M a PTAX 5,60
        cash_brl_mm=650.0,
        hedge_ratio_usd=0.80,       # 80% hedgeado na política conservadora
        usd_coupon_rate=0.072,      # SOFR + 270 bps
        brl_spread_over_selic=0.022,
        covenant_max_net_debt_ebitda=3.50,
    )
    stress_rows = OpenEconomyStressEngine.run_corporate_fx_stress(
        corp=corp,
        spot_base=snap.ptax_spot,
        selic_base=snap.selic_aa,
        cip_forward=parity.cip_forward,
    )

    # 5. Módulo 4: Arcabouço Fiscal (LC 200/2023) e Gestão da Dívida Pública (PAF)
    arc_cumprido = TreasuryPolicySimulator.simulate_arcabouco(
        nome="A) Cumprimento da Meta + Reforma de Obrigatórias (Regime 70% Sustentável)",
        g_pib_seq=[0.025, 0.026, 0.026, 0.027, 0.027, 0.027, 0.027, 0.027, 0.027, 0.027],
        g_rec_real_seq=[0.042, 0.039, 0.038, 0.036, 0.035, 0.034, 0.032, 0.030, 0.029, 0.029],
        r_real_seq=[0.058, 0.052, 0.048, 0.045, 0.043, 0.042, 0.042, 0.042, 0.042, 0.042],
        g_obrig_real=0.018,  # Obrigatórias controladas abaixo do teto de 2,5%
        b0=snap.divida_bruta_pib,
        rec0_pib=0.1885,     # Recomposição inicial de base tributária (primário t=0 em -0,15% PIB)
    )
    arc_gatilho = TreasuryPolicySimulator.simulate_arcabouco(
        nome="B) Choque de Receita + Rigidez Obrigatória (Gatilho 70%->50% e Risco Shutdown)",
        g_pib_seq=[0.020, 0.012, 0.014, 0.018, 0.020, 0.020, 0.020, 0.020, 0.020, 0.020],
        g_rec_real_seq=[0.022, 0.008, 0.012, 0.020, 0.022, 0.022, 0.021, 0.021, 0.021, 0.021],
        r_real_seq=[0.065, 0.070, 0.072, 0.070, 0.068, 0.068, 0.068, 0.068, 0.068, 0.068],
        g_obrig_real=0.030,  # Crescimento vegetativo acima do teto da despesa!
        b0=snap.divida_bruta_pib,
    )
    paf_estrategias, paf_resultados = TreasuryPolicySimulator.simulate_paf_debt_stress(
        dpf_total_bi=7500.0,
        pib_nominal_bi=12500.0,
        selic_base=snap.selic_aa,
        ipca_base=snap.ipca_12m,
    )

    # 6. Imprimir Relatório Estruturado
    print_report(
        snap,
        nk_hawk,
        nk_dove,
        debt_base,
        debt_adj,
        parity,
        corp,
        stress_rows,
        arc_cumprido,
        arc_gatilho,
        paf_estrategias,
        paf_resultados,
    )


if __name__ == "__main__":
    main()
