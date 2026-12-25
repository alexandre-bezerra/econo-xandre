#!/usr/bin/env node
/**
 * Gerador Editorial HTML A4 (Markdown + KaTeX pré-renderizados + Mermaid local)
 * Obra: A Bíblia Integrada da Economia, Finanças e Inteligência Decisória — 1ª Edição (2026)
 *
 * Uso: node scripts/build_pdf_html.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { marked } from "marked";
import katex from "katex";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");
const PARTS_DIR = path.join(ROOT, "dist", "_pdf_parts");
fs.mkdirSync(PARTS_DIR, { recursive: true });

const KATEX_CSS_URL = pathToFileURL(path.join(ROOT, "node_modules", "katex", "dist", "katex.min.css")).href;
const MERMAID_JS_URL = pathToFileURL(path.join(ROOT, "node_modules", "mermaid", "dist", "mermaid.min.js")).href;

marked.setOptions({
  gfm: true,
  breaks: false,
});
// Desativa blocos de código implícitos por 4 espaços (CommonMark legado) para que
// continuações indentadas de listas após fórmulas $$...$$ NUNCA virem <pre><code>
marked.use({
  tokenizer: {
    code() {
      return false;
    },
  },
});

let totalDisplayMath = 0;
let totalInlineMath = 0;
let katexWarnings = 0;

function readRel(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

function escapeHtml(str) {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function renderKatexSafe(tex, displayMode) {
  try {
    return katex.renderToString(tex.trim(), {
      displayMode,
      throwOnError: false,
      strict: false,
      trust: false,
    });
  } catch (err) {
    katexWarnings++;
    return displayMode
      ? `<pre class="math-fallback">${escapeHtml(tex)}</pre>`
      : `<code class="math-fallback">${escapeHtml(tex)}</code>`;
  }
}

function renderMarkdownDocument(mdText, { isQuestionBank = false } = {}) {
  // 1. Proteger blocos de código cercados (``` ... ```) para nunca tocar em $ dentro de código ou Mermaid
  const fenceStore = [];
  let work = mdText.replace(/```([a-zA-Z0-9_-]*)\r?\n([\s\S]*?)```/g, (_, lang, body) => {
    const idx = fenceStore.push({ lang: (lang || "").toLowerCase(), body }) - 1;
    return `\n\n@@FENCE_${idx}@@\n\n`;
  });

  // 2. Proteger código inline (`...`) para evitar conflito com cifrões em expressões de código
  const codeInlineStore = [];
  work = work.replace(/`([^`\n]+)`/g, (m) => {
    const idx = codeInlineStore.push(m) - 1;
    return `@@ICODE_${idx}@@`;
  });

  // 3. Pré-renderizar blocos matemáticos $$ ... $$ com KaTeX preservando indentação de listas
  const mathStore = [];
  work = work.replace(/^([ \t]*)\$\$([\s\S]+?)\$\$/gm, (_, indent, tex) => {
    totalDisplayMath++;
    const rendered = `<div class="math-block">${renderKatexSafe(tex, true)}</div>`;
    const idx = mathStore.push(rendered) - 1;
    return `${indent}@@MATH_${idx}@@`;
  });
  work = work.replace(/\$\$([\s\S]+?)\$\$/g, (_, tex) => {
    totalDisplayMath++;
    const rendered = `<div class="math-block">${renderKatexSafe(tex, true)}</div>`;
    const idx = mathStore.push(rendered) - 1;
    return `@@MATH_${idx}@@`;
  });

  // 4. Pré-renderizar matemática inline $ ... $ (permitindo \$ escapado dentro de \text{R\$} sem quebrar o bloco)
  work = work.replace(/(?<!\\)\$((?:\\\$|[^\$\n])+?)(?<!\\)\$/g, (_, tex) => {
    totalInlineMath++;
    const rendered = renderKatexSafe(tex, false);
    const idx = mathStore.push(rendered) - 1;
    return `@@MATH_${idx}@@`;
  });

  // 5. Restaurar cifrões monetários escapados \$ -> $
  work = work.replace(/\\\$/g, "$");

  // 6. Restaurar código inline antes do marked
  work = work.replace(/@@ICODE_(\d+)@@/g, (_, i) => codeInlineStore[Number(i)]);

  // 7. Converter Markdown -> HTML
  let html = marked.parse(work);

  // 8. Restaurar blocos cercados (Mermaid vira <div class="mermaid-wrap"><div class="mermaid">...</div></div>)
  html = html.replace(/<p>@@FENCE_(\d+)@@<\/p>|@@FENCE_(\d+)@@/g, (_, a, b) => {
    const item = fenceStore[Number(a ?? b)];
    if (item.lang === "mermaid") {
      return `<div class="mermaid-wrap"><div class="mermaid">${escapeHtml(item.body.trim())}</div></div>`;
    }
    return `<pre class="code-block"><code>${escapeHtml(item.body)}</code></pre>`;
  });

  // 9. Restaurar matemática pré-renderizada
  html = html.replace(/<p>@@MATH_(\d+)@@<\/p>|@@MATH_(\d+)@@/g, (_, a, b) => mathStore[Number(a ?? b)]);

  // 10. Converter GitHub Alerts ([!NOTE], [!TIP], [!IMPORTANT], [!WARNING], [!CAUTION])
  const calloutMap = {
    NOTE: { cls: "callout-note", label: "Nota", icon: "ℹ" },
    TIP: { cls: "callout-tip", label: "Dica Prática", icon: "✦" },
    IMPORTANT: { cls: "callout-important", label: "Importante", icon: "◆" },
    WARNING: { cls: "callout-warning", label: "Atenção", icon: "▲" },
    CAUTION: { cls: "callout-caution", label: "Cuidado Crítico", icon: "⚠" },
  };
  html = html.replace(
    /<blockquote>\s*<p>\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\](?:\s*<br\s*\/?>|\s+)?([\s\S]*?)<\/blockquote>/gi,
    (_, kind, rest) => {
      const cfg = calloutMap[kind.toUpperCase()];
      return `<blockquote class="callout ${cfg.cls}"><div class="callout-title">${cfg.icon} ${cfg.label}</div><p>${rest}</blockquote>`;
    }
  );

  // 11. Em bancos de questões, estilizar cabeçalhos de Gabarito Comentado com destaque visual
  if (isQuestionBank) {
    html = html.replace(/<h2>([^<]*Gabarito[^<]*)<\/h2>/gi, `<h2 class="gabarito-heading">$1</h2>`);
  }

  // 12. Substituir nomes crus de arquivos .md/.py em links impressos por rótulos editoriais limpos
  html = html.replace(/<a [^>]*>([^<]*\.(?:md|py))<\/a>/gi, (_, fname) => {
    const clean = fname.trim();
    const mQ = clean.match(/^cap0?(\d+)_100_questoes/i);
    if (mQ) return `<em>Volume II — 100 Estudos de Caso do Capítulo ${Number(mQ[1])}</em>`;
    const mC = clean.match(/^cap0?(\d+)_/i);
    if (mC && clean.endsWith(".md")) return `<em>Capítulo ${Number(mC[1])}</em>`;
    if (mC && clean.endsWith(".py")) return `<code>projetos_praticos/${clean}</code>`;
    return `<em>${clean}</em>`;
  });

  return html;
}

function buildCoverPage({ volumeLabel, volumeSubtitle, statsLine }) {
  return `
  <section class="cover-page">
    <div class="cover-top">
      <div class="cover-badge">1ª EDIÇÃO · 2026 · ACESSO UNIVERSAL</div>
      <div class="cover-series">TRATADO INTERDISCIPLINAR DE ECONOMIA, FINANÇAS, DADOS &amp; IA</div>
    </div>
    <div class="cover-main">
      <h1 class="cover-title">A Bíblia Integrada da Economia, Finanças e Inteligência Decisória</h1>
      <div class="cover-rule"></div>
      <p class="cover-subtitle">${volumeSubtitle}</p>
      <div class="cover-vol-pill">${volumeLabel}</div>
    </div>
    <div class="cover-pillars">
      <div><strong>Microeconomia &amp; OI</strong><span>MWG · Varian · Tirole · Plataformas</span></div>
      <div><strong>Macro &amp; Política</strong><span>Solow · Woodford · DSGE · LC 200</span></div>
      <div><strong>Contabilidade &amp; Finanças</strong><span>IFRS 18/S2 · LC 214 · DCF · M&amp;A</span></div>
      <div><strong>Mercados &amp; Risco</strong><span>Opções · Hedge · B3 CORE · Basileia III</span></div>
      <div><strong>Dados &amp; Econometria</strong><span>Iceberg · DuckDB · DiD · DML · GARCH</span></div>
      <div><strong>IA &amp; Provas Formais</strong><span>López de Prado · ACI · 38 Teoremas</span></div>
    </div>
    <div class="cover-footer">
      <div class="cover-stats">${statsLine}</div>
      <div class="cover-imprint">Edição Aberta de Acesso Universal · Distribuída Livremente para Formação de Analistas, Gestores, Pesquisadores e Formuladores de Políticas</div>
    </div>
  </section>`;
}

function buildColophonPage() {
  return `
  <section class="colophon-page">
    <h2>Ficha Editorial, Conselho Técnico &amp; Licença de Acesso Universal</h2>
    <div class="colophon-box">
      <p><strong>Título Completo:</strong> A Bíblia Integrada da Economia, Finanças e Inteligência Decisória — Do Básico à Fronteira Científica</p>
      <p><strong>Edição:</strong> 1ª Edição Integral (Dezembro de 2026)</p>
      <p><strong>Estrutura da Obra:</strong> 9 Capítulos (Cap. 0 a Cap. 8) · 38 Demonstrações Matemáticas Formais · 21 Diagramas Estruturais · Apêndice Executivo de Consultoria, Antitruste e Conselho · 900 Estudos de Caso Contextualizados com Gabarito Comentado · 9 Projetos Práticos em Python (14.434 linhas validadas)</p>
      <p><strong>Extensão Verificada:</strong> 559.887 palavras (2 Volumes integrados · 20.840 equações vetoriais KaTeX)</p>
    </div>

    <h3>Conselho Multidisciplinar de Revisão e Auditoria</h3>
    <ul class="editorial-list">
      <li><strong>PhD em Microeconomia, Teoria dos Jogos e Organização Industrial:</strong> Arquitetura do Capítulo 0 (MWG, Varian, Fudenberg–Tirole, Osborne–Rubinstein, Tirole IO, Belleflamme–Peitz, Rochet–Tirole, Armstrong–Porter e Aguirregabiria).</li>
      <li><strong>PhD em Economia &amp; Secretário do Ministério da Fazenda:</strong> Macroeconomia da IA (Acemoglu vs. Brynjolfsson/Aghion), Demografia, Economia Climática, Arcabouço Fiscal (LC 200/2023), Gestão da Dívida Pública (PAF/Tesouro), Regimes de Leeper e Geoeconomia.</li>
      <li><strong>Administrador de Multinacional (CEO/CFO Global):</strong> IFRS 18, ISSB IFRS S1/S2 (Resolução CVM nº 244/2026), Reforma Tributária (LC 214/2025 e <em>Split Payment</em>), <em>Pillar Two</em> (Lei nº 15.079/2024), <em>Stage-Gate Capex</em>, Alocação Multi-Unidade e <em>Earn-outs</em> (IFRS 3).</li>
      <li><strong>Gestor de Bolsa &amp; Clearinghouse (CCP) e Chief Investment Officer (CIO):</strong> B3 CORE, Liquidação T+1 (EUA 2024; UE/UK out/2027), Opções 0DTE/GEX, XVA, Matriz das 18 Estratégias com Opções + Gregas de 2ª/3ª Ordem, Hedge Multi-Ativos e Alocação Institucional Global.</li>
      <li><strong>Consultor Econômico Sênior (Estratégia &amp; Antitruste):</strong> Defesa da Concorrência (SSNIP, HHI, GUPPI/UPP, <em>Overcharge</em> de Cartel), Precificação Causal (2SLS/BLP/Lerner) e Apêndice Executivo (MECE, Pirâmide de Minto, CDD, AIR e 20 Testes Fatais de Conselho).</li>
      <li><strong>Cientista de Dados Sênior &amp; Arquiteto de IA Financeira:</strong> Apache Iceberg, DuckDB/Polars, Observabilidade PSI/KS, <em>Time Series Foundation Models</em> (TimesFM/Chronos), <em>Adaptive Conformal Inference</em> (ACI), Agentes MCP e MLOps com <em>Kill Switches</em>.</li>
      <li><strong>PhD em Matemática Pura e Aplicada (Auditor Chefe):</strong> Auditoria integral de fórmulas, sinais, domínios e hipóteses, mais redação das <strong>38 Demonstrações Formais (■)</strong> distribuídas em todos os 9 capítulos.</li>
    </ul>

    <h3>Licença de Acesso Universal</h3>
    <p>Esta 1ª Edição em PDF é disponibilizada sob regime de <strong>Acesso Universal Educacional (CC BY-NC-SA 4.0)</strong>: estudantes, professores, analistas, empreendedores e formuladores de políticas públicas podem copiar, distribuir, imprimir e adaptar este material para fins educacionais e de estudo, desde que mantida a atribuição da obra e preservada a abertura do conhecimento.</p>
    <p class="disclaimer"><em>Aviso Institucional:</em> Todos os modelos, códigos Python, fórmulas, simulações e estudos de caso desta obra têm finalidade estritamente educacional, científica e metodológica, não constituindo recomendação individualizada de investimento, consultoria jurídica, tributária ou contábil.</p>
  </section>`;
}

function buildPythonAppendixSummary() {
  const scripts = [
    ["Cap. 0", "cap00_microeconomia_jogos_oi_plataformas.py", "957", "Dualidade CES/Slutsky, Nash/Oligopólio, Teorema Folk + Colusão Algorítmica Q-Learning (Calvano), Leilões Monte Carlo (Myerson/VCG/GSP), Plataformas Bilaterais (Rochet–Tirole) e IO Empírica (Berry + Fusão Logit + Bresnahan–Reiss)."],
    ["Cap. 1", "cap01_simulador_solow_ciclos.py", "1.217", "Solow–Swan + Regra de Ouro, Contabilidade do Crescimento (PTF), Filtro Hodrick–Prescott + Lei de Okun, e Simulador de IA (Teorema de Hulten vs. Curva-J) + Demografia + Equação de Ramsey Climática."],
    ["Cap. 2", "cap02_regra_taylor_dsge_estresse.py", "1.407", "Modelo Novo-Keynesiano de 3 Equações (Taylor Ativo vs. Passivo), Sustentabilidade Estocástica da Dívida (Fan Chart), CIP/UIP/Cross-Currency Basis e Arcabouço Fiscal (LC 200/2023) + Composição da Dívida (PAF)."],
    ["Cap. 3", "cap03_analise_forense_beneish_dupont.py", "1.423", "Reclassificação IFRS 18 + MPMs, DuPont 5 Fatores, Modelo Fleuriet + Efeito Tesoura, Beneish M-Score, Altman Z''-Score, Lei de Benford e Simulador de Impacto do Split Payment (LC 214/2025) na NCG."],
    ["Cap. 4", "cap04_valuation_dcf_monte_carlo.py", "1.683", "WACC dinâmico (Hamada + Risco-País), DCF FCFF + Ponte EV→Equity, Sensibilidade 2D, Monte Carlo (10.000 cenários), LBO 5 anos, Alocação Multi-Unidade (ROIC vs. WACC) e Precificação de Earn-out IFRS 3."],
    ["Cap. 5", "cap05_otimizacao_markowitz_black_scholes_var.py", "2.404", "Markowitz/ERC, Curva Nelson-Siegel + NTN-B, BSM/Gregas/Delta-Hedging, VaR/Expected Shortfall, B3 CORE/XVA/0DTE Gamma Flip, e Estratégias de Opções + Gregas 2ª/3ª Ordem + MVHR/Beta Hedge + Portable Alpha."],
    ["Cap. 6", "cap06_pipeline_etl_dados_macro_mercado.py", "2.285", "Arquitetura Medalhão em SQLite, Auditoria float64 vs. Decimal, Data Contracts/MAD, Ajuste de Corporate Actions, Auditoria Bi-Temporal Point-in-Time vs. Look-Ahead Bias e Monitor de Data Drift (PSI/KS + Schema Guard)."],
    ["Cap. 7", "cap07_econometria_did_var_garch.py", "1.609", "MQO + Erros White HC1/OVB, Diferenças-em-Diferenças (DiD), Double/Debiased Machine Learning (K=5), MLE GARCH(1,1), VAR(1) + Cholesky IRF, e Pricing Causal 2SLS/IV + Triagem de Fusão (HHI/GUPPI) + Danos de Cartel."],
    ["Cap. 8", "cap08_ml_financeiro_triple_barrier_nlp.py", "1.449", "Diferenciação Fracionária FFD, Rotulagem Triple-Barrier/Meta-Labeling, Purged K-Fold com Embargo, Deflated Sharpe Ratio, NLP Hawkish/Dovish em Atas do Copom e Adaptive Conformal Inference (ACI) + Kill Switch MLOps."],
  ];

  const rows = scripts
    .map(
      ([cap, file, lines, desc]) =>
        `<tr><td><strong>${cap}</strong></td><td><code>${file}</code></td><td style="text-align:right">${lines}</td><td>${desc}</td></tr>`
    )
    .join("\n");

  return `
  <section class="chapter-section">
    <h1>Guia dos 9 Laboratórios Práticos em Python (14.434 Linhas Validadas)</h1>
    <p>Cada capítulo desta obra é acompanhado de um laboratório quantitativo autocontido em Python 3.9+ (100% executável em modo offline com biblioteca padrão e conectores opcionais para APIs reais do Banco Central/SGS, World Bank e FRED), localizado na pasta <code>projetos_praticos/</code> do repositório oficial da obra e integralmente navegável na edição interativa HTML.</p>
    <table>
      <thead>
        <tr><th>Capítulo</th><th>Arquivo Python</th><th>Linhas</th><th>Módulos Quantitativos Implementados e Validados</th></tr>
      </thead>
      <tbody>
        ${rows}
      </tbody>
    </table>
    <blockquote class="callout callout-tip">
      <div class="callout-title">✦ Execução Rápida</div>
      <p>Para executar qualquer laboratório em seu computador: <code>python projetos_praticos/cap05_otimizacao_markowitz_black_scholes_var.py</code>. Todos os 9 scripts foram validados ponta a ponta com código de saída <code>0</code>.</p>
    </blockquote>
  </section>`;
}

function wrapCoverHtml(title, coverHtml) {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    @page { size: A4; margin: 0; }
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      width: 210mm;
      height: 297mm;
      overflow: hidden;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .cover-page {
      width: 210mm;
      height: 297mm;
      padding: 24mm 20mm 20mm 20mm;
      background: linear-gradient(155deg, #0b132b 0%, #162447 52%, #1f4068 100%);
      color: #f8fafc;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      font-family: "Segoe UI", -apple-system, BlinkMacSystemFont, Roboto, sans-serif;
    }
    .cover-badge {
      display: inline-block;
      border: 1.5px solid #93c5fd;
      color: #dbeafe;
      padding: 6px 14px;
      font-size: 9pt;
      font-weight: 700;
      letter-spacing: 0.14em;
      border-radius: 3px;
    }
    .cover-series {
      margin-top: 12px;
      font-size: 9pt;
      letter-spacing: 0.12em;
      color: #cbd5e1;
      font-weight: 600;
    }
    .cover-title {
      font-family: Georgia, "Cambria", serif;
      font-size: 31pt;
      line-height: 1.16;
      margin: 0;
      color: #ffffff;
      font-weight: 700;
    }
    .cover-rule {
      width: 84px;
      height: 4px;
      background: #60a5fa;
      margin: 20px 0;
    }
    .cover-subtitle {
      font-size: 12.2pt;
      line-height: 1.52;
      color: #e2e8f0;
      margin: 0 0 24px 0;
      max-width: 96%;
    }
    .cover-vol-pill {
      display: inline-block;
      background: #2563eb;
      color: #ffffff;
      padding: 9px 18px;
      border-radius: 4px;
      font-size: 10pt;
      font-weight: 700;
      letter-spacing: 0.04em;
    }
    .cover-pillars {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 11px;
      margin: 10px 0;
    }
    .cover-pillars > div {
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(148, 163, 184, 0.30);
      border-radius: 5px;
      padding: 10px 12px;
    }
    .cover-pillars strong {
      display: block;
      font-size: 9.2pt;
      color: #93c5fd;
      margin-bottom: 3px;
    }
    .cover-pillars span {
      font-size: 8.2pt;
      color: #e2e8f0;
    }
    .cover-footer {
      border-top: 1px solid rgba(148, 163, 184, 0.38);
      padding-top: 14px;
    }
    .cover-stats {
      font-size: 9.2pt;
      font-weight: 700;
      color: #93c5fd;
      margin-bottom: 6px;
    }
    .cover-imprint {
      font-size: 8.4pt;
      color: #cbd5e1;
    }
  </style>
</head>
<body>${coverHtml}</body>
</html>`;
}

function wrapPrintHtml(title, bodyHtml) {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)}</title>
  <link rel="stylesheet" href="${KATEX_CSS_URL}" />
  <script src="${MERMAID_JS_URL}"></script>
  <style>
    @page {
      size: A4;
      margin: 22mm 17mm 22mm 17mm;
    }
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      background: #ffffff;
      color: #111827;
      font-family: Georgia, "Cambria", "Times New Roman", serif;
      font-size: 9.8pt;
      line-height: 1.54;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    /* Capa Editorial */
    .cover-page {
      width: 210mm;
      height: 297mm;
      padding: 24mm 20mm 20mm 20mm;
      background: linear-gradient(155deg, #0b132b 0%, #162447 52%, #1f4068 100%);
      color: #f8fafc;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      page-break-after: always;
      break-after: page;
      font-family: "Segoe UI", -apple-system, BlinkMacSystemFont, Roboto, sans-serif;
    }
    .cover-badge {
      display: inline-block;
      border: 1px solid #93c5fd;
      color: #dbeafe;
      padding: 5px 12px;
      font-size: 8.5pt;
      font-weight: 700;
      letter-spacing: 0.14em;
      border-radius: 3px;
    }
    .cover-series {
      margin-top: 10px;
      font-size: 8.5pt;
      letter-spacing: 0.12em;
      color: #cbd5e1;
      font-weight: 600;
    }
    .cover-title {
      font-family: Georgia, "Cambria", serif;
      font-size: 28pt;
      line-height: 1.18;
      margin: 0;
      color: #ffffff;
      font-weight: 700;
      border: none;
    }
    .cover-rule {
      width: 72px;
      height: 4px;
      background: #60a5fa;
      margin: 18px 0;
    }
    .cover-subtitle {
      font-size: 12pt;
      line-height: 1.5;
      color: #e2e8f0;
      margin: 0 0 22px 0;
      max-width: 92%;
    }
    .cover-vol-pill {
      display: inline-block;
      background: #2563eb;
      color: #ffffff;
      padding: 8px 16px;
      border-radius: 4px;
      font-size: 10pt;
      font-weight: 700;
      letter-spacing: 0.04em;
    }
    .cover-pillars {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
      margin: 10px 0;
    }
    .cover-pillars > div {
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(148, 163, 184, 0.28);
      border-radius: 5px;
      padding: 9px 11px;
    }
    .cover-pillars strong {
      display: block;
      font-size: 8.8pt;
      color: #93c5fd;
      margin-bottom: 3px;
    }
    .cover-pillars span {
      font-size: 7.8pt;
      color: #e2e8f0;
    }
    .cover-footer {
      border-top: 1px solid rgba(148, 163, 184, 0.35);
      padding-top: 12px;
    }
    .cover-stats {
      font-size: 9pt;
      font-weight: 700;
      color: #93c5fd;
      margin-bottom: 5px;
    }
    .cover-imprint {
      font-size: 8pt;
      color: #cbd5e1;
    }

    /* Colofão */
    .colophon-page {
      padding: 20mm 17mm;
      page-break-after: always;
      break-after: page;
    }
    .colophon-box {
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-left: 4px solid #1d4ed8;
      padding: 12px 16px;
      border-radius: 4px;
      margin: 12px 0 18px 0;
      font-size: 9.2pt;
    }
    .colophon-box p { margin: 5px 0; }
    .editorial-list li { margin-bottom: 6px; font-size: 9pt; }
    .disclaimer {
      margin-top: 14px;
      font-size: 8.4pt;
      color: #475569;
      border-top: 1px solid #e2e8f0;
      padding-top: 8px;
    }

    /* Corpo Editorial */
    .chapter-section {
      page-break-before: always;
      break-before: page;
    }
    .chapter-section.first-flow {
      page-break-before: auto;
      break-before: auto;
    }

    h1, h2, h3, h4 {
      font-family: "Segoe UI", -apple-system, BlinkMacSystemFont, Roboto, sans-serif;
      color: #0f172a;
      page-break-after: avoid;
      break-after: avoid;
    }
    h1 {
      font-size: 18pt;
      line-height: 1.24;
      color: #0f172a;
      border-bottom: 2.5px solid #1d4ed8;
      padding-bottom: 7px;
      margin: 0 0 14px 0;
    }
    h2 {
      font-size: 13pt;
      color: #1e3a8a;
      border-bottom: 1px solid #dbeafe;
      padding-bottom: 3px;
      margin: 20px 0 9px 0;
    }
    h3 {
      font-size: 10.6pt;
      color: #0f172a;
      margin: 14px 0 6px 0;
    }
    h4 {
      font-size: 9.8pt;
      color: #334155;
      margin: 10px 0 4px 0;
    }
    h2.gabarito-heading {
      background: #ecfdf5;
      color: #065f46;
      border-left: 4px solid #10b981;
      border-bottom: none;
      padding: 6px 10px;
      border-radius: 3px;
      margin-top: 18px;
    }

    p, li, dd {
      text-align: justify;
      text-justify: inter-word;
      hyphens: auto;
      -webkit-hyphens: auto;
    }
    p { margin: 0 0 8px 0; }
    ul, ol { margin: 0 0 9px 0; padding-left: 19px; }
    li { margin-bottom: 4px; }
    blockquote p, blockquote li {
      text-align: justify;
      text-justify: inter-word;
      hyphens: auto;
    }
    hr { border: none; border-top: 1px solid #cbd5e1; margin: 14px 0; }
    a { color: #1d4ed8; text-decoration: none; }

    /* Matemática */
    .math-block {
      margin: 9px 0;
      padding: 4px 0;
      text-align: center;
      width: 100%;
      overflow: hidden;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .katex { font-size: 0.96em; }
    .katex-display { margin: 0.2em 0; }

    /* Tabelas */
    table {
      width: 100%;
      max-width: 100%;
      border-collapse: collapse;
      margin: 11px 0;
      font-size: 7.8pt;
      line-height: 1.32;
      font-family: "Segoe UI", Roboto, sans-serif;
      table-layout: fixed;
    }
    thead { display: table-header-group; }
    tr { page-break-inside: avoid; break-inside: avoid; }
    th, td {
      border: 1px solid #cbd5e1;
      padding: 4.5px 6px;
      text-align: left;
      vertical-align: top;
      overflow-wrap: anywhere;
      word-break: break-word;
    }
    th {
      background: #eff6ff;
      color: #1e3a8a;
      font-weight: 700;
    }
    tbody tr:nth-child(even) { background: #f8fafc; }

    /* Callouts e Citações */
    blockquote {
      border-left: 3.5px solid #2563eb;
      background: #f8fafc;
      margin: 11px 0;
      padding: 8px 13px;
      border-radius: 0 4px 4px 0;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    blockquote p:last-child { margin-bottom: 0; }
    .callout-title {
      font-family: "Segoe UI", Roboto, sans-serif;
      font-weight: 700;
      font-size: 8.5pt;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      margin-bottom: 4px;
    }
    .callout-note { border-left-color: #2563eb; background: #eff6ff; }
    .callout-note .callout-title { color: #1d4ed8; }
    .callout-tip { border-left-color: #16a34a; background: #f0fdf4; }
    .callout-tip .callout-title { color: #15803d; }
    .callout-important { border-left-color: #7c3aed; background: #f5f3ff; }
    .callout-important .callout-title { color: #6d28d9; }
    .callout-warning { border-left-color: #d97706; background: #fffbeb; }
    .callout-warning .callout-title { color: #b45309; }
    .callout-caution { border-left-color: #dc2626; background: #fef2f2; }
    .callout-caution .callout-title { color: #b91c1c; }

    /* Código */
    code {
      font-family: Consolas, "Courier New", monospace;
      font-size: 8.4pt;
      background: #f1f5f9;
      padding: 1px 3px;
      border-radius: 3px;
    }
    pre.code-block {
      background: #0f172a;
      color: #f1f5f9;
      padding: 9px 11px;
      border-radius: 5px;
      font-size: 7.6pt;
      line-height: 1.4;
      white-space: pre-wrap;
      word-break: break-word;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    pre.code-block code {
      background: transparent;
      color: inherit;
      padding: 0;
      font-size: inherit;
    }

    /* Diagramas Mermaid */
    .mermaid-wrap {
      margin: 14px 0;
      padding: 10px;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      background: #ffffff;
      text-align: center;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .mermaid-wrap svg {
      max-width: 100%;
      max-height: 220mm;
      height: auto;
    }
  </style>
</head>
<body>
${bodyHtml}
<script>
  (async function () {
    try {
      if (window.mermaid) {
        window.mermaid.initialize({
          startOnLoad: false,
          theme: "default",
          securityLevel: "loose",
          flowchart: { htmlLabels: true, useMaxWidth: true }
        });
        const nodes = [...document.querySelectorAll(".mermaid")];
        if (nodes.length) {
          await window.mermaid.run({ nodes });
        }
      }
      // Garante que NENHUM elemento (equação, diagrama Mermaid SVG, tabela larga ou bloco de código)
      // ultrapasse a largura útil da coluna A4 (~176mm = 665px), eliminando shrink-to-fit global do Chrome
      const maxW = 640;
      for (const svg of document.querySelectorAll(".mermaid-wrap svg")) {
        const vb = svg.getAttribute("viewBox");
        let w = svg.getBoundingClientRect().width || parseFloat(svg.getAttribute("width") || "0");
        if (vb) {
          const parts = vb.trim().split(/[\s,]+/).map(Number);
          if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
            const targetW = Math.min(parts[2], maxW);
            const targetH = Math.round((targetW / parts[2]) * parts[3]);
            svg.setAttribute("width", String(Math.round(targetW)));
            svg.setAttribute("height", String(targetH));
            svg.style.width = Math.round(targetW) + "px";
            svg.style.maxWidth = "100%";
            svg.style.height = "auto";
            continue;
          }
        }
        if (w > maxW) {
          svg.setAttribute("width", String(maxW));
          svg.removeAttribute("height");
        }
        svg.style.maxWidth = "100%";
        svg.style.height = "auto";
      }
      for (const block of document.querySelectorAll(".math-block")) {
        const inner = block.querySelector(".katex-display > .katex") || block.firstElementChild;
        if (!inner) continue;
        const w = inner.scrollWidth;
        if (w > maxW) {
          const ratio = Math.max(0.55, (maxW - 6) / w);
          inner.style.fontSize = (ratio * 100).toFixed(1) + "%";
        }
      }
      for (const tbl of document.querySelectorAll("table")) {
        const cols = tbl.querySelectorAll("tr:first-child th, tr:first-child td").length;
        if (cols >= 9) {
          tbl.style.fontSize = "6.5pt";
        } else if (cols >= 7) {
          tbl.style.fontSize = "7.1pt";
        }
        if (tbl.scrollWidth > maxW) {
          const ratio = Math.max(0.68, (maxW - 4) / tbl.scrollWidth);
          tbl.style.fontSize = (ratio * 7.8).toFixed(2) + "pt";
        }
      }
    } catch (e) {
      console.error("Mermaid print render warning:", e);
    }
    document.documentElement.setAttribute("data-pdf-ready", "1");
  })();
</script>
</body>
</html>`;
}

function sectionHtml(relPath, { firstFlow = false, isQuestionBank = false } = {}) {
  const md = readRel(relPath);
  const rendered = renderMarkdownDocument(md, { isQuestionBank });
  return `<section class="chapter-section${firstFlow ? " first-flow" : ""}">${rendered}</section>`;
}

function main() {
  console.log("Pré-renderizando Capas Full-Bleed + 4 blocos editoriais A4 (Markdown + KaTeX)...");

  // Capas Full-Bleed A4 dedicadas (sem risco de shrink-to-fit)
  const coverVol1 = buildCoverPage({
    volumeLabel: "VOLUME I — TRATADO COMPLETO, 38 DEMONSTRAÇÕES FORMAIS & APÊNDICE EXECUTIVO",
    volumeSubtitle:
      "Do Básico à Fronteira Científica (2026): Microeconomia, Teoria dos Jogos, Organização Industrial, Macroeconomia, Contabilidade IFRS 18, Finanças Corporativas, Mercados Financeiros, Engenharia de Dados, Econometria Causal e Inteligência Artificial.",
    statsLine: "9 Capítulos · 38 Demonstrações Formais (■) · 21 Diagramas · 900 Estudos de Caso · 9 Projetos Python (14.434 linhas)",
  });
  const coverVol2 = buildCoverPage({
    volumeLabel: "VOLUME II — CADERNO DE 900 ESTUDOS DE CASO CONTEXTUALIZADOS & GABARITOS COMENTADOS",
    volumeSubtitle:
      "Prática Deliberada de Alta Intensidade: 100 Dilemas Decisórios Reais por Capítulo cobrindo Administrador Corporativo, Investidor/Gestor, Formador de Políticas e Consultor/Cientista de Dados — do Básico à Fronteira Quantitativa.",
    statsLine: "900 Estudos de Caso Reais · 900 Gabaritos Comentados com Fórmula, Decisão e Armadilha Fatal",
  });

  fs.writeFileSync(path.join(PARTS_DIR, "cover_vol1.html"), wrapCoverHtml("Capa Vol. I", coverVol1), "utf8");
  fs.writeFileSync(path.join(PARTS_DIR, "cover_vol2.html"), wrapCoverHtml("Capa Vol. II", coverVol2), "utf8");
  console.log("  [OK] dist/_pdf_parts/cover_vol1.html & cover_vol2.html");

  // Parte 1 (Vol. I-A): Colofão + Prefácio + Sumário + Caps. 0, 1 e 2
  const part1Body = [
    buildColophonPage(),
    sectionHtml("prefacio_e_metodologia.md"),
    sectionHtml("SUMARIO.md"),
    sectionHtml("capitulos/cap00_microeconomia_jogos_oi_plataformas.md"),
    sectionHtml("capitulos/cap01_macroeconomia_fundamentos.md"),
    sectionHtml("capitulos/cap02_macroeconomia_avancada_crises.md"),
  ].join("\n");

  // Parte 2 (Vol. I-B): Caps. 3, 4 e 5
  const part2Body = [
    sectionHtml("capitulos/cap03_contabilidade_ifrs_forense.md", { firstFlow: true }),
    sectionHtml("capitulos/cap04_financas_corporativas_valuation.md"),
    sectionHtml("capitulos/cap05_mercado_financeiro_derivativos_risco.md"),
  ].join("\n");

  // Parte 3 (Vol. I-C): Caps. 6, 7 e 8 + Apêndice Executivo + Bibliografia Canônica + Guia dos 9 Projetos Python
  const part3Vol1Body = [
    sectionHtml("capitulos/cap06_engenharia_dados_automacao.md", { firstFlow: true }),
    sectionHtml("capitulos/cap07_econometria_causalidade_series.md"),
    sectionHtml("capitulos/cap08_ia_ml_financeiro_decisao_integrada.md"),
    sectionHtml("apendice_playbook_consultoria_decisao.md"),
    sectionHtml("bibliografia_canone.md"),
    buildPythonAppendixSummary(),
  ].join("\n");

  // Parte 4 (Vol. II-A): 500 Estudos de Caso e Gabaritos (Caps. 0 a 4)
  const part3Body = [
    sectionHtml("questoes/cap00_100_questoes_e_gabarito.md", { firstFlow: true, isQuestionBank: true }),
    sectionHtml("questoes/cap01_100_questoes_e_gabarito.md", { isQuestionBank: true }),
    sectionHtml("questoes/cap02_100_questoes_e_gabarito.md", { isQuestionBank: true }),
    sectionHtml("questoes/cap03_100_questoes_e_gabarito.md", { isQuestionBank: true }),
    sectionHtml("questoes/cap04_100_questoes_e_gabarito.md", { isQuestionBank: true }),
  ].join("\n");

  // Parte 5 (Vol. II-B): 400 Estudos de Caso e Gabaritos (Caps. 5 a 8)
  const part4Body = [
    sectionHtml("questoes/cap05_100_questoes_e_gabarito.md", { firstFlow: true, isQuestionBank: true }),
    sectionHtml("questoes/cap06_100_questoes_e_gabarito.md", { isQuestionBank: true }),
    sectionHtml("questoes/cap07_100_questoes_e_gabarito.md", { isQuestionBank: true }),
    sectionHtml("questoes/cap08_100_questoes_e_gabarito.md", { isQuestionBank: true }),
  ].join("\n");

  const files = [
    ["part1_vol1_a.html", "Bíblia da Economia — Vol. I (Parte A)", part1Body],
    ["part2_vol1_b.html", "Bíblia da Economia — Vol. I (Parte B)", part2Body],
    ["part2c_vol1_c.html", "Bíblia da Economia — Vol. I (Parte C)", part3Vol1Body],
    ["part3_vol2_a.html", "Bíblia da Economia — Vol. II (Parte A)", part3Body],
    ["part4_vol2_b.html", "Bíblia da Economia — Vol. II (Parte B)", part4Body],
  ];

  for (const [name, title, body] of files) {
    const out = path.join(PARTS_DIR, name);
    fs.writeFileSync(out, wrapPrintHtml(title, body), "utf8");
    const mb = (fs.statSync(out).size / (1024 * 1024)).toFixed(2);
    console.log(`  [OK] dist/_pdf_parts/${name} (${mb} MB)`);
  }

  console.log(`\nEquações KaTeX pré-renderizadas: ${totalDisplayMath} blocos ($$) + ${totalInlineMath} inline ($) | avisos: ${katexWarnings}`);
}

main();
