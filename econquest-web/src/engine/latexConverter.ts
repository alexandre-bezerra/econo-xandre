import katex from 'katex';

const SUBSCRIPT_DIGITS: Record<string, string> = {
  '₀': '0',
  '₁': '1',
  '₂': '2',
  '₃': '3',
  '₄': '4',
  '₅': '5',
  '₆': '6',
  '₇': '7',
  '₈': '8',
  '₉': '9',
  '₊': '+',
  '₋': '-',
};

const SUPERSCRIPT_CHARS: Record<string, string> = {
  '⁰': '0',
  '¹': '1',
  '²': '2',
  '³': '3',
  '⁴': '4',
  '⁵': '5',
  '⁶': '6',
  '⁷': '7',
  '⁸': '8',
  '⁹': '9',
  '⁻': '-',
  '⁺': '+',
  'ᵉ': 'e',
  'ⁿ': 'n',
  'ᵀ': 'T',
};

const GREEK_MAP: [string, string][] = [
  ['α', '\\alpha '],
  ['β', '\\beta '],
  ['γ', '\\gamma '],
  ['δ', '\\delta '],
  ['Δ', '\\Delta '],
  ['ε', '\\varepsilon '],
  ['ζ', '\\zeta '],
  ['η', '\\eta '],
  ['θ', '\\theta '],
  ['κ', '\\kappa '],
  ['λ', '\\lambda '],
  ['μ', '\\mu '],
  ['ν', '\\nu '],
  ['ξ', '\\xi '],
  ['π', '\\pi '],
  ['Π', '\\Pi '],
  ['ρ', '\\rho '],
  ['σ', '\\sigma '],
  ['τ', '\\tau '],
  ['φ', '\\varphi '],
  ['ψ', '\\psi '],
  ['ω', '\\omega '],
  ['Ω', '\\Omega '],
  ['Γ', '\\Gamma '],
  ['Σ', '\\Sigma '],
];

const OPERATOR_WORDS = new Set([
  'max',
  'min',
  'lim',
  'ln',
  'log',
  'exp',
  'sin',
  'cos',
  'det',
  'inf',
  'sup',
]);

const OPERATORNAME_WORDS = new Set(['Cov', 'Var', 'plim', 'rank', 'cav', 'NPV', 'VPL', 'TIR', 'IRR']);

/**
 * Converte uma expressão matemática Unicode (padrão EconQuest) em LaTeX limpo para KaTeX.
 * Se já contiver comandos LaTeX explícitos (\frac, \sum, etc.), preserva-os intactos.
 */
export function econExprToLatex(raw: string): string {
  let s = raw.trim();
  if (!s) return '';

  // Remove delimitadores $ externos se o autor já passou $...$ ou $$...$$
  if (s.startsWith('$$') && s.endsWith('$$')) {
    return s.slice(2, -2).trim();
  }
  if (s.startsWith('$') && s.endsWith('$') && s.indexOf('$', 1) === s.length - 1) {
    return s.slice(1, -1).trim();
  }

  // Se já for LaTeX explícito (com comandos \), apenas normaliza caracteres tipográficos básicos
  if (/\\(frac|sum|int|partial|alpha|beta|gamma|sigma|Delta|text|mathbb|operatorname|sqrt|le|ge)/.test(s)) {
    return s.replace(/−/g, '-').replace(/·/g, '\\cdot ');
  }

  // 1. Caracteres compostos com acento/barra/ponto acima (antes de converter grego!)
  const combinedAccents: [RegExp, string][] = [
    [/σ̄/g, '\\bar{\\sigma}'],
    [/w̄/g, '\\bar{w}'],
    [/d̄/g, '\\bar{d}'],
    [/V̄/g, '\\bar{V}'],
    [/ȳ/g, '\\bar{y}'],
    [/ε̄/g, '\\bar{\\varepsilon}'],
    [/ċ/g, '\\dot{c}'],
    [/k̇/g, '\\dot{k}'],
    [/Ȧ/g, '\\dot{A}'],
    [/λ̇/g, '\\dot{\\lambda}'],
    [/β̂/g, '\\hat{\\beta}'],
    [/ξ̂/g, '\\hat{\\xi}'],
    [/θ̂/g, '\\hat{\\theta}'],
    [/m̂/g, '\\hat{m}'],
    [/ĝ/g, '\\hat{g}'],
    [/V̂/g, '\\hat{V}'],
    [/v̂/g, '\\hat{v}'],
    [/ŷ/g, '\\hat{y}'],
    [/X̃/g, '\\tilde{X}'],
    [/Ỹ/g, '\\tilde{Y}'],
    [/ä/g, '\\ddot{a}'],
    [/ℝ/g, '\\mathbb{R}'],
  ];
  for (const [re, rep] of combinedAccents) {
    s = s.replace(re, rep);
  }

  // 2. Sequências de subscritos Unicode (ex: c₁ → c_{1}, ℝ²₊ → \mathbb{R}^{2}_{+})
  s = s.replace(/[₀₁₂₃₄₅₆₇₈₉₊₋]+/g, (m) => {
    const mapped = Array.from(m)
      .map((ch) => SUBSCRIPT_DIGITS[ch] ?? ch)
      .join('');
    return `_{${mapped}}`;
  });

  // 3. Sequências de sobrescritos Unicode (ex: t² → t^{2}, σ⁻¹ → σ^{-1}, πᵉ → π^{e})
  s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺ᵉⁿᵀ]+/g, (m) => {
    const mapped = Array.from(m)
      .map((ch) => SUPERSCRIPT_CHARS[ch] ?? ch)
      .join('');
    return `^{${mapped}}`;
  });

  // 4. Raiz quadrada Unicode: √(expr) ou √x
  s = s.replace(/√\(([^)]+)\)/g, '\\sqrt{$1}');
  s = s.replace(/√([A-Za-z0-9_\\{}]+)/g, '\\sqrt{$1}');

  // 5. Frações especiais e símbolos matemáticos
  s = s
    .replace(/½/g, '\\tfrac{1}{2}')
    .replace(/∂/g, '\\partial ')
    .replace(/∇/g, '\\nabla ')
    .replace(/∑/g, '\\sum ')
    .replace(/∫/g, '\\int ')
    .replace(/∞/g, '\\infty ')
    .replace(/≈/g, '\\approx ')
    .replace(/≤/g, '\\le ')
    .replace(/≥/g, '\\ge ')
    .replace(/≠/g, '\\neq ')
    .replace(/≡/g, '\\equiv ')
    .replace(/∝/g, '\\propto ')
    .replace(/⇒/g, '\\Rightarrow ')
    .replace(/⇔/g, '\\Leftrightarrow ')
    .replace(/→/g, '\\to ')
    .replace(/↓/g, '\\downarrow ')
    .replace(/↑/g, '\\uparrow ')
    .replace(/·/g, '\\cdot ')
    .replace(/×/g, '\\times ')
    .replace(/÷/g, '\\div ')
    .replace(/−/g, '-')
    .replace(/±/g, '\\pm ')
    .replace(/∈/g, '\\in ')
    .replace(/≼/g, '\\preceq ')
    .replace(/∎/g, '\\blacksquare')
    .replace(/%/g, '\\%')
    .replace(/(?<!\\)&/g, '\\&');

  // 6. Letras gregas
  for (const [sym, tex] of GREEK_MAP) {
    s = s.split(sym).join(tex);
  }

  // 6b. Siglas com \& (M\&A, SG\&A)
  s = s.replace(/\b(M\\&A|SG\\&A|P\\&D)\b/g, '\\text{$1}');

  // 7. Envolve palavras multi-letras (acrônimos financeiros e rótulos em português) com \text{...} ou \operatorname{...}
  //    preservando comandos LaTeX (\alpha, \sum, etc.)
  s = s.replace(/(\\[A-Za-z]+)|([A-Za-zÀ-ÿ]{2,})/g, (match, latexCmd: string | undefined, word: string | undefined) => {
    if (latexCmd) return latexCmd;
    if (!word) return match;
    if (OPERATOR_WORDS.has(word)) return `\\${word} `;
    if (OPERATORNAME_WORDS.has(word)) return `\\operatorname{${word}}`;
    return `\\text{${word}}`;
  });

  // 8. Subscritos com \text{...} colados em _ (ex: _\text{mod} → _{\text{mod}}, _\alpha → _{\alpha})
  s = s.replace(/_\\text\{([^}]+)\}/g, '_{\\text{$1}}');
  s = s.replace(/\^\\text\{([^}]+)\}/g, '^{\\text{$1}}');
  s = s.replace(/_(\\[A-Za-z]+)/g, '_{$1}');
  s = s.replace(/\^(\\[A-Za-z]+)/g, '^{$1}');

  // 9. Limpa espaços duplicados
  return s.replace(/\s+/g, ' ').trim();
}

/**
 * Detecta se uma linha é uma tabela contábil/texto corrido (e não uma equação matemática pura).
 */
export function isPlainProseOrTableLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed) return true;
  if (trimmed.includes('R$') && !/[=∂∑∫≤≥∝⇒≈]/.test(trimmed)) return true;
  if (/^(DFC|BP|Ativo|Passivo|Saldo|FCI|FCF|\(\+\)|\(-\)|Lucro Líquido:)/i.test(trimmed)) return true;
  if (/^\s{2,}/.test(line) && trimmed.includes(':') && !/[∂∑∫αβγδΔελμπρστφψω]/.test(trimmed)) return true;
  // Se tiver muitas palavras longas sem operadores matemáticos fortes, é prosa
  const hasMath = /[=∂∑∫≤≥∝⇒⇔≈√±]|[_^][{A-Za-z0-9]|\$/.test(trimmed);
  return !hasMath;
}

/**
 * Renderiza uma expressão LaTeX em HTML via KaTeX com fallback seguro.
 */
export function renderKatexHtml(latex: string, displayMode = false): string {
  try {
    return katex.renderToString(latex, {
      displayMode,
      throwOnError: false,
      strict: false,
      trust: false,
    });
  } catch {
    return latex;
  }
}

/**
 * Divide equações paralelas separadas por "|" no nível superior (fora de colchetes [] e parênteses ()),
 * preservando esperanças condicionais como E[L | L > VaR] intactas.
 */
export function splitParallelEquations(line: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '(' || ch === '[' || ch === '{') depth++;
    else if (ch === ')' || ch === ']' || ch === '}') depth = Math.max(0, depth - 1);
    else if (ch === '|' && depth === 0 && i > 0 && line[i - 1] === ' ' && i + 1 < line.length && line[i + 1] === ' ') {
      parts.push(line.slice(start, i).trim());
      start = i + 1;
    }
  }
  const tail = line.slice(start).trim();
  if (tail) parts.push(tail);
  return parts.filter(Boolean);
}

/**
 * Separa um possível rótulo prefixo (ex: "Shephard: h_i = ∂e/∂p_i" → label="Shephard", expr="h_i = ∂e/∂p_i").
 */
export function splitFormulaLabel(segment: string): { label?: string; expr: string } {
  const idx = segment.indexOf(':');
  if (idx > 0 && idx < 42) {
    const left = segment.slice(0, idx).trim();
    const right = segment.slice(idx + 1).trim();
    // Garante que o prefixo parece rótulo (contém letras e não contém = nem parênteses de função)
    if (right.length > 0 && /[A-Za-zÀ-ÿ]/.test(left) && !/[=<>]/.test(left)) {
      return { label: left, expr: right };
    }
  }
  return { expr: segment.trim() };
}
