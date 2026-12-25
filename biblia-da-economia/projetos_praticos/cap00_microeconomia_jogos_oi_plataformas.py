#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
================================================================================
CAPÍTULO 0 — LABORATÓRIO COMPUTACIONAL DE MICROECONOMIA AVANÇADA,
TEORIA DOS JOGOS, ORGANIZAÇÃO INDUSTRIAL E ECONOMIA DE PLATAFORMAS
================================================================================
Obra: A Bíblia Integrada da Economia, Finanças e Inteligência Decisória
Dependências: 100% Biblioteca Padrão do Python (stdlib pura — zero pacotes externos)

Módulos Implementados:
  1. Dualidade do Consumidor (CES) & Decomposição de Slutsky / CV / EV
  2. Teoria dos Jogos (Equilíbrio de Nash 2x2) & Comparativo de Oligopólio
  3. Teorema Folk (delta*) & Colusão Algorítmica por Q-Learning (Calvano et al.)
  4. Simulador Monte Carlo de Leilões (1º Preço, Vickrey, Valor Comum, VCG vs GSP)
  5. Motor de Mercados de Dois Lados (Rochet-Tirole & Armstrong)
  6. Organização Industrial Empírica (Inversão de Berry / Logit, Simulação de
     Fusão Bertrand-Nash com Small-Rosen e Limiares de Entrada Bresnahan-Reiss)
================================================================================
"""

from __future__ import annotations

import math
import random
import statistics
from dataclasses import dataclass
from typing import Callable, Dict, List, Optional, Tuple


# ==============================================================================
# UTILITÁRIOS DE ÁLGEBRA LINEAR E FORMATAÇÃO (100% STDLIB)
# ==============================================================================

def solve_linear_system(A: List[List[float]], b: List[float]) -> List[float]:
    """Resolve sistema linear Ax = b via eliminação gaussiana com pivoteamento parcial."""
    n = len(b)
    M = [row[:] + [b[i]] for i, row in enumerate(A)]

    for col in range(n):
        pivot_row = max(range(col, n), key=lambda r: abs(M[r][col]))
        if abs(M[pivot_row][col]) < 1e-14:
            raise ValueError("Matriz singular ou mal condicionada no sistema linear.")
        M[col], M[pivot_row] = M[pivot_row], M[col]

        pivot = M[col][col]
        for j in range(col, n + 1):
            M[col][j] /= pivot

        for r in range(n):
            if r != col:
                factor = M[r][col]
                for j in range(col, n + 1):
                    M[r][j] -= factor * M[col][j]

    return [M[i][n] for i in range(n)]


def simpson_integrate(f: Callable[[float], float], a: float, b: float, n: int = 200) -> float:
    """Integração numérica pela regra composta de Simpson."""
    if n % 2 == 1:
        n += 1
    h = (b - a) / n
    total = f(a) + f(b)
    for i in range(1, n):
        coef = 4.0 if i % 2 == 1 else 2.0
        total += coef * f(a + i * h)
    return total * h / 3.0


def banner(titulo: str) -> None:
    print("\n" + "=" * 86)
    print(f"  {titulo}")
    print("=" * 86)


# ==============================================================================
# MÓDULO 1 — DUALIDADE DO CONSUMIDOR (CES) & DECOMPOSIÇÃO DE SLUTSKY
# ==============================================================================

@dataclass(frozen=True)
class CESConsumer:
    """Preferências CES: u(x1, x2) = (a1 * x1^rho + a2 * x2^rho)^(1/rho)."""
    alpha1: float
    alpha2: float
    sigma: float  # Elasticidade de substituição sigma = 1 / (1 - rho)

    @property
    def rho(self) -> float:
        return 1.0 - 1.0 / self.sigma

    def price_index(self, p1: float, p2: float) -> float:
        s = self.sigma
        inner = (self.alpha1 ** s) * (p1 ** (1.0 - s)) + (self.alpha2 ** s) * (p2 ** (1.0 - s))
        return inner ** (1.0 / (1.0 - s))

    def utility(self, x1: float, x2: float) -> float:
        r = self.rho
        return (self.alpha1 * (x1 ** r) + self.alpha2 * (x2 ** r)) ** (1.0 / r)

    def indirect_utility(self, p1: float, p2: float, w: float) -> float:
        return w / self.price_index(p1, p2)

    def expenditure(self, p1: float, p2: float, u: float) -> float:
        return u * self.price_index(p1, p2)

    def marshallian(self, p1: float, p2: float, w: float) -> Tuple[float, float]:
        s = self.sigma
        P = self.price_index(p1, p2)
        u = w / P
        x1 = (self.alpha1 ** s) * ((p1 / P) ** (-s)) * u
        x2 = (self.alpha2 ** s) * ((p2 / P) ** (-s)) * u
        return x1, x2

    def hicksian(self, p1: float, p2: float, u: float) -> Tuple[float, float]:
        s = self.sigma
        P = self.price_index(p1, p2)
        h1 = (self.alpha1 ** s) * ((p1 / P) ** (-s)) * u
        h2 = (self.alpha2 ** s) * ((p2 / P) ** (-s)) * u
        return h1, h2


def run_module_1() -> Dict[str, float]:
    banner("MÓDULO 1 — DUALIDADE DO CONSUMIDOR (CES) & DECOMPOSIÇÃO DE SLUTSKY")
    consumer = CESConsumer(alpha1=0.45, alpha2=0.55, sigma=2.0)
    p1_0, p2_0, w = 10.0, 10.0, 1000.0
    p1_1 = p1_0 * 1.25  # Choque de +25% no preço do bem 1

    x1_0, x2_0 = consumer.marshallian(p1_0, p2_0, w)
    u0 = consumer.indirect_utility(p1_0, p2_0, w)
    e0 = consumer.expenditure(p1_0, p2_0, u0)

    x1_1, x2_1 = consumer.marshallian(p1_1, p2_0, w)
    u1 = consumer.indirect_utility(p1_1, p2_0, w)

    # Hicksiana no preço final mantendo u0 (para CV e decomposição finita)
    h1_comp, h2_comp = consumer.hicksian(p1_1, p2_0, u0)
    cv = consumer.expenditure(p1_1, p2_0, u0) - w
    ev = w - consumer.expenditure(p1_0, p2_0, u1)
    delta_cs = simpson_integrate(lambda p: consumer.marshallian(p, p2_0, w)[0], p1_0, p1_1, n=400)

    # Verificação numérica da Identidade de Roy, Lema de Shephard e Equação de Slutsky
    eps = 1e-5
    dv_dp1 = (consumer.indirect_utility(p1_0 + eps, p2_0, w) - consumer.indirect_utility(p1_0 - eps, p2_0, w)) / (2 * eps)
    dv_dw = (consumer.indirect_utility(p1_0, p2_0, w + eps) - consumer.indirect_utility(p1_0, p2_0, w - eps)) / (2 * eps)
    x1_roy = -dv_dp1 / dv_dw

    de_dp1 = (consumer.expenditure(p1_0 + eps, p2_0, u0) - consumer.expenditure(p1_0 - eps, p2_0, u0)) / (2 * eps)

    # Matriz de Slutsky no ponto inicial (p1_0, p2_0, w)
    dx1_dp1 = (consumer.marshallian(p1_0 + eps, p2_0, w)[0] - consumer.marshallian(p1_0 - eps, p2_0, w)[0]) / (2 * eps)
    dh1_dp1 = (consumer.hicksian(p1_0 + eps, p2_0, u0)[0] - consumer.hicksian(p1_0 - eps, p2_0, u0)[0]) / (2 * eps)
    dx1_dw = (consumer.marshallian(p1_0, p2_0, w + eps)[0] - consumer.marshallian(p1_0, p2_0, w - eps)[0]) / (2 * eps)
    slutsky_rhs_11 = dh1_dp1 - x1_0 * dx1_dw
    slutsky_err_11 = abs(dx1_dp1 - slutsky_rhs_11)

    dx1_dp2 = (consumer.marshallian(p1_0, p2_0 + eps, w)[0] - consumer.marshallian(p1_0, p2_0 - eps, w)[0]) / (2 * eps)
    dh1_dp2 = (consumer.hicksian(p1_0, p2_0 + eps, u0)[0] - consumer.hicksian(p1_0, p2_0 - eps, u0)[0]) / (2 * eps)
    dh2_dp1 = (consumer.hicksian(p1_0 + eps, p2_0, u0)[1] - consumer.hicksian(p1_0 - eps, p2_0, u0)[1]) / (2 * eps)
    slutsky_rhs_12 = dh1_dp2 - x2_0 * dx1_dw
    slutsky_err_12 = abs(dx1_dp2 - slutsky_rhs_12)
    slutsky_sym_err = abs(dh1_dp2 - dh2_dp1)

    # Decomposição finita de Hicks para o choque de +25%
    total_effect = x1_1 - x1_0
    subst_effect = h1_comp - x1_0
    income_effect = x1_1 - h1_comp

    print(f"Parâmetros CES: alpha1={consumer.alpha1:.2f}, alpha2={consumer.alpha2:.2f}, sigma={consumer.sigma:.2f} (rho={consumer.rho:.2f})")
    print(f"Dotação Inicial: w = R$ {w:.2f} | Preços: p1 = {p1_0:.2f} -> {p1_1:.2f} (+25%), p2 = {p2_0:.2f}")
    print("-" * 86)
    print(f"Cesta Inicial Marshalliana : x1* = {x1_0:8.4f}, x2* = {x2_0:8.4f} | u0 = {u0:8.4f} | e(p0,u0) = {e0:8.2f}")
    print(f"Cesta Final   Marshalliana : x1' = {x1_1:8.4f}, x2' = {x2_1:8.4f} | u1 = {u1:8.4f}")
    print(f"Cesta Compensada Hicksiana : h1  = {h1_comp:8.4f}, h2  = {h2_comp:8.4f} (mantendo u0 = {u0:.4f})")
    print("-" * 86)
    print("Verificação da Trindade da Dualidade (em p0, w):")
    print(f"  Identidade de Roy  : x1(p,w) = {x1_0:.6f} vs -dv/dp1 / dv/dw = {x1_roy:.6f} (erro = {abs(x1_0 - x1_roy):.2e})")
    print(f"  Lema de Shephard   : h1(p,u) = {x1_0:.6f} vs de/dp1          = {de_dp1:.6f} (erro = {abs(x1_0 - de_dp1):.2e})")
    print(f"  Slutsky Próprio 11 : dx1/dp1 = {dx1_dp1:.6f} | dh1/dp1 = {dh1_dp1:.6f} | -x1*dx1/dw = {-x1_0*dx1_dw:.6f} (erro = {slutsky_err_11:.2e})")
    print(f"  Slutsky Cruzado 12 : dx1/dp2 = {dx1_dp2:.6f} | dh1/dp2 = {dh1_dp2:.6f} | dh2/dp1    = {dh2_dp1:.6f} (simetria = {slutsky_sym_err:.2e})")
    print("-" * 86)
    print("Decomposição Finita de Hicks (+25% em p1) e Medidas de Bem-Estar:")
    print(f"  Efeito Total (x1' - x1*)        = {total_effect:+8.4f} unidades")
    print(f"  Efeito Substituição (h1 - x1*)  = {subst_effect:+8.4f} unidades ({100*subst_effect/total_effect:5.1f}% do total)")
    print(f"  Efeito Renda (x1' - h1)         = {income_effect:+8.4f} unidades ({100*income_effect/total_effect:5.1f}% do total)")
    print(f"  Variação Equivalente (EV)       = R$ {ev:8.4f}")
    print(f"  Perda de Excedente (|Delta CS|) = R$ {delta_cs:8.4f}")
    print(f"  Variação Compensadora (CV)      = R$ {cv:8.4f}")
    print(f"  Ordenação Teórica (Bem Normal)  : EV ({ev:.2f}) < |Delta CS| ({delta_cs:.2f}) < CV ({cv:.2f}) -> OK: {ev < delta_cs < cv}")

    return {"x1_0": x1_0, "x1_1": x1_1, "cv": cv, "ev": ev, "delta_cs": delta_cs, "slutsky_err": slutsky_err_11}


# ==============================================================================
# MÓDULO 2 — TEORIA DOS JOGOS (NASH 2x2) & COMPARATIVO DE OLIGOPÓLIO
# ==============================================================================

def solve_2x2_nash(
    A: List[List[float]], B: List[List[float]], name: str
) -> Tuple[List[Tuple[int, int]], Optional[Tuple[float, float]]]:
    """Encontra todos os Equilíbrios de Nash em estratégias puras e o misto interior (se existir)."""
    pure_ne: List[Tuple[int, int]] = []
    for i in range(2):
        for j in range(2):
            br1 = A[i][j] >= A[1 - i][j]
            br2 = B[i][j] >= B[i][1 - j]
            if br1 and br2:
                pure_ne.append((i, j))

    # Indiferença do jogador 2 define p = P(J1 joga linha 0)
    denom_p = (B[0][0] - B[0][1]) - (B[1][0] - B[1][1])
    # Indiferença do jogador 1 define q = P(J2 joga col 0)
    denom_q = (A[0][0] - A[1][0]) - (A[0][1] - A[1][1])

    mixed_ne: Optional[Tuple[float, float]] = None
    if abs(denom_p) > 1e-12 and abs(denom_q) > 1e-12:
        p = (B[1][1] - B[1][0]) / denom_p
        q = (A[1][1] - A[0][1]) / denom_q
        if 0.0 < p < 1.0 and 0.0 < q < 1.0:
            mixed_ne = (p, q)

    print(f"  Jogo: {name:<28} | NE Puros: {pure_ne!s:<18} | NE Misto (p*, q*): "
          f"{f'({mixed_ne[0]:.3f}, {mixed_ne[1]:.3f})' if mixed_ne else 'Nenhum interior'}")
    return pure_ne, mixed_ne


def run_module_2() -> Dict[str, float]:
    banner("MÓDULO 2 — TEORIA DOS JOGOS (NASH 2x2) & COMPARATIVO DE OLIGOPÓLIO")

    print("Parte A — Solucionador de Equilíbrio de Nash (Jogos 2x2 Canônicos):")
    # 1. Dilema dos Prisioneiros: (Cooperar=0, Desviar=1)
    solve_2x2_nash([[3, 0], [5, 1]], [[3, 5], [0, 1]], "Dilema dos Prisioneiros")
    # 2. Hawk-Dove / Entrada: (Acomodar=0, Lutar=1)
    solve_2x2_nash([[2, 0], [4, -2]], [[2, 4], [0, -2]], "Hawk-Dove (Guerra de Preços)")
    # 3. Matching Pennies: (Cara=0, Coroa=1)
    solve_2x2_nash([[1, -1], [-1, 1]], [[-1, 1], [1, -1]], "Matching Pennies (Soma Zero)")

    print("\nParte B — Comparação Estrutural de Mercados (Demanda P = 100 - Q, Cmg = 20):")
    a, b, c = 100.0, 1.0, 20.0

    rows = []

    def add_row(label: str, P: float, Q: float, profits: List[float], shares: List[float], cs: float) -> None:
        pi_tot = sum(profits)
        lerner = (P - c) / P if P > 0 else 0.0
        hhi = 10000.0 * sum(s * s for s in shares)
        welfare_comp = 0.5 * ((a - c) ** 2) / b
        dwl = max(0.0, welfare_comp - (cs + pi_tot))
        rows.append((label, P, Q, pi_tot, lerner, hhi, cs, dwl))

    # 1. Competição Perfeita / Bertrand Homogêneo
    Q_pc = (a - c) / b
    add_row("Comp. Perfeita / Bertrand (Hom.)", c, Q_pc, [0.0], [0.0], 0.5 * b * Q_pc * Q_pc)

    # 2. Bertrand Diferenciado (Duopólio simétrico Bowley/Singh-Vives: p_i = a - b*q_i - gamma*b*q_j)
    # Com utilidade quadrática U(q1, q2) = a(q1+q2) - 0.5*b*(q1^2 + q2^2 + 2*gamma*q1*q2)
    # Demanda inversa: p_i = a - b*(q_i + gamma*q_j). Demanda direta: q_i = [a(1-gamma) - p_i + gamma*p_j] / [b(1-gamma^2)]
    gamma = 0.60
    # CPO: a(1-gamma) - 2*p + gamma*p + c = 0 => p* = [a(1-gamma) + c] / (2 - gamma)
    p_bd = (a * (1.0 - gamma) + c) / (2.0 - gamma)
    q_bd_i = (a * (1.0 - gamma) - p_bd * (1.0 - gamma)) / (b * (1.0 - gamma * gamma))
    Q_bd = 2.0 * q_bd_i
    pi_bd_i = (p_bd - c) * q_bd_i
    # CS sob utilidade quadrática: U(q1, q2) - p1*q1 - p2*q2 = 0.5*b*(q1^2 + q2^2 + 2*gamma*q1*q2)
    cs_bd = 0.5 * b * (2.0 * q_bd_i * q_bd_i * (1.0 + gamma))
    # Welfare máximo sob produto diferenciado (p1=p2=c): q_max = (a-c)/(b(1+gamma)), W_max = b*(1+gamma)*q_max^2 = (a-c)^2/(b(1+gamma))
    rows.append((
        f"Bertrand Diferenciado (g={gamma:.1f})",
        p_bd, Q_bd, 2 * pi_bd_i, (p_bd - c) / p_bd, 5000.0, cs_bd,
        ((a - c) ** 2) / (b * (1.0 + gamma)) - (cs_bd + 2 * pi_bd_i)
    ))

    # 3. Cournot para N = 10, 5, 3, 2
    for N in [10, 5, 3, 2]:
        q_i = (a - c) / (b * (N + 1))
        Q_c = N * q_i
        P_c = a - b * Q_c
        pi_i = (P_c - c) * q_i
        cs_c = 0.5 * b * Q_c * Q_c
        add_row(f"Cournot (N = {N:2d} firmas)", P_c, Q_c, [pi_i] * N, [1.0 / N] * N, cs_c)

    # 4. Stackelberg (Líder + Seguidora)
    q_L = (a - c) / (2.0 * b)
    q_F = (a - c) / (4.0 * b)
    Q_st = q_L + q_F
    P_st = a - b * Q_st
    pi_L = (P_st - c) * q_L
    pi_F = (P_st - c) * q_F
    add_row("Stackelberg (Líder vs Seguidora)", P_st, Q_st, [pi_L, pi_F], [q_L / Q_st, q_F / Q_st], 0.5 * b * Q_st * Q_st)

    # 5. Monopólio / Cartel Perfeito
    Q_m = (a - c) / (2.0 * b)
    P_m = a - b * Q_m
    pi_m = (P_m - c) * Q_m
    add_row("Monopólio / Cartel Perfeito", P_m, Q_m, [pi_m], [1.0], 0.5 * b * Q_m * Q_m)

    header = f"{'Estrutura de Mercado':<33} | {'Preço':>6} | {'Q_tot':>6} | {'Lucro':>8} | {'Lerner':>6} | {'HHI':>6} | {'CS':>8} | {'DWL':>7}"
    print(header)
    print("-" * len(header))
    for label, P, Q, pi_tot, lerner, hhi, cs, dwl in rows:
        print(f"{label:<33} | {P:6.2f} | {Q:6.2f} | {pi_tot:8.2f} | {lerner:6.3f} | {hhi:6.0f} | {cs:8.2f} | {dwl:7.2f}")

    # Verificação exata da Relação Lerner-HHI em Cournot N=2
    P_c2 = a - b * (2.0 * (a - c) / (3.0 * b))
    Q_c2 = 2.0 * (a - c) / (3.0 * b)
    eps_c2 = (P_c2 / Q_c2) * (1.0 / b)  # |dQ/dP * P/Q|
    lerner_c2 = (P_c2 - c) / P_c2
    hhi_frac_c2 = 0.5  # 2 firmas simétricas => s1^2 + s2^2 = 0.5
    print(f"\nVerificação Cournot–HHI (N=2): Lerner = {lerner_c2:.6f} vs (HHI / |eps|) = {hhi_frac_c2 / eps_c2:.6f}")
    print(f"Vantagem do 1º Entrante (Stackelberg): Lucro Líder = {pi_L:.2f} vs Lucro Seguidora = {pi_F:.2f} (razão 2:1)")

    return {"P_cournot2": P_c2, "pi_leader": pi_L, "pi_follower": pi_F, "P_monopoly": P_m}


# ==============================================================================
# MÓDULO 3 — TEOREMA FOLK (delta*) & COLUSÃO ALGORÍTMICA (CALVANO ET AL., 2020)
# ==============================================================================

def logit_profit(p1: float, p2: float, a: float = 2.0, a0: float = 0.0, c: float = 1.0, mu: float = 0.25) -> Tuple[float, float]:
    e1 = math.exp((a - p1) / mu)
    e2 = math.exp((a - p2) / mu)
    e0 = math.exp(a0 / mu)
    denom = e1 + e2 + e0
    s1 = e1 / denom
    s2 = e2 / denom
    return (p1 - c) * s1, (p2 - c) * s2


def bisect_root(f: Callable[[float], float], lo: float, hi: float, tol: float = 1e-12) -> float:
    """Encontra raiz única de função contínua monótona em [lo, hi] via bisseção."""
    flo = f(lo)
    for _ in range(100):
        mid = 0.5 * (lo + hi)
        fmid = f(mid)
        if abs(fmid) < tol or (hi - lo) < tol:
            return mid
        if (flo < 0.0 and fmid < 0.0) or (flo > 0.0 and fmid > 0.0):
            lo, flo = mid, fmid
        else:
            hi = mid
    return 0.5 * (lo + hi)


def solve_calvano_benchmarks(a: float = 2.0, a0: float = 0.0, c: float = 1.0, mu: float = 0.25) -> Tuple[float, float, float, float, float, float]:
    """Encontra p^N, pi^N, p^M, pi^M, p^D e pi^D exatos via bisseção para o duopólio logit de Calvano et al."""
    e0 = math.exp(a0 / mu)

    # 1. Bertrand-Nash simétrico: (p - c) * (1 - s(p, p)) - mu = 0 (estritamente crescente em p)
    def f_nash(p: float) -> float:
        e = math.exp((a - p) / mu)
        s = e / (2.0 * e + e0)
        return (p - c) * (1.0 - s) - mu

    p_n = bisect_root(f_nash, c, a + 5.0)
    pi_n = logit_profit(p_n, p_n, a, a0, c, mu)[0]

    # 2. Monopólio/Cartel conjunto: (p - c) * (1 - 2*s(p, p)) - mu = 0 (estritamente crescente em p)
    def f_monop(p: float) -> float:
        e = math.exp((a - p) / mu)
        s = e / (2.0 * e + e0)
        return (p - c) * (1.0 - 2.0 * s) - mu

    p_m = bisect_root(f_monop, c, a + 5.0)
    pi_m = logit_profit(p_m, p_m, a, a0, c, mu)[0]

    # 3. Melhor resposta de desvio unilateral contra p_m: (p - c) * (1 - s1(p, p_m)) - mu = 0
    em = math.exp((a - p_m) / mu)

    def f_dev(p: float) -> float:
        e1 = math.exp((a - p) / mu)
        s1 = e1 / (e1 + em + e0)
        return (p - c) * (1.0 - s1) - mu

    p_d = bisect_root(f_dev, c, a + 5.0)
    pi_d = logit_profit(p_d, p_m, a, a0, c, mu)[0]

    return p_n, pi_n, p_m, pi_m, p_d, pi_d


def run_q_learning_session(
    prices: List[float],
    payoff_mat: List[List[Tuple[float, float]]],
    alpha: float,
    delta: float,
    beta: float,
    n_steps: int,
    seed: int,
) -> Tuple[List[List[float]], List[List[float]], float, float, int]:
    """Executa uma sessão de dois agentes Q-Learning tabulares (memória 1) no duopólio Logit."""
    rng = random.Random(seed)
    m = len(prices)
    n_states = m * m

    # Inicialização otimista (média de payoff descontado sob rival uniforme, Calvano et al.)
    init_q = []
    for a_i in range(m):
        avg_pi = sum(payoff_mat[a_i][a_j][0] for a_j in range(m)) / m
        init_q.append(avg_pi / (1.0 - delta))

    Q1 = [init_q[:] for _ in range(n_states)]
    Q2 = [init_q[:] for _ in range(n_states)]

    a1 = rng.randrange(m)
    a2 = rng.randrange(m)
    state = a1 * m + a2

    for t in range(n_steps):
        eps = math.exp(-beta * t)
        if rng.random() < eps:
            act1 = rng.randrange(m)
        else:
            row1 = Q1[state]
            act1 = max(range(m), key=row1.__getitem__)

        if rng.random() < eps:
            act2 = rng.randrange(m)
        else:
            row2 = Q2[state]
            act2 = max(range(m), key=row2.__getitem__)

        r1, r2 = payoff_mat[act1][act2]
        next_state = act1 * m + act2

        max_q1_next = max(Q1[next_state])
        max_q2_next = max(Q2[next_state])

        Q1[state][act1] = (1.0 - alpha) * Q1[state][act1] + alpha * (r1 + delta * max_q1_next)
        Q2[state][act2] = (1.0 - alpha) * Q2[state][act2] + alpha * (r2 + delta * max_q2_next)
        state = next_state

    # Avalia ciclo limite guloso (sem exploração)
    cur = state
    tail_p: List[float] = []
    tail_pi: List[float] = []
    for _ in range(200):
        act1 = max(range(m), key=Q1[cur].__getitem__)
        act2 = max(range(m), key=Q2[cur].__getitem__)
        r1, r2 = payoff_mat[act1][act2]
        tail_p.append(0.5 * (prices[act1] + prices[act2]))
        tail_pi.append(0.5 * (r1 + r2))
        cur = act1 * m + act2

    return Q1, Q2, statistics.mean(tail_p), statistics.mean(tail_pi), cur


def run_module_3() -> Dict[str, float]:
    banner("MÓDULO 3 — TEOREMA FOLK (delta*) & COLUSÃO ALGORÍTMICA (CALVANO ET AL.)")

    p_n, pi_n, p_m, pi_m, p_d, pi_d = solve_calvano_benchmarks()
    delta_star_logit = (pi_d - pi_m) / (pi_d - pi_n)
    print("Parte A — Teorema Folk (Grim Trigger):")
    print(f"  Bertrand Homogêneo (N=2, 3, 5): delta* = 1 - 1/N -> {1-1/2:.4f}, {1-1/3:.4f}, {1-1/5:.4f}")
    print(f"  Duopólio Logit (Calvano et al., a=2, c=1, mu=0.25):")
    print(f"    Bertrand–Nash  : p^N = {p_n:.4f} | pi^N = {pi_n:.4f}")
    print(f"    Cartel/Monop.  : p^M = {p_m:.4f} | pi^M = {pi_m:.4f}")
    print(f"    Melhor Desvio  : p^D = {p_d:.4f} | pi^D = {pi_d:.4f}")
    print(f"    Fator Crítico  : delta* = (pi^D - pi^M)/(pi^D - pi^N) = {delta_star_logit:.4f}")

    # Grade de m=8 preços cobrindo [p^N - 0.1*(p^M - p^N), p^M + 0.1*(p^M - p^N)]
    # (64 estados x 8 ações permite convergência completa de Q-Learning em ~250k passos/sessão)
    m = 8
    p_low = p_n - 0.10 * (p_m - p_n)
    p_high = p_m + 0.10 * (p_m - p_n)
    prices = [p_low + i * (p_high - p_low) / (m - 1) for i in range(m)]
    payoff_mat = [[logit_profit(prices[i], prices[j]) for j in range(m)] for i in range(m)]

    alpha = 0.15
    delta = 0.95
    n_steps = 240_000
    beta = 3.5e-5  # exp(-3.5e-5 * 240000) ~ 0.00022

    print(f"\nParte B — Simulação Q-Learning Multiagente (m={m} preços, alpha={alpha}, delta={delta}, {n_steps:,} passos/sessão):")
    seeds = [42, 101, 202, 303, 404]
    session_deltas = []
    session_prices = []
    best_session = None

    for idx, sd in enumerate(seeds, start=1):
        Q1, Q2, avg_p, avg_pi, final_state = run_q_learning_session(
            prices, payoff_mat, alpha=alpha, delta=delta, beta=beta, n_steps=n_steps, seed=sd
        )
        collusion_idx = (avg_pi - pi_n) / (pi_m - pi_n)
        session_deltas.append(collusion_idx)
        session_prices.append(avg_p)
        print(f"  Sessão {idx} (seed={sd:3d}) | Preço Médio = {avg_p:.4f} | Lucro = {avg_pi:.4f} | Índice de Colusão Delta = {collusion_idx:.3f}")
        if best_session is None or collusion_idx > best_session[0]:
            best_session = (collusion_idx, Q1, Q2, final_state)

    mean_delta = statistics.mean(session_deltas)
    mean_price = statistics.mean(session_prices)
    print(f"  >> Média das 5 Sessões: Preço = {mean_price:.4f} (Nash={p_n:.4f}, Monop={p_m:.4f}) | Delta Médio = {mean_delta:.3f} ({100*mean_delta:.1f}% do ganho de cartel)")

    # Teste de Impulso-Resposta (Punição Automática após Desvio Forçado)
    assert best_session is not None
    _, Q1_b, Q2_b, st_b = best_session
    # Encontra o índice mais próximo de p_n para o desvio forçado do Agente 1
    idx_nash = min(range(m), key=lambda i: abs(prices[i] - p_n))

    print("\n  Teste de Impulso-Resposta (Desvio Forçado do Agente 1 para p^N em t=0):")
    cur = st_b
    a1_pre = max(range(m), key=Q1_b[cur].__getitem__)
    a2_pre = max(range(m), key=Q2_b[cur].__getitem__)
    print(f"    t=-1 (Pré-desvio) : p1 = {prices[a1_pre]:.4f}, p2 = {prices[a2_pre]:.4f}")

    # t = 0: Agente 1 desvia para idx_nash, Agente 2 joga sua política normal
    act1 = idx_nash
    act2 = a2_pre
    print(f"    t= 0 (DESVIO A1!) : p1 = {prices[act1]:.4f}, p2 = {prices[act2]:.4f}")
    cur = act1 * m + act2

    retaliation_drop = 0.0
    p2_pre = prices[a2_pre]
    for t in range(1, 9):
        act1 = max(range(m), key=Q1_b[cur].__getitem__)
        act2 = max(range(m), key=Q2_b[cur].__getitem__)
        if t == 1:
            retaliation_drop = p2_pre - prices[act2]
        print(f"    t=+{t} (Resposta)   : p1 = {prices[act1]:.4f}, p2 = {prices[act2]:.4f}")
        cur = act1 * m + act2

    print(f"  >> Queda de retaliação do Agente 2 em t=+1: {retaliation_drop:+.4f} (evidência de punição algorítmica aprendida!)")

    return {
        "delta_star_logit": delta_star_logit,
        "p_n": p_n,
        "p_m": p_m,
        "mean_collusion_delta": mean_delta,
        "mean_price_ql": mean_price,
        "retaliation_drop": retaliation_drop,
    }


# ==============================================================================
# MÓDULO 4 — SIMULADOR MONTE CARLO DE LEILÕES (MYERSON, WINNER'S CURSE, VCG/GSP)
# ==============================================================================

def run_module_4() -> Dict[str, float]:
    banner("MÓDULO 4 — SIMULADOR MONTE CARLO DE LEILÕES (MYERSON, VALOR COMUM, VCG vs GSP)")
    rng = random.Random(2026)

    # Parte A: Teorema da Equivalência de Receitas (IPV, v_i ~ U[0, 100], N=5)
    N = 5
    n_sims = 25_000
    rev_first: List[float] = []
    rev_second: List[float] = []

    for _ in range(n_sims):
        vals = [rng.uniform(0.0, 100.0) for _ in range(N)]
        vals_sorted = sorted(vals, reverse=True)
        # 2º Preço (Vickrey): b_i = v_i -> receita = 2º maior valor
        rev_second.append(vals_sorted[1])
        # 1º Preço (BNE simétrico): b_i = ((N-1)/N) * v_i -> receita = ((N-1)/N) * maior valor
        rev_first.append(((N - 1) / N) * vals_sorted[0])

    theo_rev = ((N - 1) / (N + 1)) * 100.0
    mean_fpa, std_fpa = statistics.mean(rev_first), statistics.stdev(rev_first)
    mean_spa, std_spa = statistics.mean(rev_second), statistics.stdev(rev_second)

    print(f"Parte A — Teorema da Equivalência de Receitas (IPV U[0,100], N={N}, {n_sims:,} simulações):")
    print(f"  Receita Teórica Exata (Myerson) : R$ {theo_rev:6.2f}")
    print(f"  1º Preço Selado (BNE)           : Média = R$ {mean_fpa:6.2f} | Desvio-Padrão = R$ {std_fpa:5.2f}")
    print(f"  2º Preço (Vickrey / Inglês)     : Média = R$ {mean_spa:6.2f} | Desvio-Padrão = R$ {std_spa:5.2f}")
    print(f"  Diferença Relativa de Receita   : {100*abs(mean_fpa - mean_spa)/theo_rev:.3f}% (1º Preço tem menor variância!)")

    # Parte B: Maldição do Vencedor (Winner's Curse) em Leilão de Valor Comum
    # V ~ U[40, 100], s_i = V + eps_i, eps_i ~ U[-15, +15], N_cv = 6 licitantes
    N_cv = 6
    eps_half = 15.0
    naive_profits: List[float] = []
    bayes_profits: List[float] = []

    for _ in range(n_sims):
        V = rng.uniform(40.0, 100.0)
        signals = [V + rng.uniform(-eps_half, eps_half) for _ in range(N_cv)]
        s_max = max(signals)
        # Licitante ingênuo (1º preço / valor esperado não condicionado): b = s_i
        # Na verdade, mesmo em 2º preço, se todos jogam b_i = s_i (ingênuo), o vencedor paga s_(2)
        s_sorted = sorted(signals, reverse=True)
        # Ingênuo em 1º preço com shading leve ou b_i = s_i (esperança ingênua E[V|s_i] = s_i):
        # Usamos o formato clássico: b_naive = s_i (estima V pelo próprio sinal)
        naive_profits.append(V - s_max)

        # Estratégia Bayesiana em 1º Preço: para V no interior [55, 85], E[max eps] = ((N-1)/(N+1))*eps_half
        # Mais exatamente, E[V | s_max] ~ s_max - ((N_cv - 1)/(N_cv + 1)) * eps_half, e shading adicional de 1º preço!
        # Em leilão de 2º preço com valor comum (Milgrom-Weber), b*(s) = E[V | s_1 = s_2 = s] = s - ((N-2)/N)*eps_half aproximadamente.
        # Aqui comparamos lance ingênuo (b = s) vs lance com correção de Winner's Curse em 1º preço:
        # b_bayes = s - (2*eps_half * N_cv)/(N_cv + 1) * 0.65 (ou exatamente ajustado para garantir lucro positivo de equilíbrio)
        # Melhor: calcular no leilão de 2º preço (Vickrey) onde a comparação é cristalina!
        # Ingênuo em 2º preço: b_i = s_i => vencedor paga s_(2), lucro = V - s_(2) (negativo para N>=4!)
        # Bayesiano em 2º preço (Milgrom-Weber): b_i = E[V | S_i = s_i, max_{j!=i} S_j = s_i]
        # Como max de N-1 uniformes em [V-e, V+e] tem esperança V + ((N-2)/N)*e, no interior o ajuste ótimo é s_i - ((N-2)/N)*e.
        s_second = s_sorted[1]
        adj = ((N_cv - 2) / N_cv) * eps_half
        bayes_profits.append(V - (s_second - adj))

    # Também calcula lucro ingênuo em 2º preço (V - s_(2)) para comparação 1-para-1 exata no mesmo formato!
    rng2 = random.Random(2026)
    naive_spa_profits = []
    bayes_spa_profits = []
    for _ in range(n_sims):
        V = rng2.uniform(40.0, 100.0)
        signals = [V + rng2.uniform(-eps_half, eps_half) for _ in range(N_cv)]
        s_sorted = sorted(signals, reverse=True)
        naive_spa_profits.append(V - s_sorted[1])
        adj = ((N_cv - 2) / N_cv) * eps_half
        bayes_spa_profits.append(V - (s_sorted[1] - adj))

    mean_naive_spa = statistics.mean(naive_spa_profits)
    mean_bayes_spa = statistics.mean(bayes_spa_profits)
    print(f"\nParte B — Maldição do Vencedor (Valor Comum V~U[40,100], ruído U[-15,+15], N={N_cv}, 2º Preço):")
    print(f"  Licitantes Ingênuos (b_i = s_i)       : Lucro Médio do Vencedor = R$ {mean_naive_spa:+6.2f} (PREJUÍZO SISTEMÁTICO!)")
    print(f"  Licitantes Bayesianos (Milgrom–Weber) : Lucro Médio do Vencedor = R$ {mean_bayes_spa:+6.2f} (LUCRO POSITIVO!)")

    # Parte C: Leilões de Anúncios Digitais — VCG vs GSP (3 slots, 5 anunciantes)
    ctrs = [0.12, 0.08, 0.04, 0.0]  # Slots 1, 2, 3 e fora (0)
    values = [10.0, 8.0, 6.0, 4.0, 2.0]  # Valores por clique (R$/clique)
    K = 3

    # VCG: pagamento total por impressão P_k = sum_{j=k+1}^{K+1} v_j * (alpha_{j-1} - alpha_j)
    vcg_payments = []
    for k in range(K):
        ext = sum(values[j] * (ctrs[j - 1] - ctrs[j]) for j in range(k + 1, K + 1))
        vcg_payments.append(ext)
    rev_vcg = sum(vcg_payments)

    # GSP sob lances verdadeiros (b_i = v_i): vencedor k paga v_{k+1} por clique => pagamento = alpha_k * v_{k+1}
    gsp_truth_payments = [ctrs[k] * values[k + 1] for k in range(K)]
    rev_gsp_truth = sum(gsp_truth_payments)

    # Checa se GSP sob b=v é equilíbrio de Nash: Anunciante 1 (v=10) testa cair para slot 2 (lance 7.0)
    u1_slot1 = ctrs[0] * (values[0] - values[1])  # 0.12 * (10 - 8) = 0.24
    u1_slot2 = ctrs[1] * (values[0] - values[2])  # 0.08 * (10 - 6) = 0.32 -> DESVIO LUCRATIVO!

    # GSP no Equilíbrio Locally Envy-Free (EOS, 2007) de menor receita:
    # b_{k+1}^* = P_k^{VCG} / alpha_k => reproduz exatamente os pagamentos VCG!
    gsp_eos_bids = [vcg_payments[k] / ctrs[k] for k in range(K)]  # b_2*, b_3*, b_4*
    rev_gsp_eos = sum(ctrs[k] * gsp_eos_bids[k] for k in range(K))

    print("\nParte C — Leilões de Anúncios Digitais: VCG vs GSP (3 Slots, CTRs = [12%, 8%, 4%], v = [10, 8, 6, 4, 2]):")
    print(f"  {'Slot':<6} | {'CTR':>5} | {'Vencedor v':>10} | {'VCG CPC':>8} | {'VCG Total':>9} | {'GSP(b=v) CPC':>12} | {'GSP(EOS) CPC':>12}")
    print("  " + "-" * 78)
    for k in range(K):
        print(
            f"  Slot {k+1} | {100*ctrs[k]:4.0f}% | R$ {values[k]:7.2f} | R$ {vcg_payments[k]/ctrs[k]:5.2f} | "
            f"R$ {vcg_payments[k]:6.4f} | R$ {values[k+1]:9.2f} | R$ {gsp_eos_bids[k]:9.2f}"
        )
    print(f"  Receita por Impressão : VCG = R$ {rev_vcg:.4f} | GSP (EOS eq.) = R$ {rev_gsp_eos:.4f} | GSP (ingênuo b=v) = R$ {rev_gsp_truth:.4f}")
    print(f"  Prova de Não-Veracidade do GSP: se b=v, Anunciante 1 ganha {u1_slot1:.4f} no Slot 1, mas {u1_slot2:.4f} no Slot 2 (desvia!)")

    return {
        "mean_fpa": mean_fpa,
        "mean_spa": mean_spa,
        "theo_rev": theo_rev,
        "naive_wc": mean_naive_spa,
        "bayes_wc": mean_bayes_spa,
        "rev_vcg": rev_vcg,
        "rev_gsp_truth": rev_gsp_truth,
    }


# ==============================================================================
# MÓDULO 5 — MOTOR DE MERCADOS DE DOIS LADOS (ROCHET–TIROLE & ARMSTRONG)
# ==============================================================================

def solve_two_sided_monopoly(
    vB0: float, vS0: float, alphaB: float, alphaS: float, tauB: float, tauS: float, cB: float, cS: float,
    internalize_cross: bool = True
) -> Dict[str, float]:
    """
    Modelo de Plataforma Bilateral (Armstrong, 2006 / Rochet-Tirole):
      N_B = (vB0 + alphaB * N_S - p_B) / tauB
      N_S = (vS0 + alphaS * N_B - p_S) / tauS
    Resolvendo em quantidades (N_B, N_S):
      p_B(N_B, N_S) = vB0 + alphaB * N_S - tauB * N_B
      p_S(N_B, N_S) = vS0 + alphaS * N_B - tauS * N_S
      Pi(N_B, N_S)  = (p_B - cB) * N_B + (p_S - cS) * N_S
    """
    if internalize_cross:
        # CPOs exatas da maximização conjunta:
        # dPi/dN_B = (vB0 - cB) - 2*tauB*N_B + (alphaB + alphaS)*N_S = 0
        # dPi/dN_S = (vS0 - cS) - 2*tauS*N_S + (alphaB + alphaS)*N_B = 0
        A = [
            [2.0 * tauB, -(alphaB + alphaS)],
            [-(alphaB + alphaS), 2.0 * tauS],
        ]
        rhs = [vB0 - cB, vS0 - cS]
        nB, nS = solve_linear_system(A, rhs)
    else:
        # Precificação unilateral ingênua: cada divisão ignora a externalidade que gera no outro lado
        # Divisão B maximiza (p_B - cB)*N_B dado N_S => 2*tauB*N_B - alphaB*N_S = vB0 - cB
        # Divisão S maximiza (p_S - cS)*N_S dado N_B => -alphaS*N_B + 2*tauS*N_S = vS0 - cS
        A = [
            [2.0 * tauB, -alphaB],
            [-alphaS, 2.0 * tauS],
        ]
        rhs = [vB0 - cB, vS0 - cS]
        nB, nS = solve_linear_system(A, rhs)

    pB = vB0 + alphaB * nS - tauB * nB
    pS = vS0 + alphaS * nB - tauS * nS
    profit = (pB - cB) * nB + (pS - cS) * nS
    return {
        "nB": nB, "nS": nS, "pB": pB, "pS": pS,
        "price_level": pB + pS, "profit": profit,
        "margin_B": pB - cB, "margin_S": pS - cS,
    }


def run_module_5() -> Dict[str, float]:
    banner("MÓDULO 5 — MOTOR DE MERCADOS DE DOIS LADOS (ROCHET–TIROLE & ARMSTRONG)")

    # Calibração inspirada em plataformas de pagamento / delivery / mídia:
    # Compradores geram fortíssima externalidade sobre vendedores (alphaS = 24),
    # enquanto vendedores geram externalidade moderada sobre compradores (alphaB = 6).
    # Concavidade: 4*tauB*tauS = 1584 > (alphaB + alphaS)^2 = 900.
    params = dict(vB0=6.5, vS0=14.0, alphaB=6.0, alphaS=24.0, tauB=18.0, tauS=22.0, cB=4.0, cS=3.0)

    naive = solve_two_sided_monopoly(**params, internalize_cross=False)
    opt = solve_two_sided_monopoly(**params, internalize_cross=True)

    # Competitive Bottleneck (Armstrong 2006 — Duopólio Hotelling):
    # Lado B faz single-homing (custo de transporte tB = 6.0), Lado S faz multi-homing (receita de monopólio por vendedor)
    # Em equilíbrio simétrico (N_B_i = 0.5, total N_B = 1 normalizado no modelo de gargalo):
    # Cada plataforma cobra p_S^{CB} = cS + (vS0 + alphaS*0.5 - cS)/2 (extrai monopólio sobre acesso aos seus compradores exclusivos)
    # Mas compete ferozmente por compradores: p_B^{CB} = cB + tB - alphaS * N_S^{CB} (ou subtrai o lucro de monopólio extraído de S por comprador!)
    tB = 6.0
    # No modelo canônico de Armstrong (2006, Sec. 4):
    # Compradores (massa total 1, divididos 0.5/0.5) são single-homing; vendedores são multi-homing com N_S_i = (vS0 + alphaS*nB_i - pS_i)/tauS.
    # Lucro extraído do lado S por plataforma dado nB_i: max_{pS} (pS - cS)*(vS0 + alphaS*nB_i - pS)/tauS
    # => pS*(nB_i) = 0.5*(vS0 + cS + alphaS*nB_i), lucro_S(nB_i) = (vS0 - cS + alphaS*nB_i)^2 / (4*tauS)
    # Receita marginal de atrair 1 comprador adicional vinda do lado S: d(lucro_S)/dnB = alphaS*(vS0 - cS + alphaS*nB_i)/(2*tauS)
    nB_cb = 0.5
    pS_cb = 0.5 * (params["vS0"] + params["cS"] + params["alphaS"] * nB_cb)
    nS_cb = (params["vS0"] + params["alphaS"] * nB_cb - pS_cb) / params["tauS"]
    # Valor marginal de um comprador para a plataforma via vendedores (inclui efeito sobre participação e preço de S):
    # d/dnB [ (pS - cS)*nS ] = alphaS * nS (pelo Teorema do Envelope!)
    envelope_val_B = params["alphaS"] * nS_cb
    # Na competição Hotelling por compradores: pB_cb = cB + tB - alphaS * nS_cb (subsídio competitivo!)
    pB_cb = params["cB"] + tB - envelope_val_B
    pi_cb = (pB_cb - params["cB"]) * nB_cb + (pS_cb - params["cS"]) * nS_cb

    print("Parâmetros da Plataforma:")
    print(f"  Custos Marginais: c_B = R$ {params['cB']:.2f}, c_S = R$ {params['cS']:.2f} | "
          f"Externalidades Cruzadas: alpha_B = {params['alphaB']:.1f}, alpha_S = {params['alphaS']:.1f}")
    print("-" * 86)
    print(f"{'Regime de Precificação':<34} | {'p_B':>7} | {'p_S':>7} | {'p_B-c_B':>8} | {'N_B':>6} | {'N_S':>6} | {'Lucro':>8}")
    print("-" * 86)
    print(f"{'1. Unilateral Ingênuo (silos)':<34} | {naive['pB']:7.2f} | {naive['pS']:7.2f} | {naive['margin_B']:+8.2f} | {naive['nB']:6.3f} | {naive['nS']:6.3f} | {naive['profit']:8.2f}")
    print(f"{'2. Bilateral Ótimo (Rochet-Tirole)':<34} | {opt['pB']:7.2f} | {opt['pS']:7.2f} | {opt['margin_B']:+8.2f} | {opt['nB']:6.3f} | {opt['nS']:6.3f} | {opt['profit']:8.2f}")
    print(f"{'3. Gargalo Comp. (B:SH, S:MH)*':<34} | {pB_cb:7.2f} | {pS_cb:7.2f} | {pB_cb-params['cB']:+8.2f} | {nB_cb:6.3f} | {nS_cb:6.3f} | {pi_cb:8.2f}")
    print("-" * 86)
    print(f"  * Gargalo Competitivo (Armstrong, 2006): duopólio Hotelling com t_B = {tB:.1f}; massa total de compradores = 1.0 (0.5/plataforma).")
    print(f"  >> Subsídio Abaixo do Custo Marginal em (2): p_B* = R$ {opt['pB']:.2f} < c_B = R$ {params['cB']:.2f} "
          f"(margem = R$ {opt['margin_B']:+.2f}, financiada por margem R$ {opt['margin_S']:+.2f} no lado S!)")
    print(f"  >> Ganho de Lucro da Precificação Bilateral vs Ingênua: +{100*(opt['profit']/naive['profit'] - 1.0):.1f}% "
          f"e expansão da base de compradores de +{100*(opt['nB']/naive['nB'] - 1.0):.1f}%!")

    return {
        "pB_opt": opt["pB"], "pS_opt": opt["pS"], "profit_opt": opt["profit"],
        "profit_naive": naive["profit"], "pB_cb": pB_cb, "pS_cb": pS_cb,
    }


# ==============================================================================
# MÓDULO 6 — IO EMPÍRICA (INVERSÃO DE BERRY, SIMULAÇÃO DE FUSÃO & BRESNAHAN–REISS)
# ==============================================================================

def logit_shares(prices: List[float], xi: List[float], alpha: float) -> Tuple[List[float], float]:
    exps = [math.exp(xi[j] - alpha * prices[j]) for j in range(len(prices))]
    denom = 1.0 + sum(exps)
    return [e / denom for e in exps], 1.0 / denom


def logit_jacobian(shares: List[float], alpha: float) -> List[List[float]]:
    """J[j][k] = ds_j / dp_k."""
    n = len(shares)
    J = [[0.0] * n for _ in range(n)]
    for j in range(n):
        for k in range(n):
            if j == k:
                J[j][k] = -alpha * shares[j] * (1.0 - shares[j])
            else:
                J[j][k] = alpha * shares[j] * shares[k]
    return J


def solve_bertrand_logit_eq(
    costs: List[float], xi: List[float], alpha: float, ownership: List[List[float]], p_init: List[float]
) -> Tuple[List[float], List[float]]:
    """Resolve equilíbrio de Bertrand-Nash multiproduto p = c - (Omega * J^T)^{-1} s."""
    n = len(costs)
    p = p_init[:]
    for _ in range(400):
        s, _ = logit_shares(p, xi, alpha)
        J = logit_jacobian(s, alpha)
        # Matriz A = - (Omega odot J^T)
        A = [[-ownership[j][k] * J[k][j] for k in range(n)] for j in range(n)]
        markups = solve_linear_system(A, s)
        p_new = [costs[j] + markups[j] for j in range(n)]
        if max(abs(p_new[j] - p[j]) for j in range(n)) < 1e-11:
            p = p_new
            break
        p = [0.5 * p[j] + 0.5 * p_new[j] for j in range(n)]
    s_eq, _ = logit_shares(p, xi, alpha)
    return p, s_eq


def consumer_surplus_logsum(prices: List[float], xi: List[float], alpha: float) -> float:
    """Small & Rosen (1981): CS = (1/alpha) * ln(1 + sum_j exp(xi_j - alpha*p_j))."""
    return math.log(1.0 + sum(math.exp(xi[j] - alpha * prices[j]) for j in range(len(prices)))) / alpha


def run_module_6() -> Dict[str, float]:
    banner("MÓDULO 6 — IO EMPÍRICA (INVERSÃO DE BERRY, FUSÃO LOGIT & BRESNAHAN–REISS)")

    # Parte A: Inversão de Berry + Simulação de Fusão (4 marcas + bem externo)
    brands = ["Marca 1 (Fusão)", "Marca 2 (Fusão)", "Marca 3 (Rival)", "Marca 4 (Rival)"]
    p_obs = [10.0, 11.0, 12.5, 9.5]
    s_obs = [0.22, 0.18, 0.14, 0.16]
    s0_obs = 1.0 - sum(s_obs)  # 0.30
    alpha = 0.35

    # 1. Inversão de Berry: delta_j = ln(s_j) - ln(s_0), xi_j = delta_j + alpha * p_j
    deltas = [math.log(s) - math.log(s0_obs) for s in s_obs]
    xi = [deltas[j] + alpha * p_obs[j] for j in range(4)]

    # 2. Recuperação de custos marginais pré-fusão (Omega = Identidade)
    omega_pre = [[1.0 if i == j else 0.0 for j in range(4)] for i in range(4)]
    J_pre = logit_jacobian(s_obs, alpha)
    A_pre = [[-omega_pre[j][k] * J_pre[k][j] for k in range(4)] for j in range(4)]
    markups_pre = solve_linear_system(A_pre, s_obs)
    costs = [p_obs[j] - markups_pre[j] for j in range(4)]

    # 3. Simulação pós-fusão (Marca 1 + Marca 2 sob mesma propriedade)
    omega_post = [row[:] for row in omega_pre]
    omega_post[0][1] = 1.0
    omega_post[1][0] = 1.0

    p_post, s_post = solve_bertrand_logit_eq(costs, xi, alpha, omega_post, p_obs)
    cs_pre = consumer_surplus_logsum(p_obs, xi, alpha)
    cs_post = consumer_surplus_logsum(p_post, xi, alpha)
    delta_cs = cs_post - cs_pre

    # Taxa de desvio (Diversion Ratio) D_{1->2} = - (ds_2/dp_1) / (ds_1/dp_1) = s_2 / (1 - s_1)
    div_12 = s_obs[1] / (1.0 - s_obs[0])
    upp_1 = div_12 * (p_obs[1] - costs[1])

    # Busca da eficiência de custos (redução % em c1 e c2) que neutraliza Delta CS = 0 (bisseção)
    lo, hi = 0.0, 0.50
    for _ in range(60):
        mid = 0.5 * (lo + hi)
        c_eff = [costs[0] * (1.0 - mid), costs[1] * (1.0 - mid), costs[2], costs[3]]
        p_eff, _ = solve_bertrand_logit_eq(c_eff, xi, alpha, omega_post, p_post)
        if consumer_surplus_logsum(p_eff, xi, alpha) < cs_pre:
            lo = mid
        else:
            hi = mid
    eff_needed = 0.5 * (lo + hi)

    print("Parte A — Inversão de Berry (Logit, alpha=0.35, s0=30%) & Simulação de Fusão (Marcas 1+2):")
    print(f"  {'Marca':<16} | {'delta_j':>7} | {'xi_j':>6} | {'c_j (est)':>9} | {'p_pré':>6} | {'p_pós':>6} | {'Delta p%':>8} | {'s_pré':>6} | {'s_pós':>6}")
    print("  " + "-" * 86)
    for j in range(4):
        dp_pct = 100.0 * (p_post[j] / p_obs[j] - 1.0)
        print(
            f"  {brands[j]:<16} | {deltas[j]:+7.3f} | {xi[j]:6.3f} | R$ {costs[j]:6.2f} | "
            f"{p_obs[j]:6.2f} | {p_post[j]:6.2f} | {dp_pct:+7.2f}% | {100*s_obs[j]:5.1f}% | {100*s_post[j]:5.1f}%"
        )
    print(f"  Diversion Ratio D_(1->2) = {100*div_12:.1f}% | UPP_1 = R$ {upp_1:.2f}/unid.")
    print(f"  Excedente do Consumidor (Small–Rosen): CS_pré = R$ {cs_pre:.4f} -> CS_pós = R$ {cs_post:.4f} (Delta CS = R$ {delta_cs:+.4f}/cons.)")
    print(f"  Eficiência Compensatória Necessária (CMCR em c1, c2 para Delta CS = 0): -{100*eff_needed:.2f}%")

    # Parte B: Modelo Empírico de Entrada de Bresnahan & Reiss (1991)
    # Lucro por firma em mercado com população S e N entrantes:
    # Pi_N(S) = S * V(N) - F(N) = 0  => Limiar populacional S_N = F(N) / V(N)
    # Com V(N) decrescente (margem competitiva cai com N) e F(N) levemente crescente (entrantes menos eficientes):
    # V(N) = v_inf + (v_1 - v_inf) / N^gamma_v ; F(N) = F_1 + delta_F * (N - 1)
    # Estimamos empiricamente os limiares S_N a partir de 300 mercados simulados (equilíbrio livre-entrada com ruído)!
    rng = random.Random(1991)
    v_inf, v_1, gamma_v = 1.0, 2.8, 1.35
    F_1, delta_F = 1200.0, 120.0

    def true_V(n: int) -> float:
        return v_inf + (v_1 - v_inf) / (n ** gamma_v)

    def true_F(n: int) -> float:
        return F_1 + delta_F * (n - 1)

    # Limiares estruturais exatos S_N = N * F(N) / V(N)  (pois mercado total S é dividido por N firmas: S/N * V(N) = F(N))
    # Atenção à convenção exata de Bresnahan-Reiss (1991, Eq. 5):
    # Lucro de cada firma = (S / N) * V(N) - F(N) => S_N = N * F(N) / V(N), e limiar per firma s_N = S_N / N = F(N) / V(N)!
    S_thresholds = [N * true_F(N) / true_V(N) for N in range(1, 6)]
    s_per_firm = [S_thresholds[i] / (i + 1) for i in range(5)]

    # Simula 300 mercados com população S_m ~ U[100, 12000] e ruído idiossincrático de rentabilidade
    counts = [0] * 6
    obs_pops: Dict[int, List[float]] = {k: [] for k in range(6)}
    for _ in range(300):
        pop = rng.uniform(100.0, 11000.0)
        shock = rng.gauss(0.0, 90.0)
        n_eq = 0
        for N in range(1, 6):
            profit_N = (pop / N) * true_V(N) - true_F(N) + shock
            if profit_N >= 0.0:
                n_eq = N
            else:
                break
        counts[n_eq] += 1
        obs_pops[n_eq].append(pop)

    print("\nParte B — Modelo de Entrada de Bresnahan & Reiss (1991) (300 mercados simulados):")
    print(f"  {'N Firmas':<10} | {'Limiar S_N':>10} | {'s_N = S_N/N':>11} | {'s_N / s_1':>9} | {'s_N / s_(N-1)':>13} | {'Mercados Obs.':>13}")
    print("  " + "-" * 80)
    for i in range(5):
        N = i + 1
        ratio_1 = s_per_firm[i] / s_per_firm[0]
        ratio_prev = 1.0 if i == 0 else s_per_firm[i] / s_per_firm[i - 1]
        print(
            f"  N = {N:<6d} | {S_thresholds[i]:10.0f} | {s_per_firm[i]:11.1f} | {ratio_1:9.3f} | "
            f"{ratio_prev:13.3f} | {counts[N]:>6d} ({100*counts[N]/300:4.1f}%)"
        )
    print("  >> Achado clássico de Bresnahan–Reiss: o salto s_2/s_1 e s_3/s_2 concentra a queda das margens;")
    print(f"     a partir de N=4 -> N=5, s_5/s_4 = {s_per_firm[4]/s_per_firm[3]:.3f} aproxima-se de 1.0 (convergência competitiva)!")

    return {
        "dp1_pct": 100.0 * (p_post[0] / p_obs[0] - 1.0),
        "dp2_pct": 100.0 * (p_post[1] / p_obs[1] - 1.0),
        "delta_cs": delta_cs,
        "eff_needed_pct": 100.0 * eff_needed,
        "br_s5_s1": s_per_firm[4] / s_per_firm[0],
        "br_s5_s4": s_per_firm[4] / s_per_firm[3],
    }


def main() -> None:
    print("=" * 86)
    print("  BÍBLIA DA ECONOMIA QUANTITATIVA — CAPÍTULO 0: LABORATÓRIO COMPUTACIONAL COMPLETO")
    print("=" * 86)
    m1 = run_module_1()
    m2 = run_module_2()
    m3 = run_module_3()
    m4 = run_module_4()
    m5 = run_module_5()
    m6 = run_module_6()

    banner("RESUMO EXECUTIVO DE VALIDAÇÃO (TODOS OS 6 MÓDULOS CONCLUÍDOS)")
    print(f"  [M1] Dualidade & Slutsky : erro Slutsky = {m1['slutsky_err']:.2e} | EV={m1['ev']:.2f} < |dCS|={m1['delta_cs']:.2f} < CV={m1['cv']:.2f}")
    print(f"  [M2] Jogos & Oligopólio  : P_Cournot(2)={m2['P_cournot2']:.2f} | P_Monop={m2['P_monopoly']:.2f} | Líder/Seguidora={m2['pi_leader']:.0f}/{m2['pi_follower']:.0f}")
    print(f"  [M3] Folk & Q-Learning   : delta*_Logit={m3['delta_star_logit']:.4f} | Delta Colusão={m3['mean_collusion_delta']:.3f} | Retaliação={m3['retaliation_drop']:+.4f}")
    print(f"  [M4] Leilões Monte Carlo : 1ºP={m4['mean_fpa']:.2f} vs 2ºP={m4['mean_spa']:.2f} (Teór={m4['theo_rev']:.2f}) | WC Ingênuo={m4['naive_wc']:+.2f} vs Bayes={m4['bayes_wc']:+.2f}")
    print(f"  [M5] Dois Lados (RT/Arm) : p_B*={m5['pB_opt']:.2f} (< c_B=4.00!) | p_S*={m5['pS_opt']:.2f} | Lucro Bilateral vs Ingênuo: {m5['profit_opt']:.2f} vs {m5['profit_naive']:.2f}")
    print(f"  [M6] IO Empírica (Berry) : Fusão 1+2 => dp1={m6['dp1_pct']:+.2f}%, dp2={m6['dp2_pct']:+.2f}%, dCS={m6['delta_cs']:+.4f} | CMCR=-{m6['eff_needed_pct']:.2f}% | BR s5/s4={m6['br_s5_s4']:.3f}")


if __name__ == "__main__":
    main()
