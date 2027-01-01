from __future__ import annotations

import json
from typing import Any, Literal, Union

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import get_db, sqlite_write_lock
from app.workstation.conventions import BaseContagem, parse_numeric_vector
from app.workstation.credit import (
    SistemaAmortizacao,
    calcular_alavancagens_dscr,
    calcular_wacc,
    simular_amortizacao,
)
from app.workstation.fpa import (
    calcular_breakeven,
    calcular_bridge_ebitda,
    calcular_ciclos_ncg,
    calcular_roic_dupont,
)
from app.workstation.matfin import (
    calcular_desconto,
    calcular_duration,
    calcular_tvm,
    converter_taxas,
)
from app.workstation.models import WorkstationScenario
from app.workstation.portfolio import analisar_portfolio, analisar_renda_fixa
from app.workstation.valuation import (
    analisar_projeto_vpl_tir,
    calcular_dcf,
    calcular_multiplos,
)

VectorInput = Union[list[float], str]

router = APIRouter(prefix="/api/workstation", tags=["Workstation Financeira Quantitativa"])


def _run_domain(fn, *args, **kwargs) -> dict[str, Any]:
    try:
        return fn(*args, **kwargs)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.get("/health")
def workstation_health():
    return {
        "status": "ok",
        "engine": "Python FastAPI (NumPy + SciPy)",
        "modules": ["matfin", "credito", "valuation", "portfolio", "fpa"],
    }


# ===================== 1. MATFIN =====================
class TaxasRequest(BaseModel):
    taxa_anual_pct: float = 12.0
    dias_periodo: int = Field(21, gt=0)
    base: BaseContagem = "252"
    inflacao_anual_pct: float | None = 4.5


class TvmRequest(BaseModel):
    resolver: Literal["FV", "PV", "PMT", "N", "RATE"] = "FV"
    pv: float = -10000.0
    fv: float = 0.0
    pmt: float = -500.0
    n: float = 60.0
    taxa_periodo_pct: float = 0.95
    antecipado: bool = False


class DescontoRequest(BaseModel):
    valor_nominal: float = 10000.0
    taxa_anual_pct: float = 15.0
    dias: int = 90
    base: BaseContagem = "360"
    tipo: Literal["RACIONAL_COMPOSTO", "RACIONAL_SIMPLES", "COMERCIAL_SIMPLES"] = "RACIONAL_COMPOSTO"


class DurationRequest(BaseModel):
    fluxos: VectorInput = "50, 50, 50, 1050"
    taxa_periodo_pct: float = 6.0
    periodos_por_ano: int = 2

    @field_validator("fluxos", mode="before")
    @classmethod
    def _parse_fluxos(cls, v: Any) -> list[float]:
        return parse_numeric_vector(v)


@router.post("/matfin/taxas")
def api_matfin_taxas(req: TaxasRequest):
    return _run_domain(converter_taxas, req.taxa_anual_pct, req.dias_periodo, req.base, req.inflacao_anual_pct)


@router.post("/matfin/tvm")
def api_matfin_tvm(req: TvmRequest):
    return _run_domain(calcular_tvm, req.resolver, req.pv, req.fv, req.pmt, req.n, req.taxa_periodo_pct, req.antecipado)


@router.post("/matfin/desconto")
def api_matfin_desconto(req: DescontoRequest):
    return _run_domain(calcular_desconto, req.valor_nominal, req.taxa_anual_pct, req.dias, req.base, req.tipo)


@router.post("/matfin/duration")
def api_matfin_duration(req: DurationRequest):
    return _run_domain(calcular_duration, req.fluxos, req.taxa_periodo_pct, req.periodos_por_ano)


# ===================== 2. CRÉDITO & CAPITAL =====================
class AmortizacaoRequest(BaseModel):
    principal: float = 100000.0
    taxa_mensal_pct: float = 1.0
    prazo_meses: int = 12
    sistema: SistemaAmortizacao = "PRICE"
    tarifa_abertura: float = 0.0
    seguro_mensal: float = 0.0
    amortizacao_extra_mensal: float = 0.0


class WaccRequest(BaseModel):
    valor_patrimonio_e: float = 600000.0
    valor_divida_d: float = 400000.0
    taxa_livre_risco_pct: float = 11.0
    beta: float = 1.15
    premio_risco_mercado_pct: float = 5.5
    custo_divida_kd_pct: float = 13.5
    aliquota_ir_pct: float = 34.0
    premio_risco_pais_pct: float = 0.0


class AlavancagensRequest(BaseModel):
    receita_liquida: float = 1000000.0
    custos_variaveis: float = 550000.0
    custos_fixos_operacionais: float = 250000.0
    despesas_juros: float = 60000.0
    amortizacao_principal_periodo: float = 80000.0
    ebitda: float | None = 240000.0
    impostos_caixa: float = 30000.0


@router.post("/credito/amortizacao")
def api_credito_amortizacao(req: AmortizacaoRequest):
    return _run_domain(
        simular_amortizacao,
        req.principal,
        req.taxa_mensal_pct,
        req.prazo_meses,
        req.sistema,
        req.tarifa_abertura,
        req.seguro_mensal,
        req.amortizacao_extra_mensal,
    )


@router.post("/credito/wacc")
def api_credito_wacc(req: WaccRequest):
    return _run_domain(
        calcular_wacc,
        req.valor_patrimonio_e,
        req.valor_divida_d,
        req.taxa_livre_risco_pct,
        req.beta,
        req.premio_risco_mercado_pct,
        req.custo_divida_kd_pct,
        req.aliquota_ir_pct,
        req.premio_risco_pais_pct,
    )


@router.post("/credito/alavancagens")
def api_credito_alavancagens(req: AlavancagensRequest):
    return _run_domain(
        calcular_alavancagens_dscr,
        req.receita_liquida,
        req.custos_variaveis,
        req.custos_fixos_operacionais,
        req.despesas_juros,
        req.amortizacao_principal_periodo,
        req.ebitda,
        req.impostos_caixa,
    )


# ===================== 3. VALUATION =====================
class ProjetoRequest(BaseModel):
    fluxos: VectorInput = "-100000, 30000, 35000, 40000, 45000"
    taxa_desconto_pct: float = 12.0
    taxa_financiamento_pct: float | None = None
    taxa_reinvestimento_pct: float | None = None

    @field_validator("fluxos", mode="before")
    @classmethod
    def _parse_fluxos(cls, v: Any) -> list[float]:
        return parse_numeric_vector(v)


class DcfRequest(BaseModel):
    fluxos_projetados: VectorInput = "120000, 138000, 158000, 178000, 196000"
    taxa_desconto_pct: float = 13.0
    taxa_crescimento_perpetuo_g_pct: float = 4.0
    divida_liquida: float = 250000.0
    numero_acoes: float = 100000.0
    modelo: Literal["FCFF", "FCFE"] = "FCFF"
    passo_sensibilidade_pp: float = 1.0

    @field_validator("fluxos_projetados", mode="before")
    @classmethod
    def _parse_fluxos(cls, v: Any) -> list[float]:
        return parse_numeric_vector(v)


class MultiplosRequest(BaseModel):
    preco_acao: float = 28.5
    numero_acoes: float = 1000000.0
    divida_bruta: float = 12000000.0
    caixa: float = 4000000.0
    receita_liquida: float = 25000000.0
    ebitda: float = 6500000.0
    lucro_liquido: float = 3200000.0
    patrimonio_liquido: float = 18000000.0
    dividendos_anuais_totais: float = 1400000.0


@router.post("/valuation/projeto")
def api_valuation_projeto(req: ProjetoRequest):
    return _run_domain(
        analisar_projeto_vpl_tir,
        req.fluxos,
        req.taxa_desconto_pct,
        req.taxa_financiamento_pct,
        req.taxa_reinvestimento_pct,
    )


@router.post("/valuation/dcf")
def api_valuation_dcf(req: DcfRequest):
    return _run_domain(
        calcular_dcf,
        req.fluxos_projetados,
        req.taxa_desconto_pct,
        req.taxa_crescimento_perpetuo_g_pct,
        req.divida_liquida,
        req.numero_acoes,
        req.modelo,
        req.passo_sensibilidade_pp,
    )


@router.post("/valuation/multiplos")
def api_valuation_multiplos(req: MultiplosRequest):
    return _run_domain(
        calcular_multiplos,
        req.preco_acao,
        req.numero_acoes,
        req.divida_bruta,
        req.caixa,
        req.receita_liquida,
        req.ebitda,
        req.lucro_liquido,
        req.patrimonio_liquido,
        req.dividendos_anuais_totais,
    )


# ===================== 4. PORTFÓLIO & RENDA FIXA =====================
class PortfolioRequest(BaseModel):
    retornos_pct: VectorInput = "1.8, -0.9, 2.4, 1.1, -2.2, 3.0, 0.8, 1.5, -0.6, 2.1, 1.4, 1.9"
    retornos_benchmark_pct: VectorInput | None = "1.2, -1.1, 1.9, 0.9, -2.5, 2.2, 0.6, 1.1, -0.8, 1.6, 1.0, 1.3"
    taxa_livre_risco_anual_pct: float = 10.5
    periodos_por_ano: int = 12
    nivel_confianca_var_pct: float = 95.0

    @field_validator("retornos_pct", mode="before")
    @classmethod
    def _parse_retornos(cls, v: Any) -> list[float]:
        return parse_numeric_vector(v)

    @field_validator("retornos_benchmark_pct", mode="before")
    @classmethod
    def _parse_bench(cls, v: Any) -> list[float] | None:
        if v is None or (isinstance(v, str) and not v.strip()):
            return None
        return parse_numeric_vector(v)


class RendaFixaRequest(BaseModel):
    valor_face: float = 1000.0
    taxa_anual_pct: float = 12.0
    dias: int = 252
    base: BaseContagem = "252"
    cupom_semestral_pct: float = 0.0
    preco_mercado_para_ytm: float | None = None
    dias_corridos_ir: int = 365
    inflacao_anual_pct: float = 4.5


@router.post("/portfolio/analise")
def api_portfolio_analise(req: PortfolioRequest):
    return _run_domain(
        analisar_portfolio,
        req.retornos_pct,
        req.retornos_benchmark_pct,
        req.taxa_livre_risco_anual_pct,
        req.periodos_por_ano,
        req.nivel_confianca_var_pct,
    )


@router.post("/portfolio/renda-fixa")
def api_portfolio_renda_fixa(req: RendaFixaRequest):
    return _run_domain(
        analisar_renda_fixa,
        req.valor_face,
        req.taxa_anual_pct,
        req.dias,
        req.base,
        req.cupom_semestral_pct,
        req.preco_mercado_para_ytm,
        req.dias_corridos_ir,
        req.inflacao_anual_pct,
    )


# ===================== 5. FP&A =====================
class CiclosRequest(BaseModel):
    receita_anual: float = 3600000.0
    cmv_anual: float = 2160000.0
    compras_anuais: float | None = 2160000.0
    estoques: float = 270000.0
    contas_a_receber: float = 450000.0
    fornecedores: float = 210000.0
    outros_ativos_operacionais: float = 0.0
    outros_passivos_operacionais: float = 0.0
    base_dias: int = 360


class BreakevenRequest(BaseModel):
    preco_unitario: float = 150.0
    custo_variavel_unitario: float = 90.0
    custos_fixos_totais: float = 120000.0
    depreciacao_nao_caixa: float = 18000.0
    lucro_alvo: float = 45000.0
    volume_atual_unidades: float | None = 2800.0


class RoicDupontRequest(BaseModel):
    receita_liquida: float = 5000000.0
    ebit: float = 900000.0
    lair: float = 780000.0
    lucro_liquido: float = 514800.0
    ativo_total: float = 4000000.0
    patrimonio_liquido: float = 2200000.0
    capital_investido: float = 3100000.0
    aliquota_ir_efetiva_pct: float = 34.0


class BridgeEbitdaRequest(BaseModel):
    volume_orcado: float = 10000.0
    preco_orcado: float = 100.0
    custo_var_unit_orcado: float = 60.0
    custo_fixo_orcado: float = 200000.0
    volume_real: float = 11200.0
    preco_real: float = 98.0
    custo_var_unit_real: float = 58.5
    custo_fixo_real: float = 210000.0


@router.post("/fpa/ciclos")
def api_fpa_ciclos(req: CiclosRequest):
    return _run_domain(
        calcular_ciclos_ncg,
        req.receita_anual,
        req.cmv_anual,
        req.compras_anuais,
        req.estoques,
        req.contas_a_receber,
        req.fornecedores,
        req.outros_ativos_operacionais,
        req.outros_passivos_operacionais,
        req.base_dias,
    )


@router.post("/fpa/breakeven")
def api_fpa_breakeven(req: BreakevenRequest):
    return _run_domain(
        calcular_breakeven,
        req.preco_unitario,
        req.custo_variavel_unitario,
        req.custos_fixos_totais,
        req.depreciacao_nao_caixa,
        req.lucro_alvo,
        req.volume_atual_unidades,
    )


@router.post("/fpa/roic-dupont")
def api_fpa_roic_dupont(req: RoicDupontRequest):
    return _run_domain(
        calcular_roic_dupont,
        req.receita_liquida,
        req.ebit,
        req.lair,
        req.lucro_liquido,
        req.ativo_total,
        req.patrimonio_liquido,
        req.capital_investido,
        req.aliquota_ir_efetiva_pct,
    )


@router.post("/fpa/bridge-ebitda")
def api_fpa_bridge_ebitda(req: BridgeEbitdaRequest):
    return _run_domain(
        calcular_bridge_ebitda,
        req.volume_orcado,
        req.preco_orcado,
        req.custo_var_unit_orcado,
        req.custo_fixo_orcado,
        req.volume_real,
        req.preco_real,
        req.custo_var_unit_real,
        req.custo_fixo_real,
    )


# ===================== 6. CENÁRIOS SALVOS (SQLite WAL) =====================
class ScenarioCreate(BaseModel):
    title: str
    module: str
    operation: str
    summary_note: str = ""
    inputs: dict[str, Any] = Field(default_factory=dict)
    resultado: dict[str, Any] = Field(default_factory=dict)


@router.get("/scenarios")
def list_scenarios(db: Session = Depends(get_db)):
    items = db.execute(select(WorkstationScenario).order_by(WorkstationScenario.created_at.desc())).scalars().all()
    out = []
    for s in items:
        try:
            params = json.loads(s.parameters_json or "{}")
        except Exception:
            params = {}
        out.append(
            {
                "id": s.id,
                "title": s.title,
                "module": s.module,
                "operation": s.operation,
                "summary_note": s.summary_note,
                "inputs": params.get("inputs", {}),
                "resultado": params.get("resultado", {}),
                "created_at": s.created_at.isoformat() if s.created_at else None,
            }
        )
    return {"items": out}


@router.post("/scenarios", status_code=201)
def create_scenario(req: ScenarioCreate, db: Session = Depends(get_db)):
    sc = WorkstationScenario(
        title=req.title.strip() or f"{req.module}/{req.operation}",
        module=req.module,
        operation=req.operation,
        summary_note=req.summary_note.strip(),
        parameters_json=json.dumps({"inputs": req.inputs, "resultado": req.resultado}, ensure_ascii=False),
    )
    with sqlite_write_lock:
        db.add(sc)
        db.commit()
        db.refresh(sc)
    return {"id": sc.id, "status": "created"}


@router.delete("/scenarios/{scenario_id}")
def delete_scenario(scenario_id: int, db: Session = Depends(get_db)):
    sc = db.get(WorkstationScenario, scenario_id)
    if not sc:
        raise HTTPException(status_code=404, detail="Cenário não encontrado.")
    with sqlite_write_lock:
        db.delete(sc)
        db.commit()
    return {"status": "deleted", "id": scenario_id}
