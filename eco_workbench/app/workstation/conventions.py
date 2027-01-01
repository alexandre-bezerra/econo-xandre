"""
Convenções numéricas, contagem de dias do mercado brasileiro (DU/252, DC/365, DC/360),
parser de vetores colados do Excel e solvers numéricos robustos (Brent + Newton-Raphson).
"""

from __future__ import annotations

import math
import re
from typing import Callable, Literal, Sequence, Union

import numpy as np
from scipy.optimize import brentq, newton

BaseContagem = Literal["252", "365", "360"]

BASE_DENOMINATOR: dict[str, float] = {
    "252": 252.0,
    "365": 365.0,
    "360": 360.0,
}

BASE_LABEL: dict[str, str] = {
    "252": "DU/252 (Dias Úteis — padrão ANBIMA/B3)",
    "365": "DC/365 (Dias Corridos — ano civil)",
    "360": "DC/360 (Dias Corridos — ano comercial)",
}


def fator_tempo(dias: int | float, base: BaseContagem = "252") -> float:
    """Retorna a fração de ano t = dias / base conforme convenção escolhida."""
    if base not in BASE_DENOMINATOR:
        raise ValueError(f"Base inválida '{base}'. Use '252', '365' ou '360'.")
    return float(dias) / BASE_DENOMINATOR[base]


def arredondar(valor: float, casas: int = 6) -> float:
    """Arredondamento seguro contra -0.0 e NaN/Inf."""
    if not math.isfinite(valor):
        raise ValueError("Resultado numérico não finito (NaN ou Inf).")
    r = round(float(valor), casas)
    return 0.0 if r == 0.0 else r


def parse_numeric_vector(raw: Union[str, Sequence[float | int]]) -> list[float]:
    """
    Aceita lista numérica OU string colada diretamente do Excel/Sheets
    (separada por quebra de linha, tabulação, ponto e vírgula, vírgula ou espaços),
    tratando números em formato pt-BR (ex.: '1.250,50' ou '45,90') e en-US ('1250.50').
    """
    if isinstance(raw, (list, tuple, np.ndarray)):
        return [float(x) for x in raw]
    if not isinstance(raw, str):
        raise ValueError("Entrada vetorial inválida: informe lista numérica ou texto.")

    text = raw.strip()
    if not text:
        return []

    # Remove símbolos de moeda (R$, $) mantendo sinais e dígitos
    cleaned = re.sub(r"[rR]\$\s*|\$", "", text)

    # Se contém quebra de linha, tabulação ou ponto e vírgula, usamos esses como delimitadores principais
    if re.search(r"[\n\r\t;]", cleaned):
        tokens = [t.strip() for t in re.split(r"[\n\r\t;]+", cleaned) if t.strip()]
    else:
        # Se há vírgulas seguidas de espaço ou múltiplas vírgulas sem ponto decimal ambíguo:
        # Caso 1: "100, 200, 300" ou "-1000,400,500" -> delimitador vírgula
        # Caso 2: "10,5 20,3 30,1" -> delimitador espaço com decimal vírgula
        if re.search(r"\s+", cleaned) and re.search(r"\d,\d", cleaned) and not re.search(r",\s+", cleaned):
            tokens = [t.strip() for t in re.split(r"\s+", cleaned) if t.strip()]
        else:
            tokens = [t.strip() for t in re.split(r"[\s,]+", cleaned) if t.strip()]

    values: list[float] = []
    for tok in tokens:
        t = tok.replace("%", "").strip()
        if not t:
            continue
        # Detecta formato pt-BR: "1.234,56" -> "1234.56" ou "45,90" -> "45.90"
        if "," in t and "." in t:
            if t.rfind(",") > t.rfind("."):
                t = t.replace(".", "").replace(",", ".")
            else:
                t = t.replace(",", "")
        elif "," in t:
            t = t.replace(",", ".")
        try:
            val = float(t)
        except ValueError as exc:
            raise ValueError(f"Valor numérico inválido na série: '{tok}'") from exc
        if not math.isfinite(val):
            raise ValueError(f"Valor não finito na série: '{tok}'")
        values.append(val)
    return values


def solve_rate(
    f: Callable[[float], float],
    f_prime: Callable[[float], float] | None = None,
    low: float = -0.9999,
    high: float = 10.0,
    guess: float = 0.05,
    tol: float = 1e-10,
) -> float | None:
    """
    Solver numérico robusto para TIR, CET e YTM.
    Tenta `scipy.optimize.brentq` varrendo subintervalos com troca de sinal (evita divergência),
    com fallback para `scipy.optimize.newton` (Newton-Raphson) quando necessário.
    """
    # Grade adaptativa de brackets para localizar raiz positiva/econômica prioritariamente
    grid = [
        -0.999, -0.95, -0.8, -0.5, -0.25, -0.1, -0.02, 0.0,
        0.005, 0.01, 0.02, 0.05, 0.10, 0.20, 0.50, 1.0, 2.0, 5.0, high,
    ]
    grid = sorted(set(x for x in grid if low <= x <= high))

    # Prioriza brackets contendo 0 ou taxas positivas razoáveis
    brackets: list[tuple[float, float]] = []
    for a, b in zip(grid[:-1], grid[1:]):
        try:
            fa, fb = f(a), f(b)
        except (ZeroDivisionError, OverflowError, ValueError):
            continue
        if not (math.isfinite(fa) and math.isfinite(fb)):
            continue
        if abs(fa) < tol:
            return float(a)
        if abs(fb) < tol:
            return float(b)
        if fa * fb < 0.0:
            brackets.append((a, b))

    # Ordena brackets pela proximidade ao palpite inicial (tipicamente taxa econômica)
    brackets.sort(key=lambda pair: abs(0.5 * (pair[0] + pair[1]) - guess))

    for a, b in brackets:
        try:
            root = float(brentq(f, a, b, xtol=tol, rtol=tol, maxiter=200))
            if math.isfinite(root) and root > -1.0:
                return root
        except (ValueError, RuntimeError):
            continue

    # Fallback: Newton-Raphson com derivada analítica (quando fornecida) ou secante
    for x0 in (guess, 0.01, 0.1, 0.0, -0.05):
        try:
            root = float(newton(f, x0=x0, fprime=f_prime, tol=tol, maxiter=150))
            if math.isfinite(root) and root > -0.9999 and abs(f(root)) < 1e-5:
                return root
        except (RuntimeError, OverflowError, ZeroDivisionError, ValueError):
            continue

    return None


def aliquota_ir_regressivo(dias_corridos: int) -> float:
    """Tabela regressiva de IR da Renda Fixa brasileira (Lei 11.033/2004)."""
    if dias_corridos <= 180:
        return 0.225
    if dias_corridos <= 360:
        return 0.200
    if dias_corridos <= 720:
        return 0.175
    return 0.150
