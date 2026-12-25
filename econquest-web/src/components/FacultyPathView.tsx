import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Calculator,
  Check,
  ChevronRight,
  GraduationCap,
  LineChart,
  Lock,
  Search,
  Sigma,
  Sparkles,
  Trophy,
  Unlock,
} from 'lucide-react';
import { ContentBundle, DepartmentModule, LessonDef, UserProgressState } from '../types/econ';
import { classifyAcademicRank } from '../engine/pedagogyEngines';
import { EconMascot } from './EconMascot';

interface Props {
  bundle: ContentBundle;
  progress: UserProgressState;
  selectedDeptId: string;
  onSelectDept: (id: string) => void;
  onStartLesson: (lesson: LessonDef) => void;
  onStartQualifyingExam: (filter?: string) => void;
  onUnlockAllDepts: () => void;
  onOpenStudio: () => void;
}

type TrackId = 'ALL' | 'MICRO' | 'MACRO' | 'FINANCE' | 'QUANT' | 'FRONTIER';

const TRACKS: { id: TrackId; label: string; deptIds?: string[] }[] = [
  { id: 'ALL', label: 'Todos' },
  { id: 'MICRO', label: 'Micro & Jogos', deptIds: ['d1', 'd2', 'd3', 'd4'] },
  { id: 'MACRO', label: 'Macro & Moeda', deptIds: ['d5', 'd6'] },
  { id: 'FINANCE', label: 'Finanças, Bancos & M&A', deptIds: ['d7', 'd9', 'd10', 'd11', 'd12'] },
  { id: 'QUANT', label: 'Econometria & Quant', deptIds: ['d8', 'd18'] },
  { id: 'FRONTIER', label: 'Aplicadas, Atuária & HPE', deptIds: ['d13', 'd14', 'd15', 'd16', 'd17'] },
];

export function FacultyPathView({
  bundle,
  progress,
  selectedDeptId,
  onSelectDept,
  onStartLesson,
  onStartQualifyingExam,
  onUnlockAllDepts,
  onOpenStudio,
}: Props) {
  const [previewLesson, setPreviewLesson] = useState<LessonDef | null>(null);
  const [track, setTrack] = useState<TrackId>('ALL');
  const [deptSearch, setDeptSearch] = useState('');

  const selectedDept = bundle.departments.find((d) => d.id === selectedDeptId) ?? bundle.departments[0];
  const rank = classifyAcademicRank(progress.estimatedTheta, Math.max(1, bundle.departments.length));

  const visibleDepartments = useMemo(() => {
    const q = deptSearch.trim().toLowerCase();
    const activeTrack = TRACKS.find((t) => t.id === track);
    return bundle.departments.filter((d) => {
      const trackOk =
        !activeTrack?.deptIds || activeTrack.deptIds.includes(d.id) || Boolean(d.isCustom && track === 'ALL');
      const searchOk =
        !q ||
        d.title.toLowerCase().includes(q) ||
        d.shortName.toLowerCase().includes(q) ||
        d.canonicalBib.toLowerCase().includes(q) ||
        d.description.toLowerCase().includes(q) ||
        d.code.toLowerCase().includes(q);
      return trackOk && searchOk;
    });
  }, [bundle.departments, track, deptSearch]);

  if (!selectedDept) return null;

  const deptUnlocked = selectedDept.order <= progress.unlockedMaxDept || Boolean(selectedDept.isCustom);
  const completedInDept = selectedDept.lessons.filter((l) => progress.lessonProgress[l.id]?.completed).length;
  const deptPct = selectedDept.lessons.length > 0 ? Math.round((completedInDept / selectedDept.lessons.length) * 100) : 0;

  const deptStats = useMemo(() => {
    let proofs = 0;
    let calcs = 0;
    let graphs = 0;
    let exams = 0;
    selectedDept.lessons.forEach((l) => {
      l.beats.forEach((b) => {
        if (b.type === 'proof_builder') proofs++;
        if (b.type === 'numeric_solve') calcs++;
        if (b.type === 'graph_experiment') graphs++;
        if (b.type === 'qualifying_block') exams++;
      });
    });
    return { proofs, calcs, graphs, exams };
  }, [selectedDept]);

  const nextLessonToTake = useMemo(() => {
    if (!deptUnlocked) return undefined;
    return selectedDept.lessons.find((l) => !progress.lessonProgress[l.id]?.completed) ?? selectedDept.lessons[0];
  }, [deptUnlocked, selectedDept, progress.lessonProgress]);

  const offsets = [0, -56, 56, 0];

  const getLessonBadges = (lesson: LessonDef) => {
    const hasProof = lesson.beats.some((b) => b.type === 'proof_builder');
    const hasCalc = lesson.beats.some((b) => b.type === 'numeric_solve');
    const hasGraph = lesson.beats.some((b) => b.type === 'graph_experiment');
    const hasExam = lesson.beats.some((b) => b.type === 'qualifying_block');
    return { hasProof, hasCalc, hasGraph, hasExam };
  };

  return (
    <div className="space-y-6">
      {/* Seletor Inteligente de Departamentos por Área + Busca */}
      <section className="space-y-3 rounded-3xl border border-slate-200/80 bg-white/90 p-4 shadow-xs backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/90">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap gap-1.5">
            {TRACKS.map((t) => {
              const active = track === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setTrack(t.id)}
                  className={`rounded-full px-3 py-1.5 text-xs font-extrabold transition ${
                    active
                      ? 'bg-slate-900 text-white dark:bg-emerald-600'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
          <div className="relative w-full sm:w-60">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-slate-400" />
            <input
              value={deptSearch}
              onChange={(e) => setDeptSearch(e.target.value)}
              placeholder="Filtrar cátedra ou autor..."
              className="w-full rounded-full border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs font-medium outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
        </div>

        {/* Grade Compacta & Fluida de Departamentos */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
          {visibleDepartments.map((dept: DepartmentModule) => {
            const active = dept.id === selectedDept.id;
            const unlocked = dept.order <= progress.unlockedMaxDept || Boolean(dept.isCustom);
            const done = dept.lessons.filter((l) => progress.lessonProgress[l.id]?.completed).length;
            const pct = dept.lessons.length > 0 ? Math.round((done / dept.lessons.length) * 100) : 0;

            return (
              <button
                key={dept.id}
                onClick={() => onSelectDept(dept.id)}
                className={`group relative flex flex-col justify-between rounded-2xl border p-2.5 text-left transition ${
                  active
                    ? 'border-transparent text-white shadow-md'
                    : 'border-slate-200/90 bg-slate-50/70 text-slate-800 hover:-translate-y-0.5 hover:border-slate-300 hover:bg-white hover:shadow-xs dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-200 dark:hover:border-slate-700 dark:hover:bg-slate-800/80'
                }`}
                style={
                  active
                    ? { background: `linear-gradient(135deg, ${dept.accentHex}, ${dept.secondaryHex})` }
                    : undefined
                }
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`text-[10px] font-black tracking-wider ${
                      active ? 'text-white/85' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {dept.code}
                  </span>
                  {!unlocked ? (
                    <Lock className={`h-3 w-3 ${active ? 'text-white/80' : 'text-slate-400'}`} />
                  ) : pct === 100 ? (
                    <span className="rounded-full bg-amber-400 px-1.5 py-0.2 text-[9px] font-black text-slate-950">✓</span>
                  ) : (
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: active ? '#FFFFFF' : dept.accentHex }}
                    />
                  )}
                </div>
                <div className="mt-1 truncate text-xs font-extrabold">{dept.shortName}</div>
                <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: active ? '#FDE047' : dept.accentHex,
                    }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Workspace em 2 Colunas no Desktop: Trilha Principal + Painel Lateral da Cátedra */}
      <div className="grid gap-6 xl:grid-cols-[1fr_330px] xl:items-start">
        <div className="space-y-6">
          {/* Banner Hero do Departamento */}
          <div
            className="relative overflow-hidden rounded-[28px] p-6 text-white shadow-lg"
            style={{ background: `linear-gradient(135deg, ${selectedDept.accentHex}, ${selectedDept.secondaryHex})` }}
          >
            <div className="pointer-events-none absolute -top-16 -right-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
            <div className="relative space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-black/20 px-3 py-1 text-[11px] font-black tracking-wider text-white/95">
                  {selectedDept.code} DE {bundle.departments.length} · CÁTEDRA AVANÇADA
                </span>
                <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-extrabold backdrop-blur-xs">
                  {completedInDept}/{selectedDept.lessons.length} aulas ({deptPct}%)
                </span>
              </div>
              <h1 className="text-2xl font-black tracking-tight sm:text-3xl">{selectedDept.title}</h1>
              <p className="text-xs font-bold text-amber-200">📚 {selectedDept.canonicalBib}</p>
              <p className="max-w-2xl text-sm leading-relaxed text-white/90">{selectedDept.description}</p>

              <div className="flex flex-wrap items-center gap-2 pt-2">
                {!deptUnlocked ? (
                  <button
                    onClick={onUnlockAllDepts}
                    className="flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-black text-slate-900 shadow-sm transition hover:bg-amber-100"
                  >
                    <Unlock className="h-3.5 w-3.5" /> Liberar acesso imediato a todos os Departamentos
                  </button>
                ) : (
                  nextLessonToTake && (
                    <button
                      onClick={() => onStartLesson(nextLessonToTake)}
                      className="flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-black text-slate-900 shadow-sm transition hover:scale-[1.02]"
                    >
                      💬 Continuar: {nextLessonToTake.title.slice(0, 36)}
                      {nextLessonToTake.title.length > 36 ? '…' : ''}
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  )
                )}
              </div>
            </div>
          </div>

          {/* Trilha Orgânica Sinuosa */}
          <div className="rounded-[28px] border border-slate-200/80 bg-white/80 px-4 py-8 shadow-xs dark:border-slate-800 dark:bg-slate-900/70">
            <div className="flex flex-col items-center">
              {selectedDept.lessons.map((lesson, idx) => {
                const lp = progress.lessonProgress[lesson.id];
                const isCompleted = lp?.completed === true;
                const prevCompleted =
                  idx === 0 || progress.lessonProgress[selectedDept.lessons[idx - 1].id]?.completed === true;
                const unlocked = Boolean(deptUnlocked && (idx === 0 || prevCompleted || isCompleted || lesson.isCustom));
                const isCurrent = unlocked && !isCompleted;
                const xOff = offsets[idx % offsets.length];
                const prevOff = offsets[(idx - 1 + offsets.length) % offsets.length];
                const badges = getLessonBadges(lesson);

                return (
                  <div key={lesson.id} className="flex flex-col items-center">
                    {idx > 0 && (
                      <svg width="220" height="44" className="overflow-visible">
                        <path
                          d={`M ${110 + prevOff} 0 C ${110 + prevOff} 24, ${110 + xOff} 20, ${110 + xOff} 44`}
                          fill="none"
                          stroke={unlocked ? selectedDept.accentHex : '#94A3B8'}
                          strokeOpacity={unlocked ? 0.5 : 0.3}
                          strokeWidth="6"
                          strokeLinecap="round"
                        />
                      </svg>
                    )}

                    <div className="flex flex-col items-center" style={{ transform: `translateX(${xOff}px)` }}>
                      {isCurrent && (
                        <span
                          className="mb-1.5 rounded-full px-3 py-0.5 text-[11px] font-black text-white shadow-xs"
                          style={{ backgroundColor: selectedDept.accentHex }}
                        >
                          {lesson.isBossExam ? '🎓 EXAME FINAL' : '💬 CONVERSAR'}
                        </span>
                      )}
                      <button
                        disabled={!unlocked}
                        onClick={() => setPreviewLesson(lesson)}
                        className={`duo-btn relative flex items-center justify-center rounded-full text-white transition ${
                          lesson.isBossExam ? 'h-22 w-22' : 'h-20 w-20'
                        } ${!unlocked ? 'cursor-not-allowed bg-slate-300 text-slate-500 shadow-[0_6px_0_#94A3B8] dark:bg-slate-800' : ''}`}
                        style={
                          unlocked
                            ? {
                                backgroundColor: isCompleted ? '#EAB308' : selectedDept.accentHex,
                                boxShadow: `0 6px 0 ${isCompleted ? '#B45309' : selectedDept.secondaryHex}`,
                              }
                            : undefined
                        }
                      >
                        {!unlocked ? (
                          <Lock className="h-7 w-7" />
                        ) : lesson.isBossExam ? (
                          <Trophy className="h-9 w-9" />
                        ) : isCompleted ? (
                          <Check className="h-8 w-8 stroke-[3]" />
                        ) : (
                          <BookOpen className="h-8 w-8" />
                        )}
                      </button>

                      <div className="mt-2.5 max-w-[260px] space-y-1 text-center">
                        <div className="text-sm font-extrabold leading-snug">{lesson.title}</div>
                        <div className="flex flex-wrap items-center justify-center gap-1">
                          {badges.hasProof && (
                            <span className="rounded-full bg-indigo-500/12 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
                              📐 Prova
                            </span>
                          )}
                          {badges.hasCalc && (
                            <span className="rounded-full bg-emerald-500/12 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                              🧮 Cálculo
                            </span>
                          )}
                          {badges.hasGraph && (
                            <span className="rounded-full bg-sky-500/12 px-2 py-0.5 text-[10px] font-bold text-sky-700 dark:text-sky-300">
                              📈 Simulador
                            </span>
                          )}
                          {badges.hasExam && (
                            <span className="rounded-full bg-violet-500/12 px-2 py-0.5 text-[10px] font-bold text-violet-700 dark:text-violet-300">
                              🎓 Exame
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          {isCompleted && lp
                            ? `${'★'.repeat(lp.stars)}${'☆'.repeat(3 - lp.stars)} · ${lp.bestAccuracyPercent}% precisão`
                            : `${lesson.beats.length} turnos no chat · +${lesson.xpReward} XP`}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Painel Contextual Sticky da Cátedra (Desktop xl+ ou empilhado abaixo no mobile) */}
        <aside className="space-y-4 xl:sticky xl:top-20">
          {/* Card do Professor-Guru Léo */}
          <div className="space-y-3 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-3">
              <EconMascot mood={progress.currentStreak >= 3 ? 'celebrate' : 'happy'} size={50} />
              <div>
                <div className="text-xs font-black text-emerald-600 dark:text-emerald-400">PROFESSOR-GURU LÉO</div>
                <div className="text-xs font-bold text-slate-500">{rank.title}</div>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Nesta cátedra de <strong>{selectedDept.shortName}</strong>, pegue papel e lápis: você vai resolver cálculos na mão, construir provas formais passo a passo no quadro-negro e encarar assertivas calibradas (+1 / -1 / 0)!
            </p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <div className="flex items-center gap-2 rounded-2xl bg-indigo-500/10 px-3 py-2">
                <Sigma className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <div>
                  <div className="text-sm font-black tabular-nums">{deptStats.proofs}</div>
                  <div className="text-[10px] font-bold text-slate-500">Provas Formais</div>
                </div>
              </div>
              <div className="flex items-center gap-2 rounded-2xl bg-emerald-500/10 px-3 py-2">
                <Calculator className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <div className="text-sm font-black tabular-nums">{deptStats.calcs}</div>
                  <div className="text-[10px] font-bold text-slate-500">Cálculos na Mão</div>
                </div>
              </div>
              <div className="flex items-center gap-2 rounded-2xl bg-sky-500/10 px-3 py-2">
                <LineChart className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                <div>
                  <div className="text-sm font-black tabular-nums">{deptStats.graphs}</div>
                  <div className="text-[10px] font-bold text-slate-500">Simuladores</div>
                </div>
              </div>
              <div className="flex items-center gap-2 rounded-2xl bg-violet-500/10 px-3 py-2">
                <GraduationCap className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                <div>
                  <div className="text-sm font-black tabular-nums">{deptStats.exams}</div>
                  <div className="text-[10px] font-bold text-slate-500">Blocos Exame</div>
                </div>
              </div>
            </div>
          </div>

          {/* Ações Rápidas */}
          <div className="space-y-2.5 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs font-black tracking-wider text-slate-500 uppercase">Ações Rápidas</div>
            <button
              onClick={() => onStartQualifyingExam()}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-violet-600 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-violet-500"
            >
              <Sparkles className="h-4 w-4" /> Banca Geral de Qualificação (V/F)
            </button>
            <button
              onClick={onOpenStudio}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-extrabold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              + Criar ou Importar Módulo (CMS)
            </button>
          </div>
        </aside>
      </div>

      {/* Modal pré-aula elegante */}
      {previewLesson && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-4 backdrop-blur-xs sm:items-center"
          onClick={() => setPreviewLesson(null)}
        >
          <div
            className="animate-chat-in w-full max-w-lg space-y-4 rounded-[28px] border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <EconMascot mood="happy" size={54} />
              <div>
                <div className="text-xs font-black uppercase" style={{ color: selectedDept.accentHex }}>
                  💬 Aula-Chat Socrática · {previewLesson.difficulty}
                </div>
                <h3 className="text-xl font-black leading-tight">{previewLesson.title}</h3>
              </div>
            </div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{previewLesson.subtitle}</p>
            <div className="space-y-1.5 rounded-2xl bg-slate-100 p-4 text-xs dark:bg-slate-800">
              <div>
                <strong>☕ Gancho cotidiano:</strong> {previewLesson.everydayTheme}
              </div>
              <div>
                <strong>📚 Bibliografia:</strong> {previewLesson.canonicalBook}
              </div>
              <div>
                <strong>🎯 Formato:</strong> {previewLesson.beats.length} turnos interativos · +{previewLesson.xpReward} XP
              </div>
            </div>
            <button
              onClick={() => {
                const l = previewLesson;
                setPreviewLesson(null);
                onStartLesson(l);
              }}
              className="duo-btn w-full rounded-2xl py-3.5 text-sm font-black text-white"
              style={{ backgroundColor: selectedDept.accentHex, boxShadow: `0 4px 0 ${selectedDept.secondaryHex}` }}
            >
              💬 INICIAR CONVERSA COM O GURU LÉO
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
