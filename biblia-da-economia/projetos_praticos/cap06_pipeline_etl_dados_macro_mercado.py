#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Capítulo 6 — Engenharia de Dados Econômicos e Financeiros: Python, SQL e Automação de APIs
Projeto Prático: Pipeline ETL Medalhão (Bronze -> Silver -> Gold), Banco Bi-Temporal
(Point-in-Time), Clientes de APIs Reais (BCB/SGS e FRED) e Motor de Data Contracts.

Obra: "A Bíblia Integrada da Economia, Finanças e Inteligência Decisória"

Características Técnicas:
- 100% biblioteca padrão Python (zero dependências externas obrigatórias).
- Arquitetura Medalhão completa em SQLite (em memória ou arquivo persistente).
- Suporte bi-temporal rigoroso (reference_date vs. available_date) para eliminar Look-Ahead Bias.
- Clientes HTTP resilientes (Rate Limiting, Retry com Exponential Backoff + Jitter e Cache local)
  para APIs oficiais do Banco Central do Brasil (SGS) e Federal Reserve de St. Louis (FRED).
- Modo offline determinístico com injeção controlada de anomalias reais de mercado
  (duplicatas, datas faltantes, split 2:1 não ajustado, dividendos, fat-finger outliers e
  revisões tardias de PIB/DFP) para auditar a eficácia do motor de Data Quality.
- SQL Analítico avançado (CTEs, Window Functions, ASOF / Point-in-Time Joins).
- Auditoria numérica comparando ponto flutuante IEEE 754 (float) vs. Decimal contábil.
- Observabilidade moderna de produção: Data Drift (PSI — Population Stability Index e
  Teste de Kolmogorov-Smirnov de 2 amostras) e Auditoria de Schema Evolution (estilo Iceberg/Delta).

Uso:
    python cap06_pipeline_etl_dados_macro_mercado.py
    python cap06_pipeline_etl_dados_macro_mercado.py --online
    python cap06_pipeline_etl_dados_macro_mercado.py --db-path dados_cap06.db --export-dir ./saida_gold
"""

from __future__ import annotations

import argparse
import csv
import dataclasses
import datetime as dt
from decimal import Decimal, ROUND_HALF_EVEN, getcontext
import hashlib
import json
import math
from pathlib import Path
import random
import sqlite3
import statistics
import sys
import time
from typing import Any, Dict, Iterable, List, Optional, Sequence, Tuple
import urllib.error
import urllib.parse
import urllib.request

# Precisão estendida para aritmética financeira contábil
getcontext().prec = 28


# =============================================================================
# 1. AUDITORIA NUMÉRICA: IEEE 754 (FLOAT) VS. DECIMAL EM FINANÇAS
# =============================================================================

@dataclasses.dataclass(frozen=True)
class PrecisionAuditResult:
    """Resultado da auditoria comparativa entre float binário IEEE 754 e Decimal."""
    classic_sum_float: float
    classic_sum_decimal: Decimal
    classic_float_equals_03: bool
    n_contracts: int
    principal_per_contract: Decimal
    annual_rate: Decimal
    business_days: int
    total_float_brl: float
    total_decimal_brl: Decimal
    cent_drift_brl: Decimal


def run_ieee754_vs_decimal_audit() -> PrecisionAuditResult:
    """
    Demonstra por que aritmética de ponto flutuante binário (IEEE 754) gera
    deriva contábil em carteiras de renda fixa e sistemas de liquidação.

    Cenário:
    - 100.000 contratos idênticos de CDB/LFT de R$ 10.000,10 cada (Total R$ 1.000.010.000,00)
    - Taxa CDI/Selic de 13,75% a.a. (base 252 dias úteis) capitalizada dia a dia por 21 dias úteis,
      com truncamento/arredondamento diário em centavos (padrão contábil bancário).
    """
    # Exemplo clássico binário
    classic_f = 0.1 + 0.2
    classic_d = Decimal("0.1") + Decimal("0.2")

    n_contracts = 100_000
    principal_d = Decimal("10000.10")
    principal_f = 10000.10
    annual_rate_d = Decimal("0.1375")
    annual_rate_f = 0.1375
    business_days = 21

    # Fator diário base 252 dias úteis
    daily_factor_f = (1.0 + annual_rate_f) ** (1.0 / 252.0)
    # Em Decimal: (1 + r)^(1/252) usando ln/exp de precisão alta (28 dígitos)
    daily_factor_d = ((Decimal("1") + annual_rate_d).ln() / Decimal("252")).exp()

    # Simulação de acumulação sequencial diária em 100.000 posições somadas em float
    # (reproduzindo erro típico de acumulação em planilhas/scripts que somam posições em float)
    acc_float = 0.0
    pos_f = principal_f
    for _ in range(business_days):
        pos_f = pos_f * daily_factor_f
    for _ in range(n_contracts):
        acc_float += pos_f

    # Simulação exata em Decimal com arredondamento bancário (ROUND_HALF_EVEN) na liquidação
    pos_d = principal_d
    for _ in range(business_days):
        pos_d = pos_d * daily_factor_d
    pos_d_settled = pos_d.quantize(Decimal("0.01"), rounding=ROUND_HALF_EVEN)
    acc_decimal = pos_d_settled * Decimal(n_contracts)

    drift = abs(Decimal(f"{acc_float:.2f}") - acc_decimal)

    return PrecisionAuditResult(
        classic_sum_float=classic_f,
        classic_sum_decimal=classic_d,
        classic_float_equals_03=(classic_f == 0.3),
        n_contracts=n_contracts,
        principal_per_contract=principal_d,
        annual_rate=annual_rate_d,
        business_days=business_days,
        total_float_brl=acc_float,
        total_decimal_brl=acc_decimal,
        cent_drift_brl=drift,
    )


# =============================================================================
# 2. CLIENTES DE APIs REAIS (RESILIÊNCIA: RATE LIMIT, RETRY, BACKOFF E CACHE)
# =============================================================================

class ResilientHTTPClient:
    """
    Cliente HTTP stdlib com boas práticas de Engenharia de Dados:
    - User-Agent explícito (obrigatório em APIs como SEC EDGAR e recomendado no BCB/FRED).
    - Rate limiting cooperativo (intervalo mínimo entre requisições).
    - Retry com Exponential Backoff + Jitter aleatório para falhas transitórias (429, 5xx).
    - Cache local em disco com TTL configurável para evitar chamadas redundantes.
    """

    def __init__(
        self,
        cache_dir: Optional[Path] = None,
        cache_ttl_seconds: int = 86_400,
        min_request_interval_sec: float = 0.35,
        max_retries: int = 3,
        base_backoff_sec: float = 0.8,
        timeout_sec: float = 12.0,
        user_agent: str = "BibliaEconomiaQuantitativa/1.0 (DataEngineeringPipeline; Python-urllib)",
    ) -> None:
        self.cache_dir = cache_dir
        self.cache_ttl_seconds = cache_ttl_seconds
        self.min_request_interval_sec = min_request_interval_sec
        self.max_retries = max_retries
        self.base_backoff_sec = base_backoff_sec
        self.timeout_sec = timeout_sec
        self.user_agent = user_agent
        self._last_request_ts = 0.0
        if self.cache_dir is not None:
            self.cache_dir.mkdir(parents=True, exist_ok=True)

    def _cache_path(self, url: str) -> Optional[Path]:
        if self.cache_dir is None:
            return None
        digest = hashlib.sha256(url.encode("utf-8")).hexdigest()[:24]
        return self.cache_dir / f"http_cache_{digest}.txt"

    def _read_cache(self, url: str) -> Optional[str]:
        path = self._cache_path(url)
        if path is None or not path.exists():
            return None
        age = time.time() - path.stat().st_mtime
        if age <= self.cache_ttl_seconds:
            return path.read_text(encoding="utf-8")
        return None

    def _write_cache(self, url: str, text: str) -> None:
        path = self._cache_path(url)
        if path is not None:
            path.write_text(text, encoding="utf-8")

    def get_text(self, url: str) -> str:
        """Executa GET resiliente com cache, rate limit e backoff exponencial."""
        cached = self._read_cache(url)
        if cached is not None:
            return cached

        last_exc: Optional[Exception] = None
        for attempt in range(self.max_retries + 1):
            # Rate limiting cooperativo
            elapsed = time.time() - self._last_request_ts
            if elapsed < self.min_request_interval_sec:
                time.sleep(self.min_request_interval_sec - elapsed)

            req = urllib.request.Request(
                url,
                headers={
                    "User-Agent": self.user_agent,
                    "Accept": "application/json, text/csv, */*",
                },
            )
            try:
                self._last_request_ts = time.time()
                with urllib.request.urlopen(req, timeout=self.timeout_sec) as resp:
                    status = getattr(resp, "status", 200)
                    body = resp.read().decode("utf-8", errors="replace")
                    if 200 <= status < 300:
                        self._write_cache(url, body)
                        return body
                    raise urllib.error.HTTPError(url, status, "Non-2xx status", resp.headers, None)
            except urllib.error.HTTPError as exc:
                last_exc = exc
                # Retry apenas em 429 (Too Many Requests) ou 5xx (erros transitórios de servidor)
                if exc.code not in (429, 500, 502, 503, 504) or attempt == self.max_retries:
                    raise
            except (urllib.error.URLError, TimeoutError, OSError) as exc:
                last_exc = exc
                if attempt == self.max_retries:
                    raise

            # Exponential backoff com full jitter
            delay = min(15.0, self.base_backoff_sec * (2 ** attempt)) + random.uniform(0.05, 0.35)
            time.sleep(delay)

        raise RuntimeError(f"Falha ao obter URL após retries: {url}") from last_exc


class BCBSGSClient:
    """
    Cliente oficial para a API do Sistema Gerenciador de Séries Temporais (SGS)
    do Banco Central do Brasil.

    Códigos canônicos:
    - 432: Taxa de juros - Meta Selic definida pelo Copom (% a.a.)
    - 433: Índice Nacional de Preços ao Consumidor Amplo - IPCA (var. % mensal)
    - 1:   Taxa de câmbio - Livre - Dólar americano (venda) - PTAX (R$/US$)
    - 4380: PIB mensal - Valores correntes (R$ milhões)
    """

    BASE_URL = "https://api.bcb.gov.br/dados/serie/bcdata.sgs.{codigo}/dados"

    def __init__(self, http_client: ResilientHTTPClient) -> None:
        self.http = http_client

    def fetch_series(
        self,
        codigo: int,
        start_date: dt.date,
        end_date: dt.date,
        series_code: str,
        publication_lag_days: int = 0,
    ) -> List[Dict[str, Any]]:
        """Coleta série do BCB/SGS e converte para o formato bi-temporal da camada Bronze."""
        params = urllib.parse.urlencode({
            "formato": "json",
            "dataInicial": start_date.strftime("%d/%m/%Y"),
            "dataFinal": end_date.strftime("%d/%m/%Y"),
        })
        url = f"{self.BASE_URL.format(codigo=codigo)}?{params}"
        raw_text = self.http.get_text(url)
        payload = json.loads(raw_text)

        records: List[Dict[str, Any]] = []
        for item in payload:
            # Formato BCB: {"data": "01/01/2024", "valor": "11.75"}
            ref_date = dt.datetime.strptime(item["data"], "%d/%m/%Y").date()
            avail_date = ref_date + dt.timedelta(days=publication_lag_days)
            records.append({
                "source_system": f"BCB_SGS_{codigo}",
                "series_code": series_code,
                "reference_date": ref_date.isoformat(),
                "available_date": avail_date.isoformat(),
                "revision_num": 1,
                "raw_value": str(item["valor"]),
                "raw_payload": json.dumps(item, ensure_ascii=False),
            })
        return records


class FREDClient:
    """
    Cliente para séries públicas do Federal Reserve Bank of St. Louis (FRED).
    Usa o endpoint público CSV `fredgraph.csv` (não exige chave de API) e
    documenta o padrão compatível com a API JSON oficial (`api.stlouisfed.org/fred/series/observations`).
    """

    PUBLIC_CSV_URL = "https://fred.stlouisfed.org/graph/fredgraph.csv?id={series_id}"

    def __init__(self, http_client: ResilientHTTPClient) -> None:
        self.http = http_client

    def fetch_series(
        self,
        fred_id: str,
        start_date: dt.date,
        end_date: dt.date,
        series_code: str,
        publication_lag_days: int = 1,
    ) -> List[Dict[str, Any]]:
        url = self.PUBLIC_CSV_URL.format(series_id=urllib.parse.quote(fred_id))
        raw_text = self.http.get_text(url)
        reader = csv.reader(raw_text.splitlines())
        header = next(reader, None)
        if not header or len(header) < 2:
            return []

        records: List[Dict[str, Any]] = []
        for row in reader:
            if len(row) < 2 or not row[0] or row[1] in ("", "."):
                continue
            ref_date = dt.date.fromisoformat(row[0])
            if not (start_date <= ref_date <= end_date):
                continue
            avail_date = ref_date + dt.timedelta(days=publication_lag_days)
            records.append({
                "source_system": f"FRED_{fred_id}",
                "series_code": series_code,
                "reference_date": ref_date.isoformat(),
                "available_date": avail_date.isoformat(),
                "revision_num": 1,
                "raw_value": row[1].strip(),
                "raw_payload": json.dumps({"date": row[0], "value": row[1].strip()}),
            })
        return records


# =============================================================================
# 3. GERADOR OFFLINE REALISTA (COM ANOMALIAS DE DADOS INJETADAS INTENCIONALMENTE)
# =============================================================================

class OfflineMacroMarketGenerator:
    """
    Gera um ecossistema realista e determinístico de dados macroeconômicos (Brasil + EUA),
    fundamentos contábeis (CVM DFP/ITR) e cotações diárias de ações (2023-2025), com
    armadilhas clássicas de engenharia de dados injetadas deliberadamente:

    1. Duplicatas exatas/tardias no feed de preços (3 registros duplicados).
    2. Falhas de calendário / missing values no feed de preços (2 pregões faltantes).
    3. Desdobramento (Split 2:1) em 2024-09-16 não ajustado no preço bruto.
    4. Dividendo em dinheiro (R$ 2,40/ação) ex-date em 2025-04-15.
    5. Dois outliers espúrios ("fat-finger" / erro de casa decimal e queda falsa de -46%).
    6. Revisões bi-temporais de PIB Trimestral (v1 inicial -> v2 -> v3 revisada meses depois)
       e atraso regulatório real na entrega de DFP/ITR na CVM (42 a 78 dias após fechamento).
    """

    def __init__(self, seed: int = 42) -> None:
        self.rng = random.Random(seed)

    @staticmethod
    def _month_end(year: int, month: int) -> dt.date:
        if month == 12:
            return dt.date(year, 12, 31)
        return dt.date(year, month + 1, 1) - dt.timedelta(days=1)

    @staticmethod
    def _next_month_day(year: int, month: int, day: int) -> dt.date:
        if month == 12:
            return dt.date(year + 1, 1, day)
        return dt.date(year, month + 1, day)

    def generate_macro_records(self) -> List[Dict[str, Any]]:
        """Gera 36 meses (2023-01 a 2025-12) de Selic, IPCA, PTAX, Fed Funds e PIB bi-temporal."""
        records: List[Dict[str, Any]] = []

        # Trajetória macro realista 2023-2025 (36 meses)
        selic_path = [
            13.75, 13.75, 13.75, 13.75, 13.75, 13.75, 13.75, 13.25, 12.75, 12.75, 12.25, 11.75,  # 2023
            11.25, 11.25, 10.75, 10.75, 10.50, 10.50, 10.50, 10.50, 10.75, 10.75, 11.25, 12.25,  # 2024
            13.25, 13.25, 14.25, 14.25, 14.75, 14.75, 15.00, 15.00, 14.75, 14.50, 14.25, 14.00,  # 2025
        ]
        ipca_path = [
            0.53, 0.84, 0.71, 0.61, 0.23, -0.08, 0.12, 0.23, 0.26, 0.24, 0.28, 0.56,  # 2023 (~4.62% a.a.)
            0.42, 0.83, 0.16, 0.38, 0.46, 0.21, 0.38, -0.02, 0.44, 0.56, 0.39, 0.52,  # 2024 (~4.83% a.a.)
            0.35, 0.68, 0.41, 0.39, 0.33, 0.24, 0.28, 0.18, 0.34, 0.42, 0.36, 0.44,   # 2025 (~4.51% a.a.)
        ]
        ptax_path = [
            5.10, 5.21, 5.08, 5.00, 5.07, 4.82, 4.74, 4.92, 5.01, 5.06, 4.91, 4.84,   # 2023
            4.95, 4.98, 5.00, 5.17, 5.24, 5.56, 5.66, 5.63, 5.45, 5.78, 6.00, 6.19,   # 2024
            5.88, 5.79, 5.74, 5.68, 5.62, 5.55, 5.51, 5.48, 5.44, 5.40, 5.36, 5.32,   # 2025
        ]
        fedfunds_path = [
            4.50, 4.75, 4.75, 5.00, 5.25, 5.25, 5.50, 5.50, 5.50, 5.50, 5.50, 5.50,   # 2023
            5.50, 5.50, 5.50, 5.50, 5.50, 5.50, 5.50, 5.50, 5.00, 5.00, 4.75, 4.50,   # 2024
            4.50, 4.50, 4.50, 4.25, 4.25, 4.25, 4.00, 4.00, 4.00, 3.75, 3.75, 3.75,   # 2025
        ]

        idx = 0
        for year in (2023, 2024, 2025):
            for month in range(1, 13):
                ref_dt = self._month_end(year, month)
                ipca_avail = self._next_month_day(year, month, 10)

                # Selic (conhecida na própria data)
                records.append({
                    "source_system": "BCB_SGS_432_OFFLINE",
                    "series_code": "BR_SELIC_META",
                    "reference_date": ref_dt.isoformat(),
                    "available_date": ref_dt.isoformat(),
                    "revision_num": 1,
                    "raw_value": f"{selic_path[idx]:.2f}",
                    "raw_payload": json.dumps({"sgs": 432, "ref": ref_dt.isoformat(), "val": selic_path[idx]}),
                })

                # IPCA mensal (divulgado pelo IBGE por volta do dia 10 do mês seguinte)
                records.append({
                    "source_system": "BCB_SGS_433_OFFLINE",
                    "series_code": "BR_IPCA_MOM",
                    "reference_date": ref_dt.isoformat(),
                    "available_date": ipca_avail.isoformat(),
                    "revision_num": 1,
                    "raw_value": f"{ipca_path[idx]:.2f}",
                    "raw_payload": json.dumps({"sgs": 433, "ref": ref_dt.isoformat(), "val": ipca_path[idx]}),
                })

                # PTAX (conhecida no fechamento do mês)
                records.append({
                    "source_system": "BCB_SGS_1_OFFLINE",
                    "series_code": "BR_PTAX_USD",
                    "reference_date": ref_dt.isoformat(),
                    "available_date": ref_dt.isoformat(),
                    "revision_num": 1,
                    "raw_value": f"{ptax_path[idx]:.4f}",
                    "raw_payload": json.dumps({"sgs": 1, "ref": ref_dt.isoformat(), "val": ptax_path[idx]}),
                })

                # Fed Funds (FRED)
                records.append({
                    "source_system": "FRED_FEDFUNDS_OFFLINE",
                    "series_code": "US_FEDFUNDS",
                    "reference_date": ref_dt.isoformat(),
                    "available_date": self._next_month_day(year, month, 2).isoformat(),
                    "revision_num": 1,
                    "raw_value": f"{fedfunds_path[idx]:.2f}",
                    "raw_payload": json.dumps({"fred": "FEDFUNDS", "ref": ref_dt.isoformat(), "val": fedfunds_path[idx]}),
                })
                idx += 1

        # PIB Trimestral YoY (%) com REVISÕES BI-TEMPORAIS REAIS (v1 -> v2 -> v3)
        # Ilustra o fenômeno clássico das Contas Nacionais (IBGE/BEA):
        # a leitura preliminar (v1) frequentemente difere em +/- 0.6 a 1.1 p.p. da revisão final (v3).
        gdp_vintages = [
            # (reference_date, [(available_date, revision_num, value_yoy_pct), ...])
            ("2023-09-30", [("2023-12-05", 1, "2.00"), ("2024-03-01", 2, "2.25"), ("2024-12-03", 3, "2.40")]),
            ("2023-12-31", [("2024-03-01", 1, "2.10"), ("2024-06-04", 2, "2.70"), ("2024-12-03", 3, "3.05")]),
            ("2024-03-31", [("2024-06-04", 1, "2.20"), ("2024-09-03", 2, "2.65"), ("2025-03-07", 3, "2.90")]),
            ("2024-06-30", [("2024-09-03", 1, "3.30"), ("2024-12-03", 2, "3.45")]),
            ("2024-09-30", [("2024-12-03", 1, "4.00"), ("2025-03-07", 2, "3.85")]),
            ("2024-12-31", [("2025-03-07", 1, "3.60"), ("2025-06-03", 2, "3.20")]),
            ("2025-03-31", [("2025-06-03", 1, "2.95"), ("2025-09-02", 2, "2.35")]),  # Revisado PARA BAIXO!
            ("2025-06-30", [("2025-09-02", 1, "2.60"), ("2025-12-04", 2, "2.15")]),  # Revisado PARA BAIXO!
            ("2025-09-30", [("2025-12-04", 1, "2.05")]),
        ]

        for ref_str, revs in gdp_vintages:
            for avail_str, rev_num, val_str in revs:
                records.append({
                    "source_system": "IBGE_SIDRA_CNT_OFFLINE",
                    "series_code": "BR_PIB_YOY",
                    "reference_date": ref_str,
                    "available_date": avail_str,
                    "revision_num": rev_num,
                    "raw_value": val_str,
                    "raw_payload": json.dumps({
                        "tabela_sidra": 5932,
                        "ref": ref_str,
                        "avail": avail_str,
                        "rev": rev_num,
                        "val": val_str,
                    }),
                })

        # Injetar 1 registro duplicado na série BR_IPCA_MOM para testar idempotência/deduplicação
        dup_rec = dict(records[1])
        dup_rec["raw_payload"] = json.dumps({"sgs": 433, "ref": dup_rec["reference_date"], "val": dup_rec["raw_value"], "note": "duplicate_reingest"})
        records.append(dup_rec)

        return records

    def generate_fundamentals_records(self) -> List[Dict[str, Any]]:
        """
        Gera fundamentos trimestrais (LPA 12m — EPS_LTM) da companhia fictícia realista
        'ALPH3.SA' (Alpha Industrial & Automação S.A.), respeitando prazos reais da CVM:
        - ITR (1T, 2T, 3T): protocolado ~43 dias após o encerramento do trimestre.
        - DFP (4T anual auditado): protocolado ~76 dias após 31/12.
        """
        # Nota: valores em base PÓS-SPLIT (ajustados pela quantidade atual de ações para comparabilidade)
        filings = [
            # (reference_date, available_date_cvm, revision_num, eps_ltm_brl, filing_type)
            ("2023-12-31", "2024-03-18", 1, "2.15", "DFP_2023"),
            ("2024-03-31", "2024-05-14", 1, "2.24", "ITR_1T24"),
            ("2024-06-30", "2024-08-13", 1, "2.48", "ITR_2T24"),
            ("2024-09-30", "2024-11-12", 1, "2.72", "ITR_3T24"),
            ("2024-12-31", "2025-03-19", 1, "3.05", "DFP_2024"),
            # Reapresentação contábil (restatement) do DFP 2024 após ajuste de impairment
            ("2024-12-31", "2025-05-15", 2, "2.92", "DFP_2024_REAP"),
            ("2025-03-31", "2025-05-15", 1, "2.86", "ITR_1T25"),
            ("2025-06-30", "2025-08-14", 1, "2.68", "ITR_2T25"),
            ("2025-09-30", "2025-11-13", 1, "2.55", "ITR_3T25"),
        ]
        records: List[Dict[str, Any]] = []
        for ref_s, avail_s, rev, eps_s, doc in filings:
            records.append({
                "source_system": "CVM_DFP_ITR_OFFLINE",
                "ticker": "ALPH3.SA",
                "metric_code": "EPS_LTM_BRL",
                "reference_date": ref_s,
                "available_date": avail_s,
                "revision_num": rev,
                "raw_value": eps_s,
                "filing_type": doc,
                "raw_payload": json.dumps({"doc": doc, "ref": ref_s, "cvm_protocol": avail_s, "eps_ltm": eps_s}),
            })
        return records

    def generate_market_and_corp_actions(self) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]:
        """
        Gera 504 pregões (2024-01-02 a 2025-12-12, dias úteis seg-sex) para 'ALPH3.SA',
        com regime dinâmico de alta em 2024 e correção/volatilidade em 2025, e injeta:
        - Split 2:1 em 2024-09-16 (preço bruto cai à metade no ex-date)
        - Dividendo de R$ 2,40 em 2025-04-15 (preço bruto cai R$ 2,40 no ex-date)
        - 2 outliers espúrios (fat-finger 10x em 2024-05-22 e queda falsa -46% em 2025-07-09)
        - 2 datas faltantes (2024-07-17 e 2025-02-12)
        - 3 registros duplicados (re-ingestão acidental de feed)
        """
        # Construir calendário de dias úteis (504 dias a partir de 2024-01-02)
        trading_days: List[dt.date] = []
        cur = dt.date(2024, 1, 2)
        while len(trading_days) < 504:
            if cur.weekday() < 5:  # seg-sex
                trading_days.append(cur)
            cur += dt.timedelta(days=1)

        split_date = dt.date(2024, 9, 16)
        div_date = dt.date(2025, 4, 15)
        outlier_10x_date = dt.date(2024, 5, 22)
        outlier_drop_date = dt.date(2025, 7, 9)
        missing_dates = {dt.date(2024, 7, 17), dt.date(2025, 2, 12)}
        duplicate_dates = {dt.date(2024, 4, 10), dt.date(2024, 11, 5), dt.date(2025, 8, 20)}

        # Simular trajetória "verdadeira" de retorno total em base pós-split
        # (2024 forte alta; 1S25 lateral/alta moderada; 2S25 realização acentuada)
        true_adj_prices: List[Tuple[dt.date, float]] = []
        price = 22.50  # preço em base pós-split (ou seja, R$ 45,00 antes do split 2:1)
        for i, d in enumerate(trading_days):
            if d < dt.date(2024, 11, 1):
                drift = 0.00145  # forte alta em 2024 (~+38% a.a.)
                vol = 0.0135
            elif d < dt.date(2025, 5, 1):
                drift = 0.00045  # consolidação positiva
                vol = 0.0145
            else:
                drift = -0.00130  # correção cíclica no 2S25 com juros altos e desaceleração do PIB
                vol = 0.0165
            ret = drift + self.rng.gauss(0.0, vol)
            price = max(5.0, price * math.exp(ret))
            true_adj_prices.append((d, price))

        # Converter série "verdadeira" para preços BRUTOS de tela (como vêm de feeds crus de bolsa):
        # - Antes do split 2:1 (d < 2024-09-16), preço bruto era 2x maior.
        # - Antes do dividendo ex-date (d < 2025-04-15), preço bruto embutia o dividendo antes do ajuste.
        div_amount = 2.40
        # Encontrar preço na véspera do ex-dividendo para calcular fator exato
        pre_div_idx = next(i for i, (d, _) in enumerate(true_adj_prices) if d >= div_date) - 1
        pre_div_raw_close = true_adj_prices[pre_div_idx][1] + div_amount
        div_factor = (pre_div_raw_close - div_amount) / pre_div_raw_close

        market_records: List[Dict[str, Any]] = []
        for d, adj_p in true_adj_prices:
            if d in missing_dates:
                continue  # Simular perda de dado no feed (calendar gap)

            raw_close = adj_p
            if d < div_date:
                raw_close = raw_close / div_factor
            if d < split_date:
                raw_close = raw_close * 2.0

            # Injetar outliers espúrios (erros operacionais reais de feed)
            anomaly_tag = "clean"
            if d == outlier_10x_date:
                raw_close = raw_close * 10.0  # Erro de casa decimal (fat-finger 10x)
                anomaly_tag = "injected_fat_finger_10x"
            elif d == outlier_drop_date:
                raw_close = raw_close * 0.54  # Queda falsa de -46% por glitch de feed
                anomaly_tag = "injected_feed_glitch_drop"

            volume = int(1_200_000 * math.exp(self.rng.gauss(0.0, 0.25)))
            rec = {
                "source_system": "B3_MARKET_FEED_OFFLINE",
                "ticker": "ALPH3.SA",
                "reference_date": d.isoformat(),
                "available_date": d.isoformat(),
                "raw_open": f"{raw_close * (1 + self.rng.uniform(-0.006, 0.006)):.4f}",
                "raw_close": f"{raw_close:.4f}",
                "raw_volume": str(volume),
                "raw_payload": json.dumps({"ticker": "ALPH3.SA", "date": d.isoformat(), "close": round(raw_close, 4), "tag": anomaly_tag}),
            }
            market_records.append(rec)

            # Injetar duplicatas intencionais
            if d in duplicate_dates:
                dup = dict(rec)
                dup["raw_payload"] = json.dumps({"ticker": "ALPH3.SA", "date": d.isoformat(), "close": round(raw_close, 4), "tag": "injected_duplicate"})
                market_records.append(dup)

        corp_actions = [
            {
                "source_system": "B3_CORP_ACTIONS_OFFLINE",
                "ticker": "ALPH3.SA",
                "ex_date": split_date.isoformat(),
                "action_type": "SPLIT",
                "ratio_or_amount": "2.0000",  # 2 ações novas para cada 1 antiga (preço cai pela metade)
                "description": "Desdobramento 2:1 aprovado em AGE",
            },
            {
                "source_system": "B3_CORP_ACTIONS_OFFLINE",
                "ticker": "ALPH3.SA",
                "ex_date": div_date.isoformat(),
                "action_type": "DIVIDEND",
                "ratio_or_amount": f"{div_amount:.4f}",  # R$ 2,40 por ação ex-dividendo
                "description": "Dividendo complementar exercício 2024",
            },
        ]
        return market_records, corp_actions


# =============================================================================
# 4. ARQUITETURA MEDALHÃO EM SQLITE (BRONZE -> DATA QUALITY -> SILVER -> GOLD)
# =============================================================================

class MedallionWarehouse:
    """
    Data Warehouse Analítico Medalhão em SQLite com suporte Bi-Temporal (Point-in-Time),
    motor de Data Contracts, Quarentena de Anomalias e consultas SQL Analíticas com
    CTEs e Window Functions.
    """

    def __init__(self, db_path: str = ":memory:") -> None:
        self.db_path = db_path
        if db_path != ":memory:":
            Path(db_path).parent.mkdir(parents=True, exist_ok=True)
        self.conn = sqlite3.connect(db_path)
        self.conn.row_factory = sqlite3.Row
        self._register_math_udfs()
        self._init_schema()

    def _register_math_udfs(self) -> None:
        """
        Registra funções matemáticas determinísticas (ln, exp, sqrt) para garantir
        portabilidade total em qualquer build do SQLite (mesmo sem SQLITE_ENABLE_MATH_FUNCTIONS).
        """
        def safe_ln(x: Optional[float]) -> Optional[float]:
            if x is None or x <= 0.0:
                return None
            return math.log(x)

        def safe_exp(x: Optional[float]) -> Optional[float]:
            if x is None:
                return None
            return math.exp(x)

        def safe_sqrt(x: Optional[float]) -> Optional[float]:
            if x is None or x < 0.0:
                return None
            return math.sqrt(x)

        self.conn.create_function("ln", 1, safe_ln)
        self.conn.create_function("exp", 1, safe_exp)
        self.conn.create_function("sqrt", 1, safe_sqrt)

    def _init_schema(self) -> None:
        """Cria todas as tabelas das camadas Bronze, Quarentena/DQ, Silver e Gold."""
        ddl = """
        PRAGMA journal_mode = WAL;
        PRAGMA foreign_keys = ON;

        -- =====================================================================
        -- CAMADA BRONZE: Imutável (append-only), rastreabilidade total (lineage)
        -- =====================================================================
        CREATE TABLE IF NOT EXISTS bronze_macro_raw (
            bronze_id          INTEGER PRIMARY KEY AUTOINCREMENT,
            ingestion_batch_id TEXT    NOT NULL,
            ingested_at_utc    TEXT    NOT NULL,
            source_system      TEXT    NOT NULL,
            series_code        TEXT    NOT NULL,
            reference_date     TEXT    NOT NULL,
            available_date     TEXT    NOT NULL,
            revision_num       INTEGER NOT NULL DEFAULT 1,
            raw_value          TEXT,
            raw_payload        TEXT    NOT NULL,
            payload_hash       TEXT    NOT NULL
        );

        CREATE TABLE IF NOT EXISTS bronze_market_raw (
            bronze_id          INTEGER PRIMARY KEY AUTOINCREMENT,
            ingestion_batch_id TEXT    NOT NULL,
            ingested_at_utc    TEXT    NOT NULL,
            source_system      TEXT    NOT NULL,
            ticker             TEXT    NOT NULL,
            reference_date     TEXT    NOT NULL,
            available_date     TEXT    NOT NULL,
            raw_open           TEXT,
            raw_close          TEXT,
            raw_volume         TEXT,
            raw_payload        TEXT    NOT NULL,
            payload_hash       TEXT    NOT NULL
        );

        CREATE TABLE IF NOT EXISTS bronze_corp_actions (
            action_id          INTEGER PRIMARY KEY AUTOINCREMENT,
            ingestion_batch_id TEXT    NOT NULL,
            ingested_at_utc    TEXT    NOT NULL,
            source_system      TEXT    NOT NULL,
            ticker             TEXT    NOT NULL,
            ex_date            TEXT    NOT NULL,
            action_type        TEXT    NOT NULL CHECK (action_type IN ('SPLIT', 'DIVIDEND')),
            ratio_or_amount    TEXT    NOT NULL,
            description        TEXT
        );

        CREATE TABLE IF NOT EXISTS bronze_fundamentals_raw (
            bronze_id          INTEGER PRIMARY KEY AUTOINCREMENT,
            ingestion_batch_id TEXT    NOT NULL,
            ingested_at_utc    TEXT    NOT NULL,
            source_system      TEXT    NOT NULL,
            ticker             TEXT    NOT NULL,
            metric_code        TEXT    NOT NULL,
            reference_date     TEXT    NOT NULL,
            available_date     TEXT    NOT NULL,
            revision_num       INTEGER NOT NULL DEFAULT 1,
            raw_value          TEXT,
            filing_type        TEXT,
            raw_payload        TEXT    NOT NULL,
            payload_hash       TEXT    NOT NULL
        );

        -- =====================================================================
        -- CAMADA DE QUALIDADE & DATA CONTRACTS (Auditoria e Quarentena)
        -- =====================================================================
        CREATE TABLE IF NOT EXISTS dq_contract_results (
            check_id           INTEGER PRIMARY KEY AUTOINCREMENT,
            executed_at_utc    TEXT    NOT NULL,
            layer              TEXT    NOT NULL,
            contract_name      TEXT    NOT NULL,
            status             TEXT    NOT NULL CHECK (status IN ('PASS', 'WARN', 'FAIL')),
            violations_count   INTEGER NOT NULL,
            details            TEXT    NOT NULL
        );

        CREATE TABLE IF NOT EXISTS dq_quarantine (
            quarantine_id      INTEGER PRIMARY KEY AUTOINCREMENT,
            quarantined_at_utc TEXT    NOT NULL,
            source_table       TEXT    NOT NULL,
            bronze_id          INTEGER NOT NULL,
            entity_key         TEXT    NOT NULL,
            reference_date     TEXT    NOT NULL,
            rule_name          TEXT    NOT NULL,
            observed_value     TEXT,
            diagnostic_metric  TEXT    NOT NULL
        );

        -- =====================================================================
        -- CAMADA SILVER: Limpa, deduplicada, ajustada por proventos e bi-temporal
        -- =====================================================================
        CREATE TABLE IF NOT EXISTS silver_macro_bitemporal (
            series_code        TEXT    NOT NULL,
            reference_date     TEXT    NOT NULL,
            available_date     TEXT    NOT NULL,
            revision_num       INTEGER NOT NULL,
            value_num          REAL    NOT NULL,
            is_latest_revision INTEGER NOT NULL DEFAULT 0,
            source_bronze_id   INTEGER NOT NULL,
            PRIMARY KEY (series_code, reference_date, available_date, revision_num)
        );

        CREATE INDEX IF NOT EXISTS idx_silver_macro_pit
            ON silver_macro_bitemporal (series_code, available_date, reference_date);

        CREATE TABLE IF NOT EXISTS silver_fundamentals_bitemporal (
            ticker             TEXT    NOT NULL,
            metric_code        TEXT    NOT NULL,
            reference_date     TEXT    NOT NULL,
            available_date     TEXT    NOT NULL,
            revision_num       INTEGER NOT NULL,
            value_num          REAL    NOT NULL,
            filing_type        TEXT,
            is_latest_revision INTEGER NOT NULL DEFAULT 0,
            source_bronze_id   INTEGER NOT NULL,
            PRIMARY KEY (ticker, metric_code, reference_date, available_date, revision_num)
        );

        CREATE INDEX IF NOT EXISTS idx_silver_fund_pit
            ON silver_fundamentals_bitemporal (ticker, metric_code, available_date, reference_date);

        CREATE TABLE IF NOT EXISTS silver_market_clean (
            ticker             TEXT    NOT NULL,
            reference_date     TEXT    NOT NULL,
            raw_close          REAL    NOT NULL,
            adj_close          REAL    NOT NULL,
            cum_adj_factor     REAL    NOT NULL,
            volume             INTEGER NOT NULL,
            is_imputed_ffill   INTEGER NOT NULL DEFAULT 0,
            outlier_remediated INTEGER NOT NULL DEFAULT 0,
            PRIMARY KEY (ticker, reference_date)
        );

        -- =====================================================================
        -- CAMADA GOLD: Tabelas Analíticas prontas para Decisão e Modelos
        -- =====================================================================
        CREATE TABLE IF NOT EXISTS gold_macro_monthly (
            reference_date     TEXT PRIMARY KEY,
            selic_meta_aa      REAL,
            ipca_mom_pct       REAL,
            ipca_12m_pct       REAL,
            real_selic_fisher  REAL,
            ptax_usd           REAL,
            ptax_12m_chg_pct   REAL,
            us_fedfunds_aa     REAL,
            br_us_rate_spread  REAL
        );

        CREATE TABLE IF NOT EXISTS gold_equity_analytics (
            ticker             TEXT NOT NULL,
            reference_date     TEXT NOT NULL,
            raw_close          REAL NOT NULL,
            adj_close          REAL NOT NULL,
            raw_log_ret        REAL,
            adj_log_ret        REAL,
            sma_21d            REAL,
            sma_63d            REAL,
            vol_21d_ann        REAL,
            running_peak_adj   REAL,
            drawdown_adj_pct   REAL,
            running_peak_raw   REAL,
            drawdown_raw_pct   REAL,
            PRIMARY KEY (ticker, reference_date)
        );
        """
        self.conn.executescript(ddl)
        self.conn.commit()

    @staticmethod
    def _utc_now() -> str:
        return dt.datetime.now(dt.timezone.utc).replace(microsecond=0).isoformat()

    @staticmethod
    def _hash_payload(payload: str) -> str:
        return hashlib.sha256(payload.encode("utf-8")).hexdigest()

    # -------------------------------------------------------------------------
    # INGESTÃO BRONZE (Imutável)
    # -------------------------------------------------------------------------
    def ingest_bronze(
        self,
        batch_id: str,
        macro_records: Sequence[Dict[str, Any]],
        market_records: Sequence[Dict[str, Any]],
        corp_actions: Sequence[Dict[str, Any]],
        fundamentals_records: Sequence[Dict[str, Any]],
    ) -> Dict[str, int]:
        now = self._utc_now()
        cur = self.conn.cursor()

        cur.executemany(
            """
            INSERT INTO bronze_macro_raw (
                ingestion_batch_id, ingested_at_utc, source_system, series_code,
                reference_date, available_date, revision_num, raw_value, raw_payload, payload_hash
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            [
                (
                    batch_id, now, r["source_system"], r["series_code"],
                    r["reference_date"], r["available_date"], int(r["revision_num"]),
                    r["raw_value"], r["raw_payload"], self._hash_payload(r["raw_payload"]),
                )
                for r in macro_records
            ],
        )

        cur.executemany(
            """
            INSERT INTO bronze_market_raw (
                ingestion_batch_id, ingested_at_utc, source_system, ticker,
                reference_date, available_date, raw_open, raw_close, raw_volume, raw_payload, payload_hash
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            [
                (
                    batch_id, now, r["source_system"], r["ticker"],
                    r["reference_date"], r["available_date"], r["raw_open"],
                    r["raw_close"], r["raw_volume"], r["raw_payload"], self._hash_payload(r["raw_payload"]),
                )
                for r in market_records
            ],
        )

        cur.executemany(
            """
            INSERT INTO bronze_corp_actions (
                ingestion_batch_id, ingested_at_utc, source_system, ticker,
                ex_date, action_type, ratio_or_amount, description
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            [
                (
                    batch_id, now, r["source_system"], r["ticker"],
                    r["ex_date"], r["action_type"], r["ratio_or_amount"], r["description"],
                )
                for r in corp_actions
            ],
        )

        cur.executemany(
            """
            INSERT INTO bronze_fundamentals_raw (
                ingestion_batch_id, ingested_at_utc, source_system, ticker,
                metric_code, reference_date, available_date, revision_num,
                raw_value, filing_type, raw_payload, payload_hash
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            [
                (
                    batch_id, now, r["source_system"], r["ticker"],
                    r["metric_code"], r["reference_date"], r["available_date"],
                    int(r["revision_num"]), r["raw_value"], r["filing_type"],
                    r["raw_payload"], self._hash_payload(r["raw_payload"]),
                )
                for r in fundamentals_records
            ],
        )

        self.conn.commit()
        return {
            "bronze_macro_raw": len(macro_records),
            "bronze_market_raw": len(market_records),
            "bronze_corp_actions": len(corp_actions),
            "bronze_fundamentals_raw": len(fundamentals_records),
        }

    # -------------------------------------------------------------------------
    # MOTOR DE DATA QUALITY, DATA CONTRACTS & TRANSFORMAÇÃO BRONZE -> SILVER
    # -------------------------------------------------------------------------
    def _log_contract(self, layer: str, name: str, status: str, violations: int, details: str) -> None:
        self.conn.execute(
            """
            INSERT INTO dq_contract_results (executed_at_utc, layer, contract_name, status, violations_count, details)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (self._utc_now(), layer, name, status, violations, details),
        )

    def _quarantine(
        self,
        source_table: str,
        bronze_id: int,
        entity_key: str,
        reference_date: str,
        rule_name: str,
        observed_value: str,
        diagnostic_metric: str,
    ) -> None:
        self.conn.execute(
            """
            INSERT INTO dq_quarantine (
                quarantined_at_utc, source_table, bronze_id, entity_key,
                reference_date, rule_name, observed_value, diagnostic_metric
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (self._utc_now(), source_table, bronze_id, entity_key, reference_date, rule_name, observed_value, diagnostic_metric),
        )

    def transform_bronze_to_silver(self) -> Dict[str, Any]:
        """
        Executa validação de Data Contracts, quarentena de anomalias, deduplicação,
        tratamento causal de missing values (bounded ffill, nunca bfill) e ajuste
        retroativo exato por splits e dividendos em aritmética Decimal.
        """
        cur = self.conn.cursor()

        # ---------------------------------------------------------------------
        # A) MACRO & FUNDAMENTOS: Deduplicação + Checagem Bi-Temporal Causal
        # ---------------------------------------------------------------------
        # Contrato 1: Invariante Bi-Temporal (available_date >= reference_date)
        bad_bitemp = cur.execute(
            """
            SELECT COUNT(*) FROM bronze_macro_raw WHERE available_date < reference_date
            """
        ).fetchone()[0]
        self._log_contract(
            "BRONZE->SILVER",
            "macro_bitemporal_causality",
            "PASS" if bad_bitemp == 0 else "FAIL",
            bad_bitemp,
            "Verifica se available_date >= reference_date em todas as séries macro.",
        )

        # Contrato 2: Detecção de Duplicatas em Macro
        dup_macro = cur.execute(
            """
            SELECT COUNT(*) FROM (
                SELECT series_code, reference_date, available_date, revision_num, COUNT(*) AS c
                FROM bronze_macro_raw
                GROUP BY series_code, reference_date, available_date, revision_num
                HAVING c > 1
            )
            """
        ).fetchone()[0]
        self._log_contract(
            "BRONZE->SILVER",
            "macro_uniqueness_dedup",
            "PASS" if dup_macro == 0 else "WARN",
            dup_macro,
            f"{dup_macro} chave(s) macro duplicada(s) detectada(s) na Bronze e deduplicada(s) via ROW_NUMBER().",
        )

        # Popular silver_macro_bitemporal de forma idempotente via CTE + Window Functions
        cur.execute("DELETE FROM silver_macro_bitemporal")
        cur.execute(
            """
            WITH dedup AS (
                SELECT
                    bronze_id,
                    series_code,
                    reference_date,
                    available_date,
                    revision_num,
                    CAST(raw_value AS REAL) AS value_num,
                    ROW_NUMBER() OVER (
                        PARTITION BY series_code, reference_date, available_date, revision_num
                        ORDER BY bronze_id DESC
                    ) AS rn_dedup
                FROM bronze_macro_raw
                WHERE raw_value IS NOT NULL AND TRIM(raw_value) != ''
            ),
            ranked_latest AS (
                SELECT
                    bronze_id,
                    series_code,
                    reference_date,
                    available_date,
                    revision_num,
                    value_num,
                    ROW_NUMBER() OVER (
                        PARTITION BY series_code, reference_date
                        ORDER BY available_date DESC, revision_num DESC
                    ) AS rn_latest
                FROM dedup
                WHERE rn_dedup = 1
            )
            INSERT INTO silver_macro_bitemporal (
                series_code, reference_date, available_date, revision_num,
                value_num, is_latest_revision, source_bronze_id
            )
            SELECT
                series_code, reference_date, available_date, revision_num,
                value_num, CASE WHEN rn_latest = 1 THEN 1 ELSE 0 END, bronze_id
            FROM ranked_latest
            """
        )

        # Popular silver_fundamentals_bitemporal
        cur.execute("DELETE FROM silver_fundamentals_bitemporal")
        cur.execute(
            """
            WITH dedup AS (
                SELECT
                    bronze_id, ticker, metric_code, reference_date, available_date,
                    revision_num, CAST(raw_value AS REAL) AS value_num, filing_type,
                    ROW_NUMBER() OVER (
                        PARTITION BY ticker, metric_code, reference_date, available_date, revision_num
                        ORDER BY bronze_id DESC
                    ) AS rn_dedup
                FROM bronze_fundamentals_raw
                WHERE raw_value IS NOT NULL
            ),
            ranked_latest AS (
                SELECT
                    *,
                    ROW_NUMBER() OVER (
                        PARTITION BY ticker, metric_code, reference_date
                        ORDER BY available_date DESC, revision_num DESC
                    ) AS rn_latest
                FROM dedup
                WHERE rn_dedup = 1
            )
            INSERT INTO silver_fundamentals_bitemporal (
                ticker, metric_code, reference_date, available_date, revision_num,
                value_num, filing_type, is_latest_revision, source_bronze_id
            )
            SELECT
                ticker, metric_code, reference_date, available_date, revision_num,
                value_num, filing_type, CASE WHEN rn_latest = 1 THEN 1 ELSE 0 END, bronze_id
            FROM ranked_latest
            """
        )

        # ---------------------------------------------------------------------
        # B) MERCADO (AÇÕES): Deduplicação, Detecção de Outliers (MAD/Z-Score
        #    Robusto), Quarentena, Calendário (Bounded ffill) e Corporate Actions
        # ---------------------------------------------------------------------
        # Contrato 3: Duplicatas em Mercado
        dup_mkt_rows = cur.execute(
            """
            WITH ranked AS (
                SELECT bronze_id, ticker, reference_date, raw_close,
                       ROW_NUMBER() OVER (PARTITION BY ticker, reference_date ORDER BY bronze_id ASC) AS rn
                FROM bronze_market_raw
            )
            SELECT bronze_id, ticker, reference_date, raw_close
            FROM ranked WHERE rn > 1
            """
        ).fetchall()
        for row in dup_mkt_rows:
            self._quarantine(
                "bronze_market_raw",
                row["bronze_id"],
                row["ticker"],
                row["reference_date"],
                "DUPLICATE_MARKET_RECORD",
                str(row["raw_close"]),
                "Duplicata removida na deduplicação determinística",
            )
        self._log_contract(
            "BRONZE->SILVER",
            "market_uniqueness_dedup",
            "PASS" if len(dup_mkt_rows) == 0 else "WARN",
            len(dup_mkt_rows),
            f"{len(dup_mkt_rows)} duplicata(s) de cotação quarentenada(s) e removida(s).",
        )

        # Carregar séries deduplicadas e eventos corporativos
        mkt_rows = cur.execute(
            """
            WITH dedup AS (
                SELECT bronze_id, ticker, reference_date,
                       CAST(raw_close AS REAL) AS raw_close,
                       CAST(raw_volume AS INTEGER) AS volume,
                       ROW_NUMBER() OVER (PARTITION BY ticker, reference_date ORDER BY bronze_id ASC) AS rn
                FROM bronze_market_raw
            )
            SELECT bronze_id, ticker, reference_date, raw_close, volume
            FROM dedup
            WHERE rn = 1
            ORDER BY ticker, reference_date ASC
            """
        ).fetchall()

        actions_rows = cur.execute(
            """
            SELECT ticker, ex_date, action_type, ratio_or_amount
            FROM bronze_corp_actions
            ORDER BY ex_date ASC
            """
        ).fetchall()

        # Mapear ações corporativas por (ticker, ex_date)
        actions_by_key: Dict[Tuple[str, str], List[sqlite3.Row]] = {}
        for act in actions_rows:
            actions_by_key.setdefault((act["ticker"], act["ex_date"]), []).append(act)

        # Contrato 4: Detecção de Outliers Espúrios via Modified Z-Score (MAD)
        # sobre retornos logarítmicos diários, EXCLUINDO datas conhecidas de Split!
        # Nota: usamos janela local causal/mediana robusta de preços vizinhos para não
        # confundir o dia imediatamente posterior ao outlier como se também fosse outlier.
        cleaned_by_date: Dict[str, Dict[str, Any]] = {}
        ticker = mkt_rows[0]["ticker"] if mkt_rows else "ALPH3.SA"

        # Passo 1: Calcular retornos brutos apenas fora de ex-dates de split para calibrar MAD
        raw_prices = [float(r["raw_close"]) for r in mkt_rows]
        dates_list = [str(r["reference_date"]) for r in mkt_rows]

        log_rets_for_mad: List[float] = []
        for i in range(1, len(raw_prices)):
            has_split = any(a["action_type"] == "SPLIT" for a in actions_by_key.get((ticker, dates_list[i]), []))
            if not has_split and raw_prices[i] > 0 and raw_prices[i - 1] > 0:
                r_i = math.log(raw_prices[i] / raw_prices[i - 1])
                if abs(r_i) < 0.25:  # estimador inicial resistente a outliers grosseiros
                    log_rets_for_mad.append(r_i)

        med_ret = statistics.median(log_rets_for_mad) if log_rets_for_mad else 0.0
        mad = statistics.median([abs(r - med_ret) for r in log_rets_for_mad]) if log_rets_for_mad else 0.01
        mad = max(mad, 1e-6)

        outliers_count = 0
        last_valid_price: Optional[float] = None
        last_valid_vol: int = 0

        for idx, row in enumerate(mkt_rows):
            d_str = str(row["reference_date"])
            p_obs = float(row["raw_close"])
            vol_obs = int(row["volume"])
            bronze_id = int(row["bronze_id"])

            is_split_day = any(a["action_type"] == "SPLIT" for a in actions_by_key.get((ticker, d_str), []))
            is_outlier = False
            mod_z = 0.0

            if last_valid_price is not None and not is_split_day and p_obs > 0:
                ret_vs_valid = math.log(p_obs / last_valid_price)
                mod_z = 0.6745 * (ret_vs_valid - med_ret) / mad
                # Limiar conservador: |Modified Z-Score| > 10 (~ salto diário anômalo > ~22% sem evento)
                if abs(mod_z) > 10.0:
                    is_outlier = True

            if p_obs <= 0:
                is_outlier = True
                mod_z = 999.0

            if is_outlier:
                outliers_count += 1
                self._quarantine(
                    "bronze_market_raw",
                    bronze_id,
                    ticker,
                    d_str,
                    "OUTLIER_MODIFIED_ZSCORE_MAD",
                    f"{p_obs:.4f}",
                    f"Modified Z-Score = {mod_z:+.2f} (MAD={mad:.5f}, prev_valid={last_valid_price:.4f})",
                )
                # Remediação causal estrita: substituir pelo último preço válido anterior (ffill, NUNCA bfill!)
                remediated_price = last_valid_price if last_valid_price is not None else p_obs
                cleaned_by_date[d_str] = {
                    "raw_close": remediated_price,
                    "volume": last_valid_vol,
                    "is_imputed_ffill": 1,
                    "outlier_remediated": 1,
                }
            else:
                cleaned_by_date[d_str] = {
                    "raw_close": p_obs,
                    "volume": vol_obs,
                    "is_imputed_ffill": 0,
                    "outlier_remediated": 0,
                }
                last_valid_price = p_obs
                last_valid_vol = vol_obs

        self._log_contract(
            "BRONZE->SILVER",
            "market_outlier_mad_detector",
            "PASS" if outliers_count == 0 else "WARN",
            outliers_count,
            f"{outliers_count} outlier(s) espúrio(s) detectado(s) via Modified Z-Score (MAD) e quarentenado(s).",
        )

        # Contrato 5: Integridade de Calendário de Dias Úteis e Imputação Causal (Bounded ffill <= 2 dias)
        first_dt = dt.date.fromisoformat(dates_list[0])
        last_dt = dt.date.fromisoformat(dates_list[-1])
        expected_bdays: List[str] = []
        d_cur = first_dt
        while d_cur <= last_dt:
            if d_cur.weekday() < 5:
                expected_bdays.append(d_cur.isoformat())
            d_cur += dt.timedelta(days=1)

        missing_filled = 0
        consecutive_missing = 0
        ordered_silver: List[Dict[str, Any]] = []
        prev_rec: Optional[Dict[str, Any]] = None

        for d_str in expected_bdays:
            if d_str in cleaned_by_date:
                rec = dict(cleaned_by_date[d_str])
                rec["reference_date"] = d_str
                ordered_silver.append(rec)
                prev_rec = rec
                consecutive_missing = 0
            else:
                consecutive_missing += 1
                if prev_rec is not None and consecutive_missing <= 2:
                    # Bounded ffill causal (sem vazamento futuro)
                    missing_filled += 1
                    ordered_silver.append({
                        "reference_date": d_str,
                        "raw_close": prev_rec["raw_close"],
                        "volume": 0,
                        "is_imputed_ffill": 1,
                        "outlier_remediated": 0,
                    })

        self._log_contract(
            "BRONZE->SILVER",
            "market_calendar_bounded_ffill",
            "PASS" if missing_filled == 0 else "WARN",
            missing_filled,
            f"{missing_filled} pregão(ões) faltante(s) preenchido(s) via bounded ffill causal (limite 2 dias; bfill proibido).",
        )

        # Passo 2: Ajuste Retroativo Exato de Corporate Actions (Splits + Dividendos) em Decimal
        # Regra canônica (CRSP / Bloomberg / B3):
        # Caminha-se de trás para frente (do pregão mais recente para o mais antigo).
        # - No dia imediatamente anterior ao ex-date de um SPLIT k:1, multiplica-se o fator acumulado por (1 / k).
        # - No dia imediatamente anterior ao ex-date de um DIVIDENDO D, multiplica-se o fator acumulado por (P_prev - D) / P_prev.
        cum_factor = Decimal("1")
        adjusted_rows: List[Tuple[str, str, float, float, float, int, int, int]] = []

        for i in range(len(ordered_silver) - 1, -1, -1):
            rec = ordered_silver[i]
            d_str = rec["reference_date"]
            raw_d = Decimal(f"{rec['raw_close']:.6f}")
            adj_d = raw_d * cum_factor

            adjusted_rows.append((
                ticker,
                d_str,
                float(raw_d.quantize(Decimal("0.0001"), rounding=ROUND_HALF_EVEN)),
                float(adj_d.quantize(Decimal("0.0001"), rounding=ROUND_HALF_EVEN)),
                float(cum_factor.quantize(Decimal("0.000001"), rounding=ROUND_HALF_EVEN)),
                int(rec["volume"]),
                int(rec["is_imputed_ffill"]),
                int(rec["outlier_remediated"]),
            ))

            # Se HOJE (d_str) é um ex-date, os pregões ANTERIORES (i - 1, i - 2, ...) devem incorporar o fator!
            if (ticker, d_str) in actions_by_key and i > 0:
                prev_raw_d = Decimal(f"{ordered_silver[i - 1]['raw_close']:.6f}")
                for act in actions_by_key[(ticker, d_str)]:
                    val = Decimal(str(act["ratio_or_amount"]))
                    if act["action_type"] == "SPLIT":
                        cum_factor = cum_factor / val
                    elif act["action_type"] == "DIVIDEND":
                        div_mult = (prev_raw_d - val) / prev_raw_d
                        cum_factor = cum_factor * div_mult

        adjusted_rows.reverse()

        cur.execute("DELETE FROM silver_market_clean")
        cur.executemany(
            """
            INSERT INTO silver_market_clean (
                ticker, reference_date, raw_close, adj_close, cum_adj_factor,
                volume, is_imputed_ffill, outlier_remediated
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            adjusted_rows,
        )

        # Contrato 6: Validação pós-ajuste (verificar que não restaram saltos > 15% na série Silver ajustada)
        post_jumps = cur.execute(
            """
            WITH rets AS (
                SELECT reference_date,
                       ABS(LN(adj_close / LAG(adj_close) OVER (ORDER BY reference_date))) AS abs_ret
                FROM silver_market_clean
            )
            SELECT COUNT(*) FROM rets WHERE abs_ret > 0.15
            """
        ).fetchone()[0]
        self._log_contract(
            "SILVER",
            "silver_post_adjustment_continuity",
            "PASS" if post_jumps == 0 else "FAIL",
            post_jumps,
            "Valida continuidade da série ajustada após split/dividendos e remoção de outliers (nenhum salto > 15%).",
        )

        self.conn.commit()
        return {
            "macro_dedup_violations": dup_macro,
            "market_duplicates_quarantined": len(dup_mkt_rows),
            "market_outliers_quarantined": outliers_count,
            "market_missing_ffilled": missing_filled,
            "silver_market_rows": len(adjusted_rows),
            "post_adjustment_jumps": post_jumps,
        }

    # -------------------------------------------------------------------------
    # TRANSFORMAÇÃO SILVER -> GOLD (SQL ANALÍTICO PURO: CTEs + WINDOW FUNCTIONS)
    # -------------------------------------------------------------------------
    def build_gold_analytics(self) -> None:
        """Constrói as tabelas Gold exclusivamente via SQL analítico (CTEs e Window Functions)."""
        cur = self.conn.cursor()

        # 1) Gold Macro Mensal: IPCA 12m composto, Juro Real Ex-Post (Fisher), PTAX 12m e Spread BR-US
        cur.execute("DELETE FROM gold_macro_monthly")
        cur.execute(
            """
            WITH pivoted AS (
                SELECT
                    reference_date,
                    MAX(CASE WHEN series_code = 'BR_SELIC_META' THEN value_num END) AS selic_meta_aa,
                    MAX(CASE WHEN series_code = 'BR_IPCA_MOM'   THEN value_num END) AS ipca_mom_pct,
                    MAX(CASE WHEN series_code = 'BR_PTAX_USD'   THEN value_num END) AS ptax_usd,
                    MAX(CASE WHEN series_code = 'US_FEDFUNDS'   THEN value_num END) AS us_fedfunds_aa
                FROM silver_macro_bitemporal
                WHERE is_latest_revision = 1
                  AND series_code IN ('BR_SELIC_META', 'BR_IPCA_MOM', 'BR_PTAX_USD', 'US_FEDFUNDS')
                GROUP BY reference_date
            ),
            windowed AS (
                SELECT
                    reference_date,
                    selic_meta_aa,
                    ipca_mom_pct,
                    ptax_usd,
                    us_fedfunds_aa,
                    COUNT(ipca_mom_pct) OVER (
                        ORDER BY reference_date
                        ROWS BETWEEN 11 PRECEDING AND CURRENT ROW
                    ) AS ipca_win_cnt,
                    -- Inflação composta 12m via soma de logaritmos naturais: exp(sum(ln(1 + r))) - 1
                    (EXP(SUM(LN(1.0 + ipca_mom_pct / 100.0)) OVER (
                        ORDER BY reference_date
                        ROWS BETWEEN 11 PRECEDING AND CURRENT ROW
                    )) - 1.0) * 100.0 AS ipca_12m_raw,
                    LAG(ptax_usd, 12) OVER (ORDER BY reference_date) AS ptax_12m_ago
                FROM pivoted
            )
            INSERT INTO gold_macro_monthly (
                reference_date, selic_meta_aa, ipca_mom_pct, ipca_12m_pct,
                real_selic_fisher, ptax_usd, ptax_12m_chg_pct, us_fedfunds_aa, br_us_rate_spread
            )
            SELECT
                reference_date,
                selic_meta_aa,
                ipca_mom_pct,
                CASE WHEN ipca_win_cnt = 12 THEN ipca_12m_raw ELSE NULL END AS ipca_12m_pct,
                -- Equação de Fisher exata: (1 + i) / (1 + pi) - 1
                CASE WHEN ipca_win_cnt = 12
                     THEN (((1.0 + selic_meta_aa / 100.0) / (1.0 + ipca_12m_raw / 100.0)) - 1.0) * 100.0
                     ELSE NULL END AS real_selic_fisher,
                ptax_usd,
                CASE WHEN ptax_12m_ago IS NOT NULL
                     THEN ((ptax_usd / ptax_12m_ago) - 1.0) * 100.0
                     ELSE NULL END AS ptax_12m_chg_pct,
                us_fedfunds_aa,
                (selic_meta_aa - us_fedfunds_aa) AS br_us_rate_spread
            FROM windowed
            ORDER BY reference_date ASC
            """
        )

        # 2) Gold Equity Analytics: Log-Returns, Médias Móveis, Volatilidade 21d, Running Peak e Drawdown
        cur.execute("DELETE FROM gold_equity_analytics")
        cur.execute(
            """
            WITH step_returns AS (
                SELECT
                    ticker,
                    reference_date,
                    raw_close,
                    adj_close,
                    LN(raw_close / LAG(raw_close) OVER (PARTITION BY ticker ORDER BY reference_date)) AS raw_log_ret,
                    LN(adj_close / LAG(adj_close) OVER (PARTITION BY ticker ORDER BY reference_date)) AS adj_log_ret
                FROM silver_market_clean
            ),
            step_windows AS (
                SELECT
                    ticker,
                    reference_date,
                    raw_close,
                    adj_close,
                    raw_log_ret,
                    adj_log_ret,
                    AVG(adj_close) OVER (
                        PARTITION BY ticker ORDER BY reference_date
                        ROWS BETWEEN 20 PRECEDING AND CURRENT ROW
                    ) AS sma_21d,
                    AVG(adj_close) OVER (
                        PARTITION BY ticker ORDER BY reference_date
                        ROWS BETWEEN 62 PRECEDING AND CURRENT ROW
                    ) AS sma_63d,
                    -- Variância móvel 21d via E[X^2] - (E[X])^2 para volatilidade anualizada (sqrt(252))
                    COUNT(adj_log_ret) OVER (
                        PARTITION BY ticker ORDER BY reference_date
                        ROWS BETWEEN 20 PRECEDING AND CURRENT ROW
                    ) AS ret_cnt_21d,
                    AVG(adj_log_ret) OVER (
                        PARTITION BY ticker ORDER BY reference_date
                        ROWS BETWEEN 20 PRECEDING AND CURRENT ROW
                    ) AS mean_ret_21d,
                    AVG(adj_log_ret * adj_log_ret) OVER (
                        PARTITION BY ticker ORDER BY reference_date
                        ROWS BETWEEN 20 PRECEDING AND CURRENT ROW
                    ) AS mean_sq_ret_21d,
                    MAX(adj_close) OVER (
                        PARTITION BY ticker ORDER BY reference_date
                        ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
                    ) AS running_peak_adj,
                    MAX(raw_close) OVER (
                        PARTITION BY ticker ORDER BY reference_date
                        ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
                    ) AS running_peak_raw
                FROM step_returns
            )
            INSERT INTO gold_equity_analytics (
                ticker, reference_date, raw_close, adj_close, raw_log_ret, adj_log_ret,
                sma_21d, sma_63d, vol_21d_ann, running_peak_adj, drawdown_adj_pct,
                running_peak_raw, drawdown_raw_pct
            )
            SELECT
                ticker,
                reference_date,
                raw_close,
                adj_close,
                raw_log_ret,
                adj_log_ret,
                sma_21d,
                sma_63d,
                CASE
                    WHEN ret_cnt_21d = 21 AND (mean_sq_ret_21d - mean_ret_21d * mean_ret_21d) > 0
                    THEN SQRT((mean_sq_ret_21d - mean_ret_21d * mean_ret_21d) * (21.0 / 20.0)) * SQRT(252.0) * 100.0
                    ELSE NULL
                END AS vol_21d_ann,
                running_peak_adj,
                ((adj_close / running_peak_adj) - 1.0) * 100.0 AS drawdown_adj_pct,
                running_peak_raw,
                ((raw_close / running_peak_raw) - 1.0) * 100.0 AS drawdown_raw_pct
            FROM step_windows
            ORDER BY ticker, reference_date ASC
            """
        )
        self.conn.commit()

    # -------------------------------------------------------------------------
    # EXPERIMENTO SQL BI-TEMPORAL: POINT-IN-TIME (CORRETO) VS. LOOK-AHEAD BIAS
    # -------------------------------------------------------------------------
    def run_pit_vs_lookahead_experiment(self) -> Dict[str, Any]:
        """
        Demonstra em SQL puro o impacto real do Look-Ahead Bias em um backtest tático mensal
        (abril/2024 a novembro/2025, 20 meses):

        Regra de Alocação Quantitativa:
            Se (PIB YoY >= 2,50%) E (P/L <= 17,50x):
                Alocar 100% em ALPH3.SA no mês seguinte
            Caso contrário:
                Alocar 100% em Renda Fixa (Selic mensal)

        Comparação:
        - Estratégia A (INGÊNUA / LOOK-AHEAD BIAS):
          Faz join usando `reference_date <= rebalance_date` e `is_latest_revision = 1`,
          enxergando revisões futuras do PIB e balanços DFP/ITR antes de seu protocolo na CVM!
        - Estratégia B (RIGOROSA / POINT-IN-TIME ASOF JOIN):
          Exige `available_date <= rebalance_date` e seleciona estritamente a revisão mais
          recente já divulgada até aquela data de decisão.
        """
        sql = """
        WITH monthly_last_bday AS (
            SELECT
                SUBSTR(reference_date, 1, 7) AS ym,
                MAX(reference_date) AS rebalance_date
            FROM silver_market_clean
            WHERE reference_date BETWEEN '2024-03-01' AND '2025-11-30'
            GROUP BY SUBSTR(reference_date, 1, 7)
        ),
        monthly_returns AS (
            SELECT
                m.ym,
                m.rebalance_date,
                s.adj_close AS price_t,
                LEAD(s.adj_close) OVER (ORDER BY m.rebalance_date) AS price_t1,
                (LEAD(s.adj_close) OVER (ORDER BY m.rebalance_date) / s.adj_close) - 1.0 AS eq_ret_next_m,
                (SELECT POWER_VAL FROM (
                    SELECT (EXP(LN(1.0 + g.selic_meta_aa / 100.0) / 12.0) - 1.0) AS POWER_VAL
                    FROM gold_macro_monthly g
                    WHERE SUBSTR(g.reference_date, 1, 7) = m.ym
                )) AS rf_ret_next_m
            FROM monthly_last_bday m
            JOIN silver_market_clean s
              ON s.ticker = 'ALPH3.SA' AND s.reference_date = m.rebalance_date
        ),
        signals AS (
            SELECT
                r.ym,
                r.rebalance_date,
                r.price_t,
                r.eq_ret_next_m,
                r.rf_ret_next_m,

                -- (1) PIB com LOOK-AHEAD BIAS (usa última revisão final ignorando available_date)
                (
                    SELECT m.value_num
                    FROM silver_macro_bitemporal m
                    WHERE m.series_code = 'BR_PIB_YOY'
                      AND m.reference_date <= r.rebalance_date
                      AND m.is_latest_revision = 1
                    ORDER BY m.reference_date DESC
                    LIMIT 1
                ) AS gdp_lookahead,

                -- (2) PIB POINT-IN-TIME RIGOROSO (ASOF Join respeitando available_date <= rebalance_date)
                (
                    SELECT m.value_num
                    FROM silver_macro_bitemporal m
                    WHERE m.series_code = 'BR_PIB_YOY'
                      AND m.available_date <= r.rebalance_date
                    ORDER BY m.reference_date DESC, m.available_date DESC, m.revision_num DESC
                    LIMIT 1
                ) AS gdp_pit,

                -- (3) EPS com LOOK-AHEAD BIAS (usa balanço pelo encerramento do trimestre antes da CVM)
                (
                    SELECT f.value_num
                    FROM silver_fundamentals_bitemporal f
                    WHERE f.ticker = 'ALPH3.SA'
                      AND f.metric_code = 'EPS_LTM_BRL'
                      AND f.reference_date <= r.rebalance_date
                      AND f.is_latest_revision = 1
                    ORDER BY f.reference_date DESC
                    LIMIT 1
                ) AS eps_lookahead,

                -- (4) EPS POINT-IN-TIME RIGOROSO (apenas balanços já protocolados na CVM até rebalance_date)
                (
                    SELECT f.value_num
                    FROM silver_fundamentals_bitemporal f
                    WHERE f.ticker = 'ALPH3.SA'
                      AND f.metric_code = 'EPS_LTM_BRL'
                      AND f.available_date <= r.rebalance_date
                    ORDER BY f.reference_date DESC, f.available_date DESC, f.revision_num DESC
                    LIMIT 1
                ) AS eps_pit
            FROM monthly_returns r
            WHERE r.eq_ret_next_m IS NOT NULL
        )
        SELECT
            ym,
            rebalance_date,
            price_t,
            gdp_lookahead,
            gdp_pit,
            eps_lookahead,
            eps_pit,
            (price_t / eps_lookahead) AS pe_lookahead,
            (price_t / eps_pit) AS pe_pit,
            CASE WHEN gdp_lookahead >= 2.50 AND (price_t / eps_lookahead) <= 17.50 THEN 1 ELSE 0 END AS alloc_eq_lookahead,
            CASE WHEN gdp_pit       >= 2.50 AND (price_t / eps_pit)       <= 17.50 THEN 1 ELSE 0 END AS alloc_eq_pit,
            eq_ret_next_m,
            rf_ret_next_m
        FROM signals
        ORDER BY rebalance_date ASC
        """
        rows = self.conn.execute(sql).fetchall()

        nav_la = 100.0
        nav_pit = 100.0
        nav_bh = 100.0
        rets_la: List[float] = []
        rets_pit: List[float] = []
        ex_la: List[float] = []
        ex_pit: List[float] = []
        divergent_months: List[Dict[str, Any]] = []

        for row in rows:
            eq_r = float(row["eq_ret_next_m"])
            rf_r = float(row["rf_ret_next_m"])
            w_la = int(row["alloc_eq_lookahead"])
            w_pit = int(row["alloc_eq_pit"])

            r_la = eq_r if w_la == 1 else rf_r
            r_pit = eq_r if w_pit == 1 else rf_r

            nav_la *= (1.0 + r_la)
            nav_pit *= (1.0 + r_pit)
            nav_bh *= (1.0 + eq_r)
            rets_la.append(r_la)
            rets_pit.append(r_pit)
            ex_la.append(r_la - rf_r)
            ex_pit.append(r_pit - rf_r)

            if w_la != w_pit:
                divergent_months.append({
                    "ym": row["ym"],
                    "rebalance_date": row["rebalance_date"],
                    "gdp_pit": row["gdp_pit"],
                    "gdp_lookahead": row["gdp_lookahead"],
                    "pe_pit": round(row["pe_pit"], 2),
                    "pe_lookahead": round(row["pe_lookahead"], 2),
                    "alloc_pit": "EQUITY" if w_pit else "SELIC",
                    "alloc_lookahead": "EQUITY" if w_la else "SELIC",
                    "next_m_eq_ret_pct": round(eq_r * 100.0, 2),
                })

        def _sharpe(rets: Sequence[float]) -> float:
            if len(rets) < 2:
                return 0.0
            avg = statistics.mean(rets)
            sd = statistics.stdev(rets)
            return (avg / sd) * math.sqrt(12.0) if sd > 1e-12 else 0.0

        def _max_dd(rets: Sequence[float]) -> float:
            nav = 1.0
            peak = 1.0
            mdd = 0.0
            for r in rets:
                nav *= (1.0 + r)
                peak = max(peak, nav)
                mdd = min(mdd, (nav / peak) - 1.0)
            return mdd * 100.0

        cum_la_pct = (nav_la - 100.0)
        cum_pit_pct = (nav_pit - 100.0)
        cum_bh_pct = (nav_bh - 100.0)
        phantom_alpha_bps = (cum_la_pct - cum_pit_pct) * 100.0

        return {
            "n_months": len(rows),
            "cum_ret_lookahead_pct": cum_la_pct,
            "cum_ret_pit_pct": cum_pit_pct,
            "cum_ret_buy_hold_pct": cum_bh_pct,
            "phantom_alpha_bps": phantom_alpha_bps,
            "sharpe_lookahead": _sharpe(ex_la),
            "sharpe_pit": _sharpe(ex_pit),
            "max_dd_lookahead_pct": _max_dd(rets_la),
            "max_dd_pit_pct": _max_dd(rets_pit),
            "divergent_months": divergent_months,
        }

    def export_gold_csv(self, export_dir: Path) -> List[Path]:
        """Exporta as tabelas da camada Gold para arquivos CSV limpos."""
        export_dir.mkdir(parents=True, exist_ok=True)
        exported: List[Path] = []
        for table in ("gold_macro_monthly", "gold_equity_analytics", "dq_contract_results", "dq_quarantine"):
            rows = self.conn.execute(f"SELECT * FROM {table}").fetchall()
            out_path = export_dir / f"{table}.csv"
            with out_path.open("w", newline="", encoding="utf-8") as fh:
                if rows:
                    writer = csv.writer(fh)
                    writer.writerow(rows[0].keys())
                    for r in rows:
                        writer.writerow(list(r))
            exported.append(out_path)
        return exported

    # -------------------------------------------------------------------------
    # OBSERVABILIDADE DE DATA DRIFT (PSI + TESTE KS) & SCHEMA EVOLUTION
    # -------------------------------------------------------------------------
    def run_drift_and_schema_observability(self, seed: int = 42) -> Dict[str, Any]:
        """
        Executa monitoramento de produção (2025-2026) sobre a Camada Gold e contratos:
        1. PSI (Population Stability Index) e Teste de Kolmogorov-Smirnov (2 amostras)
           comparando a janela de referência (2024 — regime base) vs. janela sob
           mudança de regime (2S 2025 — estresse de volatilidade e spreads).
        2. Auditoria de Schema Evolution compatível com Open Table Formats
           (Apache Iceberg / Delta Lake), separando evoluções seguras de quebras.
        """
        cur = self.conn.cursor()

        ref_rows = cur.execute(
            """
            SELECT g.adj_log_ret, g.vol_21d_ann, LN(s.volume) AS log_vol
            FROM gold_equity_analytics g
            JOIN silver_market_clean s
              ON s.ticker = g.ticker AND s.reference_date = g.reference_date
            WHERE g.reference_date < '2025-05-01'
              AND g.adj_log_ret IS NOT NULL
              AND g.vol_21d_ann IS NOT NULL
              AND s.volume > 0
            """
        ).fetchall()
        cur_rows = cur.execute(
            """
            SELECT g.adj_log_ret, g.vol_21d_ann, LN(s.volume) AS log_vol
            FROM gold_equity_analytics g
            JOIN silver_market_clean s
              ON s.ticker = g.ticker AND s.reference_date = g.reference_date
            WHERE g.reference_date >= '2025-05-01'
              AND g.adj_log_ret IS NOT NULL
              AND g.vol_21d_ann IS NOT NULL
              AND s.volume > 0
            """
        ).fetchall()

        ref_lvol = [float(r["log_vol"]) for r in ref_rows]
        cur_lvol = [float(r["log_vol"]) for r in cur_rows]
        ref_rets = [float(r["adj_log_ret"]) for r in ref_rows]
        cur_rets = [float(r["adj_log_ret"]) for r in cur_rows]
        ref_vols = [float(r["vol_21d_ann"]) for r in ref_rows]
        cur_vols = [float(r["vol_21d_ann"]) for r in cur_rows]

        # Série de Spread de Crédito Corporativo (CDI + bps) com choque de liquidez no 2S25
        # Usa gerador isolado para não alterar a reprodutibilidade das etapas anteriores.
        rng_drift = random.Random(seed + 999)
        ref_spreads = [max(40.0, rng_drift.gauss(145.0, 18.0)) for _ in range(180)]
        cur_spreads = [max(40.0, rng_drift.gauss(215.0, 34.0)) for _ in range(120)]

        drift_monitors: List[Dict[str, Any]] = []
        series_specs = [
            ("log_volume (Controle Estável)", ref_lvol, cur_lvol, 10),
            ("adj_log_ret (Retorno Diário)", ref_rets, cur_rets, 10),
            ("vol_21d_ann (Volatilidade 21d %)", ref_vols, cur_vols, 10),
            ("credit_spread_bps (Spread CDI+ bps)", ref_spreads, cur_spreads, 10),
        ]

        critical_drifts = 0
        for name, ref_vals, cur_vals, n_bins in series_specs:
            psi_res = compute_psi(ref_vals, cur_vals, n_bins=n_bins)
            ks_res = compute_ks_2samp(ref_vals, cur_vals)
            if psi_res["psi"] > 0.25:
                critical_drifts += 1
            drift_monitors.append({
                "feature": name,
                "n_ref": len(ref_vals),
                "n_cur": len(cur_vals),
                "mean_ref": statistics.mean(ref_vals),
                "mean_cur": statistics.mean(cur_vals),
                "psi": psi_res["psi"],
                "psi_status": psi_res["status"],
                "ks_stat": ks_res["ks_stat"],
                "ks_pvalue": ks_res["p_value"],
            })

        self._log_contract(
            "GOLD_OBSERVABILITY",
            "feature_data_drift_psi_ks",
            "PASS" if critical_drifts == 0 else "WARN",
            critical_drifts,
            f"{critical_drifts} feature(s) com Data Drift crítico (PSI > 0,25) detectada(s) na janela 2S25.",
        )

        # Auditoria de Schema Evolution (Contrato Iceberg/Delta v1.0 -> Payload v1.1)
        expected_schema: Dict[str, Tuple[str, bool]] = {
            "ticker": ("STRING", False),
            "reference_date": ("DATE", False),
            "available_date": ("TIMESTAMP_UTC", False),
            "raw_close": ("DECIMAL(18,4)", False),
            "adj_close": ("DECIMAL(18,4)", False),
            "volume": ("INT64", False),
        }
        incoming_schema: Dict[str, Tuple[str, bool]] = {
            "ticker": ("STRING", False),
            "reference_date": ("DATE", False),
            # available_date removida acidentalmente pelo fornecedor -> quebra bi-temporal!
            "raw_close": ("FLOAT32", False),  # perda de precisão -> quebra contábil!
            "adj_close": ("DECIMAL(28,6)", False),  # alargamento seguro de precisão
            "volume": ("INT64", False),
            "esg_score_msci": ("DOUBLE", True),  # nova coluna opcional -> evolução segura
        }
        schema_audit = audit_schema_evolution(expected_schema, incoming_schema)

        self._log_contract(
            "GOLD_OBSERVABILITY",
            "iceberg_schema_evolution_guard",
            "PASS" if schema_audit["breaking_count"] == 0 else "FAIL",
            schema_audit["breaking_count"],
            (
                f"Schema v1.0->v1.1: {schema_audit['safe_count']} evolução(ões) segura(s), "
                f"{schema_audit['breaking_count']} quebra(s) bloqueada(s)."
            ),
        )
        self.conn.commit()

        return {
            "drift_monitors": drift_monitors,
            "schema_audit": schema_audit,
        }

    def close(self) -> None:
        self.conn.close()


# =============================================================================
# 4.5 MOTOR ESTATÍSTICO DE OBSERVABILIDADE (PSI, TESTE KS & SCHEMA EVOLUTION)
# =============================================================================

def compute_psi(
    reference: Sequence[float],
    current: Sequence[float],
    n_bins: int = 10,
    eps: float = 1e-4,
) -> Dict[str, Any]:
    """
    Calcula o Population Stability Index (PSI) entre a distribuição de referência (Q)
    e a distribuição corrente/produção (P), usando quantis ajustados estritamente na
    referência:
        PSI = sum_i (P_i - Q_i) * ln(P_i / Q_i)
    Faixas canônicas de governança bancária:
        < 0.10 : Estável | 0.10 - 0.25 : Alerta Moderado | > 0.25 : Drift Crítico
    """
    if len(reference) < 5 or len(current) < 5:
        return {"psi": 0.0, "status": "INSUFICIENTE", "n_bins": 0}

    ref_sorted = sorted(reference)
    n_ref = len(ref_sorted)
    # Cortar por quantis da referência (evitando bordas duplicadas)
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

    def _bin_props(values: Sequence[float]) -> List[float]:
        counts = [0] * k
        for v in values:
            for idx in range(k):
                if edges[idx] < v <= edges[idx + 1] or (idx == 0 and v <= edges[1]):
                    counts[idx] += 1
                    break
        total = float(len(values))
        # Piso numérico + renormalização para garantir estabilidade do log
        props = [max(c / total, eps) for c in counts]
        norm = sum(props)
        return [p / norm for p in props]

    q_props = _bin_props(reference)
    p_props = _bin_props(current)
    psi = sum((p - q) * math.log(p / q) for p, q in zip(p_props, q_props))

    if psi < 0.10:
        status = "ESTAVEL (<0.10)"
    elif psi <= 0.25:
        status = "MODERADO (0.10-0.25)"
    else:
        status = "CRITICO (>0.25)"

    return {"psi": psi, "status": status, "n_bins": k}


def compute_ks_2samp(
    sample_ref: Sequence[float],
    sample_cur: Sequence[float],
) -> Dict[str, float]:
    """
    Teste de Kolmogorov-Smirnov de 2 amostras em biblioteca padrão Python:
        D_KS = sup_x |F_1(x) - F_2(x)|
    Calcula p-valor assintótico bilateral com correção de continuidade de Stephens (1970).
    """
    n1 = len(sample_ref)
    n2 = len(sample_cur)
    if n1 == 0 or n2 == 0:
        return {"ks_stat": 0.0, "p_value": 1.0}

    s1 = sorted(sample_ref)
    s2 = sorted(sample_cur)
    i = 0
    j = 0
    d_max = 0.0

    while i < n1 and j < n2:
        x_val = s1[i] if s1[i] <= s2[j] else s2[j]
        while i < n1 and s1[i] <= x_val:
            i += 1
        while j < n2 and s2[j] <= x_val:
            j += 1
        diff = abs((i / n1) - (j / n2))
        if diff > d_max:
            d_max = diff

    n_eff = (n1 * n2) / float(n1 + n2)
    en = math.sqrt(n_eff)
    lam = (en + 0.12 + (0.11 / en)) * d_max
    if lam < 1e-8:
        p_val = 1.0
    else:
        total = 0.0
        for k in range(1, 101):
            term = math.exp(-2.0 * (k * k) * (lam * lam))
            total += term if (k % 2 == 1) else -term
            if term < 1e-12:
                break
        p_val = max(0.0, min(1.0, 2.0 * total))

    return {"ks_stat": d_max, "p_value": p_val}


def audit_schema_evolution(
    expected_schema: Dict[str, Tuple[str, bool]],
    incoming_schema: Dict[str, Tuple[str, bool]],
) -> Dict[str, Any]:
    """
    Valida compatibilidade de evolução de schema (estilo Apache Iceberg / Delta Lake).
    Cada esquema mapeia: coluna -> (tipo_logico, nullable).
    """
    safe_widening = {
        ("INT32", "INT64"),
        ("FLOAT32", "FLOAT64"),
        ("FLOAT32", "DOUBLE"),
        ("DECIMAL(18,4)", "DECIMAL(28,6)"),
    }
    events: List[Dict[str, str]] = []
    safe_count = 0
    breaking_count = 0

    for col, (exp_type, exp_null) in expected_schema.items():
        if col not in incoming_schema:
            breaking_count += 1
            events.append({
                "column": col,
                "change": "COLUMN_DROPPED",
                "severity": "BREAKING",
                "detail": f"Coluna obrigatória '{col}' ({exp_type}) ausente no payload -> bloqueio de ingestão!",
            })
            continue
        inc_type, inc_null = incoming_schema[col]
        if inc_type != exp_type:
            if (exp_type, inc_type) in safe_widening:
                safe_count += 1
                events.append({
                    "column": col,
                    "change": "TYPE_WIDENING",
                    "severity": "SAFE",
                    "detail": f"Alargamento seguro de tipo: {exp_type} -> {inc_type} (compatível Iceberg).",
                })
            else:
                breaking_count += 1
                events.append({
                    "column": col,
                    "change": "TYPE_NARROWING_OR_MISMATCH",
                    "severity": "BREAKING",
                    "detail": f"Quebra de tipo: {exp_type} -> {inc_type} (perda de precisão / contrato violado).",
                })
        elif (not inc_null) and exp_null:
            breaking_count += 1
            events.append({
                "column": col,
                "change": "NULLABILITY_TIGHTENED",
                "severity": "BREAKING",
                "detail": f"Restrição NOT NULL adicionada retroativamente em '{col}'.",
            })

    for col, (inc_type, inc_null) in incoming_schema.items():
        if col not in expected_schema:
            if inc_null:
                safe_count += 1
                events.append({
                    "column": col,
                    "change": "ADD_NULLABLE_COLUMN",
                    "severity": "SAFE",
                    "detail": f"Nova coluna opcional '{col}' ({inc_type}, NULL) -> evolução retrocompatível permitida.",
                })
            else:
                breaking_count += 1
                events.append({
                    "column": col,
                    "change": "ADD_REQUIRED_COLUMN",
                    "severity": "BREAKING",
                    "detail": f"Nova coluna NOT NULL '{col}' ({inc_type}) sem default quebra leitores históricos.",
                })

    verdict = "PASS" if (breaking_count == 0 and safe_count == 0) else (
        "SAFE_EVOLUTION" if breaking_count == 0 else "BLOCK_PIPELINE_BREAKING_CHANGE"
    )
    return {
        "verdict": verdict,
        "safe_count": safe_count,
        "breaking_count": breaking_count,
        "events": events,
    }


# =============================================================================
# 5. RELATÓRIO EXECUTIVO AUTOMATIZADO NO TERMINAL
# =============================================================================

def print_executive_report(
    mode_label: str,
    bronze_counts: Dict[str, int],
    dq_summary: Dict[str, Any],
    wh: MedallionWarehouse,
    pit_exp: Dict[str, Any],
    prec_audit: PrecisionAuditResult,
    obs_report: Dict[str, Any],
) -> None:
    """Imprime relatório analítico completo e estruturado no terminal."""
    sep = "=" * 92
    sub = "-" * 92

    print(sep)
    print("  PIPELINE ETL MEDALHÃO & BANCO BI-TEMPORAL (POINT-IN-TIME) — CAPÍTULO 6")
    print("  A Bíblia Integrada da Economia, Finanças e Inteligência Decisória")
    print(f"  Modo de Ingestão: {mode_label} | SQLite {sqlite3.sqlite_version}")
    print(sep)

    # 1. Auditoria IEEE 754 vs Decimal
    print("\n[1] AUDITORIA NUMÉRICA: PONTO FLUTUANTE IEEE 754 (float) vs. DECIMAL CONTÁBIL")
    print(sub)
    print(f"  Teste clássico binário  : 0.1 + 0.2 em float = {prec_audit.classic_sum_float:.17f} (== 0.3? {prec_audit.classic_float_equals_03})")
    print(f"  Teste exato Decimal     : 0.1 + 0.2 em Decimal = {prec_audit.classic_sum_decimal}")
    print(f"  Carteira auditada       : {prec_audit.n_contracts:,} contratos x R$ {prec_audit.principal_per_contract:,.2f} @ {prec_audit.annual_rate*100:.2f}% a.a. ({prec_audit.business_days} d.u.)")
    print(f"  Total acumulado (float) : R$ {prec_audit.total_float_brl:,.2f}")
    print(f"  Total liquidado (Dec.)  : R$ {prec_audit.total_decimal_brl:,.2f}")
    print(f"  Deriva contábil (drift) : R$ {prec_audit.cent_drift_brl:,.2f}  <-- Em liquidação bancária, 1 centavo quebra a conciliação!")

    # 2. Camada Bronze
    print("\n[2] CAMADA BRONZE (RAW IMUTÁVEL + PAYLOAD HASH SHA-256)")
    print(sub)
    for tbl, cnt in bronze_counts.items():
        print(f"  {tbl:<28s} : {cnt:>6d} registros ingeridos")

    # 3. Data Contracts & Quarentena
    print("\n[3] MOTOR DE DATA CONTRACTS & QUARENTENA DE ANOMALIAS (BRONZE -> SILVER)")
    print(sub)
    contracts = wh.conn.execute("SELECT layer, contract_name, status, violations_count, details FROM dq_contract_results").fetchall()
    for c in contracts:
        print(f"  [{c['status']:<4s}] {c['contract_name']:<32s} | Violações: {c['violations_count']:>2d} | {c['details']}")

    quarantine_rows = wh.conn.execute(
        "SELECT reference_date, entity_key, rule_name, observed_value, diagnostic_metric FROM dq_quarantine ORDER BY reference_date"
    ).fetchall()
    if quarantine_rows:
        print("\n  Registros enviados à tabela `dq_quarantine` (linhagem preservada):")
        for q in quarantine_rows:
            print(f"    - {q['reference_date']} | {q['entity_key']:<8s} | {q['rule_name']:<28s} | Valor={q['observed_value']:>9s} | {q['diagnostic_metric']}")

    # 4. Camada Gold — Macroeconomia (Últimos 6 meses)
    print("\n[4] CAMADA GOLD — PAINEL MACROANALÍTICO (SQL CTEs + WINDOW FUNCTIONS)")
    print(sub)
    macro_rows = wh.conn.execute(
        """
        SELECT reference_date, selic_meta_aa, ipca_mom_pct, ipca_12m_pct,
               real_selic_fisher, ptax_usd, ptax_12m_chg_pct, br_us_rate_spread
        FROM gold_macro_monthly
        WHERE ipca_12m_pct IS NOT NULL
        ORDER BY reference_date DESC
        LIMIT 8
        """
    ).fetchall()
    print(f"  {'Data Ref.':<11s} {'Selic%':>7s} {'IPCA m%':>8s} {'IPCA 12m%':>10s} {'Juro Real%':>11s} {'PTAX':>7s} {'PTAX 12m%':>10s} {'Spread BR-US':>13s}")
    for r in reversed(macro_rows):
        ptax_12m = f"{r['ptax_12m_chg_pct']:+9.2f}%" if r["ptax_12m_chg_pct"] is not None else "       N/A"
        print(
            f"  {r['reference_date']:<11s} {r['selic_meta_aa']:>6.2f}% {r['ipca_mom_pct']:>7.2f}% "
            f"{r['ipca_12m_pct']:>9.2f}% {r['real_selic_fisher']:>10.2f}% {r['ptax_usd']:>7.2f} "
            f"{ptax_12m} {r['br_us_rate_spread']:>+11.2f}pp"
        )

    # 5. Camada Gold — Ações: Impacto do Ajuste de Corporate Actions
    print("\n[5] CAMADA GOLD — AÇÕES (ALPH3.SA): SÉRIE BRUTA vs. AJUSTADA (SPLIT 2:1 + DIVIDENDO)")
    print(sub)
    eq_stats = wh.conn.execute(
        """
        SELECT
            COUNT(*) AS n_days,
            MIN(reference_date) AS d_start,
            MAX(reference_date) AS d_end,
            (SELECT raw_close FROM gold_equity_analytics ORDER BY reference_date ASC LIMIT 1) AS raw_start,
            (SELECT raw_close FROM gold_equity_analytics ORDER BY reference_date DESC LIMIT 1) AS raw_end,
            (SELECT adj_close FROM gold_equity_analytics ORDER BY reference_date ASC LIMIT 1) AS adj_start,
            (SELECT adj_close FROM gold_equity_analytics ORDER BY reference_date DESC LIMIT 1) AS adj_end,
            MIN(drawdown_raw_pct) AS mdd_raw,
            MIN(drawdown_adj_pct) AS mdd_adj,
            AVG(vol_21d_ann) AS avg_vol_ann,
            MIN(raw_log_ret) * 100.0 AS worst_day_raw_pct,
            MIN(adj_log_ret) * 100.0 AS worst_day_adj_pct
        FROM gold_equity_analytics
        """
    ).fetchone()
    raw_tot_ret = ((eq_stats["raw_end"] / eq_stats["raw_start"]) - 1.0) * 100.0
    adj_tot_ret = ((eq_stats["adj_end"] / eq_stats["adj_start"]) - 1.0) * 100.0
    print(f"  Período analisado ({eq_stats['n_days']} pregões): {eq_stats['d_start']} a {eq_stats['d_end']}")
    print(f"  Série BRUTA (sem ajuste split/div) : Preço {eq_stats['raw_start']:6.2f} -> {eq_stats['raw_end']:6.2f} | Retorno: {raw_tot_ret:+6.2f}% | Max DD: {eq_stats['mdd_raw']:+6.2f}% | Pior dia: {eq_stats['worst_day_raw_pct']:+6.2f}%")
    print(f"  Série AJUSTADA (Total Return)      : Preço {eq_stats['adj_start']:6.2f} -> {eq_stats['adj_end']:6.2f} | Retorno: {adj_tot_ret:+6.2f}% | Max DD: {eq_stats['mdd_adj']:+6.2f}% | Pior dia: {eq_stats['worst_day_adj_pct']:+6.2f}%")
    print(f"  Volatilidade média anualizada (21d): {eq_stats['avg_vol_ann']:.2f}% a.a.")
    print("  Diagnóstico: Sem o ajuste retroativo do split 2:1 (16/09/2024) e do dividendo (R$ 2,40),")
    print("               um backtest enxergaria uma queda fantasma de ~-69% em log-retorno no dia do split!")

    # 6. Experimento Point-in-Time vs Look-Ahead Bias
    print("\n[6] AUDITORIA BI-TEMPORAL EM SQL: POINT-IN-TIME (CORRETO) vs. LOOK-AHEAD BIAS")
    print(sub)
    print(f"  Horizonte: {pit_exp['n_months']} rebalanceamentos mensais | Regra: Equity se (PIB YoY >= 2,50% E P/L <= 17,50x), senão Selic")
    print(f"  Benchmark Buy & Hold ALPH3.SA      : Retorno Acumulado = {pit_exp['cum_ret_buy_hold_pct']:+7.2f}%")
    print(f"  Estratégia A (INGÊNUA / LOOK-AHEAD): Retorno Acumulado = {pit_exp['cum_ret_lookahead_pct']:+7.2f}% | Sharpe = {pit_exp['sharpe_lookahead']:+.2f} | Max DD = {pit_exp['max_dd_lookahead_pct']:+6.2f}%")
    print(f"  Estratégia B (RIGOROSA / PIT ASOF) : Retorno Acumulado = {pit_exp['cum_ret_pit_pct']:+7.2f}% | Sharpe = {pit_exp['sharpe_pit']:+.2f} | Max DD = {pit_exp['max_dd_pit_pct']:+6.2f}%")
    print(f"  Distorção ('Alpha Fantasma')       : {pit_exp['phantom_alpha_bps']:+7.0f} bps ({pit_exp['cum_ret_lookahead_pct'] - pit_exp['cum_ret_pit_pct']:+.2f} p.p.) causados exclusivamente por vazamento temporal!")

    if pit_exp["divergent_months"]:
        print(f"\n  Meses em que o Look-Ahead Bias alterou a decisão de alocação ({len(pit_exp['divergent_months'])} de {pit_exp['n_months']} meses):")
        print(f"  {'Mês':<8s} {'PIB PIT':>8s} {'PIB LA':>8s} {'P/L PIT':>8s} {'P/L LA':>8s} {'Dec. PIT':<9s} {'Dec. LA':<9s} {'Ret. Ação t+1':>14s}")
        for dm in pit_exp["divergent_months"]:
            print(
                f"  {dm['ym']:<8s} {dm['gdp_pit']:>7.2f}% {dm['gdp_lookahead']:>7.2f}% "
                f"{dm['pe_pit']:>7.2f}x {dm['pe_lookahead']:>7.2f}x {dm['alloc_pit']:<9s} "
                f"{dm['alloc_lookahead']:<9s} {dm['next_m_eq_ret_pct']:>+13.2f}%"
            )

    # 7. Observabilidade de Data Drift (PSI + Teste KS) & Schema Evolution (Iceberg/Delta)
    print("\n[7] OBSERVABILIDADE DE DATA DRIFT (PSI + TESTE KS) & ALERTA DE SCHEMA EVOLUTION")
    print(sub)
    print("  Comparação: Janela de Referência (2024 — Regime Base) vs. Janela Produção (2S 2025 — Estresse)")
    print(f"  {'Feature / Métrica':<36s} {'Méd.Ref':>8s} {'Méd.Atual':>9s} {'PSI':>7s} {'D_KS':>7s} {'p-valor':>9s} {'Status PSI':<20s}")
    for m in obs_report["drift_monitors"]:
        print(
            f"  {m['feature']:<36s} {m['mean_ref']:>8.3f} {m['mean_cur']:>9.3f} "
            f"{m['psi']:>7.3f} {m['ks_stat']:>7.3f} {m['ks_pvalue']:>9.5f} {m['psi_status']:<20s}"
        )

    sa = obs_report["schema_audit"]
    print(f"\n  Auditoria de Schema Evolution (Contrato Iceberg/Delta v1.0 -> Feed v1.1): [{sa['verdict']}]")
    print(f"  Resumo: {sa['safe_count']} evolução(ões) retrocompatível(is) | {sa['breaking_count']} quebra(s) de contrato bloqueada(s)")
    for ev in sa["events"]:
        print(f"    - [{ev['severity']:<8s}] {ev['column']:<15s} | {ev['change']:<26s} | {ev['detail']}")

    print(sep)
    print("  Pipeline concluído com integridade auditável (Zero Look-Ahead Bias + Drift/Schema Guards).")
    print(sep)


# =============================================================================
# 6. ORQUESTRADOR PRINCIPAL (CLI)
# =============================================================================

def try_online_ingestion(cache_dir: Path) -> Tuple[Optional[List[Dict[str, Any]]], str]:
    """
    Tenta coletar séries reais da API do BCB/SGS (Selic 432, IPCA 433, PTAX 1) e FRED (FEDFUNDS).
    Caso não haja conectividade ou ocorra bloqueio de rede, retorna None para fallback offline.
    """
    http = ResilientHTTPClient(cache_dir=cache_dir, max_retries=2, timeout_sec=8.0)
    bcb = BCBSGSClient(http)
    fred = FREDClient(http)

    start_d = dt.date(2023, 1, 1)
    end_d = dt.date(2025, 12, 31)
    collected: List[Dict[str, Any]] = []

    try:
        collected.extend(bcb.fetch_series(433, start_d, end_d, "BR_IPCA_MOM", publication_lag_days=10))
        collected.extend(fred.fetch_series("FEDFUNDS", start_d, end_d, "US_FEDFUNDS", publication_lag_days=2))
        if len(collected) >= 24:
            return collected, "ONLINE (BCB/SGS + FRED) + Complemento Bi-Temporal Offline"
    except Exception as exc:
        return None, f"OFFLINE DETERMINÍSTICO (Fallback automático após falha de rede: {type(exc).__name__})"

    return None, "OFFLINE DETERMINÍSTICO (Resposta online insuficiente)"


def main(argv: Optional[Sequence[str]] = None) -> int:
    parser = argparse.ArgumentParser(
        description="Pipeline ETL Medalhão (Bronze/Silver/Gold) e Banco Bi-Temporal — Capítulo 6"
    )
    parser.add_argument("--online", action="store_true", help="Tenta ingestão real das APIs BCB/SGS e FRED com fallback offline.")
    parser.add_argument("--db-path", default=":memory:", help="Caminho do banco SQLite (padrão: :memory:).")
    parser.add_argument("--export-dir", default=None, help="Diretório opcional para exportar CSVs das tabelas Gold e DQ.")
    parser.add_argument("--seed", type=int, default=42, help="Semente determinística do gerador offline (padrão: 42).")
    args = parser.parse_args(argv)

    # 1. Auditoria IEEE 754 vs Decimal
    prec_audit = run_ieee754_vs_decimal_audit()

    # 2. Preparar fontes (offline determinístico + opcional online real)
    gen = OfflineMacroMarketGenerator(seed=args.seed)
    macro_records = gen.generate_macro_records()
    fundamentals_records = gen.generate_fundamentals_records()
    market_records, corp_actions = gen.generate_market_and_corp_actions()

    mode_label = "OFFLINE DETERMINÍSTICO (Reprodutível, seed=%d)" % args.seed
    if args.online:
        cache_dir = Path.home() / ".cache" / "biblia_cap06_apis"
        online_recs, mode_label = try_online_ingestion(cache_dir)
        if online_recs:
            # Mesclar séries online reais mantendo PIB bi-temporal, Selic e PTAX consistentes
            online_codes = {r["series_code"] for r in online_recs}
            macro_records = [r for r in macro_records if r["series_code"] not in online_codes] + online_recs

    # 3. Executar Pipeline Medalhão no SQLite
    batch_id = f"BATCH_{dt.datetime.now(dt.timezone.utc).strftime('%Y%m%dT%H%M%SZ')}"
    wh = MedallionWarehouse(db_path=args.db_path)
    try:
        bronze_counts = wh.ingest_bronze(
            batch_id=batch_id,
            macro_records=macro_records,
            market_records=market_records,
            corp_actions=corp_actions,
            fundamentals_records=fundamentals_records,
        )
        dq_summary = wh.transform_bronze_to_silver()
        wh.build_gold_analytics()
        pit_exp = wh.run_pit_vs_lookahead_experiment()
        obs_report = wh.run_drift_and_schema_observability(seed=args.seed)

        print_executive_report(mode_label, bronze_counts, dq_summary, wh, pit_exp, prec_audit, obs_report)

        if args.export_dir:
            exported = wh.export_gold_csv(Path(args.export_dir))
            print(f"\nArquivos Gold/DQ exportados ({len(exported)}):")
            for p in exported:
                print(f"  - {p.resolve()}")
    finally:
        wh.close()

    return 0


if __name__ == "__main__":
    sys.exit(main())
