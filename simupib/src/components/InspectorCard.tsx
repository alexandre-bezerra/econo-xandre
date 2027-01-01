import React from 'react';
import {
  X,
  MapPin,
  Bus,
  Truck,
  TrainFront,
  Building2,
  Factory,
  Landmark,
  Zap,
  Globe,
  Droplets,
  Shield,
  Flame,
  Trees,
  Anchor,
  Plane,
} from 'lucide-react';
import {
  CARGO_META,
  CIVIC_META,
  INDUSTRY_META,
  POWER_PLANT_META,
  VEHICLE_SPECS,
} from '../engine/constants';
import { CargoType, GameState, SelectionTarget } from '../engine/types';

interface InspectorCardProps {
  state: GameState;
  selection: SelectionTarget;
  onClose: () => void;
  onFocusCoords: (x: number, y: number) => void;
}

export const InspectorCard: React.FC<InspectorCardProps> = ({
  state,
  selection,
  onClose,
  onFocusCoords,
}) => {
  if (!selection) return null;

  let title = '';
  let subtitle = '';
  let icon: React.ReactNode = <MapPin size={16} color="#38bdf8" />;
  let body: React.ReactNode = null;

  if (selection.kind === 'city') {
    const city = state.cities.find((c) => c.id === selection.id);
    if (!city) return null;
    title = city.name;
    subtitle = 'Município';
    icon = <Landmark size={16} color={city.color} />;

    const cityStations = state.stations.filter((s) => s.cityId === city.id);
    body = (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
          <StatPill label="População" value={city.population.toLocaleString('pt-BR')} />
          <StatPill
            label="Migração/mês"
            value={`${city.migrationNet >= 0 ? '+' : ''}${city.migrationNet}`}
            color={city.migrationNet >= 0 ? '#34d399' : '#fb7185'}
          />
          <StatPill
            label="Bem-Estar"
            value={`${Math.round(city.happiness)}%`}
            color={city.happiness >= 65 ? '#34d399' : '#fbbf24'}
          />
          <StatPill
            label="Desemprego"
            value={`${(city.unemployment * 100).toFixed(1)}%`}
            color={city.unemployment <= 0.08 ? '#34d399' : '#fb7185'}
          />
        </div>
        <ProgressBar label="Abastecimento de Alimentos" value={city.foodSupplied} color="#4ade80" />
        <ProgressBar label="Abastecimento de Bens" value={city.goodsSupplied} color="#c084fc" />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
          <StatPill
            label="Criminalidade"
            value={`${city.crimeRate}%`}
            color={city.crimeRate <= 25 ? '#34d399' : city.crimeRate <= 45 ? '#fbbf24' : '#fb7185'}
          />
          <StatPill
            label="Poluição"
            value={`${city.pollution}%`}
            color={city.pollution <= 25 ? '#34d399' : city.pollution <= 45 ? '#fbbf24' : '#fb7185'}
          />
        </div>
        <div style={{ fontSize: 10.5, color: '#94a3b8', lineHeight: 1.55 }}>
          Luz: <strong style={{ color: city.powered ? '#facc15' : '#fb7185' }}>{city.powered ? 'OK ⚡' : 'Falta'}</strong> ·
          Água: <strong style={{ color: city.watered ? '#38bdf8' : '#fb7185' }}>{city.watered ? 'OK 💧' : 'Falta'}</strong> ·
          Esgoto: <strong style={{ color: city.sewageTreated ? '#c084fc' : '#fb7185' }}>{city.sewageTreated ? 'ETE' : 'Sem ETE'}</strong>
          <br />
          Polícia: <strong style={{ color: city.policeCovered ? '#60a5fa' : '#fb7185' }}>{city.policeCovered ? 'Coberta' : 'Sem DP'}</strong> ·
          Bombeiros: <strong style={{ color: city.fireCovered ? '#f87171' : '#fbbf24' }}>{city.fireCovered ? 'OK' : 'Sem Cob.'}</strong> ·
          IBAMA: <strong style={{ color: city.ibamaCovered ? '#34d399' : '#94a3b8' }}>{city.ibamaCovered ? 'Ativo' : '—'}</strong>
        </div>
      </div>
    );
  } else if (selection.kind === 'industry') {
    const ind = state.industries.find((i) => i.id === selection.id);
    if (!ind) return null;
    const meta = INDUSTRY_META[ind.type];
    title = ind.name;
    subtitle = `${meta.label}${ind.subsidized ? ' · Subsidiada' : ''}`;
    icon = <Factory size={16} color={meta.accent} />;

    const linkedStations = state.stations.filter((s) => s.linkedIndustryIds.includes(ind.id));

    body = (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', fontSize: 11 }}>
          {ind.consumes && (
            <span
              style={{
                padding: '3px 8px',
                borderRadius: 999,
                background: 'rgba(248,113,113,0.16)',
                border: '1px solid rgba(248,113,113,0.35)',
                color: '#fecaca',
              }}
            >
              Consome: {CARGO_META[ind.consumes].label}
            </span>
          )}
          {ind.produces && (
            <span
              style={{
                padding: '3px 8px',
                borderRadius: 999,
                background: 'rgba(74,222,128,0.16)',
                border: '1px solid rgba(74,222,128,0.35)',
                color: '#bbf7d0',
              }}
            >
              Produz: {CARGO_META[ind.produces].label}
            </span>
          )}
        </div>

        {ind.consumes && (
          <ProgressBar
            label={`Estoque Insumo (${Math.round(ind.inputStock)}/${ind.maxStock})`}
            value={(ind.inputStock / ind.maxStock) * 100}
            color={CARGO_META[ind.consumes].color}
          />
        )}
        {ind.produces && (
          <ProgressBar
            label={`Pátio de Saída (${Math.round(ind.outputStock)}/${ind.maxStock})`}
            value={(ind.outputStock / ind.maxStock) * 100}
            color={CARGO_META[ind.produces].color}
          />
        )}
        <div style={{ fontSize: 11, color: '#94a3b8' }}>
          Energia:{' '}
          <strong style={{ color: ind.powered ? '#facc15' : '#fb7185' }}>
            {ind.powered ? 'OK ⚡' : 'Falta luz ⚠'}
          </strong>{' '}
          · Água:{' '}
          <strong style={{ color: ind.watered ? '#38bdf8' : '#fbbf24' }}>
            {ind.watered ? 'OK 💧' : 'Sem rede'}
          </strong>
        </div>
        <div style={{ fontSize: 11, color: '#94a3b8' }}>
          Estações de carga no raio:{' '}
          <strong style={{ color: linkedStations.length > 0 ? '#34d399' : '#fbbf24' }}>
            {linkedStations.length > 0
              ? `${linkedStations.length} conectada(s)`
              : 'Nenhuma — construa Terminal de Carga ou Estação de Trem perto!'}
          </strong>
        </div>
      </div>
    );
  } else if (selection.kind === 'station') {
    const st = state.stations.find((s) => s.id === selection.id);
    if (!st) return null;
    title = st.name;
    subtitle =
      st.type === 'bus_terminal'
        ? 'Terminal Rodoviário Público'
        : st.type === 'freight_terminal'
        ? 'Terminal Rodoviário de Cargas'
        : st.type === 'river_port'
        ? 'Porto Fluvial Público (Balsas & Navios)'
        : st.type === 'airport'
        ? 'Aeroporto Regional Público (Voos Comerciais)'
        : 'Estação Ferroviária Mista';
    icon =
      st.type === 'train_station' ? (
        <TrainFront size={16} color="#10b981" />
      ) : st.type === 'airport' ? (
        <Plane size={16} color="#818cf8" />
      ) : st.type === 'river_port' ? (
        <Anchor size={16} color="#06b6d4" />
      ) : st.type === 'bus_terminal' ? (
        <Bus size={16} color="#38bdf8" />
      ) : (
        <Truck size={16} color="#f59e0b" />
      );

    const waitingEntries = (Object.keys(st.waiting) as CargoType[]).filter(
      (k) => st.waiting[k] >= 0.5
    );
    const activeRoutes = state.routes.filter(
      (r) => r.active && (r.fromStationId === st.id || r.toStationId === st.id)
    );

    body = (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ fontSize: 11, color: '#94a3b8' }}>
          Linhas privadas ativas aqui:{' '}
          <strong style={{ color: activeRoutes.length > 0 ? '#34d399' : '#fbbf24' }}>
            {activeRoutes.length}
          </strong>
        </div>
        <div style={{ fontSize: 11, fontWeight: 600, color: '#cbd5e1' }}>Aguardando embarque:</div>
        {waitingEntries.length === 0 ? (
          <div style={{ fontSize: 11, color: '#64748b' }}>Nenhuma fila no momento.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {waitingEntries.map((k) => (
              <div
                key={k}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 11,
                  padding: '3px 7px',
                  borderRadius: 6,
                  background: 'rgba(30,41,59,0.75)',
                }}
              >
                <span style={{ color: CARGO_META[k].color, fontWeight: 600 }}>
                  {CARGO_META[k].label}
                </span>
                <span className="mono">
                  {Math.round(st.waiting[k])} {CARGO_META[k].unit}
                </span>
              </div>
            ))}
          </div>
        )}
        {st.linkedIndustryIds.length > 0 && (
          <div style={{ fontSize: 11, color: '#94a3b8' }}>
            Atende {st.linkedIndustryIds.length} unidade(s) produtiva(s) no entorno.
          </div>
        )}
      </div>
    );
  } else if (selection.kind === 'vehicle') {
    const v = state.vehicles.find((x) => x.id === selection.id);
    if (!v) return null;
    const comp = state.companies.find((c) => c.id === v.companyId);
    const route = state.routes.find((r) => r.id === v.routeId);
    const spec = VEHICLE_SPECS[v.kind];

    title = v.modelName;
    subtitle = `${comp?.name ?? 'Empresa Privada'} · ${spec.label}`;
    icon =
      spec.mode === 'air' ? (
        <Plane size={16} color={comp?.color ?? '#818cf8'} />
      ) : spec.mode === 'rail' ? (
        <TrainFront size={16} color={comp?.color ?? '#10b981'} />
      ) : spec.mode === 'water' ? (
        <Anchor size={16} color={comp?.color ?? '#06b6d4'} />
      ) : v.kind === 'bus' ? (
        <Bus size={16} color={comp?.color ?? '#38bdf8'} />
      ) : (
        <Truck size={16} color={comp?.color ?? '#f97316'} />
      );

    body = (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ fontSize: 11, color: '#cbd5e1' }}>
          Linha: <strong>{route?.name ?? '—'}</strong>
        </div>
        <ProgressBar
          label={`Lotação (${CARGO_META[v.cargo].label}: ${Math.round(v.load)}/${v.capacity})`}
          value={(v.load / v.capacity) * 100}
          color={CARGO_META[v.cargo].color}
        />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
          <StatPill
            label="Velocidade"
            value={`${Math.round(v.speed * (v.kind === 'airplane' ? 140 : 34))} km/h`}
          />
          <StatPill
            label="Lucro Acum."
            value={`R$ ${Math.round(v.totalProfit).toLocaleString('pt-BR')}`}
            color={v.totalProfit >= 0 ? '#34d399' : '#fb7185'}
          />
        </div>
        <button
          className="hud-btn"
          style={{ width: '100%' }}
          onClick={() => onFocusCoords(Math.round(v.x), Math.round(v.y))}
        >
          <MapPin size={13} /> Centralizar Câmera no Veículo
        </button>
      </div>
    );
  } else if (selection.kind === 'power_plant') {
    const pp = state.powerPlants.find((p) => p.id === selection.id);
    if (!pp) return null;
    const meta = POWER_PLANT_META[pp.kind];
    title = pp.name;
    subtitle = meta.clean ? 'Geração Limpa Renovável' : 'Geração Termelétrica';
    icon = <Zap size={16} color="#facc15" />;
    body = (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
          <StatPill label="Capacidade" value={`${pp.capacityMW} MW`} color="#facc15" />
          <StatPill label="Manutenção" value={`R$ ${pp.monthlyCost}/mês`} color="#fca5a5" />
          <StatPill
            label="Rede Total"
            value={`${state.power.totalDemandMW}/${state.power.totalCapacityMW} MW`}
            color={state.power.blackoutRisk ? '#fb7185' : '#34d399'}
          />
          <StatPill label="Cobertura" value={`${state.power.coveragePct}%`} color="#38bdf8" />
        </div>
        <div style={{ fontSize: 11, color: '#94a3b8' }}>
          Use a ferramenta <strong style={{ color: '#facc15' }}>Rede Elét. (P)</strong> para arrastar
          torres desta usina até cidades, indústrias e ferrovias eletrificadas.
        </div>
      </div>
    );
  } else if (selection.kind === 'water_plant') {
    const wp = state.waterPlants.find((p) => p.id === selection.id);
    if (!wp) return null;
    title = wp.name;
    subtitle = wp.nearRiver ? 'Captação Fluvial & Tratamento (ETA)' : 'Reservatório & Poço Artesiano';
    icon = <Droplets size={16} color="#38bdf8" />;
    body = (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
          <StatPill label="Tratamento" value={`${wp.capacityML} ML/dia`} color="#38bdf8" />
          <StatPill label="Custo Mensal" value={`R$ ${wp.monthlyCost}/mês`} color="#fca5a5" />
          <StatPill
            label="Rede Hídrica"
            value={`${state.water.totalDemandML}/${state.water.totalCapacityML} ML`}
            color={state.water.shortageRisk ? '#fb7185' : '#34d399'}
          />
          <StatPill label="Cobertura" value={`${state.water.coveragePct}%`} color="#38bdf8" />
        </div>
        <div style={{ fontSize: 11, color: '#94a3b8' }}>
          Use <strong style={{ color: '#38bdf8' }}>Rede Água (G)</strong> para arrastar adutoras até
          cidades e indústrias. Ative a camada <strong>Água</strong> para visualizar toda a tubulação!
        </div>
      </div>
    );
  } else if (selection.kind === 'civic') {
    const fac = state.civicFacilities.find((f) => f.id === selection.id);
    if (!fac) return null;
    const meta = CIVIC_META[fac.kind];
    title = fac.name;
    subtitle = meta.label;
    icon =
      fac.kind === 'police' ? (
        <Shield size={16} color={meta.color} />
      ) : fac.kind === 'fire_station' ? (
        <Flame size={16} color={meta.color} />
      ) : fac.kind === 'ibama' ? (
        <Trees size={16} color={meta.color} />
      ) : (
        <Droplets size={16} color={meta.color} />
      );
    body = (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
          <StatPill label="Raio de Ação" value={`${fac.radius} tiles`} color={meta.color} />
          <StatPill label="Custo Mensal" value={`R$ ${fac.monthlyCost}/mês`} color="#fca5a5" />
          <StatPill label="Crime Médio" value={`${state.environment.avgCrime}%`} />
          <StatPill label="Poluição Média" value={`${state.environment.avgPollution}%`} />
        </div>
        <div style={{ fontSize: 11, color: '#94a3b8', lineHeight: 1.4 }}>{meta.description}</div>
      </div>
    );
  } else if (selection.kind === 'border') {
    const ext = state.external;
    title = 'Fronteira Internacional (Exterior)';
    subtitle = 'Ponte Rodoviária & Ferroviária de Comércio e Turismo';
    icon = <Globe size={16} color="#fbbf24" />;
    body = (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
          <StatPill
            label="Exportações/mês"
            value={`R$ ${ext.lastMonthExports.toLocaleString('pt-BR')}`}
            color="#4ade80"
          />
          <StatPill
            label="Importações/mês"
            value={`R$ ${ext.lastMonthImports.toLocaleString('pt-BR')}`}
            color="#fb923c"
          />
          <StatPill
            label="Balança Comercial"
            value={`${ext.tradeBalance >= 0 ? '+' : ''}R$ ${ext.tradeBalance.toLocaleString('pt-BR')}`}
            color={ext.tradeBalance >= 0 ? '#34d399' : '#fb7185'}
          />
          <StatPill
            label="Tarifa Aduaneira"
            value={`${state.fiscal.importTariff}%`}
            color="#fbbf24"
          />
          <StatPill label="Turistas/mês" value={`${ext.lastMonthTourists}`} color="#38bdf8" />
          <StatPill
            label="Imigração Líq."
            value={`${ext.monthlyNetImmigration >= 0 ? '+' : ''}${ext.monthlyNetImmigration}`}
            color={ext.monthlyNetImmigration >= 0 ? '#34d399' : '#fb7185'}
          />
        </div>
        <div style={{ fontSize: 11, color: '#94a3b8', lineHeight: 1.4 }}>
          Conecte rodovias e ferrovias até esta fronteira para ativar exportação de cargas,
          importação de bens, turismo internacional e fluxo migratório!
        </div>
      </div>
    );
  } else if (selection.kind === 'tile') {
    const t = state.tiles[selection.y]?.[selection.x];
    if (!t) return null;
    title = `Terreno (${t.x}, ${t.y})`;
    subtitle =
      t.terrain === 'water'
        ? 'Rio / Água (aceita pontes)'
        : t.terrain === 'forest'
        ? 'Floresta'
        : t.elevation >= 2
        ? 'Colina / Planalto'
        : 'Planície';
    icon = <Building2 size={16} color="#94a3b8" />;
    body = (
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
        <StatPill label="Altitude" value={`Nível ${t.elevation}`} />
        <StatPill label="Valor Imob." value={`${t.landValue}/100`} />
        <StatPill
          label="Via"
          value={
            t.isTunnel
              ? t.tunnelMode === 'rail'
                ? 'Túnel Ferroviário'
                : 'Túnel Rodoviário'
              : t.airportPart !== 'none'
              ? 'Aeroporto'
              : t.road === 'highway'
              ? 'Rodovia'
              : t.road === 'toll'
              ? 'Pedágio'
              : t.road === 'street'
              ? 'Estrada'
              : t.rail === 'rail'
              ? 'Ferrovia'
              : 'Sem via'
          }
        />
        <StatPill label="Fluxo" value={t.trafficLoad.toFixed(1)} />
      </div>
    );
  }

  return (
    <div
      className="glass-window"
      style={{
        position: 'fixed',
        right: 14,
        top: 66,
        width: 288,
        borderRadius: 14,
        padding: 12,
        zIndex: 30,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 10,
          paddingBottom: 8,
          borderBottom: '1px solid rgba(148,163,184,0.18)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {icon}
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, lineHeight: 1.2 }}>{title}</div>
            <div style={{ fontSize: 11, color: '#94a3b8' }}>{subtitle}</div>
          </div>
        </div>
        <button
          onClick={onClose}
          style={{
            background: 'transparent',
            border: 'none',
            color: '#94a3b8',
            cursor: 'pointer',
            padding: 4,
          }}
        >
          <X size={15} />
        </button>
      </div>
      {body}
    </div>
  );
};

const StatPill: React.FC<{ label: string; value: string; color?: string }> = ({
  label,
  value,
  color = '#f8fafc',
}) => (
  <div
    style={{
      background: 'rgba(30,41,59,0.7)',
      border: '1px solid rgba(148,163,184,0.14)',
      borderRadius: 8,
      padding: '5px 8px',
    }}
  >
    <div style={{ fontSize: 10, color: '#94a3b8' }}>{label}</div>
    <div className="mono" style={{ fontSize: 12, fontWeight: 700, color }}>
      {value}
    </div>
  </div>
);

const ProgressBar: React.FC<{ label: string; value: number; color: string }> = ({
  label,
  value,
  color,
}) => (
  <div>
    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 3 }}>
      <span style={{ color: '#cbd5e1' }}>{label}</span>
      <span className="mono" style={{ color: '#94a3b8' }}>
        {Math.round(Math.max(0, Math.min(100, value)))}%
      </span>
    </div>
    <div
      style={{
        height: 6,
        borderRadius: 999,
        background: 'rgba(30,41,59,0.9)',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          width: `${Math.max(0, Math.min(100, value))}%`,
          height: '100%',
          background: color,
          borderRadius: 999,
          transition: 'width 0.25s ease',
        }}
      />
    </div>
  </div>
);
