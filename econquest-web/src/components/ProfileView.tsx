import React from 'react';
import { ContentBundle, UserProgressState } from '../types/econ';
import { classifyAcademicRank, leagueForXp } from '../engine/pedagogyEngines';
import { EconMascot } from './EconMascot';

interface Props {
  bundle: ContentBundle;
  progress: UserProgressState;
  onToggleUnlimitedHearts: () => void;
  onToggleTheme: () => void;
  onUnlockAllDepts: () => void;
  onResetProgress: () => void;
}

export function ProfileView({
  bundle,
  progress,
  onToggleUnlimitedHearts,
  onToggleTheme,
  onUnlockAllDepts,
  onResetProgress,
}: Props) {
  const rank = classifyAcademicRank(progress.estimatedTheta, bundle.departments.length);
  const league = leagueForXp(progress.totalXp);
  const totalLessons = bundle.departments.reduce((acc, d) => acc + d.lessons.length, 0);
  const completedLessons = Object.values(progress.lessonProgress).filter((l) => l.completed).length;

  const deptMasteries = bundle.departments.map((d) => {
    if (d.lessons.length === 0) return { dept: d, pct: 0 };
    const sum = d.lessons.reduce((acc, l) => {
      const lp = progress.lessonProgress[l.id];
      return acc + (lp?.completed ? lp.bestAccuracyPercent : 0);
    }, 0);
    return { dept: d, pct: Math.round(sum / d.lessons.length) };
  });

  // Radar SVG dinâmico para N departamentos (8, 9, 10... conforme o usuário expande o currículo!)
  const N = Math.max(3, deptMasteries.length);
  const cx = 130;
  const cy = 130;
  const maxR = 96;
  const ptAt = (i: number, frac: number) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * i) / N;
    return [cx + maxR * frac * Math.cos(angle), cy + maxR * frac * Math.sin(angle)] as const;
  };

  const dataPoly = deptMasteries
    .map((m, i) => ptAt(i, Math.max(0.12, m.pct / 100)).join(','))
    .join(' ');

  return (
    <div className="space-y-6 pb-24">
      <div className="flex flex-wrap items-center gap-4 rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <EconMascot mood="celebrate" size={72} />
        <div className="flex-1">
          <div className="text-xs font-black uppercase" style={{ color: league.color }}>
            🎓 {league.title} · Proficiência TRI θ = {progress.estimatedTheta.toFixed(2)}
          </div>
          <h1 className="text-2xl font-black">{rank.title}</h1>
          <p className="text-sm text-slate-500">
            {completedLessons} de {totalLessons} aulas concluídas · {progress.totalXp} XP · {progress.currentStreak} dias de ofensiva 🔥
          </p>
        </div>
      </div>

      {/* Radar dinâmico de N departamentos */}
      <div className="grid gap-6 rounded-3xl border border-slate-200 bg-white p-6 md:grid-cols-2 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col items-center justify-center">
          <h2 className="mb-2 text-sm font-extrabold">Radar de Domínio ({bundle.departments.length} Departamentos)</h2>
          <svg width="260" height="260" viewBox="0 0 260 260">
            {[0.25, 0.5, 0.75, 1.0].map((s) => (
              <polygon
                key={s}
                points={Array.from({ length: N }, (_, i) => ptAt(i, s).join(',')).join(' ')}
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.16"
                strokeWidth="1.5"
              />
            ))}
            {Array.from({ length: N }, (_, i) => {
              const [ex, ey] = ptAt(i, 1);
              return <line key={i} x1={cx} y1={cy} x2={ex} y2={ey} stroke="currentColor" strokeOpacity="0.15" />;
            })}
            <polygon points={dataPoly} fill="#16A34A" fillOpacity="0.24" stroke="#16A34A" strokeWidth="3" />
            {deptMasteries.map((m, i) => {
              const [px, py] = ptAt(i, Math.max(0.12, m.pct / 100));
              return <circle key={m.dept.id} cx={px} cy={py} r="4.5" fill={m.dept.accentHex} />;
            })}
          </svg>
        </div>
        <div className="flex flex-col justify-center space-y-2">
          {deptMasteries.map(({ dept, pct }) => (
            <div key={dept.id} className="space-y-1">
              <div className="flex justify-between text-xs font-bold">
                <span>
                  {dept.code} · {dept.shortName}
                </span>
                <span style={{ color: dept.accentHex }}>{pct}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: dept.accentHex }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Preferências */}
      <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-extrabold">Preferências da Faculdade Portátil</h2>
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-bold">Modo Estudo Livre (Vidas ∞)</div>
            <div className="text-xs text-slate-500">Estude teoria avançada sem perder corações</div>
          </div>
          <button
            onClick={onToggleUnlimitedHearts}
            className={`rounded-full px-4 py-1.5 text-xs font-black text-white ${
              progress.unlimitedHeartsMode ? 'bg-emerald-600' : 'bg-slate-400'
            }`}
          >
            {progress.unlimitedHeartsMode ? 'ATIVADO ∞' : 'DESATIVADO'}
          </button>
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 pt-4 dark:border-slate-800">
          <div>
            <div className="text-sm font-bold">Tema Visual</div>
            <div className="text-xs text-slate-500">Alterne entre Modo Claro e Modo Escuro</div>
          </div>
          <button
            onClick={onToggleTheme}
            className="rounded-full border border-slate-300 px-4 py-1.5 text-xs font-extrabold dark:border-slate-700"
          >
            {progress.theme === 'dark' ? '🌙 Escuro' : '☀️ Claro'}
          </button>
        </div>

        <div className="flex flex-wrap gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
          <button
            onClick={onUnlockAllDepts}
            className="rounded-2xl border border-emerald-600 px-4 py-2 text-xs font-extrabold text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-400"
          >
            🔓 Liberar Todos os {bundle.departments.length} Departamentos
          </button>
          <button
            onClick={() => {
              if (window.confirm('Resetar XP, ofensiva e progresso local? (Seus módulos do Estúdio CMS serão preservados!)')) {
                onResetProgress();
              }
            }}
            className="rounded-2xl border border-rose-500 px-4 py-2 text-xs font-extrabold text-rose-600 hover:bg-rose-500/10"
          >
            Resetar Progresso
          </button>
        </div>
      </div>
    </div>
  );
}
