# eco_workbench · Terminal Macro-Quant & Trader 100% Local

Workbench financeiro e macroeconômico de alta densidade, operado **100% localmente apenas em CPU/RAM**, unindo:
- **Core Macro & Econometria:** BCB SGS, IBGE SIDRA, Deflator IPCA/IGP-M, VPL/TIR/XIRR, OLS com erros robustos Newey-West HAC e exportação CSV.
- **Armazenamento Híbrido Local:** **SQLite (WAL mode)** via SQLAlchemy 2.0 para estado transacional + **DuckDB & Apache Parquet** como *lakehouse* analítico vetorizado para centenas de ativos (diário multi-ano + intraday) e *screening* em milissegundos.
- **Carteira Real por Transações & Proventos:** livro-razão completo (`BUY`, `SELL`, `DIVIDEND`, `JCP`, `SPLIT`, `CASH_IN`, `CASH_OUT`), preço médio, P&L realizado/não realizado, **TWR** (cota) e **MWR/TIR** (XIRR), Sharpe/Sortino com **CDI histórico (BCB SGS 12)** e opção de **Retorno Real (IPCA)**.
- **Quant Lab CPU:** Otimização **HRP** / Min-CVaR / Min-Vol / Max-Sharpe, Decomposição Macro-Fatorial (OLS HAC), Scanner de Cointegração/Pairs Trading (Engle-Granger + Half-Life + Z-Score), Stress Testing + Monte Carlo (Stationary Block Bootstrap) e Curva de Juros Oficial do Tesouro Direto.
- **Tempo Real & Offline-First:** SSE (`/api/market/stream`) consciente de horário de pregão enviando apenas deltas, alertas locais, bibliotecas frontend vendadas localmente (`Lightweight Charts v5`, `ECharts`, `Chart.js`) e **Copiloto IA Local (CPU)** com engine determinística + integração opcional com Ollama e busca BM25 sobre notas de research.

## Como Executar Localmente (Windows)

```powershell
cd C:\Users\alexa\ProjetosGIT\econo-xandre\eco_workbench
.\run.ps1
```

Ou diretamente via Python:

```powershell
.\.venv\Scripts\python.exe run.py
```

Acesse em **http://127.0.0.1:8000** (documentação OpenAPI em `/docs`).

## Como Rodar os Testes Automatizados

```powershell
cd C:\Users\alexa\ProjetosGIT\econo-xandre\eco_workbench
.\.venv\Scripts\python.exe -m pytest -v
```
