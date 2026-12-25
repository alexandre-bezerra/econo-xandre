import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import katex from 'katex';
import { econExprToLatex, isPlainProseOrTableLine, splitFormulaLabel, splitParallelEquations } from './latexConverter';
import {
  solveConsumer,
  solveCorporateFinance,
  solveFixedIncome,
  solveIsLm,
  solveLbo,
  solvePhillipsTaylor,
  solvePpf,
  solveSupplyDemand,
} from './economicModels';
import { answerGuruQuestion, evaluateQualifyingBlock, reviewSrsCard } from './pedagogyEngines';
import { EMPTY_OVERLAY, mergeBaseAndOverlay, parseAndApplyImportedJson, validateContentBundle } from '../content/contentManager';
import { ContentBundle, ContentManifest, DepartmentModule, GlossaryEntry, QualifyingExamBlock } from '../types/econ';

function loadDiskContentBundle(): ContentBundle {
  const baseDir = path.resolve(__dirname, '../../public/content');
  const manifest = JSON.parse(fs.readFileSync(path.join(baseDir, 'manifest.json'), 'utf8')) as ContentManifest;
  const departments = manifest.moduleFiles.map(
    (f) => JSON.parse(fs.readFileSync(path.join(baseDir, f), 'utf8')) as DepartmentModule
  );
  const qualifyingBlocks = JSON.parse(
    fs.readFileSync(path.join(baseDir, manifest.qualifyingExamsFile), 'utf8')
  ) as QualifyingExamBlock[];
  const glossary = JSON.parse(fs.readFileSync(path.join(baseDir, manifest.glossaryFile), 'utf8')) as GlossaryEntry[];
  return { departments, qualifyingBlocks, glossary };
}

describe('EconQuest Web — Motores & Arquitetura Modular JSON', () => {
  it('resolve corretamente todos os 8 modelos matemáticos econômicos (incluindo Renda Fixa & LBO)', () => {
    const sd = solveSupplyDemand({ demandShift: 0, supplyShift: 0, unitTax: 18, priceCeiling: 0 });
    expect(sd.tradedQuantity).toBeCloseTo(40, 1);
    expect(sd.deadweightLoss).toBeCloseTo(90, 0);

    const ppf = solvePpf({ ppfTechScale: 1, ppfPointX: 6, ppfPointY: 8 });
    expect(ppf.region).toBe('EFFICIENT');

    const cons = solveConsumer({ consumerIncome: 120, consumerPriceX: 6, consumerPriceY: 12 });
    expect(cons.optimalX).toBeCloseTo(10, 2);
    expect(cons.totalEffectX).toBeCloseTo(cons.substitutionEffectX + cons.incomeEffectX, 3);

    const islm = solveIsLm({ fiscalG: 35, moneySupplyM: 60 });
    expect(islm.crowdingOutDeltaI).toBeLessThan(0);

    const pt = solvePhillipsTaylor({ expectedInflation: 4, outputGap: 0, supplyShock: 2 });
    expect(pt.realizedInflation).toBeCloseTo(6, 2);

    const cf0 = solveCorporateFinance({ debtRatio: 0, riskFreeRate: 6, assetBeta: 1, taxRate: 34 });
    const cfOpt = solveCorporateFinance({ debtRatio: cf0.optimalDebtRatio, riskFreeRate: 6, assetBeta: 1, taxRate: 34 });
    const cfHigh = solveCorporateFinance({ debtRatio: 0.8, riskFreeRate: 6, assetBeta: 1, taxRate: 34 });
    expect(cfOpt.wacc).toBeLessThan(cf0.wacc);
    expect(cfOpt.wacc).toBeLessThan(cfHigh.wacc);
    expect(cfOpt.enterpriseValueDcf).toBeGreaterThan(cf0.enterpriseValueDcf);

    // Simulador 7: Renda Fixa — Duration & Convexidade
    const fi = solveFixedIncome({ bondMaturity: 10, bondCoupon: 8, bondYield: 8, yieldShockBps: 200 });
    expect(fi.basePrice).toBeCloseTo(1000, 1);
    expect(fi.shockedPrice).toBeLessThan(1000);
    expect(fi.convexityGain).toBeGreaterThan(0); // Convexidade sempre joga a favor do título prefixado
    expect(fi.modifiedDuration).toBeGreaterThan(5);

    // Simulador 8: Private Equity — Paper LBO & Ponte dos 3 Motores
    const lbo = solveLbo({ lboEntryMultiple: 8, lboExitMultiple: 8, lboDebtRatio: 0.6, lboEbitdaGrowth: 8 });
    expect(lbo.entryEv).toBeCloseTo(800, 1);
    expect(lbo.entryEquity).toBeCloseTo(320, 1);
    expect(lbo.moic).toBeGreaterThan(2.0);
    expect(lbo.irrPct).toBeGreaterThan(15);
    // Identidade exata da Ponte de Valor dos 3 Motores
    expect(lbo.entryEquity + lbo.ebitdaGrowthBridge + lbo.deleveragingBridge + lbo.multipleBridge).toBeCloseTo(
      lbo.exitEquity,
      1
    );
  });

  it('valida 100% dos arquivos JSON reais em public/content/ sem erros, sliders válidos e zero termos proibidos', () => {
    const bundle = loadDiskContentBundle();
    expect(bundle.departments.length).toBe(18);
    expect(bundle.qualifyingBlocks.length).toBe(38);
    expect(bundle.glossary.length).toBeGreaterThanOrEqual(62);

    const report = validateContentBundle(bundle);
    expect(report.errors).toEqual([]);
    expect(report.valid).toBe(true);

    // Garante que cada bloco tem exatamente 5 assertivas (indices 0..4), todos numeric_solve alcançáveis e >= 18 demonstrações formais
    for (const blk of bundle.qualifyingBlocks) {
      expect(blk.assertions.length).toBe(5);
    }
    let proofCount = 0;
    let numericCount = 0;
    for (const dept of bundle.departments) {
      let deptHasProof = false;
      for (const lesson of dept.lessons) {
        for (const beat of lesson.beats) {
          if (beat.type === 'numeric_solve') {
            numericCount++;
            expect(beat.correctAnswer).toBeGreaterThanOrEqual(beat.minVal);
            expect(beat.correctAnswer).toBeLessThanOrEqual(beat.maxVal);
            const stepsFromMin = Math.round((beat.correctAnswer - beat.minVal) / beat.step);
            const nearestSliderVal = beat.minVal + stepsFromMin * beat.step;
            expect(Math.abs(nearestSliderVal - beat.correctAnswer)).toBeLessThanOrEqual(beat.tolerance + 1e-6);
          }
          if (beat.type === 'proof_builder') {
            proofCount++;
            deptHasProof = true;
            expect(beat.steps.length).toBeGreaterThanOrEqual(2);
            for (const st of beat.steps) {
              expect(st.options.some((o) => o.isCorrect)).toBe(true);
            }
          }
        }
      }
      expect(deptHasProof).toBe(true);
    }
    expect(proofCount).toBeGreaterThanOrEqual(18);
    expect(numericCount).toBeGreaterThanOrEqual(48);

    // Garante que nenhuma menção a "ANPEC" existe nos JSONs
    const serialized = JSON.stringify(bundle);
    expect(serialized.toLowerCase()).not.toContain('anpec');
  });

  it('permite importar novo Departamento (Depto XIX) e bloco de exame via JSON dinamicamente', () => {
    const base = loadDiskContentBundle();
    const newDeptJson = JSON.stringify({
      id: 'd19',
      order: 19,
      code: 'DEPTO XIX',
      shortName: 'Comércio Int.',
      title: 'Comércio Internacional Avançado',
      subtitle: 'Melitz (2003) · Heckscher-Ohlin · Gravidade',
      canonicalBib: 'Feenstra · Melitz (Econometrica, 2003)',
      description: 'Firmas heterogêneas no comércio global e modelos gravitacionais.',
      accentHex: '#0EA5E9',
      secondaryHex: '#0369A1',
      lessons: [
        {
          id: 'd19_l1',
          departmentId: 'd19',
          orderInDepartment: 1,
          title: 'Firmas Heterogêneas (Melitz 2003)',
          subtitle: 'Por que apenas as empresas mais produtivas exportam',
          everydayTheme: 'Custo fixo de abrir escritório no exterior',
          canonicalBook: 'Marc Melitz (Econometrica, 2003)',
          difficulty: 'POS_GRADUACAO',
          xpReward: 120,
          conceptKey: 'melitz_trade',
          guruGreeting: 'Por que apenas 15% das empresas industriais exportam — e elas pagam salários bem maiores?',
          beats: [
            {
              type: 'story_hook',
              id: 'd19_l1_b1',
              guruMessage: 'Custos fixos de exportação selecionam as firmas mais produtivas e elevam a produtividade agregada!',
              quickReplies: ['Entendi o efeito seleção de Melitz!'],
            },
          ],
        },
      ],
    });

    const { nextOverlay } = parseAndApplyImportedJson(newDeptJson, EMPTY_OVERLAY);
    const merged = mergeBaseAndOverlay(base, nextOverlay);
    expect(merged.departments.length).toBe(19);
    expect(validateContentBundle(merged).valid).toBe(true);
  });

  it('aplica regra calibrada (+1 / -1 / 0) nos Exames de Qualificação e SM-2', () => {
    const bundle = loadDiskContentBundle();
    const blk = bundle.qualifyingBlocks[0];
    const choices: Record<number, 'TRUE' | 'FALSE' | 'SKIP'> = {};
    blk.assertions.forEach((a, i) => {
      if (i < 3) choices[a.index] = a.isTrue ? 'TRUE' : 'FALSE';
      else if (i === 3) choices[a.index] = a.isTrue ? 'FALSE' : 'TRUE';
      else choices[a.index] = 'SKIP';
    });
    const ev = evaluateQualifyingBlock(blk, choices);
    expect(ev.flooredScore).toBe(2); // 3 acertos - 1 erro + 0 pular

    const card = reviewSrsCard(
      {
        conceptKey: 'bellman',
        departmentId: 'd6',
        repetitions: 0,
        intervalDays: 0,
        easeFactor: 2.5,
        lastReviewEpochDay: 0,
        nextReviewEpochDay: 0,
        totalAttempts: 0,
        totalCorrect: 0,
      },
      true,
      100
    );
    expect(card.intervalDays).toBe(1);
    expect(card.nextReviewEpochDay).toBe(101);

    const ans = answerGuruQuestion('Bellman', bundle);
    expect(ans.formula).toBeTruthy();
  });

  it('renderiza 100% das fórmulas de todos os 18 departamentos, provas, exames e glossário em KaTeX sem erros', () => {
    const bundle = loadDiskContentBundle();
    const formulas: string[] = [];

    bundle.departments.forEach((d) =>
      d.lessons.forEach((l) =>
        l.beats.forEach((b) => {
          if (b.type === 'theory_reveal' && b.formula) formulas.push(b.formula);
          if (b.type === 'proof_builder') {
            b.steps.forEach((st) => {
              if (st.revealedLine) formulas.push(st.revealedLine);
              if (st.givenExpression) formulas.push(st.givenExpression);
            });
          }
        })
      )
    );
    bundle.qualifyingBlocks.forEach((blk) =>
      blk.assertions.forEach((a) => {
        if (a.formulaNote) formulas.push(a.formulaNote);
      })
    );
    bundle.glossary.forEach((g) => {
      if (g.formula) formulas.push(g.formula);
    });

    expect(formulas.length).toBeGreaterThanOrEqual(100);

    const katexErrors: string[] = [];
    for (const raw of formulas) {
      for (const line of raw.split('\n')) {
        if (isPlainProseOrTableLine(line)) continue;
        for (const seg of splitParallelEquations(line.trim())) {
          const cleaned = seg.replace(/^\d+\.\s+/, '');
          const { expr } = splitFormulaLabel(cleaned);
          const tex = econExprToLatex(expr);
          try {
            const html = katex.renderToString(tex, { throwOnError: true, strict: false });
            expect(html).toContain('katex');
          } catch (err) {
            katexErrors.push(`RAW: ${expr}  ==>  TEX: ${tex}  ==>  ERR: ${String(err)}`);
          }
        }
      }
    }
    expect(katexErrors).toEqual([]);

    // Testa também LaTeX explícito com \frac
    const explicitTex = econExprToLatex('$\\frac{\\partial e(p,u)}{\\partial p_i} = h_i(p,u)$');
    expect(katex.renderToString(explicitTex, { throwOnError: true })).toContain('katex');
  });
});
