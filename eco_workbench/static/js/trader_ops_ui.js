window.TraderOpsUI = {
  rrgChart: null,
  lastSizing: null,

  initModeToggle() {
    const saved = localStorage.getItem("eco_ui_mode") || "apprentice";
    const apply = (mode) => {
      document.body.classList.toggle("mode-apprentice", mode === "apprentice");
      const btn = document.getElementById("btnModeToggle");
      if (btn) btn.textContent = mode === "apprentice" ? "🎓 Modo: Aprendiz" : "⚡ Modo: Mesa Sênior";
      localStorage.setItem("eco_ui_mode", mode);
    };
    apply(saved);
    document.getElementById("btnModeToggle").onclick = () => {
      const cur = localStorage.getItem("eco_ui_mode") || "apprentice";
      apply(cur === "apprentice" ? "senior" : "apprentice");
    };
  },

  initPlaybook() {
    const todayKey = `eco_playbook_${new Date().toISOString().slice(0, 10)}`;
    const state = JSON.parse(localStorage.getItem(todayKey) || "{}");
    const steps = document.querySelectorAll("#playbookStrip .playbook-step");

    const updateProgress = () => {
      const done = Object.values(state).filter(Boolean).length;
      const el = document.getElementById("playbookProgress");
      if (el) el.textContent = `${done}/${steps.length}`;
    };

    steps.forEach((lbl) => {
      const id = lbl.dataset.step;
      const chk = lbl.querySelector("input[type=checkbox]");
      chk.checked = !!state[id];
      lbl.classList.toggle("done", chk.checked);
      chk.onchange = () => {
        state[id] = chk.checked;
        lbl.classList.toggle("done", chk.checked);
        localStorage.setItem(todayKey, JSON.stringify(state));
        updateProgress();
      };
    });
    updateProgress();
  },

  async loadRegime() {
    try {
      const r = await window.EcoApp.api("/api/market/regime");
      const pill = document.getElementById("regimePill");
      pill.textContent = `${r.regime} (${r.score >= 0 ? "+" : ""}${r.score})`;
      pill.className = `regime-pill regime-${r.color || "blue"}`;
      document.getElementById("regimePosture").textContent = r.posture || "";

      const b = r.breadth || {};
      const chips = (r.barometers || [])
        .filter((x) => x.last_price != null)
        .map((x) => {
          const cls = (x.change_pct || 0) >= 0 ? "up" : "down";
          const sym = x.ticker.replace("^", "").replace("=X", "").replace("=F", "");
          return `<span class="pulse-chip"><span class="muted">${sym}</span><span>${window.EcoApp.fmtNum(x.last_price)}</span><span class="${cls}">${window.EcoApp.fmtPct(x.change_pct)}</span></span>`;
        });
      if (b.pct_above_sma200 != null) {
        const bCls = b.pct_above_sma200 >= 55 ? "up" : b.pct_above_sma200 <= 40 ? "down" : "";
        chips.push(`<span class="pulse-chip"><span class="muted">Breadth &gt;SMA200:</span><strong class="${bCls}">${b.pct_above_sma200}%</strong></span>`);
      }
      document.getElementById("pulseItems").innerHTML = chips.join("");
    } catch (_) {}
  },

  async loadDiagnosis(ticker) {
    if (!ticker) return;
    document.getElementById("szTicker").value = ticker;
    document.getElementById("jTicker").value = ticker;
    try {
      const d = await window.EcoApp.api(`/api/market/diagnosis/${encodeURIComponent(ticker)}`);
      document.getElementById("diagHeadline").textContent = d.headline || ticker;
      const ul = document.getElementById("diagBullets");
      ul.innerHTML = (d.bullets || []).map((b) => `<li>${b}</li>`).join("") || `<li class="muted">Sem dados suficientes no DuckDB ainda.</li>`;
      // Pre-fill sizing placeholders with live price & 2x ATR stop
      if (d.available && d.metrics?.close) {
        document.getElementById("szEntry").placeholder = `Auto (${d.metrics.close.toFixed(2)})`;
        if (d.metrics.suggested_stop_2atr_long) {
          document.getElementById("szStop").placeholder = `2x ATR (${d.metrics.suggested_stop_2atr_long.toFixed(2)})`;
        }
      }
    } catch (_) {}
  },

  _buildSizingPayload() {
    const numOrNull = (id) => {
      const v = document.getElementById(id).value.trim();
      return v === "" ? null : parseFloat(v);
    };
    const fltPort = document.getElementById("fltPortfolio")?.value;
    return {
      ticker: document.getElementById("szTicker").value.trim().toUpperCase() || window.EcoApp.state.selectedTicker,
      direction: document.getElementById("szDir").value,
      capital: parseFloat(document.getElementById("szCapital").value || "100000"),
      risk_pct: parseFloat(document.getElementById("szRiskPct").value || "1.0"),
      entry_price: numOrNull("szEntry"),
      stop_price: numOrNull("szStop"),
      target_price: numOrNull("szTarget"),
      portfolio_id: fltPort ? parseInt(fltPort, 10) : null,
    };
  },

  async runSizing() {
    try {
      const payload = this._buildSizingPayload();
      const res = await window.EcoApp.api("/api/market/risk/position-size", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      this.lastSizing = res;

      const kpis = [
        { label: "Qtd Exata", val: `${res.shares} ações`, sub: `Lote B3: ${res.b3_round_lots}` },
        { label: "Valor Posição", val: `R$ ${window.EcoApp.fmtNum(res.position_value)}`, sub: `${res.position_weight_pct}% do capital` },
        { label: "Entrada / Stop", val: `${res.entry_price} / ${res.stop_price}`, sub: `Dist: ${res.stop_distance_pct}% (${res.stop_in_atr ?? "—"}x ATR)` },
        { label: "Alvo / R:R", val: `${res.target_price} (${res.rr_ratio}:1)`, cls: res.rr_ratio >= 2 ? "up" : "down" },
        { label: "Risco Máx (1R)", val: `R$ ${window.EcoApp.fmtNum(res.risk_amount)}`, cls: "down", sub: `${res.actual_risk_pct}% do capital` },
        { label: "Lucro Alvo", val: `R$ ${window.EcoApp.fmtNum(res.potential_profit)}`, cls: "up" },
      ];
      document.getElementById("sizingKpis").innerHTML = kpis.map((k) =>
        `<div class="kpi-card"><div class="kpi-label">${k.label}</div><div class="kpi-value ${k.cls || ""}">${k.val}</div><div class="kpi-sub">${k.sub || ""}</div></div>`
      ).join("");

      document.getElementById("sizingGuardrails").innerHTML = (res.guardrails || []).map((g) =>
        `<div class="guardrail guardrail-${g.severity}">${g.message}</div>`
      ).join("");
    } catch (err) {
      window.EcoApp.toast(err.message, true);
    }
  },

  async runMentorAudit() {
    try {
      const base = this._buildSizingPayload();
      const setup_name = document.getElementById("szSetup").value;
      document.getElementById("aiDrawer").classList.add("open");
      window.MacroAiUI.appendChat(`Auditar ideia: ${base.direction} ${base.ticker} (${setup_name})...`, true);
      const res = await window.EcoApp.api("/api/ai/mentor/audit", {
        method: "POST",
        body: JSON.stringify({ ...base, setup_name, thesis: "", use_ollama: true }),
      });
      window.MacroAiUI.appendChat(res.report, false);
      // Also render the calculated sizing KPIs on screen
      if (res.sizing) {
        this.lastSizing = res.sizing;
      }
    } catch (err) {
      window.EcoApp.toast(err.message, true);
    }
  },

  async sendPaperOrder() {
    try {
      if (!this.lastSizing) await this.runSizing();
      const s = this.lastSizing;
      if (!s || s.shares <= 0) return window.EcoApp.toast("Calcule um sizing válido antes de simular.", true);

      const paperPort = (window.EcoApp.state.portfolios || []).find((p) => p.portfolio_type === "paper");
      if (!paperPort) return window.EcoApp.toast("Crie uma carteira tipo 'Simulador (Paper)' na Aba 2 primeiro.", true);

      const today = new Date().toISOString().slice(0, 10);
      await window.EcoApp.api("/api/market/journal", {
        method: "POST",
        body: JSON.stringify({
          portfolio_id: paperPort.id,
          ticker: s.ticker,
          direction: s.direction,
          setup_name: document.getElementById("szSetup").value,
          entry_date: today,
          entry_price: s.entry_price,
          stop_price: s.stop_price,
          target_price: s.target_price,
          quantity: s.shares,
          fees: 0.0,
          discipline_tag: "SEGUIU_PLANO",
          thesis: `Ordem simulada via Calculadora R-Multiple (Risco ${s.actual_risk_pct}% | R:R ${s.rr_ratio}:1)`,
          also_record_paper_tx: true,
        }),
      });
      window.EcoApp.toast(`Ordem simulada enviada: ${s.direction} ${s.shares} ${s.ticker} @ ${s.entry_price} no ${paperPort.name}!`);
      await this.loadJournal();
    } catch (err) {
      window.EcoApp.toast(err.message, true);
    }
  },

  applyScreenerPreset(preset) {
    const clearIds = ["scrClass", "scrExchange", "scrMinRet21", "scrMaxRsi", "scrMinRsi", "scrMinRelVol", "scrMaxVol60", "scrSma200"];
    clearIds.forEach((id) => { document.getElementById(id).value = ""; });
    const exp = document.getElementById("presetExplain");

    if (preset === "pullback") {
      document.getElementById("scrSma200").value = "true";
      document.getElementById("scrMinRsi").value = "32";
      document.getElementById("scrMaxRsi").value = "52";
      document.getElementById("scrMaxVol60").value = "42";
      document.getElementById("scrSortBy").value = "ret_252d_pct";
      exp.textContent = "Busca líderes em tendência de alta (>SMA200) passando por respiro saudável (RSI 32–52).";
    } else if (preset === "breakout") {
      document.getElementById("scrMinRet21").value = "2";
      document.getElementById("scrMinRelVol").value = "1.4";
      document.getElementById("scrSma200").value = "true";
      document.getElementById("scrSortBy").value = "rel_volume";
      exp.textContent = "Momentum positivo com aceleração de volume institucional (>= 1,4x média 20d).";
    } else if (preset === "defensive") {
      document.getElementById("scrMaxVol60").value = "26";
      document.getElementById("scrSma200").value = "true";
      document.getElementById("scrSortBy").value = "vol_60d_pct";
      exp.textContent = "Ativos resilientes de baixa volatilidade anualizada (<= 26%) em tendência positiva.";
    } else if (preset === "overbought") {
      document.getElementById("scrMinRsi").value = "68";
      document.getElementById("scrSortBy").value = "rsi_14";
      exp.textContent = "Alerta de ativos esticados (RSI >= 68): evite perseguir compra; avalie proteger lucros.";
    } else {
      exp.textContent = "";
    }
    window.ScreenerQuantUI.runScreener();
  },

  async loadRrg() {
    const el = document.getElementById("rrgChart");
    if (!el || typeof window.echarts === "undefined") return;
    if (!this.rrgChart) this.rrgChart = window.echarts.init(el);

    const group_by = document.getElementById("rrgGroupBy").value || "sector";
    const res = await window.EcoApp.api(`/api/market/rrg?benchmark=%5EBVSP&group_by=${group_by}&trail_weeks=5`);
    const items = res.items || [];
    const quadColor = { LIDERANDO: "#22c55e", ENFRAQUECENDO: "#f59e0b", ATRASADO: "#ef4444", MELHORANDO: "#38bdf8" };

    const series = [];
    items.forEach((it) => {
      const col = quadColor[it.quadrant] || "#94a3b8";
      const pts = (it.trail || []).map((p) => [p.x, p.y]);
      series.push({
        name: it.label,
        type: "line",
        data: pts,
        symbol: "circle",
        symbolSize: (_val, params) => (params.dataIndex === pts.length - 1 ? 10 : 4),
        lineStyle: { color: col, width: 1.8, opacity: 0.8 },
        itemStyle: { color: col },
        endLabel: { show: true, formatter: it.label, color: "#e2e8f0", fontSize: 10 },
      });
    });

    this.rrgChart.setOption({
      backgroundColor: "transparent",
      tooltip: {
        trigger: "item",
        formatter: (p) => `<b>${p.seriesName}</b><br/>RS-Ratio: ${p.value[0]}<br/>RS-Momentum: ${p.value[1]}`,
      },
      grid: { top: 24, right: 65, bottom: 32, left: 48 },
      xAxis: {
        type: "value",
        name: "RS-Ratio",
        scale: true,
        axisLabel: { color: "#94a3b8", fontSize: 10 },
        splitLine: { lineStyle: { color: "#1e2d45" } },
      },
      yAxis: {
        type: "value",
        name: "RS-Mom",
        scale: true,
        axisLabel: { color: "#94a3b8", fontSize: 10 },
        splitLine: { lineStyle: { color: "#1e2d45" } },
      },
      series: [
        ...series,
        {
          type: "line",
          silent: true,
          markLine: {
            symbol: "none",
            lineStyle: { color: "#64748b", type: "dashed", width: 1.2 },
            data: [{ xAxis: 100 }, { yAxis: 100 }],
          },
          data: [],
        },
      ],
    }, true);
  },

  async loadJournal() {
    try {
      const data = await window.EcoApp.api("/api/market/journal");
      const s = data.summary || {};
      const kpis = [
        { label: "Trades Fechados", val: `${s.closed_trades ?? 0}`, sub: `Abertos: ${s.open_trades ?? 0}` },
        { label: "Taxa de Acerto", val: s.win_rate_pct != null ? `${s.win_rate_pct}%` : "—" },
        { label: "Payoff Médio", val: s.payoff_ratio != null ? `${s.payoff_ratio}:1` : "—", sub: "Ganho / Perda" },
        { label: "Profit Factor", val: s.profit_factor ?? "—", cls: (s.profit_factor || 0) >= 1.5 ? "up" : "" },
        { label: "Expectativa (E)", val: s.expectancy_brl != null ? `R$ ${window.EcoApp.fmtNum(s.expectancy_brl)}` : "—", cls: (s.expectancy_brl || 0) >= 0 ? "up" : "down" },
        { label: "R-Múltiplo Médio", val: s.avg_r_multiple != null ? `${s.avg_r_multiple}R` : "—", cls: (s.avg_r_multiple || 0) >= 0 ? "up" : "down" },
        { label: "P&L Realizado", val: `R$ ${window.EcoApp.fmtNum(s.total_pnl)}`, cls: (s.total_pnl || 0) >= 0 ? "up" : "down" },
      ];
      document.getElementById("journalKpis").innerHTML = kpis.map((k) =>
        `<div class="kpi-card"><div class="kpi-label">${k.label}</div><div class="kpi-value ${k.cls || ""}">${k.val}</div><div class="kpi-sub">${k.sub || ""}</div></div>`
      ).join("");

      const tbody = document.getElementById("journalTbody");
      tbody.innerHTML = (data.entries || []).map((e) => {
        const pnlCls = (e.pnl || 0) >= 0 ? "up" : "down";
        const discCls = e.discipline_tag === "SEGUIU_PLANO" ? "badge-live" : "badge-delayed";
        const closeBtn = e.status === "OPEN"
          ? `<button class="btn btn-blue btn-sm" onclick="window.TraderOpsUI.promptCloseJournal(${e.id}, '${e.ticker}')">Fechar</button>`
          : `<button class="btn btn-danger btn-sm" onclick="window.TraderOpsUI.deleteJournal(${e.id})">✕</button>`;
        return `<tr>
          <td class="left mono">${e.entry_date}</td>
          <td class="left mono"><strong>${e.ticker}</strong> <span class="muted">${e.direction}</span></td>
          <td class="left">${e.setup_name}</td>
          <td class="mono">${window.EcoApp.fmtNum(e.entry_price)}</td>
          <td class="mono muted">${window.EcoApp.fmtNum(e.stop_price)} / ${e.target_price ? window.EcoApp.fmtNum(e.target_price) : "—"}</td>
          <td class="mono">${e.exit_price ? window.EcoApp.fmtNum(e.exit_price) : '<span class="badge">ABERTO</span>'}</td>
          <td class="mono ${pnlCls}">${e.r_multiple != null ? `${e.r_multiple}R` : "—"}</td>
          <td class="mono muted">${e.mae_pct ?? "—"}% / ${e.mfe_pct ?? "—"}%</td>
          <td class="mono ${pnlCls}">${e.pnl != null ? window.EcoApp.fmtNum(e.pnl) : "—"}</td>
          <td class="left"><span class="badge ${discCls}">${e.discipline_tag}</span></td>
          <td>${closeBtn}</td>
        </tr>`;
      }).join("");

      const renderGroup = (elId, rows) => {
        document.getElementById(elId).innerHTML = (rows || []).map((r) =>
          `<tr>
            <td class="left">${r.name}</td>
            <td class="mono">${r.trades}</td>
            <td class="mono">${r.win_rate_pct}%</td>
            <td class="mono ${r.avg_r >= 0 ? "up" : "down"}">${r.avg_r}R</td>
            <td class="mono ${r.total_pnl >= 0 ? "up" : "down"}">${window.EcoApp.fmtNum(r.total_pnl)}</td>
          </tr>`
        ).join("") || `<tr><td colspan="5" class="left muted">Sem trades fechados.</td></tr>`;
      };
      renderGroup("journalBySetup", data.by_setup);
      renderGroup("journalByDisc", data.by_discipline);
    } catch (_) {}
  },

  async promptCloseJournal(id, ticker) {
    const pxStr = window.prompt(`Preço de saída para fechar ${ticker}:`);
    if (!pxStr) return;
    const exit_price = parseFloat(pxStr.replace(",", "."));
    if (Number.isNaN(exit_price) || exit_price <= 0) return;
    const post_mortem = window.prompt("Lição aprendida (post-mortem, opcional):") || "";
    await window.EcoApp.api(`/api/market/journal/${id}/close`, {
      method: "PATCH",
      body: JSON.stringify({
        exit_date: new Date().toISOString().slice(0, 10),
        exit_price,
        post_mortem,
      }),
    });
    window.EcoApp.toast(`Trade ${ticker} encerrado no Diário!`);
    await this.loadJournal();
  },

  async deleteJournal(id) {
    await window.EcoApp.api(`/api/market/journal/${id}`, { method: "DELETE" });
    await this.loadJournal();
  },

  async init() {
    this.initModeToggle();
    this.initPlaybook();
    const today = new Date().toISOString().slice(0, 10);
    const jd = document.getElementById("jEntryDate");
    if (jd && !jd.value) jd.value = today;

    document.getElementById("btnCalcSizing").onclick = () => this.runSizing();
    document.getElementById("btnMentorAudit").onclick = () => this.runMentorAudit();
    document.getElementById("btnSendPaperOrder").onclick = () => this.sendPaperOrder();
    document.getElementById("btnLoadRrg").onclick = () => this.loadRrg();
    document.getElementById("rrgGroupBy").onchange = () => this.loadRrg();
    document.getElementById("btnRefreshJournal").onclick = () => this.loadJournal();

    document.querySelectorAll(".preset-chip[data-preset]").forEach((btn) => {
      btn.onclick = () => this.applyScreenerPreset(btn.dataset.preset);
    });

    document.getElementById("btnAddJournal").onclick = async () => {
      try {
        await window.EcoApp.api("/api/market/journal", {
          method: "POST",
          body: JSON.stringify({
            ticker: document.getElementById("jTicker").value.trim().toUpperCase(),
            direction: document.getElementById("jDir").value,
            setup_name: document.getElementById("jSetup").value,
            entry_date: document.getElementById("jEntryDate").value || today,
            entry_price: parseFloat(document.getElementById("jEntryPx").value),
            stop_price: parseFloat(document.getElementById("jStopPx").value),
            target_price: document.getElementById("jTargetPx").value ? parseFloat(document.getElementById("jTargetPx").value) : null,
            quantity: parseFloat(document.getElementById("jQty").value || "100"),
            discipline_tag: document.getElementById("jDisc").value,
            thesis: document.getElementById("jThesis").value.trim(),
          }),
        });
        window.EcoApp.toast("Trade registrado no Diário!");
        await this.loadJournal();
      } catch (err) {
        window.EcoApp.toast(err.message, true);
      }
    };

    window.addEventListener("resize", () => this.rrgChart?.resize());
    await this.loadRegime();
    await this.loadDiagnosis(window.EcoApp.state.selectedTicker);
  },
};
