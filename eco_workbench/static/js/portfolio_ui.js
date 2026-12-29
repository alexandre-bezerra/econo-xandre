window.PortfolioUI = {
  eqChart: null,
  uwChart: null,

  async loadPortfolios() {
    const data = await window.EcoApp.api("/api/market/portfolios");
    window.EcoApp.state.portfolios = data.portfolios || [];
    const flt = document.getElementById("fltPortfolio");
    const det = document.getElementById("selPortDetail");
    const prevFlt = flt.value;
    const prevDet = det.value;

    flt.innerHTML = `<option value="">Todas as Carteiras</option>` +
      window.EcoApp.state.portfolios.map((p) => `<option value="${p.id}">${p.name} (${p.portfolio_type})</option>`).join("");
    det.innerHTML = window.EcoApp.state.portfolios.map((p) => `<option value="${p.id}">${p.name} [${p.base_currency}]</option>`).join("");

    if (prevFlt) flt.value = prevFlt;
    if (prevDet) det.value = prevDet;

    const today = new Date().toISOString().slice(0, 10);
    const txDate = document.getElementById("txDate");
    if (txDate && !txDate.value) txDate.value = today;
  },

  async loadPerformance() {
    const portId = document.getElementById("selPortDetail").value;
    if (!portId) return;
    const real_ipca = document.getElementById("chkPortRealIpca").checked;
    const rfRaw = document.getElementById("inpPortRf").value.trim();
    const qs = new URLSearchParams({ real_ipca: String(real_ipca) });
    if (rfRaw) qs.set("risk_free_rate", rfRaw);

    const [perf, txData] = await Promise.all([
      window.EcoApp.api(`/api/market/portfolios/${portId}/performance?${qs.toString()}`),
      window.EcoApp.api(`/api/market/portfolios/${portId}/transactions`),
    ]);

    const s = perf.summary || {};
    const m = perf.metrics || {};
    const ccy = perf.base_currency || "BRL";
    const kpis = perf.mode === "transactions"
      ? [
          { label: `Patrimônio (${ccy})`, val: window.EcoApp.fmtNum(s.total_equity) },
          { label: "Posições", val: window.EcoApp.fmtNum(s.positions_value) },
          { label: "Caixa", val: window.EcoApp.fmtNum(s.cash_balance) },
          { label: "Ganho Total", val: window.EcoApp.fmtNum(s.total_gain), cls: (s.total_gain || 0) >= 0 ? "up" : "down" },
          { label: "Proventos (Div/JCP)", val: window.EcoApp.fmtNum(s.total_dividends), cls: "up" },
          { label: "TWR (Cota)", val: window.EcoApp.fmtPct(s.twr_pct), cls: (s.twr_pct || 0) >= 0 ? "up" : "down" },
          { label: "MWR / TIR (a.a.)", val: window.EcoApp.fmtPct(s.mwr_xirr_pct), cls: (s.mwr_xirr_pct || 0) >= 0 ? "up" : "down" },
          { label: "Sharpe", val: m.sharpe ?? "—", sub: m.rf_source || "" },
          { label: "Max Drawdown", val: m.max_drawdown_pct != null ? `${m.max_drawdown_pct}%` : "—", cls: "down" },
          { label: "Beta vs Bench", val: m.beta ?? "—", sub: perf.benchmark_ticker || "" },
        ]
      : [
          { label: "Modo", val: "Pesos" },
          { label: "Retorno Acum.", val: window.EcoApp.fmtPct(m.cum_return_pct), cls: (m.cum_return_pct || 0) >= 0 ? "up" : "down" },
          { label: "CAGR", val: window.EcoApp.fmtPct(m.cagr_pct) },
          { label: "Volatilidade", val: m.vol_ann_pct != null ? `${m.vol_ann_pct}%` : "—" },
          { label: "Sharpe", val: m.sharpe ?? "—", sub: m.rf_source || "" },
          { label: "Sortino", val: m.sortino ?? "—" },
          { label: "Max Drawdown", val: m.max_drawdown_pct != null ? `${m.max_drawdown_pct}%` : "—", cls: "down" },
          { label: "CVaR 95%", val: m.cvar_95_pct != null ? `${m.cvar_95_pct}%` : "—", cls: "down" },
        ];

    document.getElementById("portKpiStrip").innerHTML = kpis.map((k) =>
      `<div class="kpi-card"><div class="kpi-label">${k.label}</div><div class="kpi-value ${k.cls || ""}">${k.val}</div><div class="kpi-sub">${k.sub || ""}</div></div>`
    ).join("");

    // Positions table (or per_asset for weighted mode)
    const posTbody = document.getElementById("portPositionsTbody");
    const rows = perf.positions || perf.per_asset || [];
    posTbody.innerHTML = rows.map((p) => {
      if (perf.mode === "transactions") {
        const uCls = (p.unrealized_pnl || 0) >= 0 ? "up" : "down";
        const tCls = (p.total_pnl || 0) >= 0 ? "up" : "down";
        return `<tr>
          <td class="left"><strong class="mono">${p.ticker}</strong><div class="muted" style="font-size:10px;">${p.sector}</div></td>
          <td class="mono">${window.EcoApp.fmtNum(p.quantity, 2)}</td>
          <td class="mono">${window.EcoApp.fmtNum(p.avg_cost)}</td>
          <td class="mono">${window.EcoApp.fmtNum(p.last_price)}</td>
          <td class="mono">${window.EcoApp.fmtNum(p.market_value)}</td>
          <td class="mono">${window.EcoApp.fmtNum(p.weight_pct, 1)}%</td>
          <td class="mono ${uCls}">${window.EcoApp.fmtNum(p.unrealized_pnl)} (${window.EcoApp.fmtPct(p.unrealized_pnl_pct)})</td>
          <td class="mono up">${window.EcoApp.fmtNum(p.dividends)}</td>
          <td class="mono ${tCls}">${window.EcoApp.fmtNum(p.total_pnl)}</td>
        </tr>`;
      }
      return `<tr>
        <td class="left"><strong class="mono">${p.ticker}</strong></td>
        <td class="mono">—</td>
        <td class="mono">—</td>
        <td class="mono">—</td>
        <td class="mono">Contrib Risco: ${p.risk_contrib_pct}%</td>
        <td class="mono">${p.weight_pct}%</td>
        <td class="mono">${window.EcoApp.fmtPct(p.cum_return_pct)}</td>
        <td class="mono">Sharpe ${p.sharpe ?? "—"}</td>
        <td class="mono">Beta ${p.beta ?? "—"}</td>
      </tr>`;
    }).join("");

    // Transactions Ledger
    const txTbody = document.getElementById("portTxTbody");
    txTbody.innerHTML = (txData.transactions || []).map((tx) => `<tr>
      <td class="left mono">${tx.trade_date}</td>
      <td class="left"><span class="badge">${tx.tx_type}</span></td>
      <td class="left mono">${tx.ticker}</td>
      <td class="mono">${window.EcoApp.fmtNum(tx.quantity, 2)}</td>
      <td class="mono">${window.EcoApp.fmtNum(tx.price)}</td>
      <td class="mono">${window.EcoApp.fmtNum(tx.fees)}</td>
      <td class="mono">${window.EcoApp.fmtNum(tx.gross_value)}</td>
      <td><button class="btn btn-danger btn-sm" onclick="window.PortfolioUI.deleteTx(${portId}, ${tx.id})">✕</button></td>
    </tr>`).join("");

    this.renderCharts(perf);
  },

  renderCharts(perf) {
    if (typeof window.echarts === "undefined") return;
    const eqEl = document.getElementById("portEquityChart");
    const uwEl = document.getElementById("portUnderwaterChart");
    if (!this.eqChart) this.eqChart = window.echarts.init(eqEl);
    if (!this.uwChart) this.uwChart = window.echarts.init(uwEl);

    const curve = perf.equity_curve || [];
    const dates = curve.map((c) => c.date);
    const pVals = curve.map((c) => c.twr_index ?? c.portfolio_index);
    const bVals = curve.map((c) => c.benchmark_index);

    this.eqChart.setOption({
      backgroundColor: "transparent",
      tooltip: { trigger: "axis" },
      legend: { data: ["Carteira (Base 100)", perf.benchmark_ticker || "Benchmark"], textStyle: { color: "#94a3b8" } },
      grid: { top: 30, right: 16, bottom: 26, left: 48 },
      xAxis: { type: "category", data: dates, axisLabel: { color: "#64748b", fontSize: 10 } },
      yAxis: { type: "value", scale: true, axisLabel: { color: "#64748b", fontSize: 10 }, splitLine: { lineStyle: { color: "#1e2d45" } } },
      series: [
        { name: "Carteira (Base 100)", type: "line", data: pVals, showSymbol: false, lineStyle: { color: "#10b981", width: 2 } },
        { name: perf.benchmark_ticker || "Benchmark", type: "line", data: bVals, showSymbol: false, lineStyle: { color: "#38bdf8", width: 1.5, type: "dashed" } },
      ],
    });

    const uw = perf.underwater || [];
    this.uwChart.setOption({
      backgroundColor: "transparent",
      tooltip: { trigger: "axis" },
      grid: { top: 18, right: 16, bottom: 26, left: 48 },
      xAxis: { type: "category", data: uw.map((u) => u.date), axisLabel: { color: "#64748b", fontSize: 10 } },
      yAxis: { type: "value", max: 0, axisLabel: { color: "#64748b", fontSize: 10, formatter: "{value}%" }, splitLine: { lineStyle: { color: "#1e2d45" } } },
      series: [{
        type: "line",
        data: uw.map((u) => u.drawdown_pct),
        showSymbol: false,
        lineStyle: { color: "#ef4444", width: 1.5 },
        areaStyle: { color: "rgba(239, 68, 68, 0.22)" },
      }],
    });
  },

  async deleteTx(portId, txId) {
    await window.EcoApp.api(`/api/market/portfolios/${portId}/transactions/${txId}`, { method: "DELETE" });
    window.EcoApp.toast("Transação removida.");
    await this.loadPerformance();
  },

  initEvents() {
    document.getElementById("selPortDetail").onchange = () => this.loadPerformance();
    document.getElementById("btnLoadPortPerf").onclick = () => this.loadPerformance();
    document.getElementById("btnExportTxCsv").onclick = () => {
      const pid = document.getElementById("selPortDetail").value;
      if (pid) window.location.href = `/api/market/portfolios/${pid}/transactions?export=csv`;
    };
    document.getElementById("btnCreatePortfolio").onclick = async () => {
      const name = document.getElementById("inpNewPortName").value.trim();
      if (!name) return;
      try {
        const pType = document.getElementById("selNewPortType").value;
        await window.EcoApp.api("/api/market/portfolios", {
          method: "POST",
          body: JSON.stringify({
            name,
            portfolio_type: pType,
            base_currency: document.getElementById("selNewPortCcy").value,
            initial_cash: pType === "paper" ? 100000.0 : null,
          }),
        });
        document.getElementById("inpNewPortName").value = "";
        window.EcoApp.toast(`Carteira "${name}" criada!`);
        await this.loadPortfolios();
      } catch (err) {
        window.EcoApp.toast(err.message, true);
      }
    };
    document.getElementById("btnAddTx").onclick = async () => {
      const portId = document.getElementById("selPortDetail").value;
      if (!portId) return;
      try {
        await window.EcoApp.api(`/api/market/portfolios/${portId}/transactions`, {
          method: "POST",
          body: JSON.stringify({
            tx_type: document.getElementById("txType").value,
            ticker: document.getElementById("txTicker").value.trim().toUpperCase() || "CASH",
            trade_date: document.getElementById("txDate").value,
            quantity: parseFloat(document.getElementById("txQty").value || "0"),
            price: parseFloat(document.getElementById("txPrice").value || "0"),
            fees: parseFloat(document.getElementById("txFees").value || "0"),
            fx_rate: parseFloat(document.getElementById("txFx").value || "1"),
            notes: document.getElementById("txNotes").value.trim(),
          }),
        });
        window.EcoApp.toast("Lançamento registrado!");
        await this.loadPerformance();
      } catch (err) {
        window.EcoApp.toast(err.message, true);
      }
    };
    window.addEventListener("resize", () => {
      this.eqChart?.resize();
      this.uwChart?.resize();
    });
  },
};

document.addEventListener("DOMContentLoaded", () => window.PortfolioUI.initEvents());
