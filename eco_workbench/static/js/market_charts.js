window.MarketCharts = {
  lwcChart: null,
  fallbackChart: null,
  treemapInst: null,
  corrInst: null,

  async loadHistory(ticker) {
    const interval = document.getElementById("selChartInterval").value;
    const currency = document.getElementById("selChartCcy").value;
    const real_ipca = document.getElementById("chkChartRealIpca").checked;
    const adjusted = document.getElementById("chkChartAdj").checked;

    const qs = new URLSearchParams({ interval, adjusted: String(adjusted), real_ipca: String(real_ipca) });
    if (currency) qs.set("currency", currency);

    const data = await window.EcoApp.api(`/api/market/history/${encodeURIComponent(ticker)}?${qs.toString()}`);
    const modeTag = real_ipca ? " · REAL IPCA" : "";
    document.getElementById("chartTitle").textContent =
      `${ticker} (${data.asset?.name || ""}) · ${interval.toUpperCase()} · ${data.currency || ""}${modeTag}`;

    const bars = data.bars || [];
    if (!bars.length) {
      document.getElementById("mainChartContainer").innerHTML =
        `<div style="padding:36px;text-align:center;color:#94a3b8;">Sem barras (${interval}) no DuckDB para <b>${ticker}</b>. Clique em <b>↻ Atualizar Mercado</b> no topo para baixar.</div>`;
      return;
    }

    if (typeof window.LightweightCharts !== "undefined") {
      this.renderLightweightV5(bars, data.corporate_actions || []);
    } else {
      this.renderChartJsFallback(bars, ticker);
    }
  },

  renderLightweightV5(bars, actions) {
    const container = document.getElementById("mainChartContainer");
    const canvasFb = document.getElementById("fallbackChartCanvas");
    canvasFb.style.display = "none";
    container.style.display = "block";
    container.innerHTML = "";
    document.getElementById("chartEngineBadge").textContent = "LWC v5 Multi-Pane";

    const LWC = window.LightweightCharts;
    const chart = LWC.createChart(container, {
      width: container.clientWidth || 620,
      height: 410,
      layout: {
        background: { color: "#080e1a" },
        textColor: "#94a3b8",
        panes: {
          separatorColor: "#1e2d45",
          separatorHoverColor: "#38bdf8",
        },
      },
      grid: {
        vertLines: { color: "rgba(30, 45, 69, 0.45)" },
        horzLines: { color: "rgba(30, 45, 69, 0.45)" },
      },
      crosshair: { mode: 0 },
      timeScale: { borderColor: "#1e2d45", timeVisible: true },
      rightPriceScale: { borderColor: "#1e2d45" },
    });
    this.lwcChart = chart;

    // Pane 0: Candlesticks + EMA 9 / EMA 21 / SMA 50 / SMA 200
    const candleSeries = chart.addSeries(LWC.CandlestickSeries, {
      upColor: "#22c55e",
      downColor: "#ef4444",
      borderVisible: false,
      wickUpColor: "#22c55e",
      wickDownColor: "#ef4444",
    }, 0);
    candleSeries.setData(bars.map((b) => ({ time: b.time, open: b.open, high: b.high, low: b.low, close: b.close })));

    const addOverlay = (key, color, width = 1.5) => {
      const pts = bars.filter((b) => b[key] != null).map((b) => ({ time: b.time, value: b[key] }));
      if (!pts.length) return;
      const s = chart.addSeries(LWC.LineSeries, { color, lineWidth: width, priceLineVisible: false }, 0);
      s.setData(pts);
    };
    addOverlay("ema_9", "#38bdf8", 1.3);
    addOverlay("ema_21", "#f59e0b", 1.5);
    addOverlay("sma_50", "#a78bfa", 1.5);
    addOverlay("sma_200", "#ec4899", 1.8);

    // Pane 1: Volume Histogram
    const volSeries = chart.addSeries(LWC.HistogramSeries, {
      priceFormat: { type: "volume" },
      priceLineVisible: false,
    }, 1);
    volSeries.setData(bars.map((b) => ({
      time: b.time,
      value: b.volume || 0,
      color: b.close >= b.open ? "rgba(34,197,94,0.45)" : "rgba(239,68,68,0.45)",
    })));

    // Pane 2: RSI 14
    const rsiPts = bars.filter((b) => b.rsi_14 != null).map((b) => ({ time: b.time, value: b.rsi_14 }));
    if (rsiPts.length) {
      const rsiSeries = chart.addSeries(LWC.LineSeries, {
        color: "#38bdf8",
        lineWidth: 1.6,
        priceLineVisible: false,
      }, 2);
      rsiSeries.setData(rsiPts);
      rsiSeries.createPriceLine({ price: 70, color: "rgba(239,68,68,0.5)", lineWidth: 1, lineStyle: 2, axisLabelVisible: true });
      rsiSeries.createPriceLine({ price: 30, color: "rgba(34,197,94,0.5)", lineWidth: 1, lineStyle: 2, axisLabelVisible: true });
    }

    // Balance pane heights nicely if v5 panes API exists
    try {
      const panes = chart.panes();
      if (panes && panes.length >= 3) {
        panes[0].setHeight(235);
        panes[1].setHeight(75);
        panes[2].setHeight(95);
      }
    } catch (_) {}

    chart.timeScale().fitContent();
  },

  renderChartJsFallback(bars, ticker) {
    document.getElementById("mainChartContainer").style.display = "none";
    const canvas = document.getElementById("fallbackChartCanvas");
    canvas.style.display = "block";
    document.getElementById("chartEngineBadge").textContent = "Chart.js Fallback";
    if (this.fallbackChart) this.fallbackChart.destroy();
    this.fallbackChart = new window.Chart(canvas.getContext("2d"), {
      type: "line",
      data: {
        labels: bars.map((b) => b.date),
        datasets: [
          { label: ticker, data: bars.map((b) => b.close), borderColor: "#38bdf8", borderWidth: 1.6, pointRadius: 0 },
          { label: "EMA 21", data: bars.map((b) => b.ema_21), borderColor: "#f59e0b", borderWidth: 1.2, pointRadius: 0 },
        ],
      },
      options: { responsive: true, maintainAspectRatio: false },
    });
  },

  renderTreemap(items) {
    const el = document.getElementById("treemapChart");
    if (!el || typeof window.echarts === "undefined") return;
    if (!this.treemapInst) this.treemapInst = window.echarts.init(el);

    const bySector = {};
    items.forEach((it) => {
      if (it.last_price == null) return;
      const sec = it.sector || "Outros";
      if (!bySector[sec]) bySector[sec] = [];
      const chg = it.change_pct || 0;
      const color = chg > 2 ? "#15803d" : chg > 0 ? "#166534" : chg < -2 ? "#b91c1c" : chg < 0 ? "#991b1b" : "#334155";
      bySector[sec].push({
        name: `${it.ticker}\n${chg >= 0 ? "+" : ""}${chg.toFixed(2)}%`,
        ticker: it.ticker,
        value: Math.max(1, (it.weight || 0.05) * 100),
        itemStyle: { color, borderColor: "#050912", borderWidth: 1 },
      });
    });

    const treeData = Object.entries(bySector).map(([name, children]) => ({ name, children }));
    this.treemapInst.setOption({
      backgroundColor: "transparent",
      tooltip: { formatter: (p) => p.name.replace("\n", " · ") },
      series: [{
        type: "treemap",
        roam: false,
        breadcrumb: { show: false },
        label: { show: true, fontSize: 10.5, fontFamily: "monospace", color: "#f8fafc" },
        upperLabel: { show: true, height: 18, color: "#cbd5e1", backgroundColor: "#0f172a" },
        data: treeData,
      }],
    });
    this.treemapInst.off("click");
    this.treemapInst.on("click", (params) => {
      if (params.data?.ticker) window.MarketGrid?.selectTicker(params.data.ticker);
    });
  },

  renderCorrelationHeatmap(corr) {
    const el = document.getElementById("corrHeatmapChart");
    if (!el || typeof window.echarts === "undefined") return;
    if (!this.corrInst) this.corrInst = window.echarts.init(el);

    const tickers = corr?.tickers || [];
    const matrix = corr?.matrix || [];
    if (tickers.length < 2) {
      this.corrInst.clear();
      return;
    }
    const pts = [];
    for (let i = 0; i < tickers.length; i++) {
      for (let j = 0; j < tickers.length; j++) {
        pts.push([j, i, matrix[i][j]]);
      }
    }
    this.corrInst.setOption({
      backgroundColor: "transparent",
      tooltip: {
        position: "top",
        formatter: (p) => `${tickers[p.value[1]]} × ${tickers[p.value[0]]}: <b>${p.value[2]}</b>`,
      },
      grid: { top: 10, right: 20, bottom: 58, left: 72 },
      xAxis: { type: "category", data: tickers, axisLabel: { color: "#94a3b8", fontSize: 9.5, rotate: 35 } },
      yAxis: { type: "category", data: tickers, axisLabel: { color: "#94a3b8", fontSize: 9.5 } },
      visualMap: {
        min: -1,
        max: 1,
        show: false,
        inRange: { color: ["#dc2626", "#1e293b", "#16a34a"] },
      },
      series: [{
        type: "heatmap",
        data: pts,
        label: { show: tickers.length <= 10, fontSize: 9, color: "#f1f5f9", formatter: (p) => (p.value[2] ?? "").toString() },
      }],
    });
  },

  async loadSelectionMetrics() {
    const qs = window.MarketGrid.buildFilterQuery();
    try {
      const data = await window.EcoApp.api(`/api/market/metrics?${qs.toString()}`);
      const m = data.metrics || {};
      const kpis = [
        { label: "Retorno Acum.", val: window.EcoApp.fmtPct(m.cum_return_pct), cls: (m.cum_return_pct || 0) >= 0 ? "up" : "down" },
        { label: "CAGR", val: window.EcoApp.fmtPct(m.cagr_pct) },
        { label: "Vol Anual.", val: m.vol_ann_pct != null ? `${m.vol_ann_pct}%` : "—" },
        { label: "Max Drawdown", val: m.max_drawdown_pct != null ? `${m.max_drawdown_pct}%` : "—", cls: "down" },
        { label: "Sharpe (CDI)", val: m.sharpe ?? "—", sub: m.rf_source || "" },
        { label: "Sortino", val: m.sortino ?? "—" },
        { label: "Beta vs Bench", val: m.beta ?? "—", sub: data.benchmark_ticker || "" },
        { label: "VaR / CVaR 95%", val: m.var_95_pct != null ? `${m.var_95_pct}% / ${m.cvar_95_pct}%` : "—" },
      ];
      document.getElementById("selectionKpis").innerHTML = kpis.map((k) =>
        `<div class="kpi-card"><div class="kpi-label">${k.label}</div><div class="kpi-value ${k.cls || ""}">${k.val}</div><div class="kpi-sub">${k.sub || ""}</div></div>`
      ).join("");
      this.renderCorrelationHeatmap(data.correlation);
    } catch (_) {}
  },

  async init() {
    ["selChartInterval", "selChartCcy", "chkChartRealIpca", "chkChartAdj"].forEach((id) => {
      document.getElementById(id).onchange = () => this.loadHistory(window.EcoApp.state.selectedTicker);
    });
    document.getElementById("btnExportHistoryCsv").onclick = () => {
      const t = window.EcoApp.state.selectedTicker;
      const interval = document.getElementById("selChartInterval").value;
      window.location.href = `/api/market/history/${encodeURIComponent(t)}?interval=${interval}&export=csv`;
    };
    document.getElementById("btnRecalcSelectionMetrics").onclick = () => this.loadSelectionMetrics();
    window.addEventListener("resize", () => {
      if (this.lwcChart) {
        const c = document.getElementById("mainChartContainer");
        if (c.clientWidth > 0) this.lwcChart.applyOptions({ width: c.clientWidth });
      }
      this.treemapInst?.resize();
      this.corrInst?.resize();
    });
    await this.loadHistory(window.EcoApp.state.selectedTicker);
    await this.loadSelectionMetrics();
  },
};
