import React, { useEffect, useRef } from 'react';
import { GameState } from '../engine/types';
import { CameraState, tileToWorld } from '../renderer/isoRenderer';

interface MinimapProps {
  stateRef: React.MutableRefObject<GameState>;
  cameraRef: React.MutableRefObject<CameraState>;
  syncTick: number;
}

const SIZE = 148;

export const Minimap: React.FC<MinimapProps> = ({ stateRef, cameraRef, syncTick }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const state = stateRef.current;
    const cell = SIZE / state.mapWidth;

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, SIZE, SIZE);

    for (let y = 0; y < state.mapHeight; y++) {
      for (let x = 0; x < state.mapWidth; x++) {
        const t = state.tiles[y][x];
        if (t.terrain === 'water') ctx.fillStyle = '#0369a1';
        else if (t.terrain === 'forest') ctx.fillStyle = '#15803d';
        else if (t.elevation >= 2) ctx.fillStyle = '#65a30d';
        else ctx.fillStyle = '#4d7c0f';

        if (t.building === 'power_plant') ctx.fillStyle = '#fde047';
        else if (t.building === 'water_plant') ctx.fillStyle = '#0ea5e9';
        else if (t.building === 'civic') ctx.fillStyle = '#3b82f6';
        else if (t.building === 'border_customs') ctx.fillStyle = '#f43f5e';
        else if (t.building === 'industry') ctx.fillStyle = '#f97316';
        else if (t.building !== 'none') ctx.fillStyle = '#e2e8f0';

        if (t.road === 'highway') ctx.fillStyle = '#facc15';
        else if (t.road === 'street' || t.road === 'toll') ctx.fillStyle = '#94a3b8';

        if (t.rail === 'rail') ctx.fillStyle = '#10b981';
        if (t.isTunnel) ctx.fillStyle = '#f59e0b';
        if (t.airportPart !== 'none') ctx.fillStyle = '#6366f1';
        if (t.powerline) ctx.fillStyle = '#fef08a';
        if (t.waterPipe && !t.road && !t.rail) ctx.fillStyle = '#38bdf8';

        if (t.station === 'train_station') ctx.fillStyle = '#34d399';
        else if (t.station === 'airport') ctx.fillStyle = '#818cf8';
        else if (t.station === 'river_port') ctx.fillStyle = '#06b6d4';
        else if (t.station === 'bus_terminal') ctx.fillStyle = '#38bdf8';
        else if (t.station === 'freight_terminal') ctx.fillStyle = '#fbbf24';

        ctx.fillRect(x * cell, y * cell, Math.ceil(cell), Math.ceil(cell));
      }
    }

    // Draw moving vehicles as bright dots
    for (const v of state.vehicles) {
      ctx.fillStyle = v.kind === 'airplane' ? '#c7d2fe' : '#ffffff';
      const sz = v.kind === 'airplane' ? 3.5 : 2.5;
      ctx.fillRect(v.x * cell - 1, v.y * cell - 1, sz, sz);
    }
  }, [stateRef, syncTick]);

  const jumpCamera = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const state = stateRef.current;
    const tx = Math.floor(((e.clientX - rect.left) / SIZE) * state.mapWidth);
    const ty = Math.floor(((e.clientY - rect.top) / SIZE) * state.mapHeight);
    if (tx >= 0 && ty >= 0 && tx < state.mapWidth && ty < state.mapHeight) {
      const elev = state.tiles[ty][tx].elevation;
      const w = tileToWorld(tx, ty, elev);
      cameraRef.current.x = w.sx;
      cameraRef.current.y = w.sy;
    }
  };

  return (
    <div
      className="glass-panel"
      style={{
        position: 'fixed',
        right: 14,
        bottom: 14,
        padding: 6,
        borderRadius: 14,
        zIndex: 25,
      }}
    >
      <div
        style={{
          fontSize: 10,
          fontWeight: 700,
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          color: '#94a3b8',
          marginBottom: 4,
          display: 'flex',
          justifyContent: 'space-between',
        }}
      >
        <span>Minimapa</span>
        <span style={{ color: '#38bdf8' }}>Clique p/ ir</span>
      </div>
      <canvas
        ref={canvasRef}
        width={SIZE}
        height={SIZE}
        onMouseDown={jumpCamera}
        onMouseMove={(e) => {
          if (e.buttons === 1) jumpCamera(e);
        }}
        style={{
          display: 'block',
          borderRadius: 8,
          cursor: 'pointer',
          border: '1px solid rgba(148,163,184,0.25)',
        }}
      />
    </div>
  );
};
