from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import DateTime, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base


class WorkstationScenario(Base):
    """Saved quantitative scenarios (inputs + result snapshot) persisted locally in SQLite WAL."""

    __tablename__ = "workstation_scenarios"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    title: Mapped[str] = mapped_column(String(160), index=True)
    module: Mapped[str] = mapped_column(String(32), index=True)
    operation: Mapped[str] = mapped_column(String(48), index=True)
    summary_note: Mapped[str] = mapped_column(String(240), default="")
    parameters_json: Mapped[str] = mapped_column(Text, default="{}")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc))
