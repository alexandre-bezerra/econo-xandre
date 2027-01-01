import React, { useEffect, useRef } from 'react';
import { buildDragLine, GridPoint } from '../engine/pathfinding';
import { applyBuildTool, stepSimulation } from '../engine/simulation';
import {
  BuildVariantSelection,
  GameState,
  OverlayMode,
  SelectionTarget,
  ToolId,
} from '../engine/types';
import {
  CameraState,
  pickTileAtScreen,
  pickVehicleAtScreen,
  renderIsometricWorld,
  tileToWorld,
} from '../renderer/isoRenderer';
import { loadPak64Assets } from '../renderer/pakLoader';

interface GameCanvasProps {
  stateRef: React.MutableRefObject<GameState>;
  cameraRef: React.MutableRefObject<CameraState>;
  activeTool: ToolId;
  buildVariants: BuildVariantSelection;
  overlay: OverlayMode;
  showGrid: boolean;
  selection: SelectionTarget;
  onSelect: (target: SelectionTarget) => void;
  onStateSync: () => void;
  onToast: (msg: string, tone?: 'info' | 'error' | 'success') => void;
}

const DRAG_TOOLS = new Set<ToolId>([
  'street',
  'highway',
  'rail',
  'tunnel',
  'powerline',
  'water_pipe',
  'bulldoze',
]);

export const GameCanvas: React.FC<GameCanvasProps> = ({
  stateRef,
  cameraRef,
  activeTool,
  buildVariants,
  overlay,
  showGrid,
  selection,
  onSelect,
  onStateSync,
  onToast,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hoverTileRef = useRef<GridPoint | null>(null);
  const dragStartTileRef = useRef<GridPoint | null>(null);
  const dragPathRef = useRef<GridPoint[]>([]);
  const isPanningRef = useRef(false);
  const panStartMouseRef = useRef({ x: 0, y: 0, camX: 0, camY: 0 });
  const keysDownRef = useRef<Set<string>>(new Set());

  // Latest props in refs so RAF loop stays smooth at 60fps without rebinding
  const propsRef = useRef({
    activeTool,
    buildVariants,
    overlay,
    showGrid,
    selection,
    onSelect,
    onStateSync,
    onToast,
  });
  propsRef.current = {
    activeTool,
    buildVariants,
    overlay,
    showGrid,
    selection,
    onSelect,
    onStateSync,
    onToast,
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      keysDownRef.current.add(e.key.toLowerCase());
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysDownRef.current.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Trigger loading official Simutrans pak64 sprite atlases immediately!
    loadPak64Assets().catch((err) => console.error('Failed to load pak64 assets:', err));

    let rafId = 0;
    let lastTime = performance.now();
    let syncTimer = 0;

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    // Center camera initially on the middle of the starter corridor
    if (cameraRef.current.x === 0 && cameraRef.current.y === 0) {
      const mid = tileToWorld(
        stateRef.current.mapWidth * 0.48,
        stateRef.current.mapHeight * 0.34,
        1
      );
      cameraRef.current.x = mid.sx;
      cameraRef.current.y = mid.sy;
    }

    const loop = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      // Keyboard WASD / Arrow smooth camera pan
      const panSpeed = 480 / cameraRef.current.zoom;
      const keys = keysDownRef.current;
      if (keys.has('w') || keys.has('arrowup')) cameraRef.current.y -= panSpeed * dt;
      if (keys.has('s') || keys.has('arrowdown')) cameraRef.current.y += panSpeed * dt;
      if (keys.has('a') || keys.has('arrowleft')) cameraRef.current.x -= panSpeed * dt;
      if (keys.has('d') || keys.has('arrowright')) cameraRef.current.x += panSpeed * dt;

      const dayAdvanced = stepSimulation(stateRef.current, dt);
      syncTimer += dt;
      if (dayAdvanced || syncTimer >= 0.45) {
        syncTimer = 0;
        propsRef.current.onStateSync();
      }

      renderIsometricWorld(ctx, stateRef.current, window.innerWidth, window.innerHeight, {
        camera: cameraRef.current,
        hoverTile: hoverTileRef.current,
        dragPath: dragPathRef.current,
        activeTool: propsRef.current.activeTool,
        buildVariants: propsRef.current.buildVariants,
        overlay: propsRef.current.overlay,
        showGrid: propsRef.current.showGrid,
        selection: propsRef.current.selection,
        timeSec: now / 1000,
      });

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [stateRef, cameraRef]);

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    // Right click or middle click (or Shift+Left) pans the camera!
    if (e.button === 2 || e.button === 1 || (e.button === 0 && e.shiftKey)) {
      isPanningRef.current = true;
      panStartMouseRef.current = {
        x: e.clientX,
        y: e.clientY,
        camX: cameraRef.current.x,
        camY: cameraRef.current.y,
      };
      return;
    }

    if (e.button !== 0) return;

    const state = stateRef.current;
    const tool = propsRef.current.activeTool;

    if (tool === 'inspect') {
      // Allow left-drag panning in inspect mode if user drags mouse, or pick entity on click!
      const veh = pickVehicleAtScreen(state, px, py, cameraRef.current, rect.width, rect.height);
      if (veh) {
        propsRef.current.onSelect({ kind: 'vehicle', id: veh.id });
        return;
      }

      const pt = pickTileAtScreen(state, px, py, cameraRef.current, rect.width, rect.height);
      if (pt) {
        const tile = state.tiles[pt.y][pt.x];
        const stObj = tile.stationId ? state.stations.find((s) => s.id === tile.stationId) : null;
        if (tile.building === 'border_customs' || stObj?.isExternalBorder) {
          propsRef.current.onSelect({ kind: 'border' });
        } else if (tile.civicFacilityId) {
          propsRef.current.onSelect({ kind: 'civic', id: tile.civicFacilityId });
        } else if (tile.powerPlantId) {
          propsRef.current.onSelect({ kind: 'power_plant', id: tile.powerPlantId });
        } else if (tile.waterPlantId) {
          propsRef.current.onSelect({ kind: 'water_plant', id: tile.waterPlantId });
        } else if (tile.stationId) {
          propsRef.current.onSelect({ kind: 'station', id: tile.stationId });
        } else if (tile.airportPart !== 'none') {
          const nearAp = state.stations.find(
            (s) => s.type === 'airport' && Math.abs(s.x - pt.x) + Math.abs(s.y - pt.y) <= 3
          );
          if (nearAp) propsRef.current.onSelect({ kind: 'station', id: nearAp.id });
          else propsRef.current.onSelect({ kind: 'tile', x: pt.x, y: pt.y });
        } else if (tile.industryId) {
          propsRef.current.onSelect({ kind: 'industry', id: tile.industryId });
        } else if (tile.cityId) {
          propsRef.current.onSelect({ kind: 'city', id: tile.cityId });
        } else {
          propsRef.current.onSelect({ kind: 'tile', x: pt.x, y: pt.y });
        }
      }

      // Also enable smooth left-drag pan from inspect mode
      isPanningRef.current = true;
      panStartMouseRef.current = {
        x: e.clientX,
        y: e.clientY,
        camX: cameraRef.current.x,
        camY: cameraRef.current.y,
      };
      return;
    }

    const pt = pickTileAtScreen(state, px, py, cameraRef.current, rect.width, rect.height);
    if (!pt) return;

    if (DRAG_TOOLS.has(tool)) {
      dragStartTileRef.current = pt;
      dragPathRef.current = [pt];
    } else {
      const res = applyBuildTool(state, tool, [pt], propsRef.current.buildVariants);
      if (!res.ok && res.message) {
        propsRef.current.onToast(res.message, 'error');
      } else if (res.ok) {
        propsRef.current.onStateSync();
      }
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    if (isPanningRef.current) {
      const dx = (e.clientX - panStartMouseRef.current.x) / cameraRef.current.zoom;
      const dy = (e.clientY - panStartMouseRef.current.y) / cameraRef.current.zoom;
      cameraRef.current.x = panStartMouseRef.current.camX - dx;
      cameraRef.current.y = panStartMouseRef.current.camY - dy;
      return;
    }

    const pt = pickTileAtScreen(
      stateRef.current,
      px,
      py,
      cameraRef.current,
      rect.width,
      rect.height
    );
    hoverTileRef.current = pt;

    if (dragStartTileRef.current && pt) {
      dragPathRef.current = buildDragLine(dragStartTileRef.current, pt);
    }
  };

  const handleMouseUp = () => {
    if (isPanningRef.current) {
      isPanningRef.current = false;
      return;
    }

    if (dragStartTileRef.current && dragPathRef.current.length > 0) {
      const res = applyBuildTool(
        stateRef.current,
        propsRef.current.activeTool,
        dragPathRef.current,
        propsRef.current.buildVariants
      );
      if (!res.ok && res.message) {
        propsRef.current.onToast(res.message, 'error');
      } else if (res.ok) {
        propsRef.current.onStateSync();
      }
      dragStartTileRef.current = null;
      dragPathRef.current = [];
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    const oldZoom = cameraRef.current.zoom;
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    const newZoom = Math.max(0.32, Math.min(1.65, oldZoom * factor));

    // Zoom smoothly toward cursor position
    const wx = (px - rect.width / 2) / oldZoom + cameraRef.current.x;
    const wy = (py - rect.height / 2) / oldZoom + cameraRef.current.y;
    cameraRef.current.zoom = newZoom;
    cameraRef.current.x = wx - (px - rect.width / 2) / newZoom;
    cameraRef.current.y = wy - (py - rect.height / 2) / newZoom;
  };

  const cursorClass =
    activeTool === 'inspect'
      ? 'cursor-grab active:cursor-grabbing'
      : activeTool === 'bulldoze'
      ? 'cursor-crosshair'
      : 'cursor-cell';

  return (
    <canvas
      ref={canvasRef}
      className={`fixed inset-0 block select-none ${cursorClass}`}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onWheel={handleWheel}
      onContextMenu={(e) => e.preventDefault()}
    />
  );
};
