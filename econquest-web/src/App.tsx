import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Flame,
  GraduationCap,
  Heart,
  LineChart,
  Moon,
  Sliders,
  Sparkles,
  Sun,
  Unlock,
  User,
  Zap,
} from 'lucide-react';
import {
  ContentBundle,
  DepartmentModule,
  GlossaryEntry,
  LessonDef,
  QualifyingExamBlock,
  TutorBeat,
  UserProgressState,
} from './types/econ';
import {
  CustomContentOverlay,
  EMPTY_OVERLAY,
  fetchBaseContentBundle,
  INITIAL_PROGRESS,
  loadCustomOverlay,
  loadUserProgress,
  mergeBaseAndOverlay,
  parseAndApplyImportedJson,
  saveCustomOverlay,
  saveUserProgress,
} from './content/contentManager';
import { classifyAcademicRank, leagueForXp, reviewSrsCard, todayEpochDay, updateIrtTheta } from './engine/pedagogyEngines';
import { EconQuestLogo } from './components/EconQuestLogo';
import { FacultyPathView } from './components/FacultyPathView';
import { LabView } from './components/LabView';
import { ExamsAndLibraryView } from './components/ExamsAndLibraryView';
import { ProfileView } from './components/ProfileView';
import { ContentStudioView } from './components/ContentStudioView';
import { TutorChatView } from './components/TutorChatView';

type MainTab = 'FACULTY' | 'LAB' | 'EXAMS' | 'STUDIO' | 'PROFILE';

interface ActiveChatSession {
  lesson?: LessonDef;
  title: string;
  canonicalBook: string;
  greeting: string;
  beats: TutorBeat[];
  isQualifyingExam: boolean;
}

const TAB_TITLES: Record<MainTab, { label: string; subtitle: string }> = {
  FACULTY: { label: 'Faculdade Portátil', subtitle: 'Trilhas Socráticas, Demonstrações & Cálculos' },
  LAB: { label: 'Laboratório Quantitativo', subtitle: '8 Simuladores Matemáticos Interativos ao Vivo' },
  EXAMS: { label: 'Exames & Enciclopédia', subtitle: 'Guru Léo, Bancas Calibradas (+1 / -1 / 0) & Glossário' },
  STUDIO: { label: 'Estúdio CMS', subtitle: 'Criar, Editar e Importar Módulos em JSON' },
  PROFILE: { label: 'Perfil Acadêmico', subtitle: 'Radar de Competências, TRI & Revisão Espaçada' },
};

export function App() {
  const [baseBundle, setBaseBundle] = useState<ContentBundle | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [overlay, setOverlay] = useState<CustomContentOverlay>(() => loadCustomOverlay());
  const [progress, setProgress] = useState<UserProgressState>(() => loadUserProgress());
  const [tab, setTab] = useState<MainTab>('FACULTY');
  const [selectedDeptId, setSelectedDeptId] = useState<string>('d1');
  const [activeChat, setActiveChat] = useState<ActiveChatSession | null>(null);

  useEffect(() => {
    fetchBaseContentBundle()
      .then((b) => setBaseBundle(b))
      .catch((err) => setLoadError(String(err)));
  }, []);

  useEffect(() => {
    saveUserProgress(progress);
    document.documentElement.classList.toggle('dark', progress.theme === 'dark');
  }, [progress]);

  useEffect(() => {
    saveCustomOverlay(overlay);
  }, [overlay]);

  const bundle = useMemo<ContentBundle>(() => {
    if (!baseBundle) return { departments: [], qualifyingBlocks: [], glossary: [] };
    return mergeBaseAndOverlay(baseBundle, overlay);
  }, [baseBundle, overlay]);

  const totalLessons = useMemo(
    () => bundle.departments.reduce((acc, d) => acc + d.lessons.length, 0),
    [bundle.departments]
  );
  const completedLessons = useMemo(
    () => Object.values(progress.lessonProgress).filter((lp) => lp.completed).length,
    [progress.lessonProgress]
  );
  const overallPct = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
  const league = leagueForXp(progress.totalXp);
  const rank = classifyAcademicRank(progress.estimatedTheta, Math.max(1, bundle.departments.length));

  const toggleTheme = () =>
    setProgress((p) => ({ ...p, theme: p.theme === 'dark' ? 'light' : 'dark' }));

  const unlockAllDepts = () =>
    setProgress((p) => ({ ...p, unlockedMaxDept: Math.max(p.unlockedMaxDept, bundle.departments.length) }));

  const startLessonChat = (lesson: LessonDef) => {
    setActiveChat({
      lesson,
      title: lesson.title,
      canonicalBook: lesson.canonicalBook,
      greeting: lesson.guruGreeting,
      beats: lesson.beats,
      isQualifyingExam: false,
    });
  };

  const startLessonById = (lessonId: string) => {
    const found = bundle.departments.flatMap((d) => d.lessons).find((l) => l.id === lessonId);
    if (found) startLessonChat(found);
  };

  const startQualifyingExam = (areaFilter?: string) => {
    const matching = bundle.qualifyingBlocks
      .filter(
        (b) =>
          !areaFilter ||
          b.departmentArea.toLowerCase().includes(areaFilter.toLowerCase()) ||
          b.referenceBib.toLowerCase().includes(areaFilter.toLowerCase())
      )
      .slice(0, 3);
    if (matching.length === 0) return;

    const beats: TutorBeat[] = matching.map((b, idx) => ({
      type: 'qualifying_block',
      id: `sim_${b.id}_${idx}`,
      guruIntro: `📋 **Bloco ${idx + 1}/${matching.length}** — ${b.departmentArea}\n📚 Referência: ${b.referenceBib}\n\n☕ Ponte real: ${b.everydayAnchor}\n\nRegra calibrada: acerto (+1), erro (-1), pular (0).`,
      blockId: b.id,
      inlineBlock: b,
    }));

    setActiveChat({
      title: `Exame de Qualificação · ${areaFilter ?? 'Banca Geral'}`,
      canonicalBook: 'Mas-Colell · Romer · Sargent · Woodford · Brealey-Myers · Wooldridge',
      greeting: `Bem-vindo ao **Exame de Qualificação (${areaFilter ?? 'Banca Geral'})**! 🎓\n\nVamos resolver ${matching.length} blocos de 5 assertivas (V, F ou Pular). Ao final de cada bloco eu comento cada teorema item a item!`,
      beats,
      isQualifyingExam: true,
    });
  };

  const handleRecordConcept = (conceptTag: string, isCorrect: boolean) => {
    const today = todayEpochDay();
    setProgress((prev) => {
      const existing = prev.srsCards[conceptTag] ?? {
        conceptKey: conceptTag,
        departmentId: activeChat?.lesson?.departmentId ?? selectedDeptId,
        repetitions: 0,
        intervalDays: 0,
        easeFactor: 2.5,
        lastReviewEpochDay: 0,
        nextReviewEpochDay: 0,
        totalAttempts: 0,
        totalCorrect: 0,
      };
      const updatedCard = reviewSrsCard(existing, isCorrect, today);
      const nextHearts =
        !isCorrect && !prev.unlimitedHeartsMode && !activeChat?.isQualifyingExam
          ? Math.max(0, prev.hearts - 1)
          : prev.hearts;
      return {
        ...prev,
        hearts: nextHearts,
        srsCards: { ...prev.srsCards, [conceptTag]: updatedCard },
      };
    });
  };

  const handleCompleteChat = (correctPoints: number, totalPoints: number, maxCombo: number): number => {
    const accuracy = Math.round((correctPoints / Math.max(1, totalPoints)) * 100);
    const baseXp = activeChat?.lesson?.xpReward ?? 100;
    const earnedXp =
      Math.round(baseXp * (0.4 + 0.6 * (accuracy / 100))) + (accuracy === 100 ? 25 : 0) + Math.min(30, maxCombo * 5);
    const today = todayEpochDay();

    setProgress((prev) => {
      const nextStreak =
        prev.lastActiveEpochDay === 0
          ? 1
          : prev.lastActiveEpochDay === today
            ? Math.max(1, prev.currentStreak)
            : prev.lastActiveEpochDay === today - 1
              ? prev.currentStreak + 1
              : 1;

      const nextLessonProg = { ...prev.lessonProgress };
      let nextUnlocked = prev.unlockedMaxDept;
      let nextTheta = prev.estimatedTheta;

      if (activeChat?.lesson) {
        const l = activeChat.lesson;
        const old = nextLessonProg[l.id];
        const stars = accuracy >= 95 ? 3 : accuracy >= 75 ? 2 : accuracy >= 50 ? 1 : 0;
        const passed = accuracy >= 50;
        nextLessonProg[l.id] = {
          lessonId: l.id,
          completed: (old?.completed ?? false) || passed,
          bestAccuracyPercent: Math.max(old?.bestAccuracyPercent ?? 0, accuracy),
          stars: Math.max(old?.stars ?? 0, stars),
          attempts: (old?.attempts ?? 0) + 1,
          xpEarned: (old?.xpEarned ?? 0) + earnedXp,
        };
        const deptOrder = bundle.departments.find((d) => d.id === l.departmentId)?.order ?? 1;
        if (l.isBossExam && passed) {
          nextUnlocked = Math.max(nextUnlocked, Math.min(bundle.departments.length, deptOrder + 1));
        }
        nextTheta = updateIrtTheta(prev.estimatedTheta, l.difficulty, accuracy >= 70, 4);
      }

      return {
        ...prev,
        totalXp: prev.totalXp + earnedXp,
        currentStreak: nextStreak,
        longestStreak: Math.max(prev.longestStreak, nextStreak),
        lastActiveEpochDay: today,
        unlockedMaxDept: nextUnlocked,
        estimatedTheta: nextTheta,
        lessonProgress: nextLessonProg,
      };
    });

    return earnedXp;
  };

  if (loadError) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6 text-center">
        <div className="max-w-md space-y-4 rounded-3xl border border-rose-500/40 bg-white p-7 shadow-lg dark:bg-slate-900">
          <div className="flex justify-center">
            <EconQuestLogo size="md" />
          </div>
          <h1 className="text-xl font-black text-rose-600">Erro ao carregar conteúdo modular</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">{loadError}</p>
        </div>
      </div>
    );
  }

  if (!baseBundle) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6">
        <EconQuestLogo size="lg" />
        <div className="flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400">
          <span className="h-2 w-2 animate-ping rounded-full bg-emerald-500" />
          Carregando os 18 Departamentos da Faculdade Portátil...
        </div>
      </div>
    );
  }

  if (activeChat) {
    return (
      <TutorChatView
        title={activeChat.title}
        canonicalBook={activeChat.canonicalBook}
        greeting={activeChat.greeting}
        beats={activeChat.beats}
        allQualifyingBlocks={bundle.qualifyingBlocks}
        hearts={progress.hearts}
        unlimitedHearts={progress.unlimitedHeartsMode}
        isQualifyingExam={activeChat.isQualifyingExam}
        onRecordConcept={handleRecordConcept}
        onComplete={handleCompleteChat}
        onClose={() => setActiveChat(null)}
      />
    );
  }

  const navItems: { id: MainTab; label: string; badge?: string; Icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'FACULTY', label: 'Faculdade', badge: `${bundle.departments.length}`, Icon: GraduationCap },
    { id: 'LAB', label: 'Laboratório', badge: '8', Icon: LineChart },
    { id: 'EXAMS', label: 'Exames & Guru', badge: `${bundle.qualifyingBlocks.length}`, Icon: BookOpen },
    { id: 'STUDIO', label: 'Estúdio CMS', Icon: Sliders },
    { id: 'PROFILE', label: 'Perfil', Icon: User },
  ];

  const allUnlocked = progress.unlockedMaxDept >= bundle.departments.length;

  return (
    <div className="min-h-screen text-slate-900 dark:text-slate-100">
      <div className="mx-auto flex min-h-screen max-w-[1440px]">
        {/* SIDEBAR FIXA PARA DESKTOP (lg+) */}
        <aside className="sticky top-0 hidden h-screen w-72 shrink-0 flex-col justify-between border-r border-slate-200/80 bg-white/85 px-4 py-5 backdrop-blur-xl lg:flex dark:border-slate-800/80 dark:bg-slate-900/80">
          <div className="space-y-6">
            <button
              onClick={() => setTab('FACULTY')}
              className="w-full rounded-2xl px-2 py-1 text-left transition hover:bg-slate-100/80 dark:hover:bg-slate-800/60"
            >
              <EconQuestLogo size="md" />
            </button>

            <nav className="space-y-1.5" aria-label="Navegação Principal">
              {navItems.map(({ id, label, badge, Icon }) => {
                const active = tab === id;
                return (
                  <button
                    key={id}
                    onClick={() => setTab(id)}
                    className={`group flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-sm font-bold transition ${
                      active
                        ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/25'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className={`h-4.5 w-4.5 ${active ? 'text-white' : 'text-slate-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400'}`} />
                      <span>{label}</span>
                    </span>
                    {badge && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-black tabular-nums ${
                          active
                            ? 'bg-white/20 text-white'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Cartão Vivo de Progresso na Sidebar */}
            <div className="space-y-3 rounded-3xl border border-slate-200/80 bg-slate-50/90 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black tracking-wider text-slate-500 uppercase">Status Acadêmico</span>
                <span className="text-[11px] font-extrabold" style={{ color: league.color }}>
                  {league.title}
                </span>
              </div>
              <div className="text-xs font-extrabold text-slate-800 dark:text-slate-100">{rank.title}</div>
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-semibold text-slate-500">
                  <span>Progresso Geral</span>
                  <span className="tabular-nums">
                    {completedLessons}/{totalLessons} ({overallPct}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-500"
                    style={{ width: `${Math.max(4, overallPct)}%` }}
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-1.5 pt-1 text-center">
                <div className="rounded-xl bg-white py-1.5 shadow-2xs dark:bg-slate-900">
                  <div className="flex items-center justify-center gap-0.5 text-xs font-black text-orange-600">
                    <Flame className="h-3.5 w-3.5 fill-orange-500" /> {progress.currentStreak}
                  </div>
                  <div className="text-[9px] font-bold text-slate-400">DIAS</div>
                </div>
                <div className="rounded-xl bg-white py-1.5 shadow-2xs dark:bg-slate-900">
                  <div className="flex items-center justify-center gap-0.5 text-xs font-black text-blue-600">
                    <Zap className="h-3.5 w-3.5 fill-blue-500" /> {progress.totalXp}
                  </div>
                  <div className="text-[9px] font-bold text-slate-400">XP</div>
                </div>
                <div className="rounded-xl bg-white py-1.5 shadow-2xs dark:bg-slate-900">
                  <div className="flex items-center justify-center gap-0.5 text-xs font-black text-rose-600">
                    <Heart className="h-3.5 w-3.5 fill-rose-600" /> {progress.unlimitedHeartsMode ? '∞' : progress.hearts}
                  </div>
                  <div className="text-[9px] font-bold text-slate-400">VIDAS</div>
                </div>
              </div>
            </div>
          </div>

          {/* Rodapé da Sidebar: Tema + Acesso Livre */}
          <div className="space-y-2 border-t border-slate-200/80 pt-3 dark:border-slate-800">
            {!allUnlocked && (
              <button
                onClick={unlockAllDepts}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500/12 px-3 py-2 text-xs font-extrabold text-emerald-700 transition hover:bg-emerald-500/20 dark:text-emerald-300"
              >
                <Unlock className="h-3.5 w-3.5" /> Liberar Todos os {bundle.departments.length} Deptos
              </button>
            )}
            <div className="flex items-center justify-between gap-2">
              <button
                onClick={toggleTheme}
                className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                {progress.theme === 'dark' ? <Sun className="h-3.5 w-3.5 text-amber-400" /> : <Moon className="h-3.5 w-3.5 text-indigo-600" />}
                {progress.theme === 'dark' ? 'Modo Claro' : 'Modo Escuro'}
              </button>
              <span className="rounded-xl bg-slate-100 px-2.5 py-2 font-mono text-[10px] font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                v4.0
              </span>
            </div>
          </div>
        </aside>

        {/* ÁREA PRINCIPAL RESPONSIVA */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Header Superior Profissional (Mobile + Desktop) */}
          <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/85 px-4 py-3 backdrop-blur-xl lg:px-8 dark:border-slate-800/80 dark:bg-slate-900/85">
            <div className="flex items-center justify-between gap-3">
              {/* Mobile: Mostra Logo + Nome; Desktop: Mostra título contextual da seção */}
              <div className="flex min-w-0 items-center gap-3">
                <div className="lg:hidden">
                  <EconQuestLogo size="sm" />
                </div>
                <div className="hidden min-w-0 lg:block">
                  <div className="flex items-center gap-2">
                    <h2 className="truncate text-base font-black tracking-tight">{TAB_TITLES[tab].label}</h2>
                    <span className="rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-700 dark:text-emerald-300">
                      {bundle.departments.length} Deptos · {bundle.qualifyingBlocks.length * 5} Assertivas
                    </span>
                  </div>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">{TAB_TITLES[tab].subtitle}</p>
                </div>
              </div>

              {/* Ações Rápidas no Topo */}
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-2.5 rounded-full border border-slate-200/80 bg-slate-50 px-3 py-1.5 text-xs font-black lg:hidden dark:border-slate-800 dark:bg-slate-800/80">
                  <span className="flex items-center gap-0.5 text-orange-600">
                    <Flame className="h-3.5 w-3.5 fill-orange-500" /> {progress.currentStreak}
                  </span>
                  <span className="flex items-center gap-0.5 text-blue-600">
                    <Zap className="h-3.5 w-3.5 fill-blue-500" /> {progress.totalXp}
                  </span>
                </div>

                <button
                  onClick={() => startQualifyingExam()}
                  className="hidden items-center gap-1.5 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 px-3.5 py-1.5 text-xs font-extrabold text-white shadow-xs transition hover:brightness-110 sm:flex"
                >
                  <Sparkles className="h-3.5 w-3.5" /> Exame Rápido (V/F)
                </button>

                <button
                  onClick={toggleTheme}
                  aria-label="Alternar tema claro ou escuro"
                  className="rounded-full border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-100 lg:hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {progress.theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-indigo-600" />}
                </button>
              </div>
            </div>
          </header>

          {/* Conteúdo Principal com Animação Fluida */}
          <main key={tab} className="animate-fade-up flex-1 px-4 pt-5 pb-24 lg:px-8 lg:pb-12">
            {tab === 'FACULTY' && (
              <FacultyPathView
                bundle={bundle}
                progress={progress}
                selectedDeptId={selectedDeptId}
                onSelectDept={setSelectedDeptId}
                onStartLesson={startLessonChat}
                onStartQualifyingExam={startQualifyingExam}
                onUnlockAllDepts={unlockAllDepts}
                onOpenStudio={() => setTab('STUDIO')}
              />
            )}
            {tab === 'LAB' && <LabView />}
            {tab === 'EXAMS' && (
              <ExamsAndLibraryView
                bundle={bundle}
                progress={progress}
                onStartQualifyingExam={startQualifyingExam}
                onStartLessonById={startLessonById}
              />
            )}
            {tab === 'STUDIO' && (
              <ContentStudioView
                bundle={bundle}
                overlay={overlay}
                onAddDepartment={(dept: DepartmentModule) =>
                  setOverlay((o) => ({ ...o, departments: [...o.departments, dept] }))
                }
                onAddLesson={(lesson: LessonDef) =>
                  setOverlay((o) => ({ ...o, extraLessons: [...o.extraLessons, lesson] }))
                }
                onAddQualifyingBlock={(block: QualifyingExamBlock) =>
                  setOverlay((o) => ({ ...o, extraQualifyingBlocks: [...o.extraQualifyingBlocks, block] }))
                }
                onAddGlossary={(entry: GlossaryEntry) =>
                  setOverlay((o) => ({ ...o, extraGlossary: [...o.extraGlossary, entry] }))
                }
                onImportJsonText={(raw: string) => {
                  try {
                    const { nextOverlay, summary } = parseAndApplyImportedJson(raw, overlay);
                    setOverlay(nextOverlay);
                    return { ok: true, message: summary };
                  } catch (e) {
                    return { ok: false, message: `Erro ao importar JSON: ${e instanceof Error ? e.message : String(e)}` };
                  }
                }}
                onResetCustomContent={() => setOverlay({ ...EMPTY_OVERLAY })}
                onPreviewLesson={startLessonChat}
              />
            )}
            {tab === 'PROFILE' && (
              <ProfileView
                bundle={bundle}
                progress={progress}
                onToggleUnlimitedHearts={() =>
                  setProgress((p) => ({ ...p, unlimitedHeartsMode: !p.unlimitedHeartsMode, hearts: 5 }))
                }
                onToggleTheme={toggleTheme}
                onUnlockAllDepts={unlockAllDepts}
                onResetProgress={() => setProgress({ ...INITIAL_PROGRESS, theme: progress.theme })}
              />
            )}
          </main>
        </div>
      </div>

      {/* Navegação Inferior Flutuante Apenas em Mobile/Tablet (< lg) */}
      <nav className="fixed right-0 bottom-0 left-0 z-30 border-t border-slate-200/80 bg-white/95 backdrop-blur-xl lg:hidden dark:border-slate-800 dark:bg-slate-900/95">
        <div className="mx-auto grid max-w-xl grid-cols-5 px-2 py-2">
          {navItems.map(({ id, label, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`flex flex-col items-center gap-0.5 rounded-2xl py-1.5 text-[10px] font-extrabold transition ${
                  active
                    ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="truncate">{label.split(' ')[0]}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
export default App;
