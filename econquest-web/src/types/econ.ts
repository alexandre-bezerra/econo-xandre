export type DifficultyTier = 'INICIANTE' | 'BASICO' | 'INTERMEDIARIO' | 'AVANCADO' | 'POS_GRADUACAO';

export type GraphModelType =
  | 'SUPPLY_DEMAND'
  | 'PPF'
  | 'CONSUMER_CHOICE'
  | 'IS_LM'
  | 'PHILLIPS_TAYLOR'
  | 'CORPORATE_FINANCE'
  | 'YIELD_CURVE_DURATION'
  | 'LBO_SIMULATOR';

export type ShiftDirection = 'LEFT' | 'RIGHT' | 'NONE';

export type QualifyingChoice = 'TRUE' | 'FALSE' | 'SKIP';

export interface GraphParams {
  demandShift: number;
  supplyShift: number;
  unitTax: number;
  priceCeiling: number;
  fiscalG: number;
  moneySupplyM: number;
  ppfTechScale: number;
  ppfPointX: number;
  ppfPointY: number;
  consumerIncome: number;
  consumerPriceX: number;
  consumerPriceY: number;
  expectedInflation: number;
  outputGap: number;
  supplyShock: number;
  debtRatio: number;
  riskFreeRate: number;
  assetBeta: number;
  taxRate: number;
  bondMaturity: number;
  bondCoupon: number;
  bondYield: number;
  yieldShockBps: number;
  lboEntryMultiple: number;
  lboExitMultiple: number;
  lboDebtRatio: number;
  lboEbitdaGrowth: number;
}

export const DEFAULT_GRAPH_PARAMS: GraphParams = {
  demandShift: 0,
  supplyShift: 0,
  unitTax: 0,
  priceCeiling: 0,
  fiscalG: 20,
  moneySupplyM: 60,
  ppfTechScale: 1.0,
  ppfPointX: 5.0,
  ppfPointY: 5.0,
  consumerIncome: 100,
  consumerPriceX: 10,
  consumerPriceY: 10,
  expectedInflation: 4.0,
  outputGap: 0.0,
  supplyShock: 0.0,
  debtRatio: 0.30,
  riskFreeRate: 6.0,
  assetBeta: 1.0,
  taxRate: 34.0,
  bondMaturity: 10,
  bondCoupon: 8.0,
  bondYield: 8.0,
  yieldShockBps: 0,
  lboEntryMultiple: 8.0,
  lboExitMultiple: 8.0,
  lboDebtRatio: 0.60,
  lboEbitdaGrowth: 8.0,
};

export interface GraphTargetSpec {
  demandShiftDir?: ShiftDirection;
  supplyShiftDir?: ShiftDirection;
  requireTaxPositive?: boolean;
  requireCeilingBinding?: boolean;
  isShiftDir?: ShiftDirection;
  lmShiftDir?: ShiftDirection;
  ppfTargetRegion?: 'EFFICIENT' | 'INEFFICIENT' | 'INFEASIBLE';
  ppfRequireGrowth?: boolean;
  consumerRequireHigherX?: boolean;
  targetInflationHigher?: boolean;
  targetPolicyRateMin?: number;
  requireOptimalLeverageZone?: boolean;
  bondRequireDurationMin?: number;
  bondRequirePositiveShock?: boolean;
  lboRequireIrrMin?: number;
  lboRequireMoicMin?: number;
  targetDescription: string;
}

export interface ChatReplyOption {
  text: string;
  isOptimal: boolean;
  guruReaction: string;
}

export interface ProofStepOption {
  label: string;
  isCorrect: boolean;
  explanation: string;
}

export interface ProofStepDef {
  prompt: string;
  givenExpression?: string;
  options: ProofStepOption[];
  revealedLine: string;
}

export interface QualifyingAssertion {
  index: number;
  statement: string;
  isTrue: boolean;
  guruDebrief: string;
  formulaNote?: string;
}

export interface QualifyingExamBlock {
  id: string;
  lessonId: string;
  departmentId: string;
  departmentArea: string;
  referenceBib: string;
  difficulty: DifficultyTier;
  conceptTag: string;
  stem: string;
  everydayAnchor: string;
  assertions: QualifyingAssertion[];
  isCustom?: boolean;
}

export type TutorBeat =
  | {
      type: 'story_hook';
      id: string;
      everydayTag?: string;
      guruMessage: string;
      quickReplies: string[];
      extraAnalogy?: string;
      mathProof?: string;
      nuanceTrap?: string;
    }
  | {
      type: 'socratic_turn';
      id: string;
      guruQuestion: string;
      conceptTag: string;
      options: ChatReplyOption[];
      extraAnalogy?: string;
      mathProof?: string;
      nuanceTrap?: string;
    }
  | {
      type: 'theory_reveal';
      id: string;
      guruIntro: string;
      title: string;
      formula: string;
      intuitionBridge: string;
      canonicalReference: string;
      continuePrompt?: string;
      extraAnalogy?: string;
      mathProof?: string;
      nuanceTrap?: string;
    }
  | {
      type: 'graph_experiment';
      id: string;
      guruPrompt: string;
      graphType: GraphModelType;
      initialParams?: Partial<GraphParams>;
      target: GraphTargetSpec;
      successReaction: string;
      retryReaction: string;
      conceptTag: string;
    }
  | {
      type: 'numeric_solve';
      id: string;
      guruPrompt: string;
      unit: string;
      minVal: number;
      maxVal: number;
      step: number;
      correctAnswer: number;
      tolerance: number;
      resolutionSteps: string;
      successReaction: string;
      errorReaction: string;
      conceptTag: string;
      hint?: string;
      extraAnalogy?: string;
      mathProof?: string;
    }
  | {
      type: 'proof_builder';
      id: string;
      title: string;
      theoremStatement: string;
      canonicalReference: string;
      conceptTag: string;
      steps: ProofStepDef[];
      qedConclusion: string;
    }
  | {
      type: 'qualifying_block';
      id: string;
      guruIntro: string;
      blockId?: string;
      inlineBlock?: QualifyingExamBlock;
    };

export interface LessonDef {
  id: string;
  departmentId: string;
  orderInDepartment: number;
  title: string;
  subtitle: string;
  everydayTheme: string;
  canonicalBook: string;
  difficulty: DifficultyTier;
  xpReward: number;
  isBossExam?: boolean;
  conceptKey: string;
  guruGreeting: string;
  beats: TutorBeat[];
  isCustom?: boolean;
}

export interface DepartmentModule {
  id: string;
  order: number;
  code: string;
  shortName: string;
  title: string;
  subtitle: string;
  canonicalBib: string;
  description: string;
  accentHex: string;
  secondaryHex: string;
  lessons: LessonDef[];
  isCustom?: boolean;
}

export interface GlossaryEntry {
  id: string;
  term: string;
  departmentId: string;
  departmentLabel: string;
  reference: string;
  formula?: string;
  definition: string;
  example: string;
  isCustom?: boolean;
}

export interface ContentManifest {
  version: string;
  updatedAt: string;
  moduleFiles: string[];
  qualifyingExamsFile: string;
  glossaryFile: string;
}

export interface ContentBundle {
  departments: DepartmentModule[];
  qualifyingBlocks: QualifyingExamBlock[];
  glossary: GlossaryEntry[];
}

export interface SrsCard {
  conceptKey: string;
  departmentId: string;
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  lastReviewEpochDay: number;
  nextReviewEpochDay: number;
  totalAttempts: number;
  totalCorrect: number;
}

export interface LessonProgress {
  lessonId: string;
  completed: boolean;
  bestAccuracyPercent: number;
  stars: number;
  attempts: number;
  xpEarned: number;
}

export interface UserProgressState {
  totalXp: number;
  currentStreak: number;
  longestStreak: number;
  lastActiveEpochDay: number;
  hearts: number;
  unlimitedHeartsMode: boolean;
  estimatedTheta: number;
  unlockedMaxDept: number;
  theme: 'light' | 'dark';
  lessonProgress: Record<string, LessonProgress>;
  srsCards: Record<string, SrsCard>;
  unlockedAchievements: string[];
  wrongBlockIds: string[];
}
