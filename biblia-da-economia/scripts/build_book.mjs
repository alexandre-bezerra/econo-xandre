#!/usr/bin/env node
/**
 * Validador de Integridade e Compilador da Edição Interativa HTML
 * Obra: A Bíblia Integrada da Economia, Finanças e Inteligência Decisória
 *
 * Uso: node scripts/build_book.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");

const CHAPTERS = [
  {
    num: 0,
    shortTitle: "Cap. 0 — Microeconomia, Jogos, OI e Plataformas",
    codeTitle: "Cap. 0 — Microeconomia, Jogos, Leilões e Plataformas (Python)",
    chapterFile: "capitulos/cap00_microeconomia_jogos_oi_plataformas.md",
    questionsFile: "questoes/cap00_100_questoes_e_gabarito.md",
    codeFile: "projetos_praticos/cap00_microeconomia_jogos_oi_plataformas.py",
  },
  {
    num: 1,
    shortTitle: "Cap. 1 — Macroeconomia: Fundamentos e Crescimento",
    codeTitle: "Cap. 1 — Simulador Solow, PTF e Ciclos (Python)",
    chapterFile: "capitulos/cap01_macroeconomia_fundamentos.md",
    questionsFile: "questoes/cap01_100_questoes_e_gabarito.md",
    codeFile: "projetos_praticos/cap01_simulador_solow_ciclos.py",
  },
  {
    num: 2,
    shortTitle: "Cap. 2 — Macroeconomia Avançada, DSGE e Crises",
    codeTitle: "Cap. 2 — Regra de Taylor, DSGE e Estresse (Python)",
    chapterFile: "capitulos/cap02_macroeconomia_avancada_crises.md",
    questionsFile: "questoes/cap02_100_questoes_e_gabarito.md",
    codeFile: "projetos_praticos/cap02_regra_taylor_dsge_estresse.py",
  },
  {
    num: 3,
    shortTitle: "Cap. 3 — Contabilidade, IFRS 18 e Forense",
    codeTitle: "Cap. 3 — Análise Forense: Beneish, DuPont e Benford (Python)",
    chapterFile: "capitulos/cap03_contabilidade_ifrs_forense.md",
    questionsFile: "questoes/cap03_100_questoes_e_gabarito.md",
    codeFile: "projetos_praticos/cap03_analise_forense_beneish_dupont.py",
  },
  {
    num: 4,
    shortTitle: "Cap. 4 — Finanças Corporativas, Valuation e M&A",
    codeTitle: "Cap. 4 — Valuation DCF, Monte Carlo e LBO (Python)",
    chapterFile: "capitulos/cap04_financas_corporativas_valuation.md",
    questionsFile: "questoes/cap04_100_questoes_e_gabarito.md",
    codeFile: "projetos_praticos/cap04_valuation_dcf_monte_carlo.py",
  },
  {
    num: 5,
    shortTitle: "Cap. 5 — Mercados Financeiros, Derivativos e Risco",
    codeTitle: "Cap. 5 — Markowitz, Black-Scholes e VaR/ES (Python)",
    chapterFile: "capitulos/cap05_mercado_financeiro_derivativos_risco.md",
    questionsFile: "questoes/cap05_100_questoes_e_gabarito.md",
    codeFile: "projetos_praticos/cap05_otimizacao_markowitz_black_scholes_var.py",
  },
  {
    num: 6,
    shortTitle: "Cap. 6 — Engenharia de Dados, SQL e APIs",
    codeTitle: "Cap. 6 — Pipeline ETL Medalhão, SQL e APIs (Python)",
    chapterFile: "capitulos/cap06_engenharia_dados_automacao.md",
    questionsFile: "questoes/cap06_100_questoes_e_gabarito.md",
    codeFile: "projetos_praticos/cap06_pipeline_etl_dados_macro_mercado.py",
  },
  {
    num: 7,
    shortTitle: "Cap. 7 — Econometria Causal e Séries Temporais",
    codeTitle: "Cap. 7 — Laboratório DiD, DML, GARCH e VAR (Python)",
    chapterFile: "capitulos/cap07_econometria_causalidade_series.md",
    questionsFile: "questoes/cap07_100_questoes_e_gabarito.md",
    codeFile: "projetos_praticos/cap07_econometria_did_var_garch.py",
  },
  {
    num: 8,
    shortTitle: "Cap. 8 — IA, ML Financeiro, NLP e Decisão Integrada",
    codeTitle: "Cap. 8 — ML Financeiro, Barreira Tripla e NLP (Python)",
    chapterFile: "capitulos/cap08_ia_ml_financeiro_decisao_integrada.md",
    questionsFile: "questoes/cap08_100_questoes_e_gabarito.md",
    codeFile: "projetos_praticos/cap08_ml_financeiro_triple_barrier_nlp.py",
  },
];

function readText(relPath) {
  const full = path.join(ROOT, relPath);
  if (!fs.existsSync(full)) {
    throw new Error(`Arquivo obrigatório ausente: ${relPath}`);
  }
  return fs.readFileSync(full, "utf8");
}

function countWords(text) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function countLines(text) {
  return text.split(/\r?\n/).length;
}

function auditQuestionBank(text, capNum) {
  const qMatches = [...text.matchAll(/^###\s+Questão\s+(\d+)\s+[—–-]/gm)].map((m) => Number(m[1]));
  const gMatches = [...text.matchAll(/^-\s+\*\*Gabarito\s+Q(\d+):?\*\*/gm)].map((m) => Number(m[1]));

  const missingQ = [];
  const missingG = [];
  const qSet = new Set(qMatches);
  const gSet = new Set(gMatches);

  for (let i = 1; i <= 100; i++) {
    if (!qSet.has(i)) missingQ.push(i);
    if (!gSet.has(i)) missingG.push(i);
  }

  const ok =
    qMatches.length === 100 &&
    gMatches.length === 100 &&
    missingQ.length === 0 &&
    missingG.length === 0;

  return {
    capNum,
    questionsCount: qMatches.length,
    uniqueQuestions: qSet.size,
    answersCount: gMatches.length,
    uniqueAnswers: gSet.size,
    missingQ,
    missingG,
    words: countWords(text),
    ok,
  };
}

function checkPlaceholders(text) {
  const bad = /(?<![A-Za-zÀ-ÿ])(TODO\s*:|FIXME|TBD|PLACEHOLDER)(?![A-Za-zÀ-ÿ])/g;
  const matches = text.match(bad);
  return matches ? matches.length : 0;
}

function escapeJsonForScript(obj) {
  return JSON.stringify(obj).replace(/<\//g, "<\\/");
}

function buildHtml(payload, stats) {
  const dataJson = escapeJsonForScript(payload);

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>A Bíblia Integrada da Economia, Finanças e Inteligência Decisória</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css" />
  <script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js"></script>
  <script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/contrib/auto-render.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/marked@12.0.2/marked.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js"></script>
  <style>
    :root {
      --bg: #f8fafc;
      --panel: #ffffff;
      --sidebar: #0f172a;
      --sidebar-text: #e2e8f0;
      --sidebar-muted: #94a3b8;
      --text: #0f172a;
      --muted: #475569;
      --accent: #1d4ed8;
      --accent-soft: #dbeafe;
      --border: #e2e8f0;
      --code-bg: #0f172a;
      --code-text: #f1f5f9;
      --gabarito-bg: #f0fdf4;
      --gabarito-border: #16a34a;
    }
    [data-theme="dark"] {
      --bg: #0b1120;
      --panel: #111827;
      --sidebar: #030712;
      --sidebar-text: #f3f4f6;
      --sidebar-muted: #9ca3af;
      --text: #e5e7eb;
      --muted: #9ca3af;
      --accent: #60a5fa;
      --accent-soft: #1e3a8a;
      --border: #1f2937;
      --code-bg: #030712;
      --code-text: #e2e8f0;
      --gabarito-bg: #052e16;
      --gabarito-border: #22c55e;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Georgia, serif;
      background: var(--bg);
      color: var(--text);
      display: flex;
      min-height: 100vh;
    }
    aside {
      width: 310px;
      background: var(--sidebar);
      color: var(--sidebar-text);
      display: flex;
      flex-direction: column;
      height: 100vh;
      position: sticky;
      top: 0;
      border-right: 1px solid var(--border);
      overflow-y: auto;
      flex-shrink: 0;
    }
    .brand {
      padding: 20px 18px 14px;
      border-bottom: 1px solid #1e293b;
    }
    .brand h1 {
      font-size: 16px;
      margin: 0 0 6px;
      line-height: 1.3;
      color: #fff;
    }
    .brand p {
      margin: 0;
      font-size: 12px;
      color: var(--sidebar-muted);
    }
    .stats-bar {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 6px;
      padding: 10px 16px;
      background: rgba(255,255,255,0.03);
      border-bottom: 1px solid #1e293b;
      font-size: 11px;
      text-align: center;
    }
    .stats-bar strong { display: block; font-size: 14px; color: #60a5fa; }
    .search-box { padding: 12px 16px; border-bottom: 1px solid #1e293b; }
    .search-box input {
      width: 100%;
      padding: 8px 10px;
      border-radius: 6px;
      border: 1px solid #334155;
      background: #1e293b;
      color: #fff;
      font-size: 13px;
    }
    nav { padding: 10px 10px 30px; flex: 1; }
    .nav-group {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--sidebar-muted);
      padding: 12px 8px 6px;
      font-weight: 700;
    }
    .nav-btn {
      width: 100%;
      text-align: left;
      background: transparent;
      border: none;
      color: var(--sidebar-text);
      padding: 8px 10px;
      border-radius: 6px;
      cursor: pointer;
      font-size: 13px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      margin-bottom: 2px;
    }
    .nav-btn:hover { background: rgba(255,255,255,0.08); }
    .nav-btn.active { background: var(--accent); color: #fff; font-weight: 600; }
    .pill {
      font-size: 10px;
      padding: 2px 6px;
      border-radius: 999px;
      background: rgba(255,255,255,0.14);
      white-space: nowrap;
    }
    main {
      flex: 1;
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
    header.topbar {
      position: sticky;
      top: 0;
      z-index: 20;
      background: var(--panel);
      border-bottom: 1px solid var(--border);
      padding: 12px 28px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }
    .topbar-title { font-weight: 700; font-size: 15px; }
    .topbar-actions { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
    .btn {
      padding: 7px 12px;
      border-radius: 6px;
      border: 1px solid var(--border);
      background: var(--panel);
      color: var(--text);
      font-size: 12px;
      cursor: pointer;
      font-weight: 600;
    }
    .btn:hover { border-color: var(--accent); color: var(--accent); }
    .btn.primary { background: var(--accent); color: #fff; border-color: var(--accent); }
    .content-wrap {
      max-width: 960px;
      width: 100%;
      margin: 0 auto;
      padding: 32px 36px 80px;
      background: var(--panel);
      min-height: calc(100vh - 54px);
      line-height: 1.72;
      font-size: 16px;
    }
    .content-wrap h1 { font-size: 2rem; border-bottom: 2px solid var(--border); padding-bottom: 10px; }
    .content-wrap h2 { font-size: 1.45rem; margin-top: 2.2rem; color: var(--accent); }
    .content-wrap h3 { font-size: 1.15rem; margin-top: 1.6rem; }
    .content-wrap p, .content-wrap li { text-align: justify; text-justify: inter-word; hyphens: auto; }
    .content-wrap table {
      width: 100%;
      border-collapse: collapse;
      margin: 18px 0;
      font-size: 14px;
      display: block;
      overflow-x: auto;
    }
    .content-wrap th, .content-wrap td {
      border: 1px solid var(--border);
      padding: 8px 12px;
      text-align: left;
    }
    .content-wrap th { background: var(--accent-soft); }
    .content-wrap blockquote {
      border-left: 4px solid var(--accent);
      margin: 16px 0;
      padding: 10px 16px;
      background: rgba(29, 78, 216, 0.06);
      border-radius: 0 6px 6px 0;
    }
    .callout {
      border-left: 4px solid var(--callout-color);
      background: var(--callout-bg);
      border-radius: 0 8px 8px 0;
      padding: 12px 18px;
      margin: 18px 0;
    }
    .callout-title {
      font-weight: 700;
      font-size: 0.92rem;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--callout-color);
      margin: 0 0 6px 0;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .callout > p:last-child { margin-bottom: 0; }
    .callout-note { --callout-color: #2563eb; --callout-bg: rgba(37, 99, 235, 0.08); }
    .callout-tip { --callout-color: #16a34a; --callout-bg: rgba(22, 163, 74, 0.08); }
    .callout-important { --callout-color: #7c3aed; --callout-bg: rgba(124, 58, 237, 0.10); }
    .callout-warning { --callout-color: #d97706; --callout-bg: rgba(217, 119, 6, 0.10); }
    .callout-caution { --callout-color: #dc2626; --callout-bg: rgba(220, 38, 38, 0.10); }
    [data-theme="dark"] .callout-note { --callout-color: #60a5fa; --callout-bg: rgba(59, 130, 246, 0.14); }
    [data-theme="dark"] .callout-tip { --callout-color: #4ade80; --callout-bg: rgba(34, 197, 94, 0.14); }
    [data-theme="dark"] .callout-important { --callout-color: #a78bfa; --callout-bg: rgba(139, 92, 246, 0.16); }
    [data-theme="dark"] .callout-warning { --callout-color: #fbbf24; --callout-bg: rgba(245, 158, 11, 0.15); }
    [data-theme="dark"] .callout-caution { --callout-color: #f87171; --callout-bg: rgba(239, 68, 68, 0.15); }
    .content-wrap pre {
      background: var(--code-bg);
      color: var(--code-text);
      padding: 16px;
      border-radius: 8px;
      overflow-x: auto;
      font-size: 13px;
      line-height: 1.5;
    }
    .content-wrap code {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 0.9em;
    }
    .mermaid-wrap {
      margin: 22px 0;
      padding: 18px;
      border: 1px solid var(--border);
      border-radius: 10px;
      background: var(--bg);
      overflow-x: auto;
      text-align: center;
    }
    .mermaid-wrap svg {
      max-width: 100%;
      height: auto;
    }
    .gabarito-box {
      border: 1px solid var(--gabarito-border);
      background: var(--gabarito-bg);
      border-radius: 8px;
      padding: 12px 18px;
      margin: 22px 0;
    }
    .gabarito-box summary {
      cursor: pointer;
      font-weight: 700;
      color: var(--gabarito-border);
      font-size: 15px;
    }
    .search-results {
      background: var(--accent-soft);
      padding: 14px 18px;
      border-radius: 8px;
      margin-bottom: 24px;
    }
    .search-item {
      padding: 8px 0;
      border-bottom: 1px solid var(--border);
      cursor: pointer;
    }
    .search-item:hover { text-decoration: underline; }
    @media (max-width: 900px) {
      body { flex-direction: column; }
      aside { width: 100%; height: auto; position: static; }
      .content-wrap { padding: 20px; }
    }
  </style>
</head>
<body>
  <aside>
    <div class="brand">
      <h1>A Bíblia Integrada da Economia, Finanças e Inteligência Decisória</h1>
      <p>Micro &amp; OI · Macro · Contabilidade IFRS 18 · Finanças · Mercados · Dados · Econometria · IA</p>
    </div>
    <div class="stats-bar">
      <div><strong>${CHAPTERS.length}</strong>Capítulos</div>
      <div><strong>${stats.totalQuestions}</strong>Casos</div>
      <div><strong>${Math.round(stats.totalWords / 1000)}k</strong>Palavras</div>
    </div>
    <div class="search-box">
      <input id="searchInput" type="search" placeholder="Buscar em toda a obra (ex: IFRS 18, Beneish, Taylor, DML)..." />
    </div>
    <nav id="sidebarNav"></nav>
  </aside>
  <main>
    <header class="topbar">
      <div class="topbar-title" id="currentTitle">Carregando...</div>
      <div class="topbar-actions">
        <button class="btn" id="toggleGabaritosBtn" style="display:none">Mostrar/Ocultar Todos os Gabaritos</button>
        <button class="btn" id="markReadBtn">Marcar como Concluído</button>
        <button class="btn" id="themeBtn">Modo Escuro</button>
      </div>
    </header>
    <article class="content-wrap" id="contentArea"></article>
  </main>

  <script id="bookData" type="application/json">${dataJson}</script>
  <script>
    const SECTIONS = JSON.parse(document.getElementById("bookData").textContent);
    const navEl = document.getElementById("sidebarNav");
    const contentEl = document.getElementById("contentArea");
    const titleEl = document.getElementById("currentTitle");
    const toggleGabBtn = document.getElementById("toggleGabaritosBtn");
    const markReadBtn = document.getElementById("markReadBtn");
    const searchInput = document.getElementById("searchInput");

    let currentId = SECTIONS[0].id;
    let gabaritosOpen = false;
    let readSet = new Set();
    try {
      readSet = new Set(JSON.parse(localStorage.getItem("biblia_read_sections") || "[]"));
    } catch (_) {}

    function saveRead() {
      try {
        localStorage.setItem("biblia_read_sections", JSON.stringify([...readSet]));
      } catch (_) {}
    }

    function renderNav() {
      const groups = ["Abertura", "Capítulos (Teoria, Dossiês & Provas)", "Apêndice Executivo", "Bancos de 100 Questões (900 Casos)", "Projetos Práticos (Python)"];
      navEl.innerHTML = "";
      for (const g of groups) {
        const items = SECTIONS.filter((s) => s.group === g);
        if (!items.length) continue;
        const h = document.createElement("div");
        h.className = "nav-group";
        h.textContent = g;
        navEl.appendChild(h);
        for (const s of items) {
          const btn = document.createElement("button");
          btn.className = "nav-btn" + (s.id === currentId ? " active" : "");
          const done = readSet.has(s.id) ? "✓ " : "";
          btn.innerHTML = "<span>" + done + s.title + "</span><span class='pill'>" + s.badge + "</span>";
          btn.onclick = () => selectSection(s.id);
          navEl.appendChild(btn);
        }
      }
    }

    function escapeHtml(str) {
      return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }

    function fallbackMarkdown(md) {
      return escapeHtml(md)
        .replace(/^### (.+)$/gm, "<h3>$1</h3>")
        .replace(/^## (.+)$/gm, "<h2>$1</h2>")
        .replace(/^# (.+)$/gm, "<h1>$1</h1>")
        .replace(/\\*\\*(.+?)\\*\\*/g, "<strong>$1</strong>")
        .replace(/\\*(.+?)\\*/g, "<em>$1</em>")
        .replace(/\\n\\n/g, "</p><p>")
        .replace(/^/, "<p>")
        .replace(/$/, "</p>");
    }

    if (window.marked && window.marked.use) {
      window.marked.use({ tokenizer: { code() { return false; } } });
    }

    function renderMarkdownWithProtectedMath(md) {
      const mathStore = [];
      let protectedMd = md
        .replace(/\\$\\$([\\s\\S]+?)\\$\\$/g, (m) => {
          const idx = mathStore.push(m) - 1;
          return "@@MATH_" + idx + "@@";
        })
        .replace(/(?<!\\\\)\\$((?:\\\\\\$|[^\\$\\n])+?)(?<!\\\\)\\$/g, (m) => {
          const idx = mathStore.push(m) - 1;
          return "@@MATH_" + idx + "@@";
        });

      let html = window.marked ? window.marked.parse(protectedMd) : fallbackMarkdown(protectedMd);
      html = html.replace(/@@MATH_(\\d+)@@/g, (_, idx) => mathStore[Number(idx)]);
      return html;
    }

    function renderMathNow() {
      if (window.renderMathInElement) {
        try {
          window.renderMathInElement(contentEl, {
            delimiters: [
              { left: "$$", right: "$$", display: true },
              { left: "$", right: "$", display: false }
            ],
            ignoredClasses: ["mermaid", "mermaid-wrap"],
            throwOnError: false
          });
        } catch (_) {}
      }
    }

    function renderMermaidNow() {
      const codeNodes = [...contentEl.querySelectorAll("pre > code.language-mermaid")];
      for (const codeEl of codeNodes) {
        const src = codeEl.textContent || "";
        const wrap = document.createElement("div");
        wrap.className = "mermaid-wrap";
        const box = document.createElement("div");
        box.className = "mermaid";
        box.setAttribute("data-mermaid-src", src);
        box.textContent = src;
        wrap.appendChild(box);
        codeEl.parentElement.replaceWith(wrap);
      }
      if (!window.mermaid) return;
      const nodes = [...contentEl.querySelectorAll(".mermaid")];
      if (!nodes.length) return;
      const isDark = document.documentElement.getAttribute("data-theme") === "dark";
      try {
        window.mermaid.initialize({
          startOnLoad: false,
          theme: isDark ? "dark" : "default",
          securityLevel: "loose",
          flowchart: { htmlLabels: true, useMaxWidth: true }
        });
        for (const n of nodes) {
          const src = n.getAttribute("data-mermaid-src");
          if (src !== null) {
            n.removeAttribute("data-processed");
            n.textContent = src;
          }
        }
        window.mermaid.run({ nodes });
      } catch (_) {}
    }

    function transformCallouts(container) {
      const meta = {
        NOTE: { cls: "callout-note", label: "Nota", icon: "ℹ" },
        TIP: { cls: "callout-tip", label: "Dica Prática", icon: "✦" },
        IMPORTANT: { cls: "callout-important", label: "Importante", icon: "◆" },
        WARNING: { cls: "callout-warning", label: "Atenção", icon: "▲" },
        CAUTION: { cls: "callout-caution", label: "Cuidado Crítico", icon: "⚠" }
      };
      const quotes = [...container.querySelectorAll("blockquote")];
      for (const bq of quotes) {
        const firstP = bq.querySelector("p");
        if (!firstP) continue;
        const m = firstP.innerHTML.match(/^\\s*\\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\\](?:\\s*<br\\s*\\/?>|\\s+)?/i);
        if (!m) continue;
        const key = m[1].toUpperCase();
        const cfg = meta[key];
        firstP.innerHTML = firstP.innerHTML.slice(m[0].length).trim();
        if (!firstP.innerHTML) firstP.remove();
        bq.classList.add("callout", cfg.cls);
        const title = document.createElement("div");
        title.className = "callout-title";
        title.textContent = cfg.icon + " " + cfg.label;
        bq.prepend(title);
      }
    }

    function wireInternalLinks(container) {
      const links = [...container.querySelectorAll("a[href]")];
      for (const a of links) {
        const href = a.getAttribute("href") || "";
        if (/^https?:\\/\\//i.test(href) || href.startsWith("#")) continue;
        const cleanName = href.split(/[\\/]/).pop();
        const target = SECTIONS.find((s) => s.relPath.endsWith("/" + cleanName) || s.relPath === cleanName);
        if (target) {
          a.href = "#" + target.id;
          const label = (a.textContent || "").trim();
          if (/\\.(md|py)$/i.test(label) || /^cap\\d+_/i.test(label)) {
            a.textContent = target.title;
          }
          a.onclick = (ev) => {
            ev.preventDefault();
            selectSection(target.id);
          };
        }
      }
    }

    function wrapGabaritoBlocks(container) {
      const headings = [...container.querySelectorAll("h2")].filter((h) => /gabarito/i.test(h.textContent));
      for (const h of headings) {
        const details = document.createElement("details");
        details.className = "gabarito-box";
        const summary = document.createElement("summary");
        summary.textContent = h.textContent + " (clique para revelar ou ocultar)";
        details.appendChild(summary);
        let cur = h.nextElementSibling;
        const toMove = [];
        while (cur && cur.tagName !== "H2" && cur.tagName !== "HR") {
          toMove.push(cur);
          cur = cur.nextElementSibling;
        }
        h.replaceWith(details);
        for (const node of toMove) details.appendChild(node);
      }
    }

    function selectSection(id) {
      currentId = id;
      const sec = SECTIONS.find((s) => s.id === id) || SECTIONS[0];
      titleEl.textContent = sec.title;
      toggleGabBtn.style.display = sec.kind === "questions" ? "inline-block" : "none";
      gabaritosOpen = false;
      markReadBtn.textContent = readSet.has(sec.id) ? "✓ Concluído (Desmarcar)" : "Marcar como Concluído";

      if (sec.kind === "code") {
        contentEl.innerHTML =
          "<h1>" + escapeHtml(sec.title) + "</h1>" +
          "<p><strong>Arquivo:</strong> <code>" + escapeHtml(sec.relPath) + "</code> · " + sec.badge + "</p>" +
          "<pre><code>" + escapeHtml(sec.content) + "</code></pre>";
      } else {
        contentEl.innerHTML = renderMarkdownWithProtectedMath(sec.content);
        transformCallouts(contentEl);
        wireInternalLinks(contentEl);
        if (sec.kind === "questions") {
          wrapGabaritoBlocks(contentEl);
        }
        renderMermaidNow();
        renderMathNow();
      }
      renderNav();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    toggleGabBtn.onclick = () => {
      gabaritosOpen = !gabaritosOpen;
      document.querySelectorAll("details.gabarito-box").forEach((d) => (d.open = gabaritosOpen));
    };

    markReadBtn.onclick = () => {
      if (readSet.has(currentId)) readSet.delete(currentId);
      else readSet.add(currentId);
      saveRead();
      selectSection(currentId);
    };

    document.getElementById("themeBtn").onclick = (e) => {
      const dark = document.documentElement.getAttribute("data-theme") === "dark";
      document.documentElement.setAttribute("data-theme", dark ? "light" : "dark");
      e.target.textContent = dark ? "Modo Escuro" : "Modo Claro";
      renderMermaidNow();
    };

    searchInput.addEventListener("input", () => {
      const q = searchInput.value.trim().toLowerCase();
      if (q.length < 3) {
        selectSection(currentId);
        return;
      }
      const hits = [];
      for (const s of SECTIONS) {
        const idx = s.content.toLowerCase().indexOf(q);
        if (idx !== -1) {
          const snippet = s.content.slice(Math.max(0, idx - 80), idx + 160).replace(/\\s+/g, " ");
          hits.push({ id: s.id, title: s.title, group: s.group, snippet });
        }
      }
      titleEl.textContent = 'Busca: "' + searchInput.value + '" (' + hits.length + ' seções)';
      contentEl.innerHTML =
        "<div class='search-results'><h2>Resultados da Busca (" + hits.length + ")</h2>" +
        (hits.length
          ? hits.map((h) =>
              "<div class='search-item' data-id='" + h.id + "'><strong>" + escapeHtml(h.title) +
              "</strong> <small>(" + escapeHtml(h.group) + ")</small><br/><span>..." +
              escapeHtml(h.snippet) + "...</span></div>"
            ).join("")
          : "<p>Nenhuma ocorrência encontrada.</p>") +
        "</div>";
      contentEl.querySelectorAll(".search-item").forEach((el) => {
        el.onclick = () => {
          searchInput.value = "";
          selectSection(el.getAttribute("data-id"));
        };
      });
    });

    selectSection(SECTIONS[0].id);
    window.addEventListener("load", () => {
      if (window.marked && !contentEl.querySelector("table") && SECTIONS.find((s) => s.id === currentId)?.kind !== "code") {
        selectSection(currentId);
      } else {
        renderMermaidNow();
        renderMathNow();
      }
    });
  </script>
</body>
</html>`;
}

function main() {
  console.log("======================================================================");
  console.log("  AUDITORIA E COMPILAÇÃO — BÍBLIA INTEGRADA DA ECONOMIA");
  console.log("======================================================================\n");

  const sections = [];
  let totalWords = 0;
  let totalQuestions = 0;
  let totalAnswers = 0;
  let totalCodeLines = 0;
  let hasErrors = false;

  const frontMatter = [
    { id: "prefacio", title: "Prefácio e Metodologia", relPath: "prefacio_e_metodologia.md", group: "Abertura" },
    { id: "sumario", title: "Sumário Analítico", relPath: "SUMARIO.md", group: "Abertura" },
    { id: "bibliografia", title: "Catálogo Canônico (Bíblias)", relPath: "bibliografia_canone.md", group: "Abertura" },
    { id: "apendice_consultoria", title: "Playbook de Consultoria, Antitruste e Conselho", relPath: "apendice_playbook_consultoria_decisao.md", group: "Apêndice Executivo" },
  ];

  for (const fm of frontMatter) {
    const content = readText(fm.relPath);
    const words = countWords(content);
    totalWords += words;
    sections.push({
      id: fm.id,
      title: fm.title,
      group: fm.group,
      kind: "markdown",
      relPath: fm.relPath,
      badge: `${Math.round(words / 100) / 10}k pal.`,
      content,
    });
  }

  console.log(`1) AUDITORIA DOS ${CHAPTERS.length} CAPÍTULOS (TEXTO PRINCIPAL):`);
  for (const c of CHAPTERS) {
    const text = readText(c.chapterFile);
    const words = countWords(text);
    const lines = countLines(text);
    const placeholders = checkPlaceholders(text);
    totalWords += words;
    if (words < 4000 || placeholders > 0) hasErrors = true;
    console.log(
      `   [Cap ${c.num}] ${words.toLocaleString("pt-BR")} palavras | ${lines} linhas | placeholders: ${placeholders} -> ${words >= 4000 && placeholders === 0 ? "OK" : "ALERTA"}`
    );
    sections.push({
      id: `cap${c.num}`,
      title: c.shortTitle,
      group: "Capítulos (Teoria, Dossiês & Provas)",
      kind: "markdown",
      relPath: c.chapterFile,
      badge: `${(words / 1000).toFixed(1)}k pal.`,
      content: text,
    });
  }

  console.log(`\n2) AUDITORIA DOS ${CHAPTERS.length} BANCOS DE 100 QUESTÕES CONTEXTUALIZADAS + GABARITOS:`);
  for (const c of CHAPTERS) {
    const text = readText(c.questionsFile);
    const audit = auditQuestionBank(text, c.num);
    totalWords += audit.words;
    totalQuestions += audit.uniqueQuestions;
    totalAnswers += audit.uniqueAnswers;
    if (!audit.ok) hasErrors = true;
    console.log(
      `   [Cap ${c.num}] Questões: ${audit.uniqueQuestions}/100 (total matches ${audit.questionsCount}) | Gabaritos: ${audit.uniqueAnswers}/100 (total matches ${audit.answersCount}) | ${audit.words.toLocaleString("pt-BR")} palavras -> ${audit.ok ? "OK" : "ERRO"}`
    );
    if (!audit.ok) {
      console.log(`      Faltando Questões: ${JSON.stringify(audit.missingQ)} | Faltando Gabaritos: ${JSON.stringify(audit.missingG)}`);
    }
    sections.push({
      id: `q${c.num}`,
      title: `Cap. ${c.num} — 100 Estudos de Caso`,
      group: "Bancos de 100 Questões (900 Casos)",
      kind: "questions",
      relPath: c.questionsFile,
      badge: `${audit.uniqueQuestions} casos`,
      content: text,
    });
  }

  console.log(`\n3) AUDITORIA DOS ${CHAPTERS.length} PROJETOS PRÁTICOS EM PYTHON:`);
  for (const c of CHAPTERS) {
    const code = readText(c.codeFile);
    const lines = countLines(code);
    totalCodeLines += lines;
    console.log(`   [Cap ${c.num}] ${path.basename(c.codeFile)} -> ${lines} linhas`);
    sections.push({
      id: `py${c.num}`,
      title: c.codeTitle,
      group: "Projetos Práticos (Python)",
      kind: "code",
      relPath: c.codeFile,
      badge: `${lines} linhas`,
      content: code,
    });
  }

  const stats = { totalWords, totalQuestions, totalAnswers, totalCodeLines };
  const html = buildHtml(sections, stats);

  // Validação automática de sintaxe do <script> inline gerado e do JSON embutido
  const dataMatch = html.match(/<script id="bookData" type="application\/json">([\s\S]*?)<\/script>/);
  const inlineMatch = html.match(/<script>([\s\S]*?)<\/script>/);
  if (!dataMatch || !inlineMatch) {
    throw new Error("Falha estrutural ao localizar scripts no HTML compilado.");
  }
  JSON.parse(dataMatch[1]);
  new Function(inlineMatch[1]);

  const outPath = path.join(ROOT, "dist", "biblia_da_economia.html");
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, html, "utf8");

  const sizeMb = (fs.statSync(outPath).size / (1024 * 1024)).toFixed(2);
  const expectedQ = CHAPTERS.length * 100;
  console.log("\n======================================================================");
  console.log(`  TOTAL DE PALAVRAS DA OBRA : ${totalWords.toLocaleString("pt-BR")}`);
  console.log(`  TOTAL DE QUESTÕES ÚNICAS  : ${totalQuestions} / ${expectedQ}`);
  console.log(`  TOTAL DE GABARITOS ÚNICOS : ${totalAnswers} / ${expectedQ}`);
  console.log(`  TOTAL DE CÓDIGO PYTHON    : ${totalCodeLines.toLocaleString("pt-BR")} linhas (${CHAPTERS.length} projetos)`);
  console.log(`  HTML COMPILADO            : dist/biblia_da_economia.html (${sizeMb} MB)`);
  console.log(`  STATUS GLOBAL             : ${hasErrors ? "REVISAR ALERTAS" : "100% APROVADO"}`);
  console.log("======================================================================");

  if (hasErrors) {
    process.exitCode = 1;
  }
}

main();
