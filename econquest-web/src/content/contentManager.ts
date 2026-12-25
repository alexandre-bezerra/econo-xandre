import {
  ContentBundle,
  ContentManifest,
  DepartmentModule,
  GlossaryEntry,
  LessonDef,
  QualifyingExamBlock,
  UserProgressState,
} from '../types/econ';

const CUSTOM_CONTENT_KEY = 'econquest_custom_content_v1';
const USER_PROGRESS_KEY = 'econquest_user_progress_v1';

export interface CustomContentOverlay {
  departments: DepartmentModule[];       // novos departamentos adicionados pelo usuário
  extraLessons: LessonDef[];             // aulas adicionadas em departamentos existentes
  extraQualifyingBlocks: QualifyingExamBlock[];
  extraGlossary: GlossaryEntry[];
}

export const EMPTY_OVERLAY: CustomContentOverlay = {
  departments: [],
  extraLessons: [],
  extraQualifyingBlocks: [],
  extraGlossary: [],
};

export interface ValidationReport {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Valida a integridade estrutural de um pacote de conteúdo (módulos, aulas, blocos de exame e glossário).
 */
export function validateContentBundle(bundle: ContentBundle): ValidationReport {
  const errors: string[] = [];
  const warnings: string[] = [];

  const deptIds = new Set<string>();
  const lessonIds = new Set<string>();
  const blockIds = new Set<string>();

  bundle.qualifyingBlocks.forEach((b) => {
    if (!b.id?.trim()) errors.push('Bloco de exame sem ID.');
    if (blockIds.has(b.id)) errors.push(`ID de bloco duplicado: ${b.id}`);
    blockIds.add(b.id);
    if (!Array.isArray(b.assertions) || b.assertions.length === 0) {
      errors.push(`Bloco ${b.id} precisa de pelo menos 1 assertiva.`);
    } else if (b.assertions.length !== 5) {
      warnings.push(`Bloco ${b.id} possui ${b.assertions.length} assertivas (padrão recomendado: 5).`);
    }
  });

  bundle.departments.forEach((dept) => {
    if (!dept.id?.trim()) errors.push('Departamento sem ID.');
    if (deptIds.has(dept.id)) errors.push(`ID de departamento duplicado: ${dept.id}`);
    deptIds.add(dept.id);

    dept.lessons.forEach((lesson) => {
      if (!lesson.id?.trim()) errors.push(`Aula sem ID em ${dept.title}.`);
      if (lessonIds.has(lesson.id)) errors.push(`ID de aula duplicado: ${lesson.id}`);
      lessonIds.add(lesson.id);
      if (!lesson.beats || lesson.beats.length === 0) {
        errors.push(`Aula ${lesson.id} não possui turnos (beats) no chat.`);
      }
      lesson.beats.forEach((beat) => {
        if (beat.type === 'qualifying_block' && beat.blockId && !blockIds.has(beat.blockId)) {
          errors.push(`Aula ${lesson.id} referencia blockId inexistente: ${beat.blockId}`);
        }
        if (beat.type === 'proof_builder') {
          if (!Array.isArray(beat.steps) || beat.steps.length < 2) {
            errors.push(`Demonstração ${beat.id} em ${lesson.id} precisa de pelo menos 2 passos.`);
          } else {
            beat.steps.forEach((st, idx) => {
              if (!st.options?.some((o) => o.isCorrect)) {
                errors.push(`Demonstração ${beat.id} passo ${idx + 1} sem opção correta.`);
              }
            });
          }
        }
      });
    });
  });

  return { valid: errors.length === 0, errors, warnings };
}

export function loadCustomOverlay(): CustomContentOverlay {
  try {
    const raw = localStorage.getItem(CUSTOM_CONTENT_KEY);
    if (!raw) return { ...EMPTY_OVERLAY };
    const parsed = JSON.parse(raw) as Partial<CustomContentOverlay>;
    return {
      departments: parsed.departments ?? [],
      extraLessons: parsed.extraLessons ?? [],
      extraQualifyingBlocks: parsed.extraQualifyingBlocks ?? [],
      extraGlossary: parsed.extraGlossary ?? [],
    };
  } catch {
    return { ...EMPTY_OVERLAY };
  }
}

export function saveCustomOverlay(overlay: CustomContentOverlay): void {
  localStorage.setItem(CUSTOM_CONTENT_KEY, JSON.stringify(overlay));
}

export function mergeBaseAndOverlay(base: ContentBundle, overlay: CustomContentOverlay): ContentBundle {
  const deptMap = new Map<string, DepartmentModule>();
  base.departments.forEach((d) => deptMap.set(d.id, { ...d, lessons: [...d.lessons] }));

  overlay.departments.forEach((d) => {
    deptMap.set(d.id, { ...d, isCustom: true, lessons: [...d.lessons] });
  });

  overlay.extraLessons.forEach((lesson) => {
    const target = deptMap.get(lesson.departmentId);
    if (target) {
      const idx = target.lessons.findIndex((l) => l.id === lesson.id);
      const marked = { ...lesson, isCustom: true };
      if (idx >= 0) target.lessons[idx] = marked;
      else target.lessons.push(marked);
    }
  });

  const departments = Array.from(deptMap.values())
    .sort((a, b) => a.order - b.order)
    .map((d) => ({
      ...d,
      lessons: [...d.lessons].sort((a, b) => a.orderInDepartment - b.orderInDepartment),
    }));

  const blockMap = new Map<string, QualifyingExamBlock>();
  base.qualifyingBlocks.forEach((b) => blockMap.set(b.id, b));
  overlay.extraQualifyingBlocks.forEach((b) => blockMap.set(b.id, { ...b, isCustom: true }));

  const glossMap = new Map<string, GlossaryEntry>();
  base.glossary.forEach((g) => glossMap.set(g.id, g));
  overlay.extraGlossary.forEach((g) => glossMap.set(g.id, { ...g, isCustom: true }));

  return {
    departments,
    qualifyingBlocks: Array.from(blockMap.values()),
    glossary: Array.from(glossMap.values()),
  };
}

/**
 * Carrega dinamicamente manifest.json + todos os arquivos de módulos JSON de content/.
 * Usa import.meta.env.BASE_URL para funcionar tanto em desenvolvimento local quanto no GitHub Pages em subcaminhos.
 */
export async function fetchBaseContentBundle(): Promise<ContentBundle> {
  const rawBase = (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? './';
  const contentBase = `${rawBase.endsWith('/') ? rawBase : `${rawBase}/`}content/`;
  const manifestRes = await fetch(`${contentBase}manifest.json`);
  if (!manifestRes.ok) throw new Error(`Não foi possível carregar ${contentBase}manifest.json`);
  const manifest = (await manifestRes.json()) as ContentManifest;

  const [deptResponses, examsRes, glossRes] = await Promise.all([
    Promise.all(manifest.moduleFiles.map((file) => fetch(`${contentBase}${file}`).then((r) => r.json() as Promise<DepartmentModule>))),
    fetch(`${contentBase}${manifest.qualifyingExamsFile}`).then((r) => r.json() as Promise<QualifyingExamBlock[]>),
    fetch(`${contentBase}${manifest.glossaryFile}`).then((r) => r.json() as Promise<GlossaryEntry[]>),
  ]);

  return {
    departments: deptResponses.sort((a, b) => a.order - b.order),
    qualifyingBlocks: examsRes,
    glossary: glossRes,
  };
}

/**
 * Importa um arquivo JSON arbitrário: aceita um Pacote Completo (ContentBundle),
 * um Departamento único (DepartmentModule), uma Aula única (LessonDef) ou um Bloco de Exame!
 */
export function parseAndApplyImportedJson(
  rawJsonText: string,
  currentOverlay: CustomContentOverlay
): { nextOverlay: CustomContentOverlay; summary: string } {
  const parsed = JSON.parse(rawJsonText);
  const next: CustomContentOverlay = {
    departments: [...currentOverlay.departments],
    extraLessons: [...currentOverlay.extraLessons],
    extraQualifyingBlocks: [...currentOverlay.extraQualifyingBlocks],
    extraGlossary: [...currentOverlay.extraGlossary],
  };

  // Caso 1: Pacote completo (ContentBundle ou overlay)
  if (Array.isArray(parsed.departments) || Array.isArray(parsed.qualifyingBlocks) || Array.isArray(parsed.glossary)) {
    let addedDepts = 0;
    let addedBlocks = 0;
    let addedGloss = 0;
    (parsed.departments ?? []).forEach((d: DepartmentModule) => {
      const idx = next.departments.findIndex((x) => x.id === d.id);
      if (idx >= 0) next.departments[idx] = { ...d, isCustom: true };
      else next.departments.push({ ...d, isCustom: true });
      addedDepts++;
    });
    (parsed.qualifyingBlocks ?? parsed.extraQualifyingBlocks ?? []).forEach((b: QualifyingExamBlock) => {
      const idx = next.extraQualifyingBlocks.findIndex((x) => x.id === b.id);
      if (idx >= 0) next.extraQualifyingBlocks[idx] = { ...b, isCustom: true };
      else next.extraQualifyingBlocks.push({ ...b, isCustom: true });
      addedBlocks++;
    });
    (parsed.glossary ?? parsed.extraGlossary ?? []).forEach((g: GlossaryEntry) => {
      const idx = next.extraGlossary.findIndex((x) => x.id === g.id);
      if (idx >= 0) next.extraGlossary[idx] = { ...g, isCustom: true };
      else next.extraGlossary.push({ ...g, isCustom: true });
      addedGloss++;
    });
    return {
      nextOverlay: next,
      summary: `Pacote importado: ${addedDepts} departamento(s), ${addedBlocks} bloco(s) de exame, ${addedGloss} termo(s) de glossário.`,
    };
  }

  // Caso 2: Um único Departamento
  if (parsed.id && Array.isArray(parsed.lessons) && parsed.code) {
    const idx = next.departments.findIndex((x) => x.id === parsed.id);
    if (idx >= 0) next.departments[idx] = { ...parsed, isCustom: true };
    else next.departments.push({ ...parsed, isCustom: true });
    return { nextOverlay: next, summary: `Departamento "${parsed.title}" importado com ${parsed.lessons.length} aula(s)!` };
  }

  // Caso 3: Um único Bloco de Exame de Qualificação
  if (parsed.id && Array.isArray(parsed.assertions) && parsed.stem) {
    const idx = next.extraQualifyingBlocks.findIndex((x) => x.id === parsed.id);
    if (idx >= 0) next.extraQualifyingBlocks[idx] = { ...parsed, isCustom: true };
    else next.extraQualifyingBlocks.push({ ...parsed, isCustom: true });
    return { nextOverlay: next, summary: `Bloco de Exame "${parsed.departmentArea}" importado (${parsed.assertions.length} assertivas)!` };
  }

  // Caso 4: Uma única Aula-Chat
  if (parsed.id && parsed.departmentId && Array.isArray(parsed.beats)) {
    const idx = next.extraLessons.findIndex((x) => x.id === parsed.id);
    if (idx >= 0) next.extraLessons[idx] = { ...parsed, isCustom: true };
    else next.extraLessons.push({ ...parsed, isCustom: true });
    return { nextOverlay: next, summary: `Aula-Chat "${parsed.title}" importada no departamento ${parsed.departmentId}!` };
  }

  throw new Error('Formato JSON não reconhecido. Envie um Pacote Completo, Departamento, Aula-Chat ou Bloco de Exame.');
}

export const INITIAL_PROGRESS: UserProgressState = {
  totalXp: 0,
  currentStreak: 0,
  longestStreak: 0,
  lastActiveEpochDay: 0,
  hearts: 5,
  unlimitedHeartsMode: false,
  estimatedTheta: -0.6,
  unlockedMaxDept: 1,
  theme: 'light',
  lessonProgress: {},
  srsCards: {},
  unlockedAchievements: [],
  wrongBlockIds: [],
};

export function loadUserProgress(): UserProgressState {
  try {
    const raw = localStorage.getItem(USER_PROGRESS_KEY);
    if (!raw) return { ...INITIAL_PROGRESS };
    return { ...INITIAL_PROGRESS, ...(JSON.parse(raw) as Partial<UserProgressState>) };
  } catch {
    return { ...INITIAL_PROGRESS };
  }
}

export function saveUserProgress(state: UserProgressState): void {
  localStorage.setItem(USER_PROGRESS_KEY, JSON.stringify(state));
}
