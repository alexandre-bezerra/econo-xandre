from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import (
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base


class AssetMetadata(Base):
    __tablename__ = "assets_metadata"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    ticker: Mapped[str] = mapped_column(String(32), unique=True, index=True)
    normalized_symbol: Mapped[str] = mapped_column(String(32), index=True)
    name: Mapped[str] = mapped_column(String(160), default="")
    asset_class: Mapped[str] = mapped_column(String(32), default="equity", index=True)
    exchange: Mapped[str] = mapped_column(String(32), default="B3", index=True)
    calendar_code: Mapped[str] = mapped_column(String(16), default="BVMF")
    currency: Mapped[str] = mapped_column(String(8), default="BRL", index=True)
    yahoo_sector: Mapped[str | None] = mapped_column(String(80), nullable=True, index=True)
    yahoo_industry: Mapped[str | None] = mapped_column(String(120), nullable=True)
    custom_sector: Mapped[str | None] = mapped_column(String(80), nullable=True, index=True)
    custom_segment: Mapped[str | None] = mapped_column(String(80), nullable=True, index=True)
    provider_primary: Mapped[str] = mapped_column(String(32), default="yahoo")
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, index=True)
    metadata_fetched_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at: Mapped[datetime] = mapped_column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    @property
    def effective_sector(self) -> str:
        return self.custom_sector or self.yahoo_sector or "Sem Setor"

    @property
    def effective_segment(self) -> str:
        return self.custom_segment or self.yahoo_industry or "Geral"


class Portfolio(Base):
    __tablename__ = "portfolios"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(100), unique=True, index=True)
    description: Mapped[str] = mapped_column(Text, default="")
    portfolio_type: Mapped[str] = mapped_column(String(24), default="transactions")  # transactions | weighted | watchlist
    benchmark_ticker: Mapped[str] = mapped_column(String(32), default="^BVSP")
    base_currency: Mapped[str] = mapped_column(String(8), default="BRL")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at: Mapped[datetime] = mapped_column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    assets: Mapped[list["PortfolioAsset"]] = relationship(
        back_populates="portfolio", cascade="all, delete-orphan"
    )
    transactions: Mapped[list["PortfolioTransaction"]] = relationship(
        back_populates="portfolio", cascade="all, delete-orphan"
    )


class PortfolioAsset(Base):
    __tablename__ = "portfolio_assets"
    __table_args__ = (UniqueConstraint("portfolio_id", "asset_id", name="uq_portfolio_asset"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    portfolio_id: Mapped[int] = mapped_column(ForeignKey("portfolios.id", ondelete="CASCADE"), index=True)
    asset_id: Mapped[int] = mapped_column(ForeignKey("assets_metadata.id", ondelete="CASCADE"), index=True)
    weight: Mapped[float | None] = mapped_column(Float, nullable=True)  # Optional target weight (0..1)
    added_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc))

    portfolio: Mapped["Portfolio"] = relationship(back_populates="assets")
    asset: Mapped["AssetMetadata"] = relationship()


class PortfolioTransaction(Base):
    """Real portfolio ledger: BUY, SELL, DIVIDEND, JCP, SPLIT, CASH_IN, CASH_OUT."""

    __tablename__ = "portfolio_transactions"
    __table_args__ = (Index("ix_tx_portfolio_date", "portfolio_id", "trade_date"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    portfolio_id: Mapped[int] = mapped_column(ForeignKey("portfolios.id", ondelete="CASCADE"), index=True)
    asset_id: Mapped[int | None] = mapped_column(ForeignKey("assets_metadata.id", ondelete="SET NULL"), nullable=True, index=True)
    ticker: Mapped[str] = mapped_column(String(32), default="CASH", index=True)
    tx_type: Mapped[str] = mapped_column(String(20), index=True)  # BUY | SELL | DIVIDEND | JCP | SPLIT | CASH_IN | CASH_OUT
    trade_date: Mapped[str] = mapped_column(String(16), index=True)  # YYYY-MM-DD
    quantity: Mapped[float] = mapped_column(Float, default=0.0)
    price: Mapped[float] = mapped_column(Float, default=0.0)  # Unit price (or per-share dividend, or split ratio)
    fees: Mapped[float] = mapped_column(Float, default=0.0)  # Brokerage + B3 emoluments + taxes
    currency: Mapped[str] = mapped_column(String(8), default="BRL")
    fx_rate: Mapped[float] = mapped_column(Float, default=1.0)  # Conversion to portfolio base_currency on trade_date
    notes: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc))

    portfolio: Mapped["Portfolio"] = relationship(back_populates="transactions")


class CorporateAction(Base):
    """Dividends, JCP, and stock splits per asset."""

    __tablename__ = "corporate_actions"
    __table_args__ = (UniqueConstraint("ticker", "ex_date", "action_type", name="uq_corp_action"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    ticker: Mapped[str] = mapped_column(String(32), index=True)
    ex_date: Mapped[str] = mapped_column(String(16), index=True)
    action_type: Mapped[str] = mapped_column(String(20))  # dividend | split | jcp
    value: Mapped[float] = mapped_column(Float)
    currency: Mapped[str] = mapped_column(String(8), default="BRL")


class MarketPriceDaily(Base):
    """Optional lightweight mirror in SQLite (primary analytical store is DuckDB + Parquet)."""

    __tablename__ = "market_prices_daily"
    __table_args__ = (UniqueConstraint("ticker", "trade_date", name="uq_price_ticker_date"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    ticker: Mapped[str] = mapped_column(String(32), index=True)
    trade_date: Mapped[str] = mapped_column(String(16), index=True)
    open: Mapped[float] = mapped_column(Float)
    high: Mapped[float] = mapped_column(Float)
    low: Mapped[float] = mapped_column(Float)
    close: Mapped[float] = mapped_column(Float)
    adj_close: Mapped[float] = mapped_column(Float)
    volume: Mapped[float] = mapped_column(Float, default=0.0)


class MarketQuoteCache(Base):
    __tablename__ = "market_quotes_cache"

    ticker: Mapped[str] = mapped_column(String(32), primary_key=True)
    last_price: Mapped[float] = mapped_column(Float)
    prev_close: Mapped[float | None] = mapped_column(Float, nullable=True)
    open_price: Mapped[float | None] = mapped_column(Float, nullable=True)
    day_high: Mapped[float | None] = mapped_column(Float, nullable=True)
    day_low: Mapped[float | None] = mapped_column(Float, nullable=True)
    volume: Mapped[float] = mapped_column(Float, default=0.0)
    avg_volume_20d: Mapped[float | None] = mapped_column(Float, nullable=True)
    change_pct: Mapped[float | None] = mapped_column(Float, nullable=True)
    gap_pct: Mapped[float | None] = mapped_column(Float, nullable=True)
    intraday_range_pct: Mapped[float | None] = mapped_column(Float, nullable=True)
    rel_volume: Mapped[float | None] = mapped_column(Float, nullable=True)
    rsi_14: Mapped[float | None] = mapped_column(Float, nullable=True)
    sparkline_json: Mapped[str] = mapped_column(Text, default="[]")
    market_state: Mapped[str] = mapped_column(String(16), default="CLOSED")  # REGULAR | DELAYED | CLOSED
    is_delayed: Mapped[bool] = mapped_column(Boolean, default=True)
    provider: Mapped[str] = mapped_column(String(32), default="yahoo")
    fetched_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc))


class MarketAlert(Base):
    __tablename__ = "market_alerts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    ticker: Mapped[str] = mapped_column(String(32), index=True)
    metric: Mapped[str] = mapped_column(String(32))  # price | change_pct | rsi_14 | rel_volume
    operator: Mapped[str] = mapped_column(String(8))  # > | < | >= | <=
    threshold: Mapped[float] = mapped_column(Float)
    label: Mapped[str] = mapped_column(String(160), default="")
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, index=True)
    last_triggered_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc))


class AlertEvent(Base):
    __tablename__ = "alert_events"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    alert_id: Mapped[int] = mapped_column(ForeignKey("market_alerts.id", ondelete="CASCADE"), index=True)
    ticker: Mapped[str] = mapped_column(String(32), index=True)
    message: Mapped[str] = mapped_column(Text)
    observed_value: Mapped[float] = mapped_column(Float)
    triggered_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc))


class ResearchNote(Base):
    """Local investment thesis & macro research notes (indexed by CPU search/AI)."""

    __tablename__ = "research_notes"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    ticker: Mapped[str | None] = mapped_column(String(32), nullable=True, index=True)
    title: Mapped[str] = mapped_column(String(180))
    tags: Mapped[str] = mapped_column(String(200), default="")
    content: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at: Mapped[datetime] = mapped_column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )


class TradeJournalEntry(Base):
    """Round-trip Trade Journal with R-Multiple, MAE/MFE, Setup & Discipline analytics."""

    __tablename__ = "trade_journal_entries"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    portfolio_id: Mapped[int | None] = mapped_column(ForeignKey("portfolios.id", ondelete="SET NULL"), nullable=True, index=True)
    ticker: Mapped[str] = mapped_column(String(32), index=True)
    direction: Mapped[str] = mapped_column(String(8), default="LONG")  # LONG | SHORT
    setup_name: Mapped[str] = mapped_column(String(64), default="Tendência + Pullback", index=True)
    entry_date: Mapped[str] = mapped_column(String(16), index=True)
    entry_price: Mapped[float] = mapped_column(Float)
    stop_price: Mapped[float] = mapped_column(Float)
    target_price: Mapped[float | None] = mapped_column(Float, nullable=True)
    exit_date: Mapped[str | None] = mapped_column(String(16), nullable=True)
    exit_price: Mapped[float | None] = mapped_column(Float, nullable=True)
    quantity: Mapped[float] = mapped_column(Float, default=100.0)
    fees: Mapped[float] = mapped_column(Float, default=0.0)
    status: Mapped[str] = mapped_column(String(16), default="OPEN", index=True)  # OPEN | CLOSED
    discipline_tag: Mapped[str] = mapped_column(String(32), default="SEGUIU_PLANO", index=True)
    thesis: Mapped[str] = mapped_column(Text, default="")
    post_mortem: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at: Mapped[datetime] = mapped_column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )
