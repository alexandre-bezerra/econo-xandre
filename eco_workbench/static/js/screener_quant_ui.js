window.ScreenerQuantUI = {
  optChart: null,
  stressChart: null,
  ycChart: null,

  async runScreener() {
    const t0 = performance.now();
    const numOrNull = (id) => {
      const v = document.getElementById(id).value.trim();
      return v === "" ? null : parseFloat(v);
    };
    const smaVal = document.getElementById("scrSma200").value;
    const payload = {
      asset_class: document.getElementById("scrClass").value || null,
      exchange: document.getElementById("scrExchange").value || null,
      min_ret_21d: numOrNull("scrMinRet21"),
      max_rsi_14: numOrNull("scrMaxRsi"),
      min_rsi_14: numOrNull("scrMinRsi"),
      min_rel_volume: numOrNull("scrMinRelVol"),
      max_vol_60d: numOrNull("scrMaxVol60"),
      above_sma_200: smaVal === "" ? null : smaVal === "true",
      sort_by: document.getElementById("scrSortBy").value,
      sort_dir: "desc",
      limit: 250,
    };
    const data = await window.EcoApp.api("/api/market/screener", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    const elapsed = (performance.now() - t0).toFixed(1);
    document.getElementById("screenerTiming").textContent = `${data.count} ativos · ${elapsed} ms (DuckDB)`;

    const tbody = document.getElementById("screenerTbody");
    tbody.innerHTML = (data.items || []).map((r) => {
      const c = (v) => (v == null ? "" : v >= 0 ? "up" : "down");
      return `<tr onclick="window.EcoApp.switchTab('trader'); window.MarketGrid.selectTicker('${r.ticker}');">
        <td class="left mono"><strong>${r.ticker}</strong></td>
        <td class="left">${r.name || ""}</td>
        <td class="left muted">${r.sector || ""}</td>
        <td class="mono">${window.EcoApp.fmtNum(r.last_price)}</td>
        <td class="mono ${c(r.ret_1d_pct)}">${window.EcoApp.fmtPct(r.ret_1d_pct)}</td>
        <td class="mono ${c(r.ret_5d_pct)}">${window.EcoApp.fmtPct(r.ret_5d_pct)}</td>
        <td class="mono ${c(r.ret_21d_pct)}">${window.EcoApp.fmtPct(r.ret_21d_pct)}</td>
        <td class="mono ${c(r.ret_63d_pct)}">${window.EcoApp.fmtPct(r.ret_63d_pct)}</td>
        <td class="mono ${c(r.ret_252d_pct)}">${window.EcoApp.fmtPct(r.ret_252d_pct)}</td>
        <td class="mono ${c(r.dist_sma50_pct)}">${window.EcoApp.fmtPct(r.dist_sma50_pct)}</td>
        <td class="mono ${c(r.dist_sma200_pct)}">${window.EcoApp.fmtPct(r.dist_sma200_pct)}</td>
        <td class="mono">${r.rsi_14 ?? "—"}</td>
        <td class="mono">${r.vol_60d_pct != null ? `${r.vol_60d_pct}%` : "—"}</td>
        <td class="mono down">${r.dd_from_52w_pct != null ? `${r.dd_from_52w_pct}%` : "—"}</td>
        <td class="mono">${r.rel_volume != null ? `${r.rel_volume}x` : "—"}</td>
      </tr>`;
    }).join("");
  },

  async runOptimize() {
    const tickers = document.getElementById("optTickers").value.split(",").map((s) => s.trim()).filter(Boolean);
    const method = document.getElementById("optMethod").value;
    try {
      const res = await window.EcoApp.api("/api/market/quant/optimize", {
        method: "POST",
        body: JSON.stringify({ tickers, method }),
      });
      document.getElementById("optSummary").innerHTML = [
        { label: "Retorno Esp.", val: `${res.expected_return_pct}%`, cls: "up" },
        { label: "Volatilidade", val: `${res.expected_vol_pct}%` },
        { label: "Sharpe", val: res.sharpe },
        { label: "CVaR 95% (1d)", val: `${res.daily_cvar_95_pct}%`, cls: "down" },
      ].map((k) => `<div class="kpi-card"><div class="kpi-label">${k.label}</div><div class="kpi-value ${k.cls || ""}">${k.val}</div></div>`).join("");

      const el = document.getElementById("optChart");
      if (!this.optChart) this.optChart = window.echarts.init(el);
      this.optChart.setOption({
        backgroundColor: "transparent",
        tooltip: { trigger: "axis" },
        grid: { top: 14, right: 20, bottom: 28, left: 72 },
        xAxis: { type: "value", axisLabel: { color: "#94a3b8", formatter: "{value}%" }, splitLine: { lineStyle: { color: "#1e2d45" } } },
        yAxis: { type: "category", data: res.weights.map((w) => w.ticker), axisLabel: { color: "#e2e8f0", fontSize: 11 } },
        series: [{
          type: "bar",
          data: res.weights.map((w) => w.weight_pct),
          itemStyle: { color: "#10b981", borderRadius: [0, 4, 4, 0] },
          label: { show: true, position: "right", color: "#cbd5e1", formatter: "{c}%" },
        }],
      });
    } catch (err) {
      window.EcoApp.toast(err.message, true);
    }
  },

  async runMacroFactors() {
    const target_ticker = document.getElementById("mfTarget").value.trim().toUpperCase();
    const factor_tickers = document.getElementById("mfFactors").value.split(",").map((s) => s.trim()).filter(Boolean);
    try {
      const res = await window.EcoApp.api("/api/market/quant/macro-factors", {
        method: "POST",
        body: JSON.stringify({ target_ticker, factor_tickers, hac_lags: 5 }),
      });
      document.getElementById("mfSummary").textContent =
        `N=${res.n_obs} | R²=${res.r_squared} | Adj R²=${res.adj_r_squared} | Alpha anual=${res.alpha_ann_pct}% | DW=${res.durbin_watson} (${res.cov_type})`;
      document.getElementById("mfTbody").innerHTML = res.coefficients.map((c) => {
        const sig = c.p_value < 0.05 ? "up" : "muted";
        return `<tr>
          <td class="left mono"><strong>${c.variable}</strong></td>
          <td class="mono">${c.coef.toFixed(4)}</td>
          <td class="mono">${c.std_err.toFixed(4)}</td>
          <td class="mono">${c.t_stat.toFixed(2)}</td>
          <td class="mono ${sig}">${c.p_value.toFixed(4)}</td>
        </tr>`;
      }).join("");
    } catch (err) {
      window.EcoApp.toast(err.message, true);
    }
  },

  async runPairs() {
    const tickers = document.getElementById("pairsTickers").value.split(",").map((s) => s.trim()).filter(Boolean);
    const max_pvalue = parseFloat(document.getElementById("pairsMaxPval").value || "0.15");
    try {
      const res = await window.EcoApp.api("/api/market/quant/pairs", {
        method: "POST",
        body: JSON.stringify({ tickers, max_pvalue }),
      });
      const tbody = document.getElementById("pairsTbody");
      if (!res.pairs.length) {
        tbody.innerHTML = `<tr><td colspan="6" class="left muted">Nenhum par cointegrado encontrado com p <= ${max_pvalue} (${res.scanned} pares testados).</td></tr>`;
        return;
      }
      tbody.innerHTML = res.pairs.map((p) => {
        const zCls = Math.abs(p.z_score) >= 2.0 ? "up" : "";
        return `<tr>
          <td class="left mono"><strong>${p.asset_a} × ${p.asset_b}</strong></td>
          <td class="mono">${p.pvalue}</td>
          <td class="mono">${p.hedge_ratio}</td>
          <td class="mono">${p.half_life_days ?? "—"}</td>
          <td class="mono ${zCls}">${p.z_score}</td>
          <td class="left"><span class="badge">${p.signal}</span></td>
        </tr>`;
      }).join("");
    } catch (err) {
      window.EcoApp.toast(err.message, true);
    }
  },

  async runStress() {
    const tickers = document.getElementById("stressTickers").value.split(",").map((s) => s.trim()).filter(Boolean);
    const horizon_days = parseInt(document.getElementById("stressHorizon").value || "126", 10);
    try {
      const res = await window.EcoApp.api("/api/market/quant/stress", {
        method: "POST",
        body: JSON.stringify({ tickers, horizon_days, n_sims: 500 }),
      });
      const el = document.getElementById("stressChart");
      if (!this.stressChart) this.stressChart = window.echarts.init(el);
      const fan = res.fan_chart || [];
      this.stressChart.setOption({
        backgroundColor: "transparent",
        tooltip: { trigger: "axis" },
        legend: { data: ["P95", "P50 (Mediana)", "P5 (Cauda)"], textStyle: { color: "#94a3b8", fontSize: 10 } },
        grid: { top: 26, right: 16, bottom: 24, left: 46 },
        xAxis: { type: "category", data: fan.map((f) => `D+${f.day}`), axisLabel: { color: "#64748b", fontSize: 10 } },
        yAxis: { type: "value", scale: true, axisLabel: { color: "#64748b", fontSize: 10 }, splitLine: { lineStyle: { color: "#1e2d45" } } },
        series: [
          { name: "P95", type: "line", data: fan.map((f) => f.p95), showSymbol: false, lineStyle: { color: "#22c55e", width: 1.4, type: "dashed" } },
          { name: "P50 (Mediana)", type: "line", data: fan.map((f) => f.p50), showSymbol: false, lineStyle: { color: "#38bdf8", width: 2 } },
          { name: "P5 (Cauda)", type: "line", data: fan.map((f) => f.p5), showSymbol: false, lineStyle: { color: "#ef4444", width: 1.6 } },
        ],
      });
      document.getElementById("stressScenarios").innerHTML = (res.scenarios || []).map((sc) =>
        `<span class="badge down">${sc.name}: ${sc.shock_pct}%</span>`
      ).join("") + `<span class="badge">Prob. Perda (${horizon_days}d): ${res.terminal_summary.prob_loss_pct}%</span>`;
    } catch (err) {
      window.EcoApp.toast(err.message, true);
    }
  },

  async loadYieldCurve() {
    try {
      const res = await window.EcoApp.api("/api/market/yield-curve");
      const el = document.getElementById("yieldCurveChart");
      if (!this.ycChart) this.ycChart = window.echarts.init(el);
      const ipca = (res.curves?.["IPCA+"] || []).map((p) => [p.years, p.rate_pct]);
      const pre = (res.curves?.["Prefixado"] || []).map((p) => [p.years, p.rate_pct]);
      this.ycChart.setOption({
        backgroundColor: "transparent",
        tooltip: { trigger: "item", formatter: (p) => `${p.seriesName}: ${p.value[0]} anos → <b>${p.value[1]}% a.a.</b>` },
        legend: { data: ["Tesouro IPCA+ (Juro Real)", "Tesouro Prefixado (Nominal)"], textStyle: { color: "#94a3b8" } },
        grid: { top: 28, right: 20, bottom: 28, left: 52 },
        xAxis: { type: "value", name: "Anos", axisLabel: { color: "#94a3b8" }, splitLine: { lineStyle: { color: "#1e2d45" } } },
        yAxis: { type: "value", name: "% a.a.", axisLabel: { color: "#94a3b8" }, splitLine: { lineStyle: { color: "#1e2d45" } } },
        series: [
          { name: "Tesouro IPCA+ (Juro Real)", type: "line", smooth: true, data: ipca, lineStyle: { color: "#10b981", width: 2.2 }, itemStyle: { color: "#10b981" } },
          { name: "Tesouro Prefixado (Nominal)", type: "line", smooth: true, data: pre, lineStyle: { color: "#f59e0b", width: 2.2 }, itemStyle: { color: "#f59e0b" } },
        ],
      });
    } catch (_) {}
  },

  async init() {
    document.getElementById("btnRunScreener").onclick = () => this.runScreener();
    document.getElementById("btnRunOpt").onclick = () => this.runOptimize();
    document.getElementById("btnRunMacroFactor").onclick = () => this.runMacroFactors();
    document.getElementById("btnRunPairs").onclick = () => this.runPairs();
    document.getElementById("btnRunStress").onclick = () => this.runStress();
    document.getElementById("btnLoadYieldCurve").onclick = () => this.loadYieldCurve();
    window.addEventListener("resize", () => {
      this.optChart?.resize();
      this.stressChart?.resize();
      this.ycChart?.resize();
    });
  },
};
