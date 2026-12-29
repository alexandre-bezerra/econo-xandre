from __future__ import annotations

from datetime import datetime, time, timezone
from zoneinfo import ZoneInfo


MARKET_SESSIONS: dict[str, dict] = {
    "BVMF": {
        "tz": "America/Sao_Paulo",
        "open": time(9, 55),
        "close": time(18, 15),
        "weekdays": {0, 1, 2, 3, 4},
        "delayed_yahoo": True,
    },
    "XNYS": {
        "tz": "America/New_York",
        "open": time(9, 25),
        "close": time(16, 15),
        "weekdays": {0, 1, 2, 3, 4},
        "delayed_yahoo": False,
    },
    "XCME": {
        "tz": "America/Chicago",
        "open": time(0, 0),
        "close": time(23, 59),
        "weekdays": {0, 1, 2, 3, 4, 6},
        "delayed_yahoo": True,
    },
    "24/7": {
        "tz": "UTC",
        "open": time(0, 0),
        "close": time(23, 59),
        "weekdays": {0, 1, 2, 3, 4, 5, 6},
        "delayed_yahoo": False,
    },
    "FX": {
        "tz": "UTC",
        "open": time(0, 0),
        "close": time(23, 59),
        "weekdays": {0, 1, 2, 3, 4},
        "delayed_yahoo": False,
    },
}


def get_market_state(calendar_code: str, now_utc: datetime | None = None) -> tuple[str, bool]:
    """
    Returns (market_state, is_open_for_polling).
    States: 'REGULAR' | 'DELAYED' | 'CLOSED'
    """
    cfg = MARKET_SESSIONS.get(calendar_code, MARKET_SESSIONS["XNYS"])
    now = now_utc or datetime.now(timezone.utc)
    try:
        local_dt = now.astimezone(ZoneInfo(cfg["tz"]))
    except Exception:
        local_dt = now

    if local_dt.weekday() not in cfg["weekdays"]:
        return ("CLOSED", False)

    t = local_dt.time()
    if cfg["open"] <= t <= cfg["close"]:
        return ("DELAYED" if cfg["delayed_yahoo"] else "REGULAR", True)
    return ("CLOSED", False)


def infer_calendar_and_currency(ticker: str) -> tuple[str, str, str]:
    """Infer (exchange, calendar_code, currency) from a Yahoo-style ticker."""
    t = ticker.upper().strip()
    if t.endswith(".SA") or t == "^BVSP":
        return ("B3", "BVMF", "BRL")
    if t.endswith("=X"):
        ccy = "BRL" if "BRL" in t else "USD"
        return ("FX", "FX", ccy)
    if t.endswith("=F"):
        return ("CME", "XCME", "USD")
    if t.endswith("-USD"):
        return ("CRYPTO", "24/7", "USD")
    if t.startswith("^"):
        return ("INDEX", "XNYS", "USD")
    return ("US", "XNYS", "USD")
