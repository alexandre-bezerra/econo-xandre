import {
  ContentBundle,
  DifficultyTier,
  QualifyingChoice,
  QualifyingExamBlock,
  SrsCard,
} from '../types/econ';

export interface QualifyingItemResult {
  index: number;
  statement: string;
  userChoice: QualifyingChoice;
  actualIsTrue: boolean;
  pointsDelta: number;
  guruDebrief: string;
  formulaNote?: string;
}

export interface QualifyingEvaluation {
  rawScore: number;
  flooredScore: number;
  maxScore: number;
  correctCount: number;
  wrongCount: number;
  skippedCount: number;
  normalizedPercent: number;
  verdict: string;
  items: QualifyingItemResult[];
}

export function evaluateQualifyingBlock(
  block: QualifyingExamBlock,
  choices: Record<number, QualifyingChoice>
): QualifyingEvaluation {
  let correctCount = 0;
  let wrongCount = 0;
  let skippedCount = 0;

  const items: QualifyingItemResult[] = block.assertions.map((a) => {
    const choice = choices[a.index] ?? 'SKIP';
    let pointsDelta = 0;
    if (choice === 'SKIP') {
      skippedCount++;
    } else if ((choice === 'TRUE' && a.isTrue) || (choice === 'FALSE' && !a.isTrue)) {
      correctCount++;
      pointsDelta = 1;
    } else {
      wrongCount++;
      pointsDelta = -1;
    }
    return {
      index: a.index,
      statement: a.statement,
      userChoice: choice,
      actualIsTrue: a.isTrue,
      pointsDelta,
      guruDebrief: a.guruDebrief,
      formulaNote: a.formulaNote,
    };
  });

  const rawScore = correctCount - wrongCount;
  const maxScore = Math.max(1, block.assertions.length);
  const flooredScore = Math.max(0, Math.min(maxScore, rawScore));
  const normalizedPercent = Math.round((flooredScore / maxScore) * 100);
  const ratio = flooredScore / maxScore;

  const verdict =
    ratio >= 0.99
      ? 'Distinção Máxima (Summa Cum Laude)! Domínio absoluto da teoria.'
      : ratio >= 0.75
        ? 'Excelente desempenho! Nível de aprovação em Exame de Qualificação.'
        : ratio >= 0.5
          ? 'Boa base analítica — atenção às hipóteses ocultas de cada teorema!'
          : wrongCount > correctCount
            ? 'Cuidado com o chute! 1 erro anula 1 acerto — pular na dúvida protege sua nota.'
            : 'Ótimo começo! Vamos revisar cada assertiva com calma.';

  return { rawScore, flooredScore, maxScore, correctCount, wrongCount, skippedCount, normalizedPercent, verdict, items };
}

export function todayEpochDay(): number {
  return Math.floor(Date.now() / 86_400_000);
}

export function reviewSrsCard(card: SrsCard, isCorrect: boolean, today: number): SrsCard {
  const q = isCorrect ? 5 : 1;
  const newEase = Math.max(1.3, card.easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));
  const newReps = q < 3 ? 0 : card.repetitions + 1;
  const newInterval =
    q < 3 ? 1 : newReps === 1 ? 1 : newReps === 2 ? 4 : Math.max(2, Math.round(card.intervalDays * newEase));

  return {
    ...card,
    repetitions: newReps,
    intervalDays: newInterval,
    easeFactor: newEase,
    lastReviewEpochDay: today,
    nextReviewEpochDay: today + newInterval,
    totalAttempts: card.totalAttempts + 1,
    totalCorrect: card.totalCorrect + (isCorrect ? 1 : 0),
  };
}

export function memoryStrength(card: SrsCard, today: number): number {
  if (card.totalAttempts === 0 || card.lastReviewEpochDay === 0) return 0;
  const elapsed = Math.max(0, today - card.lastReviewEpochDay);
  const stability = Math.max(1, card.intervalDays * 1.45);
  return Math.max(0.05, Math.min(1, Math.exp(-elapsed / stability)));
}

const DIFFICULTY_B: Record<DifficultyTier, number> = {
  INICIANTE: -1.6,
  BASICO: -0.7,
  INTERMEDIARIO: 0.2,
  AVANCADO: 1.1,
  POS_GRADUACAO: 1.9,
};

export function updateIrtTheta(theta: number, difficulty: DifficultyTier, isCorrect: boolean, answeredSoFar: number): number {
  const b = DIFFICULTY_B[difficulty];
  const p = 1 / (1 + Math.exp(-1.25 * (theta - b)));
  const step = 1.15 / (1 + 0.18 * answeredSoFar);
  const next = theta + step * ((isCorrect ? 1 : 0) - p);
  return Math.max(-2.5, Math.min(2.5, next));
}

export function classifyAcademicRank(theta: number, totalDepartments: number) {
  if (theta < -1.1) return { title: 'Calouro em Economia', unlockedTier: 1 };
  if (theta < -0.4) return { title: 'Graduando em Mercados', unlockedTier: Math.min(2, totalDepartments) };
  if (theta < 0.25) return { title: 'Bacharel em Micro & Jogos', unlockedTier: Math.min(4, totalDepartments) };
  if (theta < 0.95) return { title: 'Mestre em Macro & Moeda', unlockedTier: Math.min(6, totalDepartments) };
  if (theta < 1.55) return { title: 'Doutorando em Economia & Finanças', unlockedTier: Math.min(7, totalDepartments) };
  return { title: 'Professor Catedrático · Nobel', unlockedTier: totalDepartments };
}

export interface LeagueInfo {
  title: string;
  minXp: number;
  color: string;
}

export const LEAGUES: LeagueInfo[] = [
  { title: 'Calouro', minXp: 0, color: '#B45309' },
  { title: 'Graduando', minXp: 350, color: '#64748B' },
  { title: 'Bacharel', minXp: 1000, color: '#EAB308' },
  { title: 'Mestre', minXp: 2200, color: '#2563EB' },
  { title: 'Doutor (PhD)', minXp: 4000, color: '#DC2626' },
  { title: 'Catedrático Nobel', minXp: 7000, color: '#7C3AED' },
];

export function leagueForXp(xp: number): LeagueInfo {
  return [...LEAGUES].reverse().find((l) => xp >= l.minXp) ?? LEAGUES[0];
}

export interface GuruAnswer {
  replyText: string;
  formula?: string;
  referenceBook?: string;
  relatedLessonId?: string;
}

/**
 * Consultor Guru dinâmico: pesquisa em TODOS os módulos, exames e glossário (incluindo itens criados no CMS!).
 */
export function answerGuruQuestion(rawQuery: string, bundle: ContentBundle): GuruAnswer {
  const q = rawQuery.trim().toLowerCase();
  if (!q) {
    return {
      replyText:
        'Pergunte sobre qualquer tema de Economia ou Finanças Corporativas — como Bellman, Woodford, Mas-Colell, Slutsky, WACC, Modigliani-Miller, Black-Scholes, LATE ou Cointegração!',
    };
  }

  const qualMatch = bundle.qualifyingBlocks.find(
    (b) =>
      b.departmentArea.toLowerCase().includes(q) ||
      b.referenceBib.toLowerCase().includes(q) ||
      b.everydayAnchor.toLowerCase().includes(q) ||
      b.assertions.some((a) => a.statement.toLowerCase().includes(q) || a.guruDebrief.toLowerCase().includes(q))
  );

  const glossMatch = bundle.glossary.find(
    (g) =>
      g.term.toLowerCase().includes(q) ||
      g.definition.toLowerCase().includes(q) ||
      g.reference.toLowerCase().includes(q) ||
      (g.formula?.toLowerCase().includes(q) ?? false)
  );

  if (glossMatch) {
    return {
      replyText: `Vamos traduzir ${glossMatch.term} da teoria avançada para o mundo real:\n\n${glossMatch.definition}\n\n☕ Na prática: ${glossMatch.example}`,
      formula: glossMatch.formula,
      referenceBook: glossMatch.reference,
      relatedLessonId: qualMatch?.lessonId,
    };
  }

  if (qualMatch) {
    const assertion =
      qualMatch.assertions.find((a) => a.statement.toLowerCase().includes(q) || a.guruDebrief.toLowerCase().includes(q)) ??
      qualMatch.assertions[0];
    return {
      replyText: `Tema central de ${qualMatch.departmentArea}!\n\n☕ Ponte cotidiana: ${qualMatch.everydayAnchor}\n\n💡 Insight formal: ${assertion.guruDebrief}`,
      formula: assertion.formulaNote,
      referenceBook: qualMatch.referenceBib,
      relatedLessonId: qualMatch.lessonId,
    };
  }

  return {
    replyText: `Excelente curiosidade sobre "${rawQuery}"! Tente consultar termos como Bellman, Woodford, WACC, Black-Scholes, Slutsky, Ramsey, LATE, Cointegração — ou adicione este novo tema na aba Estúdio (CMS) para que eu passe a ensiná-lo na hora!`,
  };
}
