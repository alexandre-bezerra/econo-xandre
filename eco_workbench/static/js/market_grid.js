window.MarketGrid = {
  sparklineSvg(values, isUp) {
    if (!values || values.length < 2) return '<span class="muted">—</span>';
    const w = 78, h = 22;
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;
    const pts = values.map((v, i) => {
      const x = (i / (values.length - 1)) * w;
      const y = h - 2 - ((v - min) / span) * (h - 4);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(" ");
    const color = isUp ? "#22c55e" : "#ef4444";
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><polyline fill="none" stroke="${color}" stroke-width="1.5" points="${pts}"/></svg>`;
  },

  populateSelect(id, values, defaultLabel) {
    const sel = document.getElementById(id);
    const prev = sel.value;
    sel.innerHTML = `<option value="">${defaultLabel}</option>` +
      values.map((v) => `<option value="${v}">${v}</option>`).join("");
    if (values.includes(prev)) sel.value = prev;
  },

  buildFilterQuery() {
    const qs = new URLSearchParams();
    const map = {
      portfolio_id: "fltPortfolio",
      sector: "fltSector",
      segment: "fltSegment",
      exchange: "fltExchange",
      asset_class: "fltClass",
      q: "fltSearch",
    };
    Object.entries(map).forEach(([k, elId]) => {
      const val = document.getElementById(elId)?.value;
      if (val) qs.set(k, val);
    });
    return qs;
  },

  async loadSnapshot() {
    const qs = this.buildFilterQuery();
    const data = await window.EcoApp.api(`/api/market/snapshot?${qs.toString()}`);
    window.EcoApp.state.snapshot = data.items || [];
    if (data.facets) {
      this.populateSelect("fltSector", data.facets.sectors, "Todos os Setores");
      this.populateSelect("fltSegment", data.facets.segments, "Todos os Segmentos");
      this.populateSelect("fltExchange", data.facets.exchanges, "Todas as Bolsas");
      this.populateSelect("fltClass", data.facets.asset_classes, "Todas as Classes");
    }
    this.renderTable();
    window.MarketCharts?.renderTreemap(window.EcoApp.state.snapshot);
  },

  applyDeltaRows(rows, flash = true) {
    const byTicker = new Map(window.EcoApp.state.snapshot.map((r) => [r.ticker, r]));
    const flashMap = {};
    rows.forEach((r) => {
      const old = byTicker.get(r.ticker);
      if (flash && old && old.last_price != null && r.last_price != null && old.last_price !== r.last_price) {
        flashMap[r.ticker] = r.last_price > old.last_price ? "flash-up" : "flash-down";
      }
      byTicker.set(r.ticker, r);
    });
    window.EcoApp.state.snapshot = Array.from(byTicker.values());
    this.renderTable(flashMap);
    window.MarketCharts?.renderTreemap(window.EcoApp.state.snapshot);
  },

  renderTable(flashMap = {}) {
    const { snapshot, sortCol, sortAsc, selectedTicker } = window.EcoApp.state;
    const sorted = [...snapshot].sort((a, b) => {
      const va = a[sortCol];
      const vb = b[sortCol];
      if (va == null && vb == null) return 0;
      if (va == null) return 1;
      if (vb == null) return -1;
      if (typeof va === "string") return sortAsc ? va.localeCompare(vb) : vb.localeCompare(va);
      return sortAsc ? va - vb : vb - va;
    });

    document.getElementById("gridCount").textContent = String(sorted.length);
    const tbody = document.getElementById("marketTbody");
    tbody.innerHTML = sorted.map((r) => {
      const chgCls = (r.change_pct || 0) >= 0 ? "up" : "down";
      const gapCls = (r.gap_pct || 0) >= 0 ? "up" : "down";
      const rsiCls = r.rsi_14 != null ? (r.rsi_14 <= 32 ? "up" : r.rsi_14 >= 68 ? "down" : "") : "";
      const stCls = r.market_state === "REGULAR" ? "badge-live" : r.market_state === "DELAYED" ? "badge-delayed" : "badge-closed";
      const selCls = r.ticker === selectedTicker ? "selected" : "";
      const flCls = flashMap[r.ticker] || "";
      const isUpSpark = r.sparkline && r.sparkline.length >= 2 ? r.sparkline[r.sparkline.length - 1] >= r.sparkline[0] : true;

      return `<tr class="${selCls} ${flCls}" data-ticker="${r.ticker}">
        <td class="left"><strong class="mono">${r.ticker}</strong><div class="muted" style="font-size:10px;max-width:130px;overflow:hidden;text-overflow:ellipsis;">${r.name || ""}</div></td>
        <td class="left"><span>${r.sector}</span><div class="muted" style="font-size:10px;">${r.segment}</div></td>
        <td class="mono">${window.EcoApp.fmtNum(r.last_price)}</td>
        <td class="mono ${chgCls}">${window.EcoApp.fmtPct(r.change_pct)}</td>
        <td class="mono ${gapCls}">${window.EcoApp.fmtPct(r.gap_pct)}</td>
        <td class="mono">${r.intraday_range_pct != null ? `${r.intraday_range_pct.toFixed(2)}%` : "—"}</td>
        <td class="mono">${r.rel_volume != null ? `${r.rel_volume.toFixed(2)}x` : "—"}</td>
        <td class="mono ${rsiCls}">${r.rsi_14 != null ? r.rsi_14.toFixed(1) : "—"}</td>
        <td>${this.sparklineSvg(r.sparkline, isUpSpark)}</td>
        <td class="left"><span class="badge ${stCls}">${r.market_state}</span></td>
      </tr>`;
    }).join("");

    tbody.querySelectorAll("tr").forEach((tr) => {
      tr.onclick = () => this.selectTicker(tr.dataset.ticker);
    });
  },

  selectTicker(ticker) {
    window.EcoApp.state.selectedTicker = ticker;
    const item = window.EcoApp.state.snapshot.find((r) => r.ticker === ticker);
    if (item) {
      document.getElementById("inpOverrideSector").value = item.custom_sector || item.sector || "";
      document.getElementById("inpOverrideSegment").value = item.custom_segment || item.segment || "";
    }
    this.renderTable();
    window.MarketCharts?.loadHistory(ticker);
    window.TraderOpsUI?.loadDiagnosis(ticker);
  },

  async init() {
    ["fltPortfolio", "fltSector", "fltSegment", "fltExchange", "fltClass"].forEach((id) => {
      document.getElementById(id).onchange = async () => {
        await this.loadSnapshot();
        await window.MarketCharts?.loadSelectionMetrics();
      };
    });
    document.getElementById("fltSearch").oninput = () => this.loadSnapshot();
    document.getElementById("btnClearFilters").onclick = async () => {
      ["fltPortfolio", "fltSector", "fltSegment", "fltExchange", "fltClass", "fltSearch"].forEach((id) => {
        document.getElementById(id).value = "";
      });
      await this.loadSnapshot();
      await window.MarketCharts?.loadSelectionMetrics();
    };
    document.getElementById("btnExportSnapshotCsv").onclick = () => {
      const qs = this.buildFilterQuery();
      qs.set("export", "csv");
      window.location.href = `/api/market/snapshot?${qs.toString()}`;
    };
    document.getElementById("btnAddTicker").onclick = async () => {
      const inp = document.getElementById("inpNewTicker");
      const ticker = inp.value.trim().toUpperCase();
      if (!ticker) return;
      try {
        await window.EcoApp.api("/api/market/assets", { method: "POST", body: JSON.stringify({ ticker }) });
        await window.EcoApp.api("/api/market/refresh", { method: "POST", body: JSON.stringify({ tickers: [ticker], period: "2y" }) });
        inp.value = "";
        window.EcoApp.toast(`Ticker ${ticker} adicionado e carregado!`);
        await this.loadSnapshot();
        await window.EcoApp.updateLakehouseBadge();
        this.selectTicker(ticker);
      } catch (err) {
        window.EcoApp.toast(err.message, true);
      }
    };
    document.getElementById("btnSaveTaxonomy").onclick = async () => {
      const ticker = window.EcoApp.state.selectedTicker;
      const custom_sector = document.getElementById("inpOverrideSector").value.trim() || null;
      const custom_segment = document.getElementById("inpOverrideSegment").value.trim() || null;
      try {
        await window.EcoApp.api(`/api/market/assets/${encodeURIComponent(ticker)}`, {
          method: "PATCH",
          body: JSON.stringify({ custom_sector, custom_segment }),
        });
        window.EcoApp.toast(`Taxonomia de ${ticker} atualizada.`);
        await this.loadSnapshot();
      } catch (err) {
        window.EcoApp.toast(err.message, true);
      }
    };
    document.querySelectorAll("#marketTable thead th[data-sort]").forEach((th) => {
      th.onclick = () => {
        const col = th.dataset.sort;
        if (window.EcoApp.state.sortCol === col) window.EcoApp.state.sortAsc = !window.EcoApp.state.sortAsc;
        else { window.EcoApp.state.sortCol = col; window.EcoApp.state.sortAsc = false; }
        this.renderTable();
      };
    });
    await this.loadSnapshot();
  },
};
