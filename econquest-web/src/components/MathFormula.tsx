import React from 'react';
import {
  econExprToLatex,
  isPlainProseOrTableLine,
  renderKatexHtml,
  splitFormulaLabel,
  splitParallelEquations,
} from '../engine/latexConverter';

interface MathFormulaProps {
  /** Fórmula em formato Unicode EconQuest ou LaTeX nativo ($...$ / \frac{...}{...}). */
  formula: string;
  /** Modo bloco (display, maior) ou inline (compacto). */
  display?: boolean;
  /** Classe extra para customização de cor/espaçamento. */
  className?: string;
}

/**
 * Renderiza fórmulas econômicas e financeiras usando KaTeX real.
 * Suporta múltiplas linhas (\n), múltiplos blocos separados por " | " e rótulos ("Roy: ...").
 */
export function MathFormula({ formula, display = true, className = '' }: MathFormulaProps) {
  const lines = formula.split('\n');

  // Se quase todas as linhas forem tabela contábil (ex: DFC Mês 1), renderiza como bloco estruturado limpo
  const tableLineCount = lines.filter((ln) => isPlainProseOrTableLine(ln)).length;
  if (lines.length >= 4 && tableLineCount / lines.length > 0.6) {
    return (
      <pre className={`overflow-x-auto font-mono text-xs leading-relaxed whitespace-pre-wrap ${className}`}>
        {formula}
      </pre>
    );
  }

  return (
    <div className={`space-y-2 ${className}`}>
      {lines.map((rawLine, lineIdx) => {
        const trimmed = rawLine.trim();
        if (!trimmed) return null;

        if (isPlainProseOrTableLine(rawLine)) {
          return (
            <div key={lineIdx} className="text-xs font-semibold opacity-90">
              {trimmed}
            </div>
          );
        }

        // Divide equações paralelas fora de colchetes/parênteses (preserva E[L | L > VaR])
        const segments = splitParallelEquations(trimmed);

        return (
          <div key={lineIdx} className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {segments.map((seg, segIdx) => {
              // Preserva numeração de passos (ex: "1. L = ...")
              const stepMatch = seg.match(/^(\d+\.)\s+(.*)$/);
              const stepNum = stepMatch?.[1];
              const body = stepMatch ? stepMatch[2] : seg;

              const { label, expr } = splitFormulaLabel(body);
              // Se houver explicação entre parênteses longos no final (ex: "(estacionário)"), separa se tiver > 3 palavras
              const latex = econExprToLatex(expr);
              const html = renderKatexHtml(latex, display && segments.length === 1 && !label);

              return (
                <div
                  key={segIdx}
                  className={`flex max-w-full flex-wrap items-center gap-1.5 overflow-x-auto ${
                    segIdx > 0 ? 'border-l border-current/20 pl-3' : ''
                  }`}
                >
                  {stepNum && <span className="font-mono text-xs font-black opacity-75">{stepNum}</span>}
                  {label && (
                    <span className="rounded-md bg-current/10 px-1.5 py-0.5 text-[11px] font-extrabold tracking-tight">
                      {label}:
                    </span>
                  )}
                  <span
                    className="katex-econ-wrap"
                    dangerouslySetInnerHTML={{ __html: html }}
                  />
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

/**
 * Renderiza uma única expressão matemática inline com KaTeX (ideal para opções do Quadro-Negro e chips).
 */
export function InlineMath({ expr, className = '' }: { expr: string; className?: string }) {
  const latex = econExprToLatex(expr);
  const html = renderKatexHtml(latex, false);
  return <span className={`katex-econ-wrap ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
}
