"""
Módulo 1 — Matemática Financeira (MatFin):
- Equivalência de taxas (DU/252, DC/365, DC/360) e Taxa Real de Fisher
- TVM completo (PV, FV, PMT, N, i) com tratamento exato de taxa zero
- Desconto Racional (por dentro) e Comercial/Bancário (por fora)
- Duration de Macaulay, Duration Modificada e Convexidade de fluxos
"""

from __future__ import annotations

import math
from typing import Any, Literal

import numpy as np

from .conventions import (
    BASE_DENOMINATOR,
    BASE_LABEL,
    BaseContagem,
    arredondar,
    fator_tempo,
    solve_rate,
)


def converter_taxas(
    taxa_anual_pct: float,
    dias_periodo: int = 21,
    base: BaseContagem = "252",
    inflacao_anual_pct: float | None = None,
) -> dict[str, Any]:
    """
    Converte taxa anual composta em taxa equivalente para `dias_periodo` na base informada
    (ex.: 12% a.a. base 252 <-> 21 dias úteis), além da taxa diária, mensal padrão e taxa real (Fisher).
    """
    if dias_periodo <= 0:
        raise ValueError("dias_periodo deve ser maior que zero.")
    i_anual = taxa_anual_pct / 100.0
    if i_anual <= -1.0:
        raise ValueError("A taxa anual deve ser maior que -100%.")

    t = fator_tempo(dias_periodo, base)
    denom = BASE_DENOMINATOR[base]

    taxa_periodo = (1.0 + i_anual) ** t - 1.0
    taxa_diaria = (1.0 + i_anual) ** (1.0 / denom) - 1.0
    taxa_mensal_padrao = (1.0 + i_anual) ** (1.0 / 12.0) - 1.0
    taxa_semestral = (1.0 + i_anual) ** 0.5 - 1.0

    # Conversão cruzada aproximada DU/252 <-> DC/365
    fator_anual = 1.0 + i_anual
    resultado: dict[str, Any] = {
        "taxa_anual_pct": arredondar(taxa_anual_pct, 6),
        "taxa_periodo_pct": arredondar(taxa_periodo * 100.0, 6),
        "taxa_diaria_pct": arredondar(taxa_diaria * 100.0, 6),
        "taxa_mensal_12_pct": arredondar(taxa_mensal_padrao * 100.0, 6),
        "taxa_semestral_pct": arredondar(taxa_semestral * 100.0, 6),
        "fator_capitalizacao_periodo": arredondar((1.0 + i_anual) ** t, 8),
        "fator_tempo_t": arredondar(t, 8),
    }

    formula = r"i_p = (1 + i_a)^{\frac{d}{B}} - 1"
    premissas: dict[str, Any] = {
        "base": BASE_LABEL[base],
        "dias_periodo": dias_periodo,
        "capitalizacao": "Composta (exponencial)",
    }

    if inflacao_anual_pct is not None:
        pi = inflacao_anual_pct / 100.0
        if pi <= -1.0:
            raise ValueError("A inflação anual deve ser maior que -100%.")
        i_real = (fator_anual / (1.0 + pi)) - 1.0
        resultado["taxa_real_fisher_pct"] = arredondar(i_real * 100.0, 6)
        resultado["diferenca_nominal_inflacao_pp"] = arredondar(taxa_anual_pct - inflacao_anual_pct, 6)
        formula = r"i_p = (1 + i_a)^{\frac{d}{B}} - 1 \;;\; i_{\text{real}} = \frac{1 + i_{\text{nom}}}{1 + \pi} - 1"
        premissas["inflacao_anual_pct"] = inflacao_anual_pct

    # Curva de capitalização acumulada em 12 passos até 1 ano
    passos = np.linspace(0, denom, 13)
    serie = [
        {
            "passo": idx,
            "dias": int(round(d)),
            "fator": arredondar((1.0 + i_anual) ** (d / denom), 6),
            "rendimento_acum_pct": arredondar(((1.0 + i_anual) ** (d / denom) - 1.0) * 100.0, 4),
        }
        for idx, d in enumerate(passos)
    ]

    return {
        "resultado": resultado,
        "formula_latex": formula,
        "premissas": premissas,
        "serie_ou_tabela": serie,
    }


def calcular_tvm(
    resolver: Literal["FV", "PV", "PMT", "N", "RATE"],
    pv: float = 0.0,
    fv: float = 0.0,
    pmt: float = 0.0,
    n: float = 12.0,
    taxa_periodo_pct: float = 1.0,
    antecipado: bool = False,
) -> dict[str, Any]:
    """
    Valor do Dinheiro no Tempo (TVM) completo no padrão HP-12C (convenção de sinal algébrica:
    entradas positivas, saídas negativas — ou resolução direta de capitalização).
    Equação fundamental: PV*(1+i)^n + PMT*(1+i*tipo)*((1+i)^n - 1)/i + FV = 0.
    """
    tipo = 1.0 if antecipado else 0.0
    i = taxa_periodo_pct / 100.0

    def tvm_eq(rate: float, pv_v: float, pmt_v: float, fv_v: float, n_v: float) -> float:
        if abs(rate) < 1e-12:
            return pv_v + pmt_v * n_v + fv_v
        fator = (1.0 + rate) ** n_v
        return pv_v * fator + pmt_v * (1.0 + rate * tipo) * ((fator - 1.0) / rate) + fv_v

    valor_resolvido: float
    formula: str
    aviso: str | None = None

    if resolver == "FV":
        if abs(i) < 1e-12:
            fv_calc = -(pv + pmt * n)
        else:
            fator = (1.0 + i) ** n
            fv_calc = -(pv * fator + pmt * (1.0 + i * tipo) * ((fator - 1.0) / i))
        valor_resolvido = fv_calc
        fv = fv_calc
        formula = r"FV = -\left[PV(1+i)^n + PMT(1+i\cdot k)\frac{(1+i)^n - 1}{i}\right]"
    elif resolver == "PV":
        if abs(i) < 1e-12:
            pv_calc = -(fv + pmt * n)
        else:
            fator = (1.0 + i) ** n
            pv_calc = -(fv + pmt * (1.0 + i * tipo) * ((fator - 1.0) / i)) / fator
        valor_resolvido = pv_calc
        pv = pv_calc
        formula = r"PV = -\frac{FV + PMT(1+i\cdot k)\frac{(1+i)^n - 1}{i}}{(1+i)^n}"
    elif resolver == "PMT":
        if n <= 0:
            raise ValueError("Número de períodos N deve ser maior que zero.")
        if abs(i) < 1e-12:
            pmt_calc = -(pv + fv) / n
        else:
            fator = (1.0 + i) ** n
            pmt_calc = -(pv * fator + fv) / ((1.0 + i * tipo) * ((fator - 1.0) / i))
        valor_resolvido = pmt_calc
        pmt = pmt_calc
        formula = r"PMT = -\frac{PV(1+i)^n + FV}{(1+i\cdot k)\frac{(1+i)^n - 1}{i}}"
    elif resolver == "N":
        if abs(i) < 1e-12:
            if abs(pmt) < 1e-12:
                raise ValueError("Com taxa zero e PMT zero não é possível resolver N.")
            n_calc = -(pv + fv) / pmt
        else:
            pmt_adj = pmt * (1.0 + i * tipo)
            num = pmt_adj - fv * i
            den = pmt_adj + pv * i
            if den == 0 or (num / den) <= 0:
                raise ValueError("Combinação de sinais de PV, PMT e FV sem solução real para N.")
            n_calc = math.log(num / den) / math.log(1.0 + i)
        valor_resolvido = n_calc
        n = n_calc
        formula = r"n = \frac{\ln\left(\frac{PMT(1+ik) - FV\cdot i}{PMT(1+ik) + PV\cdot i}\right)}{\ln(1+i)}"
    elif resolver == "RATE":
        if n <= 0:
            raise ValueError("Número de períodos N deve ser maior que zero.")
        root = solve_rate(lambda r: tvm_eq(r, pv, pmt, fv, n), guess=0.01)
        if root is None:
            aviso = "Não foi encontrada taxa real que satisfaça a equação TVM para os sinais informados."
            valor_resolvido = 0.0
        else:
            valor_resolvido = root * 100.0
            i = root
        formula = r"PV(1+i)^n + PMT(1+i\cdot k)\frac{(1+i)^n - 1}{i} + FV = 0"
    else:
        raise ValueError(f"Variável TVM inválida: {resolver}")

    # Gera evolução período a período (até 360 períodos)
    n_int = max(0, min(360, int(round(n))))
    serie: list[dict[str, Any]] = []
    saldo = -pv  # saldo acumulado sob a ótica do investidor/credor
    aportado = -pv
    serie.append({"periodo": 0, "aportado": arredondar(aportado, 2), "juros_acum": 0.0, "saldo": arredondar(saldo, 2)})
    for p in range(1, n_int + 1):
        if antecipado:
            saldo += -pmt
            aportado += -pmt
            juros = saldo * i
            saldo += juros
        else:
            juros = saldo * i
            saldo += juros + (-pmt)
            aportado += -pmt
        serie.append({
            "periodo": p,
            "aportado": arredondar(aportado, 2),
            "juros_acum": arredondar(saldo - aportado, 2),
            "saldo": arredondar(saldo, 2),
        })

    out: dict[str, Any] = {
        "resultado": {
            "variavel_resolvida": resolver,
            "valor_resolvido": arredondar(valor_resolvido, 6),
            "pv": arredondar(pv, 4),
            "fv": arredondar(fv, 4),
            "pmt": arredondar(pmt, 4),
            "n": arredondar(n, 4),
            "taxa_periodo_pct": arredondar(i * 100.0, 6),
        },
        "formula_latex": formula,
        "premissas": {
            "modalidade": "Antecipado (BGN, k=1)" if antecipado else "Postecipado (END, k=0)",
            "convencao_sinal": "Padrão HP-12C (saída de caixa negativa, entrada positiva)",
        },
        "serie_ou_tabela": serie,
    }
    if aviso:
        out["aviso"] = aviso
    return out


def calcular_desconto(
    valor_nominal: float,
    taxa_anual_pct: float,
    dias: int,
    base: BaseContagem = "360",
    tipo: Literal["RACIONAL_COMPOSTO", "RACIONAL_SIMPLES", "COMERCIAL_SIMPLES"] = "RACIONAL_COMPOSTO",
) -> dict[str, Any]:
    """Desconto Racional (composto ou simples — 'por dentro') e Comercial/Bancário ('por fora')."""
    if valor_nominal <= 0:
        raise ValueError("valor_nominal deve ser positivo.")
    if dias < 0:
        raise ValueError("dias não pode ser negativo.")
    t = fator_tempo(dias, base)
    i = taxa_anual_pct / 100.0

    if tipo == "COMERCIAL_SIMPLES":
        desconto = valor_nominal * i * t
        valor_atual = valor_nominal - desconto
        if valor_atual <= 0:
            raise ValueError("Desconto comercial excede ou iguala o valor nominal.")
        taxa_efetiva_anual = (valor_nominal / valor_atual) ** (1.0 / t) - 1.0 if t > 0 else 0.0
        formula = r"D_c = N \cdot d \cdot t \;;\; V_a = N(1 - d\cdot t)"
    elif tipo == "RACIONAL_SIMPLES":
        valor_atual = valor_nominal / (1.0 + i * t)
        desconto = valor_nominal - valor_atual
        taxa_efetiva_anual = (valor_nominal / valor_atual) ** (1.0 / t) - 1.0 if t > 0 else 0.0
        formula = r"V_a = \frac{N}{1 + i\cdot t} \;;\; D_r = N - V_a"
    else:
        valor_atual = valor_nominal / ((1.0 + i) ** t)
        desconto = valor_nominal - valor_atual
        taxa_efetiva_anual = i
        formula = r"V_a = \frac{N}{(1 + i)^{d/B}} \;;\; D = N - V_a"

    return {
        "resultado": {
            "valor_nominal": arredondar(valor_nominal, 2),
            "valor_liquido_atual": arredondar(valor_atual, 2),
            "desconto_rs": arredondar(desconto, 2),
            "desconto_pct": arredondar((desconto / valor_nominal) * 100.0, 4),
            "taxa_efetiva_anual_pct": arredondar(taxa_efetiva_anual * 100.0, 4),
        },
        "formula_latex": formula,
        "premissas": {
            "tipo_desconto": tipo,
            "base": BASE_LABEL[base],
            "prazo_dias": dias,
            "fator_tempo": arredondar(t, 6),
        },
        "serie_ou_tabela": [],
    }


def calcular_duration(
    fluxos: list[float],
    taxa_periodo_pct: float,
    periodos_por_ano: int = 1,
) -> dict[str, Any]:
    """
    Duration de Macaulay, Duration Modificada e Convexidade para uma sequência de fluxos futuros
    CF_1, CF_2, ..., CF_n (equiespaçados segundo `periodos_por_ano`).
    """
    if not fluxos or all(abs(c) < 1e-12 for c in fluxos):
        raise ValueError("Informe ao menos um fluxo de caixa futuro não nulo.")
    if periodos_por_ano <= 0:
        raise ValueError("periodos_por_ano deve ser positivo.")

    y = taxa_periodo_pct / 100.0
    if y <= -1.0:
        raise ValueError("Taxa de desconto deve ser maior que -100%.")

    t_arr = np.arange(1, len(fluxos) + 1, dtype=float)
    cf_arr = np.asarray(fluxos, dtype=float)
    disc = (1.0 + y) ** t_arr
    pv_arr = cf_arr / disc
    preco = float(np.sum(pv_arr))
    if preco <= 0.0:
        raise ValueError("O Valor Presente total dos fluxos deve ser positivo para calcular Duration.")

    pesos = pv_arr / preco
    mac_periodos = float(np.sum(t_arr * pesos))
    mac_anos = mac_periodos / periodos_por_ano
    mod_anos = mac_anos / (1.0 + y)
    convexidade = float(np.sum(pv_arr * t_arr * (t_arr + 1.0)) / (preco * ((1.0 + y) ** 2) * (periodos_por_ano ** 2)))

    tabela = [
        {
            "periodo": int(t),
            "tempo_anos": arredondar(t / periodos_por_ano, 4),
            "fluxo": arredondar(float(cf), 2),
            "vp": arredondar(float(pv), 2),
            "peso_pct": arredondar(float(w) * 100.0, 4),
            "t_x_peso": arredondar(float(t / periodos_por_ano * w), 6),
        }
        for t, cf, pv, w in zip(t_arr, cf_arr, pv_arr, pesos)
    ]

    return {
        "resultado": {
            "preco_vp": arredondar(preco, 2),
            "duration_macaulay_periodos": arredondar(mac_periodos, 4),
            "duration_macaulay_anos": arredondar(mac_anos, 4),
            "duration_modificada_anos": arredondar(mod_anos, 4),
            "convexidade": arredondar(convexidade, 4),
            "variacao_preco_choque_100bps_pct": arredondar((-mod_anos * 0.01 + 0.5 * convexidade * (0.01 ** 2)) * 100.0, 4),
        },
        "formula_latex": r"D_{\text{Mac}} = \frac{\sum t \cdot VP_t}{P} \;;\; D_{\text{Mod}} = \frac{D_{\text{Mac}}}{1 + y} \;;\; C = \frac{1}{P(1+y)^2}\sum t(t+1)VP_t",
        "premissas": {
            "taxa_por_periodo_pct": taxa_periodo_pct,
            "periodos_por_ano": periodos_por_ano,
            "num_fluxos": len(fluxos),
        },
        "serie_ou_tabela": tabela,
    }
