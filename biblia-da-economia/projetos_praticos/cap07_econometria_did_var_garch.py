#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
================================================================================
A BIBLIA INTEGRADA DA ECONOMIA, FINANCAS E INTELIGENCIA DECISORIA
Capítulo 7 — Laboratório Econométrico: MQO (White HC1), DiD, DML, GARCH, VAR e Antitruste/Pricing
================================================================================

Autoria: Obra "A Bíblia Integrada da Economia, Finanças e Inteligência Decisória"
Arquivo: projetos_praticos/cap07_econometria_did_var_garch.py

Descrição:
    Laboratório econométrico completo e autocontido com seis módulos aplicados:
      1. MQO com Erros-Padrão Robustos de White (HC1) e prova numérica exata
         do Viés de Variável Omitida (OVB).
      2. Estimador de Diferenças-em-Diferenças (DiD 2x2) para política de
         crédito/isenção fiscal corporativa, com teste explícito de tendências
         paralelas pré-tratamento, dinâmica de Event Study e contraste contra
         estimadores ingênuos (transversal e antes/depois).
      3. Double/Debiased Machine Learning (DML — Chernozhukov et al.) com
         Ortogonalização de Neyman (partialling-out) e Cross-Fitting (K=5) via
         regressão Ridge polinomial de alta dimensão, demonstrando a recuperação
         do parâmetro causal onde MQO linear e ML ingênuo (plug-in) falham.
      4. Modelo GARCH(1,1) estimado por Máxima Verossimilhança (busca em grade
         + otimizador Nelder-Mead puro Python) sobre retornos financeiros com
         volatility clustering, reportando persistência, meia-vida e previsão.
      5. Modelo VAR(1) Multivariado (Hiato do Produto, Inflação, Juros) estimado
         por MQO equação a equação + Decomposição de Cholesky + Função Impulso-
         Resposta (IRF) de 12 trimestres a um choque monetário de +100 bps.
      6. Consultoria Econômica Aplicada — Pricing Causal (Elasticidade-Preço via
         MQO viesado vs. 2SLS/IV + Regra de Lerner), Triagem Antitruste de Fusão
         (HHI, Delta HHI, GUPPI, UPP) e Cálculo Econométrico de Sobrepreço
         (Overcharge) e Danos de Cartel via DiD com controles de custo.

Requisitos:
    - Python 3.9+ (apenas biblioteca padrão obrigatória!).
    - Se `numpy` estiver instalado, pode ser detectado para diagnóstico, mas
      todo o motor de álgebra linear (Gauss-Jordan, Cholesky, Ridge, MLE) roda
      nativamente em Python puro com total precisão e determinismo.

Uso:
    python projetos_praticos/cap07_econometria_did_var_garch.py
    python projetos_praticos/cap07_econometria_did_var_garch.py --online
================================================================================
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
from typing import Callable, Dict, List, Optional, Sequence, Tuple

try:
    import numpy as _np  # noqa: F401
    HAS_NUMPY = True
except ImportError:
    HAS_NUMPY = False


# ==============================================================================
# 0. MOTOR DE ALGEBRA LINEAR E INFERENCIA ESTATISTICA (PYTHON PURO DETERMINISTICO)
# ==============================================================================

Matrix = List[List[float]]
Vector = List[float]


def mat_transpose(A: Matrix) -> Matrix:
    """Retorna a transposta A^T de uma matriz m x n."""
    if not A:
        return []
    m, n = len(A), len(A[0])
    return [[A[i][j] for i in range(m)] for j in range(n)]


def mat_mul(A: Matrix, B: Matrix) -> Matrix:
    """Multiplica matrizes A (m x k) e B (k x n)."""
    m = len(A)
    k = len(A[0])
    n = len(B[0])
    B_T = mat_transpose(B)
    out: Matrix = [[0.0] * n for _ in range(m)]
    for i in range(m):
        row_a = A[i]
        out_row = out[i]
        for j in range(n):
            col_b = B_T[j]
            s = 0.0
            for t in range(k):
                s += row_a[t] * col_b[t]
            out_row[j] = s
    return out


def mat_vec_mul(A: Matrix, v: Vector) -> Vector:
    """Multiplica matriz A (m x n) pelo vetor v (n)."""
    out: Vector = []
    for row in A:
        s = 0.0
        for a_ij, v_j in zip(row, v):
            s += a_ij * v_j
        out.append(s)
    return out


def vec_dot(a: Sequence[float], b: Sequence[float]) -> float:
    """Produto escalar entre dois vetores."""
    return sum(x * y for x, y in zip(a, b))


def mat_inv(A: Matrix) -> Matrix:
    """
    Inverte matriz quadrada A (n x n) via eliminação de Gauss-Jordan com
    pivoteamento parcial. Lança ValueError se a matriz for singular.
    """
    n = len(A)
    aug: Matrix = [
        [float(A[i][j]) for j in range(n)] + [1.0 if i == j else 0.0 for j in range(n)]
        for i in range(n)
    ]

    for col in range(n):
        # Pivoteamento parcial
        pivot_row = max(range(col, n), key=lambda r: abs(aug[r][col]))
        pivot_val = aug[pivot_row][col]
        if abs(pivot_val) < 1e-12:
            raise ValueError(f"Matriz singular ou mal condicionada na coluna {col}.")
        if pivot_row != col:
            aug[col], aug[pivot_row] = aug[pivot_row], aug[col]

        # Normaliza linha pivô
        inv_pivot = 1.0 / aug[col][col]
        row_p = aug[col]
        for j in range(2 * n):
            row_p[j] *= inv_pivot

        # Elimina demais linhas
        for r in range(n):
            if r == col:
                continue
            factor = aug[r][col]
            if factor != 0.0:
                row_r = aug[r]
                for j in range(2 * n):
                    row_r[j] -= factor * row_p[j]

    return [row[n:] for row in aug]


def cholesky_decomp(Sigma: Matrix) -> Matrix:
    """
    Decomposição de Cholesky de uma matriz simétrica positiva-definida Sigma:
    retorna P (triangular inferior) tal que P @ P^T = Sigma.
    """
    n = len(Sigma)
    P: Matrix = [[0.0] * n for _ in range(n)]
    for i in range(n):
        for j in range(i + 1):
            s = sum(P[i][k] * P[j][k] for k in range(j))
            if i == j:
                val = Sigma[i][i] - s
                if val <= 0.0:
                    raise ValueError("Matriz não é positiva-definida para Cholesky.")
                P[i][j] = math.sqrt(val)
            else:
                P[i][j] = (Sigma[i][j] - s) / P[j][j]
    return P


def normal_two_sided_pvalue(z_stat: float) -> float:
    """p-valor bicaudal assintótico sob distribuição Normal padrão."""
    return math.erfc(abs(z_stat) / math.sqrt(2.0))


@dataclass
class OLSResult:
    beta: Vector
    y_hat: Vector
    resid: Vector
    r2: float
    adj_r2: float
    sigma2: float
    se_classic: Vector
    se_hc1: Vector
    t_classic: Vector
    t_hc1: Vector
    p_hc1: Vector
    n_obs: int
    k_params: int


def ols_fit(X: Matrix, y: Vector) -> OLSResult:
    """
    Estima MQO: beta_hat = (X^T X)^{-1} X^T y.
    Computa erros-padrão clássicos (homocedásticos) e robustos de White (HC1):
      Var_HC1(beta) = [N / (N - k)] * (X^T X)^{-1} (sum e_i^2 x_i x_i^T) (X^T X)^{-1}.
    """
    n = len(y)
    k = len(X[0])
    Xt = mat_transpose(X)
    XtX = mat_mul(Xt, X)
    XtX_inv = mat_inv(XtX)
    Xty = mat_vec_mul(Xt, y)
    beta = mat_vec_mul(XtX_inv, Xty)

    y_hat = mat_vec_mul(X, beta)
    resid = [yi - yhi for yi, yhi in zip(y, y_hat)]

    ssr = sum(e * e for e in resid)
    y_mean = sum(y) / n
    sst = sum((yi - y_mean) ** 2 for yi in y)
    r2 = 1.0 - (ssr / sst) if sst > 0.0 else 0.0
    dof = max(n - k, 1)
    adj_r2 = 1.0 - (1.0 - r2) * (n - 1) / dof
    sigma2 = ssr / dof

    # Erros-padrão clássicos
    se_classic = [math.sqrt(max(sigma2 * XtX_inv[j][j], 0.0)) for j in range(k)]

    # Matriz "carne" (meat) do sanduíche de White (HC1)
    meat: Matrix = [[0.0] * k for _ in range(k)]
    scale_hc1 = n / dof
    for i in range(n):
        w = scale_hc1 * (resid[i] ** 2)
        xi = X[i]
        for a in range(k):
            wa = w * xi[a]
            row_m = meat[a]
            for b in range(k):
                row_m[b] += wa * xi[b]

    vcov_hc1 = mat_mul(mat_mul(XtX_inv, meat), XtX_inv)
    se_hc1 = [math.sqrt(max(vcov_hc1[j][j], 0.0)) for j in range(k)]

    t_classic = [b / se if se > 0 else 0.0 for b, se in zip(beta, se_classic)]
    t_hc1 = [b / se if se > 0 else 0.0 for b, se in zip(beta, se_hc1)]
    p_hc1 = [normal_two_sided_pvalue(t) for t in t_hc1]

    return OLSResult(
        beta=beta,
        y_hat=y_hat,
        resid=resid,
        r2=r2,
        adj_r2=adj_r2,
        sigma2=sigma2,
        se_classic=se_classic,
        se_hc1=se_hc1,
        t_classic=t_classic,
        t_hc1=t_hc1,
        p_hc1=p_hc1,
        n_obs=n,
        k_params=k,
    )


def ridge_fit(
    X: Matrix,
    y: Vector,
    lam: float,
    unpenalized_cols: Sequence[int] = (0,),
) -> Vector:
    """
    Estima Regressão Ridge: beta_ridge = (X^T X + lam * P)^{-1} X^T y.
    As colunas em `unpenalized_cols` (por padrão o intercepto, coluna 0)
    não sofrem penalização L2.
    """
    k = len(X[0])
    Xt = mat_transpose(X)
    XtX = mat_mul(Xt, X)
    unpen = set(unpenalized_cols)
    for j in range(k):
        if j not in unpen:
            XtX[j][j] += lam
    Xty = mat_vec_mul(Xt, y)
    return mat_vec_mul(mat_inv(XtX), Xty)


@dataclass
class TSLSResult:
    beta: Vector
    resid: Vector
    se_hc1: Vector
    t_hc1: Vector
    p_hc1: Vector
    first_stage_f_classic: float
    first_stage_f_robust: float
    n_obs: int
    k_params: int


def tsls_fit(
    X: Matrix,
    Z: Matrix,
    y: Vector,
    endog_col: int = 1,
    excl_instr_col: int = 1,
) -> TSLSResult:
    """
    Estima Mínimos Quadrados em Dois Estágios (2SLS / IV) em Python puro:
      1º Estágio: X_hat = Z (Z^T Z)^{-1} Z^T X
      2º Estágio: beta_2SLS = (X_hat^T X_hat)^{-1} X_hat^T y
    Computa erros-padrão robustos de White (HC1) utilizando os resíduos estruturais
    verdadeiros u_hat = y - X beta_2SLS (jamais y - X_hat beta_2SLS!) e reporta
    a estatística F do primeiro estágio (clássica e robusta) para a variável endógena.
    """
    n = len(y)
    k = len(X[0])
    m = len(Z[0])

    # 1º Estágio matricial: Pi = (Z^T Z)^{-1} Z^T X, X_hat = Z @ Pi
    Zt = mat_transpose(Z)
    ZtZ_inv = mat_inv(mat_mul(Zt, Z))
    ZtX = mat_mul(Zt, X)
    Pi = mat_mul(ZtZ_inv, ZtX)
    X_hat = mat_mul(Z, Pi)

    # 2º Estágio: beta_2SLS = (X_hat^T X_hat)^{-1} X_hat^T y
    Xht = mat_transpose(X_hat)
    XhXh_inv = mat_inv(mat_mul(Xht, X_hat))
    Xhy = mat_vec_mul(Xht, y)
    beta = mat_vec_mul(XhXh_inv, Xhy)

    # Resíduos estruturais corretos: u_hat = y - X @ beta
    y_pred_struct = mat_vec_mul(X, beta)
    resid = [yi - ypi for yi, ypi in zip(y, y_pred_struct)]

    # Matriz sanduíche HC1 para 2SLS
    dof = max(n - k, 1)
    scale_hc1 = n / dof
    meat: Matrix = [[0.0] * k for _ in range(k)]
    for i in range(n):
        w = scale_hc1 * (resid[i] ** 2)
        xhi = X_hat[i]
        for a in range(k):
            wa = w * xhi[a]
            row_m = meat[a]
            for b in range(k):
                row_m[b] += wa * xhi[b]

    vcov_hc1 = mat_mul(mat_mul(XhXh_inv, meat), XhXh_inv)
    se_hc1 = [math.sqrt(max(vcov_hc1[j][j], 0.0)) for j in range(k)]
    t_hc1 = [b / se if se > 0 else 0.0 for b, se in zip(beta, se_hc1)]
    p_hc1 = [normal_two_sided_pvalue(t) for t in t_hc1]

    # Diagnóstico do 1º Estágio (força do instrumento)
    d_vec = [row[endog_col] for row in X]
    fs_full = ols_fit(Z, d_vec)
    Z_restr = [[row[j] for j in range(m) if j != excl_instr_col] for row in Z]
    fs_restr = ols_fit(Z_restr, d_vec)

    ssr_full = sum(e * e for e in fs_full.resid)
    ssr_restr = sum(e * e for e in fs_restr.resid)
    f_classic = ((ssr_restr - ssr_full) / 1.0) / (ssr_full / max(n - m, 1))
    f_robust = fs_full.t_hc1[excl_instr_col] ** 2

    return TSLSResult(
        beta=beta,
        resid=resid,
        se_hc1=se_hc1,
        t_hc1=t_hc1,
        p_hc1=p_hc1,
        first_stage_f_classic=f_classic,
        first_stage_f_robust=f_robust,
        n_obs=n,
        k_params=k,
    )


# ==============================================================================
# CONECTOR OPCIONAL PARA DADOS REAIS (API PUBLICA DO BANCO CENTRAL DO BRASIL)
# ==============================================================================

def fetch_bcb_sgs_series(series_code: int, last_n: int = 24) -> Optional[List[Tuple[str, float]]]:
    """
    Consulta opcional à API pública do Sistema Gerenciador de Séries Temporais
    (SGS) do Banco Central do Brasil. Retorna None silenciosamente caso não haja
    acesso à internet, acionando o modo offline determinístico.
    Exemplos de códigos SGS:
      - 432: Taxa Selic Meta (% a.a.)
      - 433: IPCA variação mensal (%)
    """
    url = (
        f"https://api.bcb.gov.br/dados/serie/bcdata.sgs.{series_code}"
        f"/dados/ultimos/{last_n}?formato=json"
    )
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "BibliaEconomiaQuantitativa/1.0"},
    )
    try:
        with urllib.request.urlopen(req, timeout=5) as resp:
            payload = json.loads(resp.read().decode("utf-8"))
            parsed = [(item["data"], float(item["valor"])) for item in payload]
            return parsed if parsed else None
    except (urllib.error.URLError, TimeoutError, ValueError, KeyError, OSError):
        return None


# ==============================================================================
# UTILITARIOS VISUAIS PARA RELATORIO NO TERMINAL
# ==============================================================================

def print_header(title: str) -> None:
    bar = "=" * 82
    print(f"\n{bar}\n{title}\n{bar}")


def print_subheader(title: str) -> None:
    print(f"\n--- {title} ---")


def sig_stars(pval: float) -> str:
    if pval < 0.01:
        return "***"
    if pval < 0.05:
        return "**"
    if pval < 0.10:
        return "*"
    return ""


# ==============================================================================
# MODULO 1: MQO + WHITE (HC1) + PROVA EMPIRICA DO VIES DE VARIAVEL OMITIDA (OVB)
# ==============================================================================

def run_module_1_ols_ovb(seed: int = 2026) -> Dict[str, float]:
    """
    Demonstra:
      1. Diferença entre erros-padrão clássicos e robustos de White (HC1) sob
         forte heterocedasticidade condicional.
      2. A identidade algébrica exata do Viés de Variável Omitida (OVB):
           beta_curto - beta_longo == beta_omitida * delta_auxiliar.
    """
    print_header("MÓDULO 1 — MQO, ERROS-PADRÃO DE WHITE (HC1) E VIÉS DE VARIÁVEL OMITIDA (OVB)")
    rng = random.Random(seed)
    n = 600

    # Parâmetros estruturais verdadeiros (Equação de Mincer ampliada)
    beta0_true = 2.00
    beta_educ_true = 0.10   # +10% salário por ano adicional de educação
    beta_exp_true = 0.03    # +3% por ano de experiência
    beta_hab_true = 0.25    # +25% por desvio-padrão de habilidade latente

    X_long: Matrix = []
    X_short: Matrix = []
    y: Vector = []
    hab_vec: Vector = []

    for _ in range(n):
        hab = rng.gauss(0.0, 1.0)
        # Habilidade correlaciona-se positivamente com escolaridade (fonte de OVB!)
        educ = 12.0 + 1.35 * hab + rng.gauss(0.0, 2.0)
        exp = rng.uniform(1.0, 20.0)

        # Heterocedasticidade explícita: variância do erro cresce nos extremos de educ e exp
        sigma_i = 0.12 + 0.065 * abs(educ - 12.0) + 0.018 * exp
        eps = rng.gauss(0.0, sigma_i)

        log_wage = (
            beta0_true
            + beta_educ_true * educ
            + beta_exp_true * exp
            + beta_hab_true * hab
            + eps
        )
        X_long.append([1.0, educ, exp, hab])
        X_short.append([1.0, educ, exp])
        y.append(log_wage)
        hab_vec.append(hab)

    res_long = ols_fit(X_long, y)
    res_short = ols_fit(X_short, y)
    # Regressão auxiliar: Habilidade ~ 1 + Educ + Exp (para a fórmula exata do OVB)
    res_aux = ols_fit(X_short, hab_vec)

    ovb_observed = res_short.beta[1] - res_long.beta[1]
    ovb_formula = res_long.beta[3] * res_aux.beta[1]

    print(f"Amostra: N = {n} | Verdadeiro retorno causal da educação (beta_1) = {beta_educ_true:.4f}")
    print_subheader("1A. Regressão Longa Completa (Controlando Habilidade) — SE Clássico vs. White HC1")
    names_long = ["Intercepto", "Educação (x1)", "Experiência (x2)", "Habilidade (x3)"]
    print(f"{'Variável':<18} {'Verdadeiro':>10} {'MQO Est.':>10} {'SE Cláss.':>10} {'SE HC1':>10} {'t (HC1)':>9} {'p-valor':>9}")
    true_vals = [beta0_true, beta_educ_true, beta_exp_true, beta_hab_true]
    for j, name in enumerate(names_long):
        print(
            f"{name:<18} {true_vals[j]:>10.4f} {res_long.beta[j]:>10.4f} "
            f"{res_long.se_classic[j]:>10.4f} {res_long.se_hc1[j]:>10.4f} "
            f"{res_long.t_hc1[j]:>9.2f} {res_long.p_hc1[j]:>8.4f}{sig_stars(res_long.p_hc1[j])}"
        )
    print(f"R² = {res_long.r2:.4f} | R² Ajustado = {res_long.adj_r2:.4f}")
    ratio_se = res_long.se_hc1[1] / res_long.se_classic[1]
    print(
        f"Diagnóstico de Heterocedasticidade: SE_HC1 / SE_Clássico (Educação) = {ratio_se:.2f}x "
        "(SE clássico subestima a incerteza real!)."
    )

    print_subheader("1B. Demonstração Exata do Viés de Variável Omitida (Omitindo Habilidade)")
    print(f"  Coeficiente Educação na Regressão Curta (viesado): {res_short.beta[1]:>8.5f} (SE HC1: {res_short.se_hc1[1]:.5f})")
    print(f"  Coeficiente Educação na Regressão Longa (limpo):   {res_long.beta[1]:>8.5f} (SE HC1: {res_long.se_hc1[1]:.5f})")
    print(f"  Diferença empírica (beta_curto - beta_longo):      {ovb_observed:>+8.5f}")
    print(
        f"  Fórmula Exata OVB (beta_hab * delta_hab,educ):     {ovb_formula:>+8.5f} "
        f"(= {res_long.beta[3]:.4f} * {res_aux.beta[1]:.4f})"
    )
    print(f"  Discrepância numérica |Observado - Fórmula|:       {abs(ovb_observed - ovb_formula):.2e}")
    pct_over = 100.0 * (res_short.beta[1] - beta_educ_true) / beta_educ_true
    print(
        f"  Conclusão Decisória: Omitir habilidade inflamou o retorno estimado em {pct_over:+.1f}% "
        "frente ao verdadeiro efeito causal!"
    )

    return {
        "beta_educ_long": res_long.beta[1],
        "beta_educ_short": res_short.beta[1],
        "ovb": ovb_observed,
    }


# ==============================================================================
# MODULO 2: DIFERENCAS-EM-DIFERENCAS (DiD) + TESTE DE TENDENCIAS PARALELAS
# ==============================================================================

def run_module_2_did(seed: int = 2027) -> Dict[str, float]:
    """
    Avalia o impacto causal de um programa de crédito subsidiado / isenção
    fiscal corporativa em um painel de N=160 firmas x T=8 trimestres
    (4 pré-tratamento: t=-4..-1; 4 pós-tratamento: t=0..3).
    """
    print_header("MÓDULO 2 — DIFERENÇAS-EM-DIFERENÇAS (DiD) E TESTE DE TENDÊNCIAS PARALELAS")
    rng = random.Random(seed)

    n_firms = 160
    periods = [-4, -3, -2, -1, 0, 1, 2, 3]
    tau_true = 12.0        # Efeito causal verdadeiro (+12 pontos índice de receita)
    selection_bias = 15.0  # Tratadas já nascem estruturalmente maiores em +15 pontos
    macro_shock_post = 6.5 # Choque macro comum positivo no período pós-tratamento

    X_did: Matrix = []
    y_did: Vector = []

    X_pre: Matrix = []
    y_pre: Vector = []

    # Acumuladores para médias de célula e Event Study
    cell_sums: Dict[Tuple[int, int], List[float]] = {
        (0, 0): [], (0, 1): [], (1, 0): [], (1, 1): []
    }
    period_diffs: Dict[int, Tuple[List[float], List[float]]] = {
        t: ([], []) for t in periods
    }

    for i in range(n_firms):
        treated = 1 if i < (n_firms // 2) else 0
        # Efeito fixo idiossincrático da firma (com forte viés de seleção em nível)
        alpha_i = rng.gauss(100.0, 9.0) + selection_bias * treated

        for t in periods:
            post = 1 if t >= 0 else 0
            # Tendência temporal comum + choque macro comum no pós
            time_effect = 1.8 * (t + 4) + macro_shock_post * post
            eps_it = rng.gauss(0.0, 5.5)

            y_it = alpha_i + time_effect + tau_true * (treated * post) + eps_it

            X_did.append([1.0, float(treated), float(post), float(treated * post)])
            y_did.append(y_it)
            cell_sums[(treated, post)].append(y_it)
            period_diffs[t][treated].append(y_it)

            if post == 0:
                # Regressão de teste de tendências paralelas pré-tratamento:
                # Y_it = a + b*G_i + c*t + gamma_pre*(G_i * t) + e_it
                X_pre.append([1.0, float(treated), float(t), float(treated * t)])
                y_pre.append(y_it)

    # 1. Teste de Tendências Paralelas (Pré-tratamento)
    res_pre = ols_fit(X_pre, y_pre)
    gamma_pre = res_pre.beta[3]
    se_pre = res_pre.se_hc1[3]
    p_pre = res_pre.p_hc1[3]

    # 2. Estimadores Ingênuos vs. DiD 2x2
    mean_c_pre = statistics.mean(cell_sums[(0, 0)])
    mean_c_post = statistics.mean(cell_sums[(0, 1)])
    mean_t_pre = statistics.mean(cell_sums[(1, 0)])
    mean_t_post = statistics.mean(cell_sums[(1, 1)])

    naive_cross_section = mean_t_post - mean_c_post
    naive_before_after = mean_t_post - mean_t_pre
    did_manual = (mean_t_post - mean_t_pre) - (mean_c_post - mean_c_pre)

    res_did = ols_fit(X_did, y_did)

    print(
        f"Painel: {n_firms} empresas x {len(periods)} trimestres ({len(y_did)} obs.) | "
        f"Efeito Causal Verdadeiro (tau_0) = +{tau_true:.2f}"
    )
    print_subheader("2A. Diagnóstico Obrigatório — Teste de Tendências Paralelas (t = -4 a -1)")
    print(
        f"  Inclinação diferencial pré-tratamento (G_i * t): {gamma_pre:+.4f} "
        f"(SE HC1 = {se_pre:.4f} | t = {res_pre.t_hc1[3]:+.2f} | p = {p_pre:.4f})"
    )
    status_pt = (
        "VALIDADO (não rejeita H0: tendências pré-tratamento paralelas!)"
        if p_pre >= 0.05
        else "ALERTA (evidência de violação das tendências paralelas!)"
    )
    print(f"  Veredito Estatístico: {status_pt}")

    print_subheader("2B. Tabela 2x2 de Médias e Comparação com Estimadores Ingênuos")
    print(f"  {'Grupo':<16} {'Pré (t<0)':>12} {'Pós (t>=0)':>12} {'Diferença Temporal':>20}")
    print(f"  {'Tratadas (G=1)':<16} {mean_t_pre:>12.2f} {mean_t_post:>12.2f} {mean_t_post - mean_t_pre:>+20.2f}")
    print(f"  {'Controle (G=0)':<16} {mean_c_pre:>12.2f} {mean_c_post:>12.2f} {mean_c_post - mean_c_pre:>+20.2f}")
    print("-" * 64)
    print(f"  1. Ingênuo Transversal (Pós Trat - Pós Ctrl): {naive_cross_section:>+8.2f}  [Viés de Seleção!]")
    print(f"  2. Ingênuo Antes/Depois (Trat Pós - Pré):     {naive_before_after:>+8.2f}  [Choque Macro!]")
    print(
        f"  3. DiD 2x2 (Regressão / Dupla Diferença):     {res_did.beta[3]:>+8.2f}  "
        f"(SE HC1 = {res_did.se_hc1[3]:.2f} | t = {res_did.t_hc1[3]:.2f} | "
        f"p = {res_did.p_hc1[3]:.4f}{sig_stars(res_did.p_hc1[3])})"
    )
    print(f"     Verificação manual 2x2: {did_manual:+.2f} | Verdadeiro tau_0: +{tau_true:.2f}")

    print_subheader("2C. Dinâmica Trimestral (Event Study relativo a t = -1)")
    base_diff = statistics.mean(period_diffs[-1][1]) - statistics.mean(period_diffs[-1][0])
    for t in periods:
        diff_t = (statistics.mean(period_diffs[t][1]) - statistics.mean(period_diffs[t][0])) - base_diff
        phase = "PRÉ " if t < 0 else "PÓS "
        bar_len = int(round(max(min(diff_t, 20.0), -10.0) * 1.5))
        bar = ("+" * bar_len) if bar_len > 0 else ("-" * abs(bar_len))
        print(f"  t = {t:>+2d} ({phase}): delta_hat = {diff_t:>+7.2f}  |{bar}")

    return {
        "tau_did": res_did.beta[3],
        "p_parallel_trends": p_pre,
        "naive_before_after": naive_before_after,
    }


# ==============================================================================
# MODULO 3: DOUBLE / DEBIASED MACHINE LEARNING (DML — CHERNOZHUKOV ET AL.)
# ==============================================================================

def expand_nonlinear_features(x_raw: Sequence[float]) -> Vector:
    """
    Expande 5 covariáveis base em um vetor de 25 features não-lineares:
      - 5 termos lineares (x_j)
      - 5 termos quadráticos (x_j^2)
      - 10 interações pareadas (x_i * x_j, i < j)
      - 5 bases não-lineares suaves (sin(x1), cos(x2), sin(x3), x1^3/3, x2^3/3)
    """
    x1, x2, x3, x4, x5 = x_raw
    feats: Vector = list(x_raw)
    feats.extend([v * v for v in x_raw])
    for i in range(5):
        for j in range(i + 1, 5):
            feats.append(x_raw[i] * x_raw[j])
    feats.extend([
        math.sin(x1),
        math.cos(x2),
        math.sin(x3),
        (x1 ** 3) / 3.0,
        (x2 ** 3) / 3.0,
    ])
    return feats


def fit_standardizer(rows: Matrix) -> Tuple[Vector, Vector]:
    """Calcula média e desvio-padrão por coluna estritamente nos dados de treino."""
    n = len(rows)
    p = len(rows[0])
    means = [sum(rows[i][j] for i in range(n)) / n for j in range(p)]
    stds = []
    for j in range(p):
        var = sum((rows[i][j] - means[j]) ** 2 for i in range(n)) / max(n - 1, 1)
        stds.append(math.sqrt(var) if var > 1e-12 else 1.0)
    return means, stds


def apply_standardizer(rows: Matrix, means: Vector, stds: Vector, add_intercept: bool = True) -> Matrix:
    """Padroniza matriz de features usando estatísticas de treino (sem data leakage)."""
    out: Matrix = []
    for row in rows:
        z = [(val - m) / s for val, m, s in zip(row, means, stds)]
        if add_intercept:
            out.append([1.0] + z)
        else:
            out.append(z)
    return out


def dml_cross_fit_ridge(
    Z_raw: Matrix,
    D: Vector,
    Y: Vector,
    k_folds: int,
    lam: float,
    fold_ids: Sequence[int],
) -> Tuple[float, float, Vector, Vector]:
    """
    Implementa o estimador DML (Modelo Parcialmente Linear — PLM):
      1. Cross-fitting em K folds: treina l_hat(X) = E[Y|X] e m_hat(X) = E[D|X]
         via Ridge nos K-1 folds e prevê fora da amostra no fold k.
      2. Ortogonalização de Neyman: Y_tilde = Y - l_hat(X), D_tilde = D - m_hat(X).
      3. Estimador final: theta_hat = sum(D_tilde * Y_tilde) / sum(D_tilde^2)
         com erro-padrão assintótico robusto de Chernozhukov et al. (2018).
    """
    n = len(Y)
    y_tilde: Vector = [0.0] * n
    d_tilde: Vector = [0.0] * n

    for k in range(k_folds):
        train_idx = [i for i in range(n) if fold_ids[i] != k]
        test_idx = [i for i in range(n) if fold_ids[i] == k]

        Z_tr_raw = [Z_raw[i] for i in train_idx]
        Z_te_raw = [Z_raw[i] for i in test_idx]
        Y_tr = [Y[i] for i in train_idx]
        D_tr = [D[i] for i in train_idx]

        # Padronização estritamente fora da amostra (zero vazamento)
        means, stds = fit_standardizer(Z_tr_raw)
        Z_tr = apply_standardizer(Z_tr_raw, means, stds, add_intercept=True)
        Z_te = apply_standardizer(Z_te_raw, means, stds, add_intercept=True)

        # Dois modelos de nuisance (ML via Ridge de alta dimensão)
        coef_l = ridge_fit(Z_tr, Y_tr, lam=lam, unpenalized_cols=(0,))
        coef_m = ridge_fit(Z_tr, D_tr, lam=lam, unpenalized_cols=(0,))

        y_pred_te = mat_vec_mul(Z_te, coef_l)
        d_pred_te = mat_vec_mul(Z_te, coef_m)

        for local_pos, idx in enumerate(test_idx):
            y_tilde[idx] = Y[idx] - y_pred_te[local_pos]
            d_tilde[idx] = D[idx] - d_pred_te[local_pos]

    num = vec_dot(d_tilde, y_tilde)
    den = vec_dot(d_tilde, d_tilde)
    theta_hat = num / den

    # Erro-padrão assintótico Neyman-ortogonal (Chernozhukov et al., 2018)
    u_hat = [yt - theta_hat * dt for yt, dt in zip(y_tilde, d_tilde)]
    meat = sum((dt * uh) ** 2 for dt, uh in zip(d_tilde, u_hat))
    se_dml = math.sqrt(meat) / den

    return theta_hat, se_dml, y_tilde, d_tilde


def run_module_3_dml(seed: int = 2028) -> Dict[str, float]:
    """
    Demonstra empiricamente por que MQO linear e ML ingênuo (plug-in regularizado)
    são viesados sob confusão não-linear de alta dimensão, e como o DML com
    Ortogonalização de Neyman + Cross-Fitting (K=5) recupera theta_0 = 2.50.
    """
    print_header("MÓDULO 3 — DOUBLE / DEBIASED MACHINE LEARNING (DML) COM CROSS-FITTING (K=5)")
    rng = random.Random(seed)

    n = 800
    k_folds = 5
    theta_true = 2.50

    X_base: Matrix = []
    Z_poly: Matrix = []
    D: Vector = []
    Y: Vector = []

    for _ in range(n):
        x = [rng.gauss(0.0, 1.0) for _ in range(5)]
        x1, x2, x3, x4, x5 = x

        # Funções de confusão fortemente não-lineares compartilhadas por D e Y
        m0_x = (
            1.4 * math.sin(x1)
            + 0.9 * (x2 ** 2)
            - 1.1 * (x1 * x3)
            + 0.7 * x4
            - 0.8 * (x2 * x5)
            + 0.5 * (x3 ** 2)
        )
        g0_x = (
            1.8 * math.sin(x1)
            + 1.3 * (x2 ** 2)
            - 1.5 * (x1 * x3)
            + 0.9 * (x4 ** 2)
            - 1.1 * (x2 * x5)
            + 0.8 * math.cos(x2)
        )

        v_i = rng.gauss(0.0, 1.0)
        u_i = rng.gauss(0.0, 1.2)
        d_i = m0_x + v_i
        y_i = theta_true * d_i + g0_x + u_i

        X_base.append(x)
        Z_poly.append(expand_nonlinear_features(x))
        D.append(d_i)
        Y.append(y_i)

    # 1. MQO Linear Ingênuo: Y ~ 1 + D + x1..x5 (omite termos não-lineares)
    X_ols_lin = [[1.0, D[i]] + X_base[i] for i in range(n)]
    res_ols_lin = ols_fit(X_ols_lin, Y)
    theta_ols = res_ols_lin.beta[1]
    se_ols = res_ols_lin.se_hc1[1]

    # 2. ML Ingênuo (Plug-in Ridge de alta regularização, sem ortogonalização/cross-fitting)
    # Penaliza as 25 features (lam = 150.0) deixando intercepto e D livres -> viés de regularização!
    means_all, stds_all = fit_standardizer(Z_poly)
    Z_all_std = apply_standardizer(Z_poly, means_all, stds_all, add_intercept=False)
    X_plugin = [[1.0, D[i]] + Z_all_std[i] for i in range(n)]
    lam_heavy = 150.0
    beta_plugin = ridge_fit(X_plugin, Y, lam=lam_heavy, unpenalized_cols=(0, 1))
    theta_plugin = beta_plugin[1]

    # Partição determinística em K=5 folds para Cross-Fitting
    indices = list(range(n))
    rng.shuffle(indices)
    fold_ids = [0] * n
    for pos, idx in enumerate(indices):
        fold_ids[idx] = pos % k_folds

    # 3A. DML com a MESMA penalização pesada (lam = 150.0): prova redução do viés de 1ª p/ 2ª ordem
    theta_dml_heavy, se_dml_heavy, _, _ = dml_cross_fit_ridge(
        Z_poly, D, Y, k_folds=k_folds, lam=lam_heavy, fold_ids=fold_ids
    )

    # 3B. DML Completo com seleção de lambda por CV fora da amostra (minimiza MSE de nuisance)
    candidate_lams = [1.0, 5.0, 15.0, 40.0]
    best_lam = candidate_lams[0]
    best_mse = float("inf")
    for lam_c in candidate_lams:
        _, _, yt_c, dt_c = dml_cross_fit_ridge(
            Z_poly, D, Y, k_folds=k_folds, lam=lam_c, fold_ids=fold_ids
        )
        mse_c = (sum(v * v for v in yt_c) + sum(v * v for v in dt_c)) / n
        if mse_c < best_mse:
            best_mse = mse_c
            best_lam = lam_c

    theta_dml, se_dml, _, _ = dml_cross_fit_ridge(
        Z_poly, D, Y, k_folds=k_folds, lam=best_lam, fold_ids=fold_ids
    )
    ci_low = theta_dml - 1.96 * se_dml
    ci_high = theta_dml + 1.96 * se_dml
    in_ci = (ci_low <= theta_true <= ci_high)

    print(
        f"DGP Não-Linear: N = {n} | p = {len(Z_poly[0])} features | K = {k_folds} folds | "
        f"Verdadeiro theta_0 = {theta_true:.4f}"
    )
    print_subheader("Comparativo de Estimadores — O Triunfo da Ortogonalização de Neyman")
    print(f"  {'Método':<42} {'theta_hat':>10} {'Erro (Viés)':>12} {'SE':>9}")
    print("-" * 77)
    print(f"  {'1. MQO Linear Ingênuo (só x1..x5)':<42} {theta_ols:>10.4f} {theta_ols - theta_true:>+12.4f} {se_ols:>9.4f}")
    print(f"  {'2. ML Ingênuo (Plug-in Ridge, lam=150)':<42} {theta_plugin:>10.4f} {theta_plugin - theta_true:>+12.4f} {'(invál.)':>9}")
    print(f"  {'3. DML Neyman+CF (MESMO lam=150)':<42} {theta_dml_heavy:>10.4f} {theta_dml_heavy - theta_true:>+12.4f} {se_dml_heavy:>9.4f}")
    label_dml = f"4. DML Completo (CV lam={best_lam:.1f}, K={k_folds})"
    print(
        f"  {label_dml:<42} "
        f"{theta_dml:>10.4f} {theta_dml - theta_true:>+12.4f} {se_dml:>9.4f}"
    )
    print("-" * 77)
    print(
        f"  IC 95% DML Completo: [{ci_low:.4f}, {ci_high:.4f}] -> "
        f"{'CONTÉM theta_0 = 2.50!' if in_ci else 'Fora do IC'}"
    )
    bias_red = 100.0 * (1.0 - abs(theta_dml - theta_true) / max(abs(theta_ols - theta_true), 1e-9))
    print(
        f"  Leitura Causal: O DML reduziu o viés em {bias_red:.1f}% frente ao MQO linear e "
        "eliminou o viés de regularização do ML plug-in!"
    )

    return {
        "theta_ols": theta_ols,
        "theta_plugin": theta_plugin,
        "theta_dml": theta_dml,
        "se_dml": se_dml,
    }


# ==============================================================================
# MODULO 4: GARCH(1,1) POR MAXIMA VEROSSIMILHANCA (OTIMIZADOR NELDER-MEAD PURO)
# ==============================================================================

def nelder_mead_minimize(
    func: Callable[[Vector], float],
    x0: Vector,
    steps: Vector,
    max_iter: int = 350,
    tol: float = 1e-8,
) -> Tuple[Vector, float]:
    """
    Otimizador Nelder-Mead (Simplex) em Python puro para funções suaves/restritas
    em baixa dimensão (sem dependência de scipy).
    """
    dim = len(x0)
    simplex: List[Vector] = [list(x0)]
    for i in range(dim):
        pt = list(x0)
        pt[i] += steps[i]
        simplex.append(pt)

    fvals = [func(p) for p in simplex]

    for _ in range(max_iter):
        # Ordena vértices pelo valor da função objetivo
        order = sorted(range(dim + 1), key=lambda idx: fvals[idx])
        simplex = [simplex[i] for i in order]
        fvals = [fvals[i] for i in order]

        if (fvals[-1] - fvals[0]) < tol:
            break

        # Centroide dos melhores d pontos (exclui o pior)
        centroid = [
            sum(simplex[i][j] for i in range(dim)) / dim
            for j in range(dim)
        ]
        worst = simplex[-1]

        # Reflexão
        xr = [centroid[j] + 1.0 * (centroid[j] - worst[j]) for j in range(dim)]
        fr = func(xr)

        if fvals[0] <= fr < fvals[-2]:
            simplex[-1], fvals[-1] = xr, fr
            continue

        if fr < fvals[0]:
            # Expansão
            xe = [centroid[j] + 2.0 * (xr[j] - centroid[j]) for j in range(dim)]
            fe = func(xe)
            if fe < fr:
                simplex[-1], fvals[-1] = xe, fe
            else:
                simplex[-1], fvals[-1] = xr, fr
            continue

        # Contração
        if fr < fvals[-1]:
            xc = [centroid[j] + 0.5 * (xr[j] - centroid[j]) for j in range(dim)]
        else:
            xc = [centroid[j] + 0.5 * (worst[j] - centroid[j]) for j in range(dim)]
        fc = func(xc)

        if fc < min(fr, fvals[-1]):
            simplex[-1], fvals[-1] = xc, fc
            continue

        # Encolhimento global em direção ao melhor vértice
        best = simplex[0]
        for i in range(1, dim + 1):
            simplex[i] = [best[j] + 0.5 * (simplex[i][j] - best[j]) for j in range(dim)]
            fvals[i] = func(simplex[i])

    return simplex[0], fvals[0]


def sample_autocorr(series: Sequence[float], lag: int) -> float:
    """Autocorrelação amostral de defasagem `lag`."""
    n = len(series)
    mu = sum(series) / n
    den = sum((x - mu) ** 2 for x in series)
    if den <= 1e-18:
        return 0.0
    num = sum((series[t] - mu) * (series[t - lag] - mu) for t in range(lag, n))
    return num / den


def run_module_4_garch(seed: int = 2029) -> Dict[str, float]:
    """
    Simula 1.000 pregões de retornos financeiros com GARCH(1,1) e estima
    (omega, alpha, beta) por Máxima Verossimilhança Gaussiana (QML).
    """
    print_header("MÓDULO 4 — VOLATILIDADE CONDICIONAL GARCH(1,1) POR MÁXIMA VEROSSIMILHANÇA")
    rng = random.Random(seed)

    T = 1000
    mu_true = 0.0003
    omega_true = 6.0e-6    # Variância incondicional = 6e-6 / 0.03 = 0.0002 -> vol anual ~ 22.45%
    alpha_true = 0.09
    beta_true = 0.88

    # Simulação com burn-in de 100 dias para estabilizar a distribuição estacionária
    burn = 100
    sigma2 = omega_true / (1.0 - alpha_true - beta_true)
    returns: Vector = []
    true_vols: Vector = []

    for t in range(T + burn):
        z_t = rng.gauss(0.0, 1.0)
        eps_t = math.sqrt(sigma2) * z_t
        r_t = mu_true + eps_t
        if t >= burn:
            returns.append(r_t)
            true_vols.append(math.sqrt(sigma2))
        sigma2 = omega_true + alpha_true * (eps_t ** 2) + beta_true * sigma2

    # Centralização dos retornos e estatísticas estilizadas
    r_mean = sum(returns) / T
    eps = [r - r_mean for r in returns]
    eps_sq = [e * e for e in eps]
    sample_var = sum(eps_sq) / T
    kurtosis = (sum(e ** 4 for e in eps) / T) / (sample_var ** 2)
    acf1_r = sample_autocorr(returns, 1)
    acf1_r2 = sample_autocorr(eps_sq, 1)
    acf5_r2 = sample_autocorr(eps_sq, 5)

    # Função de Log-Verossimilhança Negativa com reescalonamento de omega (u0 = omega * 1e5)
    log_2pi = math.log(2.0 * math.pi)

    def neg_loglik_scaled(u: Vector) -> float:
        omega = u[0] * 1e-5
        alpha = u[1]
        beta = u[2]
        if omega <= 1e-10 or alpha <= 1e-4 or beta <= 1e-4 or (alpha + beta) >= 0.9985:
            return 1e12
        h = sample_var
        nll = 0.0
        for e2 in eps_sq:
            if h <= 1e-12:
                return 1e12
            nll += 0.5 * (log_2pi + math.log(h) + e2 / h)
            h = omega + alpha * e2 + beta * h
        return nll

    # Fase 1: Busca em grade estruturada com variance targeting inicial
    best_u = [0.6, 0.08, 0.88]
    best_nll = float("inf")
    for a_grid in [0.04, 0.07, 0.10, 0.14, 0.18]:
        for b_grid in [0.70, 0.78, 0.84, 0.88, 0.91]:
            if a_grid + b_grid >= 0.99:
                continue
            w_init = sample_var * (1.0 - a_grid - b_grid) * 1e5
            cand = [max(w_init, 0.05), a_grid, b_grid]
            val = neg_loglik_scaled(cand)
            if val < best_nll:
                best_nll = val
                best_u = cand

    # Fase 2: Refinamento contínuo via Nelder-Mead puro Python
    opt_u, opt_nll = nelder_mead_minimize(
        neg_loglik_scaled,
        x0=best_u,
        steps=[0.15, 0.02, 0.02],
        max_iter=400,
        tol=1e-9,
    )
    omega_hat = opt_u[0] * 1e-5
    alpha_hat = opt_u[1]
    beta_hat = opt_u[2]
    pers_hat = alpha_hat + beta_hat
    half_life = math.log(0.5) / math.log(pers_hat)

    # Reconstrói série de volatilidade condicional estimada
    h = sample_var
    cond_vols: Vector = []
    for e2 in eps_sq:
        cond_vols.append(math.sqrt(h))
        h = omega_hat + alpha_hat * e2 + beta_hat * h
    h_next_1 = h  # previsão 1 passo à frente (t = T+1)

    uncond_var_true = omega_true / (1.0 - alpha_true - beta_true)
    uncond_var_hat = omega_hat / (1.0 - pers_hat)
    ann_factor = math.sqrt(252.0) * 100.0

    # Previsão multi-horizonte: E_T[sigma^2_{T+h}] = sigma_bar^2 + (a+b)^(h-1)*(h_{T+1} - sigma_bar^2)
    def forecast_ann_vol(horizon: int) -> float:
        var_h = uncond_var_hat + (pers_hat ** (horizon - 1)) * (h_next_1 - uncond_var_hat)
        return math.sqrt(var_h) * ann_factor

    print(f"Amostra: T = {T} pregões | Log-Verossimilhança Máxima = {-opt_nll:,.2f}")
    print_subheader("4A. Fatos Estilizados da Série de Retornos (Diagnóstico ARCH)")
    print(f"  Curtose Amostral: {kurtosis:.2f} (Normal = 3.00 -> caudas pesadas por clustering!)")
    print(f"  ACF(1) dos retornos r_t:        {acf1_r:+.4f} (próximo de zero: média imprevisível)")
    print(f"  ACF(1) dos quadrados r_t²:      {acf1_r2:+.4f} | ACF(5) de r_t²: {acf5_r2:+.4f} (forte clustering!)")

    print_subheader("4B. Parâmetros GARCH(1,1): Verdadeiros vs. Estimados por MLE")
    print(f"  {'Parâmetro':<28} {'Verdadeiro':>14} {'MLE Estimado':>14}")
    print("-" * 60)
    print(f"  {'omega (constante x 1e5)':<28} {omega_true * 1e5:>14.4f} {omega_hat * 1e5:>14.4f}")
    print(f"  {'alpha (choque ARCH)':<28} {alpha_true:>14.4f} {alpha_hat:>14.4f}")
    print(f"  {'beta  (persistência GARCH)':<28} {beta_true:>14.4f} {beta_hat:>14.4f}")
    print(f"  {'Persistência (alpha + beta)':<28} {alpha_true + beta_true:>14.4f} {pers_hat:>14.4f}")
    print(f"  {'Meia-vida de choques (dias)':<28} {math.log(0.5)/math.log(alpha_true+beta_true):>14.1f} {half_life:>14.1f}")
    print(
        f"  {'Vol. Incondicional Anual (%)':<28} "
        f"{math.sqrt(uncond_var_true)*ann_factor:>13.2f}% {math.sqrt(uncond_var_hat)*ann_factor:>13.2f}%"
    )

    print_subheader("4C. Volatilidade Condicional Anualizada e Projeção Dinâmica")
    min_v = min(cond_vols) * ann_factor
    max_v = max(cond_vols) * ann_factor
    cur_v = cond_vols[-1] * ann_factor
    print(f"  Regime Calmo (mín. amostral):   {min_v:>6.2f}% a.a.")
    print(f"  Regime Estresse (máx. amostral):{max_v:>6.2f}% a.a.")
    print(f"  Último Pregão (t = {T}):       {cur_v:>6.2f}% a.a.")
    print(
        f"  Previsão GARCH Anualizada -> h=1 dia: {forecast_ann_vol(1):.2f}% | "
        f"h=5 dias: {forecast_ann_vol(5):.2f}% | h=21 dias: {forecast_ann_vol(21):.2f}% "
        "(reversão à média de longo prazo!)"
    )

    return {
        "omega_hat": omega_hat,
        "alpha_hat": alpha_hat,
        "beta_hat": beta_hat,
        "persistence": pers_hat,
        "ann_vol_uncond": math.sqrt(uncond_var_hat) * ann_factor,
    }


# ==============================================================================
# MODULO 5: VAR(1) MULTIVARIADO + CHOLESKY + FUNCAO IMPULSO-RESPOSTA (IRF)
# ==============================================================================

def run_module_5_var_irf(seed: int = 2030, online_mode: bool = False) -> Dict[str, float]:
    """
    Estima um sistema VAR(1) macroeconômico com 3 variáveis endógenas na
    ordenação recursiva clássica de Sims (1980):
        Y_t = [Hiato do Produto (%), Inflação (% a.a.), Taxa de Juros (% a.a.)]^T
    Computa a Decomposição de Cholesky de Sigma_u e traça a Função Impulso-
    Resposta (IRF) de 12 trimestres a um choque monetário restritivo de +100 bps.
    """
    print_header("MÓDULO 5 — VAR(1) MULTIVARIADO, CHOLESKY E IMPULSO-RESPOSTA (+100 BPS JUROS)")

    # Diagnóstico opcional online (API BCB SGS)
    if online_mode:
        selic_real = fetch_bcb_sgs_series(432, last_n=5)
        ipca_real = fetch_bcb_sgs_series(433, last_n=5)
        if selic_real and ipca_real:
            print(
                f"  [Online BCB/SGS] Última Selic Meta ({selic_real[-1][0]}): {selic_real[-1][1]:.2f}% a.a. | "
                f"Último IPCA mensal ({ipca_real[-1][0]}): {ipca_real[-1][1]:.2f}%"
            )
            print("  [Nota] Usando painel trimestral estrutural calibrado (T=160) para IRF identificável.")
        else:
            print("  [Aviso Online] Sem acesso à API BCB/SGS; ativando fallback offline determinístico.")

    rng = random.Random(seed)
    T = 160
    burn = 60
    var_names = ["Hiato do Produto (%)", "Inflação (% a.a.)", "Taxa de Juros (% a.a.)"]

    # Parâmetros estruturais calibrados (sistema estável com autovalores |lambda| < 1)
    mu_eq = [0.0, 4.5, 9.0]  # Equilíbrio de longo prazo (juro real neutro r* = 4.5%)
    A1_true: Matrix = [
        [0.70, -0.04, -0.28],  # Hiato responde negativamente aos juros defasados
        [0.22,  0.68, -0.06],  # Curva de Phillips: hiato positivo eleva inflação
        [0.18,  0.28,  0.62],  # Regra de Taylor com suavização inercial
    ]
    # c = (I - A1) * mu_eq
    c_true = [
        mu_eq[i] - sum(A1_true[i][j] * mu_eq[j] for j in range(3))
        for i in range(3)
    ]

    # Matriz de impacto contemporâneo triangular inferior B0^{-1} (ordenação Sims)
    B0_inv_true: Matrix = [
        [0.65, 0.00, 0.00],
        [0.15, 0.45, 0.00],
        [0.22, 0.25, 0.55],
    ]

    # Simulação do VAR(1)
    y_cur = list(mu_eq)
    Y_series: Matrix = []
    for t in range(T + burn):
        eps_struct = [rng.gauss(0.0, 1.0) for _ in range(3)]
        u_red = mat_vec_mul(B0_inv_true, eps_struct)
        y_next = [
            c_true[i] + sum(A1_true[i][j] * y_cur[j] for j in range(3)) + u_red[i]
            for i in range(3)
        ]
        y_cur = y_next
        if t >= burn:
            Y_series.append(y_cur)

    # Estimação VAR(1) por MQO equação a equação: Y_t = c + A1 * Y_{t-1} + u_t
    X_var: Matrix = [[1.0] + Y_series[t - 1] for t in range(1, T)]
    n_eff = len(X_var)

    c_hat: Vector = []
    A1_hat: Matrix = []
    U_resids_cols: List[Vector] = []
    r2_eqs: Vector = []

    for eq in range(3):
        y_eq = [Y_series[t][eq] for t in range(1, T)]
        res_eq = ols_fit(X_var, y_eq)
        c_hat.append(res_eq.beta[0])
        A1_hat.append(res_eq.beta[1:])
        U_resids_cols.append(res_eq.resid)
        r2_eqs.append(res_eq.r2)

    # Matriz de covariância residual Sigma_u (com ajuste de graus de liberdade n_eff - 4)
    dof = n_eff - 4
    Sigma_u: Matrix = [[0.0] * 3 for _ in range(3)]
    for i in range(3):
        for j in range(3):
            Sigma_u[i][j] = vec_dot(U_resids_cols[i], U_resids_cols[j]) / dof

    # Decomposição de Cholesky: Sigma_u = P @ P^T
    P_chol = cholesky_decomp(Sigma_u)

    # Choque monetário estrutural padronizado de +100 bps (+1.00 p.p.) nos juros em h=0
    # Na ordenação [Hiato, Inflação, Juros], a 3ª coluna de P é [0, 0, P[2][2]]^T
    shock_1sd = [P_chol[0][2], P_chol[1][2], P_chol[2][2]]
    scale_100bps = 1.0 / P_chol[2][2]
    impact_100bps = [v * scale_100bps for v in shock_1sd]

    horizons = 12
    irf_paths: Matrix = []
    cur_vec = list(impact_100bps)
    for _ in range(horizons + 1):
        irf_paths.append(list(cur_vec))
        cur_vec = mat_vec_mul(A1_hat, cur_vec)

    # Verificação de estabilidade dinâmica (norma de A1^24 -> 0)
    A_pow = [list(row) for row in A1_hat]
    for _ in range(23):
        A_pow = mat_mul(A_pow, A1_hat)
    max_entry_24 = max(abs(A_pow[i][j]) for i in range(3) for j in range(3))

    print(f"Amostra Trimestral: T = {T} trimestres ({n_eff} úteis) | Ordenação Cholesky: Hiato -> Inflação -> Juros")
    print_subheader("5A. Matriz de Coeficientes Estimada A1_hat (MQO Equação a Equação)")
    print(f"  {'Equação':<24} {'Const.':>8} {'Hiato(t-1)':>11} {'Infl.(t-1)':>11} {'Juros(t-1)':>11} {'R²':>8}")
    print("-" * 77)
    for i in range(3):
        print(
            f"  {var_names[i]:<24} {c_hat[i]:>8.3f} {A1_hat[i][0]:>11.3f} "
            f"{A1_hat[i][1]:>11.3f} {A1_hat[i][2]:>11.3f} {r2_eqs[i]:>8.3f}"
        )
    print(f"  Estabilidade do Sistema: max|A1^24| = {max_entry_24:.4e} (< 1e-2 -> VAR estacionário!)")

    print_subheader("5B. Fator de Cholesky Estimado P (B0^{-1}) — Impacto Contemporâneo (1 d.p.)")
    for i in range(3):
        print(f"  {var_names[i]:<24} [ {P_chol[i][0]:>7.3f}   {P_chol[i][1]:>7.3f}   {P_chol[i][2]:>7.3f} ]")
    print(f"  Desvio-padrão do choque monetário estrutural puro: {P_chol[2][2]:.3f} p.p.")

    print_subheader("5C. Função Impulso-Resposta (IRF) — Choque Monetário Restritivo de +100 bps (+1.00 p.p.)")
    print(f"  {'Trimestre (h)':<14} {'Hiato (p.p.)':>13} {'Inflação (p.p.)':>16} {'Juros (p.p.)':>13}  {'Trajetória do Hiato'}")
    print("-" * 82)
    min_gap = 0.0
    min_gap_h = 0
    min_inf = 0.0
    min_inf_h = 0
    for h in range(horizons + 1):
        g_h, pi_h, r_h = irf_paths[h]
        if g_h < min_gap:
            min_gap, min_gap_h = g_h, h
        if pi_h < min_inf:
            min_inf, min_inf_h = pi_h, h
        n_bars = int(round(abs(g_h) * 28))
        bar = ("<" * n_bars) if g_h < -0.005 else (">" * n_bars if g_h > 0.005 else "|")
        print(f"  h = {h:>2d}         {g_h:>+13.3f} {pi_h:>+16.3f} {r_h:>+13.3f}  {bar}")

    print("-" * 82)
    print(
        f"  Pico de Contração do Hiato:  {min_gap:+.3f} p.p. (no trimestre h = {min_gap_h})"
    )
    print(
        f"  Pico de Desinflação:         {min_inf:+.3f} p.p. (no trimestre h = {min_inf_h})"
    )
    print(
        "  Interpretação de Política Monetária: A transmissão ocorre com defasagens "
        "(primeiro desacelera o hiato, depois arrefece a inflação pela Curva de Phillips)."
    )

    return {
        "peak_gap_response": min_gap,
        "peak_gap_quarter": float(min_gap_h),
        "peak_inf_response": min_inf,
        "peak_inf_quarter": float(min_inf_h),
    }


# ==============================================================================
# MODULO 6: PRICING CAUSAL (IV / LERNER) + ANTITRUSTE (GUPPI / OVERCHARGE)
# ==============================================================================

def run_module_6_antitrust_pricing(seed: int = 2031) -> Dict[str, float]:
    """
    Conecta a econometria causal a três mandatos reais de consultoria econômica:
      6A. Pricing Causal: demonstra o viés de simultaneidade do MQO na demanda
          log-log, recupera a elasticidade-preço estrutural via 2SLS/IV com
          choque exógeno de custo e calcula o Preço Ótimo pela Regra de Lerner.
      6B. Fusões Horizontais (CADE / DOJ-FTC): calcula HHI, Delta HHI, Razões
          de Desvio, GUPPI, UPP líquido e eficiência mínima compensatória.
      6C. Danos de Cartel (Overcharge): estima via DiD em painel regional com
          controles de custo o sobrepreço percentual exato (e^{delta} - 1) e o
          dano indenizável total com intervalo de confiança de 95%.
    """
    print_header("MÓDULO 6 — CONSULTORIA ECONÔMICA: PRICING CAUSAL (IV/LERNER), GUPPI E DANOS DE CARTEL")
    rng = random.Random(seed)

    # --------------------------------------------------------------------------
    # 6A. PRICING CAUSAL: MQO VIESADO vs. 2SLS/IV + REGRA DE LERNER
    # --------------------------------------------------------------------------
    n_mkts = 800
    eps_true = -2.20        # Elasticidade-preço verdadeira (demanda elástica)
    income_elast = 0.85     # Elasticidade-renda
    mc_unit = 60.0          # Custo marginal unitário (R$)

    X_dem: Matrix = []      # [1, ln_P, ln_Y]
    Z_iv: Matrix = []       # [1, Z_cost, ln_Y]
    y_ln_q: Vector = []

    for _ in range(n_mkts):
        ln_y = rng.gauss(4.0, 0.35)
        # Instrumento exógeno: choque internacional de resina/frete (afeta preço, não demanda)
        z_cost = rng.gauss(0.0, 0.22)
        # Choque não-observado de demanda (ex.: onda de calor / sazonalidade local)
        u_dem = rng.gauss(0.0, 0.30)
        v_sup = rng.gauss(0.0, 0.06)

        # Equação de Preço (Oferta): empresa sobe preço quando choque de demanda u_dem > 0!
        ln_p = 4.30 + 0.85 * z_cost + 0.15 * ln_y + 0.90 * u_dem + v_sup
        # Equação Estrutural de Demanda:
        ln_q = 15.20 + eps_true * ln_p + income_elast * ln_y + 1.45 * u_dem + rng.gauss(0.0, 0.08)

        X_dem.append([1.0, ln_p, ln_y])
        Z_iv.append([1.0, z_cost, ln_y])
        y_ln_q.append(ln_q)

    res_ols_p = ols_fit(X_dem, y_ln_q)
    res_iv_p = tsls_fit(X_dem, Z_iv, y_ln_q, endog_col=1, excl_instr_col=1)

    eps_ols = res_ols_p.beta[1]
    eps_iv = res_iv_p.beta[1]
    se_iv = res_iv_p.se_hc1[1]

    # Regra de Lerner: P* = MC / (1 + 1 / eps) para |eps| > 1
    p_opt_true = mc_unit / (1.0 + 1.0 / eps_true)
    p_opt_iv = mc_unit / (1.0 + 1.0 / eps_iv)
    p_opt_ols = mc_unit / (1.0 + 1.0 / eps_ols) if eps_ols < -1.05 else float("inf")

    # Simulação de lucro econômico relativo (Q(P) = A * P^{eps_true}, A normalizado para 100.000 unidades em P*_true)
    q_base_scale = 100_000.0 / (p_opt_true ** eps_true)

    def profit_at_price(price: float) -> float:
        q = q_base_scale * (price ** eps_true)
        return (price - mc_unit) * q

    prof_true = profit_at_price(p_opt_true)
    prof_iv = profit_at_price(p_opt_iv)
    prof_ols = profit_at_price(p_opt_ols) if math.isfinite(p_opt_ols) else 0.0
    loss_ols_pct = 100.0 * (prof_ols - prof_true) / prof_true
    loss_iv_pct = 100.0 * (prof_iv - prof_true) / prof_true

    print_subheader("6A. Precificação Causal — Viés de Simultaneidade (MQO) vs. 2SLS/IV + Regra de Lerner")
    print(f"  Amostra: N = {n_mkts} mercados | Custo Marginal (MC) = R$ {mc_unit:.2f} | Elasticidade Real = {eps_true:.2f}")
    print(
        f"  Força do Instrumento (1º Estágio): F clássico = {res_iv_p.first_stage_f_classic:.1f} | "
        f"F robusto = {res_iv_p.first_stage_f_robust:.1f} (>> 104.7, padrão Lee et al. 2022!)"
    )
    print(f"  {'Estimador':<28} {'Elasticidade':>13} {'SE (HC1)':>10} {'Preço Ótimo':>14} {'Lucro Relat.':>14}")
    print("-" * 82)
    print(
        f"  {'Verdadeiro (Benchmark)':<28} {eps_true:>13.3f} {'---':>10} "
        f"{'R$ ' + f'{p_opt_true:7.2f}':>14} {'100.00%':>14}"
    )
    ols_p_str = f"R$ {p_opt_ols:7.2f}" if math.isfinite(p_opt_ols) else "INFINITO (!)"
    print(
        f"  {'1. MQO Ingênuo (Viesado)':<28} {eps_ols:>13.3f} {res_ols_p.se_hc1[1]:>10.3f} "
        f"{ols_p_str:>14} {100.0 + loss_ols_pct:>13.2f}%"
    )
    print(
        f"  {'2. 2SLS / IV (Choque Custo)':<28} {eps_iv:>13.3f} {se_iv:>10.3f} "
        f"{'R$ ' + f'{p_opt_iv:7.2f}':>14} {100.0 + loss_iv_pct:>13.2f}%"
    )
    print("-" * 82)
    print(
        f"  Impacto Executivo: Precificar pelo MQO destruiria {abs(loss_ols_pct):.1f}% do lucro ótimo "
        f"(R$ {(prof_true - prof_ols)/1e6:.2f} mi/ano por 100k unid.), enquanto 2SLS/IV atinge "
        f"{100.0 + loss_iv_pct:.2f}% do ótimo teórico!"
    )

    # --------------------------------------------------------------------------
    # 6B. ANTITRUSTE: FUSÃO HORIZONTAL — HHI, DELTA HHI, GUPPI E UPP
    # --------------------------------------------------------------------------
    shares_pct = [28.0, 22.0, 20.0, 18.0, 12.0]  # 5 concorrentes no mercado relevante
    s1, s2 = shares_pct[0] / 100.0, shares_pct[1] / 100.0
    hhi_pre = sum(s * s for s in shares_pct)
    delta_hhi = 2.0 * shares_pct[0] * shares_pct[1]
    hhi_post = hhi_pre + delta_hhi

    p1, c1 = 100.0, 60.0   # Firma 1: margem m1 = 40%
    p2, c2 = 105.0, 58.8   # Firma 2: margem m2 = 44%
    m1 = (p1 - c1) / p1
    m2 = (p2 - c2) / p2

    # Razões de desvio proporcionais às quotas (benchmark logit / CADE)
    d12 = s2 / (1.0 - s1)
    d21 = s1 / (1.0 - s2)

    guppi_12 = d12 * m2 * (p2 / p1)
    guppi_21 = d21 * m1 * (p1 / p2)

    eff_claimed = 0.08  # Eficiência marginal alegada pelas requerentes (8% sobre C1)
    upp_1_brl = d12 * (p2 - c2) - eff_claimed * c1
    upp_1_pct = upp_1_brl / p1
    eff_required_1 = (d12 * (p2 - c2)) / c1

    print_subheader("6B. Economia Antitruste — Triagem de Fusão Horizontal (CADE / DOJ-FTC 2023)")
    print(f"  Quotas pré-fusão: {shares_pct} -> Fusão Firma 1 ({shares_pct[0]:.0f}%) + Firma 2 ({shares_pct[1]:.0f}%) = {shares_pct[0]+shares_pct[1]:.0f}%")
    print(f"  HHI Pré-Fusão: {hhi_pre:,.0f} pts | Delta HHI: +{delta_hhi:,.0f} pts | HHI Pós-Fusão: {hhi_post:,.0f} pts")
    print("  Alerta Regulatório: VIOLA presunção estrutural (HHI > 1.800 e Delta HHI > 100 no DOJ/FTC 2023 e Guia H CADE).")
    print(f"  Razões de Desvio (Proporcionais): D_12 = {100*d12:.2f}% | D_21 = {100*d21:.2f}%")
    print(f"  GUPPI_12 = {100*guppi_12:.2f}% | GUPPI_21 = {100*guppi_21:.2f}%  (zona crítica > 5%–10%!)")
    print(
        f"  UPP Líquido (com eficiência alegada E1 = {100*eff_claimed:.0f}%): "
        f"+R$ {upp_1_brl:.2f}/unid. ({100*upp_1_pct:+.2f}% sobre P1)"
    )
    print(
        f"  Eficiência Marginal Mínima p/ Neutralizar Pressão Altista (UPP=0): "
        f"E1* = {100*eff_required_1:.2f}% (difícil comprovação -> alto risco de desinvestimento/remédio estrutural)."
    )

    # --------------------------------------------------------------------------
    # 6C. CÁLCULO ECONOMÉTRICO DE SOBREPREÇO (OVERCHARGE) DE CARTEL VIA DiD
    # --------------------------------------------------------------------------
    n_regions = 12       # 4 regiões cartelizadas (0..3) vs. 8 regiões competitivas (4..11)
    n_cartel_reg = 4
    n_months = 48        # t=0..11 (Pré), t=12..35 (Durante cartel), t=36..47 (Pós-desmantelamento)
    overcharge_true = 0.18
    delta_true = math.log(1.0 + overcharge_true)  # ~0.16551
    gamma_cost = 0.65
    billed_revenue_brl_m = 1200.0  # Faturamento sob cartel: R$ 1,20 bilhão nos 24 meses

    # Efeitos fixos regionais + choques comuns mensais de inflação/demanda
    alpha_reg = [rng.gauss(0.0, 0.08) + (0.04 if r < n_cartel_reg else 0.0) for r in range(n_regions)]
    macro_month = [0.004 * t + rng.gauss(0.0, 0.015) for t in range(n_months)]

    # Regressão DiD completa com dummies de região (r=1..11), período (Durante, Pós),
    # custo de insumo (ln_C), tendência temporal e interações Cartel*Durante e Cartel*Pós
    X_cartel: Matrix = []
    y_ln_p_cartel: Vector = []

    for r in range(n_regions):
        is_cartel = 1.0 if r < n_cartel_reg else 0.0
        for t in range(n_months):
            during = 1.0 if 12 <= t <= 35 else 0.0
            after = 1.0 if t >= 36 else 0.0
            ln_cost = 3.80 + 0.005 * t + 0.06 * math.sin(t / 4.0) + rng.gauss(0.0, 0.04)
            eps_rt = rng.gauss(0.0, 0.025)

            ln_p = (
                2.10
                + alpha_reg[r]
                + macro_month[t]
                + gamma_cost * ln_cost
                + delta_true * (is_cartel * during)
                + 0.005 * (is_cartel * after)  # leve resíduo pós-cartel (~0.5%)
                + eps_rt
            )

            # Colunas: [1, ln_cost, t, during, after, Cartel*During, Cartel*After, dummies r=1..11]
            reg_dummies = [1.0 if r == j else 0.0 for j in range(1, n_regions)]
            X_cartel.append(
                [1.0, ln_cost, float(t), during, after, is_cartel * during, is_cartel * after]
                + reg_dummies
            )
            y_ln_p_cartel.append(ln_p)

    res_cartel = ols_fit(X_cartel, y_ln_p_cartel)
    delta_hat = res_cartel.beta[5]
    se_delta = res_cartel.se_hc1[5]
    delta_post_hat = res_cartel.beta[6]
    p_post = res_cartel.p_hc1[6]
    gamma_hat = res_cartel.beta[1]

    # Conversão exata de coeficiente log-linear para sobrepreço e dano indenizável
    ov_butfor = math.exp(delta_hat) - 1.0
    ov_butfor_lo = math.exp(delta_hat - 1.96 * se_delta) - 1.0
    ov_butfor_hi = math.exp(delta_hat + 1.96 * se_delta) - 1.0

    # Fração do valor faturado correspondente ao sobrepreço: (P_cartel - P_butfor) / P_cartel = 1 - exp(-delta)
    frac_billed = 1.0 - math.exp(-delta_hat)
    frac_billed_lo = 1.0 - math.exp(-(delta_hat - 1.96 * se_delta))
    frac_billed_hi = 1.0 - math.exp(-(delta_hat + 1.96 * se_delta))

    damages_m = billed_revenue_brl_m * frac_billed
    damages_lo_m = billed_revenue_brl_m * frac_billed_lo
    damages_hi_m = billed_revenue_brl_m * frac_billed_hi

    print_subheader("6C. Cálculo Econométrico de Sobrepreço (Overcharge) de Cartel via DiD (CADE/Perícia)")
    print(
        f"  Painel: {n_regions} regiões (4 cartel vs. 8 controle) x {n_months} meses ({len(y_ln_p_cartel)} obs.) | "
        f"R² = {res_cartel.r2:.4f}"
    )
    print(f"  Repasse de Custo Estimado (gamma_hat): {gamma_hat:.3f} (verdadeiro: {gamma_cost:.2f})")
    print(
        f"  Coeficiente Cartel x Durante (delta_hat): {delta_hat:+.4f} "
        f"(SE HC1 = {se_delta:.4f} | t = {res_cartel.t_hc1[5]:.2f} | p < 0.0001***)"
    )
    print(
        f"  Coeficiente Cartel x Pós-Operação:        {delta_post_hat:+.4f} "
        f"(p = {p_post:.4f} -> retorno ao equilíbrio competitivo!)"
    )
    print(
        f"  Sobrepreço sobre Preço Contrafactual (e^delta - 1): +{100*ov_butfor:.2f}% "
        f"[IC 95%: +{100*ov_butfor_lo:.2f}% a +{100*ov_butfor_hi:.2f}%] (verdadeiro: +{100*overcharge_true:.1f}%)"
    )
    print(
        f"  Fração Indevida do Faturamento (1 - e^-delta):      {100*frac_billed:.2f}% "
        f"[IC 95%: {100*frac_billed_lo:.2f}% a {100*frac_billed_hi:.2f}%]"
    )
    print(
        f"  Dano Indenizável (sobre R$ {billed_revenue_brl_m:,.1f} mi faturados): "
        f"R$ {damages_m:,.1f} mi [IC 95%: R$ {damages_lo_m:,.1f} mi a R$ {damages_hi_m:,.1f} mi]"
    )

    return {
        "eps_ols": eps_ols,
        "eps_iv": eps_iv,
        "first_stage_f": res_iv_p.first_stage_f_robust,
        "p_opt_iv": p_opt_iv,
        "hhi_post": hhi_post,
        "delta_hhi": delta_hhi,
        "guppi_12_pct": 100.0 * guppi_12,
        "overcharge_pct": 100.0 * ov_butfor,
        "damages_brl_m": damages_m,
    }


# ==============================================================================
# ORQUESTRADOR PRINCIPAL
# ==============================================================================

def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description=(
            "Capítulo 7 — Laboratório Econométrico Integrado "
            "(MQO HC1 + OVB, DiD, DML Cross-Fitting, GARCH(1,1) MLE, VAR(1) IRF e Antitruste/Pricing Causal)."
        )
    )
    parser.add_argument(
        "--online",
        action="store_true",
        help="Tenta consultar séries públicas do Banco Central (SGS) com fallback offline.",
    )
    parser.add_argument(
        "--seed",
        type=int,
        default=2026,
        help="Semente base determinística para reprodutibilidade (padrão: 2026).",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    print("=" * 82)
    print("A BÍBLIA INTEGRADA DA ECONOMIA, FINANÇAS E INTELIGÊNCIA DECISÓRIA")
    print("CAPÍTULO 7 — LABORATÓRIO ECONOMÉTRICO: MQO, DiD, DML, GARCH, VAR E ANTITRUSTE/PRICING")
    print("=" * 82)
    print(
        f"Modo: {'ONLINE (com fallback offline)' if args.online else 'OFFLINE DETERMINÍSTICO'} | "
        f"Seed base: {args.seed} | Motor Álgebra Linear: Python Puro (NumPy detectado: {HAS_NUMPY})"
    )

    m1 = run_module_1_ols_ovb(seed=args.seed)
    m2 = run_module_2_did(seed=args.seed + 1)
    m3 = run_module_3_dml(seed=args.seed + 2)
    m4 = run_module_4_garch(seed=args.seed + 3)
    m5 = run_module_5_var_irf(seed=args.seed + 4, online_mode=args.online)
    m6 = run_module_6_antitrust_pricing(seed=args.seed + 5)

    print_header("SÍNTESE EXECUTIVA INTEGRADA — PAINEL DE DECISÃO ECONOMÉTRICA")
    print(
        f"  1. MQO + OVB:    Retorno limpo = {m1['beta_educ_long']:.4f} vs. Curto viesado = "
        f"{m1['beta_educ_short']:.4f} (OVB = {m1['ovb']:+.4f})"
    )
    print(
        f"  2. DiD Causal:   Efeito = {m2['tau_did']:+.2f} (verdadeiro +12.00) | "
        f"p-valor pré-tendências = {m2['p_parallel_trends']:.3f} | "
        f"Ingênuo antes/depois = {m2['naive_before_after']:+.2f}"
    )
    print(
        f"  3. DML (K=5):    theta_DML = {m3['theta_dml']:.4f} (SE = {m3['se_dml']:.4f}; verdadeiro 2.5000) "
        f"vs. MQO = {m3['theta_ols']:.4f} | Plug-in ML = {m3['theta_plugin']:.4f}"
    )
    print(
        f"  4. GARCH(1,1):   alpha = {m4['alpha_hat']:.4f}, beta = {m4['beta_hat']:.4f} "
        f"(persistência = {m4['persistence']:.4f}) | Vol. LP = {m4['ann_vol_uncond']:.2f}% a.a."
    )
    print(
        f"  5. VAR(1) IRF:   Choque +100 bps juros -> Pico Hiato = {m5['peak_gap_response']:+.3f} p.p. "
        f"(h={int(m5['peak_gap_quarter'])}) | Pico Inflação = {m5['peak_inf_response']:+.3f} p.p. "
        f"(h={int(m5['peak_inf_quarter'])})"
    )
    print(
        f"  6. Consultoria:  IV elast. = {m6['eps_iv']:.2f} (MQO={m6['eps_ols']:.2f}, F={m6['first_stage_f']:.0f}) -> "
        f"P* = R$ {m6['p_opt_iv']:.2f} | GUPPI_12 = {m6['guppi_12_pct']:.1f}% | "
        f"Overcharge = +{m6['overcharge_pct']:.1f}% (Dano = R$ {m6['damages_brl_m']:.1f} mi)"
    )
    print("=" * 82)
    print("Execução concluída com sucesso.")


if __name__ == "__main__":
    main()
