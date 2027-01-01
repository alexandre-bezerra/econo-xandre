import React from 'react';
import {
  FolderOpen,
  Globe2,
  Mountain,
  Play,
  Shuffle,
  Sparkles,
  X,
} from 'lucide-react';
import { ERA_META, getEraFromYear } from '../engine/constants';
import { MapConfig } from '../engine/types';

interface StartMenuModalProps {
  config: MapConfig;
  canResume: boolean;
  onChangeConfig: (next: MapConfig) => void;
  onStartNewGame: (cfg: MapConfig) => void;
  onTriggerLoadSave: () => void;
  onResume?: () => void;
}

const MAP_SIZES: Array<{ size: MapConfig['mapSize']; label: string; tag: string }> = [
  { size: 40, label: '40×40', tag: 'Compacto' },
  { size: 52, label: '52×52', tag: 'Padrão' },
  { size: 68, label: '68×68', tag: 'Grande' },
  { size: 84, label: '84×84', tag: 'Enorme' },
];

const START_YEARS = [1960, 1980, 2000, 2015];

const TREASURY_PRESETS = [
  { val: 100000, label: 'R$ 100k', tag: 'Austero' },
  { val: 165000, label: 'R$ 165k', tag: 'Padrão' },
  { val: 300000, label: 'R$ 300k', tag: 'Farto' },
];

export const StartMenuModal: React.FC<StartMenuModalProps> = ({
  config,
  canResume,
  onChangeConfig,
  onStartNewGame,
  onTriggerLoadSave,
  onResume,
}) => {
  const era = ERA_META[getEraFromYear(config.startYear)];

  const patch = (partial: Partial<MapConfig>) => onChangeConfig({ ...config, ...partial });

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(2, 6, 23, 0.66)',
        backdropFilter: 'blur(7px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        zIndex: 80,
      }}
    >
      <div
        className="glass-window custom-scroll"
        style={{
          width: '100%',
          maxWidth: 680,
          maxHeight: '92vh',
          overflowY: 'auto',
          borderRadius: 20,
          padding: 22,
          border: '1px solid rgba(56, 189, 248, 0.35)',
          boxShadow: '0 24px 64px rgba(2, 6, 23, 0.78)',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 16,
            paddingBottom: 12,
            borderBottom: '1px solid rgba(148,163,184,0.2)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                background: 'linear-gradient(135deg, #0ea5e9, #10b981)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 900,
                fontSize: 20,
                color: '#020617',
              }}
            >
              S
            </div>
            <div>
              <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: '-0.02em' }}>
                Simu<span style={{ color: '#38bdf8' }}>PIB</span>{' '}
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    padding: '2px 7px',
                    borderRadius: 999,
                    background: 'rgba(14,165,233,0.18)',
                    border: '1px solid rgba(56,189,248,0.4)',
                    color: '#7dd3fc',
                    verticalAlign: 'middle',
                    marginLeft: 4,
                  }}
                >
                  pak128.Britain HD
                </span>
              </div>
              <div style={{ fontSize: 12, color: '#94a3b8' }}>
                Configure seu território personalizado ou carregue um mandato salvo
              </div>
            </div>
          </div>

          {canResume && onResume && (
            <button
              className="hud-btn"
              onClick={onResume}
              title="Voltar para a partida em andamento"
            >
              <X size={15} /> Voltar
            </button>
          )}
        </div>

        {/* 2-Column Configuration Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: 14,
            marginBottom: 16,
          }}
        >
          {/* Left Column: Geography & Map */}
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.58)',
              border: '1px solid rgba(148,163,184,0.16)',
              borderRadius: 14,
              padding: 13,
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div
              style={{
                fontSize: 11,
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.07em',
                color: '#38bdf8',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Globe2 size={13} /> Geografia & Território
            </div>

            {/* Map Size */}
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 5 }}>Tamanho do Mapa</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 5 }}>
                {MAP_SIZES.map((opt) => (
                  <button
                    key={opt.size}
                    className={`hud-btn ${config.mapSize === opt.size ? 'active' : ''}`}
                    style={{
                      flexDirection: 'column',
                      padding: '6px 4px',
                      gap: 1,
                    }}
                    onClick={() => patch({ mapSize: opt.size })}
                  >
                    <span className="mono" style={{ fontSize: 11.5, fontWeight: 700 }}>
                      {opt.label}
                    </span>
                    <span style={{ fontSize: 9.5, color: '#94a3b8' }}>{opt.tag}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Number of Cities */}
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 12,
                  marginBottom: 4,
                }}
              >
                <span style={{ fontWeight: 600 }}>Número de Cidades</span>
                <span className="mono" style={{ fontWeight: 700, color: '#38bdf8' }}>
                  {config.cityCount} municípios
                </span>
              </div>
              <input
                type="range"
                className="game-slider"
                min={3}
                max={10}
                step={1}
                value={config.cityCount}
                onChange={(e) => patch({ cityCount: Number(e.target.value) })}
              />
            </div>

            {/* Relief */}
            <div>
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  marginBottom: 5,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <Mountain size={13} color="#fbbf24" /> Relevo do Terreno
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 5 }}>
                {(
                  [
                    { id: 'flat', label: 'Planície' },
                    { id: 'hills', label: 'Colinas' },
                    { id: 'mountainous', label: 'Montanhoso' },
                  ] as const
                ).map((rel) => (
                  <button
                    key={rel.id}
                    className={`hud-btn ${config.terrainRelief === rel.id ? 'active' : ''}`}
                    style={{ fontSize: 11.5 }}
                    onClick={() => patch({ terrainRelief: rel.id })}
                  >
                    {rel.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Industry Density */}
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 5 }}>
                Cadeias Industriais
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 5 }}>
                {(
                  [
                    { id: 'low', label: 'Baixa' },
                    { id: 'medium', label: 'Média' },
                    { id: 'high', label: 'Alta' },
                  ] as const
                ).map((den) => (
                  <button
                    key={den.id}
                    className={`hud-btn ${config.industryDensity === den.id ? 'active' : ''}`}
                    style={{ fontSize: 11.5 }}
                    onClick={() => patch({ industryDensity: den.id })}
                  >
                    {den.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Era, Economy & Seed */}
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.58)',
              border: '1px solid rgba(148,163,184,0.16)',
              borderRadius: 14,
              padding: 13,
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div
              style={{
                fontSize: 11,
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.07em',
                color: '#34d399',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Sparkles size={13} /> Era Histórica & Governo
            </div>

            {/* Starting Year */}
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 12,
                  marginBottom: 5,
                }}
              >
                <span style={{ fontWeight: 600 }}>Ano Inicial</span>
                <span className="mono" style={{ fontWeight: 700, color: '#fde047' }}>
                  {config.startYear} · {era.label}
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 5, marginBottom: 6 }}>
                {START_YEARS.map((yr) => (
                  <button
                    key={yr}
                    className={`hud-btn ${config.startYear === yr ? 'active' : ''}`}
                    style={{ fontSize: 11 }}
                    onClick={() => patch({ startYear: yr })}
                  >
                    {yr}
                  </button>
                ))}
              </div>
              <input
                type="range"
                className="game-slider"
                min={1960}
                max={2022}
                step={1}
                value={config.startYear}
                onChange={(e) => patch({ startYear: Number(e.target.value) })}
              />
            </div>

            {/* Starting Treasury */}
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 5 }}>
                Tesouro Público Inicial
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 5 }}>
                {TREASURY_PRESETS.map((tr) => (
                  <button
                    key={tr.val}
                    className={`hud-btn ${config.startingTreasury === tr.val ? 'active' : ''}`}
                    style={{ flexDirection: 'column', padding: '5px 4px', gap: 1 }}
                    onClick={() => patch({ startingTreasury: tr.val })}
                  >
                    <span className="mono" style={{ fontSize: 11.5, fontWeight: 700 }}>
                      {tr.label}
                    </span>
                    <span style={{ fontSize: 9.5, color: '#94a3b8' }}>{tr.tag}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Government Mode */}
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 5 }}>Regime de Mandato</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
                <button
                  className={`hud-btn ${!config.sandboxMode ? 'active' : ''}`}
                  style={{ fontSize: 11.5 }}
                  onClick={() => patch({ sandboxMode: false })}
                >
                  Eleições (4 anos)
                </button>
                <button
                  className={`hud-btn ${config.sandboxMode ? 'active' : ''}`}
                  style={{ fontSize: 11.5 }}
                  onClick={() => patch({ sandboxMode: true })}
                >
                  Sandbox Livre
                </button>
              </div>
            </div>

            {/* Map Seed */}
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 5 }}>
                Semente do Mapa (Seed)
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  type="number"
                  placeholder="Aleatória"
                  value={config.seed ?? ''}
                  onChange={(e) => {
                    const v = e.target.value.trim();
                    patch({ seed: v ? Number(v) : undefined });
                  }}
                  style={{
                    flex: 1,
                    background: 'rgba(15, 23, 42, 0.9)',
                    border: '1px solid rgba(148,163,184,0.28)',
                    borderRadius: 8,
                    padding: '6px 10px',
                    color: '#f8fafc',
                    fontSize: 12,
                    fontFamily: '"JetBrains Mono", monospace',
                  }}
                />
                <button
                  className="hud-btn"
                  title="Sortear semente aleatória"
                  onClick={() => patch({ seed: Math.floor(Math.random() * 900000) + 100000 })}
                >
                  <Shuffle size={13} /> Sortear
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Actions */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            paddingTop: 12,
            borderTop: '1px solid rgba(148,163,184,0.2)',
          }}
        >
          <button
            className="hud-btn"
            style={{
              padding: '9px 14px',
              fontSize: 12.5,
              borderColor: 'rgba(192,132,252,0.45)',
              color: '#e9d5ff',
            }}
            onClick={onTriggerLoadSave}
          >
            <FolderOpen size={15} color="#c084fc" /> Carregar Jogo Salvo (.simupib)
          </button>

          <div style={{ display: 'flex', gap: 8 }}>
            {canResume && onResume && (
              <button
                className="hud-btn"
                style={{ padding: '9px 14px', fontSize: 12.5 }}
                onClick={onResume}
              >
                Continuar Partida
              </button>
            )}
            <button
              onClick={() => onStartNewGame(config)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                padding: '10px 20px',
                borderRadius: 11,
                border: 'none',
                cursor: 'pointer',
                fontSize: 13,
                fontWeight: 800,
                color: '#020617',
                background: 'linear-gradient(135deg, #38bdf8, #34d399)',
                boxShadow: '0 6px 20px rgba(56, 189, 248, 0.35)',
              }}
            >
              <Play size={15} fill="#020617" /> Criar Mundo & Governar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
