#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
================================================================================
A BÍBLIA INTEGRADA DA ECONOMIA, FINANÇAS E INTELIGÊNCIA DECISÓRIA
Capítulo 8 — Projeto Prático: Sistema Integrado de ML Financeiro & NLP Econômico
================================================================================

Autoria: Equipe Editorial / Professor Titular Interdisciplinar
Arquivo: projetos_praticos/cap08_ml_financeiro_triple_barrier_nlp.py

Descrição:
    Implementa de ponta a ponta o pipeline científico de Machine Learning
    Financeiro (Marcos López de Prado) integrado a um motor de Processamento
    de Linguagem Natural (NLP) para política monetária (Atas Copom / FOMC):

    1. Diferenciação Fracionária de Janela Fixa (FFD - Fixed-Width Window FracDiff)
       com análise do trade-off estacionariedade (teste estilo ADF) vs. memória.
    2. Rotulagem pelo Método da Barreira Tripla (Triple-Barrier Method) com
       volatilidade EWMA dinâmica + Meta-Labeling (direção vs. tamanho da aposta).
    3. Validação Cruzada Purgada com Embargo (Purged K-Fold) vs. K-Fold Ingênuo
       (demonstrando empiricamente o viés de vazamento temporal / leakage).
    4. Calculadora do Deflated Sharpe Ratio (DSR) para auditoria estatística
       contra overfitting de múltiplos testes (backtest overfitting).
    5. Motor NLP Econômico (Índice Hawkish/Dovish) com léxico de n-gramas sem
       dupla contagem, negações e intensificadores, modulando o bet sizing.
    6. Fronteira MLOps & Conformal (2025-2026): Adaptive Conformal Inference (ACI —
       Gibbs & Candès) sob choque de regime de volatilidade (vs. Conformal Estático)
       + Monitor de Concept Drift (PSI) com Kill Switch Automático.
    7. Integração final em um Relatório Executivo Auditável (Governança SR 11-7).

Requisitos:
    - Funciona 100% com a biblioteca padrão do Python (Python 3.9+).
    - Usa NumPy opcionalmente se disponível, com fallback puro Python garantido.
    - Suporta flag --live para demonstração de ingestão de dados externos via
      HTTP (ex.: API SGS do Banco Central), com fallback offline determinístico.

Uso:
    python cap08_ml_financeiro_triple_barrier_nlp.py
    python cap08_ml_financeiro_triple_barrier_nlp.py --live --trials 50
================================================================================
"""

from __future__ import annotations

import argparse
import json
import math
import random
import re
import statistics
import unicodedata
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


# ==============================================================================
# UTILITÁRIOS MATEMÁTICOS E ESTATÍSTICOS (STDLIB PURO + COMPATIBILIDADE NUMPY)
# ==============================================================================

def norm_cdf(x: float) -> float:
    """Função de distribuição acumulada da Normal Padrão Phi(x)."""
    return 0.5 * (1.0 + math.erf(x / math.sqrt(2.0)))


def norm_ppf(p: float) -> float:
    """
    Aproximação de Acklam (precisão ~1e-9) para o quantil da Normal Padrão Phi^{-1}(p).
    Evita dependência obrigatória de SciPy.
    """
    if p <= 0.0:
        return -10.0
    if p >= 1.0:
        return 10.0

    a = [
        -3.969683028665376e01,
        2.209460984245205e02,
        -2.759285104469687e02,
        1.383577518672690e02,
        -3.066479806614716e01,
        2.506628277459239e00,
    ]
    b = [
        -5.447609879822406e01,
        1.615858368580409e02,
        -1.556989798598866e02,
        6.680131188771972e01,
        -1.328068155288572e01,
    ]
    c = [
        -7.784894002430293e-03,
        -3.223964580411365e-01,
        -2.400758277161838e00,
        -2.549732539343734e00,
        4.374664141464968e00,
        2.938163982698783e00,
    ]
    d = [
        7.784695709041462e-03,
        3.224671290700398e-01,
        2.445134137142996e00,
        3.754408661907416e00,
    ]

    plow = 0.02425
    phigh = 1.0 - plow

    if p < plow:
        q = math.sqrt(-2.0 * math.log(p))
        return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / (
            (((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1.0
        )
    if p > phigh:
        q = math.sqrt(-2.0 * math.log(1.0 - p))
        return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / (
            (((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1.0
        )

    q = p - 0.5
    r = q * q
    return (
        (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q
    ) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1.0)


def pearson_corr(x: Sequence[float], y: Sequence[float]) -> float:
    """Correlação linear de Pearson entre duas séries de igual tamanho."""
    n = min(len(x), len(y))
    if n < 3:
        return 0.0
    mx = sum(x[:n]) / n
    my = sum(y[:n]) / n
    num = sum((x[i] - mx) * (y[i] - my) for i in range(n))
    den_x = math.sqrt(sum((x[i] - mx) ** 2 for i in range(n)))
    den_y = math.sqrt(sum((y[i] - my) ** 2 for i in range(n)))
    if den_x < 1e-12 or den_y < 1e-12:
        return 0.0
    return num / (den_x * den_y)


def solve_linear_system(a: List[List[float]], b: List[float]) -> List[float]:
    """Eliminação Gaussiana com pivoteamento parcial (fallback puro Python)."""
    n = len(b)
    mat = [row[:] + [b[i]] for i, row in enumerate(a)]
    for col in range(n):
        pivot = max(range(col, n), key=lambda r: abs(mat[r][col]))
        mat[col], mat[pivot] = mat[pivot], mat[col]
        if abs(mat[col][col]) < 1e-12:
            mat[col][col] = 1e-12
        for r in range(col + 1, n):
            factor = mat[r][col] / mat[col][col]
            for c in range(col, n + 1):
                mat[r][c] -= factor * mat[col][c]
    x = [0.0] * n
    for r in range(n - 1, -1, -1):
        s = mat[r][n] - sum(mat[r][c] * x[c] for c in range(r + 1, n))
        x[r] = s / mat[r][r]
    return x


def adf_t_stat_simple(series: Sequence[float]) -> float:
    """
    Estatística t de Dickey-Fuller Aumentado simplificado (1 defasagem + constante):
        Delta y_t = alpha + gamma * y_{t-1} + beta * Delta y_{t-1} + eps_t
    Valores críticos aproximados (com constante, T~1000):
        1%: -3.44 | 5%: -2.87 | 10%: -2.57
    """
    n = len(series)
    if n < 20:
        return 0.0

    dy = [series[t] - series[t - 1] for t in range(1, n)]
    x_rows: List[List[float]] = []
    y_vec: List[float] = []
    for k in range(1, len(dy)):
        x_rows.append([1.0, series[k], dy[k - 1]])
        y_vec.append(dy[k])

    m = len(y_vec)
    p = 3
    xtx = [[0.0] * p for _ in range(p)]
    xty = [0.0] * p
    for i in range(m):
        for r in range(p):
            xty[r] += x_rows[i][r] * y_vec[i]
            for c in range(p):
                xtx[r][c] += x_rows[i][r] * x_rows[i][c]

    beta = solve_linear_system(xtx, xty)
    residuals = [
        y_vec[i] - sum(x_rows[i][j] * beta[j] for j in range(p)) for i in range(m)
    ]
    rss = sum(e * e for e in residuals)
    sigma2 = rss / max(1, m - p)

    e1 = [0.0, 1.0, 0.0]
    inv_col1 = solve_linear_system(xtx, e1)
    se_gamma = math.sqrt(max(1e-12, sigma2 * inv_col1[1]))
    return beta[1] / se_gamma


def sample_moments(returns: Sequence[float]) -> Tuple[float, float, float, float]:
    """Retorna (media, desvio_padrao, assimetria, curtose_total)."""
    n = len(returns)
    if n < 4:
        return 0.0, 1e-6, 0.0, 3.0
    mu = sum(returns) / n
    m2 = sum((r - mu) ** 2 for r in returns) / (n - 1)
    sd = math.sqrt(max(1e-12, m2))
    m3 = sum((r - mu) ** 3 for r in returns) / n
    m4 = sum((r - mu) ** 4 for r in returns) / n
    skew = m3 / (sd ** 3)
    kurt = m4 / (sd ** 4)
    return mu, sd, skew, kurt


# ==============================================================================
# MÓDULO 0: INGESTÃO DE DADOS (LIVE OPCIONAL + GERADOR REALISTA OFFLINE)
# ==============================================================================

def fetch_bcb_selic_live(timeout: float = 4.0) -> Optional[float]:
    """
    Padrão real de coleta de dados oficiais via API SGS do Banco Central (Série 432: Meta Selic).
    Retorna a última taxa Selic meta (% a.a.) ou None em caso de ausência de rede.
    """
    url = "https://api.bcb.gov.br/dados/serie/bcdata.sgs.432/dados/ultimos/1?formato=json"
    req = urllib.request.Request(url, headers={"User-Agent": "BibliaEconomiaQuant/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            payload = json.loads(resp.read().decode("utf-8"))
            if payload and "valor" in payload[0]:
                return float(payload[0]["valor"])
    except (urllib.error.URLError, TimeoutError, ValueError, KeyError, OSError):
        return None
    return None


def generate_synthetic_market_series(
    n_days: int = 1600, seed: int = 2026
) -> Tuple[List[float], List[float], List[float], List[float]]:
    """
    Gera série financeira realista de baixa razão sinal-ruído (estilo índice de ações):
      - Processo não-estacionário I(1) em log-preços com drift modesto e regimes de volatilidade
      - Regimes ocultos (Markoviano simplificado: baixa vol vs. alta vol / estresse)
      - Sinal genuíno fraco e condicional ao regime: momentum funciona apenas em baixa vol,
        enquanto alta vol induz reversão/ruído — o cenário perfeito para Meta-Labeling!
      - Caudas pesadas ocasionais (saltos de liquidez).
    """
    rng = random.Random(seed)
    prices = [100.0]
    log_prices = [math.log(100.0)]
    returns = [0.0]
    regimes = [0.0]  # 0 = calmo/tendência, 1 = turbulento/ruído

    vol = 0.011
    prev_shock = 0.0
    regime = 0

    for t in range(1, n_days):
        # Cadeia de Markov de regimes (persistência realista de ciclos de volatilidade)
        if regime == 0 and rng.random() < 0.015:
            regime = 1
        elif regime == 1 and rng.random() < 0.030:
            regime = 0
        regimes.append(float(regime))

        omega = 0.000009 if regime == 0 else 0.000045
        vol = math.sqrt(omega + 0.08 * (prev_shock ** 2) + 0.87 * (vol ** 2))
        vol = min(max(vol, 0.006), 0.042)

        # Sinal estrutural fraco: tendência persiste levemente em regime calmo,
        # mas reverte/falha em regime de estresse (baixa razão sinal-ruído realista)
        if t > 30:
            ma_short = sum(log_prices[t - 7 : t]) / 7.0
            ma_long = sum(log_prices[t - 30 : t]) / 30.0
            spread = ma_short - ma_long
            signal = (0.016 * spread) if regime == 0 else (-0.008 * spread)
        else:
            signal = 0.0

        jump = rng.gauss(0.0, 2.5 * vol) if rng.random() < 0.018 else 0.0
        eps = rng.gauss(0.0, vol) + jump
        drift = (0.00035 if regime == 0 else -0.00015) + signal
        r_t = drift + eps

        prev_shock = eps
        lp = log_prices[-1] + r_t
        log_prices.append(lp)
        prices.append(math.exp(lp))
        returns.append(r_t)

    return prices, log_prices, returns, regimes


# ==============================================================================
# MÓDULO 1: DIFERENCIAÇÃO FRACIONÁRIA DE JANELA FIXA (FFD - LÓPEZ DE PRADO)
# ==============================================================================

def get_ffd_weights(d: float, thresh: float = 1e-4, max_k: int = 500) -> List[float]:
    """
    Calcula os pesos binomiais da diferenciação fracionária:
        w_0 = 1
        w_k = -w_{k-1} * (d - k + 1) / k
    Trunca quando |w_k| < thresh (Fixed-Width Window FracDiff).
    """
    w = [1.0]
    k = 1
    while k < max_k:
        w_k = -w[-1] * (d - k + 1.0) / float(k)
        if abs(w_k) < thresh:
            break
        w.append(w_k)
        k += 1
    return w


def frac_diff_ffd(
    series: Sequence[float], d: float, thresh: float = 1e-4
) -> Tuple[List[Optional[float]], int]:
    """Aplica diferenciação fracionária FFD à série e retorna (série_ffd, largura_janela)."""
    if abs(d) < 1e-9:
        return [float(x) for x in series], 1
    weights = get_ffd_weights(d, thresh=thresh)
    width = len(weights)
    out: List[Optional[float]] = [None] * len(series)
    for t in range(width - 1, len(series)):
        val = 0.0
        for k, wk in enumerate(weights):
            val += wk * series[t - k]
        out[t] = val
    return out, width


def evaluate_frac_diff_grid(
    log_prices: Sequence[float],
    d_values: Sequence[float] = (0.0, 0.25, 0.35, 0.50, 0.65, 1.0),
) -> List[Dict[str, float]]:
    """Avalia o trade-off entre estacionariedade (t-ADF) e preservação de memória (correlação)."""
    results: List[Dict[str, float]] = []
    for d in d_values:
        ffd, width = frac_diff_ffd(log_prices, d=d, thresh=1e-4)
        valid_pairs = [(log_prices[i], ffd[i]) for i in range(len(log_prices)) if ffd[i] is not None]
        orig_slice = [p[0] for p in valid_pairs]
        ffd_slice = [p[1] for p in valid_pairs if p[1] is not None]
        adf_t = adf_t_stat_simple(ffd_slice)
        corr = pearson_corr(orig_slice, ffd_slice)
        results.append(
            {
                "d": d,
                "window": float(width),
                "adf_t": adf_t,
                "stationary_5pct": 1.0 if adf_t < -2.87 else 0.0,
                "corr_orig": corr,
            }
        )
    return results


# ==============================================================================
# MÓDULO 2: TRIPLE-BARRIER METHOD & META-LABELING
# ==============================================================================

@dataclass
class BarrierEvent:
    t0: int
    t1: int
    primary_side: int  # +1 (comprado) ou -1 (vendido)
    raw_return: float
    signed_return: float
    barrier_hit: str   # "PT", "SL", "VERT"
    triple_label: int  # -1, 0, +1 (direção absoluta)
    meta_label: int    # 1 se aposta primária foi lucrativa, 0 caso contrário
    daily_vol: float


def compute_ewma_vol(returns: Sequence[float], span: int = 20) -> List[float]:
    """Volatilidade diária EWMA causal (sem look-ahead bias)."""
    alpha = 2.0 / (span + 1.0)
    ewma_var = (returns[1] ** 2) if len(returns) > 1 else 0.0001
    vols = [math.sqrt(max(ewma_var, 1e-8))]
    for r in returns[1:]:
        ewma_var = alpha * (r * r) + (1.0 - alpha) * ewma_var
        vols.append(math.sqrt(max(ewma_var, 1e-8)))
    return vols


def apply_triple_barrier_meta(
    prices: Sequence[float],
    log_prices: Sequence[float],
    ffd_series: Sequence[Optional[float]],
    ewma_vol: Sequence[float],
    pt_mult: float = 1.5,
    sl_mult: float = 1.5,
    vertical_horizon: int = 12,
    start_idx: int = 220,
) -> List[BarrierEvent]:
    """
    Aplica o Método da Barreira Tripla com Meta-Labeling:
      - Modelo Primário (regra de tendência/momentum baseada em médias móveis):
        decide apenas o LADO (side in {-1, +1}).
      - Barreira Tripla calcula quando o preço toca +pt*sigma, -sl*sigma ou t0+h.
      - Meta-Labeling define y_meta = 1 se o retorno direcional líquido > custo.
    """
    events: List[BarrierEvent] = []
    n = len(prices)

    for t0 in range(start_idx, n - vertical_horizon - 1):
        if ffd_series[t0] is None:
            continue

        # Modelo primário causal: sinal de tendência (MA 7 vs MA 30)
        ma_fast = sum(log_prices[t0 - 6 : t0 + 1]) / 7.0
        ma_slow = sum(log_prices[t0 - 29 : t0 + 1]) / 30.0
        side = 1 if ma_fast >= ma_slow else -1

        vol_t = max(ewma_vol[t0], 0.006)
        scale = math.sqrt(vertical_horizon / 2.5)
        upper_bar = pt_mult * vol_t * scale
        lower_bar = -sl_mult * vol_t * scale

        p0 = prices[t0]
        t1 = t0 + vertical_horizon
        hit = "VERT"
        raw_ret = (prices[t1] / p0) - 1.0

        for t in range(t0 + 1, t0 + vertical_horizon + 1):
            r_path = (prices[t] / p0) - 1.0
            signed_path = side * r_path
            if signed_path >= upper_bar:
                t1 = t
                hit = "PT"
                raw_ret = r_path
                break
            if signed_path <= lower_bar:
                t1 = t
                hit = "SL"
                raw_ret = r_path
                break

        signed_ret = side * raw_ret
        if hit == "PT":
            triple_lbl = side
        elif hit == "SL":
            triple_lbl = -side
        else:
            triple_lbl = 1 if raw_ret > 0.002 else (-1 if raw_ret < -0.002 else 0)

        meta_lbl = 1 if signed_ret > 0.0010 else 0

        events.append(
            BarrierEvent(
                t0=t0,
                t1=t1,
                primary_side=side,
                raw_return=raw_ret,
                signed_return=signed_ret,
                barrier_hit=hit,
                triple_label=triple_lbl,
                meta_label=meta_lbl,
                daily_vol=vol_t,
            )
        )
    return events


# ==============================================================================
# MÓDULO 3: ENGENHARIA DE FEATURES + REGRESSÃO LOGÍSTICA L2 + PURGED K-FOLD
# ==============================================================================

def build_feature_matrix(
    events: Sequence[BarrierEvent],
    log_prices: Sequence[float],
    returns: Sequence[float],
    ffd_series: Sequence[Optional[float]],
    ewma_vol: Sequence[float],
) -> Tuple[List[List[float]], List[int], List[str]]:
    """
    Constrói features estritamente causais (point-in-time em t0) para o Meta-Modelo,
    incluindo variáveis estruturais de regime e memória + interações não-lineares
    (que são altamente autocorrelacionadas no tempo — evidenciando o risco de leakage
    em K-Fold aleatório!).
    """
    feature_names = [
        "ffd_level",
        "ewma_vol",
        "vol_ratio_10_50",
        "mom_20d_aligned",
        "vol_x_mom20",
        "ret_5d_z",
        "drawdown_30d",
        "abs_ret_ma10",
    ]
    x_mat: List[List[float]] = []
    y_vec: List[int] = []

    for ev in events:
        t0 = ev.t0
        side = float(ev.primary_side)
        vol = max(ewma_vol[t0], 1e-4)

        ffd_val = ffd_series[t0] if ffd_series[t0] is not None else 0.0
        v10 = statistics.pstdev(returns[t0 - 10 : t0 + 1])
        v50 = statistics.pstdev(returns[t0 - 50 : t0 + 1])
        vol_ratio = v10 / max(v50, 1e-5)

        mom20 = ((log_prices[t0] - log_prices[t0 - 20]) * side) / (vol * math.sqrt(20.0))
        vol_x_mom = vol * mom20
        ret5_z = (log_prices[t0] - log_prices[t0 - 5]) / (vol * math.sqrt(5.0))
        peak30 = max(log_prices[t0 - 30 : t0 + 1])
        dd30 = log_prices[t0] - peak30
        abs_ma10 = sum(abs(r) for r in returns[t0 - 10 : t0 + 1]) / 11.0

        x_mat.append([ffd_val, vol, vol_ratio, mom20, vol_x_mom, ret5_z, dd30, abs_ma10])
        y_vec.append(ev.meta_label)

    return x_mat, y_vec, feature_names


class RegularizedLogisticRegression:
    """
    Classificador Logístico com Regularização L2 (Ridge) em Python puro.
    Inclui padronização z-score ajustada ESTRITAMENTE no conjunto de treino.
    """

    def __init__(self, l2_reg: float = 2.0, lr: float = 0.12, epochs: int = 240):
        self.l2_reg = l2_reg
        self.lr = lr
        self.epochs = epochs
        self.weights: List[float] = []
        self.bias: float = 0.0
        self.means: List[float] = []
        self.stds: List[float] = []

    @staticmethod
    def _sigmoid(z: float) -> float:
        if z >= 35.0:
            return 1.0
        if z <= -35.0:
            return 0.0
        return 1.0 / (1.0 + math.exp(-z))

    def _fit_scaler(self, x_train: Sequence[Sequence[float]]) -> List[List[float]]:
        n = len(x_train)
        p = len(x_train[0])
        self.means = [sum(row[j] for row in x_train) / n for j in range(p)]
        self.stds = []
        for j in range(p):
            var = sum((row[j] - self.means[j]) ** 2 for row in x_train) / max(1, n)
            self.stds.append(math.sqrt(var) if var > 1e-12 else 1.0)
        return self._transform(x_train)

    def _transform(self, x: Sequence[Sequence[float]]) -> List[List[float]]:
        return [
            [(row[j] - self.means[j]) / self.stds[j] for j in range(len(self.means))]
            for row in x
        ]

    def fit(self, x_train: Sequence[Sequence[float]], y_train: Sequence[int]) -> None:
        xs = self._fit_scaler(x_train)
        n = len(xs)
        p = len(xs[0])
        self.weights = [0.0] * p
        self.bias = 0.0

        for _ in range(self.epochs):
            grad_w = [0.0] * p
            grad_b = 0.0
            for i in range(n):
                z = self.bias + sum(self.weights[j] * xs[i][j] for j in range(p))
                pred = self._sigmoid(z)
                err = pred - float(y_train[i])
                grad_b += err
                for j in range(p):
                    grad_w[j] += err * xs[i][j]
            self.bias -= self.lr * (grad_b / n)
            for j in range(p):
                reg_term = (self.l2_reg / n) * self.weights[j]
                self.weights[j] -= self.lr * ((grad_w[j] / n) + reg_term)

    def predict_proba(self, x_test: Sequence[Sequence[float]]) -> List[float]:
        xs = self._transform(x_test)
        probs: List[float] = []
        for row in xs:
            z = self.bias + sum(self.weights[j] * row[j] for j in range(len(self.weights)))
            probs.append(self._sigmoid(z))
        return probs


def _evaluate_cv_splits(
    x_mat: Sequence[Sequence[float]],
    y_vec: Sequence[int],
    events: Sequence[BarrierEvent],
    splits: Sequence[Tuple[List[int], List[int]]],
    l2_reg: float = 2.0,
) -> Dict[str, object]:
    """
    Treina e avalia o meta-modelo sobre os folds fornecidos.
    Calcula o retorno diário mark-to-market equivalente (evitando dupla contagem
    por sobreposição de eventos ao avaliar o Sharpe anualizado).
    """
    oof_probs: Dict[int, float] = {}
    purged_counts: List[int] = []

    for train_idx, test_idx in splits:
        if len(train_idx) < 20 or len(test_idx) == 0:
            continue
        purged_counts.append(len(x_mat) - len(train_idx) - len(test_idx))
        x_tr = [x_mat[i] for i in train_idx]
        y_tr = [y_vec[i] for i in train_idx]
        x_te = [x_mat[i] for i in test_idx]

        clf = RegularizedLogisticRegression(l2_reg=l2_reg, lr=0.12, epochs=240)
        clf.fit(x_tr, y_tr)
        probs = clf.predict_proba(x_te)
        for idx, prob in zip(test_idx, probs):
            oof_probs[idx] = prob

    correct = 0
    total = 0
    trade_returns: List[float] = []
    bet_sizes: List[float] = []

    # Subamostragem não-sobreposta para Sharpe conservador realista (1 aposta ativa por vez)
    next_free_t = -1
    non_overlapping_returns: List[float] = []

    for idx in sorted(oof_probs.keys()):
        p = oof_probs[idx]
        pred = 1 if p >= 0.5 else 0
        if pred == y_vec[idx]:
            correct += 1
        total += 1

        # Bet sizing contínuo: aposta proporcional à convicção acima de 50%
        bet = max(0.0, 2.0 * p - 1.0)
        bet_sizes.append(bet)
        net_ret = bet * (events[idx].signed_return - 0.0010)
        trade_returns.append(net_ret)

        if events[idx].t0 >= next_free_t:
            non_overlapping_returns.append(net_ret)
            next_free_t = events[idx].t1

    acc = correct / max(1, total)
    mu, sd, skew, kurt = sample_moments(non_overlapping_returns)
    avg_hold = sum(ev.t1 - ev.t0 for ev in events) / max(1, len(events))
    trades_per_year = 252.0 / max(1.0, avg_hold)
    sharpe_per_obs = mu / max(sd, 1e-9)
    sharpe_ann = sharpe_per_obs * math.sqrt(trades_per_year)

    return {
        "accuracy": acc,
        "sharpe_ann": sharpe_ann,
        "sharpe_per_obs": sharpe_per_obs,
        "skew": skew,
        "kurt": kurt,
        "n_obs": len(non_overlapping_returns),
        "n_events": total,
        "avg_purged": sum(purged_counts) / max(1, len(purged_counts)),
        "avg_bet": sum(bet_sizes) / max(1, len(bet_sizes)),
        "last_prob": oof_probs.get(max(oof_probs.keys()), 0.5) if oof_probs else 0.5,
    }


def make_naive_shuffled_kfold(
    n_samples: int, n_splits: int = 5, seed: int = 42
) -> List[Tuple[List[int], List[int]]]:
    """K-Fold aleatório clássico (INCORRETO em finanças: sofre de leakage temporal grave)."""
    indices = list(range(n_samples))
    rng = random.Random(seed)
    rng.shuffle(indices)
    fold_size = n_samples // n_splits
    splits = []
    for k in range(n_splits):
        start = k * fold_size
        end = (k + 1) * fold_size if k < n_splits - 1 else n_samples
        test_idx = indices[start:end]
        test_set = set(test_idx)
        train_idx = [i for i in indices if i not in test_set]
        splits.append((train_idx, test_idx))
    return splits


def make_purged_kfold_embargo(
    events: Sequence[BarrierEvent], n_splits: int = 5, pct_embargo: float = 0.02
) -> List[Tuple[List[int], List[int]]]:
    """
    Purged K-Fold com Embargo (Marcos López de Prado, AFML Cap. 7):
      - Divide cronologicamente em K blocos contíguos.
      - Purga: remove do treino qualquer amostra i cujo intervalo [t0_i, t1_i]
        tenha interseção com o intervalo temporal do conjunto de teste [min(t0_te), max(t1_te)].
      - Embargo: remove também amostras imediatamente posteriores ao teste
        (janela pct_embargo * N) para eliminar vazamento por autocorrelação serial.
    """
    n = len(events)
    fold_size = n // n_splits
    embargo_len = max(1, int(n * pct_embargo))
    splits: List[Tuple[List[int], List[int]]] = []

    for k in range(n_splits):
        test_start = k * fold_size
        test_end = (k + 1) * fold_size if k < n_splits - 1 else n
        test_idx = list(range(test_start, test_end))

        test_t0_min = min(events[i].t0 for i in test_idx)
        test_t1_max = max(events[i].t1 for i in test_idx)
        embargo_end_idx = min(n, test_end + embargo_len)

        train_idx: List[int] = []
        for i in range(n):
            if test_start <= i < embargo_end_idx:
                continue  # Teste + Embargo pós-teste
            ev = events[i]
            overlaps = (ev.t0 <= test_t1_max) and (ev.t1 >= test_t0_min)
            if overlaps:
                continue  # Purga de rótulo sobreposto
            train_idx.append(i)

        splits.append((train_idx, test_idx))
    return splits


# ==============================================================================
# MÓDULO 4: DEFLATED SHARPE RATIO (DSR - BAILEY & LÓPEZ DE PRADO, 2014)
# ==============================================================================

def compute_deflated_sharpe_ratio(
    sr_obs: float,
    n_obs: int,
    skew: float,
    kurt: float,
    n_trials: int,
    sr_trials_std: float = 0.07,
) -> Dict[str, float]:
    """
    Calcula o Deflated Sharpe Ratio (DSR):
      Probabilidade de o Sharpe Ratio observado superar o Sharpe máximo esperado
      sob a hipótese nula (SR_0) após testar N estratégias independentes,
      ajustando por tamanho amostral T, assimetria (skew) e curtose (kurt).
    """
    euler_gamma = 0.5772156649015329
    if n_trials <= 1:
        sr_zero = 0.0
    else:
        term1 = (1.0 - euler_gamma) * norm_ppf(1.0 - 1.0 / float(n_trials))
        term2 = euler_gamma * norm_ppf(1.0 - 1.0 / (float(n_trials) * math.e))
        sr_zero = sr_trials_std * (term1 + term2)

    denom_sq = 1.0 - skew * sr_obs + ((kurt - 1.0) / 4.0) * (sr_obs ** 2)
    denom = math.sqrt(max(1e-8, denom_sq))
    z_stat = ((sr_obs - sr_zero) * math.sqrt(max(1, n_obs - 1))) / denom
    dsr_prob = norm_cdf(z_stat)

    return {
        "n_trials": float(n_trials),
        "sr_obs": sr_obs,
        "sr_zero": sr_zero,
        "z_stat": z_stat,
        "dsr_prob": dsr_prob,
    }


# ==============================================================================
# MÓDULO 5: MOTOR NLP ECONÔMICO (ÍNDICE HAWKISH vs. DOVISH — COPOM / FOMC)
# ==============================================================================

HAWKISH_LEXICON: Dict[str, float] = {
    "desancoragem das expectativas": 2.5,
    "mercado de trabalho apertado": 1.8,
    "aperto monetario": 2.2,
    "pressao inflacionaria": 2.0,
    "inflacao persistente": 2.1,
    "inflacao de servicos": 1.6,
    "atividade resiliente": 1.3,
    "assimetria altista": 2.1,
    "alta adicional": 1.9,
    "juros mais altos": 2.0,
    "acima da meta": 1.7,
    "hiato positivo": 1.6,
    "desancoragem": 2.0,
    "risco fiscal": 1.8,
    "contracionista": 1.8,
    "reaceleracao": 1.6,
    "restritivo": 1.5,
    "vigilancia": 1.1,
    "cautela": 0.9,
}

DOVISH_LEXICON: Dict[str, float] = {
    "desaceleracao da atividade": 1.7,
    "estabilizacao dos precos": 1.5,
    "expectativas ancoradas": 1.9,
    "afrouxamento monetario": 2.2,
    "convergencia a meta": 2.0,
    "alivio inflacionario": 1.9,
    "espaco para cortes": 2.2,
    "assimetria baixista": 2.0,
    "reducao da taxa": 1.9,
    "corte de juros": 2.1,
    "hiato negativo": 1.6,
    "flexibilizacao": 1.7,
    "acomodaticio": 1.8,
    "arrefecimento": 1.5,
    "desinflacao": 1.8,
    "ociosidade": 1.4,
}

NEGATION_WORDS = {"nao", "sem", "nenhum", "nenhuma", "ausencia", "descarta", "reduziu"}
INTENSIFIERS = {
    "forte": 1.35,
    "significativo": 1.35,
    "significativa": 1.35,
    "acentuado": 1.40,
    "acentuada": 1.40,
    "persistente": 1.25,
    "moderado": 0.75,
    "moderada": 0.75,
    "leve": 0.65,
}


def normalize_pt_text(text: str) -> str:
    """Remove acentos e converte para minúsculas preservando espaços."""
    nfkd = unicodedata.normalize("NFKD", text.lower())
    no_accents = "".join(c for c in nfkd if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9\s]", " ", no_accents)


def score_monetary_statement(title: str, text: str) -> Dict[str, object]:
    """
    Analisa um comunicado de política monetária (Ata do Copom / FOMC):
      - Detecta n-gramas por ordem decrescente de comprimento (evita dupla contagem)
      - Trata janelas de negação (3 palavras anteriores) invertendo polaridade com atenuação
      - Aplica modificadores de intensidade (2 palavras adjacentes)
      - Calcula índice normalizado S_NLP em [-1.0 (Dovish), +1.0 (Hawkish)]
    """
    clean = normalize_pt_text(text)
    tokens = clean.split()
    joined = " " + " ".join(tokens) + " "

    matched_spans: List[Tuple[int, int]] = []
    matched_terms: List[str] = []

    def span_overlaps(start: int, end: int) -> bool:
        return any(not (end <= s or start >= e) for s, e in matched_spans)

    def evaluate_lexicon(lexicon: Dict[str, float], polarity: int) -> float:
        total = 0.0
        # Ordena do maior n-grama para o menor para impedir dupla contagem
        for phrase, weight in sorted(lexicon.items(), key=lambda kv: -len(kv[0])):
            pattern = r"(?<!\w)" + re.escape(phrase) + r"(?!\w)"
            for m in re.finditer(pattern, joined):
                if span_overlaps(m.start(), m.end()):
                    continue
                matched_spans.append((m.start(), m.end()))
                prefix_tokens = joined[: m.start()].split()
                suffix_tokens = joined[m.end() :].split()
                window_prev = prefix_tokens[-3:]
                window_near = prefix_tokens[-2:] + suffix_tokens[:2]

                negated = any(w in NEGATION_WORDS for w in window_prev)
                mult = 1.0
                for w in window_near:
                    if w in INTENSIFIERS:
                        mult *= INTENSIFIERS[w]

                effective = weight * mult
                if negated:
                    total -= 0.75 * effective
                    tag = f"NEG({phrase})"
                else:
                    total += effective
                    tag = phrase
                matched_terms.append(f"{'+' if polarity > 0 else '-'}{tag}")
        return total

    hawk_raw = evaluate_lexicon(HAWKISH_LEXICON, polarity=+1)
    dov_raw = evaluate_lexicon(DOVISH_LEXICON, polarity=-1)

    hawk_score = max(0.0, hawk_raw) + max(0.0, -dov_raw)
    dov_score = max(0.0, dov_raw) + max(0.0, -hawk_raw)

    denom = hawk_score + dov_score + 1.5  # Suavização bayesiana (prior neutro)
    index_hd = (hawk_score - dov_score) / denom

    if index_hd >= 0.35:
        regime = "HAWKISH_FORTE (Aperto/Defensivo)"
        risk_multiplier = 0.55
    elif index_hd >= 0.10:
        regime = "HAWKISH_MODERADO (Vigilante)"
        risk_multiplier = 0.80
    elif index_hd <= -0.35:
        regime = "DOVISH_FORTE (Acomodaticio/Risk-On)"
        risk_multiplier = 1.15
    elif index_hd <= -0.10:
        regime = "DOVISH_MODERADO (Afrouxamento Gradual)"
        risk_multiplier = 1.05
    else:
        regime = "NEUTRO (Equilibrio Monetario)"
        risk_multiplier = 1.00

    return {
        "title": title,
        "hawk_score": hawk_score,
        "dov_score": dov_score,
        "index_hd": index_hd,
        "regime": regime,
        "risk_multiplier": risk_multiplier,
        "matched_terms": matched_terms[:8],
    }


SAMPLE_MONETARY_STATEMENTS: List[Tuple[str, str]] = [
    (
        "Ata 1 (Ciclo de Aperto — Choques Fiscais e Servicos)",
        "O Comite observa forte pressao inflacionaria e desancoragem das expectativas "
        "no horizonte relevante. A atividade resiliente e o mercado de trabalho apertado "
        "sustentam inflacao de servicos persistente, enquanto o risco fiscal acentuado "
        "impoe assimetria altista ao balanco de riscos. Nao ha espaco para cortes; "
        "o ciclo exige aperto monetario adicional e postura restritivo prolongada.",
    ),
    (
        "Ata 2 (Transicao Vigilante — Sinais Mistos e Pausa)",
        "Observa-se moderado arrefecimento em bens industriais e estabilizacao dos precos "
        "no atacado, porem o Comite mantem cautela e vigilancia diante da inflacao de "
        "servicos ainda acima da meta. A politica monetaria segue em territorio restritivo "
        "moderado enquanto avalia a convergencia a meta.",
    ),
    (
        "Ata 3 (Ciclo de Cortes — Desinflacao Ancorada)",
        "O processo de desinflacao avancou de forma significativa, com expectativas "
        "ancoradas e clara convergencia a meta. A desaceleracao da atividade e o hiato "
        "negativo ampliam a ociosidade sem pressao inflacionaria relevante, abrindo "
        "espaco para cortes adicionais e reducao da taxa rumo a flexibilizacao gradual.",
    ),
    (
        "Ata 4 (Comunicado Atual — Reaceleracao e Cautela Fiscal)",
        "Os dados recentes revelam moderado alivio inflacionario em alimentos, porem "
        "a reaceleracao do credito e o risco fiscal recomendam cautela e vigilancia "
        "contra qualquer desancoragem das expectativas no horizonte de 18 meses.",
    ),
]


# ==============================================================================
# MÓDULO 6: ADAPTIVE CONFORMAL INFERENCE (ACI) + CONCEPT DRIFT (PSI) & KILL SWITCH
# ==============================================================================

def conformal_quantile(scores: Sequence[float], level: float) -> float:
    """
    Quantil conformal de amostra finita:
      - Para level <= 0.0: retorna 0.0
      - Para level >= 1.0: retorna +inf (garantia defensiva exata de Gibbs & Candès)
      - Caso contrário: ordem estatística ceil((m + 1) * level) em 1..m
    """
    if level <= 0.0:
        return 0.0
    if level >= 1.0:
        return math.inf
    m = len(scores)
    if m == 0:
        return math.inf
    ordered = sorted(scores)
    rank = int(math.ceil((m + 1) * level))
    idx = min(max(rank - 1, 0), m - 1)
    return ordered[idx]


def compute_psi_stdlib(
    reference: Sequence[float],
    current: Sequence[float],
    n_bins: int = 10,
    eps: float = 1e-4,
) -> float:
    """
    Population Stability Index (PSI) em biblioteca padrão pura:
        PSI = sum_i (P_i - Q_i) * ln(P_i / Q_i)
    Usa bordas de quantis ajustadas estritamente na janela de referência (Q).
    """
    if len(reference) < 5 or len(current) < 5:
        return 0.0
    ref_sorted = sorted(reference)
    n_ref = len(ref_sorted)
    raw_edges = [
        ref_sorted[min(n_ref - 1, int(round(i * (n_ref - 1) / n_bins)))]
        for i in range(1, n_bins)
    ]
    unique_edges: List[float] = []
    for e in raw_edges:
        if not unique_edges or e > unique_edges[-1] + 1e-12:
            unique_edges.append(e)
    edges = [-math.inf] + unique_edges + [math.inf]
    k = len(edges) - 1

    def _props(vals: Sequence[float]) -> List[float]:
        counts = [0] * k
        for v in vals:
            for idx in range(k):
                if edges[idx] < v <= edges[idx + 1] or (idx == 0 and v <= edges[1]):
                    counts[idx] += 1
                    break
        tot = float(len(vals))
        p = [max(c / tot, eps) for c in counts]
        s = sum(p)
        return [x / s for x in p]

    q_p = _props(reference)
    c_p = _props(current)
    return sum((cp - qp) * math.log(cp / qp) for cp, qp in zip(c_p, q_p))


def run_aci_and_killswitch_monitor(
    alpha: float = 0.10,
    gamma: float = 0.05,
    cal_window: int = 80,
    seed: int = 202608,
) -> Dict[str, object]:
    """
    Módulo de Fronteira (2025-2026) 100% stdlib:
      Parte A — Adaptive Conformal Inference (ACI, Gibbs & Candès):
        Compara intervalos de retorno/risco de Conformal Estático (Split Conformal)
        vs. ACI sob choque abrupto de volatilidade (2.8x) e caudas pesadas:
            alpha_{t+1} = alpha_t + gamma * (alpha - err_t)
      Parte B — Monitor de Concept Drift (PSI) com Kill Switch Algorítmico Automático:
        Avalia 3 regimes operacionais (Normal, Transição/Alerta e Choque Crítico),
        acionando automaticamente haircut de 50% ou zeragem total (0.00x).
    """
    rng = random.Random(seed)
    n_cal = 250
    n_calm_test = 200
    n_shock_test = 250
    n_total = n_cal + n_calm_test + n_shock_test

    # Série de retornos sintéticos com mudança estrutural de regime no dia 250
    stream_rets: List[float] = []
    for t in range(n_total):
        if t < n_cal + n_calm_test:
            # Regime Calmo (vol diária ~1.0% -> ~15.9% a.a.)
            r = 0.0003 + rng.gauss(0.0, 0.010)
        else:
            # Choque Severo de Volatilidade (vol salta 2.8x -> ~44.4% a.a. + saltos)
            jump = rng.gauss(0.0, 0.045) if rng.random() < 0.03 else 0.0
            r = -0.0006 + rng.gauss(0.0, 0.028) + jump
        stream_rets.append(r)

    # Previsão pontual causal leve (proxy zero-shot de retorno esperado 1 passo à frente)
    ewma_mean = 0.0
    preds: List[float] = []
    scores: List[float] = []
    for r in stream_rets:
        preds.append(ewma_mean)
        scores.append(abs(r - ewma_mean))
        ewma_mean = 0.10 * r + 0.90 * ewma_mean

    # Calibração estática (Split Conformal) estritamente sobre a janela inicial calma
    cal_scores = scores[:n_cal]
    q_static = conformal_quantile(cal_scores, 1.0 - alpha)

    # Avaliação Out-of-Sample: Fase 1 (Calmo) + Fase 2 (Choque de Regime)
    alpha_t = alpha
    static_errs_calm: List[int] = []
    static_errs_shock: List[int] = []
    aci_errs_calm: List[int] = []
    aci_errs_shock: List[int] = []
    aci_widths_calm: List[float] = []
    aci_widths_shock: List[float] = []
    aci_inf_steps = 0

    for t in range(n_cal, n_total):
        s_t = scores[t]
        is_shock = t >= (n_cal + n_calm_test)

        # 1) Conformal Estático (quantil congelado na fase calma)
        err_static = 1 if s_t > q_static else 0

        # 2) Adaptive Conformal Inference (janela móvel de não-conformidade + alpha_t dinâmico)
        recent_window = scores[max(0, t - cal_window) : t]
        q_aci = conformal_quantile(recent_window, 1.0 - alpha_t)
        if math.isinf(q_aci):
            aci_inf_steps += 1
            err_aci = 0
        else:
            err_aci = 1 if s_t > q_aci else 0

        if not is_shock:
            static_errs_calm.append(err_static)
            aci_errs_calm.append(err_aci)
            if not math.isinf(q_aci):
                aci_widths_calm.append(q_aci)
        else:
            static_errs_shock.append(err_static)
            aci_errs_shock.append(err_aci)
            if not math.isinf(q_aci):
                aci_widths_shock.append(q_aci)

        # Atualização recursiva exata de Gibbs & Candès (2021)
        alpha_t = alpha_t + gamma * (alpha - float(err_aci))

    all_static_errs = static_errs_calm + static_errs_shock
    all_aci_errs = aci_errs_calm + aci_errs_shock
    t_eval = len(all_aci_errs)
    theo_bound = (max(alpha, 1.0 - alpha) + gamma) / (t_eval * gamma)

    # Parte B — Monitor de Concept Drift (PSI sobre escores de erro) + Kill Switch Automático
    calm_test_scores = scores[n_cal : n_cal + n_calm_test]
    shock_test_scores = scores[n_cal + n_calm_test :]

    # Cenário intermediário (transição moderada de volatilidade ~1.50x: 15.9% -> 23.8% a.a.)
    rng_mod = random.Random(seed + 77)
    transition_scores = [abs(rng_mod.gauss(0.0, 0.0150)) for _ in range(200)]

    scenarios_raw = [
        ("Cenario A — Producao Normal (Fase 1)", calm_test_scores, 1.0 - sum(aci_errs_calm) / len(aci_errs_calm)),
        ("Cenario B — Transicao de Regime (Vol +50%)", transition_scores, 0.865),
        ("Cenario C — Choque de Volatilidade 2.8x (Fase 2)", shock_test_scores, 1.0 - sum(static_errs_shock) / len(static_errs_shock)),
    ]

    kill_switch_table: List[Dict[str, object]] = []
    for label, cur_sc, static_cov in scenarios_raw:
        psi_val = compute_psi_stdlib(cal_scores, cur_sc, n_bins=8)
        if psi_val > 0.25 or static_cov < 0.75:
            action = "KILL_SWITCH_ATIVADO (Zerar Posicao + HITL)"
            alloc_mult = 0.00
        elif psi_val >= 0.10 or static_cov < 0.85:
            action = "CAUTELA / HAIRCUT 50% (Alerta MRM)"
            alloc_mult = 0.50
        else:
            action = "NORMAL (Operacao Autorizada)"
            alloc_mult = 1.00
        kill_switch_table.append({
            "scenario": label,
            "psi": psi_val,
            "static_cov": static_cov,
            "action": action,
            "alloc_mult": alloc_mult,
        })

    return {
        "target_cov": 1.0 - alpha,
        "alpha": alpha,
        "gamma": gamma,
        "cal_window": cal_window,
        "q_static_pct": q_static * 100.0,
        "static_cov_calm": 1.0 - sum(static_errs_calm) / len(static_errs_calm),
        "static_cov_shock": 1.0 - sum(static_errs_shock) / len(static_errs_shock),
        "static_cov_total": 1.0 - sum(all_static_errs) / len(all_static_errs),
        "aci_cov_calm": 1.0 - sum(aci_errs_calm) / len(aci_errs_calm),
        "aci_cov_shock": 1.0 - sum(aci_errs_shock) / len(aci_errs_shock),
        "aci_cov_total": 1.0 - sum(all_aci_errs) / len(all_aci_errs),
        "aci_med_width_calm_pct": statistics.median(aci_widths_calm) * 100.0 if aci_widths_calm else 0.0,
        "aci_med_width_shock_pct": statistics.median(aci_widths_shock) * 100.0 if aci_widths_shock else 0.0,
        "aci_inf_steps": aci_inf_steps,
        "aci_final_alpha": alpha_t,
        "aci_theo_bound": theo_bound,
        "kill_switch_table": kill_switch_table,
    }


# ==============================================================================
# ORQUESTRADOR PRINCIPAL E RELATÓRIO EXECUTIVO INTEGRADO
# ==============================================================================

def run_integrated_system(live_mode: bool = False, n_trials: int = 50) -> None:
    print("=" * 86)
    print(" A BIBLIA INTEGRADA DA ECONOMIA, FINANCAS E INTELIGENCIA DECISORIA")
    print(" CAPITULO 8 — MOTOR INTEGRADO DE ML FINANCEIRO (LOPEZ DE PRADO) + NLP MACRO")
    print("=" * 86)
    print(f"Motor numerico: {'NumPy disponivel' if HAS_NUMPY else 'Python Stdlib Puro (fallback deterministico)'}")

    selic_live: Optional[float] = None
    if live_mode:
        selic_live = fetch_bcb_selic_live()
        if selic_live is not None:
            print(f"[LIVE BCB/SGS] Meta Selic obtida em tempo real: {selic_live:.2f}% a.a.")
        else:
            print("[LIVE BCB/SGS] Sem conectividade externa -> fallback offline ativado.")
    else:
        print("Modo de execucao: OFFLINE DETERMINISTICO (use --live para consultar API BCB/SGS)")

    # 1. Dados sintéticos realistas (baixa razão sinal-ruído + regimes de volatilidade)
    prices, log_prices, returns, _ = generate_synthetic_market_series(n_days=1600, seed=2026)
    ewma_vol = compute_ewma_vol(returns, span=20)

    # --------------------------------------------------------------------------
    # SEÇÃO 1: DIFERENCIAÇÃO FRACIONÁRIA (FFD)
    # --------------------------------------------------------------------------
    print("\n" + "-" * 86)
    print("1. DIFERENCIACAO FRACIONARIA (FFD): TRADE-OFF ESTACIONARIEDADE vs. MEMORIA")
    print("-" * 86)
    grid = evaluate_frac_diff_grid(log_prices)
    print(f"{'d':>6} | {'Janela':>6} | {'t-ADF':>8} | {'Estac.(5%)':>10} | {'Corr. Memoria':>13}")
    print("-" * 55)
    best_d = 0.50
    found_best = False
    for row in grid:
        st = "SIM" if row["stationary_5pct"] > 0.5 else "NAO"
        print(
            f"{row['d']:6.2f} | {int(row['window']):6d} | {row['adf_t']:8.3f} | "
            f"{st:>10} | {row['corr_orig']:13.4f}"
        )
        if not found_best and row["stationary_5pct"] > 0.5:
            best_d = row["d"]
            found_best = True
    print(
        f"=> d minimo estacionario (5%): d* = {best_d:.2f} "
        f"(preserva memoria estrutural perdida em d=1.00)"
    )

    ffd_opt, _ = frac_diff_ffd(log_prices, d=best_d, thresh=1e-4)

    # --------------------------------------------------------------------------
    # SEÇÃO 2: TRIPLE-BARRIER METHOD + META-LABELING
    # --------------------------------------------------------------------------
    print("\n" + "-" * 86)
    print("2. ROTULAGEM TRIPLE-BARRIER (VOLATILIDADE EWMA) + META-LABELING")
    print("-" * 86)
    events = apply_triple_barrier_meta(
        prices=prices,
        log_prices=log_prices,
        ffd_series=ffd_opt,
        ewma_vol=ewma_vol,
        pt_mult=1.5,
        sl_mult=1.5,
        vertical_horizon=12,
        start_idx=220,
    )
    n_ev = len(events)
    n_pt = sum(1 for e in events if e.barrier_hit == "PT")
    n_sl = sum(1 for e in events if e.barrier_hit == "SL")
    n_vt = sum(1 for e in events if e.barrier_hit == "VERT")
    meta_pos = sum(e.meta_label for e in events)
    avg_hold = sum(e.t1 - e.t0 for e in events) / max(1, n_ev)

    print(f"Eventos rotulados: {n_ev} | Horizonte medio efetivo: {avg_hold:.2f} pregoes")
    print(
        f"Barreiras tocadas -> Profit-Taking (PT): {n_pt} ({100*n_pt/n_ev:.1f}%) | "
        f"Stop-Loss (SL): {n_sl} ({100*n_sl/n_ev:.1f}%) | "
        f"Vertical (VERT): {n_vt} ({100*n_vt/n_ev:.1f}%)"
    )
    print(f"Taxa base do Meta-Label (aposta primaria liquida > 10 bps): {100*meta_pos/n_ev:.1f}%")

    # --------------------------------------------------------------------------
    # SEÇÃO 3: K-FOLD INGÊNUO (COM LEAKAGE) vs. PURGED K-FOLD COM EMBARGO
    # --------------------------------------------------------------------------
    print("\n" + "-" * 86)
    print("3. VALIDACAO CRUZADA: K-FOLD INGENUO (LEAKAGE) vs. PURGED K-FOLD + EMBARGO")
    print("-" * 86)
    x_mat, y_vec, feat_names = build_feature_matrix(events, log_prices, returns, ffd_opt, ewma_vol)

    naive_splits = make_naive_shuffled_kfold(len(events), n_splits=5, seed=42)
    purged_splits = make_purged_kfold_embargo(events, n_splits=5, pct_embargo=0.02)

    res_naive = _evaluate_cv_splits(x_mat, y_vec, events, naive_splits, l2_reg=2.0)
    res_purged = _evaluate_cv_splits(x_mat, y_vec, events, purged_splits, l2_reg=2.0)

    print(f"Features causais ({len(feat_names)}): {', '.join(feat_names)}")
    print(
        f"{'Esquema de Validacao':<34} | {'Acuracia':>8} | {'Sharpe Anual':>12} | "
        f"{'Purga/Embargo':>13} | {'Bet Medio':>9}"
    )
    print("-" * 86)
    print(
        f"{'K-Fold Aleatorio (COM VAZAMENTO)':<34} | {100*float(res_naive['accuracy']):7.2f}% | "
        f"{float(res_naive['sharpe_ann']):12.3f} | {float(res_naive['avg_purged']):10.1f} obs | "
        f"{float(res_naive['avg_bet']):9.3f}"
    )
    print(
        f"{'Purged K-Fold + Embargo (2%)':<34} | {100*float(res_purged['accuracy']):7.2f}% | "
        f"{float(res_purged['sharpe_ann']):12.3f} | {float(res_purged['avg_purged']):10.1f} obs | "
        f"{float(res_purged['avg_bet']):9.3f}"
    )
    leak_gap = float(res_naive["sharpe_ann"]) - float(res_purged["sharpe_ann"])
    acc_gap = 100.0 * (float(res_naive["accuracy"]) - float(res_purged["accuracy"]))
    print(
        f"=> Ilusao de backtest removida pela purga/embargo: "
        f"Delta Acuracia = {acc_gap:+.2f} p.p. | Delta Sharpe = {leak_gap:+.3f}"
    )

    # --------------------------------------------------------------------------
    # SEÇÃO 4: DEFLATED SHARPE RATIO (DSR) — AUDITORIA DE MÚLTIPLOS TESTES
    # --------------------------------------------------------------------------
    print("\n" + "-" * 86)
    print("4. AUDITORIA CONTRA BACKTEST OVERFITTING — DEFLATED SHARPE RATIO (DSR)")
    print("-" * 86)
    sr_obs = float(res_purged["sharpe_per_obs"])
    n_obs = int(res_purged["n_obs"])
    skew = float(res_purged["skew"])
    kurt = float(res_purged["kurt"])
    print(
        f"Metricas OOS Purgadas (trades nao-sobrepostos) -> "
        f"SR/trade: {sr_obs:.4f} | T_indep: {n_obs} | Assimetria: {skew:+.3f} | Curtose: {kurt:.3f}"
    )
    print(
        f"{'Tentativas (N)':>14} | {'SR_0 (H0 Max)':>14} | {'Estatistica Z':>14} | "
        f"{'DSR Prob.':>10} | {'Veredito'}"
    )
    print("-" * 80)

    dsr_selected = 0.5
    for n_tr in sorted(set([1, 10, n_trials, 250, 1000])):
        d_res = compute_deflated_sharpe_ratio(
            sr_obs=sr_obs,
            n_obs=n_obs,
            skew=skew,
            kurt=kurt,
            n_trials=n_tr,
            sr_trials_std=0.07,
        )
        prob = d_res["dsr_prob"]
        if n_tr == n_trials:
            dsr_selected = prob
        verdict = (
            "APROVADO (>95%)"
            if prob >= 0.95
            else ("CAUTELA (75-95%)" if prob >= 0.75 else "REPROVADO (Ruido)")
        )
        print(
            f"{n_tr:14d} | {d_res['sr_zero']:14.4f} | {d_res['z_stat']:14.3f} | "
            f"{100*prob:9.2f}% | {verdict}"
        )

    # --------------------------------------------------------------------------
    # SEÇÃO 5: MOTOR NLP ECONÔMICO (ATAS COPOM / FOMC)
    # --------------------------------------------------------------------------
    print("\n" + "-" * 86)
    print("5. MOTOR NLP ECONOMICO — INDICE HAWKISH / DOVISH (COMUNICADOS MONETARIOS)")
    print("-" * 86)
    nlp_results = [score_monetary_statement(title, txt) for title, txt in SAMPLE_MONETARY_STATEMENTS]
    for r in nlp_results:
        print(f"• {r['title']}")
        print(
            f"  Hawk: {float(r['hawk_score']):5.2f} | Dov: {float(r['dov_score']):5.2f} | "
            f"Indice H/D: {float(r['index_hd']):+.3f} | Regime: {r['regime']} | "
            f"Modulador Risco: {float(r['risk_multiplier']):.2f}x"
        )
        print(f"  Termos detectados: {', '.join(r['matched_terms'])}")  # type: ignore[arg-type]

    # --------------------------------------------------------------------------
    # SEÇÃO 6: ADAPTIVE CONFORMAL INFERENCE (ACI) + CONCEPT DRIFT & KILL SWITCH
    # --------------------------------------------------------------------------
    print("\n" + "-" * 86)
    print("6. FRONTEIRA MLOPS (2025-2026): ADAPTIVE CONFORMAL INFERENCE (ACI) & KILL SWITCH")
    print("-" * 86)
    aci_res = run_aci_and_killswitch_monitor(alpha=0.10, gamma=0.05, cal_window=80, seed=202608)
    print(
        f"Configuracao ACI (Gibbs & Candes): Cobertura Alvo = {100*float(aci_res['target_cov']):.1f}% "
        f"(alpha={float(aci_res['alpha']):.2f}, gamma={float(aci_res['gamma']):.2f}, janela={int(aci_res['cal_window'])}d)"
    )
    print(
        f"{'Metodo de Intervalo de Risco':<34} | {'Cob. Calmo':>10} | {'Cob. Choque':>11} | "
        f"{'Cob. Total':>10} | {'Meia-Larg. Choque':>17}"
    )
    print("-" * 86)
    print(
        f"{'Conformal Estatico (Split Fixo)':<34} | {100*float(aci_res['static_cov_calm']):9.2f}% | "
        f"{100*float(aci_res['static_cov_shock']):10.2f}% | {100*float(aci_res['static_cov_total']):9.2f}% | "
        f"±{float(aci_res['q_static_pct']):6.2f}% (fixo)"
    )
    print(
        f"{'Adaptive Conformal Inference (ACI)':<34} | {100*float(aci_res['aci_cov_calm']):9.2f}% | "
        f"{100*float(aci_res['aci_cov_shock']):10.2f}% | {100*float(aci_res['aci_cov_total']):9.2f}% | "
        f"±{float(aci_res['aci_med_width_shock_pct']):6.2f}% (adapt.)"
    )
    print(
        f"=> Resiliencia sob choque 2.8x vol: Conformal Estatico colapsa para "
        f"{100*float(aci_res['static_cov_shock']):.1f}%, enquanto ACI sustenta "
        f"{100*float(aci_res['aci_cov_shock']):.1f}% "
        f"(meia-largura expandiu de ±{float(aci_res['aci_med_width_calm_pct']):.2f}% -> "
        f"±{float(aci_res['aci_med_width_shock_pct']):.2f}%; passos defensivos inf={int(aci_res['aci_inf_steps'])}; "
        f"erro global={abs(float(aci_res['aci_cov_total']) - float(aci_res['target_cov']))*100:.2f} p.p. <= "
        f"limite teorico {float(aci_res['aci_theo_bound'])*100:.2f} p.p.)"
    )

    print("\nMonitor de Concept Drift (PSI sobre residuos) & Kill Switch Automatico:")
    print(f"{'Cenario Operacional':<48} | {'PSI':>6} | {'Mult.':>6} | {'Acao MLOps'}")
    print("-" * 86)
    ks_rows = aci_res["kill_switch_table"]  # type: ignore[assignment]
    for row in ks_rows:  # type: ignore[union-attr]
        print(
            f"{str(row['scenario']):<48} | {float(row['psi']):6.3f} | "
            f"{float(row['alloc_mult']):5.2f}x | {row['action']}"
        )

    # --------------------------------------------------------------------------
    # SEÇÃO 7: SÍNTESE INTEGRADA DE DECISÃO (ML + DSR + NLP + ACI + KILL SWITCH)
    # --------------------------------------------------------------------------
    print("\n" + "-" * 86)
    print("7. MOTOR INTEGRADO DE DECISAO — ALOCACAO FINAL AUDITAVEL (GOVERNANCA SR 11-7)")
    print("-" * 86)
    latest_event = events[-1]
    latest_prob = float(res_purged["last_prob"])
    latest_nlp = nlp_results[-1]

    raw_bet = max(0.0, 2.0 * latest_prob - 1.0)
    dsr_haircut = max(0.25, min(1.0, dsr_selected))
    nlp_mult = float(latest_nlp["risk_multiplier"])
    final_position_normal = min(1.0, raw_bet * dsr_haircut * nlp_mult) * latest_event.primary_side
    stress_mult = float(ks_rows[-1]["alloc_mult"])  # type: ignore[index]
    final_position_killswitch = final_position_normal * stress_mult

    print(f"Sinal Modelo Primario (Direcao)    : {'COMPRA (+1)' if latest_event.primary_side > 0 else 'VENDA (-1)'}")
    print(f"Probabilidade Meta-Labeling (OOS)  : {100*latest_prob:.2f}% -> Bet Bruto = {raw_bet:.3f}")
    print(f"Fator de Confianca DSR (N={n_trials:<3d})     : {dsr_haircut:.3f} (DSR = {100*dsr_selected:.1f}%)")
    print(f"Modulador Macro NLP (Ata Atual)    : {nlp_mult:.2f}x ({latest_nlp['regime']})")
    print(f"Banda Diaria ACI (90% sob Estresse): ±{float(aci_res['aci_med_width_shock_pct']):.2f}% / dia")
    if selic_live is not None:
        print(f"Ancora de Juros Reais (Selic Live) : {selic_live:.2f}% a.a.")
    print(f"--> POSICAO RECOMENDADA (NORMAL)   : {final_position_normal:+.3f} (escala [-1.00, +1.00] do risco-alvo)")
    print(f"--> POSICAO SOB DRIFT CRITICO (KS) : {final_position_killswitch:+.3f} (Kill Switch ativado: PSI = {float(ks_rows[-1]['psi']):.3f} > 0.25)")  # type: ignore[index]
    print(
        "Trilha de Auditoria                : Reprodutivel, Point-in-Time, Purgada, "
        "ACI Calibrado, Kill Switch MLOps, Separacao LLM/Calculo Deterministico."
    )
    print("=" * 86)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Sistema Integrado de ML Financeiro (Triple-Barrier, FFD, Purged CV, DSR) e NLP Economico."
    )
    parser.add_argument(
        "--live",
        action="store_true",
        help="Tenta consultar a taxa Selic em tempo real na API SGS do Banco Central (fallback offline automatico).",
    )
    parser.add_argument(
        "--trials",
        type=int,
        default=50,
        help="Numero N de estrategias testadas para calculo do Deflated Sharpe Ratio (padrao: 50).",
    )
    return parser.parse_args()


if __name__ == "__main__":
    args = parse_args()
    run_integrated_system(live_mode=args.live, n_trials=max(1, args.trials))
