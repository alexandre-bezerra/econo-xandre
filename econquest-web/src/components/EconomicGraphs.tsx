import React from 'react';
import { GraphModelType, GraphParams } from '../types/econ';
import {
  bondPriceAtYield,
  isRateAtY,
  lmRateAtY,
  ppfCurveY,
  solveConsumer,
  solveCorporateFinance,
  solveFixedIncome,
  solveIsLm,
  solveLbo,
  solvePhillipsTaylor,
  solvePpf,
  solveSupplyDemand,
} from '../engine/economicModels';

interface Props {
  modelType: GraphModelType;
  params: GraphParams;
  onChange: (next: GraphParams) => void;
  showDiagnostic?: boolean;
  disabled?: boolean;
}

const fmt = (v: number, d = 1) => v.toFixed(d);

function MetricPill({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="flex-1 rounded-2xl border border-slate-200/80 bg-slate-100/70 px-3 py-2 dark:border-slate-700/80 dark:bg-slate-800/70">
      <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{label}</div>
      <div className="text-sm font-extrabold tabular-nums" style={{ color }}>
        {value}
      </div>
    </div>
  );
}

function ParamSlider({
  label,
  value,
  min,
  max,
  step = 0.5,
  disabled,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  disabled?: boolean;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block space-y-1">
      <div className="flex items-center justify-between text-xs font-semibold">
        <span className="text-slate-700 dark:text-slate-200">{label}</span>
        <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{fmt(value, step < 0.1 ? 2 : 1)}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="h-2 w-full cursor-pointer accent-emerald-600"
      />
    </label>
  );
}

export function InteractiveGraphWidget({ modelType, params, onChange, showDiagnostic = true, disabled = false }: Props) {
  const W = 420;
  const H = 230;
  const padL = 36;
  const padB = 26;
  const padT = 14;
  const padR = 14;
  const pw = W - padL - padR;
  const ph = H - padT - padB;

  const renderSvg = () => {
    if (modelType === 'SUPPLY_DEMAND') {
      const r = solveSupplyDemand(params);
      const base = solveSupplyDemand({ demandShift: 0, supplyShift: 0, unitTax: 0, priceCeiling: 0 });
      const x = (q: number) => padL + (Math.min(Math.max(q, 0), 110) / 110) * pw;
      const y = (p: number) => padT + ph - (Math.min(Math.max(p, 0), 125) / 125) * ph;
      const qD0 = Math.min(110, r.aEff);

      return (
        <svg viewBox={`0 0 ${W} ${H}`} className="h-56 w-full select-none">
          {[1, 2, 3, 4].map((i) => (
            <g key={i} stroke="currentColor" strokeOpacity="0.1">
              <line x1={padL + (pw * i) / 4} y1={padT} x2={padL + (pw * i) / 4} y2={padT + ph} />
              <line x1={padL} y1={padT + (ph * i) / 4} x2={padL + pw} y2={padT + (ph * i) / 4} />
            </g>
          ))}
          <line x1={padL} y1={padT} x2={padL} y2={padT + ph} stroke="currentColor" strokeOpacity="0.6" strokeWidth="2" />
          <line x1={padL} y1={padT + ph} x2={padL + pw} y2={padT + ph} stroke="currentColor" strokeOpacity="0.6" strokeWidth="2" />

          {r.tradedQuantity > 0.5 && (
            <>
              <polygon
                points={`${x(0)},${y(r.aEff)} ${x(r.tradedQuantity)},${y(r.buyerPrice)} ${x(0)},${y(r.buyerPrice)}`}
                fill="#16A34A"
                fillOpacity="0.18"
              />
              <polygon
                points={`${x(0)},${y(r.cEff)} ${x(r.tradedQuantity)},${y(r.sellerPrice)} ${x(0)},${y(r.sellerPrice)}`}
                fill="#2563EB"
                fillOpacity="0.18"
              />
              {r.taxRevenue > 0.5 && (
                <rect
                  x={x(0)}
                  y={y(r.buyerPrice)}
                  width={Math.max(0, x(r.tradedQuantity) - x(0))}
                  height={Math.max(0, y(r.sellerPrice) - y(r.buyerPrice))}
                  fill="#F59E0B"
                  fillOpacity="0.28"
                />
              )}
              {r.deadweightLoss > 0.5 && r.eqQuantity > r.tradedQuantity && (
                <polygon
                  points={`${x(r.tradedQuantity)},${y(r.aEff - r.tradedQuantity)} ${x(r.eqQuantity)},${y(r.eqPrice)} ${x(r.tradedQuantity)},${y(r.cEff + 0.8 * r.tradedQuantity)}`}
                  fill="#DC2626"
                  fillOpacity="0.38"
                />
              )}
            </>
          )}

          {/* Curvas base tracejadas */}
          <line x1={x(0)} y1={y(100)} x2={x(100)} y2={y(0)} stroke="#2563EB" strokeOpacity="0.3" strokeDasharray="5 5" strokeWidth="2" />
          <line x1={x(0)} y1={y(10)} x2={x(110)} y2={y(98)} stroke="#DC2626" strokeOpacity="0.3" strokeDasharray="5 5" strokeWidth="2" />

          {/* Curvas ativas */}
          <line x1={x(0)} y1={y(r.aEff)} x2={x(qD0)} y2={y(r.aEff - qD0)} stroke="#2563EB" strokeWidth="3.5" strokeLinecap="round" />
          <line x1={x(0)} y1={y(r.cEff)} x2={x(110)} y2={y(r.cEff + 88)} stroke="#DC2626" strokeWidth="3.5" strokeLinecap="round" />

          {params.priceCeiling > 0 && (
            <line x1={padL} y1={y(params.priceCeiling)} x2={padL + pw} y2={y(params.priceCeiling)} stroke="#7C3AED" strokeDasharray="6 4" strokeWidth="2.5" />
          )}

          <circle cx={x(base.eqQuantity)} cy={y(base.eqPrice)} r="4" fill="#94A3B8" />
          <circle cx={x(r.eqQuantity)} cy={y(r.eqPrice)} r="7" fill="#16A34A" />
          <circle cx={x(r.eqQuantity)} cy={y(r.eqPrice)} r="3" fill="#FFFFFF" />

          <text x={padL + 4} y={padT + 10} fontSize="10" fill="currentColor" opacity="0.7">P (Preço)</text>
          <text x={W - 76} y={H - 6} fontSize="10" fill="currentColor" opacity="0.7">Q (Quant.)</text>
        </svg>
      );
    }

    if (modelType === 'PPF') {
      const r = solvePpf(params);
      const x = (v: number) => padL + (Math.min(Math.max(v, 0), 15) / 15) * pw;
      const y = (v: number) => padT + ph - (Math.min(Math.max(v, 0), 15) / 15) * ph;

      const basePts = Array.from({ length: 36 }, (_, i) => {
        const vx = (10 * i) / 35;
        return `${x(vx)},${y(ppfCurveY(vx, 10, 10))}`;
      }).join(' ');

      const activePts = Array.from({ length: 41 }, (_, i) => {
        const vx = (r.effMaxX * i) / 40;
        return `${x(vx)},${y(ppfCurveY(vx, r.effMaxX, r.effMaxY))}`;
      }).join(' ');

      const ptColor = r.region === 'EFFICIENT' ? '#16A34A' : r.region === 'INEFFICIENT' ? '#F59E0B' : '#DC2626';

      return (
        <svg viewBox={`0 0 ${W} ${H}`} className="h-56 w-full select-none">
          <line x1={padL} y1={padT} x2={padL} y2={padT + ph} stroke="currentColor" strokeOpacity="0.6" strokeWidth="2" />
          <line x1={padL} y1={padT + ph} x2={padL + pw} y2={padT + ph} stroke="currentColor" strokeOpacity="0.6" strokeWidth="2" />
          <polyline points={basePts} fill="none" stroke="#94A3B8" strokeDasharray="5 5" strokeWidth="2" />
          <polygon points={`${x(0)},${y(0)} ${activePts} ${x(r.effMaxX)},${y(0)}`} fill="#0F766E" fillOpacity="0.14" />
          <polyline points={activePts} fill="none" stroke="#0F766E" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx={x(params.ppfPointX)} cy={y(params.ppfPointY)} r="12" fill={ptColor} fillOpacity="0.24" />
          <circle cx={x(params.ppfPointX)} cy={y(params.ppfPointY)} r="6.5" fill={ptColor} />
          <circle cx={x(params.ppfPointX)} cy={y(params.ppfPointY)} r="2.8" fill="#FFFFFF" />
          <text x={padL + 4} y={padT + 10} fontSize="10" fill="currentColor" opacity="0.7">Bem Y (Capital)</text>
          <text x={W - 88} y={H - 6} fontSize="10" fill="currentColor" opacity="0.7">Bem X (Consumo)</text>
        </svg>
      );
    }

    if (modelType === 'CONSUMER_CHOICE') {
      const r = solveConsumer(params);
      const maxA = 22;
      const x = (v: number) => padL + (Math.min(Math.max(v, 0), maxA) / maxA) * pw;
      const y = (v: number) => padT + ph - (Math.min(Math.max(v, 0), maxA) / maxA) * ph;

      const makeCurve = (u: number) => {
        const pts: string[] = [];
        for (let i = 4; i <= 70; i++) {
          const vx = (maxA * i) / 70;
          const vy = (u * u) / Math.max(0.2, vx);
          if (vy <= maxA) pts.push(`${x(vx)},${y(vy)}`);
        }
        return pts.join(' ');
      };

      return (
        <svg viewBox={`0 0 ${W} ${H}`} className="h-56 w-full select-none">
          <line x1={padL} y1={padT} x2={padL} y2={padT + ph} stroke="currentColor" strokeOpacity="0.6" strokeWidth="2" />
          <line x1={padL} y1={padT + ph} x2={padL + pw} y2={padT + ph} stroke="currentColor" strokeOpacity="0.6" strokeWidth="2" />
          <polyline points={makeCurve(r.maxUtility * 0.72)} fill="none" stroke="#7C3AED" strokeOpacity="0.3" strokeWidth="2" />
          <polyline points={makeCurve(r.maxUtility)} fill="none" stroke="#7C3AED" strokeWidth="3.5" strokeLinecap="round" />
          <polyline points={makeCurve(r.maxUtility * 1.28)} fill="none" stroke="#7C3AED" strokeOpacity="0.3" strokeWidth="2" />
          <line x1={x(0)} y1={y(10)} x2={x(10)} y2={y(0)} stroke="#94A3B8" strokeDasharray="5 5" strokeWidth="2" />
          <line x1={x(0)} y1={y(Math.min(maxA, r.maxAffordableY))} x2={x(Math.min(maxA, r.maxAffordableX))} y2={y(0)} stroke="#16A34A" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx={x(r.optimalX)} cy={y(r.optimalY)} r="11" fill="#16A34A" fillOpacity="0.22" />
          <circle cx={x(r.optimalX)} cy={y(r.optimalY)} r="6" fill="#16A34A" />
          <circle cx={x(r.optimalX)} cy={y(r.optimalY)} r="2.5" fill="#FFFFFF" />
          <text x={padL + 4} y={padT + 10} fontSize="10" fill="currentColor" opacity="0.7">Bem Y</text>
          <text x={W - 46} y={H - 6} fontSize="10" fill="currentColor" opacity="0.7">Bem X</text>
        </svg>
      );
    }

    if (modelType === 'IS_LM') {
      const r = solveIsLm(params);
      const base = solveIsLm({ fiscalG: 20, moneySupplyM: 60 });
      const x = (yv: number) => padL + ((Math.min(Math.max(yv, 100), 260) - 100) / 160) * pw;
      const y = (iv: number) => padT + ph - (Math.min(Math.max(iv, 0), 16) / 16) * ph;

      return (
        <svg viewBox={`0 0 ${W} ${H}`} className="h-56 w-full select-none">
          <line x1={padL} y1={padT} x2={padL} y2={padT + ph} stroke="currentColor" strokeOpacity="0.6" strokeWidth="2" />
          <line x1={padL} y1={padT + ph} x2={padL + pw} y2={padT + ph} stroke="currentColor" strokeOpacity="0.6" strokeWidth="2" />
          <line x1={x(100)} y1={y(isRateAtY(100, 20))} x2={x(260)} y2={y(isRateAtY(260, 20))} stroke="#DC2626" strokeOpacity="0.3" strokeDasharray="5 5" strokeWidth="2" />
          <line x1={x(100)} y1={y(lmRateAtY(100, 60))} x2={x(260)} y2={y(lmRateAtY(260, 60))} stroke="#0F766E" strokeOpacity="0.3" strokeDasharray="5 5" strokeWidth="2" />
          <line x1={x(100)} y1={y(isRateAtY(100, params.fiscalG))} x2={x(260)} y2={y(isRateAtY(260, params.fiscalG))} stroke="#DC2626" strokeWidth="3.5" strokeLinecap="round" />
          <line x1={x(100)} y1={y(lmRateAtY(100, params.moneySupplyM))} x2={x(260)} y2={y(lmRateAtY(260, params.moneySupplyM))} stroke="#0F766E" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx={x(base.equilibriumY)} cy={y(base.equilibriumRate)} r="4" fill="#94A3B8" />
          <circle cx={x(r.equilibriumY)} cy={y(r.equilibriumRate)} r="11" fill="#2563EB" fillOpacity="0.22" />
          <circle cx={x(r.equilibriumY)} cy={y(r.equilibriumRate)} r="6" fill="#2563EB" />
          <circle cx={x(r.equilibriumY)} cy={y(r.equilibriumRate)} r="2.5" fill="#FFFFFF" />
          <text x={padL + 4} y={padT + 10} fontSize="10" fill="currentColor" opacity="0.7">i (Juros %)</text>
          <text x={W - 66} y={H - 6} fontSize="10" fill="currentColor" opacity="0.7">Y (PIB Real)</text>
        </svg>
      );
    }

    if (modelType === 'PHILLIPS_TAYLOR') {
      const r = solvePhillipsTaylor(params);
      const x = (gap: number) => padL + ((Math.min(Math.max(gap, -5), 5) + 5) / 10) * pw;
      const y = (pi: number) => padT + ph - (Math.min(Math.max(pi, 0), 14) / 14) * ph;
      const piL = params.expectedInflation + 0.6 * -5 + params.supplyShock;
      const piR = params.expectedInflation + 0.6 * 5 + params.supplyShock;

      return (
        <svg viewBox={`0 0 ${W} ${H}`} className="h-56 w-full select-none">
          <line x1={padL} y1={padT + ph} x2={padL + pw} y2={padT + ph} stroke="currentColor" strokeOpacity="0.6" strokeWidth="2" />
          <line x1={x(0)} y1={padT} x2={x(0)} y2={padT + ph} stroke="#7C3AED" strokeDasharray="6 5" strokeWidth="2" />
          <line x1={padL} y1={y(3)} x2={padL + pw} y2={y(3)} stroke="#16A34A" strokeDasharray="4 4" strokeWidth="1.8" />
          <line x1={x(-5)} y1={y(piL)} x2={x(5)} y2={y(piR)} stroke="#D97706" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx={x(params.outputGap)} cy={y(r.realizedInflation)} r="11" fill="#DC2626" fillOpacity="0.22" />
          <circle cx={x(params.outputGap)} cy={y(r.realizedInflation)} r="6" fill="#DC2626" />
          <circle cx={x(params.outputGap)} cy={y(r.realizedInflation)} r="2.5" fill="#FFFFFF" />
          <text x={padL + 4} y={padT + 10} fontSize="10" fill="currentColor" opacity="0.7">π (Inflação %)</text>
          <text x={W - 88} y={H - 6} fontSize="10" fill="currentColor" opacity="0.7">Hiato Produto (%)</text>
        </svg>
      );
    }

    if (modelType === 'YIELD_CURVE_DURATION') {
      const r = solveFixedIncome(params);
      const minY = 2;
      const maxY = 16;
      const minP = 400;
      const maxP = 1700;
      const x = (yv: number) => padL + ((Math.min(Math.max(yv, minY), maxY) - minY) / (maxY - minY)) * pw;
      const y = (pv: number) => padT + ph - ((Math.min(Math.max(pv, minP), maxP) - minP) / (maxP - minP)) * ph;

      const curvePts: string[] = [];
      for (let i = 0; i <= 40; i++) {
        const yv = minY + (i / 40) * (maxY - minY);
        const pv = bondPriceAtYield(1000, params.bondCoupon, params.bondMaturity, yv);
        curvePts.push(`${x(yv)},${y(pv)}`);
      }
      // Reta tangente da Duration Modificada em y0
      const tanY1 = Math.max(minY, params.bondYield - 4.5);
      const tanY2 = Math.min(maxY, params.bondYield + 4.5);
      const tanP1 = r.basePrice * (1 - r.modifiedDuration * ((tanY1 - params.bondYield) / 100));
      const tanP2 = r.basePrice * (1 - r.modifiedDuration * ((tanY2 - params.bondYield) / 100));

      return (
        <svg viewBox={`0 0 ${W} ${H}`} className="h-56 w-full select-none">
          {[1, 2, 3, 4].map((i) => (
            <g key={i} stroke="currentColor" strokeOpacity="0.08">
              <line x1={padL + (pw * i) / 4} y1={padT} x2={padL + (pw * i) / 4} y2={padT + ph} />
              <line x1={padL} y1={padT + (ph * i) / 4} x2={padL + pw} y2={padT + (ph * i) / 4} />
            </g>
          ))}
          <line x1={padL} y1={padT} x2={padL} y2={padT + ph} stroke="currentColor" strokeOpacity="0.6" strokeWidth="2" />
          <line x1={padL} y1={padT + ph} x2={padL + pw} y2={padT + ph} stroke="currentColor" strokeOpacity="0.6" strokeWidth="2" />
          {/* Reta tangente da Duration */}
          <line x1={x(tanY1)} y1={y(tanP1)} x2={x(tanY2)} y2={y(tanP2)} stroke="#D97706" strokeDasharray="6 4" strokeWidth="2.2" />
          {/* Curva Preço-Yield exata (Convexa) */}
          <polyline points={curvePts.join(' ')} fill="none" stroke="#0284C7" strokeWidth="3.5" strokeLinecap="round" />
          {/* Ganho de convexidade no ponto chocado */}
          {Math.abs(params.yieldShockBps) >= 25 && (
            <line
              x1={x(r.shockedYield)}
              y1={y(r.linearApproxPrice)}
              x2={x(r.shockedYield)}
              y2={y(r.shockedPrice)}
              stroke="#16A34A"
              strokeWidth="4"
              strokeLinecap="round"
            />
          )}
          <circle cx={x(params.bondYield)} cy={y(r.basePrice)} r="4.5" fill="#94A3B8" />
          <circle cx={x(r.shockedYield)} cy={y(r.shockedPrice)} r="10" fill={r.pctPriceChange < 0 ? '#DC2626' : '#16A34A'} fillOpacity="0.22" />
          <circle cx={x(r.shockedYield)} cy={y(r.shockedPrice)} r="5.5" fill={r.pctPriceChange < 0 ? '#DC2626' : '#16A34A'} />
          <circle cx={x(r.shockedYield)} cy={y(r.shockedPrice)} r="2.2" fill="#FFFFFF" />
          <text x={padL + 4} y={padT + 10} fontSize="10" fill="currentColor" opacity="0.7">Preço Título (R$)</text>
          <text x={W - 92} y={H - 6} fontSize="10" fill="currentColor" opacity="0.7">Yield Mercado (%)</text>
        </svg>
      );
    }

    if (modelType === 'LBO_SIMULATOR') {
      const r = solveLbo(params);
      const bars = [
        { label: 'Eq. Entr.', val: r.entryEquity, start: 0, end: r.entryEquity, color: '#475569' },
        { label: '+EBITDA', val: r.ebitdaGrowthBridge, start: r.entryEquity, end: r.entryEquity + r.ebitdaGrowthBridge, color: '#0284C7' },
        {
          label: '+Desalav.',
          val: r.deleveragingBridge,
          start: r.entryEquity + r.ebitdaGrowthBridge,
          end: r.entryEquity + r.ebitdaGrowthBridge + r.deleveragingBridge,
          color: '#16A34A',
        },
        {
          label: '±Múltiplo',
          val: r.multipleBridge,
          start: r.entryEquity + r.ebitdaGrowthBridge + r.deleveragingBridge,
          end: r.exitEquity,
          color: r.multipleBridge >= 0 ? '#7C3AED' : '#DC2626',
        },
        { label: 'Eq. Saída', val: r.exitEquity, start: 0, end: r.exitEquity, color: '#059669' },
      ];
      const maxVal = Math.max(600, ...bars.map((b) => Math.max(b.start, b.end) * 1.15));
      const y = (v: number) => padT + ph - (Math.min(Math.max(v, 0), maxVal) / maxVal) * ph;
      const slotW = pw / bars.length;

      return (
        <svg viewBox={`0 0 ${W} ${H}`} className="h-56 w-full select-none">
          <line x1={padL} y1={padT} x2={padL} y2={padT + ph} stroke="currentColor" strokeOpacity="0.6" strokeWidth="2" />
          <line x1={padL} y1={padT + ph} x2={padL + pw} y2={padT + ph} stroke="currentColor" strokeOpacity="0.6" strokeWidth="2" />
          {bars.map((b, idx) => {
            const top = y(Math.max(b.start, b.end));
            const bot = y(Math.min(b.start, b.end));
            const bh = Math.max(4, bot - top);
            const bx = padL + idx * slotW + 10;
            const bw = slotW - 20;
            return (
              <g key={b.label}>
                <rect x={bx} y={top} width={bw} height={bh} rx="6" fill={b.color} fillOpacity="0.88" />
                <text x={bx + bw / 2} y={Math.max(padT + 10, top - 4)} textAnchor="middle" fontSize="9.5" fontWeight="bold" fill="currentColor">
                  {b.val >= 0 && idx > 0 && idx < 4 ? `+${Math.round(b.val)}` : Math.round(b.val)}
                </text>
                <text x={bx + bw / 2} y={H - 8} textAnchor="middle" fontSize="9.5" fill="currentColor" opacity="0.75">
                  {b.label}
                </text>
              </g>
            );
          })}
          <text x={padL + 4} y={padT + 10} fontSize="10" fill="currentColor" opacity="0.7">Ponte Equity LBO (R$ mi)</text>
        </svg>
      );
    }

    // CORPORATE_FINANCE (WACC em U, Ke MM II, Kd(1-T))
    const r = solveCorporateFinance(params);
    const x = (d: number) => padL + (Math.min(Math.max(d, 0), 0.85) / 0.85) * pw;
    const y = (rate: number) => padT + ph - (Math.min(Math.max(rate, 0), 30) / 30) * ph;

    const kePts: string[] = [];
    const waccPts: string[] = [];
    const kdPts: string[] = [];
    for (let i = 0; i <= 42; i++) {
      const dr = (i / 42) * 0.85;
      const s = solveCorporateFinance({ ...params, debtRatio: dr });
      kePts.push(`${x(dr)},${y(s.costOfEquityKe)}`);
      waccPts.push(`${x(dr)},${y(s.wacc)}`);
      kdPts.push(`${x(dr)},${y(s.afterTaxCostOfDebt)}`);
    }

    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="h-56 w-full select-none">
        <line x1={padL} y1={padT} x2={padL} y2={padT + ph} stroke="currentColor" strokeOpacity="0.6" strokeWidth="2" />
        <line x1={padL} y1={padT + ph} x2={padL + pw} y2={padT + ph} stroke="currentColor" strokeOpacity="0.6" strokeWidth="2" />
        <line x1={x(r.optimalDebtRatio)} y1={padT} x2={x(r.optimalDebtRatio)} y2={padT + ph} stroke="#16A34A" strokeDasharray="5 5" strokeWidth="2" />
        <polyline points={kePts.join(' ')} fill="none" stroke="#DC2626" strokeWidth="2.5" strokeLinecap="round" />
        <polyline points={kdPts.join(' ')} fill="none" stroke="#D97706" strokeWidth="2.5" strokeLinecap="round" />
        <polyline points={waccPts.join(' ')} fill="none" stroke="#0284C7" strokeWidth="4" strokeLinecap="round" />
        <circle cx={x(params.debtRatio)} cy={y(r.wacc)} r="11" fill="#0284C7" fillOpacity="0.22" />
        <circle cx={x(params.debtRatio)} cy={y(r.wacc)} r="6" fill="#0284C7" />
        <circle cx={x(params.debtRatio)} cy={y(r.wacc)} r="2.5" fill="#FFFFFF" />
        <text x={padL + 4} y={padT + 10} fontSize="10" fill="currentColor" opacity="0.7">Custo (% a.a.)</text>
        <text x={W - 92} y={H - 6} fontSize="10" fill="currentColor" opacity="0.7">Alavancagem D/V</text>
      </svg>
    );
  };

  return (
    <div className="space-y-3">
      <div className="rounded-3xl border border-slate-200 bg-white p-3 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        {renderSvg()}
      </div>

      {modelType === 'SUPPLY_DEMAND' && (() => {
        const r = solveSupplyDemand(params);
        return (
          <div className="space-y-2.5">
            <div className="flex gap-2">
              <MetricPill label="P* Equilíbrio" value={`R$ ${fmt(r.eqPrice)}`} color="#16A34A" />
              <MetricPill label="Q Trocada" value={fmt(r.tradedQuantity)} color="#2563EB" />
              <MetricPill label="Peso Morto" value={`R$ ${fmt(r.deadweightLoss, 0)}`} color="#DC2626" />
            </div>
            <ParamSlider label="Deslocamento Demanda (D)" value={params.demandShift} min={-30} max={30} disabled={disabled} onChange={(v) => onChange({ ...params, demandShift: v })} />
            <ParamSlider label="Deslocamento Oferta (S)" value={params.supplyShift} min={-30} max={30} disabled={disabled} onChange={(v) => onChange({ ...params, supplyShift: v })} />
            <ParamSlider label="Imposto Unitário (t)" value={params.unitTax} min={0} max={30} disabled={disabled} onChange={(v) => onChange({ ...params, unitTax: v })} />
            <ParamSlider label="Preço-Teto (0 = livre)" value={params.priceCeiling} min={0} max={80} disabled={disabled} onChange={(v) => onChange({ ...params, priceCeiling: v })} />
            {showDiagnostic && r.isCeilingBinding && (
              <div className="rounded-2xl bg-violet-500/10 px-3.5 py-2 text-xs font-medium text-violet-700 dark:text-violet-300">
                Preço-teto vinculante! Escassez gerada: {fmt(r.shortage)} unidades (Qd &gt; Qs).
              </div>
            )}
          </div>
        );
      })()}

      {modelType === 'PPF' && (() => {
        const r = solvePpf(params);
        return (
          <div className="space-y-2.5">
            <div className="flex gap-2">
              <MetricPill label="Status" value={r.region} color={r.region === 'EFFICIENT' ? '#16A34A' : r.region === 'INEFFICIENT' ? '#D97706' : '#DC2626'} />
              <MetricPill label="TMT |dY/dX|" value={fmt(r.marginalOpportunityCostOfX, 2)} color="#0F766E" />
              <MetricPill label="Tecnologia" value={`${fmt(params.ppfTechScale, 2)}x`} color="#2563EB" />
            </div>
            <ParamSlider label="Fator Tecnológico" value={params.ppfTechScale} min={0.7} max={1.45} step={0.05} disabled={disabled} onChange={(v) => onChange({ ...params, ppfTechScale: v })} />
            <ParamSlider label="Produção de X" value={params.ppfPointX} min={0.5} max={14} step={0.25} disabled={disabled} onChange={(v) => onChange({ ...params, ppfPointX: v })} />
            <ParamSlider label="Produção de Y" value={params.ppfPointY} min={0.5} max={14} step={0.25} disabled={disabled} onChange={(v) => onChange({ ...params, ppfPointY: v })} />
            {showDiagnostic && (
              <div className="rounded-2xl bg-teal-500/10 px-3.5 py-2 text-xs font-medium text-teal-800 dark:text-teal-300">
                {r.regionLabel} · Custo de oportunidade marginal de X = {fmt(r.marginalOpportunityCostOfX, 2)} unid. de Y.
              </div>
            )}
          </div>
        );
      })()}

      {modelType === 'CONSUMER_CHOICE' && (() => {
        const r = solveConsumer(params);
        return (
          <div className="space-y-2.5">
            <div className="flex gap-2">
              <MetricPill label="Ótimo (x*, y*)" value={`(${fmt(r.optimalX)}, ${fmt(r.optimalY)})`} color="#16A34A" />
              <MetricPill label="Utilidade U*" value={fmt(r.maxUtility, 2)} color="#7C3AED" />
              <MetricPill label="TMS = Px/Py" value={fmt(r.mrsAtOptimum, 2)} color="#2563EB" />
            </div>
            <ParamSlider label="Renda (M)" value={params.consumerIncome} min={50} max={200} step={5} disabled={disabled} onChange={(v) => onChange({ ...params, consumerIncome: v })} />
            <ParamSlider label="Preço de X (Px)" value={params.consumerPriceX} min={4} max={20} step={0.5} disabled={disabled} onChange={(v) => onChange({ ...params, consumerPriceX: v })} />
            <ParamSlider label="Preço de Y (Py)" value={params.consumerPriceY} min={4} max={20} step={0.5} disabled={disabled} onChange={(v) => onChange({ ...params, consumerPriceY: v })} />
            {showDiagnostic && (
              <div className="rounded-2xl bg-violet-500/10 px-3.5 py-2 text-xs font-medium text-violet-800 dark:text-violet-300">
                Slutsky em X (vs Px=10): Substituição {fmt(r.substitutionEffectX, 2)} | Renda {fmt(r.incomeEffectX, 2)} | Total {fmt(r.totalEffectX, 2)}.
              </div>
            )}
          </div>
        );
      })()}

      {modelType === 'IS_LM' && (() => {
        const r = solveIsLm(params);
        return (
          <div className="space-y-2.5">
            <div className="flex gap-2">
              <MetricPill label="PIB (Y*)" value={fmt(r.equilibriumY)} color="#2563EB" />
              <MetricPill label="Juros (i*)" value={`${fmt(r.equilibriumRate)}%`} color="#DC2626" />
              <MetricPill label="ΔInvest. Priv." value={fmt(r.crowdingOutDeltaI)} color="#D97706" />
            </div>
            <ParamSlider label="Gastos do Governo G (IS)" value={params.fiscalG} min={5} max={45} step={1} disabled={disabled} onChange={(v) => onChange({ ...params, fiscalG: v })} />
            <ParamSlider label="Oferta Real de Moeda M/P (LM)" value={params.moneySupplyM} min={35} max={90} step={1} disabled={disabled} onChange={(v) => onChange({ ...params, moneySupplyM: v })} />
            {showDiagnostic && (
              <div className="rounded-2xl bg-teal-500/10 px-3.5 py-2 text-xs font-medium text-teal-800 dark:text-teal-300">
                {r.crowdingOutDeltaI < -1
                  ? `Crowding-Out ativo: alta dos juros reduziu o investimento privado em ${fmt(-r.crowdingOutDeltaI)}.`
                  : r.crowdingOutDeltaI > 1
                    ? `Crowding-In: queda dos juros elevou investimento privado em +${fmt(r.crowdingOutDeltaI)}.`
                    : 'Equilíbrio próximo ao cenário base.'}
              </div>
            )}
          </div>
        );
      })()}

      {modelType === 'PHILLIPS_TAYLOR' && (() => {
        const r = solvePhillipsTaylor(params);
        return (
          <div className="space-y-2.5">
            <div className="flex gap-2">
              <MetricPill label="Inflação (π)" value={`${fmt(r.realizedInflation)}%`} color="#D97706" />
              <MetricPill label="Taylor (i)" value={`${fmt(r.taylorNominalRate)}%`} color="#DC2626" />
              <MetricPill label="Juro Real (r)" value={`${fmt(r.exactRealRate)}%`} color="#0F766E" />
            </div>
            <ParamSlider label="Expectativa de Inflação (π^e)" value={params.expectedInflation} min={1} max={9} step={0.25} disabled={disabled} onChange={(v) => onChange({ ...params, expectedInflation: v })} />
            <ParamSlider label="Hiato do Produto (%)" value={params.outputGap} min={-4} max={4} step={0.25} disabled={disabled} onChange={(v) => onChange({ ...params, outputGap: v })} />
            <ParamSlider label="Choque de Oferta / Custo (u_t)" value={params.supplyShock} min={-2} max={4} step={0.25} disabled={disabled} onChange={(v) => onChange({ ...params, supplyShock: v })} />
            {showDiagnostic && (
              <div className="rounded-2xl bg-amber-500/10 px-3.5 py-2 text-xs font-medium text-amber-800 dark:text-amber-300">
                Postura Monetária: {r.stanceLabel} (meta π* = 3,0% | r* = 4,5%).
              </div>
            )}
          </div>
        );
      })()}

      {modelType === 'CORPORATE_FINANCE' && (() => {
        const r = solveCorporateFinance(params);
        return (
          <div className="space-y-2.5">
            <div className="flex gap-2">
              <MetricPill label="WACC" value={`${fmt(r.wacc)}%`} color="#0284C7" />
              <MetricPill label="Valuation (EV)" value={`R$ ${fmt(r.enterpriseValueDcf, 0)}m`} color="#16A34A" />
              <MetricPill label="Ke / β_L" value={`${fmt(r.costOfEquityKe)}% (${fmt(r.leveredBeta, 2)})`} color="#DC2626" />
            </div>
            <ParamSlider label="Alavancagem D/V (0 a 0,85)" value={params.debtRatio} min={0} max={0.85} step={0.02} disabled={disabled} onChange={(v) => onChange({ ...params, debtRatio: v })} />
            <ParamSlider label="Taxa Livre de Risco Rf (%)" value={params.riskFreeRate} min={2} max={14} step={0.5} disabled={disabled} onChange={(v) => onChange({ ...params, riskFreeRate: v })} />
            <ParamSlider label="Beta dos Ativos (β_U)" value={params.assetBeta} min={0.5} max={1.8} step={0.05} disabled={disabled} onChange={(v) => onChange({ ...params, assetBeta: v })} />
            {showDiagnostic && (
              <div className="rounded-2xl bg-sky-500/10 px-3.5 py-2 text-xs font-medium text-sky-800 dark:text-sky-300">
                {r.leverageDiagnosis} (Ótimo Trade-Off: D/V ≈ {fmt(r.optimalDebtRatio * 100, 0)}%, WACC mín. {fmt(r.minWacc)}%).
              </div>
            )}
          </div>
        );
      })()}

      {modelType === 'YIELD_CURVE_DURATION' && (() => {
        const r = solveFixedIncome(params);
        return (
          <div className="space-y-2.5">
            <div className="flex gap-2">
              <MetricPill label="Preço (ΔP%)" value={`R$ ${fmt(r.shockedPrice, 0)} (${r.pctPriceChange >= 0 ? '+' : ''}${fmt(r.pctPriceChange)}%)`} color={r.pctPriceChange < 0 ? '#DC2626' : '#16A34A'} />
              <MetricPill label="Dur. Mod / Conv." value={`${fmt(r.modifiedDuration)}a / ${fmt(r.convexity, 0)}`} color="#0284C7" />
              <MetricPill label="Ganho Convex." value={`+R$ ${fmt(r.convexityGain, 1)}`} color="#7C3AED" />
            </div>
            <ParamSlider label="Maturidade do Título (anos)" value={params.bondMaturity} min={2} max={25} step={1} disabled={disabled} onChange={(v) => onChange({ ...params, bondMaturity: v })} />
            <ParamSlider label="Cupom Anual (%)" value={params.bondCoupon} min={0} max={14} step={0.5} disabled={disabled} onChange={(v) => onChange({ ...params, bondCoupon: v })} />
            <ParamSlider label="Yield Inicial (% a.a.)" value={params.bondYield} min={3} max={14} step={0.5} disabled={disabled} onChange={(v) => onChange({ ...params, bondYield: v })} />
            <ParamSlider label="Choque de Juros Δy (bps · 100bp = 1%)" value={params.yieldShockBps} min={-400} max={500} step={25} disabled={disabled} onChange={(v) => onChange({ ...params, yieldShockBps: v })} />
            {showDiagnostic && (
              <div className="rounded-2xl bg-sky-500/10 px-3.5 py-2 text-xs font-medium text-sky-800 dark:text-sky-300">
                {r.diagnosis}
              </div>
            )}
          </div>
        );
      })()}

      {modelType === 'LBO_SIMULATOR' && (() => {
        const r = solveLbo(params);
        return (
          <div className="space-y-2.5">
            <div className="flex gap-2">
              <MetricPill label="TIR (IRR 5a)" value={`${fmt(r.irrPct)}%`} color={r.irrPct >= 20 ? '#16A34A' : r.irrPct >= 12 ? '#D97706' : '#DC2626'} />
              <MetricPill label="MoIC" value={`${fmt(r.moic, 2)}x`} color="#7C3AED" />
              <MetricPill label="Equity Saída" value={`R$ ${fmt(r.exitEquity, 0)}m`} color="#0284C7" />
            </div>
            <ParamSlider label="Múltiplo Entrada (EV/EBITDA)" value={params.lboEntryMultiple} min={5} max={12} step={0.5} disabled={disabled} onChange={(v) => onChange({ ...params, lboEntryMultiple: v })} />
            <ParamSlider label="Múltiplo Saída (EV/EBITDA)" value={params.lboExitMultiple} min={5} max={13} step={0.5} disabled={disabled} onChange={(v) => onChange({ ...params, lboExitMultiple: v })} />
            <ParamSlider label="Alavancagem Inicial (Dívida/EV)" value={params.lboDebtRatio} min={0.1} max={0.75} step={0.05} disabled={disabled} onChange={(v) => onChange({ ...params, lboDebtRatio: v })} />
            <ParamSlider label="Crescimento EBITDA (% a.a.)" value={params.lboEbitdaGrowth} min={0} max={18} step={1} disabled={disabled} onChange={(v) => onChange({ ...params, lboEbitdaGrowth: v })} />
            {showDiagnostic && (
              <div className="rounded-2xl bg-purple-500/10 px-3.5 py-2 text-xs font-medium text-purple-800 dark:text-purple-300">
                {r.diagnosis} (Entrada: EV R$ {fmt(r.entryEv, 0)}m · Equity R$ {fmt(r.entryEquity, 0)}m · Dívida quitada: R$ {fmt(r.cumDebtPaydown, 0)}m).
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
}
