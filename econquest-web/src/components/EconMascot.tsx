import React from 'react';
import { econExprToLatex, renderKatexHtml } from '../engine/latexConverter';

export type MascotMood = 'happy' | 'thinking' | 'celebrate' | 'encourage';

export function EconMascot({ mood = 'happy', size = 54 }: { mood?: MascotMood; size?: number }) {
  const pupilDx = mood === 'thinking' ? 3 : 0;
  const chartColor = mood === 'encourage' ? '#DC2626' : '#0F766E';

  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className="shrink-0 select-none drop-shadow-xs">
      <ellipse cx="50" cy="54" rx="38" ry="39" fill="#16A34A" />
      <ellipse cx="50" cy="66" rx="24" ry="20" fill="#DCFCE7" />
      <polygon points="22,24 16,6 36,16" fill="#15803D" />
      <polygon points="78,24 84,6 64,16" fill="#15803D" />

      <circle cx="36" cy="38" r="13" fill="#FFFFFF" stroke="#F59E0B" strokeWidth="3.5" />
      <circle cx="64" cy="38" r="13" fill="#FFFFFF" stroke="#F59E0B" strokeWidth="3.5" />
      <line x1="49" y1="38" x2="51" y2="38" stroke="#F59E0B" strokeWidth="3.5" />

      <circle cx={36 + pupilDx} cy="38" r="5.5" fill="#0F172A" />
      <circle cx={64 + pupilDx} cy="38" r="5.5" fill="#0F172A" />
      <circle cx={38 + pupilDx} cy="36" r="1.6" fill="#FFFFFF" />
      <circle cx={66 + pupilDx} cy="36" r="1.6" fill="#FFFFFF" />

      <polygon points="44,49 56,49 50,59" fill="#F59E0B" />
      <polyline
        points="36,74 46,68 54,71 65,60"
        fill="none"
        stroke={chartColor}
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {mood === 'celebrate' && <polygon points="50,2 78,11 50,19 22,11" fill="#1E293B" />}
    </svg>
  );
}

/** Renderiza **negrito**, `código` e LaTeX explícito ($...$ / $$...$$) preservando valores em R$. */
export function RichText({ text }: { text: string }) {
  const tokens = text.split(/(\*\*[^*]+\*\*|\$\$[^$]+\$\$|(?<!R)\$(?!\s)[^$\n]+?(?<!\s)\$|`[^`]+`)/g);
  return (
    <>
      {tokens.map((seg, i) => {
        if (!seg) return null;
        if (seg.startsWith('**') && seg.endsWith('**')) {
          return (
            <strong key={i} className="font-extrabold text-slate-900 dark:text-white">
              {seg.slice(2, -2)}
            </strong>
          );
        }
        if (seg.startsWith('$$') && seg.endsWith('$$')) {
          const html = renderKatexHtml(econExprToLatex(seg.slice(2, -2)), true);
          return <span key={i} className="katex-econ-wrap my-1 block" dangerouslySetInnerHTML={{ __html: html }} />;
        }
        if (seg.startsWith('$') && seg.endsWith('$') && seg.length > 2) {
          const html = renderKatexHtml(econExprToLatex(seg.slice(1, -1)), false);
          return <span key={i} className="katex-econ-wrap inline-block align-baseline" dangerouslySetInnerHTML={{ __html: html }} />;
        }
        if (seg.startsWith('`') && seg.endsWith('`')) {
          return (
            <code
              key={i}
              className="rounded-md bg-slate-200/80 px-1.5 py-0.5 font-mono text-[0.86em] font-semibold text-indigo-800 dark:bg-slate-800 dark:text-emerald-300"
            >
              {seg.slice(1, -1)}
            </code>
          );
        }
        return <React.Fragment key={i}>{seg}</React.Fragment>;
      })}
    </>
  );
}
