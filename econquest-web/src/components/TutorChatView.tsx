import React, { useEffect, useRef, useState } from 'react';
import { X, Sparkles, Flame, Heart } from 'lucide-react';
import {
  ChatReplyOption,
  DEFAULT_GRAPH_PARAMS,
  GraphParams,
  LessonDef,
  ProofStepOption,
  QualifyingChoice,
  QualifyingExamBlock,
  TutorBeat,
} from '../types/econ';
import { evaluateGraphChallenge } from '../engine/economicModels';
import { evaluateQualifyingBlock, QualifyingEvaluation } from '../engine/pedagogyEngines';
import { EconMascot, RichText } from './EconMascot';
import { EconQuestLogo } from './EconQuestLogo';
import { InteractiveGraphWidget } from './EconomicGraphs';
import { MathFormula } from './MathFormula';

type ChatItem =
  | { id: string; kind: 'guru'; text: string; tag?: string; positive?: boolean }
  | { id: string; kind: 'user'; text: string }
  | { id: string; kind: 'theory'; title: string; formula: string; bridge: string; refBook: string }
  | { id: string; kind: 'debrief'; evalResult: QualifyingEvaluation; refBook: string };

interface Props {
  title: string;
  canonicalBook: string;
  greeting: string;
  beats: TutorBeat[];
  allQualifyingBlocks: QualifyingExamBlock[];
  hearts: number;
  unlimitedHearts: boolean;
  isQualifyingExam?: boolean;
  onRecordConcept: (conceptTag: string, isCorrect: boolean) => void;
  onComplete: (correctPoints: number, totalPoints: number, maxCombo: number) => number;
  onClose: () => void;
}

export function TutorChatView({
  title,
  canonicalBook,
  greeting,
  beats,
  allQualifyingBlocks,
  hearts,
  unlimitedHearts,
  isQualifyingExam = false,
  onRecordConcept,
  onComplete,
  onClose,
}: Props) {
  const [beatIdx, setBeatIdx] = useState(0);
  const [messages, setMessages] = useState<ChatItem[]>([
    { id: 'greet_0', kind: 'guru', text: greeting, tag: `🦉 Léo · ${canonicalBook}` },
  ]);
  const [typing, setTyping] = useState(false);
  const [waitingContinue, setWaitingContinue] = useState(false);
  const [usedDeepDives, setUsedDeepDives] = useState<string[]>([]);
  const [correctPts, setCorrectPts] = useState(0);
  const [totalPts, setTotalPts] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [finishedXp, setFinishedXp] = useState<number | null>(null);

  // Local interactive states
  const [graphParams, setGraphParams] = useState<GraphParams>(DEFAULT_GRAPH_PARAMS);
  const [numericVal, setNumericVal] = useState(0);
  const [numericInputText, setNumericInputText] = useState('0');
  const [showNumericHint, setShowNumericHint] = useState(false);
  const [proofStepIdx, setProofStepIdx] = useState(0);
  const [proofSolvedLines, setProofSolvedLines] = useState<string[]>([]);
  const [proofFeedback, setProofFeedback] = useState<{ text: string; ok: boolean } | null>(null);
  const [proofMissedThisBeat, setProofMissedThisBeat] = useState(false);
  const [qualChoices, setQualChoices] = useState<Record<number, QualifyingChoice>>({});

  const seqRef = useRef(1);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const deliveredBeatsRef = useRef<Set<number>>(new Set());
  const endRef = useRef<HTMLDivElement>(null);
  const nextId = (p: string) => `${p}_${seqRef.current++}`;
  const currentBeat = beats[beatIdx];

  const scheduleReply = (fn: () => void, ms = 240) => {
    if (timerRef.current !== null) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      fn();
    }, ms);
  };

  const resolveBlock = (beat: Extract<TutorBeat, { type: 'qualifying_block' }>): QualifyingExamBlock | undefined =>
    beat.inlineBlock ?? allQualifyingBlocks.find((b) => b.id === beat.blockId);

  const deliverBeat = (idx: number) => {
    const b = beats[idx];
    if (!b || deliveredBeatsRef.current.has(idx)) return;
    setTyping(true);
    scheduleReply(() => {
      if (deliveredBeatsRef.current.has(idx)) {
        setTyping(false);
        return;
      }
      deliveredBeatsRef.current.add(idx);
      const baseId = `beat_${idx}_${b.id}`;
      const additions: ChatItem[] = [];
      if (b.type === 'story_hook') {
        additions.push({ id: `${baseId}_hk`, kind: 'guru', text: b.guruMessage, tag: b.everydayTag });
      } else if (b.type === 'socratic_turn') {
        additions.push({ id: `${baseId}_soc`, kind: 'guru', text: b.guruQuestion, tag: '💬 Diálogo Socrático' });
      } else if (b.type === 'theory_reveal') {
        additions.push({ id: `${baseId}_thi`, kind: 'guru', text: b.guruIntro });
        additions.push({ id: `${baseId}_thc`, kind: 'theory', title: b.title, formula: b.formula, bridge: b.intuitionBridge, refBook: b.canonicalReference });
      } else if (b.type === 'graph_experiment') {
        setGraphParams({ ...DEFAULT_GRAPH_PARAMS, ...(b.initialParams ?? {}) });
        additions.push({ id: `${baseId}_gr`, kind: 'guru', text: b.guruPrompt, tag: '📈 Laboratório ao Vivo' });
      } else if (b.type === 'numeric_solve') {
        const mid = Number(((b.minVal + b.maxVal) / 2).toFixed(2));
        setNumericVal(mid);
        setNumericInputText(String(mid));
        setShowNumericHint(false);
        additions.push({ id: `${baseId}_nm`, kind: 'guru', text: b.guruPrompt, tag: '🧮 Cálculo na Mão · Papel & Lápis' });
      } else if (b.type === 'proof_builder') {
        setProofStepIdx(0);
        setProofSolvedLines([]);
        setProofFeedback(null);
        setProofMissedThisBeat(false);
        additions.push({
          id: `${baseId}_pf`,
          kind: 'guru',
          text: `Vamos ao quadro-negro! **${b.title}**\n${b.theoremStatement}`,
          tag: `📐 Demonstração Formal · ${b.canonicalReference}`,
        });
      } else if (b.type === 'qualifying_block') {
        const blk = resolveBlock(b);
        const initChoices: Record<number, QualifyingChoice> = {};
        blk?.assertions.forEach((a) => (initChoices[a.index] = 'SKIP'));
        setQualChoices(initChoices);
        additions.push({ id: `${baseId}_qb`, kind: 'guru', text: b.guruIntro, tag: `🎓 ${blk?.referenceBib ?? 'Exame de Qualificação'}` });
      }
      setMessages((prev) => {
        const existingIds = new Set(prev.map((m) => m.id));
        const unique = additions.filter((a) => !existingIds.has(a.id));
        return unique.length > 0 ? [...prev, ...unique] : prev;
      });
      setBeatIdx(idx);
      setWaitingContinue(false);
      setUsedDeepDives([]);
      setTyping(false);
    }, 240);
  };

  useEffect(() => {
    deliverBeat(0);
    return () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, typing, waitingContinue, beatIdx]);

  const advance = () => {
    if (beatIdx + 1 >= beats.length) {
      const xp = onComplete(correctPts, Math.max(1, totalPts), maxCombo);
      setFinishedXp(xp);
    } else {
      deliverBeat(beatIdx + 1);
    }
  };

  const handleQuickReply = (reply: string) => {
    if (typing) return;
    setMessages((prev) => [...prev, { id: nextId('u'), kind: 'user', text: reply }]);
    advance();
  };

  const handleDeepDive = (kind: 'ANALOGY' | 'MATH' | 'TRAP') => {
    if (!currentBeat || usedDeepDives.includes(kind)) return;
    const text =
      kind === 'ANALOGY'
        ? ('extraAnalogy' in currentBeat ? currentBeat.extraAnalogy : undefined)
        : kind === 'MATH'
          ? ('mathProof' in currentBeat ? currentBeat.mathProof : undefined)
          : 'nuanceTrap' in currentBeat
            ? currentBeat.nuanceTrap
            : undefined;
    if (!text) return;

    const userMsg =
      kind === 'ANALOGY'
        ? 'Me dá outro exemplo do dia a dia? ☕'
        : kind === 'MATH'
          ? 'Mostra a demonstração matemática! 📐'
          : 'Qual a nuance mais traiçoeira aqui? 🎯';
    const tag = kind === 'ANALOGY' ? '☕ Analogia Aplicada' : kind === 'MATH' ? '📐 Rigor Formal' : '🎯 Nuance Teórica';

    setUsedDeepDives((prev) => [...prev, kind]);
    setMessages((prev) => [...prev, { id: nextId('udd'), kind: 'user', text: userMsg }]);
    setTyping(true);
    setTimeout(() => {
      setMessages((prev) => [...prev, { id: nextId('gdd'), kind: 'guru', text, tag }]);
      setTyping(false);
    }, 220);
  };

  const handleSocratic = (opt: ChatReplyOption) => {
    if (!currentBeat || currentBeat.type !== 'socratic_turn') return;
    const nextCombo = opt.isOptimal ? combo + 1 : 0;
    setCombo(nextCombo);
    setMaxCombo((m) => Math.max(m, nextCombo));
    setTotalPts((t) => t + 1);
    if (opt.isOptimal) setCorrectPts((c) => c + 1);
    onRecordConcept(currentBeat.conceptTag, opt.isOptimal);

    setMessages((prev) => [...prev, { id: nextId('usoc'), kind: 'user', text: opt.text }]);
    setTyping(true);
    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          id: nextId('gsoc'),
          kind: 'guru',
          text: opt.guruReaction,
          tag: opt.isOptimal ? '✅ Excelente Raciocínio!' : '💡 Ajuste Teórico',
          positive: opt.isOptimal,
        },
      ]);
      setTyping(false);
      setWaitingContinue(true);
    }, 240);
  };

  const handleNumericSubmit = () => {
    if (!currentBeat || currentBeat.type !== 'numeric_solve') return;
    const parsed = parseFloat(numericInputText.replace(',', '.').trim());
    const submittedVal = Number.isFinite(parsed) ? parsed : numericVal;
    const ok = Math.abs(submittedVal - currentBeat.correctAnswer) <= currentBeat.tolerance;
    const nextCombo = ok ? combo + 1 : 0;
    setCombo(nextCombo);
    setMaxCombo((m) => Math.max(m, nextCombo));
    setTotalPts((t) => t + 1);
    if (ok) setCorrectPts((c) => c + 1);
    onRecordConcept(currentBeat.conceptTag, ok);

    setMessages((prev) => [...prev, { id: nextId('unum'), kind: 'user', text: `${submittedVal} ${currentBeat.unit}` }]);
    setTyping(true);
    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          id: nextId('gnum'),
          kind: 'guru',
          text: `${ok ? currentBeat.successReaction : currentBeat.errorReaction}\n\n📐 Demonstração: ${currentBeat.resolutionSteps}`,
          tag: ok ? '✅ Cálculo Exato!' : '🧮 Resolução Passo a Passo',
          positive: ok,
        },
      ]);
      setTyping(false);
      setWaitingContinue(true);
    }, 240);
  };

  const handleProofOption = (opt: ProofStepOption) => {
    if (!currentBeat || currentBeat.type !== 'proof_builder') return;
    const step = currentBeat.steps[proofStepIdx];
    if (!step) return;

    if (opt.isCorrect) {
      const nextLines = [...proofSolvedLines, step.revealedLine];
      setProofSolvedLines(nextLines);
      setProofFeedback({ text: opt.explanation, ok: true });
      if (proofStepIdx + 1 >= currentBeat.steps.length) {
        const cleanPass = !proofMissedThisBeat;
        const nextCombo = cleanPass ? combo + 1 : 0;
        setCombo(nextCombo);
        setMaxCombo((m) => Math.max(m, nextCombo));
        setTotalPts((t) => t + 1);
        if (cleanPass) setCorrectPts((c) => c + 1);
        onRecordConcept(currentBeat.conceptTag, cleanPass);

        const fullProof = nextLines.map((ln, i) => `${i + 1}. ${ln}`).join('\n');
        setMessages((prev) => [
          ...prev,
          { id: nextId('upf'), kind: 'user', text: `Concluí a demonstração de "${currentBeat.title}"! ∎` },
          {
            id: nextId('gpf'),
            kind: 'theory',
            title: `Q.E.D. ∎ · ${currentBeat.title}`,
            formula: fullProof,
            bridge: currentBeat.qedConclusion,
            refBook: currentBeat.canonicalReference,
          },
        ]);
        setWaitingContinue(true);
      } else {
        setProofStepIdx((i) => i + 1);
      }
    } else {
      setProofMissedThisBeat(true);
      setProofFeedback({ text: opt.explanation, ok: false });
    }
  };

  const handleGraphSubmit = () => {
    if (!currentBeat || currentBeat.type !== 'graph_experiment') return;
    const init = { ...DEFAULT_GRAPH_PARAMS, ...(currentBeat.initialParams ?? {}) };
    const ok = evaluateGraphChallenge(currentBeat.graphType, init, graphParams, currentBeat.target);

    setMessages((prev) => [...prev, { id: nextId('ugr'), kind: 'user', text: `Ajustei o simulador ${currentBeat.graphType} 📈` }]);
    setTyping(true);
    setTimeout(() => {
      if (ok) {
        const nextCombo = combo + 1;
        setCombo(nextCombo);
        setMaxCombo((m) => Math.max(m, nextCombo));
        setTotalPts((t) => t + 1);
        setCorrectPts((c) => c + 1);
        onRecordConcept(currentBeat.conceptTag, true);
        setMessages((prev) => [
          ...prev,
          { id: nextId('ggrok'), kind: 'guru', text: currentBeat.successReaction, tag: '✅ Modelo Validado!', positive: true },
        ]);
        setWaitingContinue(true);
      } else {
        setMessages((prev) => [
          ...prev,
          { id: nextId('ggrno'), kind: 'guru', text: currentBeat.retryReaction, tag: '🔧 Ajuste o Modelo', positive: false },
        ]);
      }
      setTyping(false);
    }, 240);
  };

  const handleQualSubmit = () => {
    if (!currentBeat || currentBeat.type !== 'qualifying_block') return;
    const blk = resolveBlock(currentBeat);
    if (!blk) return;
    const evalRes = evaluateQualifyingBlock(blk, qualChoices);
    const passed = evalRes.normalizedPercent >= 60;
    const nextCombo = passed ? combo + 1 : 0;
    setCombo(nextCombo);
    setMaxCombo((m) => Math.max(m, nextCombo));
    setTotalPts((t) => t + evalRes.maxScore);
    setCorrectPts((c) => c + evalRes.flooredScore);
    onRecordConcept(blk.conceptTag, passed);

    const marks = blk.assertions
      .map((a) => `(${a.index})${qualChoices[a.index] === 'TRUE' ? 'V' : qualChoices[a.index] === 'FALSE' ? 'F' : '—'}`)
      .join(' · ');

    setMessages((prev) => [...prev, { id: nextId('uq'), kind: 'user', text: `Entreguei meu Exame: ${marks}` }]);
    setTyping(true);
    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          id: nextId('gqv'),
          kind: 'guru',
          text: `${evalRes.verdict}\nPontuação calibrada: **${evalRes.flooredScore}/${evalRes.maxScore}** (${evalRes.correctCount} acertos, ${evalRes.wrongCount} erros, ${evalRes.skippedCount} puladas).`,
          tag: '🎓 Parecer da Banca',
          positive: passed,
        },
        { id: nextId('gqd'), kind: 'debrief', evalResult: evalRes, refBook: blk.referenceBib },
      ]);
      setTyping(false);
      setWaitingContinue(true);
    }, 280);
  };

  if (finishedXp !== null) {
    const pct = totalPts > 0 ? Math.round((correctPts / totalPts) * 100) : 100;
    return (
      <div className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-between px-6 py-12 text-center">
        <div />
        <div className="space-y-5">
          <div className="flex justify-center">
            <EconMascot mood="celebrate" size={116} />
          </div>
          <h1 className="text-3xl font-black text-emerald-600 dark:text-emerald-400">
            {isQualifyingExam ? 'Exame de Qualificação Concluído!' : 'Aula Concluída!'}
          </h1>
          <p className="text-base font-semibold text-slate-600 dark:text-slate-300">{title}</p>
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-3xl bg-blue-500/10 p-4">
              <div className="text-xs font-bold text-slate-500">XP GANHO</div>
              <div className="mt-1 text-2xl font-black text-blue-600">+{finishedXp}</div>
            </div>
            <div className="rounded-3xl bg-emerald-500/10 p-4">
              <div className="text-xs font-bold text-slate-500">PRECISÃO</div>
              <div className="mt-1 text-2xl font-black text-emerald-600">{pct}%</div>
            </div>
            <div className="rounded-3xl bg-orange-500/10 p-4">
              <div className="text-xs font-bold text-slate-500">COMBO</div>
              <div className="mt-1 text-2xl font-black text-orange-600">{maxCombo}x 🔥</div>
            </div>
          </div>
          <div className="rounded-3xl border border-slate-200 bg-white p-5 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            🦉 <strong>Léo:</strong> &ldquo;Excelente avanço! Cada conceito que trabalhamos já entrou na sua Revisão Espaçada (SM-2) com curva de retenção de Ebbinghaus.&rdquo;
          </div>
        </div>
        <button
          onClick={onClose}
          className="duo-btn w-full rounded-2xl bg-emerald-600 py-4 text-sm font-black tracking-wide text-white shadow-[0_4px_0_#15803D] hover:bg-emerald-500"
        >
          VOLTAR À FACULDADE
        </button>
      </div>
    );
  }

  const progressPct = Math.min(100, Math.round(((beatIdx + (waitingContinue ? 0.8 : 0.2)) / Math.max(1, beats.length)) * 100));
  const hasAnalogy = currentBeat && 'extraAnalogy' in currentBeat && Boolean(currentBeat.extraAnalogy) && !usedDeepDives.includes('ANALOGY');
  const hasMath = currentBeat && 'mathProof' in currentBeat && Boolean(currentBeat.mathProof) && !usedDeepDives.includes('MATH');
  const hasTrap = currentBeat && 'nuanceTrap' in currentBeat && Boolean(currentBeat.nuanceTrap) && !usedDeepDives.includes('TRAP');

  return (
    <div className="flex min-h-screen items-center justify-center lg:px-6 lg:py-4">
      <div className="flex h-screen w-full max-w-3xl flex-col overflow-hidden bg-slate-50 lg:h-[calc(100vh-2rem)] lg:rounded-[30px] lg:border lg:border-slate-200/80 lg:shadow-2xl dark:bg-slate-950 dark:lg:border-slate-800">
        {/* Header do Chat */}
        <header className="border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95">
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="rounded-full p-2 text-slate-500 transition hover:bg-slate-100 dark:hover:bg-slate-800"
              title="Voltar à Faculdade"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="hidden sm:block">
              <EconQuestLogo compact size="sm" />
            </div>
            <div className="relative">
              <EconMascot mood={combo >= 2 ? 'celebrate' : 'happy'} size={40} />
              <span className="absolute right-0 bottom-0 h-3 w-3 rounded-full border-2 border-white bg-emerald-500 dark:border-slate-900" />
            </div>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-sm font-extrabold">{title}</h2>
            <p className="truncate text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              {typing ? 'Léo está escrevendo...' : `📚 ${canonicalBook}`}
            </p>
          </div>
          {combo >= 2 && (
            <span className="flex items-center gap-1 rounded-full bg-orange-500/15 px-2.5 py-1 text-xs font-black text-orange-600">
              <Flame className="h-3.5 w-3.5" /> {combo}x
            </span>
          )}
          {!isQualifyingExam && (
            <span className="flex items-center gap-1 text-sm font-black text-rose-600">
              <Heart className="h-4 w-4 fill-rose-600" /> {unlimitedHearts ? '∞' : hearts}
            </span>
          )}
        </div>
        <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{ width: `${progressPct}%`, backgroundColor: isQualifyingExam ? '#7C3AED' : '#16A34A' }}
          />
        </div>
      </header>

      {/* Timeline conversacional */}
      <main className="flex-1 space-y-4 overflow-y-auto px-4 py-5">
        {messages.map((m) => {
          if (m.kind === 'guru') {
            const bg =
              m.positive === true
                ? 'border-emerald-500/40 bg-emerald-500/10'
                : m.positive === false
                  ? 'border-amber-500/40 bg-amber-500/10'
                  : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900';
            return (
              <div key={m.id} className="animate-chat-in flex max-w-[92%] items-end gap-2.5">
                <EconMascot mood={m.positive === true ? 'celebrate' : m.positive === false ? 'encourage' : 'thinking'} size={34} />
                <div className={`rounded-3xl rounded-bl-md border px-4 py-3 text-sm leading-relaxed shadow-xs ${bg}`}>
                  {m.tag && <div className="mb-1 text-[11px] font-extrabold text-teal-700 dark:text-teal-400">{m.tag}</div>}
                  <div className="whitespace-pre-line">
                    <RichText text={m.text} />
                  </div>
                </div>
              </div>
            );
          }
          if (m.kind === 'user') {
            return (
              <div key={m.id} className="animate-chat-in flex justify-end">
                <div className="max-w-[82%] rounded-3xl rounded-br-md bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs">
                  {m.text}
                </div>
              </div>
            );
          }
          if (m.kind === 'theory') {
            return (
              <div key={m.id} className="animate-chat-in rounded-3xl bg-gradient-to-br from-indigo-950 via-indigo-900 to-teal-900 p-5 text-white shadow-md">
                <div className="flex items-center gap-1.5 text-[11px] font-black tracking-wider text-yellow-300">
                  <Sparkles className="h-3.5 w-3.5" /> RAIO-X DA TEORIA AVANÇADA (LaTeX)
                </div>
                <h3 className="mt-1 text-lg font-extrabold">{m.title}</h3>
                <div className="mt-3 overflow-x-auto rounded-2xl bg-white/10 p-3.5 text-emerald-100">
                  <MathFormula formula={m.formula} display />
                </div>
                <p className="mt-3 text-xs leading-relaxed text-white/90">🔗 {m.bridge}</p>
                <p className="mt-2 text-xs font-bold text-amber-200">📚 {m.refBook}</p>
              </div>
            );
          }
          // Qualifying debrief
          return (
            <div key={m.id} className="space-y-2.5 rounded-3xl border border-violet-500/35 bg-white p-4 dark:bg-slate-900">
              <div className="text-xs font-black text-violet-600 dark:text-violet-400">
                CORREÇÃO COMENTADA ({m.evalResult.flooredScore}/{m.evalResult.maxScore} pts) · 📚 {m.refBook}
              </div>
              {m.evalResult.items.map((item) => {
                const cls =
                  item.pointsDelta > 0
                    ? 'bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
                    : item.pointsDelta < 0
                      ? 'bg-rose-500/10 text-rose-800 dark:text-rose-300'
                      : 'bg-slate-500/10 text-slate-700 dark:text-slate-300';
                return (
                  <div key={item.index} className={`rounded-2xl p-3 text-xs ${cls}`}>
                    <div className="flex justify-between font-extrabold">
                      <span>
                        Item ({item.index}) · {item.actualIsTrue ? 'VERDADEIRO' : 'FALSO'}
                      </span>
                      <span>{item.pointsDelta > 0 ? '+1 ✅' : item.pointsDelta < 0 ? '-1 ❌' : '0 ⏭️'}</span>
                    </div>
                    <p className="mt-1 text-slate-800 dark:text-slate-200">{item.guruDebrief}</p>
                    {item.formulaNote && (
                      <div className="mt-1.5 overflow-x-auto rounded-xl bg-white/70 px-2.5 py-1.5 text-violet-800 dark:bg-slate-900/60 dark:text-violet-200">
                        <MathFormula formula={item.formulaNote} display={false} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}

        {typing && (
          <div className="flex items-center gap-2.5">
            <EconMascot mood="thinking" size={32} />
            <div className="flex gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
              <span className="typing-dot-1 h-2 w-2 rounded-full bg-emerald-600" />
              <span className="typing-dot-2 h-2 w-2 rounded-full bg-emerald-600" />
              <span className="typing-dot-3 h-2 w-2 rounded-full bg-emerald-600" />
            </div>
          </div>
        )}

        {/* Demonstração Passo a Passo (Quadro-Negro Inline) */}
        {!typing && !waitingContinue && currentBeat?.type === 'proof_builder' && (() => {
          const step = currentBeat.steps[proofStepIdx];
          if (!step) return null;
          return (
            <div className="space-y-3 rounded-3xl border-2 border-indigo-600/40 bg-slate-950 p-5 text-white shadow-lg">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-indigo-500/25 px-3 py-1 text-[11px] font-black text-indigo-200">
                  📐 QUADRO-NEGRO · PASSO {proofStepIdx + 1} DE {currentBeat.steps.length}
                </span>
                <span className="text-[11px] font-semibold text-amber-300">📚 {currentBeat.canonicalReference}</span>
              </div>

              <div className="rounded-2xl bg-white/5 p-3 font-mono text-xs text-slate-200">
                <div className="mb-1 text-[10px] font-black tracking-wider text-amber-300 uppercase">TEOREMA / PROVA</div>
                <div>{currentBeat.theoremStatement}</div>
                {proofSolvedLines.length > 0 && (
                  <div className="mt-2.5 space-y-1.5 border-t border-white/15 pt-2.5 text-emerald-300">
                    {proofSolvedLines.map((ln, idx) => (
                      <div key={idx} className="flex items-baseline gap-2">
                        <span className="shrink-0 font-mono text-[11px] text-emerald-400/70">{idx + 1}.</span>
                        <MathFormula formula={ln} display={false} />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {proofFeedback && (
                <div
                  className={`rounded-2xl px-3.5 py-2 text-xs font-semibold ${
                    proofFeedback.ok ? 'bg-emerald-500/20 text-emerald-200' : 'bg-amber-500/20 text-amber-200'
                  }`}
                >
                  {proofFeedback.ok ? '✅ ' : '💡 '}
                  {proofFeedback.text}
                </div>
              )}

              <div className="space-y-2">
                <div className="text-sm font-extrabold text-white">{step.prompt}</div>
                {step.givenExpression && (
                  <div className="rounded-xl bg-white/10 px-3 py-2 text-sky-200">
                    <MathFormula formula={step.givenExpression} display={false} />
                  </div>
                )}
                <div className="space-y-2 pt-1">
                  {step.options.map((opt, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleProofOption(opt)}
                      className="w-full rounded-2xl border border-indigo-400/35 bg-indigo-500/15 px-4 py-3 text-left font-mono text-xs font-bold text-indigo-100 transition hover:bg-indigo-500/30"
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          );
        })()}

        {/* Experimento Gráfico Inline no Chat */}
        {!typing && !waitingContinue && currentBeat?.type === 'graph_experiment' && (
          <div className="space-y-3 rounded-3xl border-2 border-teal-600/35 bg-white p-4 dark:bg-slate-900">
            <div className="rounded-2xl bg-teal-500/10 px-3.5 py-2 text-xs font-bold text-teal-800 dark:text-teal-300">
              🎯 Missão: {currentBeat.target.targetDescription}
            </div>
            <InteractiveGraphWidget modelType={currentBeat.graphType} params={graphParams} onChange={setGraphParams} showDiagnostic={false} />
            <button
              onClick={handleGraphSubmit}
              className="duo-btn w-full rounded-2xl bg-teal-700 py-3.5 text-sm font-black text-white shadow-[0_4px_0_#115E59] hover:bg-teal-600"
            >
              VALIDAR MODELO COM O LÉO 📈
            </button>
          </div>
        )}

        {/* Bloco de Exame de Qualificação Inline no Chat */}
        {!typing && !waitingContinue && currentBeat?.type === 'qualifying_block' && (() => {
          const blk = resolveBlock(currentBeat);
          if (!blk) return null;
          const marked = Object.values(qualChoices).filter((c) => c !== 'SKIP').length;
          return (
            <div className="space-y-3 rounded-3xl border-2 border-violet-600/40 bg-white p-5 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-violet-600/15 px-3 py-1 text-[11px] font-black text-violet-700 dark:text-violet-300">
                  EXAME DE QUALIFICAÇÃO
                </span>
                <span className="text-xs font-semibold text-slate-500">+1 certo · -1 erro · 0 pular</span>
              </div>
              <div className="text-xs font-bold text-teal-700 dark:text-teal-400">📚 {blk.referenceBib}</div>
              <p className="text-sm font-bold">{blk.stem}</p>
              <div className="space-y-2.5">
                {blk.assertions.map((a) => {
                  const cur = qualChoices[a.index] ?? 'SKIP';
                  return (
                    <div key={a.index} className="space-y-2 rounded-2xl bg-slate-100/80 p-3 dark:bg-slate-800/70">
                      <p className="text-xs leading-relaxed">
                        <strong>({a.index})</strong> {a.statement}
                      </p>
                      <div className="grid grid-cols-3 gap-2">
                        {(['TRUE', 'FALSE', 'SKIP'] as QualifyingChoice[]).map((choice) => {
                          const active = cur === choice;
                          const label = choice === 'TRUE' ? 'V · Verdadeiro' : choice === 'FALSE' ? 'F · Falso' : 'Pular';
                          const activeCls =
                            choice === 'TRUE'
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : choice === 'FALSE'
                                ? 'bg-rose-600 text-white border-rose-600'
                                : 'bg-slate-600 text-white border-slate-600';
                          return (
                            <button
                              key={choice}
                              onClick={() => setQualChoices((prev) => ({ ...prev, [a.index]: choice }))}
                              className={`rounded-full border py-1.5 text-xs font-bold transition ${
                                active ? activeCls : 'border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                              }`}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
              <button
                onClick={handleQualSubmit}
                className="duo-btn w-full rounded-2xl bg-violet-600 py-3.5 text-sm font-black text-white shadow-[0_4px_0_#5B21B6] hover:bg-violet-500"
              >
                ENTREGAR EXAME ({marked}/{blk.assertions.length} marcadas)
              </button>
            </div>
          );
        })()}

        <div ref={endRef} />
      </main>

      {/* Bandeja inferior conversacional */}
      {!typing && currentBeat && (
        <footer className="rounded-t-3xl border-t border-slate-200 bg-white px-4 py-3.5 shadow-lg dark:border-slate-800 dark:bg-slate-900">
          {(hasAnalogy || hasMath || hasTrap) && (
            <div className="mb-2.5 flex flex-wrap gap-2">
              {hasAnalogy && (
                <button
                  onClick={() => handleDeepDive('ANALOGY')}
                  className="rounded-full border border-violet-500/35 bg-violet-500/10 px-3 py-1 text-xs font-bold text-violet-700 hover:bg-violet-500/20 dark:text-violet-300"
                >
                  ☕ Outro exemplo
                </button>
              )}
              {hasMath && (
                <button
                  onClick={() => handleDeepDive('MATH')}
                  className="rounded-full border border-violet-500/35 bg-violet-500/10 px-3 py-1 text-xs font-bold text-violet-700 hover:bg-violet-500/20 dark:text-violet-300"
                >
                  📐 Demonstração
                </button>
              )}
              {hasTrap && (
                <button
                  onClick={() => handleDeepDive('TRAP')}
                  className="rounded-full border border-violet-500/35 bg-violet-500/10 px-3 py-1 text-xs font-bold text-violet-700 hover:bg-violet-500/20 dark:text-violet-300"
                >
                  🎯 Nuance de Banca
                </button>
              )}
            </div>
          )}

          {waitingContinue ? (
            <button
              onClick={advance}
              className="duo-btn w-full rounded-2xl bg-emerald-600 py-3.5 text-sm font-black text-white shadow-[0_4px_0_#15803D] hover:bg-emerald-500"
            >
              {beatIdx >= beats.length - 1 ? 'CONCLUIR AULA & VER XP 🏆' : 'CONTINUAR CONVERSA →'}
            </button>
          ) : currentBeat.type === 'story_hook' ? (
            <div className="space-y-2">
              {currentBeat.quickReplies.map((r) => (
                <button
                  key={r}
                  onClick={() => handleQuickReply(r)}
                  className="w-full rounded-2xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-left text-sm font-bold text-emerald-900 hover:bg-emerald-500/20 dark:text-emerald-200"
                >
                  {r}
                </button>
              ))}
            </div>
          ) : currentBeat.type === 'theory_reveal' ? (
            <button
              onClick={() => handleQuickReply(currentBeat.continuePrompt ?? 'Quero aplicar isso agora 🔥')}
              className="duo-btn w-full rounded-2xl bg-emerald-600 py-3.5 text-sm font-black text-white shadow-[0_4px_0_#15803D]"
            >
              {currentBeat.continuePrompt ?? 'Quero aplicar isso agora 🔥'}
            </button>
          ) : currentBeat.type === 'socratic_turn' ? (
            <div className="space-y-2">
              {currentBeat.options.map((opt, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSocratic(opt)}
                  className="w-full rounded-2xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-left text-sm font-bold text-emerald-900 hover:bg-emerald-500/20 dark:text-emerald-200"
                >
                  {opt.text}
                </button>
              ))}
            </div>
          ) : currentBeat.type === 'numeric_solve' ? (
            <div className="space-y-2.5">
              {showNumericHint && (currentBeat.hint || currentBeat.mathProof) && (
                <div className="rounded-2xl bg-amber-500/15 px-3.5 py-2 text-xs font-semibold text-amber-900 dark:text-amber-200">
                  💡 1º Passo: {currentBeat.hint ?? currentBeat.mathProof}
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-500">Digite ou ajuste:</span>
                  {(currentBeat.hint || currentBeat.mathProof) && !showNumericHint && (
                    <button
                      onClick={() => setShowNumericHint(true)}
                      className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 hover:bg-amber-500/25 dark:text-amber-300"
                    >
                      💡 Dica
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={numericInputText}
                    onChange={(e) => {
                      setNumericInputText(e.target.value);
                      const v = parseFloat(e.target.value.replace(',', '.'));
                      if (Number.isFinite(v)) setNumericVal(v);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleNumericSubmit();
                    }}
                    className="w-28 rounded-xl border border-emerald-500/50 bg-slate-50 px-3 py-1.5 text-right font-mono text-base font-black text-emerald-700 outline-none focus:border-emerald-600 dark:bg-slate-800 dark:text-emerald-300"
                  />
                  <span className="font-mono text-sm font-extrabold text-slate-600 dark:text-slate-300">{currentBeat.unit}</span>
                </div>
              </div>
              <input
                type="range"
                min={currentBeat.minVal}
                max={currentBeat.maxVal}
                step={currentBeat.step}
                value={Math.min(currentBeat.maxVal, Math.max(currentBeat.minVal, numericVal))}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  setNumericVal(v);
                  setNumericInputText(String(v));
                }}
                className="w-full accent-emerald-600"
              />
              <div className="flex gap-2">
                <button
                  onClick={() =>
                    setNumericVal((v) => {
                      const next = Math.max(currentBeat.minVal, +(v - currentBeat.step).toFixed(4));
                      setNumericInputText(String(next));
                      return next;
                    })
                  }
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold dark:border-slate-700"
                >
                  −{currentBeat.step}
                </button>
                <button
                  onClick={() =>
                    setNumericVal((v) => {
                      const next = Math.min(currentBeat.maxVal, +(v + currentBeat.step).toFixed(4));
                      setNumericInputText(String(next));
                      return next;
                    })
                  }
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold dark:border-slate-700"
                >
                  +{currentBeat.step}
                </button>
                <button
                  onClick={handleNumericSubmit}
                  className="duo-btn flex-1 rounded-2xl bg-emerald-600 py-2.5 text-sm font-black text-white shadow-[0_4px_0_#15803D]"
                >
                  CONFERIR CÁLCULO 🧮
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center text-xs font-semibold text-slate-500">
              👆 Interaja com o cartão acima na conversa para enviar sua análise ao Léo!
            </div>
          )}
        </footer>
      )}
      </div>
    </div>
  );
}
