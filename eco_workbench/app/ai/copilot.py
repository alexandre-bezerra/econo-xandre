from __future__ import annotations

import logging
from datetime import datetime, timezone
from typing import Any

import httpx
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ai.research import search_research_notes_bm25
from app.config import settings
from app.market.lakehouse import lakehouse
from app.market.models import MarketQuoteCache, Portfolio
from app.market.portfolio_engine import evaluate_real_transaction_portfolio

logger = logging.getLogger(__name__)


def check_ollama_status() -> dict[str, Any]:
    """Check if local Ollama CPU daemon is reachable (non-blocking, short timeout)."""
    try:
        with httpx.Client(timeout=1.5) as client:
            resp = client.get(f"{settings.ollama_base_url}/api/tags")
            if resp.status_code == 200:
                models = [m.get("name") for m in resp.json().get("models", [])]
                return {
                    "ollama_online": True,
                    "url": settings.ollama_base_url,
                    "default_model": settings.ollama_model,
                    "models": models,
                }
    except Exception:
        pass
    return {
        "ollama_online": False,
        "url": settings.ollama_base_url,
        "default_model": settings.ollama_model,
        "models": [],
        "mode": "deterministic-cpu-engine",
    }


def build_daily_briefing(db: Session, portfolio_id: int | None = None) -> dict[str, Any]:
    """Generate deterministic local pre/post-market briefing directly from DuckDB + SQLite."""
    quotes = db.execute(select(MarketQuoteCache)).scalars().all()
    valid = [q for q in quotes if q.change_pct is not None]
    top_gainers = sorted(valid, key=lambda q: q.change_pct or -999, reverse=True)[:5]
    top_losers = sorted(valid, key=lambda q: q.change_pct or 999)[:5]
    oversold = [q for q in quotes if q.rsi_14 is not None and q.rsi_14 <= 32.0]
    overbought = [q for q in quotes if q.rsi_14 is not None and q.rsi_14 >= 68.0]
    high_vol = [q for q in quotes if q.rel_volume is not None and q.rel_volume >= 1.8]

    port_summary = None
    if portfolio_id:
        p = db.get(Portfolio, portfolio_id)
        if p and p.transactions:
            perf = evaluate_real_transaction_portfolio(db, p)
            port_summary = {"name": p.name, **perf["summary"], "sharpe": perf["metrics"].get("sharpe")}

    lines = [
        f"### Briefing Local Macro-Quant ({datetime.now().strftime('%d/%m/%Y %H:%M')})",
        "",
        f"**Universo monitorado:** {len(quotes)} ativos no cache | Lakehouse DuckDB: {lakehouse.get_stats()['daily_rows']} barras diárias.",
    ]
    if top_gainers:
        lines.append("**Maiores altas:** " + ", ".join(f"`{q.ticker}` ({q.change_pct:+.2f}%)" for q in top_gainers))
    if top_losers:
        lines.append("**Maiores quedas:** " + ", ".join(f"`{q.ticker}` ({q.change_pct:+.2f}%)" for q in top_losers))
    if oversold:
        lines.append("**Sobrevendidos (RSI <= 32):** " + ", ".join(f"`{q.ticker}` (RSI {q.rsi_14:.1f})" for q in oversold[:6]))
    if overbought:
        lines.append("**Sobrecomprados (RSI >= 68):** " + ", ".join(f"`{q.ticker}` (RSI {q.rsi_14:.1f})" for q in overbought[:6]))
    if high_vol:
        lines.append("**Volume anormal (>= 1.8x média 20d):** " + ", ".join(f"`{q.ticker}` ({q.rel_volume:.1f}x)" for q in high_vol[:6]))
    if port_summary:
        lines.append(
            f"**Carteira `{port_summary['name']}`:** Patrimônio {port_summary['total_equity']:,.2f} | "
            f"Ganho Total {port_summary['total_gain']:+,.2f} | TWR {port_summary.get('twr_pct')}% | "
            f"MWR/TIR {port_summary.get('mwr_xirr_pct')}% | Sharpe {port_summary.get('sharpe')}"
        )

    return {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "markdown": "\n".join(lines),
        "gainers": [{"ticker": q.ticker, "change_pct": q.change_pct, "price": q.last_price} for q in top_gainers],
        "losers": [{"ticker": q.ticker, "change_pct": q.change_pct, "price": q.last_price} for q in top_losers],
        "oversold": [{"ticker": q.ticker, "rsi_14": q.rsi_14} for q in oversold],
        "overbought": [{"ticker": q.ticker, "rsi_14": q.rsi_14} for q in overbought],
        "high_rel_volume": [{"ticker": q.ticker, "rel_volume": q.rel_volume} for q in high_vol],
        "portfolio": port_summary,
    }


def ask_quant_copilot(
    db: Session,
    question: str,
    portfolio_id: int | None = None,
    use_ollama: bool = True,
) -> dict[str, Any]:
    """
    Grounded CPU Quant Copilot:
    1. Executes deterministic DuckDB/SQLite tools first (ZERO hallucinated numbers).
    2. If local Ollama is online and use_ollama=True, asks the small CPU LLM to synthesize the exact facts.
    3. Otherwise returns the crisp deterministic analyst response immediately (<20ms on CPU).
    """
    q_low = question.lower()
    facts: dict[str, Any] = {}
    tools_used: list[str] = []

    # Tool 1: Always pull compact briefing context
    briefing = build_daily_briefing(db, portfolio_id=portfolio_id)
    facts["briefing"] = briefing
    tools_used.append("daily_briefing")

    # Tool 2: Fast DuckDB screening when user asks about RSI, momentum, volatility, or top performers
    if any(k in q_low for k in ("rsi", "sobrevend", "sobrecompr", "momentum", "alta", "queda", "volatil", "screen", "barato", "sma")):
        max_rsi = 35.0 if "sobrevend" in q_low or "rsi <" in q_low else None
        min_rsi = 68.0 if "sobrecompr" in q_low or "rsi >" in q_low else None
        above_200 = True if "sma200" in q_low or "tendência" in q_low or "tendencia" in q_low else None
        screen_rows = lakehouse.fast_screen(
            max_rsi_14=max_rsi,
            min_rsi_14=min_rsi,
            above_sma_200=above_200,
            sort_by="ret_21d_pct",
            sort_dir="desc",
            limit=10,
        )
        facts["screener_top10"] = screen_rows
        tools_used.append("duckdb_fast_screener")

    # Tool 3: Research Notes BM25 search
    notes = search_research_notes_bm25(db, query=question, limit=4)
    if notes:
        facts["research_notes"] = notes
        tools_used.append("bm25_research_notes")

    # Deterministic answer (always valid even without Ollama)
    det_parts = [briefing["markdown"]]
    if "screener_top10" in facts and facts["screener_top10"]:
        det_parts.append("\n**Resultados DuckDB Screener (Top 5):**")
        for r in facts["screener_top10"][:5]:
            det_parts.append(
                f"- `{r['ticker']}`: Preço {r['last_price']} | Ret 21d: {r['ret_21d_pct']}% | RSI14: {r['rsi_14']} | Vol60d: {r['vol_60d_pct']}%"
            )
    if notes:
        det_parts.append("\n**Notas de Research Relacionadas:**")
        for n in notes[:3]:
            det_parts.append(f"- [{n.get('ticker') or 'Macro'}] **{n['title']}** — {n['content'][:160]}")

    deterministic_answer = "\n".join(det_parts)

    # Optional Ollama local synthesis (CPU friendly small model)
    if use_ollama:
        st = check_ollama_status()
        if st["ollama_online"]:
            model_name = settings.ollama_model
            if st["models"] and model_name not in st["models"]:
                model_name = st["models"][0]
            prompt = (
                "Você é o Copiloto Macro-Quant do eco_workbench. Responda em português objetivo usando "
                "EXCLUSIVAMENTE os dados verificados abaixo (nunca invente números).\n\n"
                f"DADOS VERIFICADOS:\n{deterministic_answer}\n\n"
                f"PERGUNTA DO USUÁRIO: {question}"
            )
            try:
                with httpx.Client(timeout=25.0) as client:
                    resp = client.post(
                        f"{settings.ollama_base_url}/api/generate",
                        json={"model": model_name, "prompt": prompt, "stream": False},
                    )
                    if resp.status_code == 200:
                        llm_text = resp.json().get("response", "").strip()
                        if llm_text:
                            return {
                                "engine": f"ollama:{model_name}",
                                "tools_used": tools_used,
                                "answer": llm_text,
                                "facts": facts,
                            }
            except Exception as exc:
                logger.info("Ollama inference skipped (%s); returning deterministic engine.", exc)

    return {
        "engine": "deterministic-cpu",
        "tools_used": tools_used,
        "answer": deterministic_answer,
        "facts": facts,
    }


def audit_trade_idea_mentor(
    db: Session,
    ticker: str,
    direction: str = "LONG",
    capital: float = 100000.0,
    risk_pct: float = 1.0,
    entry_price: float | None = None,
    stop_price: float | None = None,
    target_price: float | None = None,
    setup_name: str = "Tendência + Pullback",
    thesis: str = "",
    portfolio_id: int | None = None,
    use_ollama: bool = True,
) -> dict[str, Any]:
    """
    Senior Trader Pre-Trade Mentor Audit (100% grounded in DuckDB metrics):
    Scores the trade plan (0..100), checks macro regime, trend alignment, ATR stop quality,
    R:R ratio, portfolio correlation, and asks Socratic senior-trader questions.
    """
    from app.market.trader_ops import calculate_position_sizing, compute_market_regime

    sizing = calculate_position_sizing(
        db=db,
        ticker=ticker,
        direction=direction,
        capital=capital,
        risk_pct=risk_pct,
        entry_price=entry_price,
        stop_price=stop_price,
        target_price=target_price,
        portfolio_id=portfolio_id,
    )
    regime = compute_market_regime(db)
    diag = sizing["diagnosis"]

    score = 100
    questions: list[str] = []
    verdict_notes: list[str] = []

    for g in sizing["guardrails"]:
        sev = g["severity"]
        code = g["code"]
        if sev == "danger":
            score -= 30
            verdict_notes.append(f"[CRÍTICO] {g['message']}")
        elif sev == "warn":
            score -= 15
            verdict_notes.append(f"[ALERTA] {g['message']}")

        if code == "COUNTER_TREND":
            questions.append("Por que comprar contra a tendência da SMA 200 em vez de escolher um líder acima das médias?")
        elif code == "TIGHT_STOP_ATR":
            questions.append("Seu stop está menor que 1x ATR(14): se o ruído normal do pregão te estopar, qual será seu plano?")
        elif code == "LOW_RR":
            questions.append("Com R:R abaixo de 2:1 você precisa acertar mais de 50% só para empatar — há realmente espaço até a próxima resistência?")
        elif code == "HIGH_CORRELATION":
            questions.append("Você já carrega risco muito correlacionado na carteira: esta entrada diversifica ou apenas alavanca a mesma aposta?")
        elif code == "CONCENTRATION":
            questions.append("Se este ativo abrir em gap de -10% amanhã (balanço/fato relevante), seu patrimônio tolera esse tamanho de mão?")

    if direction == "LONG" and regime["regime"] == "DEFENSIVO":
        score -= 15
        verdict_notes.append(f"[MACRO] Regime atual está {regime['regime']} (score {regime['score']}). Considere reduzir a mão pela metade.")
        questions.append("O semáforo macro está DEFENSIVO — o que torna este ativo forte o suficiente para nadar contra a maré?")

    if not thesis.strip():
        score -= 10
        questions.append("Você ainda não escreveu a tese de entrada: o que exatamente invalida essa operação se der errado?")

    if not questions:
        questions.append("Existe algum evento próximo (balanço, COPOM, FOMC, data-ex de dividendo) capaz de gerar gap além do seu stop?")
        questions.append("Se o preço atingir +1R, você vai mover o stop para o zero-a-zero ou deixar o trade respirar até o alvo?")

    score = max(0, min(100, score))
    grade = "APROVADO (Disciplinado)" if score >= 80 else "REVISAR AJUSTES" if score >= 55 else "ALTO RISCO (Reavaliar)"

    report_lines = [
        f"### Auditoria do Mentor Sênior — {sizing['ticker']} ({direction} · {setup_name})",
        f"**Nota do Plano:** {score}/100 ({grade}) | **Regime Macro:** {regime['regime']}",
        f"**Plano:** Entrada {sizing['entry_price']} · Stop {sizing['stop_price']} ({sizing['stop_distance_pct']}% / {sizing['stop_in_atr'] or '—'}x ATR) · Alvo {sizing['target_price']} (**R:R {sizing['rr_ratio']}:1**)",
        f"**Position Sizing:** {sizing['shares']} ações (lote padrão B3: {sizing['b3_round_lots']}) · Valor R$ {sizing['position_value']:,.2f} ({sizing['position_weight_pct']}% do capital) · Risco real R$ {sizing['risk_amount']:,.2f} ({sizing['actual_risk_pct']}%)",
        "",
        f"**Leitura Técnica:** {diag.get('headline', '')}",
    ]
    if verdict_notes:
        report_lines.append("\n**Pontos de Atenção:**")
        for vn in verdict_notes:
            report_lines.append(f"- {vn}")
    report_lines.append("\n**Perguntas do Sênior antes de apertar o botão:**")
    for idx_q, q_txt in enumerate(questions[:4], 1):
        report_lines.append(f"{idx_q}. {q_txt}")

    deterministic_report = "\n".join(report_lines)
    engine_used = "deterministic-mentor-cpu"
    final_text = deterministic_report

    if use_ollama:
        st = check_ollama_status()
        if st["ollama_online"]:
            model_name = settings.ollama_model
            if st["models"] and model_name not in st["models"]:
                model_name = st["models"][0]
            prompt = (
                "Você é um Trader Sênior atuando como mentor objetivo e pragmático. "
                "Com base EXCLUSIVAMENTE na auditoria quantitativa abaixo, dê um parecer direto em 1 parágrafo "
                "e mantenha as perguntas críticas (nunca invente números):\n\n"
                f"{deterministic_report}\n\nTese informada: {thesis or '(não informada)'}"
            )
            try:
                with httpx.Client(timeout=20.0) as client:
                    resp = client.post(
                        f"{settings.ollama_base_url}/api/generate",
                        json={"model": model_name, "prompt": prompt, "stream": False},
                    )
                    if resp.status_code == 200 and resp.json().get("response", "").strip():
                        final_text = deterministic_report + "\n\n**Síntese Ollama Local:**\n" + resp.json()["response"].strip()
                        engine_used = f"ollama-mentor:{model_name}"
            except Exception:
                pass

    return {
        "engine": engine_used,
        "score": score,
        "grade": grade,
        "regime": regime["regime"],
        "sizing": sizing,
        "questions": questions,
        "report": final_text,
    }
