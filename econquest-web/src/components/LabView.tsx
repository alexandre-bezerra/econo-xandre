import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { DEFAULT_GRAPH_PARAMS, GraphModelType, GraphParams } from '../types/econ';
import { InteractiveGraphWidget } from './EconomicGraphs';
import { MathFormula } from './MathFormula';

const MODEL_META: Record<
  GraphModelType,
  {
    title: string;
    subtitle: string;
    refBook: string;
    equation: string;
    presets: { label: string; note: string; patch: Partial<GraphParams> }[];
  }
> = {
  SUPPLY_DEMAND: {
    title: 'Oferta & Demanda',
    subtitle: 'Equilíbrio, cunha fiscal, controles de preço e Triângulo de Harberger',
    refBook: 'Varian · Mas-Colell (Cap. 10)',
    equation: 'Pd(Q) = (100 + ΔD) − Q  |  Ps(Q) = (10 − ΔS) + 0,8Q  |  DWL ≈ ½·t·ΔQ ∝ t²',
    presets: [
      { label: '☕ Geada no Café', note: 'Quebra de safra desloca S à esquerda: P* sobe e Q* cai.', patch: { supplyShift: -22 } },
      { label: '⛽ Imposto Gasolina', note: 'Imposto t=18 gera arrecadação e Triângulo de Harberger vermelho.', patch: { unitTax: 18 } },
      { label: '🏠 Teto de Aluguel', note: 'Preço-teto vinculante (P=32 < P*=50) gera fila e escassez.', patch: { priceCeiling: 32 } },
    ],
  },
  PPF: {
    title: 'Fronteira (FPP)',
    subtitle: 'Eficiência produtiva, escassez e TMT crescente',
    refBook: 'Varian · Krugman & Obstfeld',
    equation: '(X / Xmax)² + (Y / Ymax)² = 1   |   TMT = |dY / dX|',
    presets: [
      { label: '📉 Recessão Ociosa', note: 'Ponto interno (4, 4) abaixo da fronteira: recursos ociosos.', patch: { ppfTechScale: 1.0, ppfPointX: 4, ppfPointY: 4 } },
      { label: '🚀 Boom Tecnológico', note: 'Progresso técnico (1,35x) empurra a FPP para fora.', patch: { ppfTechScale: 1.35, ppfPointX: 9.5, ppfPointY: 9.5 } },
    ],
  },
  CONSUMER_CHOICE: {
    title: 'Dualidade Consumidor',
    subtitle: 'Indiferença, orçamento, TMS e decomposição de Slutsky',
    refBook: 'Mas-Colell, Whinston & Green (Cap. 3)',
    equation: 'U(x,y) = x^0,5·y^0,5  |  ∂x/∂Px = ∂h/∂Px − x·(∂x/∂M)',
    presets: [
      { label: '🥐 Café Barateou!', note: 'Queda de Px (10 → 5): veja Slutsky separar Substituição + Renda.', patch: { consumerPriceX: 5 } },
      { label: '💼 Promoção (↑Renda)', note: 'Renda sobe para R$ 170: deslocamento paralelo para curva U* maior.', patch: { consumerIncome: 170 } },
    ],
  },
  IS_LM: {
    title: 'IS-LM & Crowding-Out',
    subtitle: 'Política fiscal, monetária e expulsão do investimento privado',
    refBook: 'David Romer · Blanchard',
    equation: 'IS: Y = [A + G − c₁T − bi]/(1−c₁)  |  LM: M/P = kY − hi',
    presets: [
      { label: '🏗️ Pacote Fiscal (↑G)', note: 'IS desloca à direita: PIB sobe, juros sobem e causam Crowding-Out!', patch: { fiscalG: 38, moneySupplyM: 60 } },
      { label: '💵 Estímulo Monetário', note: 'LM desloca à direita: juros caem e estimulam investimento privado!', patch: { fiscalG: 20, moneySupplyM: 84 } },
    ],
  },
  PHILLIPS_TAYLOR: {
    title: 'Woodford · Phillips & Taylor',
    subtitle: 'Expectativas, hiato, Princípio de Taylor e juro real',
    refBook: 'Michael Woodford (Interest and Prices) · Galí',
    equation: 'π = π^e + 0,6·hiato + u_t  |  i = r* + π + 0,5(π−π*) + 0,5·hiato',
    presets: [
      { label: '🛢️ Choque de Custo', note: 'Quebra a Divine Coincidence: inflação dispara mesmo com hiato negativo!', patch: { expectedInflation: 5.5, outputGap: -1.5, supplyShock: 3.0 } },
      { label: '🔥 Superaquecimento', note: 'Hiato +3% e expectativas em 6%: Princípio de Taylor exige juros contracionistas!', patch: { expectedInflation: 6.0, outputGap: 3.0, supplyShock: 0.5 } },
    ],
  },
  CORPORATE_FINANCE: {
    title: 'Finanças · WACC, MM & DCF',
    subtitle: 'Alavancagem, Tax Shield, Trade-Off, Hamada e Valuation',
    refBook: 'Brealey-Myers (Cap. 17–19) · Damodaran · Berk & DeMarzo',
    equation: 'WACC = (E/V)Ke + (D/V)Kd(1−T) | β_L = β_U[1+(1−T)D/E] | EV = FCFF₁/(WACC−g)',
    presets: [
      { label: '🏢 Startup 100% Equity', note: 'D/V = 0%: sem risco de falência, mas desperdiça benefício fiscal.', patch: { debtRatio: 0.0, assetBeta: 1.2 } },
      { label: '⚖️ Ótimo Trade-Off', note: 'D/V ≈ 42%: minimiza WACC e maximiza o Enterprise Value!', patch: { debtRatio: 0.42 } },
      { label: '🚨 Estresse Financeiro', note: 'D/V = 78%: risco de falência dispara Ke e derruba o Valuation!', patch: { debtRatio: 0.78 } },
      { label: '📈 Choque de Juros (Rf)', note: 'Rf = 12%: WACC sobe forte e comprime o valor presente da firma!', patch: { debtRatio: 0.35, riskFreeRate: 12.0 } },
    ],
  },
  YIELD_CURVE_DURATION: {
    title: 'Renda Fixa · Duration & Convex.',
    subtitle: 'Curva Preço-Yield exata vs. tangente de Duration, DV01 e choque SVB',
    refBook: 'Frank Fabozzi · Tuckman & Serrat · Caso SVB (2023)',
    equation: 'ΔP/P ≈ −D_mod·Δy + ½·Convexidade·(Δy)²   |   DV01 = P·D_mod·10⁻⁴',
    presets: [
      { label: '🏦 Choque SVB (+350 bps)', note: 'Título 10a cupom 2% sofrendo choque de +350 bps: perda brutal de ~26% na marcação a mercado!', patch: { bondMaturity: 10, bondCoupon: 2.0, bondYield: 3.0, yieldShockBps: 350 } },
      { label: '🚀 Zero-Cupom 20a (−200 bps)', note: 'Sem cupons, Duration = maturidade (20a) e Convexidade explode — queda de juros dispara o preço!', patch: { bondMaturity: 20, bondCoupon: 0.0, bondYield: 10.0, yieldShockBps: -200 } },
      { label: '🛡️ Título Curto 3a (+300 bps)', note: 'Duration curta (~2,6a) protege o caixa contra altas bruscas da taxa básica.', patch: { bondMaturity: 3, bondCoupon: 9.0, bondYield: 8.0, yieldShockBps: 300 } },
    ],
  },
  LBO_SIMULATOR: {
    title: 'Private Equity · Paper LBO',
    subtitle: 'Os 3 motores de retorno (EBITDA, Desalavancagem e Múltiplo), MoIC e TIR',
    refBook: 'Rosenbaum & Pearl (Cap. 4–5) · Kaplan & Strömberg (2009)',
    equation: 'Equity_5 = (EBITDA_5 × Múltiplo_Saída) − Dív.Líq._5  |  IRR = (MoIC)^(1/5) − 1',
    presets: [
      { label: '🎯 LBO Disciplinado (8x→8x)', note: 'Sem expansão de múltiplo: retorno vem 100% de crescimento de EBITDA + quitação de dívida!', patch: { lboEntryMultiple: 8.0, lboExitMultiple: 8.0, lboDebtRatio: 0.60, lboEbitdaGrowth: 8.0 } },
      { label: '✂️ Plano OBZ (+14% EBITDA)', note: 'Expansão operacional forte empurra a TIR para acima de 30% a.a.!', patch: { lboEntryMultiple: 7.5, lboExitMultiple: 8.5, lboDebtRatio: 0.60, lboEbitdaGrowth: 14.0 } },
      { label: '⚠️ Compressão de Múltiplo', note: 'Comprou caro a 10x e vendeu a 7x em recessão: alavancagem amplifica a queda da TIR!', patch: { lboEntryMultiple: 10.0, lboExitMultiple: 7.0, lboDebtRatio: 0.65, lboEbitdaGrowth: 4.0 } },
    ],
  },
};

export function LabView() {
  const [model, setModel] = useState<GraphModelType>('CORPORATE_FINANCE');
  const [params, setParams] = useState<GraphParams>(DEFAULT_GRAPH_PARAMS);
  const [note, setNote] = useState<string | null>(null);
  const meta = MODEL_META[model];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-xs font-black tracking-wider text-teal-600 dark:text-teal-400">LABORATÓRIO QUANTITATIVO · 8 MODELOS</div>
          <h1 className="text-2xl font-black tracking-tight">{meta.title}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">{meta.subtitle}</p>
        </div>
        <button
          onClick={() => {
            setParams(DEFAULT_GRAPH_PARAMS);
            setNote(null);
          }}
          className="flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800"
          title="Resetar parâmetros"
        >
          <RotateCcw className="h-4 w-4" /> Resetar
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {(Object.keys(MODEL_META) as GraphModelType[]).map((key) => {
          const active = key === model;
          return (
            <button
              key={key}
              onClick={() => {
                setModel(key);
                setParams(DEFAULT_GRAPH_PARAMS);
                setNote(null);
              }}
              className={`rounded-full border px-4 py-2 text-xs font-extrabold transition ${
                active
                  ? 'border-teal-700 bg-teal-700 text-white shadow-xs'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              {MODEL_META[key].title}
            </button>
          );
        })}
      </div>

      {/* Layout 2 colunas no desktop para operar o gráfico e ver presets/teoria lado a lado */}
      <div className="grid gap-6 xl:grid-cols-[1.35fr_1fr] xl:items-start">
        <div className="rounded-3xl border border-slate-200/80 bg-white/90 p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/90">
          <InteractiveGraphWidget
            modelType={model}
            params={params}
            onChange={(next) => {
              setParams(next);
              setNote(null);
            }}
            showDiagnostic
          />
        </div>

        <div className="space-y-4 xl:sticky xl:top-20">
          {/* Presets em 1 toque */}
          <div className="space-y-3 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs font-black tracking-wider text-slate-500 uppercase">Casos Reais em 1 Clique</div>
            <div className="flex flex-wrap gap-2">
              {meta.presets.map((p) => (
                <button
                  key={p.label}
                  onClick={() => {
                    setParams({ ...DEFAULT_GRAPH_PARAMS, ...p.patch });
                    setNote(p.note);
                  }}
                  className="rounded-full border border-violet-500/35 bg-violet-500/10 px-3.5 py-1.5 text-xs font-extrabold text-violet-700 transition hover:bg-violet-500/20 dark:text-violet-300"
                >
                  {p.label}
                </button>
              ))}
            </div>
            {note && (
              <div className="animate-chat-in rounded-2xl bg-violet-500/10 px-4 py-3 text-xs leading-relaxed font-semibold text-violet-900 dark:text-violet-200">
                🦉 Léo: {note}
              </div>
            )}
          </div>

          <div className="space-y-2 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs font-black text-teal-700 dark:text-teal-400">📚 {meta.refBook}</div>
            <div className="overflow-x-auto rounded-2xl bg-slate-100 p-3.5 text-slate-900 dark:bg-slate-800 dark:text-emerald-200">
              <MathFormula formula={meta.equation} display={false} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
