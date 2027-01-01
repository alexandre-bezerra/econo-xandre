import { Tile, TrafficLaws } from './types';

export interface GridPoint {
  x: number;
  y: number;
}

const DIRS: GridPoint[] = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];

const WATER_DIRS: GridPoint[] = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
  { x: 1, y: 1 },
  { x: 1, y: -1 },
  { x: -1, y: 1 },
  { x: -1, y: -1 },
];

export function inBounds(x: number, y: number, w: number, h: number): boolean {
  return x >= 0 && y >= 0 && x < w && y < h;
}

export function tileHasRoad(tile: Tile): boolean {
  return (
    tile.road !== 'none' ||
    tile.station === 'bus_terminal' ||
    tile.station === 'freight_terminal' ||
    (tile.isTunnel && tile.tunnelMode === 'road')
  );
}

export function tileHasRail(tile: Tile): boolean {
  return (
    tile.rail !== 'none' ||
    tile.station === 'train_station' ||
    (tile.isTunnel && tile.tunnelMode === 'rail')
  );
}

export function tileHasPowerNode(tile: Tile): boolean {
  return tile.powerline || tile.powerPlantId !== null;
}

export function tileHasWaterNode(tile: Tile): boolean {
  return tile.waterPipe || tile.waterPlantId !== null;
}

/**
 * Generates an L-shaped orthogonal drag path from start to end.
 */
export function buildDragLine(start: GridPoint, end: GridPoint): GridPoint[] {
  const pts: GridPoint[] = [];
  let cx = start.x;
  let cy = start.y;
  pts.push({ x: cx, y: cy });

  const dx = Math.abs(end.x - start.x);
  const dy = Math.abs(end.y - start.y);

  if (dx >= dy) {
    while (cx !== end.x) {
      cx += Math.sign(end.x - cx);
      pts.push({ x: cx, y: cy });
    }
    while (cy !== end.y) {
      cy += Math.sign(end.y - cy);
      pts.push({ x: cx, y: cy });
    }
  } else {
    while (cy !== end.y) {
      cy += Math.sign(end.y - cy);
      pts.push({ x: cx, y: cy });
    }
    while (cx !== end.x) {
      cx += Math.sign(end.x - cx);
      pts.push({ x: cx, y: cy });
    }
  }
  return pts;
}

/**
 * A* pathfinder for road or rail vehicles.
 * Prevents through-traffic cutting through freight depots (CarStop is a dead-end bay!).
 */
export function tileHasWaterway(tile: Tile): boolean {
  return tile.terrain === 'water' || tile.station === 'river_port';
}

/**
 * Builds a straight aerial flight corridor between two airports (direct line!).
 */
export function buildAirFlightPath(start: GridPoint, goal: GridPoint): GridPoint[] {
  const pts: GridPoint[] = [];
  const steps = Math.max(8, Math.ceil(Math.hypot(goal.x - start.x, goal.y - start.y)));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    pts.push({
      x: start.x + (goal.x - start.x) * t,
      y: start.y + (goal.y - start.y) * t,
    });
  }
  return pts;
}

export function findNetworkPath(
  tiles: Tile[][],
  start: GridPoint,
  goal: GridPoint,
  mode: 'road' | 'rail' | 'water' | 'air',
  options?: {
    isTruck?: boolean;
    laws?: TrafficLaws;
  }
): GridPoint[] | null {
  if (mode === 'air') return buildAirFlightPath(start, goal);
  const h = tiles.length;
  const w = tiles[0].length;
  if (!inBounds(start.x, start.y, w, h) || !inBounds(goal.x, goal.y, w, h)) return null;

  const key = (x: number, y: number) => y * w + x;
  const startKey = key(start.x, start.y);
  const goalKey = key(goal.x, goal.y);

  const open: number[] = [startKey];
  const openSet = new Set<number>([startKey]);
  const closed = new Set<number>();
  const cameFrom = new Map<number, number>();
  const gScore = new Map<number, number>([[startKey, 0]]);
  const fScore = new Map<number, number>([
    [startKey, Math.abs(goal.x - start.x) + Math.abs(goal.y - start.y)],
  ]);

  const isTruck = options?.isTruck ?? false;
  const laws = options?.laws;

  while (open.length > 0) {
    let bestIdx = 0;
    let bestF = fScore.get(open[0]) ?? Infinity;
    for (let i = 1; i < open.length; i++) {
      const f = fScore.get(open[i]) ?? Infinity;
      if (f < bestF) {
        bestF = f;
        bestIdx = i;
      }
    }

    const current = open[bestIdx];
    if (current === goalKey) {
      const path: GridPoint[] = [];
      let cur: number | undefined = current;
      while (cur !== undefined) {
        path.push({ x: cur % w, y: Math.floor(cur / w) });
        cur = cameFrom.get(cur);
      }
      path.reverse();
      return path;
    }

    open.splice(bestIdx, 1);
    openSet.delete(current);
    closed.add(current);

    const cx = current % w;
    const cy = Math.floor(current / w);

    const dirsToCheck = mode === 'water' ? WATER_DIRS : DIRS;
    for (const d of dirsToCheck) {
      const nx = cx + d.x;
      const ny = cy + d.y;
      if (!inBounds(nx, ny, w, h)) continue;
      const nKey = key(nx, ny);
      if (closed.has(nKey)) continue;

      const tile = tiles[ny][nx];
      const isEndpoint = nKey === goalKey || nKey === startKey;

      if (mode === 'road') {
        if (!tileHasRoad(tile)) continue;
        if (tile.station === 'freight_terminal' && !isEndpoint) continue;
      } else if (mode === 'rail') {
        if (!tileHasRail(tile)) continue;
      } else {
        if (!tileHasWaterway(tile)) continue;
      }

      let stepCost = 1.0;
      if (mode === 'road') {
        if (tile.road === 'highway') {
          stepCost = 0.72;
        } else if (tile.road === 'toll') {
          const tollPenalty = laws ? laws.tollFee * 0.14 : 1.5;
          stepCost = 1.0 + tollPenalty;
        } else if (tile.road === 'street') {
          stepCost = 1.15;
          if (isTruck && laws?.urbanTruckBan && tile.cityId !== null && !isEndpoint) {
            stepCost = 14.0;
          }
        }
        stepCost += Math.min(2.5, tile.trafficLoad * 0.12);
      } else if (mode === 'rail') {
        stepCost = 0.7;
      } else {
        stepCost = d.x !== 0 && d.y !== 0 ? 1.15 : 0.85;
      }

      const tentativeG = (gScore.get(current) ?? Infinity) + stepCost;
      if (tentativeG < (gScore.get(nKey) ?? Infinity)) {
        cameFrom.set(nKey, current);
        gScore.set(nKey, tentativeG);
        const heur = (Math.abs(goal.x - nx) + Math.abs(goal.y - ny)) * 0.7;
        fScore.set(nKey, tentativeG + heur);
        if (!openSet.has(nKey)) {
          open.push(nKey);
          openSet.add(nKey);
        }
      }
    }
  }

  return null;
}

/**
 * Helper to lay initial corridors during world generation.
 * Strictly avoids overlapping roads and rails, and avoids piercing through depots/buildings!
 */
export function buildInitialCorridorPath(
  tiles: Tile[][],
  start: GridPoint,
  goal: GridPoint,
  mode: 'road' | 'rail' | 'powerline' | 'water_pipe'
): GridPoint[] {
  const h = tiles.length;
  const w = tiles[0].length;
  const key = (x: number, y: number) => y * w + x;
  const startKey = key(start.x, start.y);
  const goalKey = key(goal.x, goal.y);

  const open: number[] = [startKey];
  const openSet = new Set<number>([startKey]);
  const closed = new Set<number>();
  const cameFrom = new Map<number, number>();
  const gScore = new Map<number, number>([[startKey, 0]]);
  const fScore = new Map<number, number>([
    [startKey, Math.abs(goal.x - start.x) + Math.abs(goal.y - start.y)],
  ]);

  while (open.length > 0) {
    let bestIdx = 0;
    let bestF = fScore.get(open[0]) ?? Infinity;
    for (let i = 1; i < open.length; i++) {
      const f = fScore.get(open[i]) ?? Infinity;
      if (f < bestF) {
        bestF = f;
        bestIdx = i;
      }
    }
    const current = open[bestIdx];
    if (current === goalKey) {
      const path: GridPoint[] = [];
      let cur: number | undefined = current;
      while (cur !== undefined) {
        path.push({ x: cur % w, y: Math.floor(cur / w) });
        cur = cameFrom.get(cur);
      }
      path.reverse();
      return path;
    }
    open.splice(bestIdx, 1);
    openSet.delete(current);
    closed.add(current);
    const cx = current % w;
    const cy = Math.floor(current / w);

    for (const d of DIRS) {
      const nx = cx + d.x;
      const ny = cy + d.y;
      if (!inBounds(nx, ny, w, h)) continue;
      const nKey = key(nx, ny);
      if (closed.has(nKey)) continue;
      const tile = tiles[ny][nx];
      const isEndpoint = nKey === goalKey || nKey === startKey;

      if (!isEndpoint) {
        if (tile.building !== 'none') continue;
        if (tile.station !== 'none') continue;
        // NEVER let starter rail overlap road tiles or vice versa!
        if (mode === 'rail' && tile.road !== 'none') continue;
        if (mode === 'road' && tile.rail !== 'none') continue;
      }

      let cost = 1.2;
      if (mode === 'road' && tile.road !== 'none') cost = 0.5;
      else if (mode === 'rail' && tile.rail !== 'none') cost = 0.5;
      else if (mode === 'powerline' && tile.powerline) cost = 0.4;
      else if (mode === 'water_pipe' && tile.waterPipe) cost = 0.4;
      else if (tile.terrain === 'water') cost = 4.5;
      else if (tile.slopeMask !== 0) cost = 2.6;

      const tentativeG = (gScore.get(current) ?? Infinity) + cost;
      if (tentativeG < (gScore.get(nKey) ?? Infinity)) {
        cameFrom.set(nKey, current);
        gScore.set(nKey, tentativeG);
        fScore.set(nKey, tentativeG + Math.abs(goal.x - nx) + Math.abs(goal.y - ny));
        if (!openSet.has(nKey)) {
          open.push(nKey);
          openSet.add(nKey);
        }
      }
    }
  }
  return buildDragLine(start, goal);
}
