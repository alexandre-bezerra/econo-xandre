import { GraphModelType, GraphParams, GraphTargetSpec } from '../types/econ';

export interface SupplyDemandResult {
  eqQuantity: number;
  eqPrice: number;
  tradedQuantity: number;
  buyerPrice: number;
  sellerPrice: number;
  consumerSurplus: number;
  producerSurplus: number;
  taxRevenue: number;
  deadweightLoss: number;
  shortage: number;
  isCeilingBinding: boolean;
  aEff: number;
  cEff: number;
}

export function solveSupplyDemand(p: Pick<GraphParams, 'demandShift' | 'supplyShift' | 'unitTax' | 'priceCeiling'>): SupplyDemandResult {
  const aEff = Math.max(20, 100 + p.demandShift);
  const b = 1.0;
  const cEff = Math.max(0, 10 - p.supplyShift);
  const d = 0.8;

  const qFree = Math.max(0, (aEff - cEff) / (b + d));
  const pFree = aEff - b * qFree;
  const tax = Math.max(0, p.unitTax);
  const ceilingBinding = p.priceCeiling > 0 && p.priceCeiling < pFree;

  let tradedQ: number;
  let buyerPrice: number;
  let sellerPrice: number;
  let shortage = 0;

  if (ceilingBinding) {
    buyerPrice = p.priceCeiling;
    sellerPrice = Math.max(0, p.priceCeiling - tax);
    const qSupplied = Math.max(0, (sellerPrice - cEff) / d);
    const qDemanded = Math.max(0, (aEff - buyerPrice) / b);
    tradedQ = Math.min(qSupplied, qDemanded);
    shortage = Math.max(0, qDemanded - qSupplied);
  } else {
    tradedQ = Math.max(0, (aEff - cEff - tax) / (b + d));
    buyerPrice = aEff - b * tradedQ;
    sellerPrice = cEff + d * tradedQ;
  }

  const taxRevenue = tax * tradedQ;
  const consumerSurplus = Math.max(0, (aEff - buyerPrice) * tradedQ - 0.5 * b * tradedQ * tradedQ);
  const producerSurplus = Math.max(0, (sellerPrice - cEff) * tradedQ - 0.5 * d * tradedQ * tradedQ);
  const freeTotal = 0.5 * Math.max(0, aEff - cEff) * qFree;
  const deadweightLoss = Math.max(0, freeTotal - (consumerSurplus + producerSurplus + taxRevenue));

  return {
    eqQuantity: qFree,
    eqPrice: pFree,
    tradedQuantity: tradedQ,
    buyerPrice,
    sellerPrice,
    consumerSurplus,
    producerSurplus,
    taxRevenue,
    deadweightLoss,
    shortage,
    isCeilingBinding: ceilingBinding,
    aEff,
    cEff,
  };
}

export interface PpfResult {
  effMaxX: number;
  effMaxY: number;
  marginalOpportunityCostOfX: number;
  region: 'INEFFICIENT' | 'EFFICIENT' | 'INFEASIBLE';
  regionLabel: string;
}

export function solvePpf(p: Pick<GraphParams, 'ppfTechScale' | 'ppfPointX' | 'ppfPointY'>): PpfResult {
  const effMaxX = Math.max(1, 10 * p.ppfTechScale);
  const effMaxY = Math.max(1, 10 * p.ppfTechScale);
  const g = 2.0;
  const xClamped = Math.min(Math.max(0, p.ppfPointX), effMaxX);

  let mrt = 0;
  if (xClamped >= effMaxX - 0.05) {
    mrt = 99;
  } else if (xClamped > 0.01) {
    const u = xClamped / effMaxX;
    mrt = (effMaxY / effMaxX) * Math.pow(u, g - 1) * Math.pow(1 - Math.pow(u, g), 1 / g - 1);
  }

  const radial = Math.pow(
    Math.pow(Math.max(0, p.ppfPointX) / effMaxX, g) + Math.pow(Math.max(0, p.ppfPointY) / effMaxY, g),
    1 / g
  );
  const region: PpfResult['region'] = radial < 0.94 ? 'INEFFICIENT' : radial <= 1.06 ? 'EFFICIENT' : 'INFEASIBLE';
  const regionLabel =
    region === 'EFFICIENT'
      ? 'Eficiente (sobre a FPP)'
      : region === 'INEFFICIENT'
        ? 'Ineficiente (recursos ociosos)'
        : 'Inviável (além dos recursos)';

  return { effMaxX, effMaxY, marginalOpportunityCostOfX: mrt, region, regionLabel };
}

export function ppfCurveY(x: number, effMaxX: number, effMaxY: number): number {
  if (x <= 0) return effMaxY;
  if (x >= effMaxX) return 0;
  return effMaxY * Math.sqrt(Math.max(0, 1 - Math.pow(x / effMaxX, 2)));
}

export interface ConsumerResult {
  optimalX: number;
  optimalY: number;
  maxUtility: number;
  mrsAtOptimum: number;
  maxAffordableX: number;
  maxAffordableY: number;
  substitutionEffectX: number;
  incomeEffectX: number;
  totalEffectX: number;
}

export function solveConsumer(p: Pick<GraphParams, 'consumerIncome' | 'consumerPriceX' | 'consumerPriceY'>): ConsumerResult {
  const m = Math.max(10, p.consumerIncome);
  const px = Math.max(1, p.consumerPriceX);
  const py = Math.max(1, p.consumerPriceY);
  const a = 0.5;

  const optimalX = (a * m) / px;
  const optimalY = ((1 - a) * m) / py;
  const maxUtility = Math.sqrt(optimalX * optimalY);
  const mrsAtOptimum = optimalY / Math.max(0.001, optimalX);

  const px0 = 10;
  const x0 = (a * m) / px0;
  const y0 = ((1 - a) * m) / py;
  const mSlutsky = px * x0 + py * y0;
  const xSlutsky = (a * mSlutsky) / px;

  return {
    optimalX,
    optimalY,
    maxUtility,
    mrsAtOptimum,
    maxAffordableX: m / px,
    maxAffordableY: m / py,
    substitutionEffectX: xSlutsky - x0,
    incomeEffectX: optimalX - xSlutsky,
    totalEffectX: optimalX - x0,
  };
}

export interface IsLmResult {
  equilibriumY: number;
  equilibriumRate: number;
  crowdingOutDeltaI: number;
}

export function isRateAtY(y: number, fiscalG: number): number {
  const autonomous = 30 + 40 + fiscalG - 0.6 * 15;
  return (autonomous - 0.4 * y) / 5.0;
}

export function lmRateAtY(y: number, moneySupplyM: number): number {
  return (0.5 * y - moneySupplyM) / 5.0;
}

export function solveIsLm(p: Pick<GraphParams, 'fiscalG' | 'moneySupplyM'>): IsLmResult {
  const solveRaw = (g: number, m: number) => {
    const autonomous = 30 + 40 + g - 0.6 * 15;
    const denom = 0.4 + (5.0 * 0.5) / 5.0;
    const y = Math.max(0, (autonomous + (5.0 / 5.0) * m) / denom);
    const i = Math.max(0.2, (0.5 * y - m) / 5.0);
    return { y, i };
  };
  const curr = solveRaw(p.fiscalG, p.moneySupplyM);
  const base = solveRaw(20, 60);
  return {
    equilibriumY: curr.y,
    equilibriumRate: curr.i,
    crowdingOutDeltaI: -5.0 * (curr.i - base.i),
  };
}

export interface PhillipsTaylorResult {
  realizedInflation: number;
  taylorNominalRate: number;
  exactRealRate: number;
  stanceLabel: string;
}

export function solvePhillipsTaylor(p: Pick<GraphParams, 'expectedInflation' | 'outputGap' | 'supplyShock'>): PhillipsTaylorResult {
  const pi = p.expectedInflation + 0.6 * p.outputGap + p.supplyShock;
  const taylorI = Math.max(0, 4.5 + pi + 0.5 * (pi - 3.0) + 0.5 * p.outputGap);
  const exactReal = ((1 + taylorI / 100) / (1 + pi / 100) - 1) * 100;
  const stanceLabel =
    exactReal > 4.9
      ? 'Contracionista (freando demanda)'
      : exactReal < 4.1
        ? 'Expansionista (estimulando atividade)'
        : 'Neutra (próxima da taxa natural r*)';
  return { realizedInflation: pi, taylorNominalRate: taylorI, exactRealRate: exactReal, stanceLabel };
}

export interface CorporateFinanceResult {
  leveredBeta: number;
  costOfEquityKe: number;
  afterTaxCostOfDebt: number;
  wacc: number;
  enterpriseValueDcf: number;
  optimalDebtRatio: number;
  minWacc: number;
  leverageDiagnosis: string;
}

export function solveCorporateFinance(p: Pick<GraphParams, 'debtRatio' | 'riskFreeRate' | 'assetBeta' | 'taxRate'>): CorporateFinanceResult {
  const calc = (dr: number) => {
    const dRatio = Math.min(Math.max(dr, 0), 0.85);
    const eRatio = 1 - dRatio;
    const t = Math.min(Math.max(p.taxRate / 100, 0), 0.5);
    const dOverE = dRatio / Math.max(0.05, eRatio);
    const betaL = p.assetBeta * (1 + (1 - t) * dOverE);
    const kdPre = p.riskFreeRate + 1.2 + 12.0 * Math.pow(dRatio, 3.2);
    const kdAfter = kdPre * (1 - t);
    const eqDistress = dRatio > 0.55 ? 14.0 * Math.pow(dRatio - 0.55, 2) : 0;
    const ke = p.riskFreeRate + betaL * 6.0 + eqDistress;
    const wacc = eRatio * ke + dRatio * kdAfter;
    return { betaL, ke, kdAfter, wacc };
  };

  const curr = calc(p.debtRatio);
  let bestD = 0;
  let bestWacc = Number.POSITIVE_INFINITY;
  for (let i = 0; i <= 85; i++) {
    const dr = i / 100;
    const res = calc(dr);
    if (res.wacc < bestWacc) {
      bestWacc = res.wacc;
      bestD = dr;
    }
  }

  const spread = Math.max(1.5, curr.wacc - 3.0);
  const ev = 100 / (spread / 100);
  const leverageDiagnosis =
    p.debtRatio < bestD - 0.12
      ? 'Subalavancada: desperdiça benefício fiscal da dívida (Tax Shield).'
      : p.debtRatio > bestD + 0.15
        ? 'Estresse Financeiro: custos de falência superam Tax Shield (WACC sobe e EV cai!).'
        : 'Zona Ótima (Trade-Off): WACC próximo do mínimo e Enterprise Value maximizado!';

  return {
    leveredBeta: curr.betaL,
    costOfEquityKe: curr.ke,
    afterTaxCostOfDebt: curr.kdAfter,
    wacc: curr.wacc,
    enterpriseValueDcf: ev,
    optimalDebtRatio: bestD,
    minWacc: bestWacc,
    leverageDiagnosis,
  };
}

export interface FixedIncomeResult {
  basePrice: number;
  shockedPrice: number;
  linearApproxPrice: number;
  convexityGain: number;
  macaulayDuration: number;
  modifiedDuration: number;
  convexity: number;
  dv01: number;
  pctPriceChange: number;
  shockedYield: number;
  diagnosis: string;
}

export function bondPriceAtYield(face: number, couponRatePct: number, maturityYears: number, yieldPct: number): number {
  const n = Math.max(1, Math.round(maturityYears));
  const c = face * (couponRatePct / 100);
  const y = Math.max(0.005, yieldPct / 100);
  let pv = 0;
  for (let t = 1; t <= n; t++) {
    const cf = t === n ? c + face : c;
    pv += cf / Math.pow(1 + y, t);
  }
  return pv;
}

export function solveFixedIncome(
  p: Pick<GraphParams, 'bondMaturity' | 'bondCoupon' | 'bondYield' | 'yieldShockBps'>
): FixedIncomeResult {
  const face = 1000;
  const n = Math.max(1, Math.round(p.bondMaturity));
  const c = face * (p.bondCoupon / 100);
  const y0 = Math.max(0.005, p.bondYield / 100);
  const dy = p.yieldShockBps / 10000;
  const yShocked = Math.max(0.005, y0 + dy);

  let pv = 0;
  let weightedT = 0;
  let convSum = 0;
  for (let t = 1; t <= n; t++) {
    const cf = t === n ? c + face : c;
    const disc = cf / Math.pow(1 + y0, t);
    pv += disc;
    weightedT += t * disc;
    convSum += t * (t + 1) * disc;
  }

  const macDur = weightedT / Math.max(1e-6, pv);
  const modDur = macDur / (1 + y0);
  const convexity = convSum / (Math.max(1e-6, pv) * Math.pow(1 + y0, 2));
  const dv01 = pv * modDur * 0.0001;
  const shockedPrice = bondPriceAtYield(face, p.bondCoupon, n, yShocked * 100);
  const linearApproxPrice = Math.max(0, pv * (1 - modDur * (yShocked - y0)));
  const convexityGain = shockedPrice - linearApproxPrice;
  const pctPriceChange = ((shockedPrice - pv) / Math.max(1e-6, pv)) * 100;

  const diagnosis =
    pctPriceChange <= -15
      ? `Choque estilo SVB! Perda de marcação a mercado de ${pctPriceChange.toFixed(1)}% (Convexidade salvou +R$ ${convexityGain.toFixed(1)}).`
      : pctPriceChange >= 10
        ? `Rali de Renda Fixa! Ganho de +${pctPriceChange.toFixed(1)}% impulsionado por Duration (${modDur.toFixed(1)}a) + Convexidade.`
        : `DV01 = R$ ${dv01.toFixed(2)} por +1 bp. Convexidade positiva garante sempre preço exato ≥ reta da Duration!`;

  return {
    basePrice: pv,
    shockedPrice,
    linearApproxPrice,
    convexityGain,
    macaulayDuration: macDur,
    modifiedDuration: modDur,
    convexity,
    dv01,
    pctPriceChange,
    shockedYield: yShocked * 100,
    diagnosis,
  };
}

export interface LboResult {
  entryEv: number;
  entryDebt: number;
  entryEquity: number;
  exitEbitda: number;
  exitEv: number;
  cumDebtPaydown: number;
  exitNetDebt: number;
  exitEquity: number;
  moic: number;
  irrPct: number;
  ebitdaGrowthBridge: number;
  deleveragingBridge: number;
  multipleBridge: number;
  diagnosis: string;
}

export function solveLbo(
  p: Pick<GraphParams, 'lboEntryMultiple' | 'lboExitMultiple' | 'lboDebtRatio' | 'lboEbitdaGrowth'>
): LboResult {
  const entryEbitda = 100;
  const years = 5;
  const entryEv = entryEbitda * p.lboEntryMultiple;
  const debtRatio = Math.min(Math.max(p.lboDebtRatio, 0), 0.8);
  const entryDebt = entryEv * debtRatio;
  const entryEquity = Math.max(1, entryEv - entryDebt);

  let debt = entryDebt;
  let ebitda = entryEbitda;
  const g = p.lboEbitdaGrowth / 100;
  const interestRate = 0.08;
  for (let t = 1; t <= years; t++) {
    ebitda = ebitda * (1 + g);
    // FCF operacional pós-CapEx/IR (~55% do EBITDA) menos juros pós-escudo (~70% dos juros)
    const fcfBeforeDebt = ebitda * 0.55;
    const afterTaxInterest = debt * interestRate * 0.7;
    const cashSweep = Math.max(0, fcfBeforeDebt - afterTaxInterest);
    debt = Math.max(0, debt - cashSweep);
  }

  const exitEbitda = ebitda;
  const exitEv = exitEbitda * p.lboExitMultiple;
  const exitNetDebt = debt;
  const cumDebtPaydown = entryDebt - exitNetDebt;
  const exitEquity = Math.max(0, exitEv - exitNetDebt);
  const moic = exitEquity / entryEquity;
  const irrPct = moic > 0 ? (Math.pow(moic, 1 / years) - 1) * 100 : -100;

  // Decomposição exata dos 3 Motores: EntryEquity + EbitdaGrowth + Deleveraging + MultipleExpansion = ExitEquity
  const ebitdaGrowthBridge = (exitEbitda - entryEbitda) * p.lboEntryMultiple;
  const deleveragingBridge = cumDebtPaydown;
  const multipleBridge = exitEbitda * (p.lboExitMultiple - p.lboEntryMultiple);

  const diagnosis =
    irrPct >= 22
      ? `Retorno Top-Quartile de Private Equity (TIR ${irrPct.toFixed(1)}% · ${moic.toFixed(2)}x MoIC)!`
      : irrPct >= 14
        ? `Retorno sólido (${irrPct.toFixed(1)}% TIR), mas abaixo da meta típica de 20%+ em LBO.`
        : `Alerta no Comitê de PE: TIR de ${irrPct.toFixed(1)}% não compensa o risco da alavancagem!`;

  return {
    entryEv,
    entryDebt,
    entryEquity,
    exitEbitda,
    exitEv,
    cumDebtPaydown,
    exitNetDebt,
    exitEquity,
    moic,
    irrPct,
    ebitdaGrowthBridge,
    deleveragingBridge,
    multipleBridge,
    diagnosis,
  };
}

export function evaluateGraphChallenge(
  type: GraphModelType,
  initial: GraphParams,
  current: GraphParams,
  target: GraphTargetSpec
): boolean {
  switch (type) {
    case 'SUPPLY_DEMAND': {
      const dDelta = current.demandShift - initial.demandShift;
      const sDelta = current.supplyShift - initial.supplyShift;
      const dOk =
        !target.demandShiftDir ||
        (target.demandShiftDir === 'RIGHT' && dDelta >= 10) ||
        (target.demandShiftDir === 'LEFT' && dDelta <= -10) ||
        (target.demandShiftDir === 'NONE' && Math.abs(dDelta) < 8);
      const sOk =
        !target.supplyShiftDir ||
        (target.supplyShiftDir === 'RIGHT' && sDelta >= 10) ||
        (target.supplyShiftDir === 'LEFT' && sDelta <= -10) ||
        (target.supplyShiftDir === 'NONE' && Math.abs(sDelta) < 8);
      const taxOk = !target.requireTaxPositive || current.unitTax >= 8;
      const res = solveSupplyDemand(current);
      const ceilOk = !target.requireCeilingBinding || res.isCeilingBinding;
      return dOk && sOk && taxOk && ceilOk;
    }
    case 'PPF': {
      const res = solvePpf(current);
      const regOk = !target.ppfTargetRegion || res.region === target.ppfTargetRegion;
      const growOk = !target.ppfRequireGrowth || current.ppfTechScale >= initial.ppfTechScale + 0.15;
      return regOk && growOk;
    }
    case 'CONSUMER_CHOICE': {
      const initR = solveConsumer(initial);
      const currR = solveConsumer(current);
      return !target.consumerRequireHigherX || currR.optimalX >= initR.optimalX + 1.5;
    }
    case 'IS_LM': {
      const gDelta = current.fiscalG - initial.fiscalG;
      const mDelta = current.moneySupplyM - initial.moneySupplyM;
      const isOk =
        !target.isShiftDir ||
        (target.isShiftDir === 'RIGHT' && gDelta >= 8) ||
        (target.isShiftDir === 'LEFT' && gDelta <= -8) ||
        (target.isShiftDir === 'NONE' && Math.abs(gDelta) < 5);
      const lmOk =
        !target.lmShiftDir ||
        (target.lmShiftDir === 'RIGHT' && mDelta >= 10) ||
        (target.lmShiftDir === 'LEFT' && mDelta <= -10) ||
        (target.lmShiftDir === 'NONE' && Math.abs(mDelta) < 6);
      return isOk && lmOk;
    }
    case 'PHILLIPS_TAYLOR': {
      const initR = solvePhillipsTaylor(initial);
      const currR = solvePhillipsTaylor(current);
      const infOk = !target.targetInflationHigher || currR.realizedInflation >= initR.realizedInflation + 1.2;
      const rateOk = !target.targetPolicyRateMin || currR.taylorNominalRate >= target.targetPolicyRateMin;
      return infOk && rateOk;
    }
    case 'CORPORATE_FINANCE': {
      const res = solveCorporateFinance(current);
      return !target.requireOptimalLeverageZone || Math.abs(current.debtRatio - res.optimalDebtRatio) <= 0.14;
    }
    case 'YIELD_CURVE_DURATION': {
      const res = solveFixedIncome(current);
      const durOk = !target.bondRequireDurationMin || res.modifiedDuration >= target.bondRequireDurationMin;
      const shockOk = !target.bondRequirePositiveShock || current.yieldShockBps >= 150;
      return durOk && shockOk;
    }
    case 'LBO_SIMULATOR': {
      const res = solveLbo(current);
      const irrOk = !target.lboRequireIrrMin || res.irrPct >= target.lboRequireIrrMin;
      const moicOk = !target.lboRequireMoicMin || res.moic >= target.lboRequireMoicMin;
      return irrOk && moicOk;
    }
  }
}
