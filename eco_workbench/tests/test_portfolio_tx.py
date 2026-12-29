from __future__ import annotations

from sqlalchemy import select

from app.market.models import Portfolio, PortfolioTransaction
from app.market.portfolio_engine import evaluate_real_transaction_portfolio, evaluate_weighted_selection


def test_real_transaction_portfolio_twr_mwr_dividends_and_split(isolated_env):
    Session = isolated_env["Session"]
    lh = isolated_env["lakehouse"]
    with Session() as db:
        p = Portfolio(
            name="Teste Real TX",
            portfolio_type="transactions",
            benchmark_ticker="^BVSP",
            base_currency="BRL",
        )
        db.add(p)
        db.flush()
        db.add_all(
            [
                PortfolioTransaction(portfolio_id=p.id, ticker="CASH", tx_type="CASH_IN", trade_date="2025-11-03", quantity=1, price=20000.0, fees=0.0, currency="BRL", fx_rate=1.0),
                PortfolioTransaction(portfolio_id=p.id, ticker="PETR4.SA", tx_type="BUY", trade_date="2025-11-04", quantity=200, price=30.0, fees=10.0, currency="BRL", fx_rate=1.0),
                PortfolioTransaction(portfolio_id=p.id, ticker="VALE3.SA", tx_type="BUY", trade_date="2025-11-04", quantity=100, price=55.0, fees=10.0, currency="BRL", fx_rate=1.0),
                PortfolioTransaction(portfolio_id=p.id, ticker="PETR4.SA", tx_type="DIVIDEND", trade_date="2026-03-10", quantity=200, price=1.50, fees=0.0, currency="BRL", fx_rate=1.0),
                PortfolioTransaction(portfolio_id=p.id, ticker="PETR4.SA", tx_type="SPLIT", trade_date="2026-04-01", quantity=0, price=2.0, fees=0.0, currency="BRL", fx_rate=1.0),
                PortfolioTransaction(portfolio_id=p.id, ticker="VALE3.SA", tx_type="SELL", trade_date="2026-06-15", quantity=50, price=62.0, fees=5.0, currency="BRL", fx_rate=1.0),
            ]
        )
        db.commit()

        perf = evaluate_real_transaction_portfolio(db, p, static_rf=0.1075, lh=lh)
        assert perf["mode"] == "transactions"
        pos_map = {pos["ticker"]: pos for pos in perf["positions"]}
        # PETR4 doubled qty via 2:1 split -> 400 shares
        assert pos_map["PETR4.SA"]["quantity"] == 400.0
        assert pos_map["PETR4.SA"]["dividends"] == 300.0
        # VALE3 sold 50 of 100 -> 50 remaining + realized P&L recorded
        assert pos_map["VALE3.SA"]["quantity"] == 50.0
        assert pos_map["VALE3.SA"]["realized_pnl"] > 300.0
        assert perf["summary"]["total_equity"] > 0
        assert perf["summary"]["mwr_xirr_pct"] is not None
        assert len(perf["equity_curve"]) > 50
        assert len(perf["underwater"]) == len(perf["equity_curve"])


def test_weighted_selection_fx_and_clustered_correlation(isolated_env):
    Session = isolated_env["Session"]
    lh = isolated_env["lakehouse"]
    with Session() as db:
        res = evaluate_weighted_selection(
            db,
            tickers=["PETR4.SA", "VALE3.SA", "ITUB4.SA", "AAPL", "MSFT"],
            benchmark_ticker="^BVSP",
            base_currency="BRL",
            static_rf=0.10,
            lh=lh,
        )
        assert len(res["per_asset"]) == 5
        assert abs(sum(a["weight_pct"] for a in res["per_asset"]) - 100.0) < 0.2
        assert abs(sum(a["risk_contrib_pct"] for a in res["per_asset"]) - 100.0) < 0.5
        corr = res["correlation"]
        assert len(corr["tickers"]) == 5
        assert len(corr["matrix"]) == 5
        assert res["metrics"]["sharpe"] is not None
