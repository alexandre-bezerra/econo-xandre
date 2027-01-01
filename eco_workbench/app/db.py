from __future__ import annotations

import threading
from contextlib import contextmanager
from typing import Generator

from sqlalchemy import create_engine, event
from sqlalchemy.engine import Engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import settings


class Base(DeclarativeBase):
    pass


# Global lock to serialize bulk SQLite writes (eliminates "database is locked" under SSE + ingestion)
sqlite_write_lock = threading.RLock()


def _configure_sqlite_pragmas(dbapi_conn, _connection_record) -> None:
    cursor = dbapi_conn.cursor()
    try:
        cursor.execute("PRAGMA journal_mode=WAL;")
        cursor.execute("PRAGMA synchronous=NORMAL;")
        cursor.execute("PRAGMA busy_timeout=5000;")
        cursor.execute("PRAGMA foreign_keys=ON;")
        cursor.execute("PRAGMA cache_size=-32000;")  # ~32MB page cache (CPU/RAM friendly)
        cursor.execute("PRAGMA temp_store=MEMORY;")
    finally:
        cursor.close()


def build_engine(sqlite_url: str | None = None) -> Engine:
    url = sqlite_url or settings.sqlite_url
    engine = create_engine(
        url,
        connect_args={"check_same_thread": False, "timeout": 15},
        future=True,
        pool_pre_ping=True,
    )
    event.listen(engine, "connect", _configure_sqlite_pragmas)
    return engine


engine = build_engine()
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@contextmanager
def db_session() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db(target_engine: Engine | None = None) -> None:
    """Additive schema creation — never drops or alters existing tables destructively."""
    from app.core import models as _core_models  # noqa: F401
    from app.market import models as _market_models  # noqa: F401
    from app.workstation import models as _ws_models  # noqa: F401

    eng = target_engine or engine
    with sqlite_write_lock:
        Base.metadata.create_all(bind=eng)
