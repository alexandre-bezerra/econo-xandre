window.MacroAiUI = {
  macroChart: null,
  presetsLoaded: false,
  bcbCatalog: {},
  sidraCatalog: {},
  lastExportUrl: "",

  async loadMacroCatalog() {
    if (this.presetsLoaded) return;
    try {
      const data = await window.EcoApp.api("/api/core/presets");
      this.bcbCatalog = data.presets || {};
      this.sidraCatalog = data.sidra_presets || {};

      // Group BCB presets by category into <optgroup>
      const byCat = {};
      Object.entries(this.bcbCatalog).forEach(([key, meta]) => {
        const cat = meta.category || "Outros";
        if (!byCat[cat]) byCat[cat] = [];
        byCat[cat].push({ key, ...meta });
      });

      const buildOptions = (includeBlank = false) => {
        let html = includeBlank ? `<option value="">+ Comparar 2ª Série (Opcional)</option>` : "";
        Object.entries(byCat).forEach(([cat, items]) => {
          html += `<optgroup label="${cat}">` +
            items.map((it) => `<option value="${it.code}">${it.code} — ${it.name}</option>`).join("") +
            `</optgroup>`;
        });
        return html;
      };

      const selBcb = document.getElementById("selBcbCode");
      const selCmp = document.getElementById("selBcbCompare");
      selBcb.innerHTML = buildOptions(false);
      selCmp.innerHTML = buildOptions(true);
      selBcb.value = "432"; // Default: Selic Meta

      // Populate IBGE SIDRA presets
      const selSidra = document.getElementById("selSidraPreset");
      selSidra.innerHTML = Object.entries(this.sidraCatalog)
        .map(([k, m]) => `<option value="${k}">${m.name}</option>`)
        .join("");

      this.presetsLoaded = true;
    } catch (_) {}
  },

  async loadMacroTab() {
    await this.loadMacroCatalog();
    await this.loadAlerts();
    this.loadMacroSummary();
    if (!this.macroChart) {
      await this.fetchMacro(false);
    } else {
      setTimeout(() => this.macroChart?.resize(), 60);
    }
  },

  async loadMacroSummary() {
    try {
      const s = await window.EcoApp.api("/api/core/macro-summary");
      const kpis = [
        { label: "Selic Meta (BCB 432)", val: s.selic_meta != null ? `${s.selic_meta.toFixed(2)}% a.a.` : "—", sub: s.real_rate_date || "" },
        { label: "IPCA 12m (BCB 13522)", val: s.ipca_12m != null ? `${s.ipca_12m.toFixed(2)}%` : "—", sub: s.real_rate_date || "" },
        { label: "Juro Real Ex-Post (Fisher)", val: s.real_rate_expost != null ? `${s.real_rate_expost.toFixed(2)}% a.a.` : "—", cls: (s.real_rate_expost || 0) >= 5 ? "up" : "", sub: "Selic deflacionada pelo IPCA 12m" },
        { label: "Dólar PTAX Venda (BCB 1)", val: s.ptax_usd != null ? `R$ ${s.ptax_usd.toFixed(4)}` : "—", sub: s.ptax_date || "" },
      ];
      document.getElementById("macroSummaryStrip").innerHTML = kpis.map((k) =>
        `<div class="kpi-card"><div class="kpi-label">${k.label}</div><div class="kpi-value ${k.cls || ""}">${k.val}</div><div class="kpi-sub">${k.sub || ""}</div></div>`
      ).join("");
    } catch (_) {}
  },

  setDateRange(rangeKey) {
    const end = new Date();
    const start = new Date(end);
    if (rangeKey === "1y") start.setFullYear(end.getFullYear() - 1);
    else if (rangeKey === "3y") start.setFullYear(end.getFullYear() - 3);
    else if (rangeKey === "5y") start.setFullYear(end.getFullYear() - 5);
    else if (rangeKey === "10y") start.setFullYear(end.getFullYear() - 10);
    else start.setFullYear(end.getFullYear() - 20);

    document.getElementById("bcbStart").value = start.toISOString().slice(0, 10);
    document.getElementById("bcbEnd").value = "";
    const sidraPeriods = { "1y": "last 12", "3y": "last 36", "5y": "last 60", "10y": "last 120", "max": "last 180" };
    document.getElementById("inpSidraPeriod").value = sidraPeriods[rangeKey] || "last 60";
    this.fetchMacro(false);
  },

  renderSeriesKpis(stats, unit = "") {
    if (!stats || !stats.count) {
      document.getElementById("macroSeriesKpis").innerHTML = `<div class="muted">Sem pontos retornados para a janela selecionada.</div>`;
      return;
    }
    const u = unit ? ` ${unit}` : "";
    const dCls = (stats.delta || 0) >= 0 ? "up" : "down";
    const pCls = (stats.period_diff || 0) >= 0 ? "up" : "down";
    const kpis = [
      { label: "Último Valor", val: `${window.EcoApp.fmtNum(stats.latest_value)}${u}`, sub: stats.latest_date },
      { label: "Var. vs Anterior", val: stats.delta != null ? `${stats.delta >= 0 ? "+" : ""}${window.EcoApp.fmtNum(stats.delta)}${u}` : "—", cls: dCls },
      { label: "Mínimo na Janela", val: `${window.EcoApp.fmtNum(stats.min_value)}${u}`, sub: stats.min_date },
      { label: "Máximo na Janela", val: `${window.EcoApp.fmtNum(stats.max_value)}${u}`, sub: stats.max_date },
      { label: "Média do Período", val: `${window.EcoApp.fmtNum(stats.mean_value)}${u}` },
      { label: "Variação na Janela", val: `${stats.period_diff >= 0 ? "+" : ""}${window.EcoApp.fmtNum(stats.period_diff)}${u}`, cls: pCls, sub: stats.period_pct != null ? `${window.EcoApp.fmtPct(stats.period_pct)}` : "" },
      { label: "Observações", val: `${stats.count}`, sub: `${stats.start_date} → ${stats.end_date}` },
    ];
    document.getElementById("macroSeriesKpis").innerHTML = kpis.map((k) =>
      `<div class="kpi-card"><div class="kpi-label">${k.label}</div><div class="kpi-value ${k.cls || ""}">${k.val}</div><div class="kpi-sub">${k.sub || ""}</div></div>`
    ).join("");
  },

  renderDataTable(points, extraName = null, extraMap = null) {
    const hdr = document.getElementById("macroTblExtraHdr");
    hdr.style.display = extraName ? "" : "none";
    if (extraName) hdr.textContent = extraName.slice(0, 14);

    const rev = [...(points || [])].reverse().slice(0, 120);
    document.getElementById("macroDataTbody").innerHTML = rev.map((p) => {
      const extraTd = extraName ? `<td class="mono muted">${extraMap && extraMap[p.date] != null ? window.EcoApp.fmtNum(extraMap[p.date]) : "—"}</td>` : "";
      return `<tr><td class="left mono">${p.label || p.date}</td><td class="mono">${window.EcoApp.fmtNum(p.value)}</td>${extraTd}</tr>`;
    }).join("") || `<tr><td colspan="3" class="left muted">Sem dados.</td></tr>`;
  },

  ensureMacroChart() {
    const el = document.getElementById("macroChart");
    if (!this.macroChart) this.macroChart = window.echarts.init(el);
    this.macroChart.resize();
    return this.macroChart;
  },

  renderTrajectoryChart(primary, secondary = null) {
    const chart = this.ensureMacroChart();
    const styleSel = document.getElementById("selMacroChartStyle").value;
    const autoType = primary.chart_type || "line";
    const resolvedStyle = styleSel === "auto" ? autoType : styleSel;

    const makeSeries = (name, dataArr, color, yAxisIndex, style) => {
      const base = {
        name,
        data: dataArr,
        yAxisIndex,
        showSymbol: dataArr.length <= 36,
        symbolSize: 5,
      };
      if (style === "bar") {
        return { ...base, type: "bar", itemStyle: { color, borderRadius: [2, 2, 0, 0] } };
      }
      if (style === "step") {
        return { ...base, type: "line", step: "end", lineStyle: { color, width: 2.3 }, itemStyle: { color }, areaStyle: { color: "rgba(56,189,248,0.10)" } };
      }
      if (style === "area") {
        return { ...base, type: "line", smooth: false, lineStyle: { color, width: 2.2 }, itemStyle: { color }, areaStyle: { color: "rgba(16,185,129,0.18)" } };
      }
      return { ...base, type: "line", smooth: false, lineStyle: { color, width: 2.2 }, itemStyle: { color } };
    };

    const pPts = primary.points || [];
    const dates = pPts.map((p) => p.date);
    const pVals = pPts.map((p) => p.value);

    const series = [makeSeries(primary.series_name, pVals, "#38bdf8", 0, resolvedStyle)];
    const yAxes = [{
      type: "value",
      name: primary.unit || "",
      scale: true,
      nameTextStyle: { color: "#94a3b8", fontSize: 10 },
      axisLabel: { color: "#94a3b8", fontSize: 10 },
      splitLine: { lineStyle: { color: "#1e2d45" } },
    }];
    const legendNames = [primary.series_name];

    let extraMap = null;
    if (secondary && (secondary.points || []).length) {
      extraMap = {};
      secondary.points.forEach((p) => { extraMap[p.date] = p.value; });
      // Align secondary to primary dates (forward-fill last known value for daily/monthly mix)
      let lastKnown = null;
      const sDates = secondary.points.map((p) => p.date).sort();
      let sIdx = 0;
      const alignedSec = dates.map((d) => {
        while (sIdx < sDates.length && sDates[sIdx] <= d) {
          lastKnown = extraMap[sDates[sIdx]];
          sIdx++;
        }
        return lastKnown;
      });
      yAxes.push({
        type: "value",
        name: secondary.unit || "",
        scale: true,
        nameTextStyle: { color: "#f59e0b", fontSize: 10 },
        axisLabel: { color: "#f59e0b", fontSize: 10 },
        splitLine: { show: false },
      });
      series.push(makeSeries(secondary.series_name, alignedSec, "#f59e0b", 1, "line"));
      legendNames.push(secondary.series_name);
    }

    chart.setOption({
      backgroundColor: "transparent",
      tooltip: { trigger: "axis" },
      legend: { data: legendNames, textStyle: { color: "#cbd5e1", fontSize: 11 }, top: 4 },
      grid: { top: 38, right: secondary ? 58 : 20, bottom: 56, left: 56 },
      dataZoom: [
        { type: "inside" },
        { type: "slider", height: 20, bottom: 8, borderColor: "#1e2d45", fillerColor: "rgba(56,189,248,0.18)", textStyle: { color: "#94a3b8" } },
      ],
      xAxis: { type: "category", data: dates, axisLabel: { color: "#94a3b8", fontSize: 10 } },
      yAxis: yAxes,
      series,
    }, true);

    this.renderSeriesKpis(primary.stats, primary.unit);
    this.renderDataTable(pPts, secondary ? secondary.series_name : null, extraMap);
  },

  async fetchRealInterest() {
    const start = document.getElementById("bcbStart").value || "2018-01-01";
    const end = document.getElementById("bcbEnd").value;
    const qs = new URLSearchParams({ start_date: start });
    if (end) qs.set("end_date", end);
    document.getElementById("macroSourceBadge").textContent = "Carregando Juro Real...";
    const res = await window.EcoApp.api(`/api/core/real-interest?${qs.toString()}`);
    const pts = res.points || [];
    const chart = this.ensureMacroChart();
    chart.setOption({
      backgroundColor: "transparent",
      tooltip: { trigger: "axis" },
      legend: { data: ["Selic Meta (% a.a.)", "IPCA 12m (%)", "Juro Real Ex-Post (% a.a.)"], textStyle: { color: "#cbd5e1", fontSize: 11 }, top: 4 },
      grid: { top: 38, right: 20, bottom: 56, left: 52 },
      dataZoom: [
        { type: "inside" },
        { type: "slider", height: 20, bottom: 8, borderColor: "#1e2d45", fillerColor: "rgba(16,185,129,0.2)", textStyle: { color: "#94a3b8" } },
      ],
      xAxis: { type: "category", data: pts.map((p) => p.date), axisLabel: { color: "#94a3b8", fontSize: 10 } },
      yAxis: { type: "value", name: "% a.a.", axisLabel: { color: "#94a3b8", fontSize: 10 }, splitLine: { lineStyle: { color: "#1e2d45" } } },
      series: [
        { name: "Selic Meta (% a.a.)", type: "line", step: "end", data: pts.map((p) => p.selic), showSymbol: false, lineStyle: { color: "#38bdf8", width: 2 } },
        { name: "IPCA 12m (%)", type: "line", data: pts.map((p) => p.ipca_12m), showSymbol: false, lineStyle: { color: "#ef4444", width: 1.8, type: "dashed" } },
        { name: "Juro Real Ex-Post (% a.a.)", type: "line", data: pts.map((p) => p.real_rate), showSymbol: false, lineStyle: { color: "#10b981", width: 2.5 }, areaStyle: { color: "rgba(16,185,129,0.16)" } },
      ],
    }, true);
    document.getElementById("macroSourceBadge").textContent = `BCB 432 × 13522 · ${pts.length} meses`;
    this.renderSeriesKpis(res.stats, "% a.a.");
    const tablePts = pts.map((p) => ({ date: p.date, value: p.real_rate }));
    const selicMap = Object.fromEntries(pts.map((p) => [p.date, p.selic]));
    this.renderDataTable(tablePts, "Selic %", selicMap);
    this.lastExportUrl = `/api/core/bcb/432?start_date=${start}&export=csv`;
  },

  async fetchMacro(forceRefresh = false) {
    const mode = document.getElementById("macroSourceMode").value;
    const transform = document.getElementById("selMacroTransform").value;
    const badge = document.getElementById("macroSourceBadge");
    badge.textContent = "Consultando API...";

    try {
      if (mode === "bcb") {
        const customCode = document.getElementById("inpCustomBcb").value.trim();
        const code = customCode || document.getElementById("selBcbCode").value || "432";
        const cmpCode = document.getElementById("selBcbCompare").value;
        const start = document.getElementById("bcbStart").value || "2020-01-01";
        const end = document.getElementById("bcbEnd").value;

        const buildQs = (c, tr) => {
          const qs = new URLSearchParams({ start_date: start, transform: tr, force_refresh: String(forceRefresh) });
          if (end) qs.set("end_date", end);
          return `/api/core/bcb/${c}?${qs.toString()}`;
        };

        const primaryUrl = buildQs(code, transform);
        this.lastExportUrl = `${primaryUrl}&export=csv`;
        const primary = await window.EcoApp.api(primaryUrl);
        let secondary = null;
        if (cmpCode && cmpCode !== code) {
          secondary = await window.EcoApp.api(buildQs(cmpCode, "raw"));
        }
        badge.textContent = `BCB SGS ${code} · ${primary.points?.length || 0} pts ${primary.cached ? "(cache)" : "(ao vivo)"}`;
        this.renderTrajectoryChart(primary, secondary);
      } else {
        const customT = document.getElementById("inpSidraCustomTable").value.trim();
        const customV = document.getElementById("inpSidraCustomVar").value.trim();
        const customC = document.getElementById("inpSidraCustomCls").value.trim();
        const period = document.getElementById("inpSidraPeriod").value.trim() || "last 60";
        const qs = new URLSearchParams({ period, transform });
        if (customT && customV) {
          qs.set("table_code", customT);
          qs.set("variable", customV);
          if (customC) qs.set("classification", customC);
        } else {
          qs.set("preset", document.getElementById("selSidraPreset").value);
        }
        const url = `/api/core/ibge/sidra?${qs.toString()}`;
        this.lastExportUrl = `${url}&export=csv`;
        const primary = await window.EcoApp.api(url);
        badge.textContent = `IBGE SIDRA t/${primary.table} · ${primary.points?.length || 0} pts`;
        this.renderTrajectoryChart(primary, null);
      }
    } catch (err) {
      badge.textContent = "Erro";
      window.EcoApp.toast(`Erro Macro Core: ${err.message}`, true);
    }
  },

  handleQuickShortcut(key) {
    document.getElementById("inpCustomBcb").value = "";
    document.getElementById("selBcbCompare").value = "";
    document.getElementById("selMacroTransform").value = "raw";
    document.getElementById("selMacroChartStyle").value = "auto";

    if (key === "real_interest") {
      document.getElementById("bcbStart").value = "2018-01-01";
      this.fetchRealInterest();
      return;
    }
    const sidraMap = { pnad: "pnad_desemprego", pib_q: "pib_trimestral_indice" };
    if (sidraMap[key]) {
      document.getElementById("macroSourceMode").value = "sidra";
      this.toggleSourceControls();
      document.getElementById("selSidraPreset").value = sidraMap[key];
      document.getElementById("inpSidraCustomTable").value = "";
      this.fetchMacro(false);
      return;
    }
    const bcbMap = {
      selic: "432",
      ipca12: "13522",
      ptax: "1",
      ibcbr: "24363",
      desoc_bcb: "24369",
      endiv: "29037",
      primario: "5793",
      divida: "13762",
    };
    document.getElementById("macroSourceMode").value = "bcb";
    this.toggleSourceControls();
    if (bcbMap[key]) document.getElementById("selBcbCode").value = bcbMap[key];
    this.fetchMacro(false);
  },

  toggleSourceControls() {
    const isBcb = document.getElementById("macroSourceMode").value === "bcb";
    document.getElementById("bcbControls").style.display = isBcb ? "flex" : "none";
    document.getElementById("sidraControls").style.display = isBcb ? "none" : "flex";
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
    const on = (id, ev, fn) => {
      const el = document.getElementById(id);
      if (el) el[ev] = fn;
    };
    await this.loadMacroCatalog();
    on("macroSourceMode", "onchange", () => this.toggleSourceControls());
    on("btnFetchMacro", "onclick", () => this.fetchMacro(false));
    on("btnForceMacro", "onclick", () => this.fetchMacro(true));
    on("btnExportMacroCsv", "onclick", () => {
      if (this.lastExportUrl) window.location.href = this.lastExportUrl;
    });
    on("selBcbCode", "onchange", () => {
      const customEl = document.getElementById("inpCustomBcb");
      if (customEl) customEl.value = "";
      this.fetchMacro(false);
    });
    on("selBcbCompare", "onchange", () => this.fetchMacro(false));
    on("selSidraPreset", "onchange", () => {
      const tEl = document.getElementById("inpSidraCustomTable");
      if (tEl) tEl.value = "";
      this.fetchMacro(false);
    });
    on("selMacroTransform", "onchange", () => this.fetchMacro(false));
    on("selMacroChartStyle", "onchange", () => this.fetchMacro(false));

    document.querySelectorAll("[data-macro-range]").forEach((btn) => {
      btn.onclick = () => this.setDateRange(btn.dataset.macroRange);
    });
    document.querySelectorAll("[data-macro-quick]").forEach((btn) => {
      btn.onclick = () => this.handleQuickShortcut(btn.dataset.macroQuick);
    });

    on("btnCalcNpv", "onclick", () => this.calcNpv());
    on("btnAddAlert", "onclick", async () => {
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
    });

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
