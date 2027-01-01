import {
  BRIDGE_SURCHARGE,
  BRIDGE_VARIANTS,
  BUILD_COSTS,
  BUS_STATION_VARIANTS,
  CIVIC_META,
  DEFAULT_BUILD_VARIANTS,
  ELEVATION_STEP,
  ERA_META,
  FREIGHT_STATION_VARIANTS,
  getEraFromYear,
  POWER_CATCHMENT_RADIUS,
  RAIL_VARIANTS,
  ROAD_VARIANTS,
  STATION_CATCHMENT_RADIUS,
  TILE_HEIGHT,
  TILE_WIDTH,
  TRAIN_STATION_VARIANTS,
  TUNNEL_VARIANTS,
  WATER_CATCHMENT_RADIUS,
} from '../engine/constants';
import {
  GridPoint,
  inBounds,
  tileHasPowerNode,
  tileHasRail,
  tileHasRoad,
  tileHasWaterNode,
} from '../engine/pathfinding';
import {
  BuildVariantSelection,
  BusStationStyleId,
  CityCar,
  FreightStationStyleId,
  GameState,
  OverlayMode,
  SelectionTarget,
  Tile,
  ToolId,
  TrainStationStyleId,
  Vehicle,
} from '../engine/types';
import {
  drawPakNightSprite,
  drawPakSprite,
  getLoadedPak,
  LoadedAtlas,
  PakAssets,
} from './pakLoader';

export interface CameraState {
  x: number;
  y: number;
  zoom: number;
}

export interface RenderOptions {
  camera: CameraState;
  hoverTile: GridPoint | null;
  dragPath: GridPoint[];
  activeTool: ToolId;
  buildVariants?: BuildVariantSelection;
  overlay: OverlayMode;
  showGrid?: boolean;
  selection: SelectionTarget;
  timeSec: number;
}

const HW = TILE_WIDTH / 2;
const HH = TILE_HEIGHT / 2;

export function tileToWorld(tx: number, ty: number, elevation = 0): { sx: number; sy: number } {
  return {
    sx: (tx - ty) * HW,
    sy: (tx + ty) * HH - elevation * ELEVATION_STEP,
  };
}

export function worldToScreen(
  sx: number,
  sy: number,
  camera: CameraState,
  canvasW: number,
  canvasH: number
): { x: number; y: number } {
  return {
    x: (sx - camera.x) * camera.zoom + canvasW / 2,
    y: (sy - camera.y) * camera.zoom + canvasH / 2,
  };
}

export function screenToWorld(
  px: number,
  py: number,
  camera: CameraState,
  canvasW: number,
  canvasH: number
): { sx: number; sy: number } {
  return {
    sx: (px - canvasW / 2) / camera.zoom + camera.x,
    sy: (py - canvasH / 2) / camera.zoom + camera.y,
  };
}

export function sampleHeightAt(state: GameState, fx: number, fy: number): number {
  const x0 = Math.max(0, Math.min(state.mapWidth - 1, Math.floor(fx)));
  const y0 = Math.max(0, Math.min(state.mapHeight - 1, Math.floor(fy)));
  const tx = Math.max(0, Math.min(1, fx - x0));
  const ty = Math.max(0, Math.min(1, fy - y0));

  const tile = state.tiles[y0][x0];
  if (tile.isBridge) return 1.0;

  const hNW = state.heights[y0][x0];
  const hNE = state.heights[y0][x0 + 1];
  const hSW = state.heights[y0 + 1][x0];
  const hSE = state.heights[y0 + 1][x0 + 1];

  const top = hNW * (1 - tx) + hNE * tx;
  const bot = hSW * (1 - tx) + hSE * tx;
  return top * (1 - ty) + bot * ty;
}

export function pickTileAtScreen(
  state: GameState,
  px: number,
  py: number,
  camera: CameraState,
  canvasW: number,
  canvasH: number
): GridPoint | null {
  const { sx, sy } = screenToWorld(px, py, camera, canvasW, canvasH);

  for (let elev = 3; elev >= 0; elev--) {
    const adjY = sy + elev * ELEVATION_STEP;
    const tx = Math.floor((sx / HW + adjY / HH) / 2);
    const ty = Math.floor((adjY / HH - sx / HW) / 2);
    if (inBounds(tx, ty, state.mapWidth, state.mapHeight)) {
      if (state.tiles[ty][tx].elevation === elev) {
        return { x: tx, y: ty };
      }
    }
  }

  const adjY = sy + ELEVATION_STEP;
  const tx = Math.floor((sx / HW + adjY / HH) / 2);
  const ty = Math.floor((adjY / HH - sx / HW) / 2);
  if (inBounds(tx, ty, state.mapWidth, state.mapHeight)) {
    return { x: tx, y: ty };
  }
  return null;
}

export function pickVehicleAtScreen(
  state: GameState,
  px: number,
  py: number,
  camera: CameraState,
  canvasW: number,
  canvasH: number
): Vehicle | null {
  let best: Vehicle | null = null;
  let bestDist = 28;
  for (const v of state.vehicles) {
    const h = sampleHeightAt(state, v.x, v.y);
    const w = tileToWorld(v.x, v.y, h);
    const altOffset = v.kind === 'airplane' ? v.altitude : 0;
    const s = worldToScreen(w.sx, w.sy + HH - 10 - altOffset, camera, canvasW, canvasH);
    const d = Math.hypot(s.x - px, s.y - py);
    if (d < bestDist) {
      bestDist = d;
      best = v;
    }
  }
  return best;
}

function drawIsoDiamond(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  fill: string,
  stroke?: string,
  lineWidth = 1.0
): void {
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + HW, cy + HH);
  ctx.lineTo(cx, cy + TILE_HEIGHT);
  ctx.lineTo(cx - HW, cy + HH);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function getWayRibi(
  state: GameState,
  x: number,
  y: number,
  mode: 'road' | 'rail' | 'power' | 'water'
): number {
  const check =
    mode === 'road'
      ? tileHasRoad
      : mode === 'rail'
      ? tileHasRail
      : mode === 'power'
      ? tileHasPowerNode
      : tileHasWaterNode;
  let ribi = 0;
  if (y > 0 && check(state.tiles[y - 1][x])) ribi |= 1;
  if (x < state.mapWidth - 1 && check(state.tiles[y][x + 1])) ribi |= 2;
  if (y < state.mapHeight - 1 && check(state.tiles[y + 1][x])) ribi |= 4;
  if (x > 0 && check(state.tiles[y][x - 1])) ribi |= 8;
  return ribi;
}

function getWaySlopeIndex(slopeMask: number, ribi: number): number | null {
  const isNS = (ribi & 5) !== 0 && (ribi & 10) === 0;
  const isEW = (ribi & 10) !== 0 && (ribi & 5) === 0;
  if (slopeMask === 3 && isNS) return 0;
  if (slopeMask === 6 && isEW) return 1;
  if (slopeMask === 9 && isEW) return 2;
  if (slopeMask === 12 && isNS) return 3;
  return null;
}

function vectorToSimDir(dx: number, dy: number): number {
  const sx = Math.sign(dx);
  const sy = Math.sign(dy);
  if (sx === 0 && sy > 0) return 0;
  if (sx < 0 && sy === 0) return 1;
  if (sx < 0 && sy > 0) return 2;
  if (sx > 0 && sy > 0) return 3;
  if (sx === 0 && sy < 0) return 4;
  if (sx > 0 && sy === 0) return 5;
  if (sx > 0 && sy < 0) return 6;
  if (sx < 0 && sy < 0) return 7;
  return 5;
}

function rightHandLaneOffset(dx: number, dy: number): { ox: number; oy: number } {
  const sx = Math.sign(dx);
  const sy = Math.sign(dy);
  // Scaled 2x for 128x64 HD pak128.Britain roads
  if (sx > 0 && sy === 0) return { ox: -8, oy: 4 };
  if (sx < 0 && sy === 0) return { ox: 8, oy: -4 };
  if (sx === 0 && sy > 0) return { ox: -8, oy: -4 };
  if (sx === 0 && sy < 0) return { ox: 8, oy: 4 };
  return { ox: 0, oy: 0 };
}

function computeDayLighting(timeOfDay: number): { nightFactor: number; sunsetFactor: number } {
  const h = ((timeOfDay % 24) + 24) % 24;
  let nightFactor = 0;
  if (h >= 20.5 || h < 4.8) {
    nightFactor = 1;
  } else if (h >= 17.5 && h < 20.5) {
    nightFactor = (h - 17.5) / 3.0;
  } else if (h >= 4.8 && h < 7.5) {
    nightFactor = 1 - (h - 4.8) / 2.7;
  }
  const duskBell = Math.exp(-Math.pow((h - 18.6) / 1.1, 2));
  const dawnBell = Math.exp(-Math.pow((h - 6.0) / 1.0, 2));
  const sunsetFactor = Math.max(duskBell, dawnBell * 0.78);
  return { nightFactor, sunsetFactor };
}

function isInsideUndergroundTunnel(state: GameState, fx: number, fy: number): boolean {
  const tx = Math.max(0, Math.min(state.mapWidth - 1, Math.round(fx)));
  const ty = Math.max(0, Math.min(state.mapHeight - 1, Math.round(fy)));
  const tile = state.tiles[ty][tx];
  return tile.isTunnel && tile.tunnelPortalDir === null;
}

interface SpriteDrawItem {
  atlas: LoadedAtlas;
  key: string;
  sx: number;
  sy: number;
  dx?: number;
  dy?: number;
}

function drawWithNight(
  ctx: CanvasRenderingContext2D,
  atlas: LoadedAtlas,
  key: string,
  sx: number,
  sy: number,
  nightGlowQueue: SpriteDrawItem[] | null,
  dx = 0,
  dy = 0
): boolean {
  const ok = drawPakSprite(ctx, atlas, key, sx, sy, dx, dy);
  if (ok && nightGlowQueue && atlas.nightImage) {
    nightGlowQueue.push({ atlas, key, sx, sy, dx, dy });
  }
  return ok;
}

export function renderIsometricWorld(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  canvasW: number,
  canvasH: number,
  opts: RenderOptions
): void {
  const {
    camera,
    hoverTile,
    dragPath,
    activeTool,
    buildVariants = DEFAULT_BUILD_VARIANTS,
    overlay,
    showGrid = false,
    selection,
    timeSec,
  } = opts;
  const pak = getLoadedPak();

  const { nightFactor, sunsetFactor } = computeDayLighting(state.dayCycle.timeOfDay);
  ctx.fillStyle = nightFactor > 0.5 ? '#060c1c' : '#0d1522';
  ctx.fillRect(0, 0, canvasW, canvasH);

  if (!pak) {
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 14px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      'Carregando gráficos HD Simutrans pak128.Britain...',
      canvasW / 2,
      canvasH / 2
    );
    return;
  }

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(canvasW / 2, canvasH / 2);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);

  const era = getEraFromYear(state.simYear);
  const waterFrame = Math.floor(timeSec * 2.2) % 4;
  const windFrame = Math.floor(timeSec * 8) % 6;
  const showAllWaterPipes =
    overlay === 'water' || activeTool === 'water_pipe' || activeTool === 'water_plant';
  const collectNightGlow = nightFactor > 0.04;
  const nightGlowQueue: SpriteDrawItem[] | null = collectNightGlow ? [] : null;
  const runwayBeacons: Array<{ sx: number; sy: number; phase: number }> = [];
  const lightPools: Array<{ sx: number; sy: number; r: number; color: string }> = [];

  const dragSet = new Set<string>();
  for (const p of dragPath) dragSet.add(`${p.x},${p.y}`);

  // Group ground/water vehicles + civilian city cars by rounded depth; separate airplanes into Sky Layer!
  const vehiclesByDepth = new Map<number, Vehicle[]>();
  const carsByDepth = new Map<number, CityCar[]>();
  const airplanes: Vehicle[] = [];
  const trains: Vehicle[] = [];

  for (const v of state.vehicles) {
    if (v.kind === 'airplane') {
      airplanes.push(v);
      continue;
    }
    const depth = Math.max(
      0,
      Math.min(state.mapWidth + state.mapHeight - 2, Math.floor(v.x + v.y + 0.5))
    );
    const list = vehiclesByDepth.get(depth);
    if (list) list.push(v);
    else vehiclesByDepth.set(depth, [v]);
    if (v.kind === 'passenger_train' || v.kind === 'freight_train') trains.push(v);
  }
  for (const list of vehiclesByDepth.values()) {
    if (list.length > 1) list.sort((a, b) => a.x + a.y - (b.x + b.y));
  }

  for (const car of state.cityCars) {
    const depth = Math.max(
      0,
      Math.min(state.mapWidth + state.mapHeight - 2, Math.floor(car.x + car.y + 0.5))
    );
    const list = carsByDepth.get(depth);
    if (list) list.push(car);
    else carsByDepth.set(depth, [car]);
  }
  for (const list of carsByDepth.values()) {
    if (list.length > 1) list.sort((a, b) => a.x + a.y - (b.x + b.y));
  }

  const pad = 260;
  const minWx = camera.x - canvasW / (2 * camera.zoom) - pad;
  const maxWx = camera.x + canvasW / (2 * camera.zoom) + pad;
  const minWy = camera.y - canvasH / (2 * camera.zoom) - pad;
  const maxWy = camera.y + canvasH / (2 * camera.zoom) + pad;

  const w = state.mapWidth;
  const h = state.mapHeight;

  // ============================================================================
  // PASS 1: ALL TERRAIN, WATER, OVERLAYS, WATER PIPES, RUNWAYS, ROADS, RAIL BEDS & BRIDGES-BACK
  // Because ALL ground & way surfaces are rendered completely in Pass 1,
  // vehicles & city cars in Pass 2 NEVER flicker or get clipped by adjacent tiles!
  // ============================================================================
  for (let depth = 0; depth <= w + h - 2; depth++) {
    const xStart = Math.max(0, depth - (h - 1));
    const xEnd = Math.min(w - 1, depth);

    for (let x = xStart; x <= xEnd; x++) {
      const y = depth - x;
      const tile = state.tiles[y][x];
      const { sx, sy } = tileToWorld(x, y, tile.elevation);

      if (sx < minWx || sx > maxWx || sy < minWy || sy > maxWy) continue;

      // 1A. Sloped terrain or animated water
      if (tile.terrain === 'water') {
        const deep =
          x > 0 &&
          y > 0 &&
          x < w - 1 &&
          y < h - 1 &&
          state.tiles[y - 1][x].terrain === 'water' &&
          state.tiles[y + 1][x].terrain === 'water';
        drawPakSprite(ctx, pak.ground, `water_d${deep ? 1 : 0}_f${waterFrame}`, sx, sy);
      } else {
        const tileKey = `tile_${tile.climate}_s${tile.slopeMask}`;
        if (!drawPakSprite(ctx, pak.ground, tileKey, sx, sy)) {
          drawPakSprite(ctx, pak.ground, `tile_grass_s${tile.slopeMask}`, sx, sy);
        }
      }

      if ((x === w - 1 || y === h - 1) && tile.elevation > 0) {
        drawMapEdgeEarth(ctx, tile, sx, sy, x === w - 1, y === h - 1);
      }

      // 1B. Map Overlays
      if (overlay !== 'none') {
        drawTileOverlay(ctx, state, tile, sx, sy, overlay);
      }

      // 1C. Treated Water Distribution Pipelines
      if (tile.waterPipe) {
        const showPipe =
          showAllWaterPipes ||
          (tile.road === 'none' &&
            tile.rail === 'none' &&
            tile.building === 'none' &&
            tile.station === 'none' &&
            tile.airportPart === 'none');
        if (showPipe) {
          drawWaterPipeSegment(ctx, state, tile, sx, sy, showAllWaterPipes);
        }
      }

      // 1D. Airport Runway Surface
      if (tile.airportPart === 'runway') {
        drawWithNight(ctx, pak.ways, 'runway_r10', sx, sy, nightGlowQueue);
        if (collectNightGlow) {
          runwayBeacons.push({ sx, sy, phase: (x + y) * 0.7 });
        }
      }

      // 1E. Underground Tunnel Bore Indicator (interior tiles stay covered by hillside!)
      if (tile.isTunnel && tile.tunnelPortalDir === null) {
        drawUndergroundTunnelHint(
          ctx,
          state,
          tile,
          sx,
          sy,
          activeTool === 'tunnel' || overlay === 'logistics'
        );
      } else if (tile.isBridge) {
        // 1F. Bridge Back Deck (respecting player-chosen bridge variant!)
        const bridgePos = tileToWorld(x, y, 1);
        const axisIdx = tile.bridgeAxis === 'ew' ? 1 : 0;
        const brSprite = tile.bridgeStyle
          ? BRIDGE_VARIANTS[tile.bridgeStyle].sprite
          : tile.rail !== 'none'
          ? 'bridge_rail'
          : era === 0
          ? 'bridge_classic_road'
          : 'bridge_road';
        drawWithNight(
          ctx,
          pak.ways,
          `${brSprite}_b${axisIdx}`,
          bridgePos.sx,
          bridgePos.sy,
          nightGlowQueue
        );
      } else {
        // 1G. Surface Roads, Rail Beds & Level Crossings
        const isCrossing = tile.road !== 'none' && tile.rail !== 'none' && tile.station === 'none';
        if (isCrossing) {
          const roadRibi = getWayRibi(state, x, y, 'road');
          const roadStyle = tile.road === 'highway' ? 'highway' : 'city_road';
          const railStyle = era === 0 ? 'rail_wood' : 'rail_concrete';
          const roadEW = (roadRibi & 10) !== 0 && (roadRibi & 5) === 0;
          drawWithNight(ctx, pak.ways, `${roadStyle}_r${roadEW ? 10 : 5}`, sx, sy, nightGlowQueue);
          drawWithNight(ctx, pak.ways, `${railStyle}_r${roadEW ? 5 : 10}`, sx, sy, nightGlowQueue);
        } else {
          if (tile.road !== 'none' && tile.station !== 'freight_terminal') {
            drawPakRoadSurface(ctx, state, pak, tile, sx, sy, era, nightGlowQueue);
          }
          if (tile.rail !== 'none') {
            drawPakRailSurface(ctx, state, pak, tile, sx, sy, era, nightGlowQueue);
          }
        }
      }

      // 1H. Hover / Drag / Selection tile highlight
      const isDrag = dragSet.has(`${x},${y}`);
      const isHover = hoverTile?.x === x && hoverTile?.y === y;
      const isSelectedTile = selection?.kind === 'tile' && selection.x === x && selection.y === y;

      if (isDrag) {
        const col =
          activeTool === 'powerline'
            ? 'rgba(250, 204, 21, 0.34)'
            : activeTool === 'tunnel'
            ? 'rgba(245, 158, 11, 0.38)'
            : activeTool === 'water_pipe'
            ? 'rgba(56, 189, 248, 0.38)'
            : 'rgba(56, 189, 248, 0.32)';
        const stCol =
          activeTool === 'powerline'
            ? '#facc15'
            : activeTool === 'tunnel'
            ? '#f59e0b'
            : '#38bdf8';
        drawIsoDiamond(ctx, sx, sy, col, stCol, 2.0);
      } else if (isHover) {
        const hoverCol =
          activeTool === 'bulldoze'
            ? 'rgba(248, 113, 113, 0.36)'
            : activeTool === 'subsidize_industry'
            ? 'rgba(192, 132, 252, 0.36)'
            : activeTool === 'tunnel'
            ? 'rgba(245, 158, 11, 0.36)'
            : activeTool === 'airport'
            ? 'rgba(99, 102, 241, 0.36)'
            : activeTool === 'water_plant' || activeTool === 'water_pipe'
            ? 'rgba(56, 189, 248, 0.35)'
            : 'rgba(250, 204, 21, 0.28)';
        const strokeCol =
          activeTool === 'bulldoze'
            ? '#f87171'
            : activeTool === 'subsidize_industry'
            ? '#c084fc'
            : activeTool === 'tunnel'
            ? '#f59e0b'
            : activeTool === 'airport'
            ? '#818cf8'
            : activeTool === 'water_plant' || activeTool === 'water_pipe'
            ? '#38bdf8'
            : '#facc15';
        drawIsoDiamond(ctx, sx, sy, hoverCol, strokeCol, 2.0);
      } else if (isSelectedTile) {
        drawIsoDiamond(ctx, sx, sy, 'rgba(56, 189, 248, 0.2)', '#38bdf8', 2.0);
      }
    }
  }

  // Optional 3D Terrain Relief Mesh Grid (follows exact heights[vy][vx] vertices!)
  if (showGrid) {
    drawTerrainReliefGrid(ctx, state, minWx, maxWx, minWy, maxWy);
  }

  // Airport 3x2 placement footprint preview
  if (hoverTile && activeTool === 'airport') {
    for (let oy = 0; oy < 2; oy++) {
      for (let ox = 0; ox < 3; ox++) {
        const tx = hoverTile.x + ox;
        const ty = hoverTile.y + oy;
        if (!inBounds(tx, ty, w, h)) continue;
        const t = state.tiles[ty][tx];
        const { sx, sy } = tileToWorld(tx, ty, t.elevation);
        const fill =
          oy === 0 ? 'rgba(99, 102, 241, 0.32)' : 'rgba(56, 189, 248, 0.28)';
        const stroke = oy === 0 ? '#818cf8' : '#38bdf8';
        drawIsoDiamond(ctx, sx, sy, fill, stroke, 1.8);
      }
    }
  }

  // ============================================================================
  // PASS 2: DEPTH-SORTED VERTICAL STRUCTURES, TUNNEL PORTALS, VEHICLES, CITY CARS & FRONT LAYERS
  // ============================================================================
  for (let depth = 0; depth <= w + h - 2; depth++) {
    const xStart = Math.max(0, depth - (h - 1));
    const xEnd = Math.min(w - 1, depth);
    const frontQueue: SpriteDrawItem[] = [];

    for (let x = xStart; x <= xEnd; x++) {
      const y = depth - x;
      const tile = state.tiles[y][x];
      const { sx, sy } = tileToWorld(x, y, tile.elevation);

      if (sx < minWx || sx > maxWx || sy < minWy || sy > maxWy) continue;

      // 2A. Tunnel Portals, Bridge Front Trusses, Crossings, Catenary, Signals & Traffic Lights
      if (tile.isTunnel && tile.tunnelPortalDir !== null) {
        const prefix = tile.tunnelStyle
          ? TUNNEL_VARIANTS[tile.tunnelStyle].sprite
          : tile.tunnelMode === 'rail'
          ? 'tunnel_rail'
          : 'tunnel_road';
        drawWithNight(
          ctx,
          pak.ways,
          `${prefix}_b${tile.tunnelPortalDir}`,
          sx,
          sy,
          nightGlowQueue
        );
        frontQueue.push({
          atlas: pak.ways,
          key: `${prefix}_f${tile.tunnelPortalDir}`,
          sx,
          sy,
        });
      } else if (tile.isBridge) {
        const bridgePos = tileToWorld(x, y, 1);
        const axisIdx = tile.bridgeAxis === 'ew' ? 1 : 0;
        const brSprite = tile.bridgeStyle
          ? BRIDGE_VARIANTS[tile.bridgeStyle].sprite
          : tile.rail !== 'none'
          ? 'bridge_rail'
          : era === 0
          ? 'bridge_classic_road'
          : 'bridge_road';
        frontQueue.push({
          atlas: pak.ways,
          key: `${brSprite}_f${axisIdx}`,
          sx: bridgePos.sx,
          sy: bridgePos.sy,
        });
      } else if (!tile.isTunnel) {
        const isCrossing = tile.road !== 'none' && tile.rail !== 'none' && tile.station === 'none';
        if (isCrossing) {
          const railRibi = getWayRibi(state, x, y, 'rail');
          const roadRibi = getWayRibi(state, x, y, 'road');
          const roadEW = (roadRibi & 10) !== 0 && (roadRibi & 5) === 0;
          if (tile.electrified) {
            drawPakSprite(ctx, pak.ways, `catenary_r${roadEW ? 5 : 10}`, sx, sy);
          }
          const trainNear = trains.some((tr) => Math.abs(tr.x - x) + Math.abs(tr.y - y) < 2.6);
          const dirIdx = (railRibi & 10) !== 0 ? 1 : 0;
          drawWithNight(
            ctx,
            pak.ways,
            trainNear ? `crossing_${4 + dirIdx}` : `crossing_${dirIdx}`,
            sx,
            sy,
            nightGlowQueue
          );
          frontQueue.push({
            atlas: pak.ways,
            key: trainNear ? `crossing_${6 + dirIdx}` : `crossing_${2 + dirIdx}`,
            sx,
            sy,
          });
        } else {
          if (tile.road !== 'none' && tile.station !== 'freight_terminal') {
            drawPakRoadProps(ctx, state, pak, tile, sx, sy, nightGlowQueue);
            if (collectNightGlow && tile.cityId !== null && (x + y) % 2 === 0) {
              lightPools.push({ sx, sy: sy + HH, r: 28, color: 'rgba(255, 214, 110, 0.24)' });
            }
          }
          if (tile.rail !== 'none') {
            drawPakRailProps(ctx, state, pak, tile, sx, sy, nightGlowQueue);
          }
        }
      }

      // 2B. Airport Buildings, Stations, Utilities, Civic Agencies, Multi-Tile Industries, Buildings & Trees
      if (tile.airportPart === 'tower') {
        drawWithNight(ctx, pak.buildings, 'airport_tower', sx, sy, nightGlowQueue);
      } else if (tile.airportPart === 'terminal') {
        drawWithNight(ctx, pak.buildings, 'airport_terminal', sx, sy, nightGlowQueue);
      } else if (tile.station !== 'none' && tile.station !== 'airport') {
        drawPakStation(ctx, state, pak, tile, sx, sy, era, frontQueue, nightGlowQueue);
      } else if (tile.building === 'power_plant' && tile.powerPlantId) {
        drawPakPowerPlant(ctx, state, pak, tile, sx, sy, windFrame, timeSec, nightGlowQueue);
      } else if (tile.building === 'water_plant' && tile.waterPlantId) {
        drawPakWaterPlant(ctx, state, pak, tile, sx, sy, nightGlowQueue);
      } else if (tile.building === 'civic' && tile.civicFacilityId) {
        drawPakCivicFacility(ctx, state, pak, tile, sx, sy, nightGlowQueue);
      } else if (tile.building === 'border_customs') {
        drawWithNight(ctx, pak.buildings, 'border_customs', sx, sy, nightGlowQueue);
      } else if (tile.building === 'industry' && tile.industryId) {
        drawPakIndustry(ctx, state, pak, tile, sx, sy, timeSec, nightGlowQueue);
      } else if (tile.building !== 'none') {
        drawPakUrbanBuilding(ctx, pak, tile, sx, sy, era, nightGlowQueue);
      } else if (
        tile.terrain === 'forest' &&
        tile.road === 'none' &&
        tile.rail === 'none' &&
        tile.airportPart === 'none' &&
        !tile.isTunnel &&
        tile.slopeMask === 0
      ) {
        const tIdx = tile.treeSeed % 2;
        drawPakSprite(ctx, pak.buildings, `tree_${tIdx}`, sx, sy);
        if ((tile.treeSeed & 1) === 1 && !tile.powerline) {
          drawPakSprite(ctx, pak.buildings, `tree_${(tIdx + 1) % 2}`, sx, sy, -18, -7);
        }
      }

      // 2C. Overhead High-Voltage Powerlines
      if (tile.powerline) {
        const pRibi = getWayRibi(state, x, y, 'power');
        if (tile.terrain === 'water') {
          const isEW = (pRibi & 10) !== 0 && (pRibi & 5) === 0;
          const bPos = tileToWorld(x, y, 1);
          frontQueue.push({
            atlas: pak.ways,
            key: `powerbridge_${isEW ? 1 : 0}`,
            sx: bPos.sx,
            sy: bPos.sy,
          });
        } else {
          const pSlope = getWaySlopeIndex(tile.slopeMask, pRibi);
          frontQueue.push({
            atlas: pak.ways,
            key: pSlope !== null ? `powerline_slope${pSlope}` : `powerline_r${pRibi}`,
            sx,
            sy,
          });
        }
      }
    }

    // 2D. Civilian City Cars & Commercial Fleet Vehicles at this depth (zero flicker!)
    const depthCars = carsByDepth.get(depth);
    if (depthCars) {
      for (const car of depthCars) {
        drawPakCityCar(ctx, state, pak, car, nightGlowQueue);
      }
    }

    const depthVehicles = vehiclesByDepth.get(depth);
    if (depthVehicles) {
      for (const v of depthVehicles) {
        drawPakVehicle(
          ctx,
          state,
          pak,
          v,
          selection?.kind === 'vehicle' && selection.id === v.id,
          nightGlowQueue
        );
      }
    }

    // 2E. Front canopies, tunnel front portals, bridge trusses, crossing gates & overhead powerlines
    for (const item of frontQueue) {
      drawWithNight(ctx, item.atlas, item.key, item.sx, item.sy, nightGlowQueue, item.dx ?? 0, item.dy ?? 0);
    }
  }

  // ============================================================================
  // PASS 3: SKY LAYER — FLYING AIRPLANES + GROUND SHADOWS
  // Always soar cleanly over hills, bridges, powerlines & skyscrapers!
  // ============================================================================
  airplanes.sort((a, b) => a.x + a.y - (b.x + b.y));
  for (const plane of airplanes) {
    drawPakAirplane(
      ctx,
      state,
      pak,
      plane,
      selection?.kind === 'vehicle' && selection.id === plane.id,
      nightGlowQueue
    );
  }

  // ============================================================================
  // PASS 4: DAY/NIGHT ATMOSPHERIC TINT + EMISSIVE NIGHT GLOW LAYER
  // ============================================================================
  if (sunsetFactor > 0.02 || nightFactor > 0.02) {
    ctx.save();
    ctx.setTransform(window.devicePixelRatio || 1, 0, 0, window.devicePixelRatio || 1, 0, 0);
    if (sunsetFactor > 0.02) {
      ctx.fillStyle = `rgba(249, 115, 22, ${(sunsetFactor * 0.16).toFixed(3)})`;
      ctx.fillRect(0, 0, canvasW, canvasH);
    }
    if (nightFactor > 0.02) {
      ctx.fillStyle = `rgba(5, 13, 38, ${(nightFactor * 0.56).toFixed(3)})`;
      ctx.fillRect(0, 0, canvasW, canvasH);
    }
    ctx.restore();

    if (nightGlowQueue && nightGlowQueue.length > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, nightFactor * 1.15);
      for (const item of nightGlowQueue) {
        drawPakNightSprite(
          ctx,
          item.atlas,
          item.key,
          item.sx,
          item.sy,
          item.dx ?? 0,
          item.dy ?? 0
        );
      }

      // Soft warm streetlamp, headlight & airport runway glow at night
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const lp of lightPools) {
        const grad = ctx.createRadialGradient(lp.sx, lp.sy, 2, lp.sx, lp.sy, lp.r);
        grad.addColorStop(0, lp.color);
        grad.addColorStop(1, 'rgba(255, 200, 90, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(lp.sx, lp.sy, lp.r, 0, Math.PI * 2);
        ctx.fill();
      }
      // Subtle headlight pools for active road vehicles & civilian city cars
      for (const car of state.cityCars) {
        if (isInsideUndergroundTunnel(state, car.x, car.y)) continue;
        const hVal = sampleHeightAt(state, car.x, car.y);
        const { sx, sy } = tileToWorld(car.x, car.y, hVal);
        const lane = rightHandLaneOffset(car.facingX, car.facingY);
        ctx.fillStyle = `rgba(255, 245, 165, ${(0.34 * nightFactor).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sx + lane.ox + car.facingX * 10, sy + HH + lane.oy + car.facingY * 5, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      // Blinking aircraft wingtip navigation strobes
      for (const plane of airplanes) {
        const hVal = sampleHeightAt(state, plane.x, plane.y);
        const { sx, sy } = tileToWorld(plane.x, plane.y, hVal);
        const blink = Math.sin(timeSec * 8 + plane.x) > 0.2;
        if (blink) {
          ctx.fillStyle = 'rgba(248, 113, 113, 0.9)';
          ctx.beginPath();
          ctx.arc(sx - 14, sy + HH - 12 - plane.altitude, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(74, 222, 128, 0.9)';
          ctx.beginPath();
          ctx.arc(sx + 14, sy + HH - 12 - plane.altitude, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // Subtle animated airport runway edge beacons at night
      for (const b of runwayBeacons) {
        const pulse = 0.55 + 0.45 * Math.sin(timeSec * 4.5 + b.phase);
        ctx.fillStyle = `rgba(250, 204, 21, ${(pulse * nightFactor).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(b.sx - 24, b.sy + HH - 12, 2.8, 0, Math.PI * 2);
        ctx.arc(b.sx + 24, b.sy + HH + 12, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // Catchment preview when placing stations, airport, power, water, or civic agencies
  if (
    hoverTile &&
    (activeTool === 'bus_terminal' ||
      activeTool === 'freight_terminal' ||
      activeTool === 'train_station' ||
      activeTool === 'river_port' ||
      activeTool === 'airport' ||
      activeTool === 'power_plant' ||
      activeTool === 'powerline' ||
      activeTool === 'water_plant' ||
      activeTool === 'water_pipe' ||
      activeTool === 'police' ||
      activeTool === 'fire_station' ||
      activeTool === 'ibama' ||
      activeTool === 'sewage_plant')
  ) {
    const isPower = activeTool === 'power_plant' || activeTool === 'powerline';
    const isWater = activeTool === 'water_plant' || activeTool === 'water_pipe';
    const isCivic =
      activeTool === 'police' ||
      activeTool === 'fire_station' ||
      activeTool === 'ibama' ||
      activeTool === 'sewage_plant';
    const radius = isCivic
      ? CIVIC_META[activeTool].radius
      : isPower
      ? POWER_CATCHMENT_RADIUS
      : isWater
      ? WATER_CATCHMENT_RADIUS
      : activeTool === 'airport'
      ? STATION_CATCHMENT_RADIUS + 3
      : STATION_CATCHMENT_RADIUS;
    const stroke = isCivic
      ? CIVIC_META[activeTool].color
      : isPower
      ? 'rgba(250, 204, 21, 0.45)'
      : activeTool === 'airport'
      ? 'rgba(129, 140, 248, 0.5)'
      : 'rgba(56, 189, 248, 0.45)';
    const fill = isCivic
      ? `${CIVIC_META[activeTool].color}33`
      : isPower
      ? 'rgba(250, 204, 21, 0.18)'
      : activeTool === 'airport'
      ? 'rgba(99, 102, 241, 0.16)'
      : 'rgba(56, 189, 248, 0.2)';
    drawCatchmentPreview(ctx, state, hoverTile.x, hoverTile.y, radius, fill, stroke);
  }

  if (overlay === 'logistics' || selection?.kind === 'vehicle') {
    drawActiveRoutePaths(ctx, state, selection?.kind === 'vehicle' ? selection.id : null);
  }

  // ============================================================================
  // PASS 5: WORLD-SPACE LABELS, BADGES & FLOATING POPUPS (Crisp above night lighting)
  // ============================================================================
  ctx.imageSmoothingEnabled = true;
  for (const city of state.cities) {
    const t = state.tiles[city.centerY][city.centerX];
    const { sx, sy } = tileToWorld(city.centerX, city.centerY, t.elevation);
    const isSel = selection?.kind === 'city' && selection.id === city.id;
    drawCityLabel(
      ctx,
      city.name,
      city.population,
      city.color,
      city.powered,
      city.watered,
      sx,
      sy - 62,
      isSel
    );
  }

  // External Border Gateway Nameplate
  {
    const gx = state.external.gatewayX;
    const gy = state.external.gatewayY;
    const t = state.tiles[gy][gx];
    const { sx, sy } = tileToWorld(gx, gy, t.elevation);
    const isSel = selection?.kind === 'border';
    drawBorderLabel(ctx, sx, sy - 68, state.external.tradeBalance, isSel);
  }

  // Station waiting badges
  for (const st of state.stations) {
    const t = state.tiles[st.y][st.x];
    const { sx, sy } = tileToWorld(st.x, st.y, t.elevation);
    const totalWait =
      st.waiting.passengers +
      st.waiting.grains +
      st.waiting.food +
      st.waiting.ore +
      st.waiting.steel +
      st.waiting.goods +
      st.waiting.timber;
    if (totalWait >= 6 || (selection?.kind === 'station' && selection.id === st.id)) {
      drawStationWaitBadge(ctx, sx, sy - 38, Math.round(totalWait), st.type);
    }
  }

  // Floating revenue / build cost popups
  for (const ft of state.floatingTexts) {
    const hVal = sampleHeightAt(state, ft.x, ft.y);
    const { sx, sy } = tileToWorld(ft.x, ft.y, hVal);
    const p = ft.life / ft.maxLife;
    const alpha = p < 0.2 ? p / 0.2 : 1 - (p - 0.2) / 0.8;
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#020617';
    ctx.fillText(ft.text, sx + 1.5, sy - 56 - p * 34 + 1.5);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, sx, sy - 56 - p * 34);
    ctx.restore();
  }

  // Drag build cost tooltip (exact cost based on selected build variants!)
  if (dragPath.length > 0 && activeTool !== 'inspect') {
    const last = dragPath[dragPath.length - 1];
    const lt = state.tiles[last.y][last.x];
    const { sx, sy } = tileToWorld(last.x, last.y, lt.elevation);
    let estCost = 0;
    for (const p of dragPath) {
      const tile = state.tiles[p.y][p.x];
      let base = BUILD_COSTS[activeTool];
      let bridgeAdd = 0;
      if (activeTool === 'street') {
        base = ROAD_VARIANTS[buildVariants.street].cost;
        if (tile.terrain === 'water' && (!tile.isBridge || tile.bridgeStyle !== buildVariants.roadBridge)) {
          bridgeAdd = BRIDGE_VARIANTS[buildVariants.roadBridge].surcharge;
        }
      } else if (activeTool === 'highway') {
        base = ROAD_VARIANTS[buildVariants.highway].cost;
        if (tile.terrain === 'water' && (!tile.isBridge || tile.bridgeStyle !== buildVariants.roadBridge)) {
          bridgeAdd = BRIDGE_VARIANTS[buildVariants.roadBridge].surcharge;
        }
      } else if (activeTool === 'rail') {
        base = RAIL_VARIANTS[buildVariants.rail].cost;
        if (tile.terrain === 'water' && (!tile.isBridge || tile.bridgeStyle !== buildVariants.railBridge)) {
          bridgeAdd = BRIDGE_VARIANTS[buildVariants.railBridge].surcharge;
        }
      } else if (activeTool === 'tunnel') {
        base = TUNNEL_VARIANTS[buildVariants.tunnel].cost;
      } else if (tile.terrain === 'water' && !tile.isBridge) {
        bridgeAdd = BRIDGE_SURCHARGE;
      }
      estCost += base + bridgeAdd;
    }
    drawPillLabel(ctx, sx, sy - 44, `R$ ${estCost.toLocaleString('pt-BR')}`, '#0f172a', '#38bdf8');
  }

  ctx.restore();
}

function drawTerrainReliefGrid(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  minWx: number,
  maxWx: number,
  minWy: number,
  maxWy: number
): void {
  const w = state.mapWidth;
  const h = state.mapHeight;
  const heights = state.heights;

  const vtxPos = (vx: number, vy: number) => {
    const vh = heights[vy][vx];
    return {
      x: (vx - vy) * HW,
      y: (vx + vy) * HH - vh * ELEVATION_STEP,
      vh,
    };
  };

  ctx.save();
  ctx.lineWidth = 1.15;

  // Flat grid lines (batched for 60fps performance)
  ctx.beginPath();
  for (let vy = 0; vy <= h; vy++) {
    for (let vx = 0; vx <= w; vx++) {
      const p0 = vtxPos(vx, vy);
      if (p0.x < minWx - 130 || p0.x > maxWx + 130 || p0.y < minWy - 80 || p0.y > maxWy + 80) continue;
      if (vx < w) {
        const p1 = vtxPos(vx + 1, vy);
        if (p0.vh === p1.vh) {
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
        }
      }
      if (vy < h) {
        const p2 = vtxPos(vx, vy + 1);
        if (p0.vh === p2.vh) {
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p2.x, p2.y);
        }
      }
    }
  }
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.34)';
  ctx.stroke();

  // Sloped relief edges highlighted in golden amber so slopes/hills pop out clearly!
  ctx.beginPath();
  for (let vy = 0; vy <= h; vy++) {
    for (let vx = 0; vx <= w; vx++) {
      const p0 = vtxPos(vx, vy);
      if (p0.x < minWx - 130 || p0.x > maxWx + 130 || p0.y < minWy - 80 || p0.y > maxWy + 80) continue;
      if (vx < w) {
        const p1 = vtxPos(vx + 1, vy);
        if (p0.vh !== p1.vh) {
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
        }
      }
      if (vy < h) {
        const p2 = vtxPos(vx, vy + 1);
        if (p0.vh !== p2.vh) {
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p2.x, p2.y);
        }
      }
    }
  }
  ctx.lineWidth = 1.65;
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.68)';
  ctx.stroke();

  // Subtle contour vertex dots on elevated hills (vh >= 2)
  ctx.fillStyle = 'rgba(56, 189, 248, 0.72)';
  for (let vy = 0; vy <= h; vy++) {
    for (let vx = 0; vx <= w; vx++) {
      const vh = heights[vy][vx];
      if (vh < 2) continue;
      const p0 = vtxPos(vx, vy);
      if (p0.x < minWx || p0.x > maxWx || p0.y < minWy || p0.y > maxWy) continue;
      ctx.fillRect(p0.x - 1.8, p0.y - 1.8, 3.6, 3.6);
    }
  }

  ctx.restore();
}

function drawUndergroundTunnelHint(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  tile: Tile,
  sx: number,
  sy: number,
  emphasized: boolean
): void {
  const mode = tile.tunnelMode === 'rail' ? 'rail' : 'road';
  const ribi = getWayRibi(state, tile.x, tile.y, mode);
  const cx = sx;
  const cy = sy + HH;
  const pts: Array<{ x: number; y: number }> = [];
  if (ribi & 1) pts.push({ x: sx + HW * 0.5, y: sy + HH * 0.5 });
  if (ribi & 2) pts.push({ x: sx + HW * 0.5, y: sy + HH * 1.5 });
  if (ribi & 4) pts.push({ x: sx - HW * 0.5, y: sy + HH * 1.5 });
  if (ribi & 8) pts.push({ x: sx - HW * 0.5, y: sy + HH * 0.5 });

  ctx.save();
  ctx.setLineDash([8, 6]);
  ctx.strokeStyle =
    tile.tunnelMode === 'rail'
      ? emphasized
        ? 'rgba(16, 185, 129, 0.85)'
        : 'rgba(16, 185, 129, 0.32)'
      : emphasized
      ? 'rgba(245, 158, 11, 0.85)'
      : 'rgba(245, 158, 11, 0.32)';
  ctx.lineWidth = emphasized ? 5 : 3;
  ctx.beginPath();
  for (const p of pts) {
    ctx.moveTo(cx, cy);
    ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
  ctx.restore();
}

function drawWaterPipeSegment(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  tile: Tile,
  sx: number,
  sy: number,
  emphasized: boolean
): void {
  const ribi = getWayRibi(state, tile.x, tile.y, 'water');
  const cx = sx;
  const cy = sy + HH;
  const pts: Array<{ x: number; y: number }> = [];
  if (ribi & 1) pts.push({ x: sx + HW * 0.5, y: sy + HH * 0.5 });
  if (ribi & 2) pts.push({ x: sx + HW * 0.5, y: sy + HH * 1.5 });
  if (ribi & 4) pts.push({ x: sx - HW * 0.5, y: sy + HH * 1.5 });
  if (ribi & 8) pts.push({ x: sx - HW * 0.5, y: sy + HH * 0.5 });

  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = tile.watered ? (emphasized ? '#38bdf8' : '#0284c7') : '#64748b';
  ctx.lineWidth = emphasized ? 7 : 4.2;
  ctx.beginPath();
  if (pts.length === 0) {
    ctx.arc(cx, cy, emphasized ? 5 : 3.5, 0, Math.PI * 2);
  } else {
    for (const p of pts) {
      ctx.moveTo(cx, cy);
      ctx.lineTo(p.x, p.y);
    }
  }
  ctx.stroke();

  ctx.strokeStyle = tile.watered ? '#bae6fd' : '#94a3b8';
  ctx.lineWidth = emphasized ? 2.4 : 1.4;
  ctx.stroke();
  ctx.restore();
}

function drawMapEdgeEarth(
  ctx: CanvasRenderingContext2D,
  tile: Tile,
  sx: number,
  sy: number,
  isEastEdge: boolean,
  isSouthEdge: boolean
): void {
  const drop = tile.elevation * ELEVATION_STEP;
  if (isSouthEdge) {
    ctx.beginPath();
    ctx.moveTo(sx - HW, sy + HH);
    ctx.lineTo(sx, sy + TILE_HEIGHT);
    ctx.lineTo(sx, sy + TILE_HEIGHT + drop);
    ctx.lineTo(sx - HW, sy + HH + drop);
    ctx.closePath();
    ctx.fillStyle = '#5c4b37';
    ctx.fill();
  }
  if (isEastEdge) {
    ctx.beginPath();
    ctx.moveTo(sx, sy + TILE_HEIGHT);
    ctx.lineTo(sx + HW, sy + HH);
    ctx.lineTo(sx + HW, sy + HH + drop);
    ctx.lineTo(sx, sy + TILE_HEIGHT + drop);
    ctx.closePath();
    ctx.fillStyle = '#433527';
    ctx.fill();
  }
}

function drawPakRoadSurface(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  pak: PakAssets,
  tile: Tile,
  sx: number,
  sy: number,
  era: number,
  nightGlowQueue: SpriteDrawItem[] | null
): void {
  let ribi = getWayRibi(state, tile.x, tile.y, 'road');
  if (tile.station === 'bus_terminal') {
    const isEW = (ribi & 10) !== 0 && (ribi & 5) === 0;
    ribi = isEW ? 10 : 5;
  }
  const slopeIdx = getWaySlopeIndex(tile.slopeMask, ribi);
  let style = 'city_road';
  if (tile.roadStyle) {
    style = ROAD_VARIANTS[tile.roadStyle].sprite;
  } else if (tile.road === 'highway') {
    style = 'highway';
  } else if (tile.cityId !== null) {
    style = 'city_road';
  } else {
    style = era === 0 ? 'cobble' : 'highway';
  }

  if (slopeIdx !== null) {
    drawWithNight(ctx, pak.ways, `${style}_slope${slopeIdx}`, sx, sy, nightGlowQueue);
  } else {
    drawWithNight(ctx, pak.ways, `${style}_r${ribi}`, sx, sy, nightGlowQueue);
  }
}

function drawPakRoadProps(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  pak: PakAssets,
  tile: Tile,
  sx: number,
  sy: number,
  nightGlowQueue: SpriteDrawItem[] | null
): void {
  const ribi = getWayRibi(state, tile.x, tile.y, 'road');
  if (
    tile.cityId !== null &&
    tile.slopeMask === 0 &&
    tile.station === 'none' &&
    (ribi === 15 || ribi === 7 || ribi === 11 || ribi === 13 || ribi === 14)
  ) {
    drawWithNight(ctx, pak.ways, 'tlight_0', sx, sy, nightGlowQueue);
  }
  if (tile.road === 'toll') {
    const isEW = (ribi & 10) !== 0 && (ribi & 5) === 0;
    drawWithNight(ctx, pak.ways, isEW ? 'tollgate_1' : 'tollgate_0', sx, sy, nightGlowQueue);
  }
}

function drawPakRailSurface(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  pak: PakAssets,
  tile: Tile,
  sx: number,
  sy: number,
  era: number,
  nightGlowQueue: SpriteDrawItem[] | null
): void {
  let ribi = getWayRibi(state, tile.x, tile.y, 'rail');
  if (tile.station === 'train_station') {
    const isEW = (ribi & 10) !== 0 && (ribi & 5) === 0;
    ribi = isEW ? 10 : 5;
  }
  const slopeIdx = getWaySlopeIndex(tile.slopeMask, ribi);
  const style = tile.railStyle
    ? RAIL_VARIANTS[tile.railStyle].sprite
    : era === 0
    ? 'rail_wood'
    : 'rail_concrete';

  if (slopeIdx !== null) {
    drawWithNight(ctx, pak.ways, `${style}_slope${slopeIdx}`, sx, sy, nightGlowQueue);
  } else {
    drawWithNight(ctx, pak.ways, `${style}_r${ribi}`, sx, sy, nightGlowQueue);
  }
}

function drawPakRailProps(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  pak: PakAssets,
  tile: Tile,
  sx: number,
  sy: number,
  nightGlowQueue: SpriteDrawItem[] | null
): void {
  let ribi = getWayRibi(state, tile.x, tile.y, 'rail');
  if (tile.station === 'train_station') {
    const isEW = (ribi & 10) !== 0 && (ribi & 5) === 0;
    ribi = isEW ? 10 : 5;
  }
  const slopeIdx = getWaySlopeIndex(tile.slopeMask, ribi);
  if (tile.electrified) {
    if (slopeIdx !== null) drawPakSprite(ctx, pak.ways, `catenary_slope${slopeIdx}`, sx, sy);
    else drawPakSprite(ctx, pak.ways, `catenary_r${ribi}`, sx, sy);
  }
  if (tile.hasSignal && tile.slopeMask === 0 && tile.station === 'none') {
    const isEW = (ribi & 10) !== 0 && (ribi & 5) === 0;
    const baseIdx = tile.signalRed ? 0 : 4;
    drawWithNight(ctx, pak.ways, `signal_${baseIdx + (isEW ? 1 : 0)}`, sx, sy, nightGlowQueue);
  }
}

function drawPakStation(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  pak: PakAssets,
  tile: Tile,
  sx: number,
  sy: number,
  era: number,
  frontQueue: SpriteDrawItem[],
  nightGlowQueue: SpriteDrawItem[] | null
): void {
  if (tile.station === 'bus_terminal') {
    const ribi = getWayRibi(state, tile.x, tile.y, 'road');
    const dir = (ribi & 10) !== 0 && (ribi & 5) === 0 ? 1 : 0;
    const prefix =
      tile.stationStyle && tile.stationStyle in BUS_STATION_VARIANTS
        ? BUS_STATION_VARIANTS[tile.stationStyle as BusStationStyleId].spritePrefix
        : 'st_bus';
    drawWithNight(ctx, pak.buildings, `${prefix}_${dir}_b`, sx, sy, nightGlowQueue);
    frontQueue.push({ atlas: pak.buildings, key: `${prefix}_${dir}_f`, sx, sy });
  } else if (tile.station === 'freight_terminal') {
    const ribi = getWayRibi(state, tile.x, tile.y, 'road');
    let dir = 0;
    if (ribi & 4) dir = 0;
    else if (ribi & 2) dir = 1;
    else if (ribi & 1) dir = 2;
    else if (ribi & 8) dir = 3;
    const prefix =
      tile.stationStyle && tile.stationStyle in FREIGHT_STATION_VARIANTS
        ? FREIGHT_STATION_VARIANTS[tile.stationStyle as FreightStationStyleId].spritePrefix
        : 'st_freight';
    drawWithNight(ctx, pak.buildings, `${prefix}_${dir}_b`, sx, sy, nightGlowQueue);
    frontQueue.push({ atlas: pak.buildings, key: `${prefix}_${dir}_f`, sx, sy });
  } else if (tile.station === 'train_station') {
    const ribi = getWayRibi(state, tile.x, tile.y, 'rail');
    const dir = (ribi & 10) !== 0 && (ribi & 5) === 0 ? 1 : 0;
    const style =
      tile.stationStyle && tile.stationStyle in TRAIN_STATION_VARIANTS
        ? TRAIN_STATION_VARIANTS[tile.stationStyle as TrainStationStyleId].spritePrefix
        : era >= 2
        ? 'st_rail_modern'
        : 'st_rail_classic';
    drawWithNight(ctx, pak.buildings, `${style}_${dir}_b`, sx, sy, nightGlowQueue);
    frontQueue.push({ atlas: pak.buildings, key: `${style}_${dir}_f`, sx, sy });
  } else if (tile.station === 'river_port') {
    drawWithNight(ctx, pak.buildings, 'st_port', sx, sy, nightGlowQueue);
  }
}

function drawPakCivicFacility(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  pak: PakAssets,
  tile: Tile,
  sx: number,
  sy: number,
  nightGlowQueue: SpriteDrawItem[] | null
): void {
  const fac = state.civicFacilities.find((f) => f.id === tile.civicFacilityId);
  if (!fac) return;
  const spriteMap = {
    police: 'civic_police',
    fire_station: 'civic_fire',
    ibama: 'civic_ibama',
    sewage_plant: 'civic_sewage',
  } as const;
  drawWithNight(ctx, pak.buildings, spriteMap[fac.kind], sx, sy, nightGlowQueue);

  const meta = CIVIC_META[fac.kind];
  const badge =
    fac.kind === 'police'
      ? 'P'
      : fac.kind === 'fire_station'
      ? 'B'
      : fac.kind === 'ibama'
      ? 'I'
      : 'E';
  ctx.save();
  ctx.fillStyle = meta.color;
  ctx.strokeStyle = '#020617';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(sx, sy - 34, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 11px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(badge, sx, sy - 33.5);
  ctx.restore();
}

function drawPakPowerPlant(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  pak: PakAssets,
  tile: Tile,
  sx: number,
  sy: number,
  windFrame: number,
  timeSec: number,
  nightGlowQueue: SpriteDrawItem[] | null
): void {
  const pp = state.powerPlants.find((p) => p.id === tile.powerPlantId);
  if (!pp) return;

  if (pp.kind === 'wind') {
    drawWithNight(ctx, pak.buildings, `power_wind_f${windFrame}`, sx, sy, nightGlowQueue);
  } else if (pp.kind === 'solar') {
    drawWithNight(ctx, pak.buildings, 'power_solar', sx, sy, nightGlowQueue);
  } else if (pp.kind === 'gas') {
    drawWithNight(ctx, pak.buildings, 'power_gas', sx, sy, nightGlowQueue);
    const puff = (timeSec * 12 + tile.x * 5) % 28;
    ctx.save();
    ctx.fillStyle = `rgba(226, 232, 240, ${Math.max(0, 0.35 - puff / 52)})`;
    ctx.beginPath();
    ctx.arc(sx + 6 + puff * 0.4, sy - 40 - puff, 3.5 + puff * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    drawWithNight(ctx, pak.buildings, 'power_coal', sx, sy, nightGlowQueue);
    const puff = (timeSec * 14 + tile.x * 7) % 34;
    ctx.save();
    ctx.fillStyle = `rgba(226, 232, 240, ${Math.max(0, 0.55 - puff / 56)})`;
    ctx.beginPath();
    ctx.arc(sx + 8 + puff * 0.5, sy - 46 - puff, 5 + puff * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawPakWaterPlant(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  pak: PakAssets,
  tile: Tile,
  sx: number,
  sy: number,
  nightGlowQueue: SpriteDrawItem[] | null
): void {
  const wp = state.waterPlants.find((p) => p.id === tile.waterPlantId);
  if (!wp) return;
  drawWithNight(
    ctx,
    pak.buildings,
    wp.nearRiver ? 'water_plant' : 'water_tower',
    sx,
    sy,
    nightGlowQueue
  );
}

function drawPakUrbanBuilding(
  ctx: CanvasRenderingContext2D,
  pak: PakAssets,
  tile: Tile,
  sx: number,
  sy: number,
  era: number,
  nightGlowQueue: SpriteDrawItem[] | null
): void {
  if (tile.building === 'town_hall') {
    drawWithNight(ctx, pak.buildings, `hall_era${era}`, sx, sy, nightGlowQueue);
    return;
  }

  const v = tile.buildingVariant;
  const effectiveLevel = Math.min(3, tile.buildingLevel + (era >= 2 && v % 2 === 0 ? 1 : 0));

  if (tile.building === 'house' || tile.building === 'apartment') {
    const poolSize = effectiveLevel === 1 ? 6 : 4;
    const key = `res_l${effectiveLevel}_${v % poolSize}`;
    if (!drawWithNight(ctx, pak.buildings, key, sx, sy, nightGlowQueue)) {
      drawWithNight(ctx, pak.buildings, 'res_l1_0', sx, sy, nightGlowQueue);
    }
  } else {
    const lvl = tile.building === 'office' ? Math.max(2, effectiveLevel) : effectiveLevel;
    const key = `com_l${lvl}_${v % 4}`;
    if (!drawWithNight(ctx, pak.buildings, key, sx, sy, nightGlowQueue)) {
      drawWithNight(ctx, pak.buildings, 'com_l1_0', sx, sy, nightGlowQueue);
    }
  }
}

function drawPakIndustry(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  pak: PakAssets,
  tile: Tile,
  sx: number,
  sy: number,
  timeSec: number,
  nightGlowQueue: SpriteDrawItem[] | null
): void {
  const ind = state.industries.find((i) => i.id === tile.industryId);
  if (!ind) return;

  const subKey = `ind_${ind.type}_${tile.industrySubX}_${tile.industrySubY}`;
  if (!drawWithNight(ctx, pak.buildings, subKey, sx, sy, nightGlowQueue)) {
    drawWithNight(ctx, pak.buildings, `ind_${ind.type}_0_0`, sx, sy, nightGlowQueue);
  }

  // Only draw smoke & status badges once on the anchor sub-tile (0, 0)
  if (tile.industrySubX !== 0 || tile.industrySubY !== 0) return;

  if (ind.type === 'steelworks' || ind.type === 'factory' || ind.type === 'mill') {
    const puff = (timeSec * 16 + tile.x * 11) % 32;
    ctx.save();
    ctx.fillStyle = `rgba(226, 232, 240, ${Math.max(0, 0.52 - puff / 54)})`;
    ctx.beginPath();
    ctx.arc(sx + 10 + puff * 0.55, sy - 42 - puff, 4.5 + puff * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (!ind.powered && ind.type !== 'farm' && ind.type !== 'lumber') {
    ctx.save();
    ctx.fillStyle = 'rgba(239, 68, 68, 0.92)';
    ctx.beginPath();
    ctx.arc(sx + 26, sy - 26, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.font = '800 12px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('⚡', sx + 26, sy - 25);
    ctx.restore();
  }

  if (ind.subsidized) {
    ctx.save();
    ctx.fillStyle = '#c084fc';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(sx - 28, sy - 24, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawPakCityCar(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  pak: PakAssets,
  car: CityCar,
  nightGlowQueue: SpriteDrawItem[] | null
): void {
  if (isInsideUndergroundTunnel(state, car.x, car.y)) return;

  const hVal = sampleHeightAt(state, car.x, car.y);
  const { sx, sy } = tileToWorld(car.x, car.y, hVal);
  const dir = vectorToSimDir(car.facingX, car.facingY);
  const lane = rightHandLaneOffset(car.facingX, car.facingY);

  drawWithNight(
    ctx,
    pak.vehicles,
    `car_${car.variant % 5}_d${dir}`,
    sx,
    sy,
    nightGlowQueue,
    lane.ox,
    lane.oy
  );
}

function drawPakVehicle(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  pak: PakAssets,
  v: Vehicle,
  isSelected: boolean,
  nightGlowQueue: SpriteDrawItem[] | null
): void {
  const route = state.routes.find((r) => r.id === v.routeId);
  const eraTag = ERA_META[v.era].spriteTag;
  const isRoad = v.kind === 'bus' || v.kind === 'truck';

  const drawUnit = (
    ux: number,
    uy: number,
    dx: number,
    dy: number,
    spriteBase: string,
    highlight: boolean
  ) => {
    if (isInsideUndergroundTunnel(state, ux, uy)) return;

    const hVal = sampleHeightAt(state, ux, uy);
    const { sx, sy } = tileToWorld(ux, uy, hVal);
    const dir = vectorToSimDir(dx, dy);
    const lane = isRoad ? rightHandLaneOffset(dx, dy) : { ox: 0, oy: 0 };

    drawWithNight(
      ctx,
      pak.vehicles,
      `${spriteBase}_d${dir}`,
      sx,
      sy,
      nightGlowQueue,
      lane.ox,
      lane.oy
    );

    if (highlight) {
      ctx.save();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(sx + lane.ox, sy + HH - 8 + lane.oy, 26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  };

  if (v.kind === 'bus') {
    drawUnit(v.x, v.y, v.facingX, v.facingY, `bus_${eraTag}`, isSelected);
  } else if (v.kind === 'truck') {
    drawUnit(v.x, v.y, v.facingX, v.facingY, `truck_${eraTag}`, isSelected);
  } else if (v.kind === 'ferry') {
    drawUnit(v.x, v.y, v.facingX, v.facingY, `ferry_${eraTag}`, isSelected);
  } else if (v.kind === 'cargo_ship') {
    drawUnit(v.x, v.y, v.facingX, v.facingY, `ship_${eraTag}`, isSelected);
  } else {
    const prefix = v.kind === 'passenger_train' ? `ptrain_${eraTag}` : `ftrain_${eraTag}`;
    const units: Array<{ ux: number; uy: number; dx: number; dy: number; key: string; hl: boolean }> = [
      { ux: v.x, uy: v.y, dx: v.facingX, dy: v.facingY, key: `${prefix}_loco`, hl: isSelected },
    ];
    if (v.cars > 1 && route && route.path.length > 1) {
      for (let c = 1; c < v.cars; c++) {
        const trailStep = c * 0.58;
        let fIdx = v.pathIndex + v.progress * v.direction - trailStep * v.direction;
        fIdx = Math.max(0, Math.min(route.path.length - 1, fIdx));
        const i0 = Math.floor(fIdx);
        const i1 = Math.min(route.path.length - 1, i0 + 1);
        const frac = fIdx - i0;
        const cx = route.path[i0].x + (route.path[i1].x - route.path[i0].x) * frac;
        const cy = route.path[i0].y + (route.path[i1].y - route.path[i0].y) * frac;
        const segDx = (route.path[i1].x - route.path[i0].x) * v.direction || v.facingX;
        const segDy = (route.path[i1].y - route.path[i0].y) * v.direction || v.facingY;
        units.push({ ux: cx, uy: cy, dx: segDx, dy: segDy, key: `${prefix}_car`, hl: false });
      }
    }
    units.sort((a, b) => a.ux + a.uy - (b.ux + b.uy));
    for (const u of units) {
      drawUnit(u.ux, u.uy, u.dx, u.dy, u.key, u.hl);
    }
  }
}

function drawPakAirplane(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  pak: PakAssets,
  v: Vehicle,
  isSelected: boolean,
  nightGlowQueue: SpriteDrawItem[] | null
): void {
  const eraTag = ERA_META[v.era].spriteTag;
  const hVal = sampleHeightAt(state, v.x, v.y);
  const { sx, sy } = tileToWorld(v.x, v.y, hVal);
  const dir = vectorToSimDir(v.facingX, v.facingY);
  const alt = Math.max(0, v.altitude);

  // Soft ground shadow directly beneath the aircraft
  const shadowScale = Math.max(0.45, 1 - alt / 260);
  const shadowAlpha = Math.max(0.14, 0.36 - alt / 420);
  ctx.save();
  ctx.fillStyle = `rgba(2, 6, 23, ${shadowAlpha.toFixed(2)})`;
  ctx.beginPath();
  ctx.ellipse(sx, sy + HH, 28 * shadowScale, 13 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Elevated aircraft sprite in Sky Layer
  drawWithNight(ctx, pak.vehicles, `plane_${eraTag}_d${dir}`, sx, sy, nightGlowQueue, 0, -alt);

  if (isSelected) {
    ctx.save();
    ctx.strokeStyle = '#818cf8';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(sx, sy + HH - 10 - alt, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawTileOverlay(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  tile: Tile,
  sx: number,
  sy: number,
  overlay: OverlayMode
): void {
  if (overlay === 'traffic' && tile.road !== 'none') {
    const t = Math.min(1, tile.trafficLoad / 9);
    const col =
      t < 0.35
        ? `rgba(34, 197, 94, ${0.28 + t * 0.35})`
        : t < 0.7
        ? `rgba(250, 204, 21, ${0.42 + t * 0.3})`
        : `rgba(239, 68, 68, 0.65)`;
    drawIsoDiamond(ctx, sx, sy, col);
  } else if (overlay === 'land_value' && tile.terrain !== 'water') {
    const v = Math.min(1, tile.landValue / 100);
    const col =
      v > 0.7
        ? 'rgba(250, 204, 21, 0.42)'
        : v > 0.45
        ? 'rgba(45, 212, 191, 0.32)'
        : 'rgba(99, 102, 241, 0.16)';
    drawIsoDiamond(ctx, sx, sy, col);
  } else if (overlay === 'logistics') {
    const covered = state.stations.some(
      (s) => Math.abs(s.x - tile.x) + Math.abs(s.y - tile.y) <= STATION_CATCHMENT_RADIUS
    );
    if (covered && tile.terrain !== 'water') {
      drawIsoDiamond(ctx, sx, sy, 'rgba(56, 189, 248, 0.24)');
    }
  } else if (overlay === 'power' && tile.terrain !== 'water') {
    if (tile.powered) {
      drawIsoDiamond(ctx, sx, sy, 'rgba(250, 204, 21, 0.26)', 'rgba(250, 204, 21, 0.35)', 0.7);
    } else if (tile.cityId !== null || tile.industryId !== null) {
      drawIsoDiamond(ctx, sx, sy, 'rgba(239, 68, 68, 0.42)', '#ef4444', 1.2);
    }
  } else if (overlay === 'water' && tile.terrain !== 'water') {
    if (tile.watered) {
      drawIsoDiamond(ctx, sx, sy, 'rgba(56, 189, 248, 0.26)', 'rgba(56, 189, 248, 0.4)', 0.7);
    } else if (tile.cityId !== null || tile.industryId !== null) {
      drawIsoDiamond(ctx, sx, sy, 'rgba(249, 115, 22, 0.42)', '#f97316', 1.2);
    }
  } else if (overlay === 'pollution') {
    const p = tile.pollution / 100;
    if (p > 0.08) {
      const col =
        p > 0.5
          ? `rgba(239, 68, 68, ${0.35 + p * 0.35})`
          : p > 0.25
          ? `rgba(250, 204, 21, ${0.28 + p * 0.3})`
          : `rgba(163, 230, 53, 0.22)`;
      drawIsoDiamond(ctx, sx, sy, col);
    }
  } else if (overlay === 'civic' && tile.terrain !== 'water') {
    const s = tile.safetyScore / 100;
    if (s >= 0.45) {
      drawIsoDiamond(
        ctx,
        sx,
        sy,
        `rgba(59, 130, 246, ${0.18 + s * 0.25})`,
        'rgba(96, 165, 250, 0.35)',
        0.7
      );
    } else if (tile.cityId !== null || tile.industryId !== null) {
      drawIsoDiamond(ctx, sx, sy, 'rgba(239, 68, 68, 0.38)', '#ef4444', 1.0);
    }
  }
}

function drawCatchmentPreview(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  cx: number,
  cy: number,
  radius: number,
  fill: string,
  stroke: string
): void {
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (Math.abs(dx) + Math.abs(dy) > radius) continue;
      const x = cx + dx;
      const y = cy + dy;
      if (!inBounds(x, y, state.mapWidth, state.mapHeight)) continue;
      const t = state.tiles[y][x];
      const { sx, sy } = tileToWorld(x, y, t.elevation);
      drawIsoDiamond(ctx, sx, sy, fill, stroke, 0.8);
    }
  }
}

function drawActiveRoutePaths(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  selectedVehicleId: string | null
): void {
  const selectedVeh = selectedVehicleId
    ? state.vehicles.find((v) => v.id === selectedVehicleId)
    : null;

  for (const r of state.routes) {
    if (!r.active || r.path.length < 2) continue;
    if (selectedVeh && r.id !== selectedVeh.routeId) continue;
    const comp = state.companies.find((c) => c.id === r.companyId);

    ctx.save();
    ctx.strokeStyle = comp?.color ?? '#38bdf8';
    ctx.lineWidth = selectedVeh ? 4.2 : 2.8;
    ctx.globalAlpha = selectedVeh ? 0.92 : 0.65;
    ctx.setLineDash(r.mode === 'air' ? [12, 8] : [8, 6]);
    ctx.beginPath();
    r.path.forEach((p, idx) => {
      const hVal = sampleHeightAt(state, p.x, p.y);
      const { sx, sy } = tileToWorld(p.x, p.y, hVal);
      const airLift =
        r.mode === 'air' ? Math.sin((idx / Math.max(1, r.path.length - 1)) * Math.PI) * 90 : 0;
      if (idx === 0) ctx.moveTo(sx, sy + HH - airLift);
      else ctx.lineTo(sx, sy + HH - airLift);
    });
    ctx.stroke();
    ctx.restore();
  }
}

function drawCityLabel(
  ctx: CanvasRenderingContext2D,
  name: string,
  pop: number,
  accent: string,
  powered: boolean,
  watered: boolean,
  sx: number,
  sy: number,
  selected: boolean
): void {
  const utilIcons = `${powered ? '⚡' : ''}${watered ? '💧' : ''}${!powered || !watered ? '⚠' : ''}`;
  const text = `${name} · ${pop.toLocaleString('pt-BR')} ${utilIcons}`;
  ctx.save();
  ctx.font = '700 13px Inter, sans-serif';
  const tw = ctx.measureText(text).width;
  const padX = 11;
  const w = tw + padX * 2 + 10;
  const h = 25;
  const rx = sx - w / 2;
  const ry = sy - h / 2;

  ctx.fillStyle = selected ? 'rgba(14, 165, 233, 0.94)' : 'rgba(15, 23, 42, 0.88)';
  ctx.strokeStyle = selected ? '#facc15' : powered && watered ? accent : '#f87171';
  ctx.lineWidth = selected ? 2.2 : 1.4;
  roundRect(ctx, rx, ry, w, h, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(rx + 11, sy, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, rx + 20, sy + 0.5);
  ctx.restore();
}

function drawBorderLabel(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  tradeBalance: number,
  selected: boolean
): void {
  const bal = `${tradeBalance >= 0 ? '+' : ''}R$${tradeBalance.toLocaleString('pt-BR')}`;
  const text = `🌐 Fronteira Exterior · Balança ${bal}`;
  ctx.save();
  ctx.font = '700 13px Inter, sans-serif';
  const tw = ctx.measureText(text).width;
  const w = tw + 24;
  const h = 26;
  const rx = sx - w / 2;
  const ry = sy - h / 2;

  ctx.fillStyle = selected ? 'rgba(16, 185, 129, 0.94)' : 'rgba(15, 23, 42, 0.9)';
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 2;
  roundRect(ctx, rx, ry, w, h, 13);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fef08a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, sx, sy + 0.5);
  ctx.restore();
}

function drawStationWaitBadge(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  count: number,
  type: string
): void {
  const color =
    type === 'train_station'
      ? '#10b981'
      : type === 'airport'
      ? '#818cf8'
      : type === 'river_port'
      ? '#06b6d4'
      : type === 'bus_terminal'
      ? '#38bdf8'
      : '#f59e0b';
  drawPillLabel(ctx, sx, sy, `${count}`, 'rgba(15,23,42,0.9)', color);
}

function drawPillLabel(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  text: string,
  bg: string,
  border: string
): void {
  ctx.save();
  ctx.font = '700 12px "JetBrains Mono", monospace';
  const tw = ctx.measureText(text).width;
  const w = tw + 14;
  const h = 21;
  ctx.fillStyle = bg;
  ctx.strokeStyle = border;
  ctx.lineWidth = 1.6;
  roundRect(ctx, sx - w / 2, sy - h / 2, w, h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, sx, sy + 0.5);
  ctx.restore();
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
