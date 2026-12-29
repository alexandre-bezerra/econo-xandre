from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import sqlite_write_lock
from app.market.models import AssetMetadata, Portfolio, PortfolioAsset, PortfolioTransaction, ResearchNote, TradeJournalEntry

# Curated multi-market seed (B3 Blue Chips + FIIs/ETFs + Global Indices + US Tech/Macro + FX + Commodities)
SEED_ASSETS: list[dict] = [
    # Índices Globais & Brasil
    {"ticker": "^BVSP", "name": "Ibovespa", "asset_class": "index", "exchange": "B3", "calendar_code": "BVMF", "currency": "BRL", "custom_sector": "Índices", "custom_segment": "Brasil"},
    {"ticker": "^GSPC", "name": "S&P 500", "asset_class": "index", "exchange": "US", "calendar_code": "XNYS", "currency": "USD", "custom_sector": "Índices", "custom_segment": "EUA"},
    {"ticker": "^IXIC", "name": "Nasdaq Composite", "asset_class": "index", "exchange": "US", "calendar_code": "XNYS", "currency": "USD", "custom_sector": "Índices", "custom_segment": "EUA Tech"},
    {"ticker": "^VIX", "name": "CBOE Volatility Index (VIX)", "asset_class": "index", "exchange": "US", "calendar_code": "XNYS", "currency": "USD", "custom_sector": "Volatilidade", "custom_segment": "Risco Global"},
    {"ticker": "^TNX", "name": "US Treasury 10Y Yield", "asset_class": "index", "exchange": "US", "calendar_code": "XNYS", "currency": "USD", "custom_sector": "Juros Globais", "custom_segment": "Treasuries"},
    # Câmbio (FX)
    {"ticker": "USDBRL=X", "name": "Dólar / Real (USD/BRL)", "asset_class": "fx", "exchange": "FX", "calendar_code": "FX", "currency": "BRL", "custom_sector": "Câmbio", "custom_segment": "Emergentes"},
    {"ticker": "EURBRL=X", "name": "Euro / Real (EUR/BRL)", "asset_class": "fx", "exchange": "FX", "calendar_code": "FX", "currency": "BRL", "custom_sector": "Câmbio", "custom_segment": "Europa"},
    {"ticker": "DX-Y.NYB", "name": "US Dollar Index (DXY)", "asset_class": "fx", "exchange": "US", "calendar_code": "FX", "currency": "USD", "custom_sector": "Câmbio", "custom_segment": "Dólar Global"},
    # Commodities
    {"ticker": "BZ=F", "name": "Petróleo Brent Futuro", "asset_class": "commodity", "exchange": "CME", "calendar_code": "XCME", "currency": "USD", "custom_sector": "Commodities", "custom_segment": "Energia"},
    {"ticker": "CL=F", "name": "Petróleo WTI Futuro", "asset_class": "commodity", "exchange": "CME", "calendar_code": "XCME", "currency": "USD", "custom_sector": "Commodities", "custom_segment": "Energia"},
    {"ticker": "GC=F", "name": "Ouro Futuro (COMEX)", "asset_class": "commodity", "exchange": "CME", "calendar_code": "XCME", "currency": "USD", "custom_sector": "Commodities", "custom_segment": "Metais Preciosos"},
    {"ticker": "ZC=F", "name": "Milho Futuro (CBOT)", "asset_class": "commodity", "exchange": "CME", "calendar_code": "XCME", "currency": "USD", "custom_sector": "Commodities", "custom_segment": "Agro"},
    {"ticker": "ZS=F", "name": "Soja Futuro (CBOT)", "asset_class": "commodity", "exchange": "CME", "calendar_code": "XCME", "currency": "USD", "custom_sector": "Commodities", "custom_segment": "Agro"},
    # B3 (.SA) — Principais Setores
    {"ticker": "PETR4.SA", "name": "Petrobras PN", "asset_class": "equity", "exchange": "B3", "calendar_code": "BVMF", "currency": "BRL", "custom_sector": "Energia", "custom_segment": "Petróleo & Gás"},
    {"ticker": "VALE3.SA", "name": "Vale ON", "asset_class": "equity", "exchange": "B3", "calendar_code": "BVMF", "currency": "BRL", "custom_sector": "Materiais Básicos", "custom_segment": "Mineração"},
    {"ticker": "ITUB4.SA", "name": "Itaú Unibanco PN", "asset_class": "equity", "exchange": "B3", "calendar_code": "BVMF", "currency": "BRL", "custom_sector": "Financeiro", "custom_segment": "Bancos"},
    {"ticker": "BBDC4.SA", "name": "Bradesco PN", "asset_class": "equity", "exchange": "B3", "calendar_code": "BVMF", "currency": "BRL", "custom_sector": "Financeiro", "custom_segment": "Bancos"},
    {"ticker": "BBAS3.SA", "name": "Banco do Brasil ON", "asset_class": "equity", "exchange": "B3", "calendar_code": "BVMF", "currency": "BRL", "custom_sector": "Financeiro", "custom_segment": "Bancos"},
    {"ticker": "WEGE3.SA", "name": "WEG ON", "asset_class": "equity", "exchange": "B3", "calendar_code": "BVMF", "currency": "BRL", "custom_sector": "Indústria", "custom_segment": "Bens de Capital"},
    {"ticker": "EQTL3.SA", "name": "Equatorial Energia ON", "asset_class": "equity", "exchange": "B3", "calendar_code": "BVMF", "currency": "BRL", "custom_sector": "Utilidade Pública", "custom_segment": "Energia Elétrica"},
    {"ticker": "TAEE11.SA", "name": "Taesa Unit", "asset_class": "equity", "exchange": "B3", "calendar_code": "BVMF", "currency": "BRL", "custom_sector": "Utilidade Pública", "custom_segment": "Transmissão"},
    {"ticker": "ABEV3.SA", "name": "Ambev ON", "asset_class": "equity", "exchange": "B3", "calendar_code": "BVMF", "currency": "BRL", "custom_sector": "Consumo", "custom_segment": "Bebidas"},
    {"ticker": "RENT3.SA", "name": "Localiza ON", "asset_class": "equity", "exchange": "B3", "calendar_code": "BVMF", "currency": "BRL", "custom_sector": "Consumo Cíclico", "custom_segment": "Locação"},
    {"ticker": "BOVA11.SA", "name": "iShares Ibovespa ETF", "asset_class": "etf", "exchange": "B3", "calendar_code": "BVMF", "currency": "BRL", "custom_sector": "ETFs", "custom_segment": "Renda Variável BR"},
    {"ticker": "IVVB11.SA", "name": "iShares S&P 500 BRL ETF", "asset_class": "etf", "exchange": "B3", "calendar_code": "BVMF", "currency": "BRL", "custom_sector": "ETFs", "custom_segment": "Internacional"},
    {"ticker": "HGLG11.SA", "name": "CSHG Logística FII", "asset_class": "fii", "exchange": "B3", "calendar_code": "BVMF", "currency": "BRL", "custom_sector": "FIIs", "custom_segment": "Logística"},
    # US Equities & ETFs
    {"ticker": "AAPL", "name": "Apple Inc.", "asset_class": "equity", "exchange": "US", "calendar_code": "XNYS", "currency": "USD", "custom_sector": "Tecnologia", "custom_segment": "Big Tech"},
    {"ticker": "MSFT", "name": "Microsoft Corp.", "asset_class": "equity", "exchange": "US", "calendar_code": "XNYS", "currency": "USD", "custom_sector": "Tecnologia", "custom_segment": "Big Tech"},
    {"ticker": "NVDA", "name": "NVIDIA Corp.", "asset_class": "equity", "exchange": "US", "calendar_code": "XNYS", "currency": "USD", "custom_sector": "Tecnologia", "custom_segment": "Semicondutores"},
    {"ticker": "SPY", "name": "SPDR S&P 500 ETF", "asset_class": "etf", "exchange": "US", "calendar_code": "XNYS", "currency": "USD", "custom_sector": "ETFs", "custom_segment": "EUA Amplo"},
    {"ticker": "QQQ", "name": "Invesco QQQ Trust", "asset_class": "etf", "exchange": "US", "calendar_code": "XNYS", "currency": "USD", "custom_sector": "ETFs", "custom_segment": "EUA Tech"},
    {"ticker": "TLT", "name": "iShares 20+ Year Treasury ETF", "asset_class": "etf", "exchange": "US", "calendar_code": "XNYS", "currency": "USD", "custom_sector": "Renda Fixa Global", "custom_segment": "Treasuries Longos"},
]


def seed_initial_data(db: Session) -> dict[str, int]:
    """Idempotent seed of essential global/B3 assets and default starter portfolios."""
    created_assets = 0
    created_portfolios = 0

    existing_tickers = set(db.execute(select(AssetMetadata.ticker)).scalars().all())
    with sqlite_write_lock:
        for item in SEED_ASSETS:
            if item["ticker"] not in existing_tickers:
                db.add(
                    AssetMetadata(
                        ticker=item["ticker"],
                        normalized_symbol=item["ticker"].replace(".SA", "").replace("=X", "").replace("=F", "").replace("^", ""),
                        name=item["name"],
                        asset_class=item["asset_class"],
                        exchange=item["exchange"],
                        calendar_code=item["calendar_code"],
                        currency=item["currency"],
                        custom_sector=item["custom_sector"],
                        custom_segment=item["custom_segment"],
                        provider_primary="yahoo",
                        is_active=True,
                    )
                )
                created_assets += 1
        db.commit()

        # Default starter portfolios if none exist
        existing_portfolios = db.execute(select(Portfolio)).scalars().all()
        if not existing_portfolios:
            asset_map = {a.ticker: a.id for a in db.execute(select(AssetMetadata)).scalars().all()}

            p_real = Portfolio(
                name="Carteira Real Brasil",
                description="Carteira real baseada em transações, proventos (dividendos/JCP) com cálculo de TWR e MWR/TIR.",
                portfolio_type="transactions",
                benchmark_ticker="^BVSP",
                base_currency="BRL",
            )
            p_macro = Portfolio(
                name="Radar Macro & Commodities",
                description="Acompanhamento de índices globais, câmbio e commodities com pesos de monitoramento.",
                portfolio_type="weighted",
                benchmark_ticker="^GSPC",
                base_currency="USD",
            )
            p_b3 = Portfolio(
                name="Blue Chips B3",
                description="Principais ações e ETFs da B3 para screening, correlação e otimização HRP.",
                portfolio_type="weighted",
                benchmark_ticker="^BVSP",
                base_currency="BRL",
            )
            db.add_all([p_real, p_macro, p_b3])
            db.flush()

            real_tickers = ["PETR4.SA", "VALE3.SA", "ITUB4.SA", "WEGE3.SA", "IVVB11.SA"]
            for t in real_tickers:
                if t in asset_map:
                    db.add(PortfolioAsset(portfolio_id=p_real.id, asset_id=asset_map[t], weight=0.20))

            # Seed illustrative real transactions (so Real Portfolio works immediately on first load)
            sample_txs = [
                ("CASH", "CASH_IN", "2024-01-10", 1.0, 50000.0, 0.0, "BRL", 1.0, "Aporte inicial"),
                ("PETR4.SA", "BUY", "2024-01-15", 300.0, 36.50, 12.0, "BRL", 1.0, "Entrada posição Petrobras"),
                ("VALE3.SA", "BUY", "2024-01-15", 150.0, 68.20, 10.0, "BRL", 1.0, "Entrada posição Vale"),
                ("ITUB4.SA", "BUY", "2024-01-15", 300.0, 32.10, 10.0, "BRL", 1.0, "Entrada posição Itaú"),
                ("WEGE3.SA", "BUY", "2024-02-05", 200.0, 36.80, 9.0, "BRL", 1.0, "Entrada posição WEG"),
                ("IVVB11.SA", "BUY", "2024-02-05", 30.0, 275.00, 8.0, "BRL", 1.0, "Hedge dólar / S&P 500"),
                ("PETR4.SA", "DIVIDEND", "2024-06-20", 300.0, 1.15, 0.0, "BRL", 1.0, "Dividendos 1S24"),
                ("ITUB4.SA", "JCP", "2024-08-30", 300.0, 0.48, 0.0, "BRL", 1.0, "JCP Itaú"),
                ("VALE3.SA", "DIVIDEND", "2024-09-04", 150.0, 2.09, 0.0, "BRL", 1.0, "Proventos Vale"),
            ]
            for ticker, tx_type, tdate, qty, px, fees, ccy, fx, note in sample_txs:
                db.add(
                    PortfolioTransaction(
                        portfolio_id=p_real.id,
                        asset_id=asset_map.get(ticker),
                        ticker=ticker,
                        tx_type=tx_type,
                        trade_date=tdate,
                        quantity=qty,
                        price=px,
                        fees=fees,
                        currency=ccy,
                        fx_rate=fx,
                        notes=note,
                    )
                )

            macro_weights = {"^GSPC": 0.20, "^BVSP": 0.15, "USDBRL=X": 0.15, "BZ=F": 0.15, "GC=F": 0.15, "ZC=F": 0.10, "ZS=F": 0.10}
            for t, w in macro_weights.items():
                if t in asset_map:
                    db.add(PortfolioAsset(portfolio_id=p_macro.id, asset_id=asset_map[t], weight=w))

            b3_weights = {
                "PETR4.SA": 0.15, "VALE3.SA": 0.15, "ITUB4.SA": 0.15, "BBDC4.SA": 0.10,
                "BBAS3.SA": 0.10, "WEGE3.SA": 0.15, "EQTL3.SA": 0.10, "TAEE11.SA": 0.10,
            }
            for t, w in b3_weights.items():
                if t in asset_map:
                    db.add(PortfolioAsset(portfolio_id=p_b3.id, asset_id=asset_map[t], weight=w))

            # Seed one initial research note
            db.add(
                ResearchNote(
                    ticker="PETR4.SA",
                    title="Tese Macro-Quant: Correlação Brent x Câmbio x Dividend Yield",
                    tags="energia,dividendos,macro,brent",
                    content="Monitorar spread do Brent (BZ=F), câmbio USDBRL=X e política de dividendos extraordinários. Avaliar retorno real deflacionado pelo IPCA contra NTN-B longa.",
                )
            )
            db.commit()
            created_portfolios = 3

        # Ensure a dedicated Paper Trading Simulator account exists (additive for existing DBs too)
        paper_exists = db.execute(select(Portfolio).where(Portfolio.portfolio_type == "paper")).scalar_one_or_none()
        if not paper_exists:
            p_paper = Portfolio(
                name="Simulador Paper (R$ 100k)",
                description="Conta demo isolada para praticar Position Sizing, stops técnicos e setups sem risco financeiro real.",
                portfolio_type="paper",
                benchmark_ticker="^BVSP",
                base_currency="BRL",
            )
            db.add(p_paper)
            db.flush()
            db.add(
                PortfolioTransaction(
                    portfolio_id=p_paper.id,
                    ticker="CASH",
                    tx_type="CASH_IN",
                    trade_date="2026-01-02",
                    quantity=1.0,
                    price=100000.0,
                    fees=0.0,
                    currency="BRL",
                    fx_rate=1.0,
                    notes="Capital virtual inicial (Simulador Paper)",
                )
            )
            db.commit()
            created_portfolios += 1

        # Seed illustrative round-trip journal entries if journal is empty
        journal_exists = db.execute(select(TradeJournalEntry)).scalars().first()
        if not journal_exists:
            p_ref = db.execute(select(Portfolio).order_by(Portfolio.id.asc())).scalars().first()
            pid = p_ref.id if p_ref else None
            db.add_all(
                [
                    TradeJournalEntry(
                        portfolio_id=pid,
                        ticker="ITUB4.SA",
                        direction="LONG",
                        setup_name="Tendência + Pullback",
                        entry_date="2026-02-10",
                        entry_price=33.20,
                        stop_price=31.60,
                        target_price=37.20,
                        exit_date="2026-03-18",
                        exit_price=36.90,
                        quantity=600,
                        fees=18.0,
                        status="CLOSED",
                        discipline_tag="SEGUIU_PLANO",
                        thesis="Pullback na EMA 21 acima da SMA 200 com risco controlado em 1%.",
                        post_mortem="Execução disciplinada: respeitou alvo técnico (+2.3R).",
                    ),
                    TradeJournalEntry(
                        portfolio_id=pid,
                        ticker="VALE3.SA",
                        direction="LONG",
                        setup_name="Rompimento Institucional",
                        entry_date="2026-04-06",
                        entry_price=64.50,
                        stop_price=62.50,
                        target_price=69.50,
                        exit_date="2026-04-16",
                        exit_price=62.30,
                        quantity=400,
                        fees=16.0,
                        status="CLOSED",
                        discipline_tag="FOMO",
                        thesis="Compra esticada após 3 dias de alta forte sem esperar correção.",
                        post_mortem="Lição: evitar perseguir candle esticado com RSI > 70 (-1.1R).",
                    ),
                ]
            )
            db.commit()

    return {"created_assets": created_assets, "created_portfolios": created_portfolios}
