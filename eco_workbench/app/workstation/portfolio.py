"""
Módulo 4 — Portfólio, Risco & Renda Fixa Brasileira:
- Performance & Risco: CAGR, Volatilidade anualizada, Sharpe, Sortino, Treynor, Alfa de Jensen,
  Max Drawdown (+ série completa de drawdown), VaR Histórico & Paramétrico (scipy.stats.norm) e CVaR
- Renda Fixa: PU de título prefixado/cupom (Base DU/252 ou DC/365), YTM via solver robusto,
  e Breakeven CDB tributado vs. LCI/LCA isento pela tabela regressiva de IR
"""

from __future__ import annotations

import math
from typing import Any

import numpy as np
from scipy.stats import norm

from .conventions import (
    BASE_LABEL,
    BaseContagem,
    aliquota_ir_regressivo,
    arredondar,
    fator_tempo,
    solve_rate,
)


def analisar_portfolio(
    retornos_pct: list[float],
    retornos_benchmark_pct: list[float] | None = None,
    taxa_livre_risco_anual_pct: float = 10.5,
    periodos_por_ano: int = 12,
    nivel_confianca_var_pct: float = 95.0,
) -> dict[str, Any]:
    """
    Analisa uma série de retornos periódicos (em %, ex.: [1.2, -0.8, 2.5, ...])
    calculando CAGR, volatilidade anualizada, Sharpe, Sortino, Max Drawdown, VaR/CVaR e (se benchmark informado)
    Beta, Treynor e Alfa de Jensen.
    """
    if len(retornos_pct) < 2:
        raise ValueError("Informe ao menos 2 retornos periódicos na série.")
    if periodos_por_ano <= 0:
        raise ValueError("periodos_por_ano deve ser positivo.")
    if not (50.0 < nivel_confianca_var_pct < 100.0):
        raise ValueError("nivel_confianca_var_pct deve estar entre 50 e 100.")

    r = np.asarray(retornos_pct, dtype=float) / 100.0
    n = len(r)
    rf_anual = taxa_livre_risco_anual_pct / 100.0
    rf_periodo = (1.0 + rf_anual) ** (1.0 / periodos_por_ano) - 1.0

    # Curva de patrimônio base 100 e Drawdown
    wealth = np.cumprod(1.0 + r)
    retorno_total = float(wealth[-1] - 1.0)
    anos = n / float(periodos_por_ano)
    cagr = (float(wealth[-1]) ** (1.0 / anos) - 1.0) if wealth[-1] > 0 else -1.0

    peaks = np.maximum.accumulate(np.concatenate(([1.0], wealth)))[1:]
    drawdowns = (wealth / peaks) - 1.0
    max_drawdown = float(np.min(drawdowns))

    # Volatilidade e Sharpe
    media_periodo = float(np.mean(r))
    vol_periodo = float(np.std(r, ddof=1))
    vol_anual = vol_periodo * math.sqrt(periodos_por_ano)
    retorno_anual_arit = media_periodo * periodos_por_ano

    excesso = r - rf_periodo
    sharpe = (float(np.mean(excesso)) / vol_periodo) * math.sqrt(periodos_por_ano) if vol_periodo > 1e-12 else 0.0

    # Sortino (downside deviation abaixo de rf_periodo)
    downside = np.minimum(0.0, r - rf_periodo)
    downside_dev = math.sqrt(float(np.mean(downside ** 2)))
    sortino = (float(np.mean(excesso)) / downside_dev) * math.sqrt(periodos_por_ano) if downside_dev > 1e-12 else 0.0

    # VaR Histórico, Paramétrico e CVaR (Expected Shortfall) por período
    alpha = 1.0 - (nivel_confianca_var_pct / 100.0)
    var_hist = float(np.quantile(r, alpha))
    z_score = float(norm.ppf(alpha))
    var_param = media_periodo + z_score * vol_periodo
    tail = r[r <= var_hist]
    cvar_hist = float(np.mean(tail)) if len(tail) > 0 else var_hist

    # Benchmark: Beta, Treynor, Alfa de Jensen
    beta: float | None = None
    treynor: float | None = None
    alfa_jensen_pct: float | None = None

    if retornos_benchmark_pct is not None and len(retornos_benchmark_pct) == n:
        b = np.asarray(retornos_benchmark_pct, dtype=float) / 100.0
        var_b = float(np.var(b, ddof=1))
        if var_b > 1e-12:
            cov_rb = float(np.cov(r, b, ddof=1)[0, 1])
            beta = cov_rb / var_b
            rm_anual = float(np.mean(b)) * periodos_por_ano
            if abs(beta) > 1e-9:
                treynor = (retorno_anual_arit - rf_anual) / beta
            alfa_jensen_pct = ((retorno_anual_arit - (rf_anual + beta * (rm_anual - rf_anual))) * 100.0)

    serie = [
        {
            "periodo": idx + 1,
            "retorno_pct": arredondar(float(r[idx]) * 100.0, 4),
            "patrimonio_base_100": arredondar(float(wealth[idx]) * 100.0, 2),
            "drawdown_pct": arredondar(float(drawdowns[idx]) * 100.0, 4),
        }
        for idx in range(n)
    ]

    return {
        "resultado": {
            "retorno_acumulado_pct": arredondar(retorno_total * 100.0, 4),
            "cagr_anual_pct": arredondar(cagr * 100.0, 4),
            "volatilidade_anual_pct": arredondar(vol_anual * 100.0, 4),
            "sharpe": arredondar(sharpe, 4),
            "sortino": arredondar(sortino, 4),
            "max_drawdown_pct": arredondar(max_drawdown * 100.0, 4),
            "var_historico_periodo_pct": arredondar(var_hist * 100.0, 4),
            "var_parametrico_periodo_pct": arredondar(var_param * 100.0, 4),
            "cvar_periodo_pct": arredondar(cvar_hist * 100.0, 4),
            "beta": arredondar(beta, 4) if beta is not None else None,
            "treynor": arredondar(treynor, 4) if treynor is not None else None,
            "alfa_jensen_anual_pct": arredondar(alfa_jensen_pct, 4) if alfa_jensen_pct is not None else None,
        },
        "formula_latex": r"Sharpe = \frac{E[R_p - R_f]}{\sigma_p}\sqrt{P} \;;\; DD_t = \frac{W_t}{\max_{s \le t} W_s} - 1 \;;\; VaR_{\alpha}^{\text{param}} = \mu + z_{\alpha}\sigma",
        "premissas": {
            "observacoes": n,
            "periodos_por_ano": periodos_por_ano,
            "taxa_livre_risco_anual_pct": taxa_livre_risco_anual_pct,
            "nivel_confianca_var_pct": nivel_confianca_var_pct,
            "benchmark_informado": retornos_benchmark_pct is not None and len(retornos_benchmark_pct) == n,
        },
        "serie_ou_tabela": serie,
    }


def analisar_renda_fixa(
    valor_face: float = 1000.0,
    taxa_anual_pct: float = 12.0,
    dias: int = 252,
    base: BaseContagem = "252",
    cupom_semestral_pct: float = 0.0,
    preco_mercado_para_ytm: float | None = None,
    dias_corridos_ir: int = 365,
    inflacao_anual_pct: float = 4.5,
) -> dict[str, Any]:
    """
    Precificação de Renda Fixa brasileira:
    - PU de título prefixado zero-cupom ou com cupons semestrais (NTN-F) na base DU/252, DC/365 ou DC/360
    - YTM anual implícita (quando `preco_mercado_para_ytm` é informado) via solver brentq/Newton
    - Breakeven CDB tributado <-> LCI/LCA isento (tabela regressiva de IR) e taxa real (Fisher)
    """
    if valor_face <= 0 or dias <= 0:
        raise ValueError("valor_face e dias devem ser positivos.")
    y = taxa_anual_pct / 100.0
    if y <= -1.0:
        raise ValueError("taxa_anual_pct deve ser maior que -100%.")

    t_total = fator_tempo(dias, base)
    fluxos_t: list[tuple[float, float]] = []

    if cupom_semestral_pct > 0:
        # Gera cupons semestrais (a cada 0,5 ano) até o vencimento
        c_rate = (1.0 + cupom_semestral_pct / 100.0) ** 0.5 - 1.0
        n_cupons = max(1, int(round(t_total * 2.0)))
        for k in range(1, n_cupons + 1):
            tk = t_total * (k / n_cupons)
            cf_k = valor_face * c_rate + (valor_face if k == n_cupons else 0.0)
            fluxos_t.append((tk, cf_k))
    else:
        fluxos_t.append((t_total, valor_face))

    def pu_para_taxa(rate: float) -> float:
        return sum(cf / ((1.0 + rate) ** tk) for tk, cf in fluxos_t)

    pu = pu_para_taxa(y)

    # YTM a partir de preço de mercado (se fornecido)
    ytm_pct: float | None = None
    if preco_mercado_para_ytm is not None and preco_mercado_para_ytm > 0:
        root = solve_rate(lambda r: pu_para_taxa(r) - preco_mercado_para_ytm, low=-0.9, high=5.0, guess=max(y, 0.1))
        if root is not None:
            ytm_pct = arredondar(root * 100.0, 4)

    # IR regressivo & Breakeven CDB vs. LCI/LCA
    ir = aliquota_ir_regressivo(dias_corridos_ir)
    lca_equivalente_pct = taxa_anual_pct * (1.0 - ir)
    cdb_equivalente_para_isento_pct = taxa_anual_pct / (1.0 - ir)
    taxa_real_liquida_pct = (((1.0 + lca_equivalente_pct / 100.0) / (1.0 + inflacao_anual_pct / 100.0)) - 1.0) * 100.0

    # Curva PU vs. Taxa para gráfico de sensibilidade (marcação a mercado)
    taxas_grid = np.linspace(max(1.0, taxa_anual_pct - 5.0), taxa_anual_pct + 5.0, 11)
    curva_pu = [
        {"taxa_anual_pct": arredondar(float(tx), 2), "pu": arredondar(pu_para_taxa(float(tx) / 100.0), 4)}
        for tx in taxas_grid
    ]

    return {
        "resultado": {
            "pu_calculado": arredondar(pu, 4),
            "ytm_implicita_anual_pct": ytm_pct,
            "aliquota_ir_pct": arredondar(ir * 100.0, 2),
            "lci_lca_isenta_equivalente_pct": arredondar(lca_equivalente_pct, 4),
            "cdb_tributado_equivalente_pct": arredondar(cdb_equivalente_para_isento_pct, 4),
            "taxa_real_liquida_fisher_pct": arredondar(taxa_real_liquida_pct, 4),
            "fator_tempo_anos": arredondar(t_total, 6),
        },
        "formula_latex": r"PU = \sum \frac{CF_k}{(1+y)^{d_k/B}} \;;\; r_{\text{isenta}} = r_{\text{CDB}}(1 - IR)",
        "premissas": {
            "base": BASE_LABEL[base],
            "dias_prazo": dias,
            "dias_corridos_ir": dias_corridos_ir,
            "aliquota_ir_regressiva_pct": arredondar(ir * 100.0, 2),
            "cupom_semestral_anualizado_pct": cupom_semestral_pct,
            "inflacao_anual_pct": inflacao_anual_pct,
        },
        "serie_ou_tabela": curva_pu,
    }
