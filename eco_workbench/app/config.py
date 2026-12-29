from __future__ import annotations

import os
from pathlib import Path
from dataclasses import dataclass, field


BASE_DIR = Path(__file__).resolve().parent.parent


@dataclass
class Settings:
    app_name: str = "eco_workbench · Terminal Macro-Quant & Trader"
    version: str = "2.0.0"
    base_dir: Path = BASE_DIR
    data_dir: Path = field(default_factory=lambda: Path(os.getenv("ECO_DATA_DIR", str(BASE_DIR / "data"))))
    sqlite_path: Path = field(init=False)
    duckdb_path: Path = field(init=False)
    lakehouse_dir: Path = field(init=False)
    static_dir: Path = field(default_factory=lambda: BASE_DIR / "static")
    templates_dir: Path = field(default_factory=lambda: BASE_DIR / "templates")

    # Market ingestion & SSE controls
    quote_ttl_seconds: int = int(os.getenv("ECO_QUOTE_TTL", "25"))
    metadata_ttl_days: int = int(os.getenv("ECO_METADATA_TTL_DAYS", "14"))
    sse_default_interval: int = int(os.getenv("ECO_SSE_INTERVAL", "20"))
    sse_min_interval: int = 5
    sse_max_interval: int = 120
    default_risk_free_rate: float = float(os.getenv("ECO_DEFAULT_RF", "0.1075"))

    # Local AI (CPU-friendly Ollama optional integration)
    ollama_base_url: str = os.getenv("ECO_OLLAMA_URL", "http://127.0.0.1:11434")
    ollama_model: str = os.getenv("ECO_OLLAMA_MODEL", "qwen2.5:3b")

    def __post_init__(self) -> None:
        self.data_dir = Path(self.data_dir)
        self.data_dir.mkdir(parents=True, exist_ok=True)
        self.sqlite_path = self.data_dir / "eco_workbench.db"
        self.duckdb_path = self.data_dir / "market_analytics.duckdb"
        self.lakehouse_dir = self.data_dir / "lakehouse"
        self.lakehouse_dir.mkdir(parents=True, exist_ok=True)

    @property
    def sqlite_url(self) -> str:
        return f"sqlite:///{self.sqlite_path.as_posix()}"


settings = Settings()
