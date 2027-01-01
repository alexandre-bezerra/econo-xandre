"""
Módulo 3 — Valuation & Avaliação de Projetos:
- VPL (NPV), TIR (IRR), TIRM (MIRR), Payback Simples & Descontado, Índice de Lucratividade, Curva VPL × Taxa
- DCF Completo (FCFF / FCFE) com Perpetuidade de Gordon (validação estrita WACC > g)
- Múltiplos de Mercado (EV/EBITDA, EV/Receita, P/L, P/VP, Dividend Yield, Earnings Yield)
- Matriz de Sensibilidade bidimensional (WACC × g)
"""

from __future__ import annotations

from typing import Any, Literal

import numpy as np

from .conventions import arredondar, solve_rate


def analisar_projeto_vpl_tir(
    fluxos: list[float],
    taxa_desconto_pct: float,
    taxa_financiamento_pct: float | None = None,
    taxa_reinvestimento_pct: float | None = None,
) -> dict[str, Any]:
    """
    Avalia um projeto a partir de `fluxos = [CF_0, CF_1, ..., CF_n]`.
    Trata explicitamente taxa zero (i == 0) e fluxos sem inversão de sinal (aviso claro sem exceção).
    """
    if len(fluxos) < 2:
        raise ValueError("Informe ao menos 2 fluxos de caixa: investimento inicial (CF0) e CF1.")

    cf = np.asarray(fluxos, dtype=float)
    t = np.arange(len(cf), dtype=float)
    r = taxa_desconto_pct / 100.0
    if r <= -1.0:
        raise ValueError("A taxa de desconto deve ser maior que -100%.")

    r_fin = (taxa_financiamento_pct / 100.0) if taxa_financiamento_pct is not None else r
    r_reinv = (taxa_reinvestimento_pct / 100.0) if taxa_reinvestimento_pct is not None else r

    # VPL (trata r == 0 explicitamente)
    if abs(r) < 1e-12:
        vp_fluxos = cf.copy()
    else:
        vp_fluxos = cf / ((1.0 + r) ** t)
    vpl = float(np.sum(vp_fluxos))

    # TIR com verificação explícita de inversão de sinal
    has_pos = bool(np.any(cf > 0))
    has_neg = bool(np.any(cf < 0))
    tir_pct: float | None = None
    aviso: str | None = None

    if not (has_pos and has_neg):
        aviso = "Os fluxos não possuem inversão de sinal (todos positivos ou todos negativos); a TIR não é definida."
    else:
        def npv_fn(rate: float) -> float:
            return float(np.sum(cf / ((1.0 + rate) ** t)))

        def npv_prime(rate: float) -> float:
            return float(np.sum(-t[1:] * cf[1:] / ((1.0 + rate) ** (t[1:] + 1.0))))

        root = solve_rate(npv_fn, npv_prime, low=-0.99, high=10.0, guess=max(r, 0.05))
        if root is None:
            aviso = "Não foi encontrada raiz real convergente para a TIR no intervalo econômico [-99%, +1000%]."
        else:
            tir_pct = arredondar(root * 100.0, 4)

    # TIRM (MIRR): (FV positivos a r_reinv / |PV negativos a r_fin|)^(1/n) - 1
    n = len(cf) - 1
    pv_neg = float(np.sum(np.where(cf < 0, cf / ((1.0 + r_fin) ** t), 0.0)))
    fv_pos = float(np.sum(np.where(cf > 0, cf * ((1.0 + r_reinv) ** (n - t)), 0.0)))
    tirm_pct: float | None = None
    if pv_neg < 0 and fv_pos > 0:
        tirm = (fv_pos / abs(pv_neg)) ** (1.0 / n) - 1.0
        tirm_pct = arredondar(tirm * 100.0, 4)

    # Payback simples e descontado
    cum_simples = 0.0
    cum_desc = 0.0
    pb_simples: float | None = None
    pb_desc: float | None = None

    for idx, (c_val, vp_val) in enumerate(zip(cf, vp_fluxos)):
        prev_s = cum_simples
        cum_simples += float(c_val)
        if idx > 0 and pb_simples is None and cum_simples >= 0.0 and prev_s < 0.0 and c_val > 0.0:
            pb_simples = (idx - 1) + abs(prev_s) / float(c_val)

        prev_d = cum_desc
        cum_desc += float(vp_val)
        if idx > 0 and pb_desc is None and cum_desc >= 0.0 and prev_d < 0.0 and vp_val > 0.0:
            pb_desc = (idx - 1) + abs(prev_d) / float(vp_val)

    # Índice de lucratividade (IL)
    pv_entradas = float(np.sum(vp_fluxos[1:]))
    investimento_inicial = abs(float(cf[0])) if cf[0] < 0 else 0.0
    il = (pv_entradas / investimento_inicial) if investimento_inicial > 0 else None

    # Curva VPL vs. Taxa para plotagem (0% até max(30%, 2*taxa))
    max_rate = max(30.0, taxa_desconto_pct * 2.2, (tir_pct or 20.0) * 1.4)
    max_rate = min(max_rate, 100.0)
    taxas_curva = np.linspace(0.0, max_rate, 21)
    curva_vpl = []
    for tx in taxas_curva:
        rt = float(tx) / 100.0
        val = float(np.sum(cf)) if abs(rt) < 1e-12 else float(np.sum(cf / ((1.0 + rt) ** t)))
        curva_vpl.append({"taxa_pct": arredondar(float(tx), 2), "vpl": arredondar(val, 2)})

    out: dict[str, Any] = {
        "resultado": {
            "vpl": arredondar(vpl, 2),
            "tir_pct": tir_pct,
            "tirm_pct": tirm_pct,
            "payback_simples_periodos": arredondar(pb_simples, 4) if pb_simples is not None else None,
            "payback_descontado_periodos": arredondar(pb_desc, 4) if pb_desc is not None else None,
            "indice_lucratividade": arredondar(il, 4) if il is not None else None,
            "viavel": bool(vpl >= 0.0),
        },
        "formula_latex": r"VPL = \sum_{t=0}^{n} \frac{CF_t}{(1+k)^t} \;;\; TIRM = \left(\frac{FV(CF^+,\,r_{\text{reinv}})}{|PV(CF^-,\,r_{\text{fin}})|}\right)^{1/n} - 1",
        "premissas": {
            "taxa_desconto_pct": taxa_desconto_pct,
            "taxa_financiamento_tirm_pct": arredondar(r_fin * 100.0, 4),
            "taxa_reinvestimento_tirm_pct": arredondar(r_reinv * 100.0, 4),
            "num_periodos": n,
        },
        "serie_ou_tabela": curva_vpl,
    }
    if aviso:
        out["aviso"] = aviso
    return out


def calcular_dcf(
    fluxos_projetados: list[float],
    taxa_desconto_pct: float,
    taxa_crescimento_perpetuo_g_pct: float,
    divida_liquida: float = 0.0,
    numero_acoes: float = 1.0,
    modelo: Literal["FCFF", "FCFE"] = "FCFF",
    passo_sensibilidade_pp: float = 1.0,
) -> dict[str, Any]:
    """
    DCF completo (FCFF -> Enterprise Value -> Equity Value; ou FCFE -> Equity Value direto)
    com Perpetuidade de Gordon e Matriz de Sensibilidade (Taxa × g).
    Validação estrita: se taxa_desconto <= g, lança ValueError (retornado como HTTP 400).
    """
    if not fluxos_projetados:
        raise ValueError("Informe ao menos um fluxo de caixa projetado.")
    if numero_acoes <= 0:
        raise ValueError("numero_acoes deve ser maior que zero.")

    wacc = taxa_desconto_pct / 100.0
    g = taxa_crescimento_perpetuo_g_pct / 100.0

    if wacc <= g:
        raise ValueError(
            f"Perpetuidade de Gordon inválida: a taxa de desconto ({taxa_desconto_pct:.2f}%) "
            f"deve ser estritamente maior que o crescimento perpétuo g ({taxa_crescimento_perpetuo_g_pct:.2f}%)."
        )

    cf = np.asarray(fluxos_projetados, dtype=float)
    n = len(cf)
    t = np.arange(1, n + 1, dtype=float)
    vp_fluxos = cf / ((1.0 + wacc) ** t)
    soma_vp_explicito = float(np.sum(vp_fluxos))

    valor_terminal = float(cf[-1]) * (1.0 + g) / (wacc - g)
    vp_terminal = valor_terminal / ((1.0 + wacc) ** n)

    valor_total = soma_vp_explicito + vp_terminal
    if modelo == "FCFF":
        enterprise_value = valor_total
        equity_value = enterprise_value - divida_liquida
    else:
        equity_value = valor_total
        enterprise_value = equity_value + divida_liquida

    preco_justo_acao = equity_value / numero_acoes

    # Matriz de Sensibilidade 5x5: taxa_desconto (-2..+2 passos) x g (-2..+2 passos)
    offsets = [-2, -1, 0, 1, 2]
    wacc_grid = [taxa_desconto_pct + k * passo_sensibilidade_pp for k in offsets]
    g_grid = [taxa_crescimento_perpetuo_g_pct + k * (passo_sensibilidade_pp * 0.5) for k in offsets]

    matriz: list[dict[str, Any]] = []
    for w_pct in wacc_grid:
        row: dict[str, Any] = {"taxa_pct": arredondar(w_pct, 2), "valores": {}}
        w_val = w_pct / 100.0
        for g_pct in g_grid:
            g_val = g_pct / 100.0
            key = f"g={arredondar(g_pct, 2)}%"
            if w_val <= g_val or w_val <= -0.99:
                row["valores"][key] = None
            else:
                vp_exp = float(np.sum(cf / ((1.0 + w_val) ** t)))
                vt = float(cf[-1]) * (1.0 + g_val) / (w_val - g_val)
                vp_vt = vt / ((1.0 + w_val) ** n)
                eq = (vp_exp + vp_vt - divida_liquida) if modelo == "FCFF" else (vp_exp + vp_vt)
                row["valores"][key] = arredondar(eq / numero_acoes, 2)
        matriz.append(row)

    return {
        "resultado": {
            "modelo": modelo,
            "vp_fluxos_explicitos": arredondar(soma_vp_explicito, 2),
            "valor_terminal_nominal": arredondar(valor_terminal, 2),
            "vp_valor_terminal": arredondar(vp_terminal, 2),
            "peso_terminal_pct": arredondar((vp_terminal / valor_total) * 100.0, 2) if abs(valor_total) > 1e-9 else 0.0,
            "enterprise_value": arredondar(enterprise_value, 2),
            "equity_value": arredondar(equity_value, 2),
            "preco_justo_por_acao": arredondar(preco_justo_acao, 4),
        },
        "formula_latex": r"EV = \sum_{t=1}^{n}\frac{FCFF_t}{(1+WACC)^t} + \frac{FCFF_n(1+g)}{(WACC - g)(1+WACC)^n} \;;\; \text{Equity} = EV - \text{Dívida Líq.}",
        "premissas": {
            "modelo": modelo,
            "taxa_desconto_pct": taxa_desconto_pct,
            "crescimento_perpetuo_g_pct": taxa_crescimento_perpetuo_g_pct,
            "divida_liquida": divida_liquida,
            "numero_acoes": numero_acoes,
            "horizonte_anos": n,
        },
        "serie_ou_tabela": matriz,
    }


def calcular_multiplos(
    preco_acao: float,
    numero_acoes: float,
    divida_bruta: float,
    caixa: float,
    receita_liquida: float,
    ebitda: float,
    lucro_liquido: float,
    patrimonio_liquido: float,
    dividendos_anuais_totais: float = 0.0,
) -> dict[str, Any]:
    """Múltiplos fundamentalistas de mercado (EV/EBITDA, EV/Receita, P/L, P/VP, DY, Earnings Yield)."""
    if preco_acao <= 0 or numero_acoes <= 0:
        raise ValueError("preco_acao e numero_acoes devem ser positivos.")

    market_cap = preco_acao * numero_acoes
    divida_liquida = divida_bruta - caixa
    ev = market_cap + divida_liquida

    ev_ebitda = (ev / ebitda) if abs(ebitda) > 1e-9 else None
    ev_receita = (ev / receita_liquida) if abs(receita_liquida) > 1e-9 else None
    p_l = (market_cap / lucro_liquido) if abs(lucro_liquido) > 1e-9 else None
    p_vp = (market_cap / patrimonio_liquido) if abs(patrimonio_liquido) > 1e-9 else None
    dy = (dividendos_anuais_totais / market_cap) * 100.0
    ey = (lucro_liquido / market_cap) * 100.0
    dl_ebitda = (divida_liquida / ebitda) if abs(ebitda) > 1e-9 else None

    return {
        "resultado": {
            "valor_de_mercado": arredondar(market_cap, 2),
            "divida_liquida": arredondar(divida_liquida, 2),
            "enterprise_value": arredondar(ev, 2),
            "ev_ebitda": arredondar(ev_ebitda, 2) if ev_ebitda is not None else None,
            "ev_receita": arredondar(ev_receita, 2) if ev_receita is not None else None,
            "p_l": arredondar(p_l, 2) if p_l is not None else None,
            "p_vp": arredondar(p_vp, 2) if p_vp is not None else None,
            "dividend_yield_pct": arredondar(dy, 2),
            "earnings_yield_pct": arredondar(ey, 2),
            "divida_liquida_ebitda": arredondar(dl_ebitda, 2) if dl_ebitda is not None else None,
        },
        "formula_latex": r"EV = \text{Market Cap} + D_{\text{bruta}} - \text{Caixa} \;;\; \frac{EV}{EBITDA} \;;\; \frac{P}{L} = \frac{\text{Market Cap}}{LL}",
        "premissas": {
            "preco_acao": preco_acao,
            "numero_acoes": numero_acoes,
        },
        "serie_ou_tabela": [
            {"multiplo": "EV / EBITDA", "valor": arredondar(ev_ebitda, 2) if ev_ebitda is not None else None},
            {"multiplo": "EV / Receita", "valor": arredondar(ev_receita, 2) if ev_receita is not None else None},
            {"multiplo": "P / L", "valor": arredondar(p_l, 2) if p_l is not None else None},
            {"multiplo": "P / VP", "valor": arredondar(p_vp, 2) if p_vp is not None else None},
            {"multiplo": "Dividend Yield (%)", "valor": arredondar(dy, 2)},
            {"multiplo": "Dívida Líq. / EBITDA", "valor": arredondar(dl_ebitda, 2) if dl_ebitda is not None else None},
        ],
    }
