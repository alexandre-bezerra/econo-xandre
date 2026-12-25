import React, { useMemo, useState } from 'react';
import { Search, Send } from 'lucide-react';
import { ContentBundle, LessonDef, UserProgressState } from '../types/econ';
import { answerGuruQuestion, GuruAnswer, memoryStrength, todayEpochDay } from '../engine/pedagogyEngines';
import { EconMascot } from './EconMascot';
import { MathFormula } from './MathFormula';

interface Props {
  bundle: ContentBundle;
  progress: UserProgressState;
  onStartQualifyingExam: (areaFilter?: string) => void;
  onStartLessonById: (lessonId: string) => void;
}

export function ExamsAndLibraryView({ bundle, progress, onStartQualifyingExam, onStartLessonById }: Props) {
  const [guruQuery, setGuruQuery] = useState('');
  const [guruAnswer, setGuruAnswer] = useState<GuruAnswer | null>(null);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState<string | null>(null);
  const today = todayEpochDay();

  const filteredGlossary = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bundle.glossary.filter((g) => {
      const deptOk = !deptFilter || g.departmentId === deptFilter;
      const qOk =
        !q ||
        g.term.toLowerCase().includes(q) ||
        g.definition.toLowerCase().includes(q) ||
        g.reference.toLowerCase().includes(q) ||
        (g.formula?.toLowerCase().includes(q) ?? false);
      return deptOk && qOk;
    });
  }, [bundle.glossary, search, deptFilter]);

  const srsList = Object.values(progress.srsCards);

  const askGuru = (q: string) => {
    setGuruQuery(q);
    setGuruAnswer(answerGuruQuestion(q, bundle));
  };

  return (
    <div className="space-y-6 pb-24">
      <div>
        <div className="text-xs font-black tracking-wider text-emerald-600">FACULDADE PORTÁTIL · EXAMES & BIBLIOTECA</div>
        <h1 className="text-2xl font-black">Guru, Exames de Qualificação & Enciclopédia</h1>
      </div>

      {/* Pergunte ao Guru Léo */}
      <div className="space-y-3 rounded-3xl border border-emerald-500/35 bg-white p-5 shadow-xs dark:bg-slate-900">
        <div className="flex items-center gap-3">
          <EconMascot mood="thinking" size={46} />
          <div>
            <h2 className="text-base font-extrabold">Pergunte ao Professor-Guru Léo</h2>
            <p className="text-xs text-slate-500">Consulta instantânea em todos os módulos, exames e itens criados no Estúdio CMS</p>
          </div>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            askGuru(guruQuery);
          }}
          className="flex gap-2"
        >
          <input
            value={guruQuery}
            onChange={(e) => setGuruQuery(e.target.value)}
            placeholder="Ex: Bellman, HANK, GARCH, Kalman, Cramér-Lundberg, Arrow, Krugman, LBO..."
            className="flex-1 rounded-full border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
          />
          <button type="submit" className="rounded-full bg-emerald-600 px-4 py-2.5 text-white hover:bg-emerald-500">
            <Send className="h-4 w-4" />
          </button>
        </form>
        <div className="flex flex-wrap gap-1.5">
          {['Bellman', 'HANK', 'DML', 'SVB', 'LBO', 'Weitzman', 'GARCH', 'Kalman', 'Cramér-Lundberg', 'Arrow', 'Krugman', 'Keynes'].map((t) => (
            <button
              key={t}
              onClick={() => askGuru(t)}
              className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold hover:bg-emerald-500/15 dark:bg-slate-800"
            >
              {t}
            </button>
          ))}
        </div>
        {guruAnswer && (
          <div className="space-y-2 rounded-3xl rounded-bl-md bg-emerald-500/10 p-4 text-sm">
            <p className="whitespace-pre-line">{guruAnswer.replyText}</p>
            {guruAnswer.formula && (
              <div className="overflow-x-auto rounded-2xl bg-white/80 px-3 py-2 text-violet-800 dark:bg-slate-900/70 dark:text-violet-200">
                <MathFormula formula={guruAnswer.formula} display={false} />
              </div>
            )}
            {guruAnswer.referenceBook && <div className="text-xs font-bold text-amber-700 dark:text-amber-300">📚 {guruAnswer.referenceBook}</div>}
            {guruAnswer.relatedLessonId && (
              <button
                onClick={() => onStartLessonById(guruAnswer.relatedLessonId!)}
                className="text-xs font-extrabold text-emerald-700 underline dark:text-emerald-400"
              >
                💬 Abrir aula-chat completa desta cátedra →
              </button>
            )}
          </div>
        )}
      </div>

      {/* Exames de Qualificação */}
      <div className="space-y-3 rounded-[28px] bg-gradient-to-br from-indigo-900 to-violet-700 p-6 text-white shadow-md">
        <div className="text-xs font-black tracking-wider text-yellow-300">
          🎓 BANCA DE QUALIFICAÇÃO · {bundle.qualifyingBlocks.length} BLOCOS ({bundle.qualifyingBlocks.length * 5} ASSERTIVAS)
        </div>
        <h2 className="text-xl font-black">Exame de Qualificação no Chat</h2>
        <p className="text-xs text-white/90">
          Pontuação calibrada (+1 acerto, -1 erro, 0 pular). Escolha uma cátedra ou enfrente a Banca Geral!
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          {[
            { filter: undefined, label: '🎲 Banca Geral' },
            { filter: 'Microeconomia', label: '🏛️ Micro (MWG)' },
            { filter: 'Jogos', label: '♟️ Jogos & Risco' },
            { filter: 'Macro', label: '🏦 Macro & Recursiva' },
            { filter: 'Administração Financeira', label: '💼 Finanças Corp.' },
            { filter: 'Contabilidade', label: '📒 Contab. & DFC' },
            { filter: 'Capital de Giro', label: '🔄 Giro & FP&A' },
            { filter: 'Valuation', label: '💎 CapEx & Valor' },
            { filter: 'Econometria', label: '📊 Econometria & ML' },
            { filter: 'Bancos', label: '🏛️ Bancos & SVB' },
            { filter: 'Renda Fixa', label: '📉 Renda Fixa & Crédito' },
            { filter: 'Plataformas', label: '🤝 M&A & Plataformas' },
            { filter: 'Private Equity', label: '🌍 LBO & Clima' },
            { filter: 'Desenvolvimento', label: '🌱 Desenv. & RCTs' },
            { filter: 'Pensamento', label: '📜 HPE & Metod.' },
            { filter: 'Urbana', label: '🌆 Urbana & Reg.' },
            { filter: 'Educação', label: '🎓 Educ. & Trabalho' },
            { filter: 'Saúde', label: '🏥 Saúde & QALYs' },
            { filter: 'Atuariais', label: '🛡️ Atuária & Ruína' },
            { filter: 'Informação', label: '🧠 Info Avançada' },
            { filter: 'Séries Temporais', label: '⏱️ Séries & Quant' },
          ].map((item) => (
            <button
              key={item.label}
              onClick={() => onStartQualifyingExam(item.filter)}
              className="rounded-full bg-white/20 px-4 py-2 text-xs font-extrabold hover:bg-white/30"
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Curva de Retenção SM-2 */}
      {srsList.length > 0 && (
        <div className="space-y-3 rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-base font-extrabold">Força da Memória (Curva de Ebbinghaus · SM-2)</h3>
          <div className="space-y-2.5">
            {srsList.slice(0, 8).map((c) => {
              const pct = Math.round(memoryStrength(c, today) * 100);
              const color = pct >= 75 ? '#16A34A' : pct >= 45 ? '#D97706' : '#DC2626';
              return (
                <div key={c.conceptKey} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span>{c.conceptKey.replace(/_/g, ' ')}</span>
                    <span style={{ color }}>
                      {pct}% · próx. em {c.intervalDays}d
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: color }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Enciclopédia Pesquisável */}
      <div className="space-y-3">
        <h2 className="text-xl font-black">Enciclopédia & Formulário das Bíblias</h2>
        <div className="relative">
          <Search className="absolute top-3 left-3.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrar por teorema, obra ou fórmula..."
            className="w-full rounded-full border border-slate-300 bg-white py-2.5 pr-4 pl-10 text-sm outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-900"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => setDeptFilter(null)}
            className={`rounded-full px-3 py-1 text-xs font-bold ${!deptFilter ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-slate-800'}`}
          >
            Todos ({bundle.glossary.length})
          </button>
          {bundle.departments.map((d) => (
            <button
              key={d.id}
              onClick={() => setDeptFilter(deptFilter === d.id ? null : d.id)}
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                deptFilter === d.id ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-slate-800'
              }`}
            >
              {d.shortName}
            </button>
          ))}
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {filteredGlossary.map((g) => (
            <div key={g.id} className="space-y-2 rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-extrabold">{g.term}</h3>
                <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold dark:bg-slate-800">
                  {g.departmentLabel}
                </span>
              </div>
              <div className="text-[11px] font-bold text-teal-700 dark:text-teal-400">📚 {g.reference}</div>
              {g.formula && (
                <div className="overflow-x-auto rounded-xl bg-slate-100 px-3 py-2 text-violet-800 dark:bg-slate-800 dark:text-violet-200">
                  <MathFormula formula={g.formula} display={false} />
                </div>
              )}
              <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">{g.definition}</p>
              <p className="text-xs text-slate-500">☕ Na prática: {g.example}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
