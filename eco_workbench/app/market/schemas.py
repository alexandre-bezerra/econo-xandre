from __future__ import annotations

from typing import Literal
from pydantic import BaseModel, Field


class AssetCreate(BaseModel):
    ticker: str
    name: str = ""
    asset_class: str = "equity"
    exchange: str = "B3"
    calendar_code: str = "BVMF"
    currency: str = "BRL"
    custom_sector: str | None = None
    custom_segment: str | None = None


class AssetUpdate(BaseModel):
    name: str | None = None
    asset_class: str | None = None
    exchange: str | None = None
    calendar_code: str | None = None
    currency: str | None = None
    custom_sector: str | None = None
    custom_segment: str | None = None
    is_active: bool | None = None


class PortfolioAssetInput(BaseModel):
    ticker: str
    weight: float | None = Field(default=None, ge=0.0, le=1.0)


class PortfolioCreate(BaseModel):
    name: str
    description: str = ""
    portfolio_type: Literal["transactions", "weighted", "watchlist", "paper"] = "transactions"
    benchmark_ticker: str = "^BVSP"
    base_currency: Literal["BRL", "USD"] = "BRL"
    initial_cash: float | None = Field(default=None, ge=0.0)
    assets: list[PortfolioAssetInput] = Field(default_factory=list)


class PortfolioUpdate(BaseModel):
    name: str | None = None
    description: str | None = None
    portfolio_type: Literal["transactions", "weighted", "watchlist", "paper"] | None = None
    benchmark_ticker: str | None = None
    base_currency: Literal["BRL", "USD"] | None = None
    assets: list[PortfolioAssetInput] | None = None


class TransactionCreate(BaseModel):
    ticker: str = "CASH"
    tx_type: Literal["BUY", "SELL", "DIVIDEND", "JCP", "SPLIT", "CASH_IN", "CASH_OUT"]
    trade_date: str  # YYYY-MM-DD
    quantity: float = Field(default=0.0, ge=0.0)
    price: float = Field(default=0.0, ge=0.0)
    fees: float = Field(default=0.0, ge=0.0)
    currency: str = "BRL"
    fx_rate: float = Field(default=1.0, gt=0.0)
    notes: str = ""


class AlertCreate(BaseModel):
    ticker: str
    metric: Literal["price", "change_pct", "rsi_14", "rel_volume"] = "price"
    operator: Literal[">", "<", ">=", "<="] = ">"
    threshold: float
    label: str = ""


class NoteCreate(BaseModel):
    ticker: str | None = None
    title: str
    tags: str = ""
    content: str


class RefreshRequest(BaseModel):
    tickers: list[str] | None = None
    period: str = "2y"
    include_intraday: bool = False
    intraday_interval: str = "15m"
    enrich_metadata: bool = False


class ScreenerFilter(BaseModel):
    asset_class: str | None = None
    exchange: str | None = None
    sector: str | None = None
    segment: str | None = None
    currency: str | None = None
    min_ret_21d: float | None = None
    max_ret_21d: float | None = None
    min_ret_252d: float | None = None
    max_rsi_14: float | None = None
    min_rsi_14: float | None = None
    min_rel_volume: float | None = None
    max_vol_60d: float | None = None
    above_sma_200: bool | None = None
    above_sma_50: bool | None = None
    sort_by: str = "ret_21d_pct"
    sort_dir: Literal["asc", "desc"] = "desc"
    limit: int = Field(default=200, ge=1, le=1000)


class OptimizationRequest(BaseModel):
    tickers: list[str] = Field(min_length=2)
    method: Literal["hrp", "min_vol", "min_cvar", "max_sharpe", "equal_weight"] = "hrp"
    start_date: str | None = None
    end_date: str | None = None
    risk_free_rate: float = 0.1075
    base_currency: Literal["BRL", "USD"] = "BRL"


class MacroFactorRequest(BaseModel):
    target_ticker: str
    factor_tickers: list[str] = Field(default_factory=lambda: ["^BVSP", "USDBRL=X", "BZ=F", "^GSPC"])
    start_date: str | None = None
    end_date: str | None = None
    hac_lags: int = 5


class PairsScanRequest(BaseModel):
    tickers: list[str] = Field(min_length=2)
    lookback_days: int = Field(default=252, ge=60, le=1500)
    z_window: int = Field(default=20, ge=10, le=120)
    max_pvalue: float = Field(default=0.10, gt=0.0, le=1.0)


class StressMonteCarloRequest(BaseModel):
    portfolio_id: int | None = None
    tickers: list[str] | None = None
    weights: list[float] | None = None
    horizon_days: int = Field(default=126, ge=21, le=756)
    n_sims: int = Field(default=500, ge=100, le=2000)
    block_size: int = Field(default=10, ge=3, le=30)


class PositionSizeRequest(BaseModel):
    ticker: str
    direction: Literal["LONG", "SHORT"] = "LONG"
    capital: float = Field(gt=0.0, default=100000.0)
    risk_pct: float = Field(gt=0.0, le=25.0, default=1.0)
    entry_price: float | None = Field(default=None, gt=0.0)
    stop_price: float | None = Field(default=None, gt=0.0)
    atr_multiple: float = Field(default=2.0, gt=0.2, le=10.0)
    target_price: float | None = Field(default=None, gt=0.0)
    portfolio_id: int | None = None


class JournalEntryCreate(BaseModel):
    portfolio_id: int | None = None
    ticker: str
    direction: Literal["LONG", "SHORT"] = "LONG"
    setup_name: str = "Tendência + Pullback"
    entry_date: str
    entry_price: float = Field(gt=0.0)
    stop_price: float = Field(gt=0.0)
    target_price: float | None = Field(default=None, gt=0.0)
    exit_date: str | None = None
    exit_price: float | None = Field(default=None, gt=0.0)
    quantity: float = Field(gt=0.0, default=100.0)
    fees: float = Field(ge=0.0, default=0.0)
    discipline_tag: Literal[
        "SEGUIU_PLANO", "FOMO", "MOVEU_STOP", "SAIDA_PREMATURA", "SEM_STOP", "OVERTRADING"
    ] = "SEGUIU_PLANO"
    thesis: str = ""
    post_mortem: str = ""
    also_record_paper_tx: bool = False


class JournalEntryClose(BaseModel):
    exit_date: str
    exit_price: float = Field(gt=0.0)
    fees: float = Field(ge=0.0, default=0.0)
    discipline_tag: Literal[
        "SEGUIU_PLANO", "FOMO", "MOVEU_STOP", "SAIDA_PREMATURA", "SEM_STOP", "OVERTRADING"
    ] | None = None
    post_mortem: str = ""


class MentorAuditRequest(BaseModel):
    ticker: str
    direction: Literal["LONG", "SHORT"] = "LONG"
    capital: float = Field(gt=0.0, default=100000.0)
    risk_pct: float = Field(gt=0.0, le=25.0, default=1.0)
    entry_price: float | None = Field(default=None, gt=0.0)
    stop_price: float | None = Field(default=None, gt=0.0)
    target_price: float | None = Field(default=None, gt=0.0)
    setup_name: str = "Tendência + Pullback"
    thesis: str = ""
    portfolio_id: int | None = None
    use_ollama: bool = True
