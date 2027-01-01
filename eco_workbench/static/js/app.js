window.EcoApp = {
  state: {
    snapshot: [],
    portfolios: [],
    selectedTicker: "PETR4.SA",
    sortCol: "ticker",
    sortAsc: true,
    sseSource: null,
    sseActive: false,
    prevPrices: {},
  },

  async api(url, opts = {}) {
    const res = await fetch(url, {
      headers: { "Content-Type": "application/json", ...(opts.headers || {}) },
      ...opts,
    });
    if (!res.ok) {
      let msg = `HTTP ${res.status}`;
      try {
        const j = await res.json();
        msg = j.detail || JSON.stringify(j);
      } catch (_) {}
      throw new Error(msg);
    }
    return res.json();
  },

  toast(msg, isError = false) {
    const stack = document.getElementById("toastStack");
    const el = document.createElement("div");
    el.className = "toast";
    if (isError) el.style.borderColor = "#ef4444";
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(() => el.remove(), 4500);
  },

  fmtNum(v, dec = 2) {
    if (v === null || v === undefined || Number.isNaN(Number(v))) return "—";
    return Number(v).toLocaleString("pt-BR", { minimumFractionDigits: dec, maximumFractionDigits: dec });
  },

  fmtPct(v) {
    if (v === null || v === undefined || Number.isNaN(Number(v))) return "—";
    const n = Number(v);
    return `${n >= 0 ? "+" : ""}${n.toFixed(2)}%`;
  },

  switchTab(tabName) {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("active", b.dataset.tab === tabName));
    document.querySelectorAll(".tab-pane").forEach((p) => p.classList.toggle("active", p.id === `tab-${tabName}`));
    // Resize ECharts / LWC cleanly after tab becomes visible
    setTimeout(() => window.dispatchEvent(new Event("resize")), 60);
    if (tabName === "portfolio") window.PortfolioUI?.loadPerformance();
    if (tabName === "screener") window.ScreenerQuantUI?.runScreener();
    if (tabName === "quant") {
      window.ScreenerQuantUI?.loadYieldCurve();
      window.TraderOpsUI?.loadRrg();
    }
    if (tabName === "macro") window.MacroAiUI?.loadMacroTab();
    if (tabName === "journal") window.TraderOpsUI?.loadJournal();
    if (tabName === "workstation") window.WorkstationUI?.openTab();
  },

  async updateLakehouseBadge() {
    try {
      const data = await this.api("/api/market/lakehouse/stats");
      const lh = data.lakehouse;
      document.getElementById("lakehouseBadge").textContent =
        `DuckDB: ${lh.daily_tickers} ativos · ${lh.daily_rows.toLocaleString("pt-BR")}d · ${lh.intraday_rows.toLocaleString("pt-BR")}i (${lh.daily_parquet_kb} KB)`;
    } catch (_) {}
  },

  connectSse() {
    this.disconnectSse();
    const interval = document.getElementById("selSseInterval").value || "30";
    const portId = document.getElementById("fltPortfolio").value;
    const qs = new URLSearchParams({ interval, auto_fetch: "true" });
    if (portId) qs.set("portfolio_id", portId);

    const es = new EventSource(`/api/market/stream?${qs.toString()}`);
    this.state.sseSource = es;
    this.state.sseActive = true;
    document.getElementById("sseDot").style.background = "#22c55e";
    document.getElementById("btnToggleSse").textContent = "● SSE Live";

    es.addEventListener("snapshot", (ev) => {
      const payload = JSON.parse(ev.data);
      if (payload.items && payload.items.length) {
        window.MarketGrid?.applyDeltaRows(payload.items, false);
      }
    });
    es.addEventListener("delta", (ev) => {
      const payload = JSON.parse(ev.data);
      if (payload.deltas && payload.deltas.length) {
        window.MarketGrid?.applyDeltaRows(payload.deltas, true);
      }
      if (payload.alerts && payload.alerts.length) {
        payload.alerts.forEach((a) => this.toast(a.message));
      }
    });
    es.onerror = () => {
      document.getElementById("sseDot").style.background = "#f59e0b";
    };
  },

  disconnectSse() {
    if (this.state.sseSource) {
      this.state.sseSource.close();
      this.state.sseSource = null;
    }
    this.state.sseActive = false;
    document.getElementById("sseDot").style.background = "#64748b";
    document.getElementById("btnToggleSse").textContent = "○ SSE Pausado";
  },

  setupCommandPalette() {
    const backdrop = document.getElementById("cmdBackdrop");
    const input = document.getElementById("cmdInput");
    const list = document.getElementById("cmdList");

    const render = (q) => {
      const ql = (q || "").trim().toLowerCase();
      const cmds = [
        { label: "Abrir Screener DuckDB", hint: "Tab 3", run: () => this.switchTab("screener") },
        { label: "Abrir Carteira Real (Transações)", hint: "Tab 2", run: () => this.switchTab("portfolio") },
        { label: "Otimização HRP / Quant Lab", hint: "Tab 4", run: () => this.switchTab("quant") },
        { label: "Macro Core (BCB / IBGE / VPL-TIR)", hint: "Tab 5", run: () => this.switchTab("macro") },
        { label: "Workstation Financeira Quantitativa (5 Motores)", hint: "Tab 7", run: () => this.switchTab("workstation") },
        { label: "Alternar Retorno Real (IPCA) no Gráfico", hint: "Macro-Quant", run: () => {
          const chk = document.getElementById("chkChartRealIpca");
          chk.checked = !chk.checked;
          window.MarketCharts?.loadHistory(this.state.selectedTicker);
        }},
        { label: "Abrir Copiloto IA Local", hint: "CPU", run: () => document.getElementById("aiDrawer").classList.add("open") },
      ];
      const assets = this.state.snapshot.map((a) => ({
        label: `${a.ticker} — ${a.name || ""}`,
        hint: `${a.sector} · ${a.last_price ?? "—"}`,
        run: () => {
          this.switchTab("trader");
          window.MarketGrid?.selectTicker(a.ticker);
        },
      }));
      const items = [...assets, ...cmds].filter((x) => !ql || x.label.toLowerCase().includes(ql) || x.hint.toLowerCase().includes(ql)).slice(0, 14);
      list.innerHTML = "";
      items.forEach((it) => {
        const div = document.createElement("div");
        div.className = "cmd-item";
        div.innerHTML = `<span>${it.label}</span><span class="muted mono">${it.hint}</span>`;
        div.onclick = () => {
          backdrop.classList.remove("open");
          it.run();
        };
        list.appendChild(div);
      });
    };

    const open = () => {
      backdrop.classList.add("open");
      input.value = "";
      render("");
      input.focus();
    };
    document.getElementById("btnCmdPalette").onclick = open;
    backdrop.onclick = (e) => { if (e.target === backdrop) backdrop.classList.remove("open"); };
    input.oninput = () => render(input.value);
    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        open();
      } else if (e.key === "Escape") {
        backdrop.classList.remove("open");
        document.getElementById("aiDrawer").classList.remove("open");
      }
    });
  },

  async init() {
    document.querySelectorAll(".tab-btn").forEach((b) => {
      b.onclick = () => this.switchTab(b.dataset.tab);
    });
    document.getElementById("btnToggleSse").onclick = () => {
      if (this.state.sseActive) this.disconnectSse();
      else this.connectSse();
    };
    document.getElementById("selSseInterval").onchange = () => {
      if (this.state.sseActive) this.connectSse();
    };
    document.getElementById("btnRefreshAll").onclick = async () => {
      const btn = document.getElementById("btnRefreshAll");
      btn.disabled = true;
      btn.textContent = "↻ Baixando...";
      try {
        const period = document.getElementById("selRefreshPeriod").value;
        const include_intraday = document.getElementById("chkIntraday").checked;
        const res = await this.api("/api/market/refresh", {
          method: "POST",
          body: JSON.stringify({ period, include_intraday, enrich_metadata: false }),
        });
        this.toast(`Atualizado: ${res.updated_quotes} ativos · ${res.daily_rows} barras diárias · ${res.intraday_rows || 0} intraday`);
        await this.updateLakehouseBadge();
        await window.MarketGrid?.loadSnapshot();
        await window.MarketCharts?.loadHistory(this.state.selectedTicker);
        await window.MarketCharts?.loadSelectionMetrics();
        await window.TraderOpsUI?.loadRegime();
        await window.TraderOpsUI?.loadDiagnosis(this.state.selectedTicker);
      } catch (err) {
        this.toast(`Erro na atualização: ${err.message}`, true);
      } finally {
        btn.disabled = false;
        btn.textContent = "↻ Atualizar Mercado";
      }
    };

    this.setupCommandPalette();
    await window.PortfolioUI?.loadPortfolios();
    await window.MarketGrid?.init();
    await window.MarketCharts?.init();
    await window.ScreenerQuantUI?.init();
    await window.MacroAiUI?.init();
    await window.TraderOpsUI?.init();
    window.WorkstationUI?.init();
    await this.updateLakehouseBadge();
    this.connectSse();
  },
};

document.addEventListener("DOMContentLoaded", () => window.EcoApp.init());
