window.MacroAiUI = {
  macroChart: null,

  async fetchBcb() {
    const code = document.getElementById("selBcbCode").value;
    const start = document.getElementById("bcbStart").value;
    const res = await window.EcoApp.api(`/api/core/bcb/${code}?start_date=${start}`);
    this.renderMacroSeries(res.series_name || `BCB ${code}`, res.points || []);
  },

  async fetchSidra() {
    const res = await window.EcoApp.api("/api/core/ibge/sidra?table_code=1737&variable=63&period=last%2036");
    this.renderMacroSeries("IBGE SIDRA · IPCA Mensal (%)", res.points || []);
  },

  renderMacroSeries(title, points) {
    const el = document.getElementById("macroChart");
    if (!this.macroChart) this.macroChart = window.echarts.init(el);
    this.macroChart.setOption({
      backgroundColor: "transparent",
      title: { text: title, textStyle: { color: "#cbd5e1", fontSize: 12 }, left: 10, top: 4 },
      tooltip: { trigger: "axis" },
      grid: { top: 34, right: 16, bottom: 26, left: 48 },
      xAxis: { type: "category", data: points.map((p) => p.date), axisLabel: { color: "#64748b", fontSize: 10 } },
      yAxis: { type: "value", scale: true, axisLabel: { color: "#64748b", fontSize: 10 }, splitLine: { lineStyle: { color: "#1e2d45" } } },
      series: [{ type: "line", data: points.map((p) => p.value), showSymbol: false, lineStyle: { color: "#38bdf8", width: 2 }, areaStyle: { color: "rgba(56,189,248,0.14)" } }],
    });
  },

  async calcNpv() {
    const cfs = document.getElementById("npvCashflows").value.split(",").map((x) => parseFloat(x.trim())).filter((x) => !Number.isNaN(x));
    const discount_rate = parseFloat(document.getElementById("npvRate").value || "0.12");
    try {
      const res = await window.EcoApp.api("/api/core/npv-irr", {
        method: "POST",
        body: JSON.stringify({ cashflows: cfs, discount_rate }),
      });
      document.getElementById("npvResult").innerHTML = [
        { label: "VPL (NPV)", val: window.EcoApp.fmtNum(res.npv), cls: res.npv >= 0 ? "up" : "down" },
        { label: "TIR (IRR)", val: res.irr_pct != null ? `${res.irr_pct}%` : "—" },
        { label: "Payback Simples", val: res.payback ?? "—" },
        { label: "Payback Desc.", val: res.discounted_payback ?? "—" },
        { label: "Índice Lucrat.", val: res.profitability_index ?? "—" },
      ].map((k) => `<div class="kpi-card"><div class="kpi-label">${k.label}</div><div class="kpi-value ${k.cls || ""}">${k.val}</div></div>`).join("");
    } catch (err) {
      window.EcoApp.toast(err.message, true);
    }
  },

  async loadAlerts() {
    const data = await window.EcoApp.api("/api/market/alerts");
    const box = document.getElementById("alertsList");
    const rows = (data.alerts || []).map((a) =>
      `<div style="display:flex;justify-content:space-between;align-items:center;padding:4px 6px;border-bottom:1px solid #1e2d45;">
        <span class="mono"><b>${a.ticker}</b> ${a.metric} ${a.operator} ${a.threshold} <span class="muted">${a.label || ""}</span></span>
        <button class="btn btn-danger btn-sm" onclick="window.MacroAiUI.deleteAlert(${a.id})">✕</button>
      </div>`
    ).join("");
    const evs = (data.events || []).slice(0, 5).map((e) =>
      `<div class="muted" style="font-size:11px;padding:3px 6px;">${e.message}</div>`
    ).join("");
    box.innerHTML = (rows || '<div class="muted">Nenhum alerta cadastrado.</div>') + (evs ? `<div style="margin-top:6px;border-top:1px solid #334a6e;padding-top:4px;">${evs}</div>` : "");
  },

  async deleteAlert(id) {
    await window.EcoApp.api(`/api/market/alerts/${id}`, { method: "DELETE" });
    await this.loadAlerts();
  },

  appendChat(text, isUser = false) {
    const log = document.getElementById("aiChatLog");
    const div = document.createElement("div");
    div.className = `ai-msg ${isUser ? "user" : ""}`;
    div.textContent = text;
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
  },

  async loadNotes(q = "") {
    const data = await window.EcoApp.api(`/api/ai/notes?q=${encodeURIComponent(q)}`);
    document.getElementById("notesList").innerHTML = (data.items || []).map((n) =>
      `<div class="ai-msg">
        <div style="display:flex;justify-content:space-between;">
          <strong>${n.ticker ? `[${n.ticker}] ` : ""}${n.title}</strong>
          <button class="btn btn-danger btn-sm" onclick="window.MacroAiUI.deleteNote(${n.id})">✕</button>
        </div>
        <div class="muted" style="margin-top:4px;">${n.content}</div>
      </div>`
    ).join("") || '<div class="muted">Sem notas encontradas.</div>';
  },

  async deleteNote(id) {
    await window.EcoApp.api(`/api/ai/notes/${id}`, { method: "DELETE" });
    await this.loadNotes(document.getElementById("noteSearch").value);
  },

  async init() {
    document.getElementById("btnFetchBcb").onclick = () => this.fetchBcb();
    document.getElementById("btnExportBcbCsv").onclick = () => {
      const code = document.getElementById("selBcbCode").value;
      const start = document.getElementById("bcbStart").value;
      window.location.href = `/api/core/bcb/${code}?start_date=${start}&export=csv`;
    };
    document.getElementById("btnFetchSidra").onclick = () => this.fetchSidra();
    document.getElementById("btnCalcNpv").onclick = () => this.calcNpv();
    document.getElementById("btnAddAlert").onclick = async () => {
      await window.EcoApp.api("/api/market/alerts", {
        method: "POST",
        body: JSON.stringify({
          ticker: document.getElementById("alTicker").value.trim().toUpperCase(),
          metric: document.getElementById("alMetric").value,
          operator: document.getElementById("alOp").value,
          threshold: parseFloat(document.getElementById("alThresh").value),
          label: document.getElementById("alLabel").value.trim(),
        }),
      });
      window.EcoApp.toast("Alerta local criado!");
      await this.loadAlerts();
    };

    // AI Drawer
    document.getElementById("btnOpenAi").onclick = async () => {
      document.getElementById("aiDrawer").classList.add("open");
      const st = await window.EcoApp.api("/api/ai/status");
      document.getElementById("aiEngineStatus").textContent = st.ollama_online
        ? `Ollama Local Online (${st.models.join(", ") || st.default_model})`
        : "Engine Determinística CPU (Ollama opcional offline)";
      await this.loadNotes();
    };
    document.getElementById("btnCloseAi").onclick = () => document.getElementById("aiDrawer").classList.remove("open");
    document.getElementById("btnAiBriefing").onclick = async () => {
      const pid = document.getElementById("selPortDetail").value || "";
      const res = await window.EcoApp.api(`/api/ai/briefing${pid ? `?portfolio_id=${pid}` : ""}`);
      this.appendChat(res.markdown, false);
    };
    document.getElementById("btnSendAi").onclick = async () => {
      const inp = document.getElementById("aiQuestion");
      const q = inp.value.trim();
      if (!q) return;
      inp.value = "";
      this.appendChat(q, true);
      const pid = document.getElementById("selPortDetail").value;
      const res = await window.EcoApp.api("/api/ai/ask", {
        method: "POST",
        body: JSON.stringify({ question: q, portfolio_id: pid ? parseInt(pid, 10) : null, use_ollama: true }),
      });
      this.appendChat(`[${res.engine}]\n${res.answer}`, false);
    };
    document.getElementById("btnSaveNote").onclick = async () => {
      const title = document.getElementById("noteTitle").value.trim();
      const content = document.getElementById("noteContent").value.trim();
      if (!title || !content) return;
      await window.EcoApp.api("/api/ai/notes", {
        method: "POST",
        body: JSON.stringify({
          ticker: document.getElementById("noteTicker").value.trim() || null,
          title,
          content,
        }),
      });
      document.getElementById("noteTitle").value = "";
      document.getElementById("noteContent").value = "";
      await this.loadNotes();
    };
    document.getElementById("noteSearch").oninput = (e) => this.loadNotes(e.target.value);
    document.getElementById("btnRefreshNotes").onclick = () => this.loadNotes(document.getElementById("noteSearch").value);
    window.addEventListener("resize", () => this.macroChart?.resize());
  },
};
