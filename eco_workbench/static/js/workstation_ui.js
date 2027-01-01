window.WorkstationUI = {
  currentMod: "matfin",
  currentOp: "taxas",
  lastResponse: null,
  lastPayload: null,
  scenarios: [],
  chartInst: null,
  initialized: false,

  BASE_OPTIONS: [
    { value: "252", label: "DU/252 (Dias Úteis — ANBIMA/B3)" },
    { value: "365", label: "DC/365 (Dias Corridos — Civil)" },
    { value: "360", label: "DC/360 (Dias Corridos — Comercial)" },
  ],

  MODULES: {
    matfin: {
      label: "1. MatFin",
      ops: {
        taxas: {
          label: "Equivalência de Taxas & Fisher",
          endpoint: "/api/workstation/matfin/taxas",
          primaryKpi: "taxa_periodo_pct",
          chartKind: "line",
          fields: [
            { name: "taxa_anual_pct", label: "Taxa Anual (% a.a.)", type: "number", def: 12.0, bcbRole: "selic" },
            { name: "dias_periodo", label: "Dias do Período (ex.: 21 du / 30 dc)", type: "number", def: 21 },
            { name: "base", label: "Convenção de Contagem", type: "select", def: "252", options: "BASE" },
            { name: "inflacao_anual_pct", label: "Inflação Anual IPCA (% — Fisher)", type: "number", def: 4.5, bcbRole: "ipca" },
          ],
          chart: (s) => ({ type: "line", labels: s.map((x) => `${x.dias}d`), data: s.map((x) => x.rendimento_acum_pct), label: "Rendimento Acum. (%)" }),
        },
        tvm: {
          label: "TVM Completo (HP-12C)",
          endpoint: "/api/workstation/matfin/tvm",
          primaryKpi: "valor_resolvido",
          chartKind: "line",
          fields: [
            {
              name: "resolver",
              label: "Variável a Resolver",
              type: "select",
              def: "FV",
              options: [
                { value: "FV", label: "FV — Valor Futuro" },
                { value: "PV", label: "PV — Valor Presente" },
                { value: "PMT", label: "PMT — Parcela / Aporte" },
                { value: "N", label: "N — Número de Períodos" },
                { value: "RATE", label: "i — Taxa por Período (%)" },
              ],
            },
            { name: "pv", label: "PV (negativo = aplicação)", type: "number", def: -10000 },
            { name: "pmt", label: "PMT (aporte / parcela)", type: "number", def: -500 },
            { name: "fv", label: "FV (Valor Futuro)", type: "number", def: 0 },
            { name: "n", label: "Períodos (N)", type: "number", def: 60 },
            { name: "taxa_periodo_pct", label: "Taxa por Período (%)", type: "number", def: 0.95 },
            { name: "antecipado", label: "Fluxo Antecipado (BGN / início do período)", type: "checkbox", def: false },
          ],
          chart: (s) => ({ type: "line", labels: s.map((x) => `P${x.periodo}`), data: s.map((x) => x.saldo), label: "Saldo Acumulado (R$)" }),
        },
        desconto: {
          label: "Desconto Racional & Comercial",
          endpoint: "/api/workstation/matfin/desconto",
          primaryKpi: "valor_liquido_atual",
          chartKind: "none",
          fields: [
            { name: "valor_nominal", label: "Valor Nominal / Face (R$)", type: "number", def: 10000 },
            { name: "taxa_anual_pct", label: "Taxa Anual (% a.a.)", type: "number", def: 15.0, bcbRole: "selic" },
            { name: "dias", label: "Prazo de Antecipação (dias)", type: "number", def: 90 },
            { name: "base", label: "Convenção de Contagem", type: "select", def: "360", options: "BASE" },
            {
              name: "tipo",
              label: "Modalidade de Desconto",
              type: "select",
              def: "RACIONAL_COMPOSTO",
              options: [
                { value: "RACIONAL_COMPOSTO", label: "Racional Composto (por dentro)" },
                { value: "RACIONAL_SIMPLES", label: "Racional Simples (por dentro)" },
                { value: "COMERCIAL_SIMPLES", label: "Comercial / Bancário (por fora)" },
              ],
            },
          ],
        },
        duration: {
          label: "Duration & Convexidade",
          endpoint: "/api/workstation/matfin/duration",
          primaryKpi: "duration_modificada_anos",
          chartKind: "bar",
          fields: [
            { name: "fluxos", label: "Fluxos Futuros (cole do Excel)", type: "textarea", def: "50, 50, 50, 1050" },
            { name: "taxa_periodo_pct", label: "Yield por Período (%)", type: "number", def: 6.0 },
            { name: "periodos_por_ano", label: "Períodos por Ano (ex.: 2 = semestral)", type: "number", def: 2 },
          ],
          chart: (s) => ({ type: "bar", labels: s.map((x) => `P${x.periodo}`), data: s.map((x) => x.vp), label: "Valor Presente por Fluxo (R$)" }),
        },
      },
    },

    credito: {
      label: "2. Crédito & Capital",
      ops: {
        amortizacao: {
          label: "SAC / Price / SAM / Americana + CET",
          endpoint: "/api/workstation/credito/amortizacao",
          primaryKpi: "cet_anual_pct",
          chartKind: "line",
          fields: [
            {
              name: "sistema",
              label: "Sistema de Amortização",
              type: "select",
              def: "PRICE",
              options: [
                { value: "PRICE", label: "PRICE (Parcelas Fixas)" },
                { value: "SAC", label: "SAC (Amortização Constante)" },
                { value: "SAM", label: "SAM (Misto SAC/Price)" },
                { value: "AMERICANO", label: "AMERICANO (Principal no Vencimento)" },
              ],
            },
            { name: "principal", label: "Principal Financiado (R$)", type: "number", def: 100000 },
            { name: "taxa_mensal_pct", label: "Taxa Mensal (% a.m.)", type: "number", def: 1.0 },
            { name: "prazo_meses", label: "Prazo (meses)", type: "number", def: 24 },
            { name: "tarifa_abertura", label: "Tarifa de Abertura / TAC (R$)", type: "number", def: 0 },
            { name: "seguro_mensal", label: "Seguro Mensal (R$)", type: "number", def: 0 },
            { name: "amortizacao_extra_mensal", label: "Amortização Extra / mês (R$)", type: "number", def: 0 },
          ],
          chart: (s) => ({ type: "line", labels: s.map((x) => `M${x.mes}`), data: s.map((x) => x.saldo_devedor), label: "Saldo Devedor (R$)" }),
        },
        wacc: {
          label: "WACC & CAPM",
          endpoint: "/api/workstation/credito/wacc",
          primaryKpi: "wacc_pct",
          chartKind: "bar",
          fields: [
            { name: "valor_patrimonio_e", label: "Patrimônio / Market Cap (E)", type: "number", def: 600000 },
            { name: "valor_divida_d", label: "Dívida Onerosa (D)", type: "number", def: 400000 },
            { name: "taxa_livre_risco_pct", label: "Taxa Livre de Risco Rf (%)", type: "number", def: 11.0, bcbRole: "selic" },
            { name: "beta", label: "Beta Alavancado", type: "number", def: 1.15 },
            { name: "premio_risco_mercado_pct", label: "Prêmio de Risco de Mercado ERP (%)", type: "number", def: 5.5 },
            { name: "custo_divida_kd_pct", label: "Custo da Dívida Kd (%)", type: "number", def: 13.5 },
            { name: "aliquota_ir_pct", label: "Alíquota IR/CSLL (%)", type: "number", def: 34.0 },
            { name: "premio_risco_pais_pct", label: "Prêmio de Risco-País (%)", type: "number", def: 0.0 },
          ],
          chart: (s) => ({ type: "bar", labels: s.map((x) => x.componente), data: s.map((x) => x.contribuicao_pp), label: "Contribuição ao WACC (p.p.)" }),
        },
        alavancagens: {
          label: "GAO / GAF / GAT & DSCR",
          endpoint: "/api/workstation/credito/alavancagens",
          primaryKpi: "dscr",
          chartKind: "bar",
          fields: [
            { name: "receita_liquida", label: "Receita Líquida (R$)", type: "number", def: 1000000 },
            { name: "custos_variaveis", label: "Custos Variáveis (R$)", type: "number", def: 550000 },
            { name: "custos_fixos_operacionais", label: "Custos Fixos Operacionais (R$)", type: "number", def: 250000 },
            { name: "despesas_juros", label: "Despesas de Juros (R$)", type: "number", def: 60000 },
            { name: "amortizacao_principal_periodo", label: "Amortização Principal (R$)", type: "number", def: 80000 },
            { name: "ebitda", label: "EBITDA (R$)", type: "number", def: 240000 },
            { name: "impostos_caixa", label: "Impostos Caixa (R$)", type: "number", def: 30000 },
          ],
          chart: (s) => ({ type: "bar", labels: s.map((x) => x.metrica), data: s.map((x) => x.valor), label: "Valores (R$)" }),
        },
      },
    },

    valuation: {
      label: "3. Valuation",
      ops: {
        projeto: {
          label: "VPL, TIR, TIRM & Payback",
          endpoint: "/api/workstation/valuation/projeto",
          primaryKpi: "vpl",
          chartKind: "line",
          fields: [
            { name: "fluxos", label: "Fluxos [CF0, CF1..CFn] (cole do Excel)", type: "textarea", def: "-100000, 30000, 35000, 40000, 45000" },
            { name: "taxa_desconto_pct", label: "TMA / Taxa de Desconto (% a.a.)", type: "number", def: 12.0, bcbRole: "selic" },
            { name: "taxa_financiamento_pct", label: "Taxa Financiamento TIRM (opcional %)", type: "number", def: "", nullable: true },
            { name: "taxa_reinvestimento_pct", label: "Taxa Reinvestimento TIRM (opcional %)", type: "number", def: "", nullable: true },
          ],
          chart: (s) => ({ type: "line", labels: s.map((x) => `${x.taxa_pct}%`), data: s.map((x) => x.vpl), label: "Curva VPL × Taxa (R$)" }),
        },
        dcf: {
          label: "DCF (FCFF/FCFE) & Sensibilidade 5×5",
          endpoint: "/api/workstation/valuation/dcf",
          primaryKpi: "preco_justo_por_acao",
          chartKind: "sensitivity",
          fields: [
            {
              name: "modelo",
              label: "Modelo DCF",
              type: "select",
              def: "FCFF",
              options: [
                { value: "FCFF", label: "FCFF (Enterprise Value → Equity)" },
                { value: "FCFE", label: "FCFE (Equity Value Direto)" },
              ],
            },
            { name: "fluxos_projetados", label: "Fluxos Projetados (cole do Excel)", type: "textarea", def: "120000, 138000, 158000, 178000, 196000" },
            { name: "taxa_desconto_pct", label: "WACC / Ke (%)", type: "number", def: 13.0 },
            { name: "taxa_crescimento_perpetuo_g_pct", label: "Crescimento Perpétuo g (%)", type: "number", def: 4.0, bcbRole: "ipca" },
            { name: "divida_liquida", label: "Dívida Líquida (R$)", type: "number", def: 250000 },
            { name: "numero_acoes", label: "Nº de Ações", type: "number", def: 100000 },
            { name: "passo_sensibilidade_pp", label: "Passo Sensibilidade WACC (p.p.)", type: "number", def: 1.0 },
          ],
        },
        multiplos: {
          label: "Múltiplos de Mercado",
          endpoint: "/api/workstation/valuation/multiplos",
          primaryKpi: "ev_ebitda",
          chartKind: "bar",
          fields: [
            { name: "preco_acao", label: "Preço da Ação (R$)", type: "number", def: 28.5 },
            { name: "numero_acoes", label: "Nº de Ações", type: "number", def: 1000000 },
            { name: "divida_bruta", label: "Dívida Bruta (R$)", type: "number", def: 12000000 },
            { name: "caixa", label: "Caixa e Equivalentes (R$)", type: "number", def: 4000000 },
            { name: "receita_liquida", label: "Receita Líquida (R$)", type: "number", def: 25000000 },
            { name: "ebitda", label: "EBITDA (R$)", type: "number", def: 6500000 },
            { name: "lucro_liquido", label: "Lucro Líquido (R$)", type: "number", def: 3200000 },
            { name: "patrimonio_liquido", label: "Patrimônio Líquido (R$)", type: "number", def: 18000000 },
            { name: "dividendos_anuais_totais", label: "Dividendos Anuais Totais (R$)", type: "number", def: 1400000 },
          ],
          chart: (s) => ({ type: "bar", labels: s.map((x) => x.multiplo), data: s.map((x) => x.valor || 0), label: "Múltiplos" }),
        },
      },
    },

    portfolio: {
      label: "4. Portfólio & RF",
      ops: {
        analise: {
          label: "Sharpe, Sortino, Drawdown & VaR",
          endpoint: "/api/workstation/portfolio/analise",
          primaryKpi: "sharpe",
          chartKind: "line",
          fields: [
            { name: "retornos_pct", label: "Retornos Portfólio % (cole do Excel)", type: "textarea", def: "1.8, -0.9, 2.4, 1.1, -2.2, 3.0, 0.8, 1.5, -0.6, 2.1, 1.4, 1.9" },
            { name: "retornos_benchmark_pct", label: "Benchmark % (opcional — para Beta/Jensen)", type: "textarea", def: "1.2, -1.1, 1.9, 0.9, -2.5, 2.2, 0.6, 1.1, -0.8, 1.6, 1.0, 1.3" },
            { name: "taxa_livre_risco_anual_pct", label: "Taxa Livre de Risco Rf (% a.a.)", type: "number", def: 10.5, bcbRole: "selic" },
            { name: "periodos_por_ano", label: "Períodos/Ano (12=mensal, 252=diário)", type: "number", def: 12 },
            { name: "nivel_confianca_var_pct", label: "Confiança VaR (%)", type: "number", def: 95 },
          ],
          chart: (s) => ({ type: "line", labels: s.map((x) => `P${x.periodo}`), data: s.map((x) => x.drawdown_pct), label: "Drawdown (%)" }),
        },
        renda_fixa: {
          label: "Renda Fixa BR (PU / YTM / CDB vs LCI)",
          endpoint: "/api/workstation/portfolio/renda-fixa",
          primaryKpi: "pu_calculado",
          chartKind: "line",
          fields: [
            { name: "valor_face", label: "Valor de Face (R$)", type: "number", def: 1000 },
            { name: "taxa_anual_pct", label: "Taxa Anual (% a.a.)", type: "number", def: 12.0, bcbRole: "selic" },
            { name: "dias", label: "Prazo (dias na base escolhida)", type: "number", def: 252 },
            { name: "base", label: "Convenção de Contagem", type: "select", def: "252", options: "BASE" },
            { name: "cupom_semestral_pct", label: "Cupom Semestral Anualizado (% — 0=zero cupom)", type: "number", def: 0.0 },
            { name: "preco_mercado_para_ytm", label: "Preço de Mercado p/ YTM (opcional R$)", type: "number", def: "", nullable: true },
            { name: "dias_corridos_ir", label: "Dias Corridos p/ IR Regressivo", type: "number", def: 365 },
            { name: "inflacao_anual_pct", label: "IPCA Anual (% — Fisher)", type: "number", def: 4.5, bcbRole: "ipca" },
          ],
          chart: (s) => ({ type: "line", labels: s.map((x) => `${x.taxa_anual_pct}%`), data: s.map((x) => x.pu), label: "PU × Taxa (Marcação a Mercado)" }),
        },
      },
    },

    fpa: {
      label: "5. FP&A",
      ops: {
        bridge: {
          label: "Bridge de EBITDA (Waterfall)",
          endpoint: "/api/workstation/fpa/bridge-ebitda",
          primaryKpi: "ebitda_real",
          chartKind: "waterfall",
          fields: [
            { name: "volume_orcado", label: "Volume Orçado", type: "number", def: 10000 },
            { name: "preco_orcado", label: "Preço Unitário Orçado", type: "number", def: 100 },
            { name: "custo_var_unit_orcado", label: "Custo Var. Unit. Orçado", type: "number", def: 60 },
            { name: "custo_fixo_orcado", label: "Custo Fixo Orçado", type: "number", def: 200000 },
            { name: "volume_real", label: "Volume Realizado", type: "number", def: 11200 },
            { name: "preco_real", label: "Preço Unitário Realizado", type: "number", def: 98 },
            { name: "custo_var_unit_real", label: "Custo Var. Unit. Realizado", type: "number", def: 58.5 },
            { name: "custo_fixo_real", label: "Custo Fixo Realizado", type: "number", def: 210000 },
          ],
        },
        ciclos: {
          label: "Ciclos (CCC) & NCG",
          endpoint: "/api/workstation/fpa/ciclos",
          primaryKpi: "ciclo_conversao_caixa_ccc_dias",
          chartKind: "bar",
          fields: [
            { name: "receita_anual", label: "Receita Anual (R$)", type: "number", def: 3600000 },
            { name: "cmv_anual", label: "CMV Anual (R$)", type: "number", def: 2160000 },
            { name: "compras_anuais", label: "Compras Anuais (R$)", type: "number", def: 2160000 },
            { name: "estoques", label: "Estoques (R$)", type: "number", def: 270000 },
            { name: "contas_a_receber", label: "Contas a Receber (R$)", type: "number", def: 450000 },
            { name: "fornecedores", label: "Fornecedores (R$)", type: "number", def: 210000 },
            { name: "base_dias", label: "Base de Dias/Ano", type: "number", def: 360 },
          ],
          chart: (s) => ({ type: "bar", labels: s.map((x) => x.etapa), data: s.map((x) => x.dias), label: "Dias" }),
        },
        breakeven: {
          label: "Break-even & Margem Segurança",
          endpoint: "/api/workstation/fpa/breakeven",
          primaryKpi: "pe_contabil_unidades",
          chartKind: "bar",
          fields: [
            { name: "preco_unitario", label: "Preço Unitário (R$)", type: "number", def: 150 },
            { name: "custo_variavel_unitario", label: "Custo Variável Unitário (R$)", type: "number", def: 90 },
            { name: "custos_fixos_totais", label: "Custos Fixos Totais (R$)", type: "number", def: 120000 },
            { name: "depreciacao_nao_caixa", label: "Depreciação (não caixa)", type: "number", def: 18000 },
            { name: "lucro_alvo", label: "Lucro Alvo (PE Econômico)", type: "number", def: 45000 },
            { name: "volume_atual_unidades", label: "Volume Atual (un.)", type: "number", def: 2800 },
          ],
          chart: (s) => ({ type: "bar", labels: s.map((x) => x.tipo), data: s.map((x) => x.unidades), label: "Unidades" }),
        },
        roic: {
          label: "ROIC & ROE DuPont (3 e 5 fatores)",
          endpoint: "/api/workstation/fpa/roic-dupont",
          primaryKpi: "roic_pct",
          chartKind: "bar",
          fields: [
            { name: "receita_liquida", label: "Receita Líquida (R$)", type: "number", def: 5000000 },
            { name: "ebit", label: "EBIT (R$)", type: "number", def: 900000 },
            { name: "lair", label: "LAIR (R$)", type: "number", def: 780000 },
            { name: "lucro_liquido", label: "Lucro Líquido (R$)", type: "number", def: 514800 },
            { name: "ativo_total", label: "Ativo Total (R$)", type: "number", def: 4000000 },
            { name: "patrimonio_liquido", label: "Patrimônio Líquido (R$)", type: "number", def: 2200000 },
            { name: "capital_investido", label: "Capital Investido (R$)", type: "number", def: 3100000 },
            { name: "aliquota_ir_efetiva_pct", label: "Alíquota IR Efetiva (%)", type: "number", def: 34.0 },
          ],
          chart: (s) => ({ type: "bar", labels: s.map((x) => x.fator), data: s.map((x) => x.valor), label: "DuPont / ROIC" }),
        },
      },
    },
  },

  humanizeKey(k) {
    return k.replaceAll("_", " ").replace(/\bpct\b/gi, "(%)").replace(/\brs\b/gi, "(R$)").replace(/\bpp\b/gi, "(p.p.)");
  },

  formatKpi(k, v) {
    if (v === null || v === undefined) return "—";
    if (typeof v === "boolean") return v ? "Sim" : "Não";
    if (typeof v === "string") return v;
    if (k.includes("pct")) return `${Number(v).toLocaleString("pt-BR", { maximumFractionDigits: 4 })}%`;
    return Number(v).toLocaleString("pt-BR", { maximumFractionDigits: 4 });
  },

  renderModuleTabs() {
    const el = document.getElementById("wsModuleTabs");
    if (!el) return;
    const mods = Object.entries(this.MODULES).map(([k, m]) =>
      `<button class="btn btn-sm ${this.currentMod === k ? "btn-primary" : ""}" data-ws-mod="${k}">${m.label}</button>`
    );
    mods.push(`<button class="btn btn-sm ${this.currentMod === "saved" ? "btn-blue" : ""}" data-ws-mod="saved">💾 Cenários (${this.scenarios.length})</button>`);
    el.innerHTML = mods.join("");
    el.querySelectorAll("[data-ws-mod]").forEach((b) => {
      b.onclick = () => this.selectMod(b.dataset.wsMod);
    });
  },

  selectMod(modKey) {
    this.currentMod = modKey;
    const isSaved = modKey === "saved";
    document.getElementById("wsWorkGrid").style.display = isSaved ? "none" : "grid";
    document.getElementById("wsSavedWrap").style.display = isSaved ? "block" : "none";
    document.getElementById("wsOpPills").style.display = isSaved ? "none" : "flex";
    this.renderModuleTabs();
    if (isSaved) {
      this.loadScenarios();
      return;
    }
    this.currentOp = Object.keys(this.MODULES[modKey].ops)[0];
    this.renderOpPills();
    this.renderForm();
    this.runCalc();
  },

  renderOpPills() {
    const el = document.getElementById("wsOpPills");
    const ops = this.MODULES[this.currentMod].ops;
    el.innerHTML = Object.entries(ops).map(([k, o]) =>
      `<button class="preset-chip" style="${k === this.currentOp ? "background:rgba(16,185,129,0.22);border-color:#10b981;color:#6ee7b7;" : ""}" data-ws-op="${k}">${o.label}</button>`
    ).join("");
    el.querySelectorAll("[data-ws-op]").forEach((b) => {
      b.onclick = () => {
        this.currentOp = b.dataset.wsOp;
        this.renderOpPills();
        this.renderForm();
        this.runCalc();
      };
    });
  },

  renderForm(overrideValues = null) {
    const op = this.MODULES[this.currentMod].ops[this.currentOp];
    document.getElementById("wsFormTitle").textContent = op.label;
    const form = document.getElementById("wsForm");
    form.innerHTML = op.fields.map((f) => {
      const val = overrideValues && overrideValues[f.name] !== undefined ? overrideValues[f.name] : f.def;
      const bcbBadge = f.bcbRole ? `<span class="badge" style="margin-left:5px;font-size:9px;">BCB ${f.bcbRole.toUpperCase()}</span>` : "";
      if (f.type === "select") {
        const opts = f.options === "BASE" ? this.BASE_OPTIONS : f.options;
        return `<div style="margin-bottom:8px;">
          <label class="muted" style="display:block;font-size:11px;margin-bottom:3px;">${f.label}${bcbBadge}</label>
          <select name="${f.name}" style="width:100%;">${opts.map((o) => `<option value="${o.value}" ${String(o.value) === String(val) ? "selected" : ""}>${o.label}</option>`).join("")}</select>
        </div>`;
      }
      if (f.type === "textarea") {
        return `<div style="margin-bottom:8px;">
          <label class="muted" style="display:block;font-size:11px;margin-bottom:3px;">${f.label}</label>
          <textarea name="${f.name}" rows="2" class="mono" style="width:100%;font-size:11.5px;">${val ?? ""}</textarea>
        </div>`;
      }
      if (f.type === "checkbox") {
        return `<div style="margin-bottom:8px;">
          <label style="display:flex;align-items:center;gap:6px;font-size:12px;cursor:pointer;">
            <input type="checkbox" name="${f.name}" ${val ? "checked" : ""} /> ${f.label}
          </label>
        </div>`;
      }
      return `<div style="margin-bottom:8px;">
        <label class="muted" style="display:block;font-size:11px;margin-bottom:3px;">${f.label}${bcbBadge}</label>
        <input type="number" step="any" name="${f.name}" value="${val ?? ""}" style="width:100%;" placeholder="${f.nullable ? "Opcional" : ""}" />
      </div>`;
    }).join("");
  },

  collectPayload() {
    const op = this.MODULES[this.currentMod].ops[this.currentOp];
    const form = document.getElementById("wsForm");
    const payload = {};
    for (const f of op.fields) {
      const el = form.querySelector(`[name="${f.name}"]`);
      if (!el) continue;
      if (f.type === "checkbox") payload[f.name] = el.checked;
      else if (f.type === "number") {
        const raw = el.value.trim();
        payload[f.name] = raw === "" ? null : Number(raw);
      } else {
        payload[f.name] = el.value;
      }
    }
    return payload;
  },

  async runCalc() {
    const op = this.MODULES[this.currentMod].ops[this.currentOp];
    const payload = this.collectPayload();
    this.lastPayload = payload;
    const errBox = document.getElementById("wsErrorBox");
    errBox.style.display = "none";

    try {
      const data = await window.EcoApp.api(op.endpoint, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      this.lastResponse = data;
      this.renderResult(op, data);
    } catch (err) {
      errBox.textContent = err.message;
      errBox.style.display = "block";
    }
  },

  renderResult(op, data) {
    const warn = document.getElementById("wsWarnBadge");
    if (data.aviso) {
      warn.textContent = data.aviso;
      warn.style.display = "inline-block";
    } else {
      warn.style.display = "none";
    }

    document.getElementById("wsKpiGrid").innerHTML = Object.entries(data.resultado || {}).map(([k, v]) => {
      const isPrimary = k === op.primaryKpi;
      return `<div class="kpi-card" style="${isPrimary ? "border-color:#10b981;background:rgba(16,185,129,0.09);" : ""}">
        <div class="kpi-label">${this.humanizeKey(k)}</div>
        <div class="kpi-value ${isPrimary ? "up" : ""}" style="font-size:14px;">${this.formatKpi(k, v)}</div>
      </div>`;
    }).join("");

    document.getElementById("wsFormulaBox").textContent = data.formula_latex || "";
    document.getElementById("wsPremissasBox").innerHTML = Object.entries(data.premissas || {}).map(([k, v]) =>
      `<span class="badge">${this.humanizeKey(k)}: <b>${v}</b></span>`
    ).join("");

    const series = data.serie_ou_tabela || [];
    const chartEl = document.getElementById("wsChartBox");
    const sensEl = document.getElementById("wsSensitivityWrap");
    const tblWrap = document.getElementById("wsTableWrap");

    sensEl.style.display = "none";
    chartEl.style.display = "block";

    if (op.chartKind === "sensitivity" && series.length) {
      // Render 5x5 DCF Sensitivity Matrix color-coded
      chartEl.style.display = "none";
      sensEl.style.display = "block";
      const gKeys = Object.keys(series[0].valores || {});
      sensEl.innerHTML = `<div class="muted" style="font-size:11px;margin-bottom:6px;font-weight:700;">MATRIZ DE SENSIBILIDADE 5×5 — PREÇO JUSTO POR AÇÃO (WACC × g)</div>
        <table class="dense">
          <thead><tr><th class="left">WACC \\ g</th>${gKeys.map((g) => `<th>${g}</th>`).join("")}</tr></thead>
          <tbody>
            ${series.map((r, ri) => `<tr>
              <td class="left mono"><strong>${r.taxa_pct}%</strong></td>
              ${gKeys.map((g, ci) => {
                const v = r.valores[g];
                const isCenter = ri === 2 && ci === 2;
                const style = isCenter ? "background:rgba(16,185,129,0.24);color:#6ee7b7;font-weight:800;border:1px solid #10b981;" : "";
                return `<td class="mono" style="${style}">${v == null ? "N/A" : window.EcoApp.fmtNum(v)}</td>`;
              }).join("")}
            </tr>`).join("")}
          </tbody>
        </table>`;
      tblWrap.innerHTML = "";
      return;
    }

    if (op.chartKind === "none" || !series.length) {
      chartEl.style.display = "none";
    } else if (typeof window.echarts !== "undefined") {
      if (!this.chartInst) this.chartInst = window.echarts.init(chartEl);
      this.chartInst.resize();
      if (op.chartKind === "waterfall") {
        const labels = series.map((s) => s.etapa);
        const vals = series.map((s) => ({
          value: s.valor,
          itemStyle: {
            color: s.tipo === "BASE" ? "#38bdf8" : s.tipo === "TOTAL" ? "#10b981" : s.valor >= 0 ? "#22c55e" : "#ef4444",
            borderRadius: [3, 3, 0, 0],
          },
        }));
        this.chartInst.setOption({
          backgroundColor: "transparent",
          tooltip: { trigger: "axis" },
          grid: { top: 20, right: 16, bottom: 34, left: 60 },
          xAxis: { type: "category", data: labels, axisLabel: { color: "#94a3b8", fontSize: 10 } },
          yAxis: { type: "value", axisLabel: { color: "#94a3b8", fontSize: 10 }, splitLine: { lineStyle: { color: "#1e2d45" } } },
          series: [{ name: "Bridge EBITDA (R$)", type: "bar", data: vals, label: { show: true, position: "top", color: "#cbd5e1", fontSize: 10 } }],
        }, true);
      } else if (op.chart) {
        const cfg = op.chart(series);
        this.chartInst.setOption({
          backgroundColor: "transparent",
          tooltip: { trigger: "axis" },
          grid: { top: 24, right: 16, bottom: 30, left: 58 },
          xAxis: { type: "category", data: cfg.labels, axisLabel: { color: "#94a3b8", fontSize: 10 } },
          yAxis: { type: "value", scale: true, axisLabel: { color: "#94a3b8", fontSize: 10 }, splitLine: { lineStyle: { color: "#1e2d45" } } },
          series: [{
            name: cfg.label,
            type: cfg.type,
            data: cfg.data,
            showSymbol: cfg.data.length <= 25,
            lineStyle: { color: "#10b981", width: 2.2 },
            itemStyle: { color: "#10b981", borderRadius: [3, 3, 0, 0] },
            areaStyle: cfg.type === "line" ? { color: "rgba(16,185,129,0.14)" } : undefined,
          }],
        }, true);
      }
    }

    if (series.length && typeof series[0] === "object") {
      const cols = Object.keys(series[0]);
      tblWrap.innerHTML = `<table class="dense">
        <thead><tr>${cols.map((c) => `<th>${this.humanizeKey(c)}</th>`).join("")}</tr></thead>
        <tbody>${series.slice(0, 80).map((r) => `<tr>${cols.map((c) => {
          const val = r[c];
          const txt = typeof val === "number" ? window.EcoApp.fmtNum(val) : typeof val === "object" && val !== null ? JSON.stringify(val) : (val ?? "—");
          return `<td class="mono">${txt}</td>`;
        }).join("")}</tr>`).join("")}</tbody>
      </table>`;
    } else {
      tblWrap.innerHTML = "";
    }
  },

  async importBcbRates() {
    try {
      const s = await window.EcoApp.api("/api/core/macro-summary");
      const op = this.MODULES[this.currentMod].ops[this.currentOp];
      const form = document.getElementById("wsForm");
      let count = 0;
      op.fields.forEach((f) => {
        const el = form.querySelector(`[name="${f.name}"]`);
        if (!el) return;
        if (f.bcbRole === "selic" && s.selic_meta != null) {
          el.value = Number(s.selic_meta).toFixed(2);
          count++;
        } else if (f.bcbRole === "ipca" && s.ipca_12m != null) {
          el.value = Number(s.ipca_12m).toFixed(2);
          count++;
        }
      });
      if (!count) {
        window.EcoApp.toast("Esta calculadora não usa Selic/IPCA direto.");
        return;
      }
      window.EcoApp.toast(`Taxas BCB aplicadas: Selic ${s.selic_meta}% | IPCA 12m ${s.ipca_12m}%`);
      await this.runCalc();
    } catch (err) {
      window.EcoApp.toast(`Erro ao importar BCB: ${err.message}`, true);
    }
  },

  async loadScenarios() {
    try {
      const data = await window.EcoApp.api("/api/workstation/scenarios");
      this.scenarios = data.items || [];
      this.renderModuleTabs();
      const box = document.getElementById("wsSavedList");
      if (!box) return;
      if (!this.scenarios.length) {
        box.innerHTML = `<div class="muted" style="padding:16px;">Nenhum cenário salvo ainda. Calcule qualquer modelo e clique em <b>💾 Salvar Cenário</b>.</div>`;
        return;
      }
      box.innerHTML = this.scenarios.map((sc) => `
        <div class="kpi-card" style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px;">
          <div>
            <strong>${sc.title}</strong> <span class="badge">${sc.module}/${sc.operation}</span>
            <div class="up mono" style="font-size:12px;margin-top:2px;">${sc.summary_note || ""}</div>
            <div class="muted" style="font-size:10.5px;">${(sc.created_at || "").slice(0, 19).replace("T", " ")}</div>
          </div>
          <div style="display:flex;gap:6px;">
            <button class="btn btn-blue btn-sm" onclick="window.WorkstationUI.reloadScenario(${sc.id})">↻ Carregar</button>
            <button class="btn btn-danger btn-sm" onclick="window.WorkstationUI.deleteScenario(${sc.id})">✕</button>
          </div>
        </div>
      `).join("");
    } catch (_) {}
  },

  reloadScenario(id) {
    const sc = this.scenarios.find((s) => s.id === id);
    if (!sc || !this.MODULES[sc.module]?.ops[sc.operation]) return;
    this.currentMod = sc.module;
    this.currentOp = sc.operation;
    document.getElementById("wsWorkGrid").style.display = "grid";
    document.getElementById("wsSavedWrap").style.display = "none";
    document.getElementById("wsOpPills").style.display = "flex";
    this.renderModuleTabs();
    this.renderOpPills();
    this.renderForm(sc.inputs || {});
    this.runCalc();
    window.EcoApp.toast(`Cenário "${sc.title}" recarregado!`);
  },

  async saveScenario() {
    if (!this.lastResponse) return;
    const op = this.MODULES[this.currentMod].ops[this.currentOp];
    const customTitle = window.prompt("Nome do cenário:", op.label);
    if (customTitle === null) return;
    const pv = this.lastResponse.resultado?.[op.primaryKpi];
    await window.EcoApp.api("/api/workstation/scenarios", {
      method: "POST",
      body: JSON.stringify({
        title: customTitle.trim() || op.label,
        module: this.currentMod,
        operation: this.currentOp,
        summary_note: `${this.humanizeKey(op.primaryKpi)}: ${this.formatKpi(op.primaryKpi, pv)}`,
        inputs: this.lastPayload || {},
        resultado: this.lastResponse.resultado || {},
      }),
    });
    window.EcoApp.toast("Cenário salvo no SQLite local!");
    await this.loadScenarios();
  },

  async deleteScenario(id) {
    await window.EcoApp.api(`/api/workstation/scenarios/${id}`, { method: "DELETE" });
    await this.loadScenarios();
  },

  copyResult() {
    if (!this.lastResponse) return;
    const op = this.MODULES[this.currentMod].ops[this.currentOp];
    const lines = [
      `eco_workbench · Workstation — ${op.label}`,
      `Fórmula: ${this.lastResponse.formula_latex}`,
      ...Object.entries(this.lastResponse.resultado).map(([k, v]) => `${this.humanizeKey(k)}: ${this.formatKpi(k, v)}`),
    ];
    navigator.clipboard.writeText(lines.join("\n"));
    window.EcoApp.toast("Resultado copiado para a área de transferência!");
  },

  exportJson() {
    if (!this.lastResponse) return;
    const op = this.MODULES[this.currentMod].ops[this.currentOp];
    const blob = new Blob([JSON.stringify({ operacao: op.label, inputs: this.lastPayload, ...this.lastResponse }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `workstation_${this.currentMod}_${this.currentOp}.json`;
    a.click();
  },

  exportCsv() {
    if (!this.lastResponse) return;
    const rows = (this.lastResponse.serie_ou_tabela && this.lastResponse.serie_ou_tabela.length)
      ? this.lastResponse.serie_ou_tabela
      : [this.lastResponse.resultado];
    const cols = Object.keys(rows[0]);
    const csv = [
      cols.join(";"),
      ...rows.map((r) => cols.map((c) => {
        const v = r[c];
        if (typeof v === "number") return String(v).replace(".", ",");
        if (v && typeof v === "object") return `"${JSON.stringify(v).replace(/"/g, '""')}"`;
        return `"${String(v ?? "").replace(/"/g, '""')}"`;
      }).join(";")),
    ].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
    a.download = `workstation_${this.currentMod}_${this.currentOp}.csv`;
    a.click();
  },

  async openTab() {
    if (!this.initialized) {
      this.initialized = true;
      await this.loadScenarios();
      this.selectMod("matfin");
    } else {
      setTimeout(() => this.chartInst?.resize(), 60);
    }
  },

  init() {
    const on = (id, ev, fn) => { const el = document.getElementById(id); if (el) el[ev] = fn; };
    on("btnWsRun", "onclick", () => this.runCalc());
    on("btnWsImportBcb", "onclick", () => this.importBcbRates());
    on("btnWsSaveScenario", "onclick", () => this.saveScenario());
    on("btnWsCopy", "onclick", () => this.copyResult());
    on("btnWsCsv", "onclick", () => this.exportCsv());
    on("btnWsJson", "onclick", () => this.exportJson());
    window.addEventListener("resize", () => this.chartInst?.resize());
  },
};
