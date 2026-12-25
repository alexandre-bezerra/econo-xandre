import React, { useState } from 'react';
import { CheckCircle2, Download, FileJson, PlusCircle, Trash2, Upload, AlertTriangle } from 'lucide-react';
import {
  ContentBundle,
  DepartmentModule,
  DifficultyTier,
  GlossaryEntry,
  LessonDef,
  QualifyingAssertion,
  QualifyingExamBlock,
  TutorBeat,
} from '../types/econ';
import { CustomContentOverlay, validateContentBundle } from '../content/contentManager';

interface Props {
  bundle: ContentBundle;
  overlay: CustomContentOverlay;
  onAddDepartment: (dept: DepartmentModule) => void;
  onAddLesson: (lesson: LessonDef) => void;
  onAddQualifyingBlock: (block: QualifyingExamBlock) => void;
  onAddGlossary: (entry: GlossaryEntry) => void;
  onImportJsonText: (raw: string) => { ok: boolean; message: string };
  onResetCustomContent: () => void;
  onPreviewLesson: (lesson: LessonDef) => void;
}

type StudioTab = 'DEPT' | 'LESSON' | 'EXAM' | 'GLOSSARY' | 'JSON';

export function ContentStudioView({
  bundle,
  overlay,
  onAddDepartment,
  onAddLesson,
  onAddQualifyingBlock,
  onAddGlossary,
  onImportJsonText,
  onResetCustomContent,
  onPreviewLesson,
}: Props) {
  const [tab, setTab] = useState<StudioTab>('LESSON');
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Form: Novo Departamento
  const [deptCode, setDeptCode] = useState(`DEPTO ${bundle.departments.length + 1}`);
  const [deptShort, setDeptShort] = useState('');
  const [deptTitle, setDeptTitle] = useState('');
  const [deptBib, setDeptBib] = useState('');
  const [deptDesc, setDeptDesc] = useState('');
  const [deptColor, setDeptColor] = useState('#0EA5E9');

  // Form: Nova Aula-Chat
  const [lessonDeptId, setLessonDeptId] = useState(bundle.departments[0]?.id ?? 'd1');
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonTheme, setLessonTheme] = useState('');
  const [lessonBook, setLessonBook] = useState('');
  const [lessonDiff, setLessonDiff] = useState<DifficultyTier>('AVANCADO');
  const [hookText, setHookText] = useState('');
  const [socraticQ, setSocraticQ] = useState('');
  const [optRight, setOptRight] = useState('');
  const [optRightReact, setOptRightReact] = useState('');
  const [optWrong, setOptWrong] = useState('');
  const [optWrongReact, setOptWrongReact] = useState('');
  const [theoryFormula, setTheoryFormula] = useState('');
  const [theoryBridge, setTheoryBridge] = useState('');
  const [linkedBlockId, setLinkedBlockId] = useState('');

  // Form: Novo Bloco de Exame (5 Assertivas)
  const [examDeptId, setExamDeptId] = useState(bundle.departments[0]?.id ?? 'd1');
  const [examArea, setExamArea] = useState('');
  const [examBib, setExamBib] = useState('');
  const [examAnchor, setExamAnchor] = useState('');
  const [examStem, setExamStem] = useState('Julgue as assertivas abaixo (V, F ou Pular):');
  const [assertions, setAssertions] = useState<QualifyingAssertion[]>([
    { index: 0, statement: '', isTrue: true, guruDebrief: '', formulaNote: '' },
    { index: 1, statement: '', isTrue: false, guruDebrief: '', formulaNote: '' },
    { index: 2, statement: '', isTrue: true, guruDebrief: '', formulaNote: '' },
    { index: 3, statement: '', isTrue: false, guruDebrief: '', formulaNote: '' },
    { index: 4, statement: '', isTrue: true, guruDebrief: '', formulaNote: '' },
  ]);

  // Form: Glossário
  const [gDeptId, setGDeptId] = useState(bundle.departments[0]?.id ?? 'd1');
  const [gTerm, setGTerm] = useState('');
  const [gRef, setGRef] = useState('');
  const [gFormula, setGFormula] = useState('');
  const [gDef, setGDef] = useState('');
  const [gEx, setGEx] = useState('');

  // Form: JSON Paste
  const [jsonPaste, setJsonPaste] = useState('');

  const validation = validateContentBundle(bundle);

  const downloadJson = (data: unknown, filename: string) => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCreateDept = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deptTitle.trim() || !deptShort.trim()) {
      setStatusMsg({ ok: false, text: 'Preencha pelo menos o Título e Nome Curto do Departamento.' });
      return;
    }
    const id = `d_custom_${Date.now().toString(36)}`;
    const order = bundle.departments.length + 1;
    const newDept: DepartmentModule = {
      id,
      order,
      code: deptCode.trim() || `DEPTO ${order}`,
      shortName: deptShort.trim(),
      title: deptTitle.trim(),
      subtitle: deptBib.trim() || 'Módulo Personalizado',
      canonicalBib: deptBib.trim() || 'Bibliografia Customizada',
      description: deptDesc.trim() || 'Novo departamento criado no Estúdio CMS do EconQuest.',
      accentHex: deptColor,
      secondaryHex: '#1E293B',
      lessons: [],
      isCustom: true,
    };
    onAddDepartment(newDept);
    setLessonDeptId(id);
    setDeptTitle('');
    setDeptShort('');
    setDeptBib('');
    setDeptDesc('');
    setDeptCode(`DEPTO ${order + 1}`);
    setStatusMsg({ ok: true, text: `Departamento "${newDept.title}" criado! Agora adicione aulas-chat nele.` });
  };

  const handleCreateLesson = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lessonTitle.trim() || !hookText.trim()) {
      setStatusMsg({ ok: false, text: 'Informe o título da aula e o gancho conversacional do Guru Léo.' });
      return;
    }
    const dept = bundle.departments.find((d) => d.id === lessonDeptId);
    const id = `lesson_custom_${Date.now().toString(36)}`;
    const beats: TutorBeat[] = [
      {
        type: 'story_hook',
        id: `${id}_hook`,
        everydayTag: '☕ Caso Real',
        guruMessage: hookText.trim(),
        quickReplies: ['Faz sentido! Vamos aprofundar 👀', 'Quero testar meu raciocínio!'],
      },
    ];
    if (socraticQ.trim() && optRight.trim() && optWrong.trim()) {
      beats.push({
        type: 'socratic_turn',
        id: `${id}_soc`,
        guruQuestion: socraticQ.trim(),
        conceptTag: id,
        options: [
          {
            text: optRight.trim(),
            isOptimal: true,
            guruReaction: optRightReact.trim() || 'Exato! Excelente intuição econômica! 🎯',
          },
          {
            text: optWrong.trim(),
            isOptimal: false,
            guruReaction: optWrongReact.trim() || 'Quase! Releia as hipóteses do modelo para ajustar a rota.',
          },
        ],
      });
    }
    if (theoryFormula.trim() || theoryBridge.trim()) {
      beats.push({
        type: 'theory_reveal',
        id: `${id}_th`,
        guruIntro: 'Veja a formalização teórica deste conceito:',
        title: lessonTitle.trim(),
        formula: theoryFormula.trim() || 'Formalização Conceitual',
        intuitionBridge: theoryBridge.trim() || hookText.trim(),
        canonicalReference: lessonBook.trim() || dept?.canonicalBib || 'Referência Customizada',
        continuePrompt: 'Consolidado! Próximo passo 🔥',
      });
    }
    if (linkedBlockId) {
      beats.push({
        type: 'qualifying_block',
        id: `${id}_qb`,
        guruIntro: 'Hora do Exame de Qualificação vinculado a esta aula!',
        blockId: linkedBlockId,
      });
    }

    const newLesson: LessonDef = {
      id,
      departmentId: lessonDeptId,
      orderInDepartment: (dept?.lessons.length ?? 0) + 1,
      title: lessonTitle.trim(),
      subtitle: lessonTheme.trim() || 'Aula criada no Estúdio CMS',
      everydayTheme: lessonTheme.trim() || lessonTitle.trim(),
      canonicalBook: lessonBook.trim() || dept?.canonicalBib || 'Referência Customizada',
      difficulty: lessonDiff,
      xpReward: 85,
      conceptKey: id,
      guruGreeting: `Bem-vindo à aula **${lessonTitle.trim()}**! Vamos conectar prática e teoria avançada.`,
      beats,
      isCustom: true,
    };

    onAddLesson(newLesson);
    setLessonTitle('');
    setHookText('');
    setSocraticQ('');
    setOptRight('');
    setOptWrong('');
    setTheoryFormula('');
    setTheoryBridge('');
    setStatusMsg({ ok: true, text: `Aula "${newLesson.title}" adicionada ao departamento ${dept?.shortName ?? lessonDeptId}!` });
  };

  const handleCreateExam = (e: React.FormEvent) => {
    e.preventDefault();
    const filled = assertions
      .filter((a) => a.statement.trim().length > 0)
      .map((a, idx) => ({
        ...a,
        index: idx,
        guruDebrief: a.guruDebrief.trim() || (a.isTrue ? 'VERDADEIRO conforme a teoria.' : 'FALSO — atenção às hipóteses do modelo.'),
        formulaNote: a.formulaNote?.trim() || undefined,
      }));
    if (!examArea.trim() || filled.length < 2) {
      setStatusMsg({ ok: false, text: 'Informe o título da área e preencha pelo menos 2 assertivas (recomendado: 5).' });
      return;
    }
    const id = `qual_custom_${Date.now().toString(36)}`;
    const block: QualifyingExamBlock = {
      id,
      lessonId: '',
      departmentId: examDeptId,
      departmentArea: examArea.trim(),
      referenceBib: examBib.trim() || 'Banca Customizada',
      difficulty: 'POS_GRADUACAO',
      conceptTag: id,
      stem: examStem.trim(),
      everydayAnchor: examAnchor.trim() || examArea.trim(),
      assertions: filled,
      isCustom: true,
    };
    onAddQualifyingBlock(block);
    setExamArea('');
    setExamBib('');
    setExamAnchor('');
    setAssertions(assertions.map((a) => ({ ...a, statement: '', guruDebrief: '', formulaNote: '' })));
    setStatusMsg({ ok: true, text: `Bloco "${block.departmentArea}" (${filled.length} assertivas) salvo e pronto nos Exames!` });
  };

  const handleCreateGlossary = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gTerm.trim() || !gDef.trim()) {
      setStatusMsg({ ok: false, text: 'Preencha Termo e Definição.' });
      return;
    }
    const dept = bundle.departments.find((d) => d.id === gDeptId);
    onAddGlossary({
      id: `gloss_custom_${Date.now().toString(36)}`,
      term: gTerm.trim(),
      departmentId: gDeptId,
      departmentLabel: dept?.shortName ?? 'Custom',
      reference: gRef.trim() || dept?.canonicalBib || 'Referência Customizada',
      formula: gFormula.trim() || undefined,
      definition: gDef.trim(),
      example: gEx.trim() || 'Aplicação prática cotidiana.',
      isCustom: true,
    });
    setGTerm('');
    setGFormula('');
    setGDef('');
    setGEx('');
    setStatusMsg({ ok: true, text: `Termo "${gTerm}" adicionado à Enciclopédia e ao cérebro do Guru Léo!` });
  };

  const handleFileUpload = (ev: React.ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = onImportJsonText(String(reader.result ?? ''));
      setStatusMsg({ ok: res.ok, text: res.message });
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6 pb-24">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs font-black tracking-wider text-violet-600 dark:text-violet-400">
            ESTÚDIO DE AUTORIA · ARQUITETURA MODULAR JSON
          </div>
          <h1 className="text-2xl font-black">Criar & Atualizar Módulos e Questões</h1>
          <p className="text-sm text-slate-500">
            Adicione Departamentos, Aulas-Chat, Exames V/F ou importe/exporte arquivos JSON prontos para <code>public/content/</code>.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => downloadJson(bundle, 'econquest-curriculo-completo.json')}
            className="flex items-center gap-1.5 rounded-full bg-slate-900 px-4 py-2 text-xs font-extrabold text-white hover:bg-slate-700 dark:bg-emerald-600"
          >
            <Download className="h-3.5 w-3.5" /> Exportar Tudo (.json)
          </button>
        </div>
      </div>

      {/* Status de integridade do currículo */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-xs font-bold ${
          validation.valid
            ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
            : 'border-rose-500/40 bg-rose-500/10 text-rose-800 dark:text-rose-300'
        }`}
      >
        <div className="flex items-center gap-2">
          {validation.valid ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
          <span>
            Currículo ativo: {bundle.departments.length} departamentos ·{' '}
            {bundle.departments.reduce((a, d) => a + d.lessons.length, 0)} aulas · {bundle.qualifyingBlocks.length} blocos de exame ·{' '}
            {bundle.glossary.length} termos ({validation.valid ? 'Esquema válido ✓' : `${validation.errors.length} erro(s)`})
          </span>
        </div>
        <span className="text-[11px] opacity-80">
          Customizados locais: {overlay.departments.length} deptos · {overlay.extraLessons.length} aulas ·{' '}
          {overlay.extraQualifyingBlocks.length} exames
        </span>
      </div>

      {statusMsg && (
        <div
          className={`rounded-2xl px-4 py-3 text-xs font-bold ${
            statusMsg.ok ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      {/* Abas do CMS */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'LESSON', label: '+ Nova Aula-Chat' },
          { id: 'EXAM', label: '+ Novo Exame (V/F)' },
          { id: 'DEPT', label: '+ Novo Departamento' },
          { id: 'GLOSSARY', label: '+ Termo Enciclopédia' },
          { id: 'JSON', label: 'Importar / Exportar JSON' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as StudioTab)}
            className={`rounded-full border px-4 py-2 text-xs font-extrabold transition ${
              tab === t.id
                ? 'border-violet-600 bg-violet-600 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* 1. FORMULÁRIO NOVA AULA-CHAT */}
      {tab === 'LESSON' && (
        <form onSubmit={handleCreateLesson} className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-lg font-black">Criar Aula-Chat Socrática</h2>
          <div className="grid gap-3 md:grid-cols-2">
            <label className="space-y-1 text-xs font-bold">
              <span>Departamento de destino</span>
              <select
                value={lessonDeptId}
                onChange={(e) => setLessonDeptId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                {bundle.departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.code} · {d.title}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-xs font-bold">
              <span>Nível de Rigor</span>
              <select
                value={lessonDiff}
                onChange={(e) => setLessonDiff(e.target.value as DifficultyTier)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="INICIANTE">Introdutório</option>
                <option value="BASICO">Graduação I</option>
                <option value="INTERMEDIARIO">Graduação II</option>
                <option value="AVANCADO">Mestrado</option>
                <option value="POS_GRADUACAO">Doutorado / Fronteira</option>
              </select>
            </label>
            <input value={lessonTitle} onChange={(e) => setLessonTitle(e.target.value)} placeholder="Título da Aula (ex: Modelos HANK e Política Monetária)" className="rounded-xl border border-slate-300 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
            <input value={lessonBook} onChange={(e) => setLessonBook(e.target.value)} placeholder="Bibliografia Canônica (ex: Kaplan, Moll & Violante)" className="rounded-xl border border-slate-300 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
          </div>
          <input value={lessonTheme} onChange={(e) => setLessonTheme(e.target.value)} placeholder="Tema do cotidiano (ex: Famílias com imóvel mas sem dinheiro na conta)" className="w-full rounded-xl border border-slate-300 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
          <textarea value={hookText} onChange={(e) => setHookText(e.target.value)} rows={3} placeholder="1º Turno do Guru Léo (História do cotidiano explicando a intuição do conceito)..." className="w-full rounded-xl border border-slate-300 p-3 text-sm dark:border-slate-700 dark:bg-slate-800" />

          <div className="space-y-2 rounded-2xl bg-slate-100/80 p-4 dark:bg-slate-800/60">
            <div className="text-xs font-black text-emerald-700 dark:text-emerald-400">Pergunta Socrática no Chat (opcional)</div>
            <input value={socraticQ} onChange={(e) => setSocraticQ(e.target.value)} placeholder="Pergunta provocativa do Léo ao estudante..." className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm dark:border-slate-700 dark:bg-slate-900" />
            <div className="grid gap-2 md:grid-cols-2">
              <input value={optRight} onChange={(e) => setOptRight(e.target.value)} placeholder="Resposta Ótima (Correta)" className="rounded-xl border border-emerald-400 bg-white p-2 text-xs dark:bg-slate-900" />
              <input value={optRightReact} onChange={(e) => setOptRightReact(e.target.value)} placeholder="Reação do Léo ao acerto" className="rounded-xl border border-emerald-400 bg-white p-2 text-xs dark:bg-slate-900" />
              <input value={optWrong} onChange={(e) => setOptWrong(e.target.value)} placeholder="Distrator Plausível (Incorreta)" className="rounded-xl border border-rose-300 bg-white p-2 text-xs dark:bg-slate-900" />
              <input value={optWrongReact} onChange={(e) => setOptWrongReact(e.target.value)} placeholder="Reação pedagógica do Léo ao erro" className="rounded-xl border border-rose-300 bg-white p-2 text-xs dark:bg-slate-900" />
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <input value={theoryFormula} onChange={(e) => setTheoryFormula(e.target.value)} placeholder="Fórmula / Equação (opcional)" className="rounded-xl border border-slate-300 p-2.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-800" />
            <select value={linkedBlockId} onChange={(e) => setLinkedBlockId(e.target.value)} className="rounded-xl border border-slate-300 bg-slate-50 p-2.5 text-xs dark:border-slate-700 dark:bg-slate-800">
              <option value="">Sem bloco de Exame V/F vinculado</option>
              {bundle.qualifyingBlocks.map((b) => (
                <option key={b.id} value={b.id}>
                  Vincular Exame: {b.departmentArea} ({b.id})
                </option>
              ))}
            </select>
          </div>
          <textarea value={theoryBridge} onChange={(e) => setTheoryBridge(e.target.value)} rows={2} placeholder="Resumo formal ligando o exemplo à teoria..." className="w-full rounded-xl border border-slate-300 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" />

          <button type="submit" className="duo-btn flex items-center gap-2 rounded-2xl bg-emerald-600 px-6 py-3 text-sm font-black text-white shadow-[0_4px_0_#15803D]">
            <PlusCircle className="h-4 w-4" /> PUBLICAR AULA NA TRILHA
          </button>
        </form>
      )}

      {/* 2. FORMULÁRIO NOVO EXAME DE QUALIFICAÇÃO (5 ASSERTIVAS) */}
      {tab === 'EXAM' && (
        <form onSubmit={handleCreateExam} className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-lg font-black">Criar Bloco de Exame de Qualificação (V/F/Pular)</h2>
          <div className="grid gap-3 md:grid-cols-2">
            <select value={examDeptId} onChange={(e) => setExamDeptId(e.target.value)} className="rounded-xl border border-slate-300 bg-slate-50 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-800">
              {bundle.departments.map((d) => (
                <option key={d.id} value={d.id}>{d.code} · {d.title}</option>
              ))}
            </select>
            <input value={examArea} onChange={(e) => setExamArea(e.target.value)} placeholder="Área / Tema do Bloco (ex: Finanças Quantitativas · Martingales)" className="rounded-xl border border-slate-300 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
            <input value={examBib} onChange={(e) => setExamBib(e.target.value)} placeholder="Referência Bibliográfica (ex: Shreve · Hull)" className="rounded-xl border border-slate-300 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
            <input value={examAnchor} onChange={(e) => setExamAnchor(e.target.value)} placeholder="Gancho do cotidiano" className="rounded-xl border border-slate-300 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
          </div>
          <input value={examStem} onChange={(e) => setExamStem(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" />

          <div className="space-y-3">
            {assertions.map((a, idx) => (
              <div key={idx} className="space-y-2 rounded-2xl bg-slate-100/80 p-3.5 dark:bg-slate-800/60">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black">Assertiva ({idx})</span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setAssertions((prev) => prev.map((x, i) => (i === idx ? { ...x, isTrue: true } : x)))}
                      className={`rounded-full px-3 py-1 text-[11px] font-bold ${a.isTrue ? 'bg-emerald-600 text-white' : 'bg-white dark:bg-slate-900'}`}
                    >
                      Gabarito: V
                    </button>
                    <button
                      type="button"
                      onClick={() => setAssertions((prev) => prev.map((x, i) => (i === idx ? { ...x, isTrue: false } : x)))}
                      className={`rounded-full px-3 py-1 text-[11px] font-bold ${!a.isTrue ? 'bg-rose-600 text-white' : 'bg-white dark:bg-slate-900'}`}
                    >
                      Gabarito: F
                    </button>
                  </div>
                </div>
                <input
                  value={a.statement}
                  onChange={(e) => setAssertions((prev) => prev.map((x, i) => (i === idx ? { ...x, statement: e.target.value } : x)))}
                  placeholder={`Enunciado da assertiva (${idx})...`}
                  className="w-full rounded-xl border border-slate-300 bg-white p-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                />
                <div className="grid gap-2 md:grid-cols-2">
                  <input
                    value={a.guruDebrief}
                    onChange={(e) => setAssertions((prev) => prev.map((x, i) => (i === idx ? { ...x, guruDebrief: e.target.value } : x)))}
                    placeholder="Comentário explicativo do Guru Léo..."
                    className="rounded-xl border border-slate-300 bg-white p-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                  />
                  <input
                    value={a.formulaNote ?? ''}
                    onChange={(e) => setAssertions((prev) => prev.map((x, i) => (i === idx ? { ...x, formulaNote: e.target.value } : x)))}
                    placeholder="Fórmula (opcional)"
                    className="rounded-xl border border-slate-300 bg-white p-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
              </div>
            ))}
          </div>

          <button type="submit" className="duo-btn flex items-center gap-2 rounded-2xl bg-violet-600 px-6 py-3 text-sm font-black text-white shadow-[0_4px_0_#5B21B6]">
            <PlusCircle className="h-4 w-4" /> SALVAR BLOCO DE EXAME
          </button>
        </form>
      )}

      {/* 3. FORMULÁRIO NOVO DEPARTAMENTO */}
      {tab === 'DEPT' && (
        <form onSubmit={handleCreateDept} className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-lg font-black">Criar Novo Departamento / Módulo</h2>
          <div className="grid gap-3 md:grid-cols-3">
            <input value={deptCode} onChange={(e) => setDeptCode(e.target.value)} placeholder="Código (ex: DEPTO IX)" className="rounded-xl border border-slate-300 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
            <input value={deptShort} onChange={(e) => setDeptShort(e.target.value)} placeholder="Nome Curto (ex: Quant & ML)" className="rounded-xl border border-slate-300 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
            <label className="flex items-center gap-2 rounded-xl border border-slate-300 px-3 text-xs font-bold dark:border-slate-700">
              <span>Cor tema:</span>
              <input type="color" value={deptColor} onChange={(e) => setDeptColor(e.target.value)} className="h-7 w-10 cursor-pointer" />
            </label>
          </div>
          <input value={deptTitle} onChange={(e) => setDeptTitle(e.target.value)} placeholder="Título Completo (ex: Economia Bancária & Regulação Prudencial)" className="w-full rounded-xl border border-slate-300 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
          <input value={deptBib} onChange={(e) => setDeptBib(e.target.value)} placeholder="Obras Canônicas (ex: Freixas & Rochet · Diamond-Dybvig)" className="w-full rounded-xl border border-slate-300 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
          <textarea value={deptDesc} onChange={(e) => setDeptDesc(e.target.value)} rows={3} placeholder="Ementa do Departamento..." className="w-full rounded-xl border border-slate-300 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
          <button type="submit" className="duo-btn flex items-center gap-2 rounded-2xl bg-sky-600 px-6 py-3 text-sm font-black text-white shadow-[0_4px_0_#0369A1]">
            <PlusCircle className="h-4 w-4" /> CRIAR DEPARTAMENTO
          </button>
        </form>
      )}

      {/* 4. GLOSSÁRIO */}
      {tab === 'GLOSSARY' && (
        <form onSubmit={handleCreateGlossary} className="space-y-3 rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-lg font-black">Adicionar Termo à Enciclopédia & Guru Léo</h2>
          <div className="grid gap-3 md:grid-cols-2">
            <select value={gDeptId} onChange={(e) => setGDeptId(e.target.value)} className="rounded-xl border border-slate-300 bg-slate-50 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-800">
              {bundle.departments.map((d) => (
                <option key={d.id} value={d.id}>{d.code} · {d.title}</option>
              ))}
            </select>
            <input value={gTerm} onChange={(e) => setGTerm(e.target.value)} placeholder="Termo / Teorema (ex: Modelo Diamond-Dybvig)" className="rounded-xl border border-slate-300 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
            <input value={gRef} onChange={(e) => setGRef(e.target.value)} placeholder="Referência Bibliográfica" className="rounded-xl border border-slate-300 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
            <input value={gFormula} onChange={(e) => setGFormula(e.target.value)} placeholder="Fórmula (opcional)" className="rounded-xl border border-slate-300 p-2.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-800" />
          </div>
          <textarea value={gDef} onChange={(e) => setGDef(e.target.value)} rows={2} placeholder="Definição rigorosa..." className="w-full rounded-xl border border-slate-300 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
          <input value={gEx} onChange={(e) => setGEx(e.target.value)} placeholder="Exemplo prático do dia a dia..." className="w-full rounded-xl border border-slate-300 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
          <button type="submit" className="duo-btn flex items-center gap-2 rounded-2xl bg-emerald-600 px-6 py-3 text-sm font-black text-white shadow-[0_4px_0_#15803D]">
            <PlusCircle className="h-4 w-4" /> SALVAR NA ENCICLOPÉDIA
          </button>
        </form>
      )}

      {/* 5. IMPORTAR / EXPORTAR JSON */}
      {tab === 'JSON' && (
        <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <FileJson className="h-5 w-5 text-violet-600" />
            <h2 className="text-lg font-black">Importar ou Exportar Conteúdo JSON</h2>
          </div>
          <p className="text-xs text-slate-500">
            Aceita: <strong>Pacote Completo</strong> (<code>departments</code>, <code>qualifyingBlocks</code>, <code>glossary</code>),{' '}
            <strong>1 Departamento</strong> (ex: <code>depto_09.json</code>), <strong>1 Aula-Chat</strong> ou{' '}
            <strong>1 Bloco de Exame</strong>.
          </p>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-dashed border-violet-500 bg-violet-500/10 px-4 py-3 text-xs font-extrabold text-violet-700 hover:bg-violet-500/20 dark:text-violet-300">
            <Upload className="h-4 w-4" /> Escolher arquivo .json do computador
            <input type="file" accept=".json,application/json" onChange={handleFileUpload} className="hidden" />
          </label>

          <textarea
            value={jsonPaste}
            onChange={(e) => setJsonPaste(e.target.value)}
            rows={6}
            placeholder='Ou cole aqui o JSON de um novo departamento, aula ou bloco de exame...'
            className="w-full rounded-2xl border border-slate-300 bg-slate-50 p-3 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
          />

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => {
                const res = onImportJsonText(jsonPaste);
                setStatusMsg({ ok: res.ok, text: res.message });
                if (res.ok) setJsonPaste('');
              }}
              className="duo-btn rounded-2xl bg-violet-600 px-5 py-2.5 text-xs font-black text-white shadow-[0_3px_0_#5B21B6]"
            >
              IMPORTAR JSON COLADO
            </button>
            <button
              onClick={() => downloadJson(overlay, 'econquest-apenas-customizacoes.json')}
              className="rounded-2xl border border-slate-300 px-4 py-2.5 text-xs font-extrabold dark:border-slate-700"
            >
              Baixar Apenas Customizações
            </button>
            <button
              onClick={() => {
                if (window.confirm('Remover todos os módulos e questões customizados salvos no navegador?')) {
                  onResetCustomContent();
                  setStatusMsg({ ok: true, text: 'Conteúdo customizado limpo. Currículo base restaurado!' });
                }
              }}
              className="flex items-center gap-1 rounded-2xl border border-rose-500 px-4 py-2.5 text-xs font-extrabold text-rose-600"
            >
              <Trash2 className="h-3.5 w-3.5" /> Limpar Customizados
            </button>
          </div>
        </div>
      )}

      {/* Lista rápida de aulas customizadas criadas pelo usuário */}
      {overlay.extraLessons.length > 0 && (
        <div className="space-y-2 rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-extrabold">Suas Aulas-Chat Customizadas ({overlay.extraLessons.length})</h3>
          <div className="space-y-2">
            {overlay.extraLessons.map((l) => (
              <div key={l.id} className="flex items-center justify-between rounded-2xl bg-slate-100 px-4 py-2.5 text-xs dark:bg-slate-800">
                <div>
                  <div className="font-extrabold">{l.title}</div>
                  <div className="text-slate-500">{l.departmentId} · {l.beats.length} turnos</div>
                </div>
                <button
                  onClick={() => onPreviewLesson(l)}
                  className="rounded-full bg-emerald-600 px-3 py-1 font-bold text-white"
                >
                  Testar no Chat →
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
