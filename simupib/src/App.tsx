import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Anchor,
  Bus,
  Building2,
  Coins,
  Droplets,
  Factory,
  FastForward,
  Flame,
  FolderOpen,
  Globe,
  Grid3X3,
  HandCoins,
  Landmark,
  Layers,
  Map as MapIcon,
  Moon,
  Mountain,
  MousePointer2,
  Pause,
  Plane,
  Play,
  PlugZap,
  RotateCcw,
  Route as RouteIcon,
  Save,
  Scale,
  Shield,
  ShieldAlert,
  Sun,
  SunMoon,
  TrainFront,
  Trash2,
  Trees,
  Truck,
  Users,
  Volume2,
  VolumeX,
  Vote,
  Wallet,
  Waves,
  Zap,
} from 'lucide-react';
import { GameCanvas } from './components/GameCanvas';
import { GameWindows, WindowId } from './components/GameWindows';
import { InspectorCard } from './components/InspectorCard';
import { Minimap } from './components/Minimap';
import { StartMenuModal } from './components/StartMenuModal';
import { VariantBar } from './components/VariantBar';
import {
  DEFAULT_BUILD_VARIANTS,
  DEFAULT_MAP_CONFIG,
  ERA_META,
  getEraFromYear,
  TOOL_LIST,
} from './engine/constants';
import { generateWorld } from './engine/mapGen';
import { downloadSaveFile, parseSaveFile } from './engine/saveLoad';
import { advanceHistoricalEra, getMonthLabel, resolveElection } from './engine/simulation';
import { isSoundEnabled, playSimSound, setSoundEnabled } from './engine/sound';
import {
  BuildVariantSelection,
  GameState,
  MapConfig,
  OverlayMode,
  SelectionTarget,
  ToolId,
} from './engine/types';
import { CameraState, tileToWorld } from './renderer/isoRenderer';

function getToolIcon(id: ToolId) {
  switch (id) {
    case 'inspect':
      return <MousePointer2 size={17} />;
    case 'street':
      return <RouteIcon size={17} />;
    case 'highway':
      return <Zap size={17} color="#facc15" />;
    case 'toll':
      return <Coins size={17} color="#fbbf24" />;
    case 'bus_terminal':
      return <Bus size={17} color="#38bdf8" />;
    case 'freight_terminal':
      return <Truck size={17} color="#f97316" />;
    case 'rail':
      return <TrainFront size={17} color="#94a3b8" />;
    case 'tunnel':
      return <Mountain size={17} color="#f59e0b" />;
    case 'train_station':
      return <TrainFront size={17} color="#10b981" />;
    case 'river_port':
      return <Anchor size={17} color="#06b6d4" />;
    case 'airport':
      return <Plane size={17} color="#818cf8" />;
    case 'power_plant':
      return <Zap size={17} color="#facc15" />;
    case 'powerline':
      return <PlugZap size={17} color="#fde047" />;
    case 'water_plant':
      return <Droplets size={17} color="#38bdf8" />;
    case 'water_pipe':
      return <Waves size={17} color="#7dd3fc" />;
    case 'sewage_plant':
      return <Droplets size={17} color="#c084fc" />;
    case 'police':
      return <Shield size={17} color="#60a5fa" />;
    case 'fire_station':
      return <Flame size={17} color="#f87171" />;
    case 'ibama':
      return <Trees size={17} color="#34d399" />;
    case 'subsidize_industry':
      return <Factory size={17} color="#c084fc" />;
    case 'bulldoze':
      return <Trash2 size={17} color="#f87171" />;
  }
}

export const App: React.FC = () => {
  const [mapConfig, setMapConfig] = useState<MapConfig>(() => ({ ...DEFAULT_MAP_CONFIG }));
  const stateRef = useRef<GameState>(generateWorld(DEFAULT_MAP_CONFIG));
  const cameraRef = useRef<CameraState>({ x: 0, y: 0, zoom: 0.72 });
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [showStartMenu, setShowStartMenu] = useState(true);
  const [hasStartedGame, setHasStartedGame] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const [buildVariants, setBuildVariants] = useState<BuildVariantSelection>(() => ({
    ...DEFAULT_BUILD_VARIANTS,
  }));

  const [syncTick, setSyncTick] = useState(0);
  const [soundOn, setSoundOn] = useState(() => isSoundEnabled());
  const [activeTool, setActiveTool] = useState<ToolId>('inspect');
  const [dockTab, setDockTab] = useState<'transport' | 'civic'>('transport');
  const [overlay, setOverlay] = useState<OverlayMode>('none');
  const [activeWindow, setActiveWindow] = useState<WindowId>(null);
  const [selection, setSelection] = useState<SelectionTarget>(null);
  const [toast, setToast] = useState<{ msg: string; tone: 'info' | 'error' | 'success' } | null>(
    null
  );
  const toastTimerRef = useRef<number | null>(null);

  const forceSync = useCallback(() => {
    setSyncTick((t) => t + 1);
  }, []);

  const showToast = useCallback((msg: string, tone: 'info' | 'error' | 'success' = 'info') => {
    setToast({ msg, tone });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3600);
  }, []);

  const focusCoords = useCallback((x: number, y: number) => {
    const st = stateRef.current;
    const tx = Math.max(0, Math.min(st.mapWidth - 1, x));
    const ty = Math.max(0, Math.min(st.mapHeight - 1, y));
    const elev = st.tiles[ty][tx].elevation;
    const w = tileToWorld(tx, ty, elev);
    cameraRef.current.x = w.sx;
    cameraRef.current.y = w.sy;
  }, []);

  // Keyboard shortcuts for snappy Simutrans-style gameplay
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'Escape') {
        setActiveTool('inspect');
        setActiveWindow(null);
        setSelection(null);
        return;
      }
      if (e.key === '#') {
        setShowGrid((g) => !g);
        playSimSound('click', 0.14, 80);
        return;
      }
      if (e.key === ' ') {
        e.preventDefault();
        stateRef.current.speed = stateRef.current.speed === 0 ? 1 : 0;
        forceSync();
        return;
      }
      const matched = TOOL_LIST.find((t) => t.hotkey.toLowerCase() === e.key.toLowerCase());
      if (matched) {
        setActiveTool(matched.id);
        if (matched.tab === 'transport' || matched.tab === 'civic') {
          setDockTab(matched.tab);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [forceSync]);

  const state = stateRef.current;
  const eco = state.economy;
  const activeToolMeta = TOOL_LIST.find((t) => t.id === activeTool)!;
  const latestNews = state.news[0];

  const startCustomWorld = (cfg: MapConfig) => {
    playSimSound('click', 0.18);
    setMapConfig(cfg);
    const nextState = generateWorld(cfg);
    stateRef.current = nextState;
    const mid = tileToWorld(nextState.mapWidth * 0.48, nextState.mapHeight * 0.34, 1);
    cameraRef.current = { x: mid.sx, y: mid.sy, zoom: 0.72 };
    setSelection(null);
    setActiveWindow(null);
    setShowStartMenu(false);
    setHasStartedGame(true);
    forceSync();
    showToast(
      `Território ${nextState.mapWidth}×${nextState.mapHeight} criado (${nextState.cities.length} cidades, ano ${nextState.simYear})!`,
      'success'
    );
  };

  const handleSaveGame = () => {
    try {
      playSimSound('cash', 0.18);
      const name = downloadSaveFile(stateRef.current, cameraRef.current);
      showToast(`Jogo salvo em "${name}"!`, 'success');
    } catch (err) {
      showToast(`Erro ao salvar jogo: ${(err as Error).message}`, 'error');
    }
  };

  const triggerLoadFile = () => {
    fileInputRef.current?.click();
  };

  const handleLoadFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result ?? '');
        const { state: loadedState, camera: loadedCam } = parseSaveFile(text);
        stateRef.current = loadedState;
        if (loadedCam) {
          cameraRef.current = { ...loadedCam };
        } else {
          const mid = tileToWorld(loadedState.mapWidth * 0.48, loadedState.mapHeight * 0.34, 1);
          cameraRef.current = { x: mid.sx, y: mid.sy, zoom: 0.72 };
        }
        setSelection(null);
        setActiveWindow(null);
        setShowStartMenu(false);
        setHasStartedGame(true);
        forceSync();
        playSimSound('cash', 0.2);
        showToast(
          `Mandato carregado: ${getMonthLabel(loadedState)} · ${loadedState.cities.length} cidades · Pop. ${loadedState.economy.totalPopulation.toLocaleString('pt-BR')}!`,
          'success'
        );
      } catch (err) {
        showToast(`Não foi possível carregar o save: ${(err as Error).message}`, 'error');
      }
    };
    reader.readAsText(file);
  };

  const handleOpenMapMenu = () => {
    playSimSound('click', 0.16);
    setShowStartMenu(true);
  };

  const cycleDayNightMode = () => {
    playSimSound('click', 0.16);
    const dc = stateRef.current.dayCycle;
    if (dc.mode === 'auto') {
      dc.mode = 'day';
      dc.timeOfDay = 12;
    } else if (dc.mode === 'day') {
      dc.mode = 'night';
      dc.timeOfDay = 23.2;
    } else {
      dc.mode = 'auto';
      dc.timeOfDay = 18.2; // start at golden twilight!
    }
    forceSync();
  };

  const toggleSound = () => {
    const next = !soundOn;
    setSoundEnabled(next);
    setSoundOn(next);
    if (next) playSimSound('click', 0.18, 0);
  };

  const clockHour = Math.floor(((state.dayCycle.timeOfDay % 24) + 24) % 24);
  const clockMin = Math.floor((state.dayCycle.timeOfDay - Math.floor(state.dayCycle.timeOfDay)) * 60);
  const clockLabel = `${String(clockHour).padStart(2, '0')}:${String(clockMin).padStart(2, '0')}`;

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative', overflow: 'hidden' }}>
      {/* Hidden local file input for loading saved games */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,.simupib.json"
        style={{ display: 'none' }}
        onChange={handleLoadFileChange}
      />

      {/* Fullscreen Living Isometric World */}
      <GameCanvas
        stateRef={stateRef}
        cameraRef={cameraRef}
        activeTool={activeTool}
        buildVariants={buildVariants}
        overlay={overlay}
        showGrid={showGrid}
        selection={selection}
        onSelect={setSelection}
        onStateSync={forceSync}
        onToast={showToast}
      />

      {/* START / CUSTOM MAP CREATION & LOAD MENU */}
      {showStartMenu && (
        <StartMenuModal
          config={mapConfig}
          canResume={hasStartedGame}
          onChangeConfig={setMapConfig}
          onStartNewGame={startCustomWorld}
          onTriggerLoadSave={triggerLoadFile}
          onResume={() => setShowStartMenu(false)}
        />
      )}

      {/* TOP GAME BAR */}
      <header
        className="glass-panel"
        style={{
          position: 'fixed',
          top: 10,
          left: 14,
          right: 14,
          height: 46,
          borderRadius: 14,
          padding: '0 12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          zIndex: 40,
        }}
      >
        {/* Brand + Key Macro Indicators */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, overflowX: 'auto', scrollbarWidth: 'none' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexShrink: 0 }}>
            <div
              style={{
                width: 26,
                height: 26,
                borderRadius: 8,
                background: 'linear-gradient(135deg, #0ea5e9, #10b981)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: 13,
                color: '#020617',
              }}
            >
              S
            </div>
            <span style={{ fontWeight: 800, fontSize: 14, letterSpacing: '-0.02em' }}>
              Simu<span style={{ color: '#38bdf8' }}>PIB</span>
            </span>
          </div>

          <Divider />

          <MetricChip
            icon={<Wallet size={13} color="#4ade80" />}
            label="Tesouro"
            value={`R$ ${Math.round(eco.treasury).toLocaleString('pt-BR')}`}
            color={eco.treasury >= 0 ? '#4ade80' : '#fb7185'}
          />
          <MetricChip
            icon={<Landmark size={13} color="#38bdf8" />}
            label="PIB"
            value={`R$ ${(eco.gdp / 1000).toFixed(0)}k`}
            badge={`${eco.gdpGrowth >= 0 ? '+' : ''}${eco.gdpGrowth.toFixed(1)}%`}
            badgeColor={eco.gdpGrowth >= 0 ? '#34d399' : '#fb7185'}
          />
          <MetricChip
            icon={<ShieldAlert size={13} color={eco.inflation > 7 ? '#fb7185' : '#fbbf24'} />}
            label="Inflação"
            value={`${eco.inflation.toFixed(1)}%`}
            color={eco.inflation > 7.5 ? '#fb7185' : '#f8fafc'}
          />
          <MetricChip
            icon={<Coins size={13} color="#38bdf8" />}
            label="Selic"
            value={`${state.monetary.interestRate.toFixed(1)}%`}
          />
          <MetricChip
            icon={<Users size={13} color="#a78bfa" />}
            label="Pop."
            value={eco.totalPopulation.toLocaleString('pt-BR')}
          />
          <MetricChip
            icon={<Zap size={13} color={state.power.blackoutRisk ? '#fb7185' : '#facc15'} />}
            label="Energia"
            value={`${state.power.totalDemandMW}/${state.power.totalCapacityMW}MW`}
            color={state.power.blackoutRisk ? '#fb7185' : '#fde047'}
          />
          <MetricChip
            icon={<Droplets size={13} color={state.water.shortageRisk ? '#fb7185' : '#38bdf8'} />}
            label="Água"
            value={`${state.water.totalDemandML}/${state.water.totalCapacityML}ML`}
            color={state.water.shortageRisk ? '#fb7185' : '#7dd3fc'}
          />
          <MetricChip
            label="Aprovação"
            value={`${eco.approval}%`}
            color={eco.approval >= 60 ? '#34d399' : eco.approval >= 40 ? '#fbbf24' : '#fb7185'}
          />
        </div>

        {/* Right: Date, Era & Speed Controls (Always spacious & unclipped!) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          <span className="mono" style={{ fontSize: 12, fontWeight: 700, color: '#cbd5e1', minWidth: 50, textAlign: 'center' }}>
            {getMonthLabel(state)}
          </span>
          <button
            className="hud-btn"
            style={{ padding: '4px 8px', fontSize: 11, borderColor: 'rgba(250,204,21,0.35)', color: '#fde047' }}
            title={`Era atual: ${ERA_META[getEraFromYear(state.simYear)].label} (${ERA_META[getEraFromYear(state.simYear)].years}). Clique para avançar para a próxima era histórica!`}
            onClick={() => {
              advanceHistoricalEra(stateRef.current);
              forceSync();
              const e = ERA_META[getEraFromYear(stateRef.current.simYear)];
              showToast(`Era ${stateRef.current.simYear} (${e.label})! Frotas e arquitetura modernizadas.`, 'success');
            }}
          >
            {ERA_META[getEraFromYear(state.simYear)].label} ⏭
          </button>

          <div style={{ display: 'flex', gap: 3 }}>
            {([0, 1, 2, 4] as const).map((spd) => (
              <button
                key={spd}
                className={`hud-btn ${state.speed === spd ? 'active' : ''}`}
                style={{ padding: '5px 7px' }}
                title={spd === 0 ? 'Pausar (Espaço)' : `Velocidade ${spd}x`}
                onClick={() => {
                  stateRef.current.speed = spd;
                  forceSync();
                }}
              >
                {spd === 0 ? (
                  <Pause size={12} />
                ) : spd === 1 ? (
                  <Play size={12} />
                ) : (
                  <span className="mono" style={{ fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 1 }}>
                    {spd === 4 && <FastForward size={11} />}
                    {spd}×
                  </span>
                )}
              </button>
            ))}
          </div>

          <button
            className="hud-btn"
            style={{
              padding: '4px 8px',
              fontSize: 11,
              borderColor:
                state.dayCycle.mode === 'night'
                  ? 'rgba(129,140,248,0.55)'
                  : state.dayCycle.mode === 'day'
                  ? 'rgba(250,204,21,0.45)'
                  : 'rgba(148,163,184,0.28)',
              color:
                state.dayCycle.mode === 'night'
                  ? '#c7d2fe'
                  : state.dayCycle.mode === 'day'
                  ? '#fde047'
                  : '#e2e8f0',
            }}
            title="Alternar Ciclo Dia/Noite (Auto → Dia → Noite)"
            onClick={cycleDayNightMode}
          >
            {state.dayCycle.mode === 'night' ? (
              <Moon size={12} color="#a5b4fc" />
            ) : state.dayCycle.mode === 'day' ? (
              <Sun size={12} color="#facc15" />
            ) : (
              <SunMoon size={12} color="#38bdf8" />
            )}
            <span className="mono" style={{ fontSize: 10.5 }}>
              {state.dayCycle.mode === 'night'
                ? 'Noite'
                : state.dayCycle.mode === 'day'
                ? 'Dia'
                : clockLabel}
            </span>
          </button>

          <button
            className="hud-btn"
            style={{ padding: '5px 7px' }}
            title={soundOn ? 'Silenciar efeitos sonoros Simutrans' : 'Ativar efeitos sonoros Simutrans'}
            onClick={toggleSound}
          >
            {soundOn ? <Volume2 size={13} color="#38bdf8" /> : <VolumeX size={13} color="#64748b" />}
          </button>

          <button
            className="hud-btn"
            style={{ padding: '5px 7px' }}
            title="Menu Inicial & Novo Mapa Personalizado"
            onClick={handleOpenMapMenu}
          >
            <RotateCcw size={13} />
          </button>
        </div>
      </header>

      {/* SECONDARY GOVERNMENT PANEL BAR (Top-Left, compact & always accessible) */}
      <div
        style={{
          position: 'fixed',
          top: 62,
          left: 14,
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          zIndex: 38,
        }}
      >
        <button
          className={`hud-btn ${activeWindow === 'economy' ? 'active' : ''}`}
          onClick={() => setActiveWindow(activeWindow === 'economy' ? null : 'economy')}
        >
          <Landmark size={14} /> Fazenda & BC
        </button>
        <button
          className={`hud-btn ${activeWindow === 'laws' ? 'active' : ''}`}
          onClick={() => setActiveWindow(activeWindow === 'laws' ? null : 'laws')}
        >
          <Scale size={14} /> Leis
        </button>
        <button
          className={`hud-btn ${activeWindow === 'companies' ? 'active' : ''}`}
          onClick={() => setActiveWindow(activeWindow === 'companies' ? null : 'companies')}
        >
          <Building2 size={14} /> Empresas ({state.companies.filter((c) => !c.bankrupt).length})
        </button>
        <button
          className={`hud-btn ${activeWindow === 'requests' ? 'active' : ''}`}
          style={{
            position: 'relative',
            borderColor: state.requests.some((r) => r.severity === 'crisis')
              ? '#fb7185'
              : undefined,
          }}
          onClick={() => setActiveWindow(activeWindow === 'requests' ? null : 'requests')}
        >
          <HandCoins
            size={14}
            color={
              state.requests.some((r) => r.severity === 'crisis')
                ? '#fb7185'
                : state.requests.length > 0
                ? '#c084fc'
                : undefined
            }
          />
          Eventos
          {state.requests.length > 0 && (
            <span
              className="pulse-dot mono"
              style={{
                background: state.requests.some((r) => r.severity === 'crisis')
                  ? '#ef4444'
                  : '#a855f7',
                color: '#fff',
                fontSize: 10,
                fontWeight: 800,
                borderRadius: 999,
                padding: '0 5px',
                lineHeight: '16px',
              }}
            >
              {state.requests.length}
            </span>
          )}
        </button>
        <button
          className={`hud-btn ${selection?.kind === 'border' ? 'active' : ''}`}
          style={{ borderColor: 'rgba(251,191,36,0.35)', color: '#fef08a' }}
          onClick={() => {
            focusCoords(state.external.gatewayX, state.external.gatewayY);
            setSelection({ kind: 'border' });
          }}
        >
          <Globe size={14} color="#fbbf24" /> Exterior
        </button>
        <div
          className="glass-panel"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '5px 10px',
            borderRadius: 10,
            fontSize: 11.5,
            color: '#cbd5e1',
          }}
          title="Pesquisa de intenção de voto para a próxima eleição de mandato (4 em 4 anos)"
        >
          <Vote size={13} color={state.election.projectedVotePct >= 50 ? '#34d399' : '#fb7185'} />
          <span>
            {state.election.sandboxMode
              ? 'Sandbox Livre'
              : `Eleição ${state.election.nextElectionYear}:`}
          </span>
          {!state.election.sandboxMode && (
            <strong
              className="mono"
              style={{ color: state.election.projectedVotePct >= 50 ? '#34d399' : '#fb7185' }}
            >
              {state.election.projectedVotePct}%
            </strong>
          )}
        </div>
        <button
          className={`hud-btn ${showGrid ? 'active' : ''}`}
          title="Alternar Malha do Terreno com Relevo 3D (Tecla #)"
          onClick={() => {
            playSimSound('click', 0.14, 80);
            setShowGrid((g) => !g);
          }}
        >
          <Grid3X3 size={14} color={showGrid ? '#fde047' : '#94a3b8'} /> Malha
        </button>
        <button
          className="hud-btn"
          title="Salvar partida atual em arquivo local (.simupib.json)"
          onClick={handleSaveGame}
        >
          <Save size={14} color="#34d399" /> Salvar
        </button>
        <button
          className="hud-btn"
          title="Carregar partida salva de um arquivo local (.simupib.json)"
          onClick={triggerLoadFile}
        >
          <FolderOpen size={14} color="#c084fc" /> Carregar
        </button>
        <button
          className="hud-btn"
          title="Abrir Menu Inicial para criar mapa personalizado"
          onClick={handleOpenMapMenu}
        >
          <MapIcon size={14} color="#38bdf8" /> Novo Mapa
        </button>
      </div>

      {/* FLOATING POLICY / AI WINDOWS (Left side when toggled) */}
      <GameWindows
        activeWindow={activeWindow}
        state={state}
        onClose={() => setActiveWindow(null)}
        onMutate={forceSync}
        onFocusCoords={focusCoords}
        onToast={showToast}
      />

      {/* CONTEXTUAL MAP INSPECTOR (Right side when clicking entity) */}
      <InspectorCard
        state={state}
        selection={selection}
        onClose={() => setSelection(null)}
        onFocusCoords={focusCoords}
      />

      {/* TOAST NOTIFICATION (Positioned cleanly below top bar & clear of left panel) */}
      {toast && (
        <div
          className="glass-panel"
          style={{
            position: 'fixed',
            top: 64,
            right: 14,
            padding: '8px 14px',
            borderRadius: 12,
            fontSize: 12,
            fontWeight: 600,
            zIndex: 50,
            borderColor:
              toast.tone === 'error'
                ? '#f87171'
                : toast.tone === 'success'
                ? '#34d399'
                : '#38bdf8',
            color:
              toast.tone === 'error'
                ? '#fecaca'
                : toast.tone === 'success'
                ? '#bbf7d0'
                : '#e0f2fe',
          }}
        >
          {toast.msg}
        </div>
      )}

      {/* LIVE WORLD NEWS TICKER (Top-Left cleanly below panel bar when no window is open) */}
      {latestNews && !activeWindow && (
        <div
          className="glass-panel"
          style={{
            position: 'fixed',
            left: 14,
            top: 100,
            maxWidth: 360,
            padding: '7px 11px',
            borderRadius: 12,
            fontSize: 11.5,
            lineHeight: 1.35,
            zIndex: 25,
            borderLeft: `3px solid ${
              latestNews.tone === 'positive'
                ? '#34d399'
                : latestNews.tone === 'negative'
                ? '#fb7185'
                : latestNews.tone === 'alert'
                ? '#c084fc'
                : '#38bdf8'
            }`,
          }}
        >
          <span className="mono" style={{ fontSize: 10, color: '#94a3b8', marginRight: 6 }}>
            [{latestNews.monthLabel}]
          </span>
          <span style={{ color: '#e2e8f0' }}>{latestNews.text}</span>
        </div>
      )}

      {/* DEMOCRATIC ELECTION BALLOT MODAL (Every 4 Years) */}
      {state.election.pendingResult && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(2, 6, 23, 0.72)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 60,
          }}
        >
          <div
            className="glass-window"
            style={{ width: 420, borderRadius: 18, padding: 20, textAlign: 'center' }}
          >
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 8 }}>
              <Vote
                size={34}
                color={state.election.pendingResult.won ? '#34d399' : '#fb7185'}
              />
            </div>
            <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>
              Eleições Gerais de {state.election.pendingResult.year}
            </div>
            <div style={{ fontSize: 12.5, color: '#94a3b8', marginBottom: 14 }}>
              Fim do {state.election.pendingResult.termNumber}º Mandato — Resultado das Urnas
            </div>
            <div
              className="mono"
              style={{
                fontSize: 38,
                fontWeight: 800,
                color: state.election.pendingResult.won ? '#34d399' : '#fb7185',
                marginBottom: 4,
              }}
            >
              {state.election.pendingResult.votePct}%
            </div>
            <div
              style={{
                fontSize: 13,
                fontWeight: 700,
                color: state.election.pendingResult.won ? '#a7f3d0' : '#fecaca',
                marginBottom: 14,
              }}
            >
              {state.election.pendingResult.won
                ? 'REELITO! A população aprovou sua gestão econômica e pública.'
                : 'DERROTA NAS URNAS! A oposição venceu o pleito.'}
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 8,
                marginBottom: 16,
                textAlign: 'left',
              }}
            >
              <ElectionPillar label="Economia & PIB" val={state.election.pendingResult.economyScore} />
              <ElectionPillar label="Luz, Água & Esgoto" val={state.election.pendingResult.servicesScore} />
              <ElectionPillar label="Segurança Pública" val={state.election.pendingResult.safetyScore} />
              <ElectionPillar label="Meio Ambiente" val={state.election.pendingResult.environmentScore} />
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
              {state.election.pendingResult.won ? (
                <button
                  className="hud-btn active"
                  style={{ padding: '9px 18px', fontSize: 13 }}
                  onClick={() => {
                    resolveElection(stateRef.current, 'continue');
                    forceSync();
                  }}
                >
                  Iniciar {state.election.pendingResult.termNumber + 1}º Mandato
                </button>
              ) : (
                <>
                  <button
                    className="hud-btn"
                    style={{ padding: '9px 14px', fontSize: 12.5 }}
                    onClick={() => {
                      resolveElection(stateRef.current, 'sandbox');
                      forceSync();
                    }}
                  >
                    Continuar em Modo Sandbox
                  </button>
                  <button
                    className="hud-btn active"
                    style={{ padding: '9px 14px', fontSize: 12.5 }}
                    onClick={() => {
                      resolveElection(stateRef.current, 'continue');
                      forceSync();
                    }}
                  >
                    Coalizão & Novo Mandato
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* BOTTOM CONSTRUCTION DOCK (Categorized 2-Tab Simutrans Modern Toolbar!) */}
      <div
        style={{
          position: 'fixed',
          bottom: 14,
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 5,
          zIndex: 35,
        }}
      >
        {/* Contextual Build Variant Selector (Roads, Bridges, Rails, Tunnels, Stations, Power Plants) */}
        <VariantBar
          activeTool={activeTool}
          variants={buildVariants}
          onChange={setBuildVariants}
        />

        {/* Tabs + Active Tool Contextual Tip */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div
            className="glass-panel"
            style={{ padding: 3, borderRadius: 999, display: 'inline-flex', gap: 3 }}
          >
            <button
              onClick={() => setDockTab('transport')}
              style={{
                border: 'none',
                borderRadius: 999,
                padding: '3px 10px',
                fontSize: 11,
                fontWeight: 700,
                cursor: 'pointer',
                background: dockTab === 'transport' ? '#0ea5e9' : 'transparent',
                color: dockTab === 'transport' ? '#020617' : '#cbd5e1',
              }}
            >
              Transporte & Portos
            </button>
            <button
              onClick={() => setDockTab('civic')}
              style={{
                border: 'none',
                borderRadius: 999,
                padding: '3px 10px',
                fontSize: 11,
                fontWeight: 700,
                cursor: 'pointer',
                background: dockTab === 'civic' ? '#10b981' : 'transparent',
                color: dockTab === 'civic' ? '#020617' : '#cbd5e1',
              }}
            >
              Utilidades, Segurança & IBAMA
            </button>
          </div>
          <div
            className="glass-panel"
            style={{
              padding: '4px 12px',
              borderRadius: 999,
              fontSize: 11,
              color: '#cbd5e1',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <strong style={{ color: '#38bdf8' }}>{activeToolMeta.label}:</strong>
            <span>{activeToolMeta.description}</span>
          </div>
        </div>

        {/* Main Dock Row */}
        <div
          className="glass-panel"
          style={{
            padding: '6px 8px',
            borderRadius: 16,
            display: 'flex',
            alignItems: 'center',
            gap: 5,
          }}
        >
          {TOOL_LIST.filter((t) => t.tab === 'both' || t.tab === dockTab).map((tool) => (
            <button
              key={tool.id}
              className={`tool-btn ${activeTool === tool.id ? 'active' : ''} ${
                tool.id === 'bulldoze' ? 'danger' : ''
              }`}
              onClick={() => setActiveTool(tool.id)}
              title={`${tool.label} (Tecla ${tool.hotkey.toUpperCase()})`}
            >
              <span
                className="mono"
                style={{
                  position: 'absolute',
                  top: 3,
                  right: 5,
                  fontSize: 9,
                  color: '#64748b',
                }}
              >
                {tool.hotkey.toUpperCase()}
              </span>
              {getToolIcon(tool.id)}
              <span style={{ fontSize: 10, fontWeight: 700, lineHeight: 1 }}>{tool.shortLabel}</span>
              {tool.cost > 0 ? (
                <span className="mono" style={{ fontSize: 9, color: '#94a3b8' }}>
                  {tool.cost >= 1000 ? `${(tool.cost / 1000).toFixed(1)}k` : tool.cost}
                </span>
              ) : (
                <span style={{ fontSize: 9, color: '#64748b' }}>Livre</span>
              )}
            </button>
          ))}

          <Divider />

          {/* Map Overlay Switcher (8 rich layers!) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3, paddingLeft: 2 }}>
            <div
              style={{
                fontSize: 9,
                fontWeight: 700,
                textTransform: 'uppercase',
                color: '#94a3b8',
                display: 'flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <Layers size={10} /> Camadas
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 3 }}>
              {(
                [
                  { id: 'none', label: 'Normal' },
                  { id: 'traffic', label: 'Trânsito' },
                  { id: 'power', label: 'Energia' },
                  { id: 'water', label: 'Água' },
                  { id: 'pollution', label: 'Poluição' },
                  { id: 'civic', label: 'Segur.' },
                  { id: 'land_value', label: 'Valor' },
                  { id: 'logistics', label: 'Rotas' },
                ] as const
              ).map((ov) => (
                <button
                  key={ov.id}
                  onClick={() => setOverlay(ov.id)}
                  style={{
                    fontSize: 9.5,
                    fontWeight: 700,
                    padding: '3px 5px',
                    borderRadius: 6,
                    cursor: 'pointer',
                    border: `1px solid ${
                      overlay === ov.id ? '#38bdf8' : 'rgba(148,163,184,0.2)'
                    }`,
                    background:
                      overlay === ov.id ? 'rgba(14,165,233,0.28)' : 'rgba(30,41,59,0.7)',
                    color: overlay === ov.id ? '#e0f2fe' : '#94a3b8',
                  }}
                >
                  {ov.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* LIVE INTERACTIVE MINIMAP (Bottom-Right) */}
      <Minimap stateRef={stateRef} cameraRef={cameraRef} syncTick={syncTick} />
    </div>
  );
};

const ElectionPillar: React.FC<{ label: string; val: number }> = ({ label, val }) => (
  <div
    style={{
      background: 'rgba(30,41,59,0.72)',
      border: '1px solid rgba(148,163,184,0.16)',
      borderRadius: 10,
      padding: '6px 9px',
    }}
  >
    <div style={{ fontSize: 10.5, color: '#94a3b8' }}>{label}</div>
    <div
      className="mono"
      style={{
        fontSize: 14,
        fontWeight: 800,
        color: val >= 60 ? '#34d399' : val >= 45 ? '#fbbf24' : '#fb7185',
      }}
    >
      {val}%
    </div>
  </div>
);

const Divider: React.FC = () => (
  <div style={{ width: 1, height: 22, background: 'rgba(148,163,184,0.2)', flexShrink: 0 }} />
);

const MetricChip: React.FC<{
  icon?: React.ReactNode;
  label: string;
  value: string;
  color?: string;
  badge?: string;
  badgeColor?: string;
}> = ({ icon, label, value, color = '#f8fafc', badge, badgeColor }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
    {icon}
    <div style={{ lineHeight: 1.1 }}>
      <div style={{ fontSize: 9.5, color: '#94a3b8', fontWeight: 600 }}>{label}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        <span className="mono" style={{ fontSize: 12, fontWeight: 700, color }}>
          {value}
        </span>
        {badge && (
          <span
            className="mono"
            style={{
              fontSize: 9.5,
              fontWeight: 700,
              color: badgeColor,
            }}
          >
            {badge}
          </span>
        )}
      </div>
    </div>
  </div>
);

export default App;
