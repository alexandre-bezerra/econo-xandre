from __future__ import annotations

from collections import defaultdict
from datetime import datetime, timezone
from typing import Any

import numpy as np
import pandas as pd
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.market.lakehouse import MarketLakehouse, lakehouse as default_lakehouse
from app.market.metrics import compute_technical_indicators
from app.market.models import AssetMetadata, MarketQuoteCache, Portfolio, PortfolioTransaction, TradeJournalEntry


# ---------------------------------------------------------------------------
# 1. Market Pulse / Regime Macro (Risk-On vs Risk-Off + Breadth)
# ---------------------------------------------------------------------------
def compute_market_regime(db: Session, lh: MarketLakehouse | None = None) -> dict[str, Any]:
    """
    Computes macro regime pulse from DuckDB + MarketQuoteCache:
    - Key barometers: ^BVSP, ^GSPC, ^VIX, USDBRL=X, BZ=F, ^TNX
    - Breadth across active equities/ETFs (% above SMA50, % above SMA200, Adv/Dec)
    - Composite traffic light: RISK-ON | NEUTRO | CAUTELA | DEFENSIVO
    """
    store = lh or default_lakehouse
    barometer_tickers = ["^BVSP", "^GSPC", "^VIX", "USDBRL=X", "BZ=F", "^TNX"]
    quotes = {
        q.ticker: q
        for q in db.execute(select(MarketQuoteCache).where(MarketQuoteCache.ticker.in_(barometer_tickers))).scalars().all()
    }

    barometers = []
    for t in barometer_tickers:
        q = quotes.get(t)
        barometers.append(
            {
                "ticker": t,
                "last_price": q.last_price if q else None,
                "change_pct": q.change_pct if q else None,
                "rsi_14": q.rsi_14 if q else None,
            }
        )

    # Equity/ETF breadth directly from DuckDB vectorized screener
    eq_tickers = [
        a.ticker
        for a in db.execute(
            select(AssetMetadata).where(
                AssetMetadata.is_active == True,  # noqa: E712
                AssetMetadata.asset_class.in_(["equity", "etf", "fii"]),
            )
        ).scalars().all()
    ]
    screened = store.fast_screen(tickers=eq_tickers, limit=500) if eq_tickers else []

    n_total = len(screened)
    above_50 = sum(1 for r in screened if r.get("dist_sma50_pct") is not None and r["dist_sma50_pct"] > 0)
    above_200 = sum(1 for r in screened if r.get("dist_sma200_pct") is not None and r["dist_sma200_pct"] > 0)
    advancing = sum(1 for r in screened if r.get("ret_1d_pct") is not None and r["ret_1d_pct"] > 0)
    rsi_vals = [r["rsi_14"] for r in screened if r.get("rsi_14") is not None]

    pct_above_50 = round(above_50 / n_total * 100.0, 1) if n_total else None
    pct_above_200 = round(above_200 / n_total * 100.0, 1) if n_total else None
    pct_adv = round(advancing / n_total * 100.0, 1) if n_total else None
    avg_rsi = round(float(np.mean(rsi_vals)), 1) if rsi_vals else None

    # Composite Regime Score (-100..+100)
    score = 0.0
    reasons: list[str] = []

    if pct_above_200 is not None:
        score += (pct_above_200 - 50.0) * 0.9
        if pct_above_200 >= 60:
            reasons.append(f"Amplitude positiva: {pct_above_200:.0f}% dos ativos acima da SMA 200.")
        elif pct_above_200 <= 40:
            reasons.append(f"Amplitude fraca: apenas {pct_above_200:.0f}% acima da SMA 200.")

    if pct_above_50 is not None:
        score += (pct_above_50 - 50.0) * 0.5

    vix_q = quotes.get("^VIX")
    if vix_q and vix_q.last_price is not None:
        if vix_q.last_price >= 28:
            score -= 35
            reasons.append(f"VIX elevado ({vix_q.last_price:.1f}): estresse elevado de volatilidade.")
        elif vix_q.last_price >= 20:
            score -= 15
            reasons.append(f"VIX em alerta ({vix_q.last_price:.1f}): volatilidade acima da média.")
        else:
            score += 12
            reasons.append(f"VIX controlado ({vix_q.last_price:.1f}): ambiente propício a tendência.")

    fx_q = quotes.get("USDBRL=X")
    if fx_q and fx_q.change_pct is not None:
        if fx_q.change_pct >= 1.2:
            score -= 15
            reasons.append(f"Dólar em estresse (+{fx_q.change_pct:.2f}% no dia): pressão sobre ativos BR.")
        elif fx_q.change_pct <= -0.8:
            score += 8
            reasons.append(f"Real fortalecendo ({fx_q.change_pct:.2f}%): alívio local.")

    ibov_q = quotes.get("^BVSP")
    if ibov_q and ibov_q.change_pct is not None:
        score += np.clip(ibov_q.change_pct * 5.0, -15, 15)

    score = float(np.clip(score, -100.0, 100.0))

    if score >= 25:
        regime, color, posture = "RISK-ON", "up", "Favorável a compras a favor da tendência e rompimentos com gestão normal (1% risco/trade)."
    elif score >= -5:
        regime, color, posture = "NEUTRO", "blue", "Mercado seletivo: prefira pullbacks em líderes de força relativa e evite perseguir rompimentos esticados."
    elif score >= -35:
        regime, color, posture = "CAUTELA", "amber", "Reduza tamanho de mão (0,5% risco/trade), exija R:R >= 2,5:1 e proteja lucros abertos."
    else:
        regime, color, posture = "DEFENSIVO", "down", "Ambiente hostil (Risk-Off): priorize caixa/CDI, hedge em dólar/ouro ou operações curtas muito seletivas."

    if not reasons:
        reasons.append("Baixe o histórico do mercado para calibrar o semáforo com amplitude e VIX ao vivo.")

    return {
        "regime": regime,
        "color": color,
        "score": round(score, 1),
        "posture": posture,
        "reasons": reasons,
        "breadth": {
            "universe_size": n_total,
            "pct_above_sma50": pct_above_50,
            "pct_above_sma200": pct_above_200,
            "pct_advancing": pct_adv,
            "avg_rsi_14": avg_rsi,
        },
        "barometers": barometers,
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }


# ---------------------------------------------------------------------------
# 2. Plain-Portuguese Asset Diagnosis (Escola & Clareza)
# ---------------------------------------------------------------------------
def build_asset_diagnosis(
    db: Session,
    ticker: str,
    benchmark: str = "^BVSP",
    lh: MarketLakehouse | None = None,
) -> dict[str, Any]:
    """Generates plain-Portuguese technical & risk reading of any asset from DuckDB."""
    store = lh or default_lakehouse
    t_up = ticker.strip().upper()
    df = store.get_daily_history(t_up)
    if df.empty or len(df) < 15:
        return {
            "ticker": t_up,
            "available": False,
            "headline": f"Sem histórico suficiente para diagnosticar {t_up}. Clique em 'Atualizar Mercado'.",
            "bullets": [],
            "metrics": {},
        }

    ind = compute_technical_indicators(df)
    last = ind.iloc[-1]
    close = float(last["close"])
    sma50 = float(last["sma_50"]) if pd.notna(last["sma_50"]) else None
    sma200 = float(last["sma_200"]) if pd.notna(last["sma_200"]) else None
    ema21 = float(last["ema_21"]) if pd.notna(last["ema_21"]) else None
    rsi = float(last["rsi_14"]) if pd.notna(last["rsi_14"]) else None
    atr = float(last["atr_14"]) if pd.notna(last["atr_14"]) else None
    rel_vol = float(last["rel_volume"]) if pd.notna(last["rel_volume"]) else None

    dist_200 = ((close / sma200) - 1.0) * 100.0 if (sma200 and sma200 > 0) else None
    dist_50 = ((close / sma50) - 1.0) * 100.0 if (sma50 and sma50 > 0) else None
    atr_pct = (atr / close * 100.0) if (atr and close > 0) else None

    # Trend classification
    if sma200 and sma50:
        if close > sma50 > sma200:
            trend_label = "Tendência de Alta Estrutural"
            trend_bias = "bull"
        elif close > sma200 and close <= sma50:
            trend_label = "Tendência de Alta em Pullback (Correção)"
            trend_bias = "bull_pullback"
        elif close < sma50 < sma200:
            trend_label = "Tendência de Baixa Estrutural"
            trend_bias = "bear"
        else:
            trend_label = "Consolidação / Transição"
            trend_bias = "neutral"
    else:
        trend_label = "Histórico Curto (< 200 pregões)"
        trend_bias = "neutral"

    # Relative strength vs benchmark (63d)
    rs_63d_pct = None
    b_df = store.get_daily_history(benchmark)
    if not b_df.empty and len(b_df) >= 65 and len(df) >= 65:
        merged = pd.merge(
            df[["trade_date", "adj_close"]].rename(columns={"adj_close": "a"}),
            b_df[["trade_date", "adj_close"]].rename(columns={"adj_close": "b"}),
            on="trade_date",
        ).tail(63)
        if len(merged) >= 20:
            rs = merged["a"] / merged["b"].replace(0, np.nan)
            rs_63d_pct = round(float((rs.iloc[-1] / rs.iloc[0] - 1.0) * 100.0), 2)

    bullets = []
    if dist_200 is not None:
        bullets.append(
            f"Tendência: {trend_label} ({dist_200:+.1f}% da SMA 200"
            + (f", {dist_50:+.1f}% da SMA 50" if dist_50 is not None else "")
            + ")."
        )
    if rsi is not None:
        if rsi <= 32:
            warn = " Cuidado com 'faca caindo' pois está abaixo da SMA 200." if trend_bias == "bear" else " Região de possível repique em tendência de alta."
            bullets.append(f"Momentum (RSI 14 = {rsi:.1f}): Sobrevendido.{warn}")
        elif rsi >= 68:
            bullets.append(f"Momentum (RSI 14 = {rsi:.1f}): Sobrecomprado/esticado — risco maior de realização no curto prazo.")
        else:
            bullets.append(f"Momentum (RSI 14 = {rsi:.1f}): Zona neutra/saudável (sem excesso).")

    if atr is not None and atr_pct is not None:
        stop_long = round(close - 2.0 * atr, 2)
        bullets.append(
            f"Volatilidade (ATR 14): {atr:.2f} ({atr_pct:.2f}%/dia). Um stop técnico de 2x ATR para compra ficaria em ~{stop_long:.2f} (-{2*atr_pct:.1f}%)."
        )
    if rel_vol is not None:
        if rel_vol >= 1.6:
            bullets.append(f"Volume Relativo: {rel_vol:.2f}x a média de 20d — forte participação institucional.")
        elif rel_vol <= 0.65:
            bullets.append(f"Volume Relativo: {rel_vol:.2f}x a média de 20d — liquidez/convicção reduzida hoje.")
    if rs_63d_pct is not None:
        verb = "superando" if rs_63d_pct >= 0 else "ficando atrás de"
        bullets.append(f"Força Relativa (3M): {t_up} está {verb} {benchmark} em {rs_63d_pct:+.2f}%.")

    headline = f"{t_up} a {close:.2f} · {trend_label}" + (f" · RSI {rsi:.0f}" if rsi is not None else "")
    return {
        "ticker": t_up,
        "available": True,
        "headline": headline,
        "trend_label": trend_label,
        "trend_bias": trend_bias,
        "bullets": bullets,
        "metrics": {
            "close": round(close, 4),
            "ema_21": round(ema21, 4) if ema21 else None,
            "sma_50": round(sma50, 4) if sma50 else None,
            "sma_200": round(sma200, 4) if sma200 else None,
            "dist_sma50_pct": round(dist_50, 2) if dist_50 is not None else None,
            "dist_sma200_pct": round(dist_200, 2) if dist_200 is not None else None,
            "rsi_14": round(rsi, 2) if rsi is not None else None,
            "atr_14": round(atr, 4) if atr is not None else None,
            "atr_pct": round(atr_pct, 2) if atr_pct is not None else None,
            "suggested_stop_2atr_long": round(close - 2.0 * atr, 4) if atr else None,
            "suggested_stop_2atr_short": round(close + 2.0 * atr, 4) if atr else None,
            "rel_volume": round(rel_vol, 2) if rel_vol is not None else None,
            "rs_63d_vs_benchmark_pct": rs_63d_pct,
        },
    }


# ---------------------------------------------------------------------------
# 3. Pre-Trade Position Sizing (R-Multiple) & Educational Guardrails
# ---------------------------------------------------------------------------
def calculate_position_sizing(
    db: Session,
    ticker: str,
    direction: str = "LONG",
    capital: float = 100000.0,
    risk_pct: float = 1.0,
    entry_price: float | None = None,
    stop_price: float | None = None,
    atr_multiple: float = 2.0,
    target_price: float | None = None,
    portfolio_id: int | None = None,
    lh: MarketLakehouse | None = None,
) -> dict[str, Any]:
    """
    Calculates exact R-Multiple position size, B3 round lots, R:R, ATR stop calibration,
    portfolio correlation & sector concentration check, and educational guardrails.
    """
    store = lh or default_lakehouse
    t_up = ticker.strip().upper()
    diag = build_asset_diagnosis(db, t_up, lh=store)
    m = diag.get("metrics", {})

    entry = float(entry_price) if entry_price else float(m.get("close") or 0.0)
    if entry <= 0:
        raise ValueError(f"Preço de entrada indisponível para {t_up}. Informe entry_price ou atualize o mercado.")

    atr = m.get("atr_14")
    if stop_price is not None:
        stop = float(stop_price)
    elif atr and atr > 0:
        stop = (entry - atr_multiple * atr) if direction == "LONG" else (entry + atr_multiple * atr)
    else:
        stop = entry * (0.95 if direction == "LONG" else 1.05)

    risk_per_share = (entry - stop) if direction == "LONG" else (stop - entry)
    if risk_per_share <= 1e-6:
        raise ValueError(
            "Stop-Loss inválido para a direção escolhida (em LONG, stop deve ficar abaixo da entrada; em SHORT, acima)."
        )

    risk_budget = capital * (risk_pct / 100.0)
    exact_shares = risk_budget / risk_per_share
    max_affordable = capital / entry
    capped_by_capital = exact_shares > max_affordable
    shares = int(np.floor(min(exact_shares, max_affordable)))
    lots_100 = (shares // 100) * 100 if t_up.endswith(".SA") and shares >= 100 else shares

    position_value = shares * entry
    position_weight_pct = (position_value / capital) * 100.0
    actual_risk = shares * risk_per_share
    actual_risk_pct = (actual_risk / capital) * 100.0
    stop_dist_pct = (risk_per_share / entry) * 100.0
    stop_in_atr = (risk_per_share / atr) if (atr and atr > 0) else None

    # Default 2.5R target if not provided
    target = float(target_price) if target_price else (entry + 2.5 * risk_per_share if direction == "LONG" else entry - 2.5 * risk_per_share)
    reward_per_share = (target - entry) if direction == "LONG" else (entry - target)
    rr_ratio = (reward_per_share / risk_per_share) if risk_per_share > 0 else 0.0
    potential_profit = shares * reward_per_share

    # Guardrails & Portfolio Correlation Check
    guardrails: list[dict[str, str]] = []
    if risk_pct > 2.0:
        guardrails.append(
            {
                "severity": "danger",
                "code": "HIGH_RISK_PCT",
                "message": f"Risco de {risk_pct:.1f}% por trade está alto. Traders consistentes costumam limitar entre 0,5% e 1,5% para sobreviver a sequências de perdas.",
            }
        )
    if rr_ratio < 1.8:
        guardrails.append(
            {
                "severity": "warn",
                "code": "LOW_RR",
                "message": f"Relação Risco/Retorno de {rr_ratio:.2f}:1 está baixa. Busque setups com ao menos 2:1 para ter expectativa positiva mesmo acertando 40–45%.",
            }
        )
    if stop_in_atr is not None and stop_in_atr < 1.0:
        guardrails.append(
            {
                "severity": "warn",
                "code": "TIGHT_STOP_ATR",
                "message": f"Stop a apenas {stop_in_atr:.2f}x ATR(14) — dentro do ruído normal do ativo (alto risco de ser 'violinado').",
            }
        )
    if position_weight_pct > 20.0:
        guardrails.append(
            {
                "severity": "warn",
                "code": "CONCENTRATION",
                "message": f"A posição consumiria {position_weight_pct:.1f}% do capital (acima do limite prudente de 20% por ativo).",
            }
        )
    if capped_by_capital:
        guardrails.append(
            {
                "severity": "info",
                "code": "CAPITAL_CAP",
                "message": "Tamanho foi limitado a 100% do capital disponível (stop muito curto exige alavancagem para atingir o risco-alvo).",
            }
        )

    trend_bias = diag.get("trend_bias")
    rsi = m.get("rsi_14")
    if direction == "LONG" and trend_bias == "bear":
        guardrails.append(
            {
                "severity": "warn",
                "code": "COUNTER_TREND",
                "message": "Operação de COMPRA contra a tendência principal (abaixo da SMA 200) — risco de 'faca caindo'. Reduza a mão ou aguarde confirmação.",
            }
        )
    if direction == "LONG" and rsi is not None and rsi >= 72:
        guardrails.append(
            {
                "severity": "warn",
                "code": "OVERBOUGHT_ENTRY",
                "message": f"RSI 14 em {rsi:.1f} (sobrecomprado): entrar agora tem maior risco de comprar topo de curto prazo.",
            }
        )

    # Check correlation against existing portfolio holdings if portfolio_id provided
    max_corr_info = None
    if portfolio_id is not None:
        p = db.get(Portfolio, portfolio_id)
        if p:
            held = sorted({pa.asset.ticker for pa in p.assets if pa.asset and pa.asset.ticker != t_up})
            if not held:
                held = sorted({tx.ticker for tx in p.transactions if tx.ticker not in ("CASH", t_up)})
            if held:
                px = store.get_multi_ticker_prices([t_up] + held[:15], price_col="adj_close")
                if t_up in px.columns and px.shape[1] >= 2:
                    rets = px.pct_change().tail(126)
                    corrs = rets.corr()[t_up].drop(labels=[t_up], errors="ignore").dropna()
                    if not corrs.empty:
                        top_peer = str(corrs.abs().idxmax())
                        top_val = float(corrs[top_peer])
                        max_corr_info = {"peer": top_peer, "correlation": round(top_val, 3)}
                        if top_val >= 0.78:
                            guardrails.append(
                                {
                                    "severity": "warn",
                                    "code": "HIGH_CORRELATION",
                                    "message": f"Correlação de {top_val:.2f} com {top_peer} (já na carteira): ambos tendem a cair juntos — pouca diversificação real.",
                                }
                            )

    if not guardrails:
        guardrails.append(
            {
                "severity": "ok",
                "code": "ALL_CLEAR",
                "message": "Plano pré-trade alinhado às boas práticas de risco, tendência e dimensionamento.",
            }
        )

    return {
        "ticker": t_up,
        "direction": direction,
        "capital": round(capital, 2),
        "risk_pct_target": round(risk_pct, 2),
        "entry_price": round(entry, 4),
        "stop_price": round(stop, 4),
        "target_price": round(target, 4),
        "shares": shares,
        "b3_round_lots": lots_100,
        "position_value": round(position_value, 2),
        "position_weight_pct": round(position_weight_pct, 2),
        "risk_amount": round(actual_risk, 2),
        "actual_risk_pct": round(actual_risk_pct, 2),
        "potential_profit": round(potential_profit, 2),
        "rr_ratio": round(rr_ratio, 2),
        "stop_distance_pct": round(stop_dist_pct, 2),
        "atr_14": round(atr, 4) if atr else None,
        "stop_in_atr": round(stop_in_atr, 2) if stop_in_atr is not None else None,
        "max_portfolio_corr": max_corr_info,
        "guardrails": guardrails,
        "diagnosis": diag,
    }


# ---------------------------------------------------------------------------
# 4. Relative Rotation Graph (RRG — 4 Quadrants by Sector & Asset)
# ---------------------------------------------------------------------------
def compute_rrg(
    db: Session,
    benchmark: str = "^BVSP",
    group_by: str = "sector",  # sector | asset
    trail_weeks: int = 5,
    lh: MarketLakehouse | None = None,
) -> dict[str, Any]:
    """
    JdK-inspired Relative Rotation Graph (RRG):
    - RS-Ratio centered around 100 (Relative Strength trend vs benchmark)
    - RS-Momentum centered around 100 (Rate of change of RS-Ratio)
    Quadrants: LIDERANDO (+,+), ENFRAQUECENDO (+,-), ATRASADO (-,-), MELHORANDO (-,+).
    """
    store = lh or default_lakehouse
    assets = db.execute(
        select(AssetMetadata).where(
            AssetMetadata.is_active == True,  # noqa: E712
            AssetMetadata.asset_class.in_(["equity", "etf", "fii", "commodity"]),
        )
    ).scalars().all()
    if not assets:
        return {"benchmark": benchmark, "group_by": group_by, "items": []}

    tickers = [a.ticker for a in assets]
    all_t = list(dict.fromkeys(tickers + [benchmark]))
    prices = store.get_multi_ticker_prices(all_t, price_col="adj_close")
    if prices.empty or benchmark not in prices.columns:
        return {"benchmark": benchmark, "group_by": group_by, "items": []}

    # Weekly resample (Friday) reduces daily noise for clean RRG trails
    weekly = prices.resample("W-FRI").last().ffill()
    if len(weekly) < 18:
        return {"benchmark": benchmark, "group_by": group_by, "items": []}

    bench = weekly[benchmark].replace(0, np.nan)
    meta_map = {a.ticker: a for a in assets}

    series_dict: dict[str, pd.Series] = {}
    if group_by == "sector":
        buckets: dict[str, list[str]] = defaultdict(list)
        for t in tickers:
            if t in weekly.columns and weekly[t].notna().sum() >= 18:
                buckets[meta_map[t].effective_sector].append(t)
        for sec, t_list in buckets.items():
            # Equal-weight normalized sector index
            norm = weekly[t_list].div(weekly[t_list].bfill().iloc[0])
            series_dict[sec] = norm.mean(axis=1)
    else:
        for t in tickers:
            if t in weekly.columns and weekly[t].notna().sum() >= 18:
                series_dict[t] = weekly[t]

    items = []
    for label, s in series_dict.items():
        rs = (s / bench).dropna()
        if len(rs) < 16:
            continue
        rs_mean = rs.rolling(10).mean()
        rs_std = rs.rolling(10).std(ddof=0).replace(0, np.nan)
        rs_ratio = 100.0 + ((rs - rs_mean) / rs_std).rolling(3).mean() * 4.0

        mom_raw = rs_ratio.diff(3)
        mom_mean = mom_raw.rolling(8).mean()
        mom_std = mom_raw.rolling(8).std(ddof=0).replace(0, np.nan)
        rs_mom = 100.0 + ((mom_raw - mom_mean) / mom_std).rolling(2).mean() * 4.0

        pair = pd.DataFrame({"rs_ratio": rs_ratio, "rs_mom": rs_mom}).dropna().tail(trail_weeks)
        if pair.empty:
            continue

        last_x = float(pair["rs_ratio"].iloc[-1])
        last_y = float(pair["rs_mom"].iloc[-1])
        if last_x >= 100 and last_y >= 100:
            quad = "LIDERANDO"
        elif last_x >= 100 and last_y < 100:
            quad = "ENFRAQUECENDO"
        elif last_x < 100 and last_y < 100:
            quad = "ATRASADO"
        else:
            quad = "MELHORANDO"

        items.append(
            {
                "label": label,
                "quadrant": quad,
                "rs_ratio": round(last_x, 2),
                "rs_momentum": round(last_y, 2),
                "trail": [
                    {"date": dt.strftime("%Y-%m-%d"), "x": round(float(r["rs_ratio"]), 2), "y": round(float(r["rs_mom"]), 2)}
                    for dt, r in pair.iterrows()
                ],
            }
        )

    return {"benchmark": benchmark, "group_by": group_by, "items": items}


# ---------------------------------------------------------------------------
# 5. Round-Trip Trade Journal Analytics (Expectancy, Profit Factor, MAE/MFE)
# ---------------------------------------------------------------------------
def compute_journal_analytics(db: Session, portfolio_id: int | None = None, lh: MarketLakehouse | None = None) -> dict[str, Any]:
    """Computes R-Multiple, Win Rate, Payoff, Profit Factor, Expectancy, MAE/MFE, and breakdown by Setup & Discipline."""
    store = lh or default_lakehouse
    stmt = select(TradeJournalEntry).order_by(TradeJournalEntry.entry_date.desc(), TradeJournalEntry.id.desc())
    if portfolio_id is not None:
        stmt = stmt.where(TradeJournalEntry.portfolio_id == portfolio_id)
    entries = db.execute(stmt).scalars().all()

    rows = []
    closed_pnls: list[float] = []
    closed_rs: list[float] = []
    by_setup: dict[str, dict[str, Any]] = defaultdict(lambda: {"trades": 0, "wins": 0, "pnl": 0.0, "r_sum": 0.0})
    by_disc: dict[str, dict[str, Any]] = defaultdict(lambda: {"trades": 0, "wins": 0, "pnl": 0.0, "r_sum": 0.0})

    for e in entries:
        sign = 1.0 if e.direction == "LONG" else -1.0
        risk_ps = abs(e.entry_price - e.stop_price)
        initial_risk = max(risk_ps * e.quantity, 1e-6)

        # Estimate MAE/MFE from DuckDB daily High/Low during holding window
        mae_pct = None
        mfe_pct = None
        hist = store.get_daily_history(e.ticker, start_date=e.entry_date, end_date=e.exit_date)
        if not hist.empty:
            if e.direction == "LONG":
                min_low = float(hist["low"].min())
                max_high = float(hist["high"].max())
                mae_pct = round(((min_low / e.entry_price) - 1.0) * 100.0, 2)
                mfe_pct = round(((max_high / e.entry_price) - 1.0) * 100.0, 2)
            else:
                max_high = float(hist["high"].max())
                min_low = float(hist["low"].min())
                mae_pct = round(((e.entry_price / max_high) - 1.0) * 100.0, 2)
                mfe_pct = round(((e.entry_price / min_low) - 1.0) * 100.0, 2)

        pnl = None
        r_mult = None
        if e.status == "CLOSED" and e.exit_price is not None:
            pnl = sign * (e.exit_price - e.entry_price) * e.quantity - e.fees
            r_mult = pnl / initial_risk
            closed_pnls.append(pnl)
            closed_rs.append(r_mult)

            for bucket_map, key in ((by_setup, e.setup_name), (by_disc, e.discipline_tag)):
                bucket_map[key]["trades"] += 1
                bucket_map[key]["pnl"] += pnl
                bucket_map[key]["r_sum"] += r_mult
                if pnl > 0:
                    bucket_map[key]["wins"] += 1

        rows.append(
            {
                "id": e.id,
                "portfolio_id": e.portfolio_id,
                "ticker": e.ticker,
                "direction": e.direction,
                "setup_name": e.setup_name,
                "entry_date": e.entry_date,
                "entry_price": e.entry_price,
                "stop_price": e.stop_price,
                "target_price": e.target_price,
                "exit_date": e.exit_date,
                "exit_price": e.exit_price,
                "quantity": e.quantity,
                "fees": e.fees,
                "status": e.status,
                "discipline_tag": e.discipline_tag,
                "thesis": e.thesis,
                "post_mortem": e.post_mortem,
                "initial_risk": round(initial_risk, 2),
                "pnl": round(pnl, 2) if pnl is not None else None,
                "r_multiple": round(r_mult, 2) if r_mult is not None else None,
                "mae_pct": mae_pct,
                "mfe_pct": mfe_pct,
            }
        )

    n_closed = len(closed_pnls)
    wins = [p for p in closed_pnls if p > 0]
    losses = [p for p in closed_pnls if p <= 0]
    win_rate = (len(wins) / n_closed) if n_closed else None
    avg_win = float(np.mean(wins)) if wins else 0.0
    avg_loss = float(abs(np.mean(losses))) if losses else 0.0
    payoff = (avg_win / avg_loss) if avg_loss > 1e-9 else None
    gross_profit = sum(wins)
    gross_loss = abs(sum(losses))
    profit_factor = (gross_profit / gross_loss) if gross_loss > 1e-9 else (99.0 if gross_profit > 0 else None)
    expectancy = (win_rate * avg_win - (1.0 - win_rate) * avg_loss) if win_rate is not None else None
    avg_r = float(np.mean(closed_rs)) if closed_rs else None

    def _fmt_group(gmap: dict[str, dict[str, Any]]) -> list[dict[str, Any]]:
        out = []
        for k, v in gmap.items():
            t = v["trades"]
            out.append(
                {
                    "name": k,
                    "trades": t,
                    "win_rate_pct": round(v["wins"] / t * 100.0, 1) if t else 0.0,
                    "total_pnl": round(v["pnl"], 2),
                    "avg_r": round(v["r_sum"] / t, 2) if t else 0.0,
                }
            )
        out.sort(key=lambda x: x["total_pnl"], reverse=True)
        return out

    return {
        "summary": {
            "total_entries": len(rows),
            "open_trades": sum(1 for r in rows if r["status"] == "OPEN"),
            "closed_trades": n_closed,
            "total_pnl": round(sum(closed_pnls), 2),
            "win_rate_pct": round(win_rate * 100.0, 1) if win_rate is not None else None,
            "payoff_ratio": round(payoff, 2) if payoff is not None else None,
            "profit_factor": round(profit_factor, 2) if profit_factor is not None else None,
            "expectancy_brl": round(expectancy, 2) if expectancy is not None else None,
            "avg_r_multiple": round(avg_r, 2) if avg_r is not None else None,
        },
        "by_setup": _fmt_group(by_setup),
        "by_discipline": _fmt_group(by_disc),
        "entries": rows,
    }
