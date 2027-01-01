import {
  BRIDGE_SURCHARGE,
  BUILD_COSTS,
  CIVIC_META,
  ELEVATION_STEP,
  ERA_META,
  getEraFromYear,
  POWER_CATCHMENT_RADIUS,
  STATION_CATCHMENT_RADIUS,
  TILE_HEIGHT,
  TILE_WIDTH,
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
import { GameState, OverlayMode, SelectionTarget, Tile, ToolId, Vehicle } from '../engine/types';
import { drawPakSprite, getLoadedPak64, LoadedAtlas, Pak64Assets } from './pakLoader';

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
  overlay: OverlayMode;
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
  let bestDist = 22;
  for (const v of state.vehicles) {
    const h = sampleHeightAt(state, v.x, v.y);
    const w = tileToWorld(v.x, v.y, h);
    const s = worldToScreen(w.sx, w.sy + HH - 6, camera, canvasW, canvasH);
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
  lineWidth = 0.8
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
  if (sx > 0 && sy === 0) return { ox: -4, oy: 2 };
  if (sx < 0 && sy === 0) return { ox: 4, oy: -2 };
  if (sx === 0 && sy > 0) return { ox: -4, oy: -2 };
  if (sx === 0 && sy < 0) return { ox: 4, oy: 2 };
  return { ox: 0, oy: 0 };
}

interface FrontOverlayItem {
  atlas: LoadedAtlas;
  key: string;
  sx: number;
  sy: number;
}

export function renderIsometricWorld(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  canvasW: number,
  canvasH: number,
  opts: RenderOptions
): void {
  const { camera, hoverTile, dragPath, activeTool, overlay, selection, timeSec } = opts;
  const pak = getLoadedPak64();

  ctx.fillStyle = '#0d1522';
  ctx.fillRect(0, 0, canvasW, canvasH);

  if (!pak) {
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 14px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Carregando gráficos oficiais Simutrans pak64...', canvasW / 2, canvasH / 2);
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

  const dragSet = new Set<string>();
  for (const p of dragPath) dragSet.add(`${p.x},${p.y}`);

  // Group vehicles by rounded depth and sort within each bucket by exact (x + y)
  const vehiclesByDepth = new Map<number, Vehicle[]>();
  const trains: Vehicle[] = [];
  for (const v of state.vehicles) {
    const depth = Math.max(0, Math.min(state.mapWidth + state.mapHeight - 2, Math.floor(v.x + v.y + 0.5)));
    const list = vehiclesByDepth.get(depth);
    if (list) list.push(v);
    else vehiclesByDepth.set(depth, [v]);
    if (v.kind === 'passenger_train' || v.kind === 'freight_train') trains.push(v);
  }
  for (const list of vehiclesByDepth.values()) {
    if (list.length > 1) list.sort((a, b) => a.x + a.y - (b.x + b.y));
  }

  const pad = 160;
  const minWx = camera.x - canvasW / (2 * camera.zoom) - pad;
  const maxWx = camera.x + canvasW / (2 * camera.zoom) + pad;
  const minWy = camera.y - canvasH / (2 * camera.zoom) - pad;
  const maxWy = camera.y + canvasH / (2 * camera.zoom) + pad;

  const w = state.mapWidth;
  const h = state.mapHeight;

  // ============================================================================
  // PASS 1: ALL TERRAIN, WATER, OVERLAYS, WATER PIPES, ROADS, RAIL BEDS & BRIDGES-BACK
  // Because ALL ground & way surfaces are rendered completely in Pass 1,
  // vehicles in Pass 2 are GUARANTEED to NEVER flicker or be clipped by the tile ahead!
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

      // 1C. Treated Water Distribution Pipelines (full glowing network in water mode/tool; subtle rural pipes in normal view)
      if (tile.waterPipe) {
        const showPipe =
          showAllWaterPipes ||
          (tile.road === 'none' && tile.rail === 'none' && tile.building === 'none' && tile.station === 'none');
        if (showPipe) {
          drawWaterPipeSegment(ctx, state, tile, sx, sy, showAllWaterPipes);
        }
      }

      // 1D. Flat Road, Rail Beds & Bridge Decks (Back layer only)
      if (tile.isBridge) {
        const bridgePos = tileToWorld(x, y, 1);
        const axisIdx = tile.bridgeAxis === 'ew' ? 1 : 0;
        if (tile.rail !== 'none') {
          drawPakSprite(ctx, pak.ways, `bridge_rail_b${axisIdx}`, bridgePos.sx, bridgePos.sy);
        } else if (tile.road !== 'none') {
          const brKey = era === 0 ? 'bridge_classic_road' : 'bridge_road';
          drawPakSprite(ctx, pak.ways, `${brKey}_b${axisIdx}`, bridgePos.sx, bridgePos.sy);
        }
      } else {
        const isCrossing = tile.road !== 'none' && tile.rail !== 'none' && tile.station === 'none';
        if (isCrossing) {
          const roadRibi = getWayRibi(state, x, y, 'road');
          const roadStyle = tile.road === 'highway' ? 'highway' : 'city_road';
          const railStyle = era === 0 ? 'rail_wood' : 'rail_concrete';
          const roadEW = (roadRibi & 10) !== 0 && (roadRibi & 5) === 0;
          drawPakSprite(ctx, pak.ways, `${roadStyle}_r${roadEW ? 10 : 5}`, sx, sy);
          drawPakSprite(ctx, pak.ways, `${railStyle}_r${roadEW ? 5 : 10}`, sx, sy);
        } else {
          if (tile.road !== 'none' && tile.station !== 'freight_terminal') {
            drawPakRoadSurface(ctx, state, pak, tile, sx, sy, era);
          }
          if (tile.rail !== 'none') {
            drawPakRailSurface(ctx, state, pak, tile, sx, sy, era);
          }
        }
      }

      // 1E. Hover / Drag / Selection tile highlight (on the ground surface)
      const isDrag = dragSet.has(`${x},${y}`);
      const isHover = hoverTile?.x === x && hoverTile?.y === y;
      const isSelectedTile = selection?.kind === 'tile' && selection.x === x && selection.y === y;

      if (isDrag) {
        const col =
          activeTool === 'powerline'
            ? 'rgba(250, 204, 21, 0.34)'
            : activeTool === 'water_pipe'
            ? 'rgba(56, 189, 248, 0.38)'
            : 'rgba(56, 189, 248, 0.32)';
        const stCol = activeTool === 'powerline' ? '#facc15' : '#38bdf8';
        drawIsoDiamond(ctx, sx, sy, col, stCol, 1.6);
      } else if (isHover) {
        const hoverCol =
          activeTool === 'bulldoze'
            ? 'rgba(248, 113, 113, 0.36)'
            : activeTool === 'subsidize_industry'
            ? 'rgba(192, 132, 252, 0.36)'
            : activeTool === 'water_plant' || activeTool === 'water_pipe'
            ? 'rgba(56, 189, 248, 0.35)'
            : 'rgba(250, 204, 21, 0.28)';
        const strokeCol =
          activeTool === 'bulldoze'
            ? '#f87171'
            : activeTool === 'subsidize_industry'
            ? '#c084fc'
            : activeTool === 'water_plant' || activeTool === 'water_pipe'
            ? '#38bdf8'
            : '#facc15';
        drawIsoDiamond(ctx, sx, sy, hoverCol, strokeCol, 1.6);
      } else if (isSelectedTile) {
        drawIsoDiamond(ctx, sx, sy, 'rgba(56, 189, 248, 0.2)', '#38bdf8', 1.6);
      }
    }
  }

  // ============================================================================
  // PASS 2: DEPTH-SORTED VERTICAL STRUCTURES, VEHICLES & FRONT CANOPIES/TRUSSES
  // Vehicles ALWAYS render cleanly on top of Pass-1 roads & rails with ZERO flicker!
  // ============================================================================
  for (let depth = 0; depth <= w + h - 2; depth++) {
    const xStart = Math.max(0, depth - (h - 1));
    const xEnd = Math.min(w - 1, depth);
    const frontQueue: FrontOverlayItem[] = [];

    for (let x = xStart; x <= xEnd; x++) {
      const y = depth - x;
      const tile = state.tiles[y][x];
      const { sx, sy } = tileToWorld(x, y, tile.elevation);

      if (sx < minWx || sx > maxWx || sy < minWy || sy > maxWy) continue;

      // 2A. Vertical way props (catenary, signals, traffic lights, toll gates, crossing back, bridge front)
      if (tile.isBridge) {
        const bridgePos = tileToWorld(x, y, 1);
        const axisIdx = tile.bridgeAxis === 'ew' ? 1 : 0;
        if (tile.rail !== 'none') {
          frontQueue.push({ atlas: pak.ways, key: `bridge_rail_f${axisIdx}`, sx: bridgePos.sx, sy: bridgePos.sy });
        } else if (tile.road !== 'none') {
          const brKey = era === 0 ? 'bridge_classic_road' : 'bridge_road';
          frontQueue.push({ atlas: pak.ways, key: `${brKey}_f${axisIdx}`, sx: bridgePos.sx, sy: bridgePos.sy });
        }
      } else {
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
          drawPakSprite(ctx, pak.ways, trainNear ? `crossing_${4 + dirIdx}` : `crossing_${dirIdx}`, sx, sy);
          frontQueue.push({
            atlas: pak.ways,
            key: trainNear ? `crossing_${6 + dirIdx}` : `crossing_${2 + dirIdx}`,
            sx,
            sy,
          });
        } else {
          if (tile.road !== 'none' && tile.station !== 'freight_terminal') {
            drawPakRoadProps(ctx, state, pak, tile, sx, sy);
          }
          if (tile.rail !== 'none') {
            drawPakRailProps(ctx, state, pak, tile, sx, sy);
          }
        }
      }

      // 2B. Stations, Power/Water Plants, Civic Agencies, Buildings, Industries, Trees
      if (tile.station !== 'none') {
        drawPakStation(ctx, state, pak, tile, sx, sy, era, frontQueue);
      } else if (tile.building === 'power_plant' && tile.powerPlantId) {
        drawPakPowerPlant(ctx, state, pak, tile, sx, sy, windFrame, timeSec);
      } else if (tile.building === 'water_plant' && tile.waterPlantId) {
        drawPakWaterPlant(ctx, state, pak, tile, sx, sy);
      } else if (tile.building === 'civic' && tile.civicFacilityId) {
        drawPakCivicFacility(ctx, state, pak, tile, sx, sy);
      } else if (tile.building === 'border_customs') {
        drawPakSprite(ctx, pak.buildings, 'border_customs', sx, sy);
      } else if (tile.building === 'industry' && tile.industryId) {
        drawPakIndustry(ctx, state, pak, tile, sx, sy, timeSec);
      } else if (tile.building !== 'none') {
        drawPakUrbanBuilding(ctx, pak, tile, sx, sy, era);
      } else if (
        tile.terrain === 'forest' &&
        tile.road === 'none' &&
        tile.rail === 'none' &&
        tile.slopeMask === 0
      ) {
        const tIdx = tile.treeSeed % 6;
        drawPakSprite(ctx, pak.buildings, `tree_${tIdx}`, sx, sy);
        if ((tile.treeSeed & 1) === 1 && !tile.powerline) {
          drawPakSprite(ctx, pak.buildings, `tree_${(tIdx + 2) % 6}`, sx, sy, -10, -4);
        }
      }

      // 2C. Overhead High-Voltage Powerlines (queued in front)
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

    // 2D. Vehicles at this depth (100% on top of roads/rails, zero flickering!)
    const depthVehicles = vehiclesByDepth.get(depth);
    if (depthVehicles) {
      for (const v of depthVehicles) {
        drawPakVehicle(
          ctx,
          state,
          pak,
          v,
          selection?.kind === 'vehicle' && selection.id === v.id
        );
      }
    }

    // 2E. Front canopies, bridge trusses, depot front fences, crossing gates & overhead powerlines
    for (const item of frontQueue) {
      drawPakSprite(ctx, item.atlas, item.key, item.sx, item.sy);
    }
  }

  // Catchment preview when placing stations, power, water, or civic agencies
  if (
    hoverTile &&
    (activeTool === 'bus_terminal' ||
      activeTool === 'freight_terminal' ||
      activeTool === 'train_station' ||
      activeTool === 'river_port' ||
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
      : STATION_CATCHMENT_RADIUS;
    const stroke = isCivic
      ? CIVIC_META[activeTool].color
      : isPower
      ? 'rgba(250, 204, 21, 0.45)'
      : 'rgba(56, 189, 248, 0.45)';
    const fill = isCivic
      ? `${CIVIC_META[activeTool].color}33`
      : isPower
      ? 'rgba(250, 204, 21, 0.18)'
      : 'rgba(56, 189, 248, 0.2)';
    drawCatchmentPreview(ctx, state, hoverTile.x, hoverTile.y, radius, fill, stroke);
  }

  if (overlay === 'logistics' || selection?.kind === 'vehicle') {
    drawActiveRoutePaths(ctx, state, selection?.kind === 'vehicle' ? selection.id : null);
  }

  // City Nameplates (with Power ⚡ and Water 💧 status!)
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
      sy - 42,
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
    drawBorderLabel(ctx, sx, sy - 48, state.external.tradeBalance, isSel);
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
      drawStationWaitBadge(ctx, sx, sy - 24, Math.round(totalWait), st.type);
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
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#020617';
    ctx.fillText(ft.text, sx + 1, sy - 40 - p * 26 + 1);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, sx, sy - 40 - p * 26);
    ctx.restore();
  }

  // Drag build cost tooltip
  if (dragPath.length > 0 && activeTool !== 'inspect') {
    const last = dragPath[dragPath.length - 1];
    const lt = state.tiles[last.y][last.x];
    const { sx, sy } = tileToWorld(last.x, last.y, lt.elevation);
    let estCost = 0;
    for (const p of dragPath) {
      const tile = state.tiles[p.y][p.x];
      const base = BUILD_COSTS[activeTool];
      const bridgeAdd =
        (activeTool === 'street' || activeTool === 'highway' || activeTool === 'rail') &&
        tile.terrain === 'water' &&
        !tile.isBridge
          ? BRIDGE_SURCHARGE
          : 0;
      estCost += base + bridgeAdd;
    }
    drawPillLabel(ctx, sx, sy - 30, `R$ ${estCost.toLocaleString('pt-BR')}`, '#0f172a', '#38bdf8');
  }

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
  ctx.lineWidth = emphasized ? 4.5 : 2.6;
  ctx.beginPath();
  if (pts.length === 0) {
    ctx.arc(cx, cy, emphasized ? 3 : 2, 0, Math.PI * 2);
  } else {
    for (const p of pts) {
      ctx.moveTo(cx, cy);
      ctx.lineTo(p.x, p.y);
    }
  }
  ctx.stroke();

  // Metallic highlight inside pipe
  ctx.strokeStyle = tile.watered ? '#bae6fd' : '#94a3b8';
  ctx.lineWidth = emphasized ? 1.5 : 0.9;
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
  pak: Pak64Assets,
  tile: Tile,
  sx: number,
  sy: number,
  era: number
): void {
  let ribi = getWayRibi(state, tile.x, tile.y, 'road');
  if (tile.station === 'bus_terminal') {
    const isEW = (ribi & 10) !== 0 && (ribi & 5) === 0;
    ribi = isEW ? 10 : 5;
  }
  const slopeIdx = getWaySlopeIndex(tile.slopeMask, ribi);
  let style = 'city_road';
  if (tile.road === 'highway') style = 'highway';
  else if (tile.cityId !== null) style = 'city_road';
  else style = era === 0 ? 'cobble' : 'highway';

  if (slopeIdx !== null) {
    drawPakSprite(ctx, pak.ways, `${style}_slope${slopeIdx}`, sx, sy);
  } else {
    drawPakSprite(ctx, pak.ways, `${style}_r${ribi}`, sx, sy);
  }
}

function drawPakRoadProps(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  pak: Pak64Assets,
  tile: Tile,
  sx: number,
  sy: number
): void {
  const ribi = getWayRibi(state, tile.x, tile.y, 'road');
  if (
    tile.cityId !== null &&
    tile.slopeMask === 0 &&
    tile.station === 'none' &&
    (ribi === 15 || ribi === 7 || ribi === 11 || ribi === 13 || ribi === 14)
  ) {
    drawPakSprite(ctx, pak.ways, 'tlight_0', sx, sy);
  }
  if (tile.road === 'toll') {
    const isEW = (ribi & 10) !== 0 && (ribi & 5) === 0;
    drawPakSprite(ctx, pak.ways, isEW ? 'tollgate_1' : 'tollgate_0', sx, sy);
  }
}

function drawPakRailSurface(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  pak: Pak64Assets,
  tile: Tile,
  sx: number,
  sy: number,
  era: number
): void {
  let ribi = getWayRibi(state, tile.x, tile.y, 'rail');
  if (tile.station === 'train_station') {
    const isEW = (ribi & 10) !== 0 && (ribi & 5) === 0;
    ribi = isEW ? 10 : 5;
  }
  const slopeIdx = getWaySlopeIndex(tile.slopeMask, ribi);
  const style = era === 0 ? 'rail_wood' : 'rail_concrete';

  if (slopeIdx !== null) {
    drawPakSprite(ctx, pak.ways, `${style}_slope${slopeIdx}`, sx, sy);
  } else {
    drawPakSprite(ctx, pak.ways, `${style}_r${ribi}`, sx, sy);
  }
}

function drawPakRailProps(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  pak: Pak64Assets,
  tile: Tile,
  sx: number,
  sy: number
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
    drawPakSprite(ctx, pak.ways, `signal_${baseIdx + (isEW ? 1 : 0)}`, sx, sy);
  }
}

function drawPakStation(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  pak: Pak64Assets,
  tile: Tile,
  sx: number,
  sy: number,
  era: number,
  frontQueue: FrontOverlayItem[]
): void {
  if (tile.station === 'bus_terminal') {
    const ribi = getWayRibi(state, tile.x, tile.y, 'road');
    const dir = (ribi & 10) !== 0 && (ribi & 5) === 0 ? 1 : 0;
    drawPakSprite(ctx, pak.buildings, `st_bus_${dir}_b`, sx, sy);
    frontQueue.push({ atlas: pak.buildings, key: `st_bus_${dir}_f`, sx, sy });
  } else if (tile.station === 'freight_terminal') {
    const ribi = getWayRibi(state, tile.x, tile.y, 'road');
    let dir = 0;
    if (ribi & 4) dir = 0;
    else if (ribi & 2) dir = 1;
    else if (ribi & 1) dir = 2;
    else if (ribi & 8) dir = 3;
    drawPakSprite(ctx, pak.buildings, `st_freight_${dir}_b`, sx, sy);
    frontQueue.push({ atlas: pak.buildings, key: `st_freight_${dir}_f`, sx, sy });
  } else if (tile.station === 'train_station') {
    const ribi = getWayRibi(state, tile.x, tile.y, 'rail');
    const dir = (ribi & 10) !== 0 && (ribi & 5) === 0 ? 1 : 0;
    const style = era >= 2 ? 'st_rail_modern' : 'st_rail_classic';
    drawPakSprite(ctx, pak.buildings, `${style}_${dir}_b`, sx, sy);
    frontQueue.push({ atlas: pak.buildings, key: `${style}_${dir}_f`, sx, sy });
  } else if (tile.station === 'river_port') {
    drawPakSprite(ctx, pak.buildings, 'st_port', sx, sy);
  }
}

function drawPakCivicFacility(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  pak: Pak64Assets,
  tile: Tile,
  sx: number,
  sy: number
): void {
  const fac = state.civicFacilities.find((f) => f.id === tile.civicFacilityId);
  if (!fac) return;
  const spriteMap = {
    police: 'civic_police',
    fire_station: 'civic_fire',
    ibama: 'civic_ibama',
    sewage_plant: 'civic_sewage',
  } as const;
  drawPakSprite(ctx, pak.buildings, spriteMap[fac.kind], sx, sy);

  // Subtle crisp agency badge above roof so player can tell Police/Fire/IBAMA/ETE apart at a glance!
  const meta = CIVIC_META[fac.kind];
  const badge =
    fac.kind === 'police' ? 'P' : fac.kind === 'fire_station' ? 'B' : fac.kind === 'ibama' ? 'I' : 'E';
  ctx.save();
  ctx.fillStyle = meta.color;
  ctx.strokeStyle = '#020617';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(sx, sy - 20, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 8px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(badge, sx, sy - 19.5);
  ctx.restore();
}

function drawPakPowerPlant(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  pak: Pak64Assets,
  tile: Tile,
  sx: number,
  sy: number,
  windFrame: number,
  timeSec: number
): void {
  const pp = state.powerPlants.find((p) => p.id === tile.powerPlantId);
  if (!pp) return;

  if (pp.kind === 'wind') {
    drawPakSprite(ctx, pak.buildings, `power_wind_f${windFrame}`, sx, sy);
  } else if (pp.kind === 'solar') {
    drawPakSprite(ctx, pak.buildings, 'power_solar', sx, sy);
  } else {
    drawPakSprite(ctx, pak.buildings, 'power_coal', sx, sy);
    const puff = (timeSec * 10 + tile.x * 5) % 22;
    ctx.save();
    ctx.fillStyle = `rgba(226, 232, 240, ${Math.max(0, 0.55 - puff / 38)})`;
    ctx.beginPath();
    ctx.arc(sx + 4 + puff * 0.4, sy - 28 - puff, 3 + puff * 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawPakWaterPlant(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  pak: Pak64Assets,
  tile: Tile,
  sx: number,
  sy: number
): void {
  const wp = state.waterPlants.find((p) => p.id === tile.waterPlantId);
  if (!wp) return;
  drawPakSprite(ctx, pak.buildings, wp.nearRiver ? 'water_plant' : 'water_tower', sx, sy);
}

function drawPakUrbanBuilding(
  ctx: CanvasRenderingContext2D,
  pak: Pak64Assets,
  tile: Tile,
  sx: number,
  sy: number,
  era: number
): void {
  if (tile.building === 'town_hall') {
    drawPakSprite(ctx, pak.buildings, `hall_era${era}`, sx, sy);
    return;
  }

  const v = tile.buildingVariant;
  const effectiveLevel = Math.min(3, tile.buildingLevel + (era >= 2 && v % 2 === 0 ? 1 : 0));

  if (tile.building === 'house' || tile.building === 'apartment') {
    const poolSize = effectiveLevel === 1 ? 6 : effectiveLevel === 2 ? 6 : 4;
    const key = `res_l${effectiveLevel}_${v % poolSize}`;
    if (!drawPakSprite(ctx, pak.buildings, key, sx, sy)) {
      drawPakSprite(ctx, pak.buildings, 'res_l1_0', sx, sy);
    }
  } else {
    const lvl = tile.building === 'office' ? Math.max(2, effectiveLevel) : effectiveLevel;
    const key = `com_l${lvl}_${v % 4}`;
    if (!drawPakSprite(ctx, pak.buildings, key, sx, sy)) {
      drawPakSprite(ctx, pak.buildings, 'com_l1_0', sx, sy);
    }
  }
}

function drawPakIndustry(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  pak: Pak64Assets,
  tile: Tile,
  sx: number,
  sy: number,
  timeSec: number
): void {
  const ind = state.industries.find((i) => i.id === tile.industryId);
  if (!ind) return;

  drawPakSprite(ctx, pak.buildings, `ind_${ind.type}`, sx, sy);

  if (ind.type === 'steelworks' || ind.type === 'factory' || ind.type === 'mill') {
    const puff = (timeSec * 12 + tile.x * 9) % 20;
    ctx.save();
    ctx.fillStyle = `rgba(226, 232, 240, ${Math.max(0, 0.52 - puff / 36)})`;
    ctx.beginPath();
    ctx.arc(sx + 6 + puff * 0.45, sy - 24 - puff, 2.5 + puff * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (!ind.powered && ind.type !== 'farm' && ind.type !== 'lumber') {
    ctx.save();
    ctx.fillStyle = 'rgba(239, 68, 68, 0.9)';
    ctx.beginPath();
    ctx.arc(sx + 16, sy - 16, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.font = '800 9px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('⚡', sx + 16, sy - 15.5);
    ctx.restore();
  }

  if (ind.subsidized) {
    ctx.save();
    ctx.fillStyle = '#c084fc';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(sx - 18, sy - 16, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawPakVehicle(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  pak: Pak64Assets,
  v: Vehicle,
  isSelected: boolean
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
    const hVal = sampleHeightAt(state, ux, uy);
    const { sx, sy } = tileToWorld(ux, uy, hVal);
    const dir = vectorToSimDir(dx, dy);
    const lane = isRoad ? rightHandLaneOffset(dx, dy) : { ox: 0, oy: 0 };

    drawPakSprite(ctx, pak.vehicles, `${spriteBase}_d${dir}`, sx, sy, lane.ox, lane.oy);

    if (highlight) {
      ctx.save();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx + lane.ox, sy + HH - 4 + lane.oy, 16, 0, Math.PI * 2);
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
    // Sort locomotive & cars back-to-front by their individual isometric depth (cx + cy) so cars never overlap backwards!
    const units: Array<{ ux: number; uy: number; dx: number; dy: number; key: string; hl: boolean }> = [
      { ux: v.x, uy: v.y, dx: v.facingX, dy: v.facingY, key: `${prefix}_loco`, hl: isSelected },
    ];
    if (v.cars > 1 && route && route.path.length > 1) {
      for (let c = 1; c < v.cars; c++) {
        const trailStep = c * 0.56;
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
      drawIsoDiamond(ctx, sx, sy, 'rgba(250, 204, 21, 0.26)', 'rgba(250, 204, 21, 0.35)', 0.5);
    } else if (tile.cityId !== null || tile.industryId !== null) {
      drawIsoDiamond(ctx, sx, sy, 'rgba(239, 68, 68, 0.42)', '#ef4444', 0.9);
    }
  } else if (overlay === 'water' && tile.terrain !== 'water') {
    if (tile.watered) {
      drawIsoDiamond(ctx, sx, sy, 'rgba(56, 189, 248, 0.26)', 'rgba(56, 189, 248, 0.4)', 0.5);
    } else if (tile.cityId !== null || tile.industryId !== null) {
      drawIsoDiamond(ctx, sx, sy, 'rgba(249, 115, 22, 0.42)', '#f97316', 0.9);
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
      drawIsoDiamond(ctx, sx, sy, `rgba(59, 130, 246, ${0.18 + s * 0.25})`, 'rgba(96, 165, 250, 0.35)', 0.5);
    } else if (tile.cityId !== null || tile.industryId !== null) {
      drawIsoDiamond(ctx, sx, sy, 'rgba(239, 68, 68, 0.38)', '#ef4444', 0.8);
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
      drawIsoDiamond(ctx, sx, sy, fill, stroke, 0.6);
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
    ctx.lineWidth = selectedVeh ? 3.2 : 2.0;
    ctx.globalAlpha = selectedVeh ? 0.9 : 0.6;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    r.path.forEach((p, idx) => {
      const hVal = sampleHeightAt(state, p.x, p.y);
      const { sx, sy } = tileToWorld(p.x, p.y, hVal);
      if (idx === 0) ctx.moveTo(sx, sy + HH);
      else ctx.lineTo(sx, sy + HH);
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
  ctx.font = '700 11px Inter, sans-serif';
  const tw = ctx.measureText(text).width;
  const padX = 9;
  const w = tw + padX * 2 + 8;
  const h = 21;
  const rx = sx - w / 2;
  const ry = sy - h / 2;

  ctx.fillStyle = selected ? 'rgba(14, 165, 233, 0.92)' : 'rgba(15, 23, 42, 0.86)';
  ctx.strokeStyle = selected ? '#facc15' : powered && watered ? accent : '#f87171';
  ctx.lineWidth = selected ? 1.8 : 1.1;
  roundRect(ctx, rx, ry, w, h, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(rx + 9, sy, 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, rx + 16, sy + 0.5);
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
  ctx.font = '700 11px Inter, sans-serif';
  const tw = ctx.measureText(text).width;
  const w = tw + 20;
  const h = 22;
  const rx = sx - w / 2;
  const ry = sy - h / 2;

  ctx.fillStyle = selected ? 'rgba(16, 185, 129, 0.94)' : 'rgba(15, 23, 42, 0.9)';
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 1.6;
  roundRect(ctx, rx, ry, w, h, 11);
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
      : type === 'river_port'
      ? '#06b6d4'
      : type === 'bus_terminal'
      ? '#38bdf8'
      : '#f59e0b';
  drawPillLabel(ctx, sx, sy, `${count}`, 'rgba(15,23,42,0.88)', color);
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
  ctx.font = '700 10px "JetBrains Mono", monospace';
  const tw = ctx.measureText(text).width;
  const w = tw + 12;
  const h = 17;
  ctx.fillStyle = bg;
  ctx.strokeStyle = border;
  ctx.lineWidth = 1.2;
  roundRect(ctx, sx - w / 2, sy - h / 2, w, h, 8);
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
