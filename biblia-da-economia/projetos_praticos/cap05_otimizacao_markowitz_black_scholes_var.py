#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
================================================================================
A BÍBLIA INTEGRADA DA ECONOMIA, FINANÇAS E INTELIGÊNCIA DECISÓRIA
Capítulo 5 — Projeto Prático "Mãos-à-Obra"
Motor Integrado de Portfólios (Markowitz & Risk Parity), Renda Fixa (Nelson-Siegel
& Convexidade), Derivativos (Black-Scholes-Merton, Gregas, Vol Implícita &
Delta-Hedging), Gestão de Risco Quantitativa (VaR, Cornish-Fisher & ES/CVaR),
Infraestrutura de Bolsa/Clearing (B3 CORE Simplificado, XVA/CVA e GEX de Opções 0DTE) e
Gestão de Investimentos Multi-Ativos (Gregas 2ª Ordem, Estratégias de Opções,
Gamma Scalping, Hedge MVHR/Beta e Portable Alpha / Endowment).
================================================================================

Arquitetura:
- 100% executável em modo offline determinístico apenas com a biblioteca padrão
  do Python (stdlib). Se `numpy` estiver instalado, pode ser usado em extensões,
  mas todas as rotinas centrais possuem implementação numérica própria validada.
- Suporte opcional a coleta de dados reais de mercado (`--live`) via API pública
  do Banco Central do Brasil (SGS) e cotações públicas (Yahoo Finance Chart API),
  com fallback automático e transparente para os parâmetros calibrados offline.

Uso:
    python cap05_otimizacao_markowitz_black_scholes_var.py
    python cap05_otimizacao_markowitz_black_scholes_var.py --live
    python cap05_otimizacao_markowitz_black_scholes_var.py --seed 2026 --notional 10000000
"""

from __future__ import annotations

import argparse
import json
import math
import random
import statistics
import urllib.error
import urllib.request
from dataclasses import dataclass
from typing import Dict, List, Optional, Sequence, Tuple

try:
    import numpy as _np  # noqa: F401
    HAS_NUMPY = True
except ImportError:
    HAS_NUMPY = False


# ==============================================================================
# 0. UTILITÁRIOS DE ÁLGEBRA LINEAR E ESTATÍSTICA (PURE PYTHON DETERMINÍSTICO)
# ==============================================================================

Vector = List[float]
Matrix = List[List[float]]


def dot(a: Sequence[float], b: Sequence[float]) -> float:
    return sum(x * y for x, y in zip(a, b))


def mat_vec(M: Matrix, v: Sequence[float]) -> Vector:
    return [dot(row, v) for row in M]


def mat_mul(A: Matrix, B: Matrix) -> Matrix:
    n = len(A)
    m = len(B[0])
    k_len = len(B)
    out = [[0.0] * m for _ in range(n)]
    for i in range(n):
        for k in range(k_len):
            aik = A[i][k]
            for j in range(m):
                out[i][j] += aik * B[k][j]
    return out


def mat_inv(A: Matrix) -> Matrix:
    """Inversão de matriz quadrada via eliminação de Gauss-Jordan com pivoteamento parcial."""
    n = len(A)
    aug = [list(map(float, row)) + [1.0 if i == j else 0.0 for j in range(n)] for i, row in enumerate(A)]
    for col in range(n):
        pivot_row = max(range(col, n), key=lambda r: abs(aug[r][col]))
        if abs(aug[pivot_row][col]) < 1e-14:
            raise ValueError("Matriz singular ou numericamente mal condicionada.")
        if pivot_row != col:
            aug[col], aug[pivot_row] = aug[pivot_row], aug[col]
        piv = aug[col][col]
        aug[col] = [val / piv for val in aug[col]]
        for r in range(n):
            if r != col:
                factor = aug[r][col]
                if factor != 0.0:
                    aug[r] = [aug[r][c] - factor * aug[col][c] for c in range(2 * n)]
    return [row[n:] for row in aug]


def cholesky(A: Matrix) -> Matrix:
    """Decomposição de Cholesky L tal que A = L @ L.T para matriz simétrica definida positiva."""
    n = len(A)
    L = [[0.0] * n for _ in range(n)]
    for i in range(n):
        for j in range(i + 1):
            s = sum(L[i][k] * L[j][k] for k in range(j))
            if i == j:
                val = A[i][i] - s
                if val <= 0.0:
                    raise ValueError(f"Matriz não é definida positiva na diagonal {i}: {val:.6e}")
                L[i][j] = math.sqrt(val)
            else:
                L[i][j] = (A[i][j] - s) / L[j][j]
    return L


def project_simplex(v: Sequence[float]) -> Vector:
    """Projeção euclidiana exata no simplex unitário {w >= 0, sum(w) = 1} (Duchi et al., 2008)."""
    n = len(v)
    u = sorted(v, reverse=True)
    cssv = 0.0
    rho = -1
    for j in range(n):
        cssv += u[j]
        t = (cssv - 1.0) / (j + 1)
        if u[j] - t > 0.0:
            rho = j
    theta = (sum(u[: rho + 1]) - 1.0) / (rho + 1)
    return [max(x - theta, 0.0) for x in v]


def norm_pdf(x: float) -> float:
    return math.exp(-0.5 * x * x) / math.sqrt(2.0 * math.pi)


def norm_cdf(x: float) -> float:
    return 0.5 * (1.0 + math.erf(x / math.sqrt(2.0)))


def norm_ppf(p: float) -> float:
    """Aproximação de Acklam para a função quantil da Normal Padrão (erro < 1.15e-9)."""
    if not (0.0 < p < 1.0):
        raise ValueError("p deve estar estritamente entre 0 e 1.")
    a = [-3.969683028665376e01, 2.209460984245205e02, -2.759285104469687e02,
         1.383577518672690e02, -3.066479806614716e01, 2.506628277459239e00]
    b = [-5.447609879822406e01, 1.615858368580409e02, -1.556989798598866e02,
         6.680131188771972e01, -1.328068155288572e01]
    c = [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e00,
         -2.549732539343734e00, 4.374664141464968e00, 2.938163982698783e00]
    d = [7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e00,
         3.754408661907416e00]
    plow = 0.02425
    phigh = 1.0 - plow
    if p < plow:
        q = math.sqrt(-2.0 * math.log(p))
        return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / (
            ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q) + 1.0
        )
    if p > phigh:
        q = math.sqrt(-2.0 * math.log(1.0 - p))
        return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / (
            ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q) + 1.0
        )
    q = p - 0.5
    r = q * q
    return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (
        (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r) + 1.0
    )


def empirical_quantile(data: Sequence[float], q: float) -> float:
    """Quantil empírico com interpolação linear."""
    s = sorted(data)
    n = len(s)
    pos = q * (n - 1)
    lo = int(math.floor(pos))
    hi = int(math.ceil(pos))
    if lo == hi:
        return s[lo]
    frac = pos - lo
    return s[lo] * (1.0 - frac) + s[hi] * frac


def moments(data: Sequence[float]) -> Tuple[float, float, float, float]:
    """Retorna (media, desvio_padrao_amostral, assimetria, excesso_de_curtose)."""
    n = len(data)
    mean = sum(data) / n
    diffs = [x - mean for x in data]
    m2 = sum(d * d for d in diffs) / (n - 1)
    std = math.sqrt(m2)
    if std < 1e-15:
        return mean, 0.0, 0.0, 0.0
    m3 = sum((d / std) ** 3 for d in diffs) / n
    m4 = sum((d / std) ** 4 for d in diffs) / n
    return mean, std, m3, m4 - 3.0


# ==============================================================================
# 1. CAMADA DE DADOS DE MERCADO (MODO LIVE COM FALLBACK OFFLINE DETERMINÍSTICO)
# ==============================================================================

@dataclass
class MarketInputs:
    source: str
    asset_names: List[str]
    expected_returns: Vector
    volatilities: Vector
    corr_matrix: Matrix
    rf_rate: float
    spot_price_option: float
    selic_live_info: Optional[str] = None

    @property
    def cov_matrix(self) -> Matrix:
        n = len(self.asset_names)
        return [
            [self.corr_matrix[i][j] * self.volatilities[i] * self.volatilities[j] for j in range(n)]
            for i in range(n)
        ]


class MarketDataProvider:
    """Fornece insumos de mercado reais (BCB SGS / Yahoo Finance) ou fallback offline calibrado."""

    @staticmethod
    def _fetch_json(url: str, timeout: float = 4.0) -> Optional[dict]:
        req = urllib.request.Request(
            url,
            headers={"User-Agent": "BibliaEconomiaQuant/1.0 (Educational Research)"},
        )
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError, ValueError):
            return None

    @classmethod
    def load(cls, live: bool = False) -> MarketInputs:
        # Calibração offline realista para alocador brasileiro multiativo (horizonte anual)
        names = [
            "IBOV (Ações BR)",
            "S&P 500 (Global BRL)",
            "NTN-B Longa (IPCA+)",
            "CDI / LFT (Selic)",
            "Ouro / Dólar (Hedge)",
        ]
        mu = [0.1750, 0.1580, 0.1380, 0.1075, 0.1280]
        vol = [0.2350, 0.1850, 0.1150, 0.0220, 0.1650]
        corr = [
            [1.00, 0.42, 0.52, 0.05, -0.28],
            [0.42, 1.00, 0.25, 0.03, 0.22],
            [0.52, 0.25, 1.00, 0.15, -0.18],
            [0.05, 0.03, 0.15, 1.00, 0.05],
            [-0.28, 0.22, -0.18, 0.05, 1.00],
        ]
        rf = 0.1050
        spot_opt = 130.00  # Proxy ETF BOVA11 (R$ 130,00)
        selic_note = None
        source = "Offline Determinístico (Calibração Institucional BR/Global 2025–2026)"

        if live:
            # Tenta consultar Selic Meta (SGS 432) no BCB e preço recente de BOVA11.SA
            bcb_url = "https://api.bcb.gov.br/dados/serie/bcdata.sgs.432/dados/ultimos/1?formato=json"
            bcb_data = cls._fetch_json(bcb_url)
            yf_url = "https://query1.finance.yahoo.com/v8/finance/chart/BOVA11.SA?range=5d&interval=1d"
            yf_data = cls._fetch_json(yf_url)

            live_hits = []
            if isinstance(bcb_data, list) and bcb_data:
                try:
                    selic_pct = float(bcb_data[-1]["valor"])
                    rf = max(0.02, (selic_pct - 0.25) / 100.0)
                    mu[3] = selic_pct / 100.0
                    selic_note = f"Selic Meta BCB SGS-432: {selic_pct:.2f}% a.a. ({bcb_data[-1].get('data', 'N/D')})"
                    live_hits.append("BCB-SGS")
                except (KeyError, ValueError, TypeError):
                    pass

            if isinstance(yf_data, dict):
                try:
                    meta = yf_data["chart"]["result"][0]["meta"]
                    price = float(meta["regularMarketPrice"])
                    if price > 0:
                        spot_opt = price
                        live_hits.append(f"Yahoo(BOVA11=R${price:.2f})")
                except (KeyError, IndexError, TypeError, ValueError):
                    pass

            if live_hits:
                source = f"Híbrido Live ({', '.join(live_hits)}) + Matriz Estrutural Calibrada"
            else:
                source = "Fallback Offline Automático (APIs externas indisponíveis no ambiente)"

        # Validação matemática: garante matriz de covariância definida positiva
        inputs = MarketInputs(
            source=source,
            asset_names=names,
            expected_returns=mu,
            volatilities=vol,
            corr_matrix=corr,
            rf_rate=rf,
            spot_price_option=spot_opt,
            selic_live_info=selic_note,
        )
        _ = cholesky(inputs.cov_matrix)
        return inputs


# ==============================================================================
# 2. MÓDULO 1 — OTIMIZADOR DE MARKOWITZ (GMVP, TANGENTE, FRONTEIRA) & RISK PARITY
# ==============================================================================

@dataclass
class PortfolioStats:
    name: str
    weights: Vector
    expected_return: float
    volatility: float
    sharpe: float
    risk_contributions_pct: Vector
    diversification_ratio: float


class MarkowitzOptimizer:
    def __init__(self, inputs: MarketInputs):
        self.inputs = inputs
        self.mu = inputs.expected_returns
        self.cov = inputs.cov_matrix
        self.vol = inputs.volatilities
        self.rf = inputs.rf_rate
        self.n = len(self.mu)
        self.inv_cov = mat_inv(self.cov)

    def evaluate(self, name: str, weights: Vector) -> PortfolioStats:
        ret = dot(weights, self.mu)
        cov_w = mat_vec(self.cov, weights)
        var = max(dot(weights, cov_w), 1e-18)
        vol = math.sqrt(var)
        sharpe = (ret - self.rf) / vol if vol > 1e-12 else 0.0
        rc_abs = [w * cw / vol for w, cw in zip(weights, cov_w)]
        rc_sum = sum(rc_abs)
        rc_pct = [rc / rc_sum if abs(rc_sum) > 1e-12 else 0.0 for rc in rc_abs]
        weighted_vol = dot([abs(w) for w in weights], self.vol)
        div_ratio = weighted_vol / vol if vol > 1e-12 else 1.0
        return PortfolioStats(
            name=name,
            weights=list(weights),
            expected_return=ret,
            volatility=vol,
            sharpe=sharpe,
            risk_contributions_pct=rc_pct,
            diversification_ratio=div_ratio,
        )

    def gmvp_unconstrained(self) -> PortfolioStats:
        ones = [1.0] * self.n
        inv_ones = mat_vec(self.inv_cov, ones)
        denom = dot(ones, inv_ones)
        w = [x / denom for x in inv_ones]
        return self.evaluate("GMVP (Irrestrito Analítico)", w)

    def tangency_unconstrained(self) -> PortfolioStats:
        excess = [m - self.rf for m in self.mu]
        inv_ex = mat_vec(self.inv_cov, excess)
        denom = sum(inv_ex)
        w = [x / denom for x in inv_ex]
        return self.evaluate("Portfólio Tangente (Irrestrito)", w)

    def min_variance_long_only(self, target_return: Optional[float] = None, iters: int = 4000) -> Vector:
        """Minimização quadrática sobre o simplex (w >= 0, sum(w) = 1) com penalidade de retorno alvo."""
        w = [1.0 / self.n] * self.n
        # Estimativa conservadora da constante de Lipschitz (traço de Sigma)
        lip = 2.0 * sum(self.cov[i][i] for i in range(self.n))
        penalty = 50.0 if target_return is not None else 0.0
        lr = 0.5 / (lip + penalty * max(m * m for m in self.mu) + 1e-8)

        for _ in range(iters):
            cov_w = mat_vec(self.cov, w)
            grad = [2.0 * cw for cw in cov_w]
            if target_return is not None:
                ret_err = dot(w, self.mu) - target_return
                for i in range(self.n):
                    grad[i] += 2.0 * penalty * ret_err * self.mu[i]
            w_next = project_simplex([w[i] - lr * grad[i] for i in range(self.n)])
            if max(abs(a - b) for a, b in zip(w_next, w)) < 1e-10:
                w = w_next
                break
            w = w_next
        return w

    def gmvp_long_only(self) -> PortfolioStats:
        w = self.min_variance_long_only(target_return=None)
        return self.evaluate("GMVP (Long-Only Restrito)", w)

    def tangency_long_only(self, grid_points: int = 45) -> PortfolioStats:
        """Busca na fronteira Long-Only pelo portfólio de Sharpe Máximo (com refinamento)."""
        r_min = min(self.mu)
        r_max = max(self.mu)
        best_stats: Optional[PortfolioStats] = None
        for k in range(grid_points + 1):
            target = r_min + (r_max - r_min) * (k / grid_points)
            w = self.min_variance_long_only(target_return=target, iters=2500)
            st = self.evaluate("Portfólio Tangente (Long-Only)", w)
            if best_stats is None or st.sharpe > best_stats.sharpe:
                best_stats = st
        # Refinamento local por subida de gradiente projetada no Sharpe
        assert best_stats is not None
        w = list(best_stats.weights)
        for step in range(1500):
            ret = dot(w, self.mu)
            cov_w = mat_vec(self.cov, w)
            vol = math.sqrt(max(dot(w, cov_w), 1e-18))
            ex = ret - self.rf
            # Gradiente de (mu'w - rf) / sqrt(w'Sigma w)
            grad = [
                (self.mu[i] * vol - ex * (cov_w[i] / vol)) / (vol * vol)
                for i in range(self.n)
            ]
            lr = 0.005 / (1.0 + 0.002 * step)
            w_cand = project_simplex([w[i] + lr * grad[i] for i in range(self.n)])
            st_cand = self.evaluate("Portfólio Tangente (Long-Only)", w_cand)
            if st_cand.sharpe >= best_stats.sharpe:
                best_stats = st_cand
                w = w_cand
        return best_stats

    def efficient_frontier_long_only(self, num_points: int = 8) -> List[PortfolioStats]:
        gmvp = self.gmvp_long_only()
        r_start = gmvp.expected_return
        r_end = max(self.mu)
        frontier: List[PortfolioStats] = []
        for k in range(num_points):
            target = r_start + (r_end - r_start) * (k / max(num_points - 1, 1))
            w = self.min_variance_long_only(target_return=target, iters=3000)
            frontier.append(self.evaluate(f"Fronteira #{k + 1}", w))
        return frontier

    def risk_parity(self, max_iter: int = 1000, tol: float = 1e-10) -> PortfolioStats:
        """
        Paridade de Risco (Equal Risk Contribution - ERC) via algoritmo iterativo
        de ponto fixo multiplicativo (Maillard, Roncalli & Teïletche, 2010).
        Resolve w_i * (Sigma w)_i = (w' Sigma w) / N com w_i > 0 e sum(w_i) = 1.
        """
        # Inicializa por inverso da volatilidade
        inv_vol = [1.0 / v for v in self.vol]
        s_iv = sum(inv_vol)
        w = [x / s_iv for x in inv_vol]
        target_frac = 1.0 / self.n

        for _ in range(max_iter):
            cov_w = mat_vec(self.cov, w)
            port_var = dot(w, cov_w)
            target_rc = target_frac * port_var
            w_new = []
            for i in range(self.n):
                rc_i = w[i] * cov_w[i]
                # Atualização amortecida garantindo positividade e convergência suave
                ratio = target_rc / max(rc_i, 1e-16)
                w_new.append(w[i] * (ratio ** 0.35))
            sw = sum(w_new)
            w_new = [x / sw for x in w_new]
            if max(abs(a - b) for a, b in zip(w_new, w)) < tol:
                w = w_new
                break
            w = w_new

        return self.evaluate("Risk Parity (ERC)", w)


# ==============================================================================
# 3. MÓDULO 2 — RENDA FIXA: CURVA NELSON-SIEGEL, DURATION, CONVEXIDADE & NTN-B
# ==============================================================================

@dataclass
class NelsonSiegelParams:
    beta0: float  # Nível de longo prazo
    beta1: float  # Inclinação (curto - longo)
    beta2: float  # Curvatura (barriga intermediária)
    lam: float    # Parâmetro de decaimento (anos)


class FixedIncomeEngine:
    @staticmethod
    def nelson_siegel_spot(tau: float, p: NelsonSiegelParams) -> float:
        if tau <= 1e-8:
            return p.beta0 + p.beta1
        x = tau / p.lam
        factor1 = (1.0 - math.exp(-x)) / x
        factor2 = factor1 - math.exp(-x)
        return p.beta0 + p.beta1 * factor1 + p.beta2 * factor2

    @staticmethod
    def nelson_siegel_forward(tau: float, p: NelsonSiegelParams) -> float:
        x = tau / p.lam
        return p.beta0 + p.beta1 * math.exp(-x) + p.beta2 * x * math.exp(-x)

    @staticmethod
    def price_ntnb(
        vna: float,
        coupon_annual_real: float,
        ytm_annual_real: float,
        maturity_years: float,
        freq: int = 2,
    ) -> Dict[str, float]:
        """
        Precifica uma NTN-B (Tesouro IPCA+ com Juros Semestrais) no padrão composto
        brasileiro: cupom semestral efetivo = (1 + c)^(1/2) - 1, desconto por
        (1 + y)^(t_k) onde t_k são os prazos em anos.
        """
        n_periods = int(round(maturity_years * freq))
        semi_coupon_rate = (1.0 + coupon_annual_real) ** (1.0 / freq) - 1.0
        coupon_cf = vna * semi_coupon_rate

        price = 0.0
        weighted_t = 0.0
        convexity_sum = 0.0

        for k in range(1, n_periods + 1):
            t_k = k / freq
            cf = coupon_cf + (vna if k == n_periods else 0.0)
            df = (1.0 + ytm_annual_real) ** (-t_k)
            pv = cf * df
            price += pv
            weighted_t += t_k * pv
            # Derivada segunda exata de (1 + y)^(-t) em relação a y: t*(t+1)*(1+y)^(-t-2)
            convexity_sum += t_k * (t_k + 1.0) * pv / ((1.0 + ytm_annual_real) ** 2)

        mac_duration = weighted_t / price
        mod_duration = mac_duration / (1.0 + ytm_annual_real)
        convexity = convexity_sum / price
        dv01_per_bond = price * mod_duration * 0.0001

        return {
            "price": price,
            "mac_duration": mac_duration,
            "mod_duration": mod_duration,
            "convexity": convexity,
            "dv01_bond": dv01_per_bond,
            "dv01_per_1mm": (1_000_000.0 / price) * dv01_per_bond,
        }

    @classmethod
    def shock_analysis_ntnb(
        cls,
        vna: float,
        coupon_annual_real: float,
        ytm0: float,
        maturity_years: float,
        shock_bps: float,
    ) -> Dict[str, float]:
        base = cls.price_ntnb(vna, coupon_annual_real, ytm0, maturity_years)
        dy = shock_bps / 10_000.0
        shocked = cls.price_ntnb(vna, coupon_annual_real, ytm0 + dy, maturity_years)

        exact_pct = (shocked["price"] - base["price"]) / base["price"]
        approx1_pct = -base["mod_duration"] * dy
        approx2_pct = -base["mod_duration"] * dy + 0.5 * base["convexity"] * (dy ** 2)

        return {
            "shock_bps": shock_bps,
            "p0": base["price"],
            "p_new": shocked["price"],
            "exact_pct": exact_pct,
            "approx1_pct": approx1_pct,
            "approx2_pct": approx2_pct,
            "err1_bps": (approx1_pct - exact_pct) * 10_000.0,
            "err2_bps": (approx2_pct - exact_pct) * 10_000.0,
            "convexity_gain_bps": 0.5 * base["convexity"] * (dy ** 2) * 10_000.0,
        }


# ==============================================================================
# 4. MÓDULO 3 — BLACK-SCHOLES-MERTON, GREGAS, VOL IMPLÍCITA & DELTA-HEDGING
# ==============================================================================

@dataclass
class BSMResult:
    option_type: str
    price: float
    delta: float
    gamma: float
    vega_1pct: float
    theta_day: float
    rho_1pct: float
    d1: float
    d2: float


class DerivativesEngine:
    @staticmethod
    def bsm_price_and_greeks(
        S: float,
        K: float,
        T: float,
        r: float,
        sigma: float,
        q: float = 0.0,
        option_type: str = "call",
    ) -> BSMResult:
        if T <= 0.0:
            intrinsic = max(S - K, 0.0) if option_type == "call" else max(K - S, 0.0)
            delta = (1.0 if S > K else 0.0) if option_type == "call" else (-1.0 if S < K else 0.0)
            return BSMResult(option_type, intrinsic, delta, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0)

        sqrt_T = math.sqrt(T)
        d1 = (math.log(S / K) + (r - q + 0.5 * sigma * sigma) * T) / (sigma * sqrt_T)
        d2 = d1 - sigma * sqrt_T

        disc_q = math.exp(-q * T)
        disc_r = math.exp(-r * T)
        pdf_d1 = norm_pdf(d1)

        if option_type.lower() == "call":
            nd1 = norm_cdf(d1)
            nd2 = norm_cdf(d2)
            price = S * disc_q * nd1 - K * disc_r * nd2
            delta = disc_q * nd1
            theta_annual = (
                -(S * disc_q * pdf_d1 * sigma) / (2.0 * sqrt_T)
                - r * K * disc_r * nd2
                + q * S * disc_q * nd1
            )
            rho = K * T * disc_r * nd2
        else:
            n_md1 = norm_cdf(-d1)
            n_md2 = norm_cdf(-d2)
            price = K * disc_r * n_md2 - S * disc_q * n_md1
            delta = -disc_q * n_md1
            theta_annual = (
                -(S * disc_q * pdf_d1 * sigma) / (2.0 * sqrt_T)
                + r * K * disc_r * n_md2
                - q * S * disc_q * n_md1
            )
            rho = -K * T * disc_r * n_md2

        gamma = (disc_q * pdf_d1) / (S * sigma * sqrt_T)
        vega = S * disc_q * pdf_d1 * sqrt_T

        return BSMResult(
            option_type=option_type.lower(),
            price=price,
            delta=delta,
            gamma=gamma,
            vega_1pct=vega / 100.0,
            theta_day=theta_annual / 252.0,
            rho_1pct=rho / 100.0,
            d1=d1,
            d2=d2,
        )

    @classmethod
    def implied_volatility(
        cls,
        market_price: float,
        S: float,
        K: float,
        T: float,
        r: float,
        q: float = 0.0,
        option_type: str = "call",
        tol: float = 1e-8,
        max_iter: int = 100,
    ) -> Tuple[float, int]:
        """Recupera volatilidade implícita via Newton-Raphson com salvaguarda de bisseção."""
        low, high = 1e-4, 3.0
        sigma = 0.25
        for it in range(1, max_iter + 1):
            res = cls.bsm_price_and_greeks(S, K, T, r, sigma, q, option_type)
            diff = res.price - market_price
            if abs(diff) < tol:
                return sigma, it
            if diff > 0:
                high = sigma
            else:
                low = sigma
            vega_raw = res.vega_1pct * 100.0
            if vega_raw > 1e-8:
                cand = sigma - diff / vega_raw
                if low < cand < high:
                    sigma = cand
                else:
                    sigma = 0.5 * (low + high)
            else:
                sigma = 0.5 * (low + high)
        return sigma, max_iter

    @classmethod
    def simulate_delta_hedging(
        cls,
        S0: float,
        K: float,
        T_days: int,
        r: float,
        sigma_implied: float,
        sigma_realized: float,
        mu_drift: float,
        n_options: int,
        rebalance_every: int,
        seed: int = 42,
    ) -> Dict[str, float]:
        """
        Simula mesa de derivativos vendida em `n_options` calls europeias e executando
        delta-hedging dinâmico a cada `rebalance_every` dias úteis.
        """
        rng = random.Random(seed)
        dt = 1.0 / 252.0
        T0 = T_days * dt

        call0 = cls.bsm_price_and_greeks(S0, K, T0, r, sigma_implied, 0.0, "call")
        premium_received = n_options * call0.price
        shares_held = n_options * call0.delta
        cash = premium_received - shares_held * S0

        S = S0
        rebalances = 1
        turnover_brl = abs(shares_held * S0)

        for day in range(1, T_days + 1):
            z = rng.gauss(0.0, 1.0)
            S = S * math.exp((mu_drift - 0.5 * sigma_realized ** 2) * dt + sigma_realized * math.sqrt(dt) * z)
            cash *= math.exp(r * dt)
            rem_T = (T_days - day) * dt

            if day < T_days and (day % rebalance_every == 0):
                c_now = cls.bsm_price_and_greeks(S, K, rem_T, r, sigma_implied, 0.0, "call")
                target_shares = n_options * c_now.delta
                delta_shares = target_shares - shares_held
                cash -= delta_shares * S
                turnover_brl += abs(delta_shares * S)
                shares_held = target_shares
                rebalances += 1

        # Liquidação no vencimento
        payoff_short_call = n_options * max(S - K, 0.0)
        final_portfolio_value = cash + shares_held * S - payoff_short_call
        hedge_error_pct_premium = (final_portfolio_value / premium_received) * 100.0

        return {
            "S_final": S,
            "premium_received": premium_received,
            "payoff_call": payoff_short_call,
            "final_pnl": final_portfolio_value,
            "error_pct_premium": hedge_error_pct_premium,
            "rebalances": float(rebalances),
            "turnover": turnover_brl,
        }

    @classmethod
    def simulate_delta_hedging_mc(
        cls,
        S0: float,
        K: float,
        T_days: int,
        r: float,
        sigma_implied: float,
        sigma_realized: float,
        mu_drift: float,
        n_options: int,
        rebalance_every: int,
        n_paths: int = 200,
        seed: int = 42,
    ) -> Dict[str, float]:
        """
        Simula `n_paths` trajetórias Monte Carlo de delta-hedging dinâmico para uma
        posição vendida em `n_options` calls europeias, reportando P&L médio e desvio-padrão
        (erro de replicação por discretização / risco de Gamma).
        """
        pnls: Vector = []
        prem = 0.0
        rebal_cnt = 0.0
        for p in range(n_paths):
            res = cls.simulate_delta_hedging(
                S0, K, T_days, r, sigma_implied, sigma_realized, mu_drift, n_options, rebalance_every, seed=seed + p
            )
            pnls.append(res["final_pnl"])
            prem = res["premium_received"]
            rebal_cnt = res["rebalances"]
        mean_pnl = statistics.mean(pnls)
        std_pnl = statistics.stdev(pnls) if len(pnls) > 1 else 0.0
        return {
            "premium_received": prem,
            "mean_pnl": mean_pnl,
            "std_pnl": std_pnl,
            "std_pct_premium": (std_pnl / prem) * 100.0,
            "mean_pct_premium": (mean_pnl / prem) * 100.0,
            "rebalances": rebal_cnt,
        }


# ==============================================================================
# 5. MÓDULO 4 — MOTOR DE RISCO: VaR, CORNISH-FISHER & EXPECTED SHORTFALL (CVaR)
# ==============================================================================

@dataclass
class RiskReport:
    scenario_name: str
    n_obs: int
    daily_mean: float
    daily_vol: float
    skewness: float
    excess_kurtosis: float
    var99_param: float
    var99_hist: float
    var99_cf: float
    es99_param: float
    es99_hist: float
    es975_hist: float
    kupiec_exceptions: int
    expected_exceptions: float


class RiskEngine:
    @staticmethod
    def _sample_chi_square(rng: random.Random, df: int) -> float:
        return sum(rng.gauss(0.0, 1.0) ** 2 for _ in range(df))

    @classmethod
    def simulate_portfolio_returns(
        cls,
        weights: Vector,
        mu_annual: Vector,
        cov_annual: Matrix,
        n_days: int = 2520,
        fat_tails: bool = False,
        df_t: int = 4,
        seed: int = 2026,
    ) -> Vector:
        """
        Simula retornos diários de portfólio sob Normal Multivariada (fat_tails=False)
        ou sob distribuição Student-t multivariada + regime de choques de correlação
        extrema (fat_tails=True), preservando escala de variância comparable.
        """
        rng = random.Random(seed)
        n = len(weights)
        mu_d = [m / 252.0 for m in mu_annual]
        cov_d = [[c / 252.0 for c in row] for row in cov_annual]
        L = cholesky(cov_d)

        # Fator de normalização da Student-t para manter variância unitária: sqrt((df-2)/df)
        t_scale = math.sqrt((df_t - 2.0) / df_t) if fat_tails else 1.0
        port_returns: Vector = []

        for _ in range(n_days):
            z = [rng.gauss(0.0, 1.0) for _ in range(n)]
            if fat_tails:
                chi2 = cls._sample_chi_square(rng, df_t)
                scale = t_scale / math.sqrt(chi2 / df_t)
                z = [zi * scale for zi in z]
                # Evento de estresse sistêmico raro (0,8% dos dias: choque negativo sincronizado)
                if rng.random() < 0.008:
                    shock = -abs(rng.gauss(0.022, 0.010))
                    # Ativos de risco caem juntos (correlação -> 1); CDI fica imune
                    asset_r = [
                        mu_d[i] + dot(L[i], z) + (shock if i != 3 else 0.0)
                        for i in range(n)
                    ]
                else:
                    asset_r = [mu_d[i] + dot(L[i], z) for i in range(n)]
            else:
                asset_r = [mu_d[i] + dot(L[i], z) for i in range(n)]

            port_returns.append(dot(weights, asset_r))

        return port_returns

    @staticmethod
    def evaluate_risk(scenario_name: str, returns: Sequence[float]) -> RiskReport:
        """Calcula métricas de perda (positivas = perda percentual do portfólio em 1 dia)."""
        mean, std, skew, ex_kurt = moments(returns)

        # Quantis da Normal Padrão
        z99 = norm_ppf(0.99)
        alpha99 = 0.01

        # 1. VaR Paramétrico (Delta-Normal) 99%
        var99_param = -(mean - z99 * std)

        # 2. VaR Histórico 99% (percentil 1% da distribuição empírica de retornos)
        q01 = empirical_quantile(returns, 0.01)
        var99_hist = -q01

        # 3. VaR Cornish-Fisher 99% (ajusta z pela assimetria S e excesso de curtose K)
        # Para cauda esquerda (z_left = -z99):
        zl = -z99
        z_cf = (
            zl
            + (1.0 / 6.0) * (zl ** 2 - 1.0) * skew
            + (1.0 / 24.0) * (zl ** 3 - 3.0 * zl) * ex_kurt
            - (1.0 / 36.0) * (2.0 * (zl ** 3) - 5.0 * zl) * (skew ** 2)
        )
        var99_cf = -(mean + z_cf * std)

        # 4. Expected Shortfall (CVaR) Paramétrico Normal 99%
        es99_param = -(mean - std * (norm_pdf(z99) / alpha99))

        # 5. Expected Shortfall Histórico 99% e 97,5% (Padrão FRTB / Basileia III)
        tail_99 = [r for r in returns if r <= q01]
        es99_hist = -statistics.mean(tail_99)

        q025 = empirical_quantile(returns, 0.025)
        tail_975 = [r for r in returns if r <= q025]
        es975_hist = -statistics.mean(tail_975)

        # Backtest simples: quantas vezes a perda real excedeu o VaR 99% Paramétrico Normal?
        exceptions = sum(1 for r in returns if (-r) > var99_param)

        return RiskReport(
            scenario_name=scenario_name,
            n_obs=len(returns),
            daily_mean=mean,
            daily_vol=std,
            skewness=skew,
            excess_kurtosis=ex_kurt,
            var99_param=var99_param,
            var99_hist=var99_hist,
            var99_cf=var99_cf,
            es99_param=es99_param,
            es99_hist=es99_hist,
            es975_hist=es975_hist,
            kupiec_exceptions=exceptions,
            expected_exceptions=0.01 * len(returns),
        )


# ==============================================================================
# 5B. MÓDULO 5 — CLEARINGHOUSE (B3 CORE SIMPLIFICADO), XVA/CVA & 0DTE GEX
# ==============================================================================

@dataclass
class CorePosition:
    ticker: str
    asset_class: str
    position_brl: float       # Positivo = comprado, negativo = vendido
    adv_brl: float            # Volume médio diário (ADV)
    daily_vol: float          # Volatilidade diária (1 dia útil)
    stress_spread_bps: float  # Bid-ask spread em cenário de estresse (bps)
    beta_market: float        # Sensibilidade direcional ao fator sistêmico
    max_adv_participation: float = 0.15
    is_short_option: bool = False
    option_strike: float = 0.0
    option_spot: float = 0.0
    option_T: float = 0.0
    option_vol: float = 0.0
    option_qty: int = 0       # Positivo = vendido em puts no cenário de teste


@dataclass
class CoreMarginBreakdown:
    naive_var_span_margin: float
    core_market_risk: float
    core_option_floor_addon: float
    core_liquidity_penalty: float
    core_cashflow_t2: float
    core_cashflow_t1: float
    core_total_t2: float
    core_total_t1: float
    position_horizons: List[Tuple[str, int, float, float]]  # (ticker, H_days, liq_pen, mkt_stress)


class ClearinghouseCoreEngine:
    """
    Motor simplificado inspirado na metodologia B3 CORE (Close-Out Risk Evaluation):
    integra simultaneamente risco de mercado (com full revaluation e piso mínimo para
    opções — Manual Câmara B3 Cap. 7), risco de liquidez (horizonte de encerramento
    vs. ADV + Lei da Raiz Quadrada) e risco de fluxo de caixa (T+2 vs. T+1).
    """

    @staticmethod
    def evaluate_portfolio_margin(
        positions: Sequence[CorePosition],
        r_cont: float = 0.0998,
        q_div: float = 0.025,
        base_closeout_days: int = 2,
        stress_z: float = 3.10,
        option_floor_pct: float = 0.035,
    ) -> CoreMarginBreakdown:
        # 1. Margem ingênua (VaR 99% em 2 dias com correlação simplificada, sem liquidez nem piso)
        z99 = norm_ppf(0.99)
        net_sys_exposure = sum(p.position_brl * p.beta_market for p in positions if not p.is_short_option)
        idio_var_2d = sum(
            (p.position_brl * p.daily_vol * math.sqrt(max(1.0 - 0.55 * (p.beta_market ** 2), 0.25))) ** 2 * base_closeout_days
            for p in positions
            if not p.is_short_option
        )
        # No modelo ingênuo Delta-Normal, short put OTM entra apenas pelo Delta linear inicial
        opt_linear_exp = 0.0
        for p in positions:
            if p.is_short_option:
                put0 = DerivativesEngine.bsm_price_and_greeks(
                    p.option_spot, p.option_strike, p.option_T, r_cont, p.option_vol, q_div, "put"
                )
                # Vendedor de put tem Delta positivo (+|Delta_put|)
                opt_linear_exp += p.option_qty * abs(put0.delta) * p.option_spot

        sys_vol_d = 0.0150
        sys_var_2d = ((net_sys_exposure + opt_linear_exp) * sys_vol_d) ** 2 * base_closeout_days
        naive_margin = z99 * math.sqrt(sys_var_2d + idio_var_2d)

        # 2. Motor CORE: avalia cenários severos (Queda Sistêmica -14% / Alta +12% + Choques de Vol)
        # e incorpora horizonte de encerramento H_i = max(2, ceil(|Pos| / (phi * ADV)))
        scenario_shocks = [-0.14, -0.09, +0.12]
        best_worst_mkt_loss = 0.0
        option_floor_addon_total = 0.0
        total_liq_penalty = 0.0
        horizons_detail: List[Tuple[str, int, float, float]] = []

        # Pré-calcula horizontes e penalidades de liquidez por posição
        pos_horizons: Dict[str, int] = {}
        pos_liq_penalties: Dict[str, float] = {}
        for p in positions:
            if p.is_short_option:
                notional_opt = p.option_qty * p.option_strike
                h_days = max(base_closeout_days, 3)  # Opções têm menor liquidez de book no close-out
                daily_liq_frac = min(notional_opt / max(p.adv_brl, 1.0) / h_days, 1.0)
                # Impacto de spread estressado + impacto de mercado em estresse de gama
                liq_pen = notional_opt * (0.5 * (p.stress_spread_bps / 10_000.0) * 0.25 + 0.0045 * math.sqrt(daily_liq_frac))
            else:
                abs_pos = abs(p.position_brl)
                cap_day = max(p.max_adv_participation * p.adv_brl, 1.0)
                h_days = max(base_closeout_days, int(math.ceil(abs_pos / cap_day)))
                q_day = abs_pos / h_days
                # Penalidade de liquidez = Lei da Raiz Quadrada (Y=0.75) + metade do bid-ask estressado
                impact_pct = 0.75 * p.daily_vol * math.sqrt(q_day / max(p.adv_brl, 1.0))
                spread_pct = 0.5 * (p.stress_spread_bps / 10_000.0)
                # Penalidade adicional por risco de mercado nos dias extras além de H=2
                extra_horizon_pct = (math.sqrt(h_days) - math.sqrt(base_closeout_days)) * p.daily_vol * 2.33
                liq_pen = abs_pos * (impact_pct + spread_pct + extra_horizon_pct)

            pos_horizons[p.ticker] = h_days
            pos_liq_penalties[p.ticker] = liq_pen
            total_liq_penalty += liq_pen

        # Avaliação de Risco de Mercado em cenários de estresse (Full Revaluation para opções)
        scenario_losses: List[float] = []
        worst_pos_loss_map: Dict[str, float] = {p.ticker: 0.0 for p in positions}

        for mkt_shock in scenario_shocks:
            scen_loss = 0.0
            vol_shock = +0.12 if mkt_shock < 0 else +0.04
            for p in positions:
                if p.is_short_option:
                    put0 = DerivativesEngine.bsm_price_and_greeks(
                        p.option_spot, p.option_strike, p.option_T, r_cont, p.option_vol, q_div, "put"
                    )
                    s_new = p.option_spot * (1.0 + mkt_shock)
                    t_new = max(p.option_T - pos_horizons[p.ticker] / 252.0, 1.0 / 252.0)
                    put_stress = DerivativesEngine.bsm_price_and_greeks(
                        s_new, p.option_strike, t_new, r_cont, p.option_vol + vol_shock, q_div, "put"
                    )
                    # Perda para o vendedor de put (short)
                    loss_opt = p.option_qty * (put_stress.price - put0.price)
                    scen_loss += loss_opt
                    worst_pos_loss_map[p.ticker] = max(worst_pos_loss_map[p.ticker], loss_opt)
                else:
                    # Choque sistemático + componente idiossincrático conservador
                    # (em queda severa, correlações sobem e benefício de hedge parcial encolhe)
                    if mkt_shock < 0:
                        eff_move = p.beta_market * mkt_shock
                        # Quebra parcial de correlação de hedge em crise (basis risk no close-out)
                        if p.position_brl < 0:
                            eff_move *= 0.88
                    else:
                        eff_move = p.beta_market * mkt_shock
                    pnl = p.position_brl * eff_move
                    # Adiciona risco idiossincrático residual de 1,25 desvios em 2 dias
                    idio_loss = abs(p.position_brl) * p.daily_vol * math.sqrt(base_closeout_days) * 0.45
                    loss_pos = -pnl + idio_loss
                    scen_loss += loss_pos
                    worst_pos_loss_map[p.ticker] = max(worst_pos_loss_map[p.ticker], loss_pos)
            scenario_losses.append(scen_loss)

        best_worst_mkt_loss = max(max(scenario_losses), 0.0)

        # Piso Mínimo Reforçado de Margem para Opções Vendidas (Manual B3 Cap. 7)
        for p in positions:
            if p.is_short_option:
                notional_opt = p.option_qty * p.option_strike
                min_floor = notional_opt * option_floor_pct
                opt_stress_loss = worst_pos_loss_map[p.ticker]
                if opt_stress_loss < min_floor:
                    option_floor_addon_total += (min_floor - opt_stress_loss)
            horizons_detail.append(
                (p.ticker, pos_horizons[p.ticker], pos_liq_penalties[p.ticker], worst_pos_loss_map[p.ticker])
            )

        # Risco de Fluxo de Caixa (exposição pendente de liquidação no ciclo T+2 vs. T+1)
        gross_cash_equity = sum(abs(p.position_brl) for p in positions if p.asset_class == "Ações")
        # Exposição de reposição de caixa escala com sqrt(Delta_t)
        cashflow_risk_t2 = gross_cash_equity * 0.022 * math.sqrt(2.0) * 0.65
        cashflow_risk_t1 = cashflow_risk_t2 / math.sqrt(2.0)  # Redução exata de 29,29% (1 - 1/sqrt(2))

        total_t2 = best_worst_mkt_loss + option_floor_addon_total + total_liq_penalty + cashflow_risk_t2
        total_t1 = best_worst_mkt_loss + option_floor_addon_total + total_liq_penalty + cashflow_risk_t1

        return CoreMarginBreakdown(
            naive_var_span_margin=naive_margin,
            core_market_risk=best_worst_mkt_loss,
            core_option_floor_addon=option_floor_addon_total,
            core_liquidity_penalty=total_liq_penalty,
            core_cashflow_t2=cashflow_risk_t2,
            core_cashflow_t1=cashflow_risk_t1,
            core_total_t2=total_t2,
            core_total_t1=total_t1,
            position_horizons=horizons_detail,
        )

    @staticmethod
    def evaluate_collateral_haircuts(margin_required: float) -> List[Tuple[str, float, float, float]]:
        """
        Calcula o valor de face necessário de colateral para cobrir `margin_required`
        considerando haircuts de liquidez/volatilidade e penalidade de Wrong-Way Risk (WWR).
        Retorna lista de (tipo_colateral, haircut_total_pct, face_necessaria, excesso_imobilizado).
        """
        schedules = [
            ("LFT (Tesouro Selic — Baixa Duration)", 0.015),
            ("NTN-B Longa (IPCA+ — Risco de Juro Real)", 0.095),
            ("Ações Blue-Chip Não Correlacionadas", 0.250),
            ("Ações Correlacionadas (c/ Penalidade WWR)", 0.350),
        ]
        out: List[Tuple[str, float, float, float]] = []
        for label, hc in schedules:
            face_req = margin_required / (1.0 - hc)
            out.append((label, hc * 100.0, face_req, face_req - margin_required))
        return out


@dataclass
class XVAReport:
    structure_name: str
    cva_brl: float
    dva_brl: float
    bcva_brl: float
    fva_mva_brl: float
    total_xva_brl: float
    running_spread_bps: float
    peak_ee_brl: float


class XVAEngine:
    """
    Motor analítico discreto de XVA (CVA, DVA, BCVA e FVA/MVA) para derivativos OTC
    (Interest Rate Swap e Cross-Currency Swap) com e sem acordo de colateral (CSA).
    """

    @staticmethod
    def compute_xva(
        structure_name: str,
        notional_brl: float,
        maturity_years: float,
        r_ois: float,
        cpty_cds_bps: float,
        own_cds_bps: float,
        funding_spread_bps: float,
        lgd: float = 0.60,
        rate_vol_annual: float = 0.0185,
        fx_vol_annual: float = 0.1650,
        is_cross_currency: bool = False,
        has_csa_bilateral: bool = False,
        mpor_days: int = 10,
        steps_per_year: int = 2,
    ) -> XVAReport:
        n_steps = int(round(maturity_years * steps_per_year))
        dt = maturity_years / n_steps
        lam_cpty = (cpty_cds_bps / 10_000.0) / lgd
        lam_own = (own_cds_bps / 10_000.0) / lgd
        f_spread = funding_spread_bps / 10_000.0

        cva = 0.0
        dva = 0.0
        fva_mva = 0.0
        peak_ee = 0.0
        annuity = 0.0

        s_cpty_prev = 1.0
        s_own_prev = 1.0
        sqrt_2pi = math.sqrt(2.0 * math.pi)
        mpor_yr = mpor_days / 252.0

        for k in range(1, n_steps + 1):
            t = k * dt
            t_mid = (k - 0.5) * dt
            df = math.exp(-r_ois * t)
            annuity += df * dt

            rem_t = max(maturity_years - t_mid, 0.0)
            # Exposição Positiva Esperada EE(t) = E[max(V_t, 0)] = sigma_V(t) / sqrt(2*pi)
            if has_csa_bilateral:
                # Com CSA diário, exposição residual limita-se à variação na janela MPOR (10 d.u.)
                if is_cross_currency:
                    sigma_v = notional_brl * math.sqrt((rate_vol_annual * rem_t) ** 2 + fx_vol_annual ** 2) * math.sqrt(mpor_yr)
                else:
                    sigma_v = notional_brl * rate_vol_annual * max(rem_t, 0.25) * math.sqrt(mpor_yr)
            else:
                # Sem colateral: IRS tem perfil em corcova (hump); CCS cresce até o vencimento (principal)
                if is_cross_currency:
                    sigma_v = notional_brl * math.sqrt(
                        (rate_vol_annual * rem_t * math.sqrt(t_mid)) ** 2
                        + (fx_vol_annual * math.sqrt(t_mid)) ** 2
                    )
                else:
                    sigma_v = notional_brl * rate_vol_annual * rem_t * math.sqrt(t_mid)

            ee_t = sigma_v / sqrt_2pi
            ene_t = ee_t  # Simetria aproximada para swap par no início
            peak_ee = max(peak_ee, ee_t)

            s_cpty = math.exp(-lam_cpty * t)
            s_own = math.exp(-lam_own * t)
            pd_cpty = s_cpty_prev - s_cpty
            pd_own = s_own_prev - s_own

            # CVA unilateral e DVA (ponderados pela sobrevivência conjunta aproximada)
            cva += lgd * df * ee_t * pd_cpty * s_own_prev
            dva += lgd * df * ene_t * pd_own * s_cpty_prev

            # FVA (sem CSA: financiamento da exposição) ou MVA (com CSA: financiamento da Margem Inicial 99% MPOR)
            if has_csa_bilateral:
                im_est = 2.3263 * sigma_v  # Margem Inicial SIMM/CCP a 99% no MPOR
                fva_mva += df * im_est * f_spread * dt * s_cpty_prev * s_own_prev
            else:
                fva_mva += df * ee_t * f_spread * dt * s_cpty_prev * s_own_prev

            s_cpty_prev = s_cpty
            s_own_prev = s_own

        bcva = cva - dva
        total_xva = cva + fva_mva  # Custo econômico efetivo cobrado pela mesa (sem monetizar DVA no CET1)
        running_bps = (total_xva / (notional_brl * annuity)) * 10_000.0

        return XVAReport(
            structure_name=structure_name,
            cva_brl=cva,
            dva_brl=dva,
            bcva_brl=bcva,
            fva_mva_brl=fva_mva,
            total_xva_brl=total_xva,
            running_spread_bps=running_bps,
            peak_ee_brl=peak_ee,
        )


@dataclass
class ZeroDTEStrike:
    strike: float
    iv: float
    dealer_net_call_oi: int   # Positivo = dealer Long Call (+Gamma)
    dealer_net_put_oi: int    # Negativo = dealer Short Put (-Gamma)


@dataclass
class GEXRegimeRow:
    spot: float
    gex_usd_mm: float
    regime: str
    dealer_hedge_flow_minus1pct_mm: float
    vol_amplification_factor: float


class ZeroDTEGammaEngine:
    """
    Simulador de Gamma Exposure (GEX) para cadeia de opções 0DTE (Zero Days to Expiration)
    sobre índice acionário (referência SPX = 5.500 pts, 4 horas até o fechamento).
    Demonstra numericamente o ponto de Gamma Flip e a inversão do delta-hedging dos
    market makers (amortecedor sob GEX > 0 vs. acelerador sob GEX < 0).
    """

    @staticmethod
    def default_chain() -> List[ZeroDTEStrike]:
        # Open interest líquido dos dealers (em contratos SPX, multiplicador US$ 100/pt)
        # Calibrado para ordem de grandeza institucional real (GEX de -US$ 3,5 bi a +US$ 4,0 bi / 1%)
        return [
            ZeroDTEStrike(5375.0, 0.255, +300, -2_800),
            ZeroDTEStrike(5400.0, 0.235, +400, -4_400),
            ZeroDTEStrike(5425.0, 0.215, +600, -5_600),
            ZeroDTEStrike(5450.0, 0.195, +1_000, -5_000),
            ZeroDTEStrike(5475.0, 0.178, +1_600, -3_600),
            ZeroDTEStrike(5500.0, 0.165, +3_200, -2_200),
            ZeroDTEStrike(5525.0, 0.155, +4_800, -1_200),
            ZeroDTEStrike(5550.0, 0.148, +5_800, -800),
            ZeroDTEStrike(5575.0, 0.144, +4_400, -400),
            ZeroDTEStrike(5600.0, 0.142, +3_000, -300),
            ZeroDTEStrike(5625.0, 0.145, +1_600, -200),
        ]

    @staticmethod
    def net_gex_usd_mm(
        spot: float,
        chain: Sequence[ZeroDTEStrike],
        hours_to_expiry: float = 4.0,
        r: float = 0.045,
        q: float = 0.015,
        multiplier: float = 100.0,
    ) -> float:
        """
        GEX líquido em US$ milhões por movimento de 1% do índice:
            GEX = sum_i Gamma_i * (OI_call_dealer + OI_put_dealer) * M * S^2 * 0.01
        Nota: Gamma de Call e Put europeias de mesmo (K, T) é idêntico; o sinal vem da
        posição líquida do market maker (+ comprado em gama, - vendido em gama).
        """
        T = hours_to_expiry / (6.5 * 252.0)
        total_gex_usd = 0.0
        for row in chain:
            res = DerivativesEngine.bsm_price_and_greeks(spot, row.strike, T, r, row.iv, q, "call")
            net_oi = row.dealer_net_call_oi + row.dealer_net_put_oi
            total_gex_usd += res.gamma * net_oi * multiplier * (spot ** 2) * 0.01
        return total_gex_usd / 1_000_000.0

    @classmethod
    def find_gamma_flip(
        cls,
        chain: Sequence[ZeroDTEStrike],
        low_spot: float = 5375.0,
        high_spot: float = 5625.0,
        hours_to_expiry: float = 4.0,
    ) -> float:
        """Localiza o nível exato de Gamma Flip (GEX(S) = 0) via bisseção."""
        lo, hi = low_spot, high_spot
        g_lo = cls.net_gex_usd_mm(lo, chain, hours_to_expiry)
        for _ in range(60):
            mid = 0.5 * (lo + hi)
            g_mid = cls.net_gex_usd_mm(mid, chain, hours_to_expiry)
            if abs(g_mid) < 1e-6:
                return mid
            if (g_lo < 0 and g_mid < 0) or (g_lo > 0 and g_mid > 0):
                lo = mid
                g_lo = g_mid
            else:
                hi = mid
        return 0.5 * (lo + hi)

    @classmethod
    def analyze_spot_grid(
        cls,
        spot_levels: Sequence[float],
        chain: Sequence[ZeroDTEStrike],
        hours_to_expiry: float = 4.0,
        market_depth_usd_mm_per_1pct: float = 6_500.0,
    ) -> List[GEXRegimeRow]:
        """
        Para cada nível de índice, calcula GEX, fluxo mecânico de hedge dos dealers
        diante de queda súbita de -1,0% e o fator de amplificação/amortecimento de
        volatilidade endógena: 1 / (1 + GEX / Depth).
        """
        rows: List[GEXRegimeRow] = []
        for s in spot_levels:
            gex = cls.net_gex_usd_mm(s, chain, hours_to_expiry)
            # Diante de queda de -1% (delta_pct = -1): Fluxo = -GEX * (-1) = +GEX
            # GEX > 0 -> dealers COMPRAM na queda (+US$); GEX < 0 -> dealers VENDEM na queda (-US$)
            hedge_flow = gex
            # Fator de amplificação endógena de preço: delta_P_efetivo / delta_P_exogeno = 1 / (1 + GEX / Depth)
            denom = max(1.0 + (gex / market_depth_usd_mm_per_1pct), 0.25)
            amp = 1.0 / denom
            if gex > 75.0:
                regime = "GEX POSITIVO (Amortecedor)"
            elif gex < -75.0:
                regime = "GEX NEGATIVO (Amplificador)"
            else:
                regime = "ZONA DE GAMMA FLIP (Transição)"
            rows.append(GEXRegimeRow(s, gex, regime, hedge_flow, amp))
        return rows


# ==============================================================================
# 5C. MÓDULO 6 — ESTRATÉGIAS DE OPÇÕES (2ª ORDEM), HEDGE MULTI-ATIVOS & PORTABLE ALPHA
# ==============================================================================

@dataclass
class SecondOrderGreeks:
    price: float
    delta: float
    gamma: float
    vega_1pct: float
    theta_day: float
    rho_1pct: float
    vanna_1pct: float   # Variacao de Delta por +1pp de vol implicita
    volga_1pct: float   # Variacao de Vega(1%) por +1pp de vol implicita
    charm_day: float    # Variacao de Delta por passagem de 1 dia util
    speed: float        # dGamma / dS
    color_day: float    # dGamma / dt (por dia util)


@dataclass
class OptionLeg:
    instrument: str     # "stock", "call", "put"
    qty: float          # + comprado, - vendido
    strike: float = 0.0
    sigma: float = 0.24


@dataclass
class StrategyReport:
    name: str
    structure_desc: str
    net_option_cost: float
    delta: float
    gamma: float
    vega_1pct: float
    theta_day: float
    vanna_1pct: float
    volga_1pct: float
    charm_day: float
    payoffs_pnl: Dict[float, float]


class AdvancedOptionsEngine:
    """
    Motor institucional de opções: Gregas analíticas de 1ª, 2ª e 3ª ordem (Vanna,
    Volga/Vomma, Charm, Speed, Color), comparador de estratégias compostas com skew
    de volatilidade e simulador Monte Carlo de Gamma Scalping.
    """

    @staticmethod
    def skew_vol(S0: float, K: float, atm_vol: float = 0.24) -> float:
        """Curva parametrizada de Volatility Skew (típica de ações/índices)."""
        x = math.log(K / S0)
        return max(0.10, atm_vol - 0.30 * x + 0.35 * (x * x))

    @staticmethod
    def bsm_second_order_greeks(
        S: float,
        K: float,
        T: float,
        r: float,
        sigma: float,
        q: float = 0.0,
        option_type: str = "call",
    ) -> SecondOrderGreeks:
        base = DerivativesEngine.bsm_price_and_greeks(S, K, T, r, sigma, q, option_type)
        if T <= 1e-10:
            return SecondOrderGreeks(
                base.price, base.delta, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0
            )
        sqrt_T = math.sqrt(T)
        d1, d2 = base.d1, base.d2
        disc_q = math.exp(-q * T)
        pdf_d1 = norm_pdf(d1)
        vega_raw = S * disc_q * pdf_d1 * sqrt_T

        # Vanna = dDelta/dSigma = dVega/dS = -e^(-qT) * phi(d1) * d2 / sigma
        vanna_raw = -disc_q * pdf_d1 * (d2 / sigma)
        vanna_1pct = vanna_raw * 0.01

        # Volga (Vomma) = d^2V / dSigma^2 = Vega * d1 * d2 / sigma
        # Por unidade de (1pp)^2: variacao de Vega_1pct para +1pp de vol
        volga_raw = vega_raw * (d1 * d2) / sigma
        volga_1pct = volga_raw * 0.0001

        # Charm = dDelta/dt = -dDelta/dT (variacao do Delta conforme o tempo passa)
        charm_common = -disc_q * pdf_d1 * (
            (2.0 * (r - q) * T - d2 * sigma * sqrt_T) / (2.0 * T * sigma * sqrt_T)
        )
        if option_type.lower() == "call":
            charm_annual = q * disc_q * norm_cdf(d1) + charm_common
        else:
            charm_annual = -q * disc_q * norm_cdf(-d1) + charm_common
        charm_day = charm_annual / 252.0

        # Speed = dGamma/dS = -(Gamma / S) * (d1 / (sigma*sqrt(T)) + 1)
        speed = -(base.gamma / S) * ((d1 / (sigma * sqrt_T)) + 1.0)

        # Color = dGamma/dt = -dGamma/dT (variacao do Gamma com a passagem do tempo)
        color_annual = (
            disc_q
            * (pdf_d1 / (2.0 * S * T * sigma * sqrt_T))
            * (
                2.0 * q * T
                + 1.0
                + ((2.0 * (r - q) * T - d2 * sigma * sqrt_T) / (sigma * sqrt_T)) * d1
            )
        )
        color_day = color_annual / 252.0

        return SecondOrderGreeks(
            price=base.price,
            delta=base.delta,
            gamma=base.gamma,
            vega_1pct=base.vega_1pct,
            theta_day=base.theta_day,
            rho_1pct=base.rho_1pct,
            vanna_1pct=vanna_1pct,
            volga_1pct=volga_1pct,
            charm_day=charm_day,
            speed=speed,
            color_day=color_day,
        )

    @classmethod
    def solve_zero_cost_collar_call_strike(
        cls, S0: float, K_put: float, T: float, r: float, q: float, atm_vol: float = 0.24
    ) -> float:
        """Encontra o strike da Call OTM cujo prêmio iguala o da Put OTM (Zero-Cost Collar)."""
        sig_put = cls.skew_vol(S0, K_put, atm_vol)
        put_prem = DerivativesEngine.bsm_price_and_greeks(S0, K_put, T, r, sig_put, q, "put").price
        lo, hi = S0 * 1.005, S0 * 1.45
        for _ in range(60):
            mid = 0.5 * (lo + hi)
            sig_c = cls.skew_vol(S0, mid, atm_vol)
            c_prem = DerivativesEngine.bsm_price_and_greeks(S0, mid, T, r, sig_c, q, "call").price
            if c_prem > put_prem:
                lo = mid
            else:
                hi = mid
        return 0.5 * (lo + hi)

    @classmethod
    def evaluate_strategy(
        cls,
        name: str,
        structure_desc: str,
        legs: Sequence[OptionLeg],
        S0: float,
        T: float,
        r: float,
        q: float,
        shock_grid: Sequence[float] = (-0.20, -0.10, 0.0, 0.10, 0.20),
    ) -> StrategyReport:
        net_opt_cost = 0.0
        delta = gamma = vega = theta = vanna = volga = charm = 0.0
        for leg in legs:
            if leg.instrument == "stock":
                delta += leg.qty * 1.0
            else:
                g = cls.bsm_second_order_greeks(S0, leg.strike, T, r, leg.sigma, q, leg.instrument)
                net_opt_cost += leg.qty * g.price
                delta += leg.qty * g.delta
                gamma += leg.qty * g.gamma
                vega += leg.qty * g.vega_1pct
                theta += leg.qty * g.theta_day
                vanna += leg.qty * g.vanna_1pct
                volga += leg.qty * g.volga_1pct
                charm += leg.qty * g.charm_day

        payoffs_pnl: Dict[float, float] = {}
        for sh in shock_grid:
            ST = S0 * (1.0 + sh)
            pnl = 0.0
            for leg in legs:
                if leg.instrument == "stock":
                    pnl += leg.qty * (ST - S0)
                elif leg.instrument == "call":
                    g0 = cls.bsm_second_order_greeks(S0, leg.strike, T, r, leg.sigma, q, "call")
                    pnl += leg.qty * (max(ST - leg.strike, 0.0) - g0.price)
                else:
                    g0 = cls.bsm_second_order_greeks(S0, leg.strike, T, r, leg.sigma, q, "put")
                    pnl += leg.qty * (max(leg.strike - ST, 0.0) - g0.price)
            payoffs_pnl[sh] = pnl

        return StrategyReport(
            name=name,
            structure_desc=structure_desc,
            net_option_cost=net_opt_cost,
            delta=delta,
            gamma=gamma,
            vega_1pct=vega,
            theta_day=theta,
            vanna_1pct=vanna,
            volga_1pct=volga,
            charm_day=charm,
            payoffs_pnl=payoffs_pnl,
        )

    @classmethod
    def compare_six_strategies(
        cls, S0: float, T: float, r: float, q: float, atm_vol: float = 0.24
    ) -> List[StrategyReport]:
        k_cc = round(S0 * 1.08, 2)
        k_put_col = round(S0 * 0.90, 2)
        k_call_col = round(cls.solve_zero_cost_collar_call_strike(S0, k_put_col, T, r, q, atm_vol), 2)
        k_atm = round(S0, 2)
        k_bcs_hi = round(S0 * 1.12, 2)
        k_ic_p1, k_ic_p2 = round(S0 * 0.85, 2), round(S0 * 0.91, 2)
        k_ic_c1, k_ic_c2 = round(S0 * 1.09, 2), round(S0 * 1.15, 2)
        k_tb_short, k_tb_long = round(S0 * 0.95, 2), round(S0 * 0.86, 2)

        def leg(inst: str, qty: float, k: float = 0.0) -> OptionLeg:
            return OptionLeg(inst, qty, k, cls.skew_vol(S0, k, atm_vol) if inst != "stock" else 0.0)

        specs = [
            (
                "Covered Call",
                f"+1 Ação / -1 Call({k_cc:.0f})",
                [leg("stock", +1.0), leg("call", -1.0, k_cc)],
            ),
            (
                "Zero-Cost Collar",
                f"+1 Ação / +1 Put({k_put_col:.0f}) / -1 Call({k_call_col:.1f})",
                [leg("stock", +1.0), leg("put", +1.0, k_put_col), leg("call", -1.0, k_call_col)],
            ),
            (
                "Bull Call Spread",
                f"+1 Call({k_atm:.0f}) / -1 Call({k_bcs_hi:.0f})",
                [leg("call", +1.0, k_atm), leg("call", -1.0, k_bcs_hi)],
            ),
            (
                "Iron Condor",
                f"+P({k_ic_p1:.0f})/-P({k_ic_p2:.0f})/-C({k_ic_c1:.0f})/+C({k_ic_c2:.0f})",
                [
                    leg("put", +1.0, k_ic_p1),
                    leg("put", -1.0, k_ic_p2),
                    leg("call", -1.0, k_ic_c1),
                    leg("call", +1.0, k_ic_c2),
                ],
            ),
            (
                "Long Straddle",
                f"+1 Call({k_atm:.0f}) / +1 Put({k_atm:.0f})",
                [leg("call", +1.0, k_atm), leg("put", +1.0, k_atm)],
            ),
            (
                "Tail-Risk Put Backspread",
                f"-1 Put({k_tb_short:.0f}) / +3 Puts({k_tb_long:.0f})",
                [leg("put", -1.0, k_tb_short), leg("put", +3.0, k_tb_long)],
            ),
        ]
        return [cls.evaluate_strategy(nm, desc, legs, S0, T, r, q) for nm, desc, legs in specs]

    @classmethod
    def simulate_gamma_scalping_mc(
        cls,
        S0: float,
        K: float,
        T_days: int,
        r: float,
        q: float,
        sigma_implied: float,
        sigma_realized: float,
        n_straddles: int = 10_000,
        n_paths: int = 200,
        seed: int = 2026,
    ) -> Dict[str, float]:
        """
        Simula mesa operando Gamma Scalping (Long Straddle ATM delta-neutro rebalanceado
        diariamente) e compara P&L médio realizado com o integrando teórico de variância:
            PnL_GS ≈ sum 0.5 * Gamma * S^2 * (sigma_real^2 - sigma_imp^2) * dt.
        """
        dt = 1.0 / 252.0
        T0 = T_days * dt
        c0 = DerivativesEngine.bsm_price_and_greeks(S0, K, T0, r, sigma_implied, q, "call")
        p0 = DerivativesEngine.bsm_price_and_greeks(S0, K, T0, r, sigma_implied, q, "put")
        straddle_cost = n_straddles * (c0.price + p0.price)

        pnls: Vector = []
        theo_pnls: Vector = []

        for path_idx in range(n_paths):
            rng = random.Random(seed + 7_000 + path_idx)
            S = S0
            delta_pos = n_straddles * (c0.delta + p0.delta)
            shares_hedge = -delta_pos
            cash = -straddle_cost - shares_hedge * S0
            theo_acc = 0.0

            for day in range(1, T_days + 1):
                rem_prev = (T_days - day + 1) * dt
                c_prev = DerivativesEngine.bsm_price_and_greeks(S, K, rem_prev, r, sigma_implied, q, "call")
                gamma_straddle = n_straddles * (2.0 * c_prev.gamma)
                theo_acc += 0.5 * gamma_straddle * (S ** 2) * (sigma_realized ** 2 - sigma_implied ** 2) * dt

                # Dividendo contínuo recebido/pago na posição de hedge de ações
                cash += shares_hedge * S * q * dt
                z = rng.gauss(0.0, 1.0)
                S = S * math.exp((r - q - 0.5 * sigma_realized ** 2) * dt + sigma_realized * math.sqrt(dt) * z)
                cash *= math.exp(r * dt)
                rem_T = (T_days - day) * dt

                if day < T_days:
                    c_now = DerivativesEngine.bsm_price_and_greeks(S, K, rem_T, r, sigma_implied, q, "call")
                    p_now = DerivativesEngine.bsm_price_and_greeks(S, K, rem_T, r, sigma_implied, q, "put")
                    target_shares = -n_straddles * (c_now.delta + p_now.delta)
                    trade_shares = target_shares - shares_hedge
                    cash -= trade_shares * S
                    shares_hedge = target_shares

            payoff_straddle = n_straddles * (max(S - K, 0.0) + max(K - S, 0.0))
            final_val = cash + shares_hedge * S + payoff_straddle
            pnls.append(final_val)
            theo_pnls.append(theo_acc)

        mean_pnl = statistics.mean(pnls)
        std_pnl = statistics.stdev(pnls) if len(pnls) > 1 else 0.0
        return {
            "straddle_cost": straddle_cost,
            "mean_pnl": mean_pnl,
            "std_pnl": std_pnl,
            "theo_mean_pnl": statistics.mean(theo_pnls),
            "roi_pct": (mean_pnl / straddle_cost) * 100.0,
        }


class MultiAssetHedgeEngine:
    """
    Otimizador de Hedge Corporativo e de Fundos:
    1) Minimum-Variance Hedge Ratio (MVHR), R² de eficiência, Cross-Hedge e Tailing the Hedge;
    2) Beta Hedging de carteiras de ações com contratos futuros de índice (IND/WIN).
    """

    @staticmethod
    def cross_hedge_mvhr(
        spot_qty_bbl: float = 500_000.0,
        spot_price_usd: float = 98.00,
        fut_price_usd: float = 84.00,
        contract_size_bbl: float = 1_000.0,
        sigma_s: float = 0.280,
        sigma_f: float = 0.245,
        rho: float = 0.88,
        r_usd: float = 0.045,
        hedge_horizon_years: float = 0.50,
        seed: int = 2026,
    ) -> Dict[str, float]:
        # Fórmula analítica fechada: h* = rho * (sigma_S / sigma_F)
        h_star = rho * (sigma_s / sigma_f)
        r_squared = rho ** 2
        vol_reduction_pct = (1.0 - math.sqrt(1.0 - r_squared)) * 100.0

        notional_spot = spot_qty_bbl * spot_price_usd
        notional_fut_unit = contract_size_bbl * fut_price_usd

        # Contratos por razão física (sem tailing), por valor financeiro e com Tailing (e^-rT)
        n_naive_1to1 = spot_qty_bbl / contract_size_bbl
        n_mvhr_physical = h_star * (spot_qty_bbl / contract_size_bbl)
        n_mvhr_value = h_star * (notional_spot / notional_fut_unit)
        tail_factor = math.exp(-r_usd * hedge_horizon_years)
        n_mvhr_tailed = n_mvhr_value * tail_factor

        # Validação empírica por simulação de 252 dias úteis (choques de QAV vs. Brent)
        rng = random.Random(seed + 9_001)
        dt = 1.0 / 252.0
        s_d = sigma_s * math.sqrt(dt)
        f_d = sigma_f * math.sqrt(dt)
        unhedged_pnls: Vector = []
        naive_pnls: Vector = []
        mvhr_pnls: Vector = []

        n_opt_int = round(n_mvhr_tailed)
        n_naive_int = round(n_naive_1to1)

        for _ in range(252):
            z1 = rng.gauss(0.0, 1.0)
            z2 = rho * z1 + math.sqrt(1.0 - rho ** 2) * rng.gauss(0.0, 1.0)
            # Cia aérea tem exposição comprada em custo (sofre quando preço sobe: -dS)
            dS = spot_price_usd * (s_d * z2)
            dF = fut_price_usd * (f_d * z1)
            pnl_unhedged = -spot_qty_bbl * dS
            # Comprado em futuros de Brent para compensar alta do combustível
            pnl_naive = pnl_unhedged + n_naive_int * contract_size_bbl * dF
            pnl_mvhr = pnl_unhedged + n_opt_int * contract_size_bbl * dF
            unhedged_pnls.append(pnl_unhedged)
            naive_pnls.append(pnl_naive)
            mvhr_pnls.append(pnl_mvhr)

        vol_unhedged = statistics.stdev(unhedged_pnls) * math.sqrt(252.0)
        vol_naive = statistics.stdev(naive_pnls) * math.sqrt(252.0)
        vol_mvhr = statistics.stdev(mvhr_pnls) * math.sqrt(252.0)
        emp_r2 = 1.0 - (vol_mvhr / vol_unhedged) ** 2

        return {
            "notional_spot": notional_spot,
            "notional_fut_unit": notional_fut_unit,
            "h_star": h_star,
            "r_squared": r_squared,
            "emp_r2": emp_r2,
            "vol_reduction_pct": vol_reduction_pct,
            "n_naive_1to1": n_naive_1to1,
            "n_mvhr_physical": n_mvhr_physical,
            "n_mvhr_value": n_mvhr_value,
            "tail_factor": tail_factor,
            "n_mvhr_tailed": n_mvhr_tailed,
            "n_opt_int": float(n_opt_int),
            "vol_unhedged_usd": vol_unhedged,
            "vol_naive_usd": vol_naive,
            "vol_mvhr_usd": vol_mvhr,
        }

    @staticmethod
    def beta_hedge_equities(
        portfolio_value_brl: float = 50_000_000.0,
        beta_current: float = 1.25,
        ind_future_points: float = 132_000.0,
        ind_multiplier: float = 1.0,
        win_multiplier: float = 0.20,
        target_betas: Sequence[float] = (0.00, 0.50, 1.50),
        stress_mkt_return: float = -0.15,
        active_alpha_stress: float = +0.015,
    ) -> List[Dict[str, float]]:
        ind_notional = ind_future_points * ind_multiplier
        win_notional = ind_future_points * win_multiplier
        results: List[Dict[str, float]] = []

        for beta_tgt in target_betas:
            exact_ind = (beta_tgt - beta_current) * (portfolio_value_brl / ind_notional)
            # Decomposição exata em lotes cheios IND + ajuste fino em minicontratos WIN
            ind_int = int(exact_ind)  # truncamento na direção de zero
            rem_notional = (exact_ind - ind_int) * ind_notional
            win_int = int(round(rem_notional / win_notional))
            hedge_notional = ind_int * ind_notional + win_int * win_notional
            beta_eff = beta_current + hedge_notional / portfolio_value_brl

            # Teste de estresse: Ibovespa cai -15% e carteira gera alpha idiossincrático de +1,5%
            pnl_equity = portfolio_value_brl * (beta_current * stress_mkt_return + active_alpha_stress)
            pnl_futures = hedge_notional * stress_mkt_return
            pnl_total = pnl_equity + pnl_futures

            results.append({
                "beta_target": beta_tgt,
                "exact_ind": exact_ind,
                "ind_contracts": float(ind_int),
                "win_contracts": float(win_int),
                "hedge_notional": hedge_notional,
                "beta_effective": beta_eff,
                "stress_pnl_equity": pnl_equity,
                "stress_pnl_futures": pnl_futures,
                "stress_pnl_total": pnl_total,
                "stress_return_pct": (pnl_total / portfolio_value_brl) * 100.0,
            })
        return results


@dataclass
class AllocationMetrics:
    name: str
    cagr: float
    ann_vol: float
    sharpe: float
    sortino: float
    max_drawdown: float
    calmar: float
    final_wealth_multiple: float


class InstitutionalAllocationSimulator:
    """
    Compara em simulação multi-ativos de 10 anos (2.520 dias úteis):
    1) Portfólio 60/40 Clássico;
    2) Modelo Endowment Institucional (Estilo David Swensen / Yale — 7 classes);
    3) Arquitetura Portable Alpha (Beta 60/40 via Futuros + Alpha Market-Neutral sobre CDI).
    """

    @staticmethod
    def _eval_path(name: str, daily_returns: Sequence[float], rf_annual: float) -> AllocationMetrics:
        n = len(daily_returns)
        wealth = 1.0
        peak = 1.0
        max_dd = 0.0
        rf_d = rf_annual / 252.0
        downside_sq: Vector = []

        for r in daily_returns:
            wealth *= (1.0 + r)
            if wealth > peak:
                peak = wealth
            dd = (peak - wealth) / peak
            if dd > max_dd:
                max_dd = dd
            diff = min(0.0, r - rf_d)
            downside_sq.append(diff * diff)

        years = n / 252.0
        cagr = (wealth ** (1.0 / years)) - 1.0
        ann_vol = statistics.stdev(daily_returns) * math.sqrt(252.0)
        downside_dev = math.sqrt(sum(downside_sq) / n) * math.sqrt(252.0)
        sharpe = (cagr - rf_annual) / ann_vol if ann_vol > 1e-12 else 0.0
        sortino = (cagr - rf_annual) / downside_dev if downside_dev > 1e-12 else 0.0
        calmar = cagr / max_dd if max_dd > 1e-12 else 0.0

        return AllocationMetrics(
            name=name,
            cagr=cagr,
            ann_vol=ann_vol,
            sharpe=sharpe,
            sortino=sortino,
            max_drawdown=max_dd,
            calmar=calmar,
            final_wealth_multiple=wealth,
        )

    @classmethod
    def run_comparison(
        cls, rf_annual: float = 0.1050, n_days: int = 2520, n_paths: int = 40, seed: int = 2026
    ) -> List[AllocationMetrics]:
        # Universo de 8 motores institucionais (horizontes anuais, retornos nominais em BRL):
        # 0: Ações BR (IBOV)      1: Ações Globais (S&P BRL)  2: NTN-B / RF Real
        # 3: Crédito Privado/HY   4: FIIs / REITs             5: Alternativos (PE/Infra)
        # 6: Ouro / Commodities   7: Alpha Market-Neutral (excesso puro sobre CDI)
        mu = [0.165, 0.158, 0.135, 0.142, 0.145, 0.195, 0.125, 0.045]
        vol = [0.230, 0.180, 0.105, 0.075, 0.130, 0.150, 0.160, 0.055]
        corr = [
            [1.00, 0.42, 0.50, 0.38, 0.55, 0.40, -0.22, 0.08],
            [0.42, 1.00, 0.24, 0.30, 0.32, 0.48,  0.18, 0.06],
            [0.50, 0.24, 1.00, 0.45, 0.60, 0.22, -0.15, 0.04],
            [0.38, 0.30, 0.45, 1.00, 0.42, 0.35, -0.05, 0.10],
            [0.55, 0.32, 0.60, 0.42, 1.00, 0.30, -0.10, 0.05],
            [0.40, 0.48, 0.22, 0.35, 0.30, 1.00,  0.05, 0.12],
            [-0.22, 0.18, -0.15, -0.05, -0.10, 0.05, 1.00, 0.02],
            [0.08, 0.06, 0.04, 0.10, 0.05, 0.12,  0.02, 1.00],
        ]
        n_assets = len(mu)
        cov_d = [
            [(corr[i][j] * vol[i] * vol[j]) / 252.0 for j in range(n_assets)]
            for i in range(n_assets)
        ]
        L = cholesky(cov_d)

        # Choques de estresse macro raros (prob. 0,4%/dia ~ 1 dia/ano) com compensação exata de drift
        p_jump = 0.004
        jumps = [-0.045, -0.032, -0.018, -0.014, -0.025, -0.015, +0.018, 0.0]
        mu_d = [(mu[i] / 252.0) - p_jump * jumps[i] for i in range(n_assets)]

        # Pesos das 3 arquiteturas:
        # 60/40 Clássico: 30% IBOV + 30% S&P BRL + 40% NTN-B
        w_6040 = [0.30, 0.30, 0.40, 0.00, 0.00, 0.00, 0.00, 0.00]
        # Endowment Swensen: 10% IBOV, 20% Global, 12% NTN-B, 13% Crédito, 10% FIIs/REITs, 25% PE/Infra, 10% Ouro/Comm
        w_endow = [0.10, 0.20, 0.12, 0.13, 0.10, 0.25, 0.10, 0.00]
        roll_cost_d = 0.0030 / 252.0

        buckets: Dict[str, List[AllocationMetrics]] = {
            "60/40 Clássico (Ações/RF)": [],
            "Endowment Institucional (Swensen)": [],
            "Portable Alpha (60/40 + MN)": [],
        }

        for p_idx in range(n_paths):
            rng = random.Random(seed + 12_345 + p_idx)
            r_6040: Vector = []
            r_endow: Vector = []
            r_palpha: Vector = []

            for _ in range(n_days):
                z = [rng.gauss(0.0, 1.0) for _ in range(n_assets)]
                asset_r = [mu_d[i] + dot(L[i], z) for i in range(n_assets)]
                if rng.random() < p_jump:
                    for i in range(n_assets):
                        asset_r[i] += jumps[i]

                ret60 = dot(w_6040, asset_r)
                ret_en = dot(w_endow, asset_r)
                ret_pa = ret60 - roll_cost_d + 0.85 * asset_r[7]

                r_6040.append(ret60)
                r_endow.append(ret_en)
                r_palpha.append(ret_pa)

            buckets["60/40 Clássico (Ações/RF)"].append(cls._eval_path("60/40 Clássico (Ações/RF)", r_6040, rf_annual))
            buckets["Endowment Institucional (Swensen)"].append(cls._eval_path("Endowment Institucional (Swensen)", r_endow, rf_annual))
            buckets["Portable Alpha (60/40 + MN)"].append(cls._eval_path("Portable Alpha (60/40 + MN)", r_palpha, rf_annual))

        summary: List[AllocationMetrics] = []
        for nm, items in buckets.items():
            cagr_m = statistics.mean(x.cagr for x in items)
            vol_m = statistics.mean(x.ann_vol for x in items)
            sharpe_m = statistics.mean(x.sharpe for x in items)
            sortino_m = statistics.mean(x.sortino for x in items)
            mdd_m = statistics.mean(x.max_drawdown for x in items)
            calmar_m = statistics.mean(x.calmar for x in items)
            mult_m = statistics.mean(x.final_wealth_multiple for x in items)
            summary.append(AllocationMetrics(nm, cagr_m, vol_m, sharpe_m, sortino_m, mdd_m, calmar_m, mult_m))
        return summary


# ==============================================================================
# 6. ORQUESTRAÇÃO E RELATÓRIO EXECUTIVO NO TERMINAL
# ==============================================================================

def banner(title: str) -> None:
    print("\n" + "=" * 88)
    print(f"  {title}")
    print("=" * 88)


def run_full_suite(live: bool = False, seed: int = 2026, notional: float = 10_000_000.0) -> None:
    print("=" * 88)
    print("  CAPÍTULO 5 — LABORATÓRIO QUANTITATIVO INTEGRADO DE MERCADO FINANCEIRO E RISCO")
    print("  Markowitz | Nelson-Siegel | Black-Scholes | VaR/ES | B3 CORE/XVA/GEX | Opções/Hedge/Alpha")
    print("=" * 88)

    inputs = MarketDataProvider.load(live=live)
    print(f"  Fonte de Dados : {inputs.source}")
    print(f"  Motor Numérico : Pure Python Determinístico (NumPy disponível: {'Sim' if HAS_NUMPY else 'Não'})")
    print(f"  Notional Base  : R$ {notional:,.2f} | Taxa Livre de Risco (rf): {inputs.rf_rate * 100:.2f}% a.a.")
    if inputs.selic_live_info:
        print(f"  Info Live BCB  : {inputs.selic_live_info}")

    # ------------------------------------------------------------------
    # BLOCO 1: MARKOWITZ & RISK PARITY
    # ------------------------------------------------------------------
    banner("MÓDULO 1 — OTIMIZAÇÃO DE PORTFÓLIO (MARKOWITZ, FRONTEIRA EFICIENTE & RISK PARITY)")
    opt = MarkowitzOptimizer(inputs)
    gmvp_un = opt.gmvp_unconstrained()
    gmvp_lo = opt.gmvp_long_only()
    tang_un = opt.tangency_unconstrained()
    tang_lo = opt.tangency_long_only()
    erc = opt.risk_parity()

    print("\n  [1.1] Comparativo dos Portfólios Ótimos (Pesos em %):")
    header = f"  {'Portfólio':<32} {'Ret(%)':>7} {'Vol(%)':>7} {'Sharpe':>7} {'DivRat':>7} | " + " ".join(
        f"{a.split()[0]:>7}" for a in inputs.asset_names
    )
    print(header)
    print("  " + "-" * (len(header) - 2))
    for st in (gmvp_un, gmvp_lo, tang_un, tang_lo, erc):
        w_str = " ".join(f"{w * 100:6.1f}%" for w in st.weights)
        print(
            f"  {st.name:<32} {st.expected_return * 100:6.2f}% {st.volatility * 100:6.2f}% "
            f"{st.sharpe:7.3f} {st.diversification_ratio:7.2f} | {w_str}"
        )

    print("\n  [1.2] Decomposição da Contribuição Percentual ao Risco (ERC vs. Tangente Long-Only):")
    print(f"  {'Ativo':<24} {'Peso Tang.(%)':>14} {'Risco Tang.(%)':>15} | {'Peso ERC(%)':>12} {'Risco ERC(%)':>13}")
    print("  " + "-" * 84)
    for i, name in enumerate(inputs.asset_names):
        print(
            f"  {name:<24} {tang_lo.weights[i] * 100:13.2f}% {tang_lo.risk_contributions_pct[i] * 100:14.2f}% | "
            f"{erc.weights[i] * 100:11.2f}% {erc.risk_contributions_pct[i] * 100:12.2f}%"
        )

    print("\n  [1.3] Pontos Selecionados da Fronteira Eficiente (Long-Only):")
    frontier = opt.efficient_frontier_long_only(num_points=7)
    print(f"  {'Ponto':<14} {'Retorno(%)':>11} {'Volatilidade(%)':>16} {'Sharpe':>8} | Alocação Principal")
    print("  " + "-" * 84)
    for pt in frontier:
        top_idx = max(range(len(pt.weights)), key=lambda idx: pt.weights[idx])
        top_lbl = f"{inputs.asset_names[top_idx]} ({pt.weights[top_idx] * 100:.1f}%)"
        print(
            f"  {pt.name:<14} {pt.expected_return * 100:10.2f}% {pt.volatility * 100:15.2f}% "
            f"{pt.sharpe:8.3f} | {top_lbl}"
        )

    # ------------------------------------------------------------------
    # BLOCO 2: RENDA FIXA — NELSON-SIEGEL, DURATION E CONVEXIDADE EM NTN-B
    # ------------------------------------------------------------------
    banner("MÓDULO 2 — CURVA DE JUROS (NELSON-SIEGEL), DURATION & CONVEXIDADE EM NTN-B")
    # Curva nominal brasileira estilizada (juros curtos ~10,8%, inclinação positiva moderada)
    ns_nom = NelsonSiegelParams(beta0=0.1280, beta1=-0.0205, beta2=0.0185, lam=2.40)
    print("\n  [2.1] Estrutura a Termo da Taxa de Juros (Nelson-Siegel Nominal):")
    print(f"  Parâmetros: beta0={ns_nom.beta0 * 100:.2f}%, beta1={ns_nom.beta1 * 100:.2f}%, "
          f"beta2={ns_nom.beta2 * 100:.2f}%, lambda={ns_nom.lam:.2f} anos")
    print(f"  {'Vértice (anos)':>14} {'Taxa Spot (% a.a.)':>20} {'Forward Inst. (% a.a.)':>24} {'Fator Desconto':>18}")
    print("  " + "-" * 80)
    for tau in (0.5, 1.0, 2.0, 3.0, 5.0, 10.0, 15.0, 30.0):
        sp = FixedIncomeEngine.nelson_siegel_spot(tau, ns_nom)
        fw = FixedIncomeEngine.nelson_siegel_forward(tau, ns_nom)
        df = math.exp(-sp * tau)
        print(f"  {tau:14.1f} {sp * 100:19.2f}% {fw * 100:23.2f}% {df:18.5f}")

    # Análise de NTN-B Longa (15 anos, cupom 6,00% real a.a., VNA = R$ 4.450,00, y = IPCA + 6,60%)
    vna = 4450.00
    ytm0 = 0.0660
    mat = 15.0
    ntnb = FixedIncomeEngine.price_ntnb(vna, 0.0600, ytm0, mat)
    print("\n  [2.2] Métricas de Risco da NTN-B 15 Anos (Cupom Real 6,00% | VNA = R$ 4.450,00 | YTM = IPCA+6,60%):")
    print(f"  PU Base (Marcação a Mercado) : R$ {ntnb['price']:,.2f}")
    print(f"  Duration de Macaulay         : {ntnb['mac_duration']:.4f} anos")
    print(f"  Duration Modificada          : {ntnb['mod_duration']:.4f} anos")
    print(f"  Convexidade                  : {ntnb['convexity']:.2f}")
    print(f"  DV01 (por R$ 1.000.000)      : R$ {ntnb['dv01_per_1mm']:,.2f} por +1 bp")

    print("\n  [2.3] Teste de Estresse de Taxa Real (+200 bps e -200 bps): 1ª Ordem vs. 2ª Ordem:")
    print(f"  {'Choque':>10} {'PU Novo(R$)':>13} {'Exato(%)':>10} {'1ª Ord(%)':>11} {'2ª Ord(%)':>11} "
          f"{'Erro 1ª(bps)':>13} {'Erro 2ª(bps)':>13}")
    print("  " + "-" * 85)
    for shock in (+200.0, -200.0):
        sh = FixedIncomeEngine.shock_analysis_ntnb(vna, 0.0600, ytm0, mat, shock)
        print(
            f"  {shock:+8.0f}bp {sh['p_new']:13,.2f} {sh['exact_pct'] * 100:+9.2f}% "
            f"{sh['approx1_pct'] * 100:+10.2f}% {sh['approx2_pct'] * 100:+10.2f}% "
            f"{sh['err1_bps']:+12.1f} {sh['err2_bps']:+12.1f}"
        )

    # ------------------------------------------------------------------
    # BLOCO 3: BLACK-SCHOLES-MERTON, GREGAS, VOL IMPLÍCITA & DELTA-HEDGING
    # ------------------------------------------------------------------
    banner("MÓDULO 3 — DERIVATIVOS: BLACK-SCHOLES-MERTON, GREGAS, VOL IMPLÍCITA & DELTA-HEDGING")
    S0 = inputs.spot_price_option
    K = round(S0, 0)  # Opção ATM
    T = 63.0 / 252.0  # 3 meses (63 dias úteis)
    r = math.log(1.0 + inputs.rf_rate)  # Taxa contínua equivalente
    q = 0.025  # Dividend yield contínuo estimado
    sigma = 0.2400

    call = DerivativesEngine.bsm_price_and_greeks(S0, K, T, r, sigma, q, "call")
    put = DerivativesEngine.bsm_price_and_greeks(S0, K, T, r, sigma, q, "put")
    pcp_lhs = call.price - put.price
    pcp_rhs = S0 * math.exp(-q * T) - K * math.exp(-r * T)
    pcp_err = abs(pcp_lhs - pcp_rhs)

    print(f"\n  [3.1] Precificação BSM (Ativo=BOVA11 Proxy, S0=R$ {S0:.2f}, K=R$ {K:.2f}, T=63du, r={r*100:.2f}%, q={q*100:.2f}%, vol={sigma*100:.1f}%):")
    print(f"  {'Tipo':<8} {'Preço(R$)':>11} {'Delta':>9} {'Gamma':>10} {'Vega(1%)':>10} {'Theta/dia':>11} {'Rho(1%)':>10}")
    print("  " + "-" * 74)
    for opt_res in (call, put):
        print(
            f"  {opt_res.option_type.upper():<8} {opt_res.price:11.4f} {opt_res.delta:9.4f} "
            f"{opt_res.gamma:10.5f} {opt_res.vega_1pct:10.4f} {opt_res.theta_day:11.4f} {opt_res.rho_1pct:10.4f}"
        )
    print(f"  Verificação da Paridade Put-Call: (C - P) = {pcp_lhs:.6f} | (S*e^-qT - K*e^-rT) = {pcp_rhs:.6f} | Erro = {pcp_err:.2e}")

    # Volatilidade Implícita (Newton-Raphson) em um Skew realista de Puts/Calls
    print("\n  [3.2] Solver de Volatilidade Implícita (Newton-Raphson) — Reconstruindo o Volatility Skew:")
    print(f"  {'Strike(R$)':>11} {'Moneyness':>11} {'Preço Mkt(R$)':>14} {'Vol Real(%)':>12} {'Vol Impl.(%)':>13} {'Iterações':>10}")
    print("  " + "-" * 76)
    skew_cases = [
        (round(S0 * 0.85, 2), "OTM Put", 0.3150, "put"),
        (round(S0 * 0.95, 2), "Near OTM", 0.2680, "put"),
        (round(S0 * 1.00, 2), "ATM Call", 0.2400, "call"),
        (round(S0 * 1.10, 2), "OTM Call", 0.2180, "call"),
    ]
    for strike_k, label, true_vol, otype in skew_cases:
        mkt_p = DerivativesEngine.bsm_price_and_greeks(S0, strike_k, T, r, true_vol, q, otype).price
        iv, iters = DerivativesEngine.implied_volatility(mkt_p, S0, strike_k, T, r, q, otype)
        print(
            f"  {strike_k:11.2f} {label:>11} {mkt_p:14.4f} {true_vol * 100:11.2f}% "
            f"{iv * 100:12.4f}% {iters:10d}"
        )

    # Simulação Monte Carlo de Delta-Hedging Dinâmico (Diário vs. Semanal vs. Choque de Vol)
    print("\n  [3.3] Simulação Monte Carlo de Delta-Hedging (Short 10.000 Calls ATM, 63 du, 200 trajetórias):")
    dh_daily = DerivativesEngine.simulate_delta_hedging_mc(
        S0, K, 63, r, sigma_implied=0.24, sigma_realized=0.24, mu_drift=0.14, n_options=10_000, rebalance_every=1, n_paths=200, seed=seed
    )
    dh_weekly = DerivativesEngine.simulate_delta_hedging_mc(
        S0, K, 63, r, sigma_implied=0.24, sigma_realized=0.24, mu_drift=0.14, n_options=10_000, rebalance_every=5, n_paths=200, seed=seed
    )
    dh_vol_spike = DerivativesEngine.simulate_delta_hedging_mc(
        S0, K, 63, r, sigma_implied=0.24, sigma_realized=0.34, mu_drift=0.14, n_options=10_000, rebalance_every=1, n_paths=200, seed=seed
    )
    print(f"  {'Estratégia de Hedge':<35} {'Prêmio(R$)':>11} {'P&L Médio(R$)':>14} {'Desv.Padr.(R$)':>15} {'Erro(%Prêm)':>12} {'Rebal.':>7}")
    print("  " + "-" * 98)
    for label, d in [
        ("Diário (Vol Realiz. = Impl. 24%)", dh_daily),
        ("Semanal (Vol Realiz. = Impl. 24%)", dh_weekly),
        ("Diário (Choque Vol Realiz. = 34%)", dh_vol_spike),
    ]:
        print(
            f"  {label:<35} {d['premium_received']:11,.2f} {d['mean_pnl']:+14,.2f} "
            f"{d['std_pnl']:15,.2f} {d['std_pct_premium']:11.2f}% {int(d['rebalances']):7d}"
        )

    # ------------------------------------------------------------------
    # BLOCO 4: GESTÃO DE RISCO — VaR (PARAM, HIST, CORNISH-FISHER) & ES/CVaR
    # ------------------------------------------------------------------
    banner("MÓDULO 4 — MOTOR DE RISCO QUANTITATIVO: VaR 99%, CORNISH-FISHER & EXPECTED SHORTFALL")
    # Usa o portfólio Tangente Long-Only para avaliar risco multiativo realista
    eval_weights = tang_lo.weights
    ret_normal = RiskEngine.simulate_portfolio_returns(
        eval_weights, inputs.expected_returns, inputs.cov_matrix, n_days=2520, fat_tails=False, seed=seed
    )
    ret_fat = RiskEngine.simulate_portfolio_returns(
        eval_weights, inputs.expected_returns, inputs.cov_matrix, n_days=2520, fat_tails=True, df_t=4, seed=seed
    )
    rep_norm = RiskEngine.evaluate_risk("Normal Multivariada (Gaussiana)", ret_normal)
    rep_fat = RiskEngine.evaluate_risk("Caudas Pesadas (Student-t df=4 + Crises)", ret_fat)

    print(f"\n  Portfólio Auditado: Portfólio Tangente (Long-Only) | Horizonte: 1 dia útil | Amostra: 2.520 dias (10 anos)")
    print(f"  Exposição Financeira (Notional): R$ {notional:,.2f}\n")
    print(f"  {'Métrica de Risco (1 dia)':<36} {'Cenário Normal':>20} {'Caudas Pesadas':>22}")
    print("  " + "-" * 82)
    rows = [
        ("Volatilidade Diária (%)", f"{rep_norm.daily_vol * 100:.3f}%", f"{rep_fat.daily_vol * 100:.3f}%"),
        ("Assimetria (Skewness)", f"{rep_norm.skewness:+.3f}", f"{rep_fat.skewness:+.3f}"),
        ("Excesso de Curtose (Normal = 0)", f"{rep_norm.excess_kurtosis:+.3f}", f"{rep_fat.excess_kurtosis:+.3f}"),
        ("VaR 99% Paramétrico (Delta-Normal)", f"{rep_norm.var99_param * 100:.3f}%", f"{rep_fat.var99_param * 100:.3f}%"),
        ("VaR 99% Histórico (Empírico)", f"{rep_norm.var99_hist * 100:.3f}%", f"{rep_fat.var99_hist * 100:.3f}%"),
        ("VaR 99% Cornish-Fisher (Ajustado)", f"{rep_norm.var99_cf * 100:.3f}%", f"{rep_fat.var99_cf * 100:.3f}%"),
        ("Expected Shortfall 99% Paramétrico", f"{rep_norm.es99_param * 100:.3f}%", f"{rep_fat.es99_param * 100:.3f}%"),
        ("Expected Shortfall 99% Histórico", f"{rep_norm.es99_hist * 100:.3f}%", f"{rep_fat.es99_hist * 100:.3f}%"),
        ("Expected Shortfall 97,5% (FRTB)", f"{rep_norm.es975_hist * 100:.3f}%", f"{rep_fat.es975_hist * 100:.3f}%"),
        ("Razão ES_99 / VaR_99 (Severidade)", f"{rep_norm.es99_hist / rep_norm.var99_hist:.2f}x", f"{rep_fat.es99_hist / rep_fat.var99_hist:.2f}x"),
        ("Violações do VaR Normal (Esp.=25,2)", f"{rep_norm.kupiec_exceptions:d}", f"{rep_fat.kupiec_exceptions:d}"),
        (
            "Perda Financeira ES 99% (R$)",
            f"R$ {rep_norm.es99_hist * notional:,.0f}",
            f"R$ {rep_fat.es99_hist * notional:,.0f}",
        ),
    ]
    for metric, v_norm, v_fat in rows:
        print(f"  {metric:<36} {v_norm:>20} {v_fat:>22}")

    # Diagnóstico executivo sintetizado
    underest = ((rep_fat.es99_hist / rep_fat.var99_param) - 1.0) * 100.0
    print("\n  [DIAGNÓSTICO EXECUTIVO DE RISCO]")
    print(
        f"  -> Sob caudas pesadas e choques sincronizados de liquidez, o Expected Shortfall 99%\n"
        f"     empírico ({rep_fat.es99_hist * 100:.2f}% | R$ {rep_fat.es99_hist * notional:,.0f}) supera o VaR 99% Delta-Normal\n"
        f"     ({rep_fat.var99_param * 100:.2f}% | R$ {rep_fat.var99_param * notional:,.0f}) em {underest:+.1f}%.\n"
        f"  -> O VaR Paramétrico sofreu {rep_fat.kupiec_exceptions} violações (vs. 25,2 esperadas), demonstrando\n"
        f"     a cegueira de cauda que motivou Basileia III / FRTB a adotar o Expected Shortfall."
    )

    # ------------------------------------------------------------------
    # BLOCO 5: CLEARINGHOUSE (B3 CORE), XVA/CVA & SIMULADOR 0DTE GEX
    # ------------------------------------------------------------------
    banner("MÓDULO 5 — CLEARING (B3 CORE), PRECIFICAÇÃO DE XVA/CVA & GAMMA EXPOSURE (0DTE GEX)")

    # [5.1] Motor de Margem B3 CORE Simplificado vs. VaR/SPAN Ingênuo
    scale = notional / 10_000_000.0
    core_positions = [
        CorePosition(
            ticker="PETR4 (Large-Cap)",
            asset_class="Ações",
            position_brl=12_000_000.0 * scale,
            adv_brl=1_500_000_000.0,
            daily_vol=0.0210,
            stress_spread_bps=15.0,
            beta_market=1.15,
        ),
        CorePosition(
            ticker="MIDC3 (Mid-Cap Conc.)",
            asset_class="Ações",
            position_brl=18_000_000.0 * scale,
            adv_brl=30_000_000.0,
            daily_vol=0.0320,
            stress_spread_bps=80.0,
            beta_market=1.35,
        ),
        CorePosition(
            ticker="IND (Futuro IBOV Short)",
            asset_class="Futuros",
            position_brl=-14_000_000.0 * scale,
            adv_brl=25_000_000_000.0,
            daily_vol=0.0145,
            stress_spread_bps=6.0,
            beta_market=1.00,
        ),
        CorePosition(
            ticker="BOVA Put Deep-OTM (Short)",
            asset_class="Opções",
            position_brl=0.0,
            adv_brl=450_000_000.0,
            daily_vol=0.0155,
            stress_spread_bps=120.0,
            beta_market=1.00,
            is_short_option=True,
            option_strike=round(S0 * 0.80, 2),   # R$ 104,00 (Deep OTM -20%: testa o Piso Cap. 7!)
            option_spot=S0,
            option_T=15.0 / 252.0,
            option_vol=0.3100,
            option_qty=int(round(600_000 * scale)),
        ),
    ]
    core_res = ClearinghouseCoreEngine.evaluate_portfolio_margin(core_positions, r_cont=r, q_div=q)
    t1_savings_brl = core_res.core_total_t2 - core_res.core_total_t1
    t1_savings_pct = (t1_savings_brl / core_res.core_total_t2) * 100.0

    print("\n  [5.1] Motor de Risco de Câmara Central (B3 CORE Simplificado vs. VaR/SPAN Ingênuo):")
    print(f"  {'Posição / Instrumento':<26} {'Close-Out (d.u.)':>17} {'Estresse Mkt (R$)':>19} {'Pen. Liquidez (R$)':>20}")
    print("  " + "-" * 86)
    for tkr, h_d, liq_p, mkt_l in core_res.position_horizons:
        print(f"  {tkr:<26} {h_d:14d} du {mkt_l:19,.0f} {liq_p:20,.0f}")

    print("\n  Decomposição da Chamada de Margem (CORE vs. VaR/SPAN Tradicional):")
    print(f"  - Margem VaR 99% / SPAN Ingênuo (sem liquidez/piso) : R$ {core_res.naive_var_span_margin:12,.0f}")
    print(f"  - CORE — Risco de Mercado em Estresse (Full Reval.) : R$ {core_res.core_market_risk:12,.0f}")
    print(f"  - CORE — Piso Mínimo Reforçado de Opções (Cap. 7)   : R$ {core_res.core_option_floor_addon:12,.0f}")
    print(f"  - CORE — Penalidade de Liquidez (Close-Out / ADV)   : R$ {core_res.core_liquidity_penalty:12,.0f}")
    print(f"  - CORE — Risco de Fluxo de Caixa (Ciclo T+2)        : R$ {core_res.core_cashflow_t2:12,.0f}")
    print(f"  - MARGEM TOTAL CORE (Ciclo T+2)                     : R$ {core_res.core_total_t2:12,.0f} "
          f"({core_res.core_total_t2 / core_res.naive_var_span_margin:.2f}x o VaR ingênuo)")
    print(f"  - MARGEM TOTAL CORE (Ciclo T+1 — Redução 29,3% RFC) : R$ {core_res.core_total_t1:12,.0f} "
          f"(Alívio de R$ {t1_savings_brl:,.0f} | -{t1_savings_pct:.2f}%)")

    print("\n  Alocação de Colateral Elegível (Haircuts & Wrong-Way Risk para cobrir Margem CORE T+1):")
    print(f"  {'Tipo de Garantia Depositada':<43} {'Haircut':>9} {'Face Exigida(R$)':>18} {'Excesso Imob.(R$)':>18}")
    print("  " + "-" * 92)
    for col_lbl, hc_pct, face_req, excess_col in ClearinghouseCoreEngine.evaluate_collateral_haircuts(core_res.core_total_t1):
        print(f"  {col_lbl:<43} {hc_pct:8.1f}% {face_req:18,.0f} {excess_col:18,.0f}")

    # [5.2] Motor de XVA (CVA, DVA, BCVA e FVA/MVA) para Derivativos OTC
    swap_notional = 10.0 * notional  # R$ 100 milhões no cenário padrão
    xva_cases = [
        XVAEngine.compute_xva("IRS 5y Sem CSA — Banco AAA (45 bps)", swap_notional, 5.0, r, 45.0, 120.0, 95.0, is_cross_currency=False, has_csa_bilateral=False),
        XVAEngine.compute_xva("IRS 5y Sem CSA — Banco BBB- (260 bps)", swap_notional, 5.0, r, 260.0, 120.0, 95.0, is_cross_currency=False, has_csa_bilateral=False),
        XVAEngine.compute_xva("IRS 5y COM CSA (MPOR=10du) — BBB-", swap_notional, 5.0, r, 260.0, 120.0, 95.0, is_cross_currency=False, has_csa_bilateral=True),
        XVAEngine.compute_xva("Cross-Currency 5y Sem CSA — BBB-", swap_notional, 5.0, r, 260.0, 120.0, 95.0, is_cross_currency=True, has_csa_bilateral=False),
    ]
    print(f"\n  [5.2] Motor de Precificação de XVA (Derivativo OTC 5 Anos | Notional = R$ {swap_notional:,.0f} | LGD = 60%):")
    print(f"  {'Estrutura OTC / Contraparte':<38} {'Pico EE(R$)':>12} {'CVA(R$)':>11} {'BCVA(R$)':>11} {'FVA/MVA':>10} {'XVA(bps/a)':>11}")
    print("  " + "-" * 97)
    for xr in xva_cases:
        print(
            f"  {xr.structure_name:<38} {xr.peak_ee_brl:12,.0f} {xr.cva_brl:11,.0f} "
            f"{xr.bcva_brl:11,.0f} {xr.fva_mva_brl:10,.0f} {xr.running_spread_bps:10.2f}"
        )
    cva_drop_pct = (1.0 - xva_cases[2].cva_brl / xva_cases[1].cva_brl) * 100.0
    print(
        f"  -> Insight XVA: Migrar o IRS BBB- para CSA bilateral (MPOR=10du) reduz o CVA em {cva_drop_pct:.1f}%\n"
        f"     (de R$ {xva_cases[1].cva_brl:,.0f} para R$ {xva_cases[2].cva_brl:,.0f}), mas substitui risco de crédito por MVA/FVA de margem."
    )

    # [5.3] Simulador de Gamma Exposure (GEX) de Opções 0DTE
    chain_0dte = ZeroDTEGammaEngine.default_chain()
    gamma_flip = ZeroDTEGammaEngine.find_gamma_flip(chain_0dte, hours_to_expiry=4.0)
    spot_grid = [5400.0, 5425.0, 5450.0, 5475.0, 5500.0, 5525.0, 5550.0, 5575.0]
    gex_rows = ZeroDTEGammaEngine.analyze_spot_grid(spot_grid, chain_0dte, hours_to_expiry=4.0)

    print("\n  [5.3] Simulador de Gamma Exposure (GEX) — Cadeia de Opções 0DTE (Índice Ref. 5.500 | T = 4h):")
    print(f"  Ponto Crítico de Gamma Flip (GEX = 0): {gamma_flip:,.2f} pts")
    print(f"  {'Spot(pts)':>10} {'GEX (US$ mi/1%)':>16} {'Fluxo Hedge em -1%':>20} {'Fator Vol':>10} | Regime dos Market Makers")
    print("  " + "-" * 92)
    for gr in gex_rows:
        action = "COMPRA" if gr.dealer_hedge_flow_minus1pct_mm >= 0 else "VENDE "
        print(
            f"  {gr.spot:10.1f} {gr.gex_usd_mm:+16,.1f} {action} US${abs(gr.dealer_hedge_flow_minus1pct_mm):8,.1f} mi "
            f"{gr.vol_amplification_factor:9.2f}x | {gr.regime}"
        )

    pos_row = next(r for r in gex_rows if r.spot == 5550.0)
    neg_row = next(r for r in gex_rows if r.spot == 5425.0)
    print(
        f"\n  [DIAGNÓSTICO DE MICROESTRUTURA 0DTE]\n"
        f"  -> Em Spot = 5.550 pts (acima do Gamma Flip de {gamma_flip:,.1f}): GEX = {pos_row.gex_usd_mm:+,.1f} US$ mi/1%.\n"
        f"     Se o índice cair -1%, dealers COMPRAM US$ {abs(pos_row.dealer_hedge_flow_minus1pct_mm):,.1f} mi (fator vol = {pos_row.vol_amplification_factor:.2f}x: amortecedor).\n"
        f"  -> Em Spot = 5.425 pts (abaixo do Gamma Flip): GEX = {neg_row.gex_usd_mm:+,.1f} US$ mi/1%.\n"
        f"     Se o índice cair -1%, dealers VENDEM US$ {abs(neg_row.dealer_hedge_flow_minus1pct_mm):,.1f} mi (fator vol = {neg_row.vol_amplification_factor:.2f}x: risco de flash crash)."
    )

    # ------------------------------------------------------------------
    # BLOCO 6: ESTRATÉGIAS DE OPÇÕES (2ª ORDEM), HEDGE MULTI-ATIVOS & PORTABLE ALPHA
    # ------------------------------------------------------------------
    banner("MÓDULO 6 — OPÇÕES (GREGAS 2ª ORDEM & GAMMA SCALPING), HEDGE (MVHR/BETA) & PORTABLE ALPHA")

    # [6.1] Gregas de 2ª/3ª Ordem e Comparador de 6 Estratégias de Opções
    strat_reports = AdvancedOptionsEngine.compare_six_strategies(S0, T, r, q, atm_vol=0.24)
    print(f"\n  [6.1] Comparador de 6 Estratégias de Opções c/ Skew & Gregas 2ª Ordem (S0=R$ {S0:.2f}, T=63du, Vol ATM=24%):")
    print(f"  {'Estratégia':<24} {'CustoOp':>8} {'Delta':>7} {'Gamma':>8} {'Vega1%':>8} {'Theta/d':>8} {'Vanna1%':>8} {'Volga1%':>8}")
    print("  " + "-" * 87)
    for sr in strat_reports:
        print(
            f"  {sr.name:<24} {sr.net_option_cost:+8.2f} {sr.delta:+7.3f} {sr.gamma:+8.4f} "
            f"{sr.vega_1pct:+8.3f} {sr.theta_day:+8.4f} {sr.vanna_1pct:+8.4f} {sr.volga_1pct:+8.4f}"
        )

    print("\n  Matriz de P&L no Vencimento por Choque de Spot (R$ por unidade de subjacente):")
    print(f"  {'Estratégia':<24} {'-20%':>10} {'-10%':>10} {'0%':>10} {'+10%':>10} {'+20%':>10} | Montagem")
    print("  " + "-" * 102)
    for sr in strat_reports:
        p = sr.payoffs_pnl
        print(
            f"  {sr.name:<24} {p[-0.20]:+10.2f} {p[-0.10]:+10.2f} {p[0.0]:+10.2f} "
            f"{p[0.10]:+10.2f} {p[0.20]:+10.2f} | {sr.structure_desc}"
        )

    # [6.1B] Simulação Monte Carlo de Gamma Scalping (Long Straddle ATM, 200 trajetórias)
    print("\n  [6.1B] Simulação Monte Carlo de Gamma Scalping (Long 10.000 Straddles ATM | Vol Impl.=24% | 200 paths):")
    print(f"  {'Regime de Vol Realizada':<38} {'Custo(R$)':>11} {'PnL Real(R$)':>14} {'PnL Teor(R$)':>14} {'Desv.Padr.(R$)':>15} {'ROI(%)':>8}")
    print("  " + "-" * 104)
    for lbl_gs, sig_r in [
        ("Calmo (Vol Realiz. = 16% < 24%)", 0.16),
        ("Neutro (Vol Realiz. = 24% = 24%)", 0.24),
        ("Turbulento (Vol Realiz. = 34% > 24%)", 0.34),
    ]:
        gs = AdvancedOptionsEngine.simulate_gamma_scalping_mc(
            S0, K, 63, r, q, sigma_implied=0.24, sigma_realized=sig_r, n_straddles=10_000, n_paths=200, seed=seed
        )
        print(
            f"  {lbl_gs:<38} {gs['straddle_cost']:11,.0f} {gs['mean_pnl']:+14,.0f} "
            f"{gs['theo_mean_pnl']:+14,.0f} {gs['std_pnl']:15,.0f} {gs['roi_pct']:+7.2f}%"
        )

    # [6.2] Otimizador de Hedge Multi-Ativos: MVHR (Cross-Hedge + Tailing) & Beta Hedge (IND/WIN)
    mvhr = MultiAssetHedgeEngine.cross_hedge_mvhr(seed=seed)
    print("\n  [6.2A] Cross-Hedge Corporativo — MVHR & Tailing the Hedge (500.000 bbl QAV vs. Futuro Brent):")
    print(f"  - Exposição Spot QAV (US$ 98/bbl)          : US$ {mvhr['notional_spot']:14,.0f} | Futuro Brent (US$ 84/bbl x 1.000): US$ {mvhr['notional_fut_unit']:,.0f}")
    print(f"  - MVHR Ótimo (h* = rho * sigma_S / sigma_F): {mvhr['h_star']:.4f} | Eficiência Teórica R² = {mvhr['r_squared'] * 100:.2f}% (Redução Vol: -{mvhr['vol_reduction_pct']:.1f}%)")
    print(f"  - Contratos: Ingênuo 1:1 = {mvhr['n_naive_1to1']:.0f} | MVHR Valor = {mvhr['n_mvhr_value']:.1f} | c/ Tailing (e^-rT = {mvhr['tail_factor']:.4f}) = {mvhr['n_mvhr_tailed']:.1f} -> {int(mvhr['n_opt_int'])} contratos")
    print(
        f"  - Teste 252du (Vol Anualizada do P&L)      : Sem Hedge = US$ {mvhr['vol_unhedged_usd']:,.0f} | "
        f"Ingênuo 1:1 = US$ {mvhr['vol_naive_usd']:,.0f} | MVHR+Tailing = US$ {mvhr['vol_mvhr_usd']:,.0f} (R² empírico = {mvhr['emp_r2'] * 100:.1f}%)"
    )

    bh_rows = MultiAssetHedgeEngine.beta_hedge_equities(
        portfolio_value_brl=50_000_000.0, beta_current=1.25, ind_future_points=132_000.0
    )
    print("\n  [6.2B] Beta Hedging de Carteira de Ações (R$ 50 mi | Beta=1,25 | Futuro IND=132.000 pts) — Choque -15% IBOV (+1,5% Alpha):")
    print(f"  {'Beta Alvo':>10} {'IND Cheio':>10} {'WIN Fino':>9} {'Beta Efet.':>11} {'PnL Ações(R$)':>15} {'PnL Fut.(R$)':>14} {'PnL Líq.(R$)':>14} {'Ret(%)':>8}")
    print("  " + "-" * 96)
    for row in bh_rows:
        print(
            f"  {row['beta_target']:10.2f} {int(row['ind_contracts']):+10d} {int(row['win_contracts']):+9d} "
            f"{row['beta_effective']:11.4f} {row['stress_pnl_equity']:+15,.0f} {row['stress_pnl_futures']:+14,.0f} "
            f"{row['stress_pnl_total']:+14,.0f} {row['stress_return_pct']:+7.2f}%"
        )

    # [6.3] Simulador Institucional: 60/40 Clássico vs. Endowment (Swensen) vs. Portable Alpha
    alloc_res = InstitutionalAllocationSimulator.run_comparison(rf_annual=inputs.rf_rate, n_days=2520, n_paths=40, seed=seed)
    print("\n  [6.3] Alocação Institucional Multi-Ativos (Média Monte Carlo — 40 trajetórias x 10 Anos c/ Choques Macro):")
    print(f"  {'Arquitetura de Portfólio':<35} {'CAGR(%)':>8} {'Vol(%)':>8} {'Sharpe':>7} {'Sortino':>8} {'MaxDD(%)':>9} {'Calmar':>7} {'Múltiplo':>9}")
    print("  " + "-" * 97)
    for am in alloc_res:
        print(
            f"  {am.name:<35} {am.cagr * 100:7.2f}% {am.ann_vol * 100:7.2f}% {am.sharpe:7.3f} "
            f"{am.sortino:8.3f} {-am.max_drawdown * 100:8.2f}% {am.calmar:7.2f} {am.final_wealth_multiple:8.2f}x"
        )
    print("\n" + "=" * 88)


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Capítulo 5 — Otimização de Markowitz, Renda Fixa, Black-Scholes e Gestão de Risco."
    )
    parser.add_argument("--live", action="store_true", help="Tenta coletar Selic (BCB) e BOVA11 ao vivo com fallback offline.")
    parser.add_argument("--seed", type=int, default=2026, help="Semente aleatória determinística (padrão: 2026).")
    parser.add_argument("--notional", type=float, default=10_000_000.0, help="Capital do portfólio em R$ (padrão: 10 milhões).")
    args = parser.parse_args()
    run_full_suite(live=args.live, seed=args.seed, notional=args.notional)


if __name__ == "__main__":
    main()
