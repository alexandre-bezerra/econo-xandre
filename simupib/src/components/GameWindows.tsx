import React from 'react';
import {
  X,
  Landmark,
  Scale,
  Building2,
  HandCoins,
  TrendingUp,
  MapPin,
  Check,
  Ban,
  AlertTriangle,
  Bus,
  Truck,
  TrainFront,
  Anchor,
  Plane,
} from 'lucide-react';
import { playSimSound } from '../engine/sound';
import {
  issuePublicBond,
  repayPublicBond,
  resolveFundingRequest,
  revalidateAllRoutes,
} from '../engine/simulation';
import { recomputeCivicAndEnvironment } from '../engine/mapGen';
import { GameState } from '../engine/types';

export type WindowId = 'economy' | 'laws' | 'companies' | 'requests' | null;

interface GameWindowsProps {
  activeWindow: WindowId;
  state: GameState;
  onClose: () => void;
  onMutate: () => void;
  onFocusCoords: (x: number, y: number) => void;
  onToast: (msg: string, tone?: 'info' | 'error' | 'success') => void;
}

export const GameWindows: React.FC<GameWindowsProps> = ({
  activeWindow,
  state,
  onClose,
  onMutate,
  onFocusCoords,
  onToast,
}) => {
  if (!activeWindow) return null;

  return (
    <div
      className="glass-window custom-scroll"
      style={{
        position: 'fixed',
        left: 14,
        top: 100,
        width: activeWindow === 'economy' ? 400 : 380,
        maxHeight: 'calc(100vh - 200px)',
        overflowY: 'auto',
        borderRadius: 16,
        padding: 14,
        zIndex: 35,
      }}
    >
      {activeWindow === 'economy' && (
        <EconomyWindow state={state} onClose={onClose} onMutate={onMutate} onToast={onToast} />
      )}
      {activeWindow === 'laws' && (
        <LawsWindow state={state} onClose={onClose} onMutate={onMutate} onToast={onToast} />
      )}
      {activeWindow === 'companies' && (
        <CompaniesWindow
          state={state}
          onClose={onClose}
          onFocusCoords={onFocusCoords}
        />
      )}
      {activeWindow === 'requests' && (
        <RequestsWindow
          state={state}
          onClose={onClose}
          onMutate={onMutate}
          onFocusCoords={onFocusCoords}
          onToast={onToast}
        />
      )}
    </div>
  );
};

const WindowHeader: React.FC<{
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  onClose: () => void;
}> = ({ icon, title, subtitle, onClose }) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 12,
      paddingBottom: 10,
      borderBottom: '1px solid rgba(148,163,184,0.2)',
    }}
  >
    <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
      {icon}
      <div>
        <div style={{ fontSize: 14, fontWeight: 700 }}>{title}</div>
        <div style={{ fontSize: 11, color: '#94a3b8' }}>{subtitle}</div>
      </div>
    </div>
    <button
      onClick={onClose}
      style={{
        background: 'rgba(30,41,59,0.7)',
        border: '1px solid rgba(148,163,184,0.2)',
        color: '#cbd5e1',
        borderRadius: 8,
        padding: 4,
        cursor: 'pointer',
      }}
    >
      <X size={15} />
    </button>
  </div>
);

const SliderRow: React.FC<{
  label: string;
  valueLabel: string;
  hint: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  accent?: string;
  onChange: (val: number) => void;
}> = ({ label, valueLabel, hint, min, max, step = 1, value, accent = '#38bdf8', onChange }) => (
  <div style={{ marginBottom: 10 }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 3 }}>
      <span style={{ fontWeight: 600, color: '#e2e8f0' }}>{label}</span>
      <span className="mono" style={{ fontWeight: 700, color: accent }}>
        {valueLabel}
      </span>
    </div>
    <input
      type="range"
      className="game-slider"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
    />
    <div style={{ fontSize: 10.5, color: '#94a3b8', marginTop: 2 }}>{hint}</div>
  </div>
);

const EconomyWindow: React.FC<{
  state: GameState;
  onClose: () => void;
  onMutate: () => void;
  onToast: (msg: string, tone?: 'info' | 'error' | 'success') => void;
}> = ({ state, onClose, onMutate, onToast }) => {
  const b = state.economy.lastMonthBudget;
  const totalRev =
    b.icmsRevenue +
    b.issRevenue +
    b.fuelTaxRevenue +
    b.fleetTaxRevenue +
    b.iptuRevenue +
    b.tollRevenue +
    b.tariffRevenue +
    b.envFinesRevenue;
  const totalExp =
    b.infraMaintenance +
    b.powerMaintenance +
    b.waterMaintenance +
    b.civicMaintenance +
    b.debtInterest +
    b.subsidiesSpent;
  const net = totalRev - totalExp;

  // Tiny SVG sparkline for GDP history
  const hist = state.economy.history;
  const minGdp = Math.min(...hist.map((h) => h.gdp)) * 0.95;
  const maxGdp = Math.max(...hist.map((h) => h.gdp)) * 1.05;
  const sparkPoints = hist
    .map((h, i) => {
      const x = hist.length > 1 ? (i / (hist.length - 1)) * 340 : 170;
      const y = 44 - ((h.gdp - minGdp) / Math.max(1, maxGdp - minGdp)) * 38;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div>
      <WindowHeader
        icon={<Landmark size={18} color="#38bdf8" />}
        title="Fazenda & Banco Central"
        subtitle="Política Fiscal, Monetária e Orçamento Público"
        onClose={onClose}
      />

      {/* Monetary Policy (Banco Central) */}
      <div
        style={{
          padding: 10,
          borderRadius: 12,
          background: 'rgba(14,165,233,0.1)',
          border: '1px solid rgba(56,189,248,0.28)',
          marginBottom: 12,
        }}
      >
        <div
          style={{
            fontSize: 11,
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
            color: '#38bdf8',
            marginBottom: 8,
          }}
        >
          Política Monetária (Banco Central)
        </div>
        <SliderRow
          label="Taxa Básica de Juros (Selic)"
          valueLabel={`${state.monetary.interestRate.toFixed(1)}% a.a.`}
          hint="Juros baixos estimulam empréstimos de frotas e indústrias, mas elevam a inflação."
          min={2}
          max={24}
          step={0.5}
          value={state.monetary.interestRate}
          accent={state.monetary.interestRate > 13 ? '#fb7185' : '#38bdf8'}
          onChange={(v) => {
            state.monetary.interestRate = v;
            onMutate();
          }}
        />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
          <div>
            <div style={{ fontSize: 10.5, color: '#94a3b8' }}>Dívida Pública</div>
            <div className="mono" style={{ fontSize: 13, fontWeight: 700, color: '#fbbf24' }}>
              R$ {Math.round(state.economy.publicDebt).toLocaleString('pt-BR')}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              className="hud-btn"
              onClick={() => {
                issuePublicBond(state, 50000);
                playSimSound('cash', 0.22);
                onMutate();
                onToast('Títulos públicos emitidos: +R$ 50.000 no Tesouro.', 'info');
              }}
            >
              +R$ 50k Títulos
            </button>
            <button
              className="hud-btn"
              onClick={() => {
                const ok = repayPublicBond(state, 25000);
                if (!ok) onToast('Caixa insuficiente ou sem dívida para amortizar.', 'error');
                else {
                  playSimSound('cash', 0.22);
                  onMutate();
                  onToast('Dívida pública amortizada!', 'success');
                }
              }}
            >
              Amortizar
            </button>
          </div>
        </div>
      </div>

      {/* Fiscal Policy (Tributos) */}
      <div style={{ marginBottom: 12 }}>
        <div
          style={{
            fontSize: 11,
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
            color: '#94a3b8',
            marginBottom: 8,
          }}
        >
          Política Fiscal (Tributação & Subsídios)
        </div>
        <SliderRow
          label="ICMS (Cargas & Indústria)"
          valueLabel={`${state.fiscal.icmsCargoTax}%`}
          hint="Incide sobre frete de caminhões/trens cargueiros e produção industrial."
          min={0}
          max={35}
          value={state.fiscal.icmsCargoTax}
          onChange={(v) => {
            state.fiscal.icmsCargoTax = v;
            onMutate();
          }}
        />
        <SliderRow
          label="ISS (Passagens Coletivas)"
          valueLabel={`${state.fiscal.issPassengerTax}%`}
          hint="Tributa bilhetes de ônibus e trens de passageiros."
          min={0}
          max={30}
          value={state.fiscal.issPassengerTax}
          onChange={(v) => {
            state.fiscal.issPassengerTax = v;
            onMutate();
          }}
        />
        <SliderRow
          label="CIDE (Combustível)"
          valueLabel={`${state.fiscal.fuelTax}%`}
          hint="Encarece operação rodoviária; pressiona inflação de fretes."
          min={0}
          max={50}
          value={state.fiscal.fuelTax}
          accent="#fbbf24"
          onChange={(v) => {
            state.fiscal.fuelTax = v;
            onMutate();
          }}
        />
        <SliderRow
          label="IPVA (Imposto sobre Frotas)"
          valueLabel={`${state.fiscal.fleetTax}%`}
          hint="Cobrado mensalmente sobre o valor dos veículos das empresas privadas."
          min={0}
          max={15}
          value={state.fiscal.fleetTax}
          onChange={(v) => {
            state.fiscal.fleetTax = v;
            onMutate();
          }}
        />
        <SliderRow
          label="IPTU (Imposto Urbano)"
          valueLabel={`${state.fiscal.iptuPropertyTax}%`}
          hint="Alta arrecadação estável, mas IPTU excessivo reduz felicidade e migração."
          min={0}
          max={25}
          value={state.fiscal.iptuPropertyTax}
          onChange={(v) => {
            state.fiscal.iptuPropertyTax = v;
            onMutate();
          }}
        />
        <SliderRow
          label="Tarifa Aduaneira (Importação Exterior)"
          valueLabel={`${state.fiscal.importTariff}%`}
          hint="Tributa cargas importadas pela Fronteira Exterior; protege indústria local mas encarece oferta."
          min={0}
          max={45}
          value={state.fiscal.importTariff}
          accent="#34d399"
          onChange={(v) => {
            state.fiscal.importTariff = v;
            onMutate();
          }}
        />
      </div>

      {/* Budget Summary & GDP Trend */}
      <div
        style={{
          padding: 10,
          borderRadius: 12,
          background: 'rgba(30,41,59,0.65)',
          border: '1px solid rgba(148,163,184,0.16)',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 8,
          }}
        >
          <span style={{ fontSize: 11.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5 }}>
            <TrendingUp size={13} color="#34d399" /> Evolução do PIB & Balanço Mensal
          </span>
          <span
            className="mono"
            style={{ fontSize: 11.5, fontWeight: 700, color: net >= 0 ? '#34d399' : '#fb7185' }}
          >
            {net >= 0 ? '+' : ''}R$ {Math.round(net).toLocaleString('pt-BR')}/mês
          </span>
        </div>

        <svg width="100%" height="50" viewBox="0 0 340 50" style={{ display: 'block', marginBottom: 8 }}>
          <polyline
            fill="none"
            stroke="#34d399"
            strokeWidth="2.2"
            strokeLinejoin="round"
            points={sparkPoints}
          />
        </svg>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4, fontSize: 11 }}>
          <BudgetLine label="ICMS + ISS" value={b.icmsRevenue + b.issRevenue} pos />
          <BudgetLine label="Combust. + IPVA" value={b.fuelTaxRevenue + b.fleetTaxRevenue} pos />
          <BudgetLine label="IPTU + Pedágios" value={b.iptuRevenue + b.tollRevenue} pos />
          <BudgetLine label="Alfândega + IBAMA" value={b.tariffRevenue + b.envFinesRevenue} pos />
          <BudgetLine
            label="Infra/Luz/Água"
            value={-(b.infraMaintenance + b.powerMaintenance + b.waterMaintenance)}
          />
          <BudgetLine
            label="Segur./Juros/Sub."
            value={-(b.civicMaintenance + b.debtInterest + b.subsidiesSpent)}
          />
        </div>
      </div>
    </div>
  );
};

const BudgetLine: React.FC<{ label: string; value: number; pos?: boolean }> = ({
  label,
  value,
  pos,
}) => {
  const rounded = Math.round(value) || 0;
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 4px' }}>
      <span style={{ color: '#94a3b8' }}>{label}</span>
      <span className="mono" style={{ color: pos ? '#4ade80' : '#fca5a5', fontWeight: 600 }}>
        {rounded > 0 ? '+' : ''}
        {rounded.toLocaleString('pt-BR')}
      </span>
    </div>
  );
};

const LawsWindow: React.FC<{
  state: GameState;
  onClose: () => void;
  onMutate: () => void;
  onToast: (msg: string, tone?: 'info' | 'error' | 'success') => void;
}> = ({ state, onClose, onMutate, onToast }) => {
  const applyLawChange = (msg: string) => {
    playSimSound('gavel', 0.22);
    revalidateAllRoutes(state);
    onMutate();
    onToast(msg, 'info');
  };

  return (
    <div>
      <WindowHeader
        icon={<Scale size={18} color="#fbbf24" />}
        title="Leis de Trânsito & Regulação"
        subtitle="Regras que alteram rotas, custos e decisões das transportadoras"
        onClose={onClose}
      />

      {/* Speed limit */}
      <div style={{ marginBottom: 14 }}>
        <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 6 }}>
          Limite de Velocidade Rodoviário
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6 }}>
          {([60, 80, 110] as const).map((spd) => (
            <button
              key={spd}
              className={`hud-btn ${state.laws.speedLimit === spd ? 'active' : ''}`}
              onClick={() => {
                state.laws.speedLimit = spd;
                applyLawChange(`Limite de velocidade ajustado para ${spd} km/h.`);
              }}
            >
              {spd} km/h
            </button>
          ))}
        </div>
        <div style={{ fontSize: 10.5, color: '#94a3b8', marginTop: 4 }}>
          110 km/h acelera entregas privadas (+22%), mas eleva o desgaste/manutenção das estradas (+15%).
        </div>
      </div>

      {/* Toll fee */}
      <SliderRow
        label="Tarifa das Praças de Pedágio"
        valueLabel={`R$ ${state.laws.tollFee}`}
        hint="Pedágios caros arrecadam mais, mas transportadoras IA podem desviar rotas!"
        min={0}
        max={40}
        step={2}
        value={state.laws.tollFee}
        accent="#fbbf24"
        onChange={(v) => {
          state.laws.tollFee = v;
          revalidateAllRoutes(state);
          onMutate();
        }}
      />

      {/* Toggle laws */}
      <LawToggle
        title="Restrição de Caminhões em Vias Urbanas"
        description="Desvia caminhões pesados para fora das ruas das cidades (+5 bem-estar urbano; incentiva anéis rodoviários e ferrovias)."
        checked={state.laws.urbanTruckBan}
        onToggle={() => {
          state.laws.urbanTruckBan = !state.laws.urbanTruckBan;
          applyLawChange(
            state.laws.urbanTruckBan
              ? 'Lei aprovada: caminhões serão desviados de vias urbanas!'
              : 'Restrição urbana de caminhões revogada.'
          );
        }}
      />

      <LawToggle
        title="Teto Tarifário de Transporte Coletivo"
        description="Limita o preço da passagem de ônibus/trem: aumenta passageiros e felicidade, mas reduz margem das empresas."
        checked={state.laws.fareCapEnabled}
        onToggle={() => {
          state.laws.fareCapEnabled = !state.laws.fareCapEnabled;
          applyLawChange(
            state.laws.fareCapEnabled
              ? `Teto tarifário ativado (máx. R$ ${state.laws.fareCapAmount}).`
              : 'Teto tarifário removido (tarifas livres).'
          );
        }}
      />

      {state.laws.fareCapEnabled && (
        <div style={{ paddingLeft: 10, marginTop: -4, marginBottom: 10 }}>
          <SliderRow
            label="Valor Máximo da Passagem"
            valueLabel={`R$ ${state.laws.fareCapAmount}`}
            hint="Se muito baixo, empresas privadas deixam de abrir novas linhas de ônibus."
            min={6}
            max={24}
            value={state.laws.fareCapAmount}
            onChange={(v) => {
              state.laws.fareCapAmount = v;
              onMutate();
            }}
          />
        </div>
      )}

      <LawToggle
        title="Lei de Incentivo Ferroviário & Verde"
        description="Corta impostos sobre trens pela metade (-50% ICMS/ISS/IPVA ferroviário) e aplica sobretaxa ambiental de +15% no diesel rodoviário."
        checked={state.laws.greenRailIncentive}
        onToggle={() => {
          state.laws.greenRailIncentive = !state.laws.greenRailIncentive;
          applyLawChange(
            state.laws.greenRailIncentive
              ? 'Incentivo Ferroviário Verde promulgado!'
              : 'Incentivo Ferroviário Verde revogado.'
          );
        }}
      />

      {/* Public Safety Budget & IBAMA Environmental Enforcement */}
      <div
        style={{
          marginTop: 12,
          paddingTop: 10,
          borderTop: '1px solid rgba(148,163,184,0.2)',
        }}
      >
        <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6, color: '#93c5fd' }}>
          Orçamento de Segurança Pública (Polícia & Bombeiros)
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6, marginBottom: 10 }}>
          {(
            [
              { lvl: 1 as const, label: 'Básico (-25%)' },
              { lvl: 2 as const, label: 'Padrão' },
              { lvl: 3 as const, label: 'Reforçado (+35%)' },
            ]
          ).map((opt) => (
            <button
              key={opt.lvl}
              className={`hud-btn ${state.laws.policeBudgetLevel === opt.lvl ? 'active' : ''}`}
              style={{ fontSize: 11 }}
              onClick={() => {
                state.laws.policeBudgetLevel = opt.lvl;
                recomputeCivicAndEnvironment(state);
                onMutate();
                onToast(`Orçamento de segurança ajustado para: ${opt.label}.`, 'info');
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6, color: '#6ee7b7' }}>
          Rigor da Fiscalização Ambiental (IBAMA)
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6 }}>
          {(
            [
              { val: 'low' as const, label: 'Flexível' },
              { val: 'medium' as const, label: 'Moderado' },
              { val: 'high' as const, label: 'Rigoroso' },
            ]
          ).map((opt) => (
            <button
              key={opt.val}
              className={`hud-btn ${state.laws.ibamaRigor === opt.val ? 'active' : ''}`}
              style={{ fontSize: 11 }}
              onClick={() => {
                state.laws.ibamaRigor = opt.val;
                recomputeCivicAndEnvironment(state);
                onMutate();
                onToast(`Fiscalização do IBAMA ajustada para: ${opt.label}.`, 'info');
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <div style={{ fontSize: 10.5, color: '#94a3b8', marginTop: 4 }}>
          IBAMA rigoroso reduz fortemente a poluição e eleva arrecadação de multas ambientais sobre poluidores (-6% ritmo em indústrias pesadas).
        </div>
      </div>
    </div>
  );
};

const LawToggle: React.FC<{
  title: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
}> = ({ title, description, checked, onToggle }) => (
  <div
    onClick={onToggle}
    style={{
      padding: 10,
      borderRadius: 12,
      marginBottom: 8,
      cursor: 'pointer',
      background: checked ? 'rgba(14,165,233,0.16)' : 'rgba(30,41,59,0.55)',
      border: `1px solid ${checked ? '#38bdf8' : 'rgba(148,163,184,0.18)'}`,
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      gap: 10,
      transition: 'all 0.14s ease',
    }}
  >
    <div>
      <div style={{ fontSize: 12, fontWeight: 700, color: '#f8fafc', marginBottom: 2 }}>{title}</div>
      <div style={{ fontSize: 10.5, color: '#94a3b8', lineHeight: 1.35 }}>{description}</div>
    </div>
    <div
      style={{
        minWidth: 36,
        height: 20,
        borderRadius: 999,
        background: checked ? '#38bdf8' : '#475569',
        position: 'relative',
        marginTop: 2,
      }}
    >
      <div
        style={{
          width: 14,
          height: 14,
          borderRadius: '50%',
          background: '#fff',
          position: 'absolute',
          top: 3,
          left: checked ? 19 : 3,
          transition: 'left 0.14s ease',
        }}
      />
    </div>
  </div>
);

const CompaniesWindow: React.FC<{
  state: GameState;
  onClose: () => void;
  onFocusCoords: (x: number, y: number) => void;
}> = ({ state, onClose, onFocusCoords }) => {
  return (
    <div>
      <WindowHeader
        icon={<Building2 size={18} color="#34d399" />}
        title="Empresas Privadas (Agentes IA)"
        subtitle="Frotas e rotas operadas autonomamente conforme sua economia"
        onClose={onClose}
      />

      <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
        {state.companies.map((c) => {
          const fleet = state.vehicles.filter((v) => v.companyId === c.id);
          const routes = state.routes.filter((r) => r.companyId === c.id && r.active);
          const icon =
            c.specialty === 'air' ? (
              <Plane size={15} color={c.color} />
            ) : c.specialty === 'rail' ? (
              <TrainFront size={15} color={c.color} />
            ) : c.specialty === 'water' ? (
              <Anchor size={15} color={c.color} />
            ) : c.specialty === 'bus' ? (
              <Bus size={15} color={c.color} />
            ) : (
              <Truck size={15} color={c.color} />
            );

          return (
            <div
              key={c.id}
              style={{
                padding: 10,
                borderRadius: 12,
                background: 'rgba(30,41,59,0.62)',
                border: `1px solid ${c.bankrupt ? 'rgba(248,113,113,0.4)' : 'rgba(148,163,184,0.18)'}`,
                opacity: c.bankrupt ? 0.6 : 1,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  {icon}
                  <span style={{ fontSize: 12.5, fontWeight: 700 }}>{c.name}</span>
                  {c.isMicro && (
                    <span
                      style={{
                        fontSize: 9.5,
                        padding: '1px 6px',
                        borderRadius: 999,
                        background: 'rgba(192,132,252,0.2)',
                        color: '#e9d5ff',
                        fontWeight: 700,
                      }}
                    >
                      MICRO
                    </span>
                  )}
                </div>
                {fleet.length > 0 && (
                  <button
                    className="hud-btn"
                    style={{ padding: '3px 7px', fontSize: 10.5 }}
                    onClick={() => onFocusCoords(Math.round(fleet[0].x), Math.round(fleet[0].y))}
                  >
                    <MapPin size={11} /> Ver Frota
                  </button>
                )}
              </div>

              <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 6 }}>{c.statusNote}</div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 5, fontSize: 11 }}>
                <div>
                  <div style={{ fontSize: 9.5, color: '#64748b' }}>Caixa</div>
                  <div className="mono" style={{ fontWeight: 700, color: c.cash >= 0 ? '#4ade80' : '#fb7185' }}>
                    R$ {Math.round(c.cash).toLocaleString('pt-BR')}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 9.5, color: '#64748b' }}>Dívida</div>
                  <div className="mono" style={{ fontWeight: 600, color: '#fbbf24' }}>
                    R$ {Math.round(c.debt).toLocaleString('pt-BR')}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 9.5, color: '#64748b' }}>Frota / Linhas</div>
                  <div className="mono" style={{ fontWeight: 700, color: '#e2e8f0' }}>
                    {fleet.length} veíc. · {routes.length} lin.
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const RequestsWindow: React.FC<{
  state: GameState;
  onClose: () => void;
  onMutate: () => void;
  onFocusCoords: (x: number, y: number) => void;
  onToast: (msg: string, tone?: 'info' | 'error' | 'success') => void;
}> = ({ state, onClose, onMutate, onFocusCoords, onToast }) => {
  return (
    <div>
      <WindowHeader
        icon={<HandCoins size={18} color="#c084fc" />}
        title="Eventos Públicos & Demandas"
        subtitle="Crises de energia/água, obras emergenciais, turismo e propostas privadas"
        onClose={onClose}
      />

      {state.activeCrises.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 10 }}>
          {state.activeCrises.map((cr) => (
            <div
              key={cr.id}
              style={{
                padding: '7px 10px',
                borderRadius: 10,
                fontSize: 11.5,
                fontWeight: 600,
                display: 'flex',
                justifyContent: 'space-between',
                background:
                  cr.kind === 'tourism_boom'
                    ? 'rgba(16,185,129,0.16)'
                    : 'rgba(239,68,68,0.18)',
                border:
                  cr.kind === 'tourism_boom'
                    ? '1px solid rgba(52,211,153,0.4)'
                    : '1px solid rgba(248,113,113,0.45)',
                color: cr.kind === 'tourism_boom' ? '#a7f3d0' : '#fecaca',
              }}
            >
              <span>{cr.label}</span>
              <span className="mono">{cr.daysLeft}d</span>
            </div>
          ))}
        </div>
      )}

      {state.requests.length === 0 ? (
        <div
          style={{
            padding: 18,
            textAlign: 'center',
            color: '#94a3b8',
            fontSize: 12,
            borderRadius: 12,
            background: 'rgba(30,41,59,0.45)',
          }}
        >
          Nenhum evento ou demanda pendente no momento. Crises sazonais de energia/água, obras de
          infraestrutura, feiras de turismo e propostas do setor privado surgirão de forma equilibrada.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {state.requests.map((req) => (
            <div
              key={req.id}
              style={{
                padding: 11,
                borderRadius: 12,
                background: 'rgba(30,41,59,0.72)',
                border:
                  req.severity === 'crisis'
                    ? '1px solid rgba(251,113,133,0.55)'
                    : req.severity === 'opportunity'
                    ? '1px solid rgba(52,211,153,0.4)'
                    : '1px solid rgba(192,132,252,0.35)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <span style={{ fontSize: 12.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5 }}>
                  {req.severity === 'crisis' && <AlertTriangle size={14} color="#fb7185" />}
                  {req.title}
                </span>
                <span className="mono" style={{ fontSize: 10, color: '#94a3b8' }}>
                  {req.expiresInDays}d
                </span>
              </div>
              <div style={{ fontSize: 10.5, color: '#94a3b8', marginBottom: 4 }}>{req.applicantName}</div>
              <div style={{ fontSize: 11.5, color: '#cbd5e1', lineHeight: 1.4, marginBottom: 6 }}>
                {req.description}
              </div>
              <div
                style={{
                  fontSize: 11,
                  color: '#34d399',
                  background: 'rgba(16,185,129,0.1)',
                  padding: '5px 8px',
                  borderRadius: 8,
                  marginBottom: req.rejectImpact ? 5 : 8,
                }}
              >
                {req.expectedImpact}
              </div>
              {req.rejectImpact && (
                <div
                  style={{
                    fontSize: 10.5,
                    color: '#fca5a5',
                    background: 'rgba(239,68,68,0.1)',
                    padding: '4px 8px',
                    borderRadius: 8,
                    marginBottom: 8,
                  }}
                >
                  Se recusar: {req.rejectImpact}
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                <div className="mono" style={{ fontSize: 13, fontWeight: 700, color: '#fbbf24' }}>
                  R$ {req.amount.toLocaleString('pt-BR')}
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  {req.targetX !== undefined && req.targetY !== undefined && (
                    <button
                      className="hud-btn"
                      onClick={() => onFocusCoords(req.targetX!, req.targetY!)}
                    >
                      <MapPin size={12} /> Local
                    </button>
                  )}
                  <button
                    className="hud-btn"
                    style={{ borderColor: 'rgba(248,113,113,0.4)', color: '#fca5a5' }}
                    onClick={() => {
                      playSimSound('gavel', 0.2);
                      const res = resolveFundingRequest(state, req.id, false);
                      onMutate();
                      onToast(res.message, 'info');
                    }}
                  >
                    <Ban size={12} /> {req.rejectLabel ?? 'Recusar'}
                  </button>
                  <button
                    className="hud-btn active"
                    style={{
                      background: 'rgba(16,185,129,0.28)',
                      borderColor: '#34d399',
                      color: '#ecfdf5',
                    }}
                    onClick={() => {
                      playSimSound('gavel', 0.24);
                      const res = resolveFundingRequest(state, req.id, true);
                      onMutate();
                      onToast(res.message, res.ok ? 'success' : 'error');
                    }}
                  >
                    <Check size={12} /> {req.approveLabel ?? 'Aprovar'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
