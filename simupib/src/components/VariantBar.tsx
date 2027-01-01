import React from 'react';
import {
  BRIDGE_VARIANTS,
  BUS_STATION_VARIANTS,
  FREIGHT_STATION_VARIANTS,
  POWER_PLANT_META,
  RAIL_VARIANTS,
  ROAD_VARIANTS,
  TRAIN_STATION_VARIANTS,
  TUNNEL_VARIANTS,
} from '../engine/constants';
import { playSimSound } from '../engine/sound';
import {
  BuildVariantSelection,
  BusStationStyleId,
  FreightStationStyleId,
  PowerPlantKind,
  RailStyleId,
  ToolId,
  TrainStationStyleId,
  TunnelStyleId,
} from '../engine/types';

interface VariantBarProps {
  activeTool: ToolId;
  variants: BuildVariantSelection;
  onChange: (next: BuildVariantSelection) => void;
}

interface PillItem {
  id: string;
  label: string;
  price: string;
  desc: string;
  active: boolean;
  onClick: () => void;
}

export const VariantBar: React.FC<VariantBarProps> = ({ activeTool, variants, onChange }) => {
  const select = (partial: Partial<BuildVariantSelection>) => {
    playSimSound('click', 0.14, 60);
    onChange({ ...variants, ...partial });
  };

  let primaryLabel = '';
  let primaryItems: PillItem[] = [];
  let secondaryLabel = '';
  let secondaryItems: PillItem[] = [];

  if (activeTool === 'street') {
    primaryLabel = 'Tipo de Estrada';
    primaryItems = (['dirt', 'cobble', 'city_road'] as const).map((id) => {
      const m = ROAD_VARIANTS[id];
      return {
        id,
        label: m.label,
        price: `R$ ${m.cost}`,
        desc: m.desc,
        active: variants.street === id,
        onClick: () => select({ street: id }),
      };
    });
    secondaryLabel = 'Ponte sobre Rio';
    secondaryItems = (['road_wood', 'road_brick', 'road_concrete', 'road_truss'] as const).map((id) => {
      const m = BRIDGE_VARIANTS[id];
      return {
        id,
        label: m.label,
        price: `+R$ ${m.surcharge}`,
        desc: m.desc,
        active: variants.roadBridge === id,
        onClick: () => select({ roadBridge: id }),
      };
    });
  } else if (activeTool === 'highway') {
    primaryLabel = 'Tipo de Rodovia';
    primaryItems = (['highway', 'concrete'] as const).map((id) => {
      const m = ROAD_VARIANTS[id];
      return {
        id,
        label: m.label,
        price: `R$ ${m.cost}`,
        desc: m.desc,
        active: variants.highway === id,
        onClick: () => select({ highway: id }),
      };
    });
    secondaryLabel = 'Ponte sobre Rio';
    secondaryItems = (['road_wood', 'road_brick', 'road_concrete', 'road_truss'] as const).map((id) => {
      const m = BRIDGE_VARIANTS[id];
      return {
        id,
        label: m.label,
        price: `+R$ ${m.surcharge}`,
        desc: m.desc,
        active: variants.roadBridge === id,
        onClick: () => select({ roadBridge: id }),
      };
    });
  } else if (activeTool === 'rail') {
    primaryLabel = 'Tipo de Trilho';
    primaryItems = (['wood', 'concrete', 'high_speed'] as RailStyleId[]).map((id) => {
      const m = RAIL_VARIANTS[id];
      return {
        id,
        label: m.label,
        price: `R$ ${m.cost}`,
        desc: m.desc,
        active: variants.rail === id,
        onClick: () => select({ rail: id }),
      };
    });
    secondaryLabel = 'Ponte Ferroviária';
    secondaryItems = (['rail_brick', 'rail_steel', 'rail_hs'] as const).map((id) => {
      const m = BRIDGE_VARIANTS[id];
      return {
        id,
        label: m.label,
        price: `+R$ ${m.surcharge}`,
        desc: m.desc,
        active: variants.railBridge === id,
        onClick: () => select({ railBridge: id }),
      };
    });
  } else if (activeTool === 'tunnel') {
    primaryLabel = 'Tipo de Túnel (Rodoviário & Ferroviário)';
    primaryItems = (
      ['road_stone', 'road_brick', 'road_concrete', 'rail_stone', 'rail_concrete'] as TunnelStyleId[]
    ).map((id) => {
      const m = TUNNEL_VARIANTS[id];
      return {
        id,
        label: m.label,
        price: `R$ ${m.cost}`,
        desc: m.desc,
        active: variants.tunnel === id,
        onClick: () => select({ tunnel: id }),
      };
    });
  } else if (activeTool === 'bus_terminal') {
    primaryLabel = 'Estilo de Rodoviária';
    primaryItems = (['old', 'standard', 'modern'] as BusStationStyleId[]).map((id) => {
      const m = BUS_STATION_VARIANTS[id];
      return {
        id,
        label: m.label,
        price: `R$ ${m.cost.toLocaleString('pt-BR')}`,
        desc: m.desc,
        active: variants.bus_terminal === id,
        onClick: () => select({ bus_terminal: id }),
      };
    });
  } else if (activeTool === 'freight_terminal') {
    primaryLabel = 'Estilo de Terminal de Carga';
    primaryItems = (['small', 'standard', 'large'] as FreightStationStyleId[]).map((id) => {
      const m = FREIGHT_STATION_VARIANTS[id];
      return {
        id,
        label: m.label,
        price: `R$ ${m.cost.toLocaleString('pt-BR')}`,
        desc: m.desc,
        active: variants.freight_terminal === id,
        onClick: () => select({ freight_terminal: id }),
      };
    });
  } else if (activeTool === 'train_station') {
    primaryLabel = 'Estilo de Estação Ferroviária';
    primaryItems = (['wood', 'classic', 'modern'] as TrainStationStyleId[]).map((id) => {
      const m = TRAIN_STATION_VARIANTS[id];
      return {
        id,
        label: m.label,
        price: `R$ ${m.cost.toLocaleString('pt-BR')}`,
        desc: m.desc,
        active: variants.train_station === id,
        onClick: () => select({ train_station: id }),
      };
    });
  } else if (activeTool === 'power_plant') {
    primaryLabel = 'Tipo de Usina Geradora';
    primaryItems = (['coal', 'gas', 'wind', 'solar'] as PowerPlantKind[]).map((id) => {
      const m = POWER_PLANT_META[id];
      return {
        id,
        label: m.short,
        price: `R$ ${(m.buildCost / 1000).toFixed(1)}k`,
        desc: m.desc,
        active: variants.power_plant === id,
        onClick: () => select({ power_plant: id }),
      };
    });
  } else {
    return null;
  }

  return (
    <div
      className="glass-panel"
      style={{
        padding: '6px 10px',
        borderRadius: 14,
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        maxWidth: '92vw',
        borderColor: 'rgba(56, 189, 248, 0.32)',
      }}
    >
      <VariantGroup label={primaryLabel} items={primaryItems} accent="#38bdf8" />
      {secondaryItems.length > 0 && (
        <>
          <div style={{ width: 1, height: 28, background: 'rgba(148,163,184,0.22)' }} />
          <VariantGroup label={secondaryLabel} items={secondaryItems} accent="#fbbf24" />
        </>
      )}
    </div>
  );
};

const VariantGroup: React.FC<{ label: string; items: PillItem[]; accent: string }> = ({
  label,
  items,
  accent,
}) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
    <span
      style={{
        fontSize: 10,
        fontWeight: 800,
        textTransform: 'uppercase',
        letterSpacing: '0.05em',
        color: accent,
        marginRight: 2,
      }}
    >
      {label}:
    </span>
    {items.map((item) => (
      <button
        key={item.id}
        onClick={item.onClick}
        title={item.desc}
        style={{
          display: 'inline-flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          padding: '4px 8px',
          borderRadius: 8,
          cursor: 'pointer',
          border: `1px solid ${item.active ? accent : 'rgba(148,163,184,0.22)'}`,
          background: item.active ? 'rgba(14,165,233,0.22)' : 'rgba(15,23,42,0.72)',
          color: item.active ? '#f8fafc' : '#cbd5e1',
          transition: 'all 0.12s ease',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 11, fontWeight: 700, lineHeight: 1.1 }}>{item.label}</span>
          <span className="mono" style={{ fontSize: 9.5, color: item.active ? '#fde047' : '#94a3b8' }}>
            {item.price}
          </span>
        </div>
        <span style={{ fontSize: 9.5, color: '#94a3b8', lineHeight: 1.15 }}>{item.desc}</span>
      </button>
    ))}
  </div>
);
