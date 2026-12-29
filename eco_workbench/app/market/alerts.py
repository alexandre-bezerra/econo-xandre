from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import sqlite_write_lock
from app.market.models import AlertEvent, MarketAlert, MarketQuoteCache


def _matches(val: float, op: str, threshold: float) -> bool:
    if op == ">":
        return val > threshold
    if op == "<":
        return val < threshold
    if op == ">=":
        return val >= threshold
    if op == "<=":
        return val <= threshold
    return False


def evaluate_alerts(db: Session, cooldown_minutes: int = 15) -> list[dict[str, Any]]:
    """Evaluate active local alerts against MarketQuoteCache and record triggered AlertEvents."""
    alerts = db.execute(select(MarketAlert).where(MarketAlert.is_active == True)).scalars().all()  # noqa: E712
    if not alerts:
        return []

    tickers = list({a.ticker for a in alerts})
    quotes = {
        q.ticker: q
        for q in db.execute(select(MarketQuoteCache).where(MarketQuoteCache.ticker.in_(tickers))).scalars().all()
    }
    now = datetime.now(timezone.utc)
    cooldown = timedelta(minutes=cooldown_minutes)
    triggered: list[dict[str, Any]] = []

    with sqlite_write_lock:
        for alert in alerts:
            q = quotes.get(alert.ticker)
            if not q:
                continue
            if alert.last_triggered_at is not None:
                last_t = alert.last_triggered_at
                if last_t.tzinfo is None:
                    last_t = last_t.replace(tzinfo=timezone.utc)
                if (now - last_t) < cooldown:
                    continue

            metric_map = {
                "price": q.last_price,
                "change_pct": q.change_pct,
                "rsi_14": q.rsi_14,
                "rel_volume": q.rel_volume,
            }
            observed = metric_map.get(alert.metric)
            if observed is None:
                continue
            if _matches(float(observed), alert.operator, float(alert.threshold)):
                msg = (
                    f"[ALERTA] {alert.ticker}: {alert.metric}={observed:.2f} {alert.operator} {alert.threshold:.2f}"
                    + (f" ({alert.label})" if alert.label else "")
                )
                ev = AlertEvent(
                    alert_id=alert.id,
                    ticker=alert.ticker,
                    message=msg,
                    observed_value=float(observed),
                    triggered_at=now,
                )
                alert.last_triggered_at = now
                db.add(ev)
                triggered.append(
                    {
                        "alert_id": alert.id,
                        "ticker": alert.ticker,
                        "metric": alert.metric,
                        "observed": float(observed),
                        "threshold": float(alert.threshold),
                        "message": msg,
                        "triggered_at": now.isoformat(),
                    }
                )
        if triggered:
            db.commit()
    return triggered
