from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import DateTime, Float, Integer, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base


class MacroSeriesPoint(Base):
    """Cached macro series values (BCB SGS, IBGE SIDRA, Tesouro Direto)."""

    __tablename__ = "core_macro_series"
    __table_args__ = (UniqueConstraint("source", "series_code", "ref_date", name="uq_macro_source_code_date"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    source: Mapped[str] = mapped_column(String(32), index=True)  # bcb_sgs | ibge_sidra
    series_code: Mapped[str] = mapped_column(String(64), index=True)
    series_name: Mapped[str] = mapped_column(String(128), default="")
    ref_date: Mapped[str] = mapped_column(String(16), index=True)  # YYYY-MM-DD
    value: Mapped[float] = mapped_column(Float)
    fetched_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc))
