import {
  CITY_COLORS,
  CITY_NAMES,
  CIVIC_META,
  DEFAULT_MAP_CONFIG,
  INDUSTRY_META,
  POWER_CATCHMENT_RADIUS,
  POWER_PLANT_META,
  STATION_CATCHMENT_RADIUS,
  WATER_CATCHMENT_RADIUS,
} from './constants';
import { buildInitialCorridorPath, inBounds, tileHasRail, tileHasRoad } from './pathfinding';
import {
  CargoType,
  City,
  CivicFacility,
  CivicFacilityKind,
  ClimateKind,
  Company,
  ExternalTradeState,
  FiscalPolicy,
  GameState,
  Industry,
  IndustryType,
  MacroEconomy,
  MapConfig,
  MonetaryPolicy,
  PowerPlant,
  PowerPlantKind,
  PublicBudget,
  Station,
  StationType,
  Tile,
  TrafficLaws,
  WaterPlant,
} from './types';

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function emptyWaiting(): Record<CargoType, number> {
  return {
    passengers: 0,
    grains: 0,
    food: 0,
    ore: 0,
    steel: 0,
    goods: 0,
    timber: 0,
  };
}

export function createEmptyBudget(): PublicBudget {
  return {
    icmsRevenue: 0,
    issRevenue: 0,
    fuelTaxRevenue: 0,
    fleetTaxRevenue: 0,
    iptuRevenue: 0,
    tollRevenue: 0,
    tariffRevenue: 0,
    envFinesRevenue: 0,
    infraMaintenance: 0,
    powerMaintenance: 0,
    waterMaintenance: 0,
    civicMaintenance: 0,
    debtInterest: 0,
    subsidiesSpent: 0,
  };
}

export function linkStationIndustries(station: Station, industries: Industry[]): void {
  if (station.isExternalBorder) {
    station.linkedIndustryIds = [];
    return;
  }
  station.linkedIndustryIds = industries
    .filter(
      (ind) =>
        Math.abs(ind.x - station.x) + Math.abs(ind.y - station.y) <= STATION_CATCHMENT_RADIUS
    )
    .map((ind) => ind.id);
}

/**
 * Computes live power grid connectivity via BFS from all PowerPlants across powerline tiles!
 */
export function recomputePowerGrid(state: GameState): void {
  const w = state.mapWidth;
  const h = state.mapHeight;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      state.tiles[y][x].powered = false;
    }
  }

  const visited = new Uint8Array(w * h);
  const queue: Array<{ x: number; y: number }> = [];

  for (const pp of state.powerPlants) {
    const idx = pp.y * w + pp.x;
    if (!visited[idx]) {
      visited[idx] = 1;
      queue.push({ x: pp.x, y: pp.y });
    }
  }

  // BFS along powerline tiles (and 1-tile neighbors of power plants)
  const energizedNodes: Array<{ x: number; y: number }> = [];
  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    energizedNodes.push(cur);
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    for (const [dx, dy] of dirs) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (!inBounds(nx, ny, w, h)) continue;
      const ni = ny * w + nx;
      if (visited[ni]) continue;
      const nt = state.tiles[ny][nx];
      if (nt.powerline || nt.powerPlantId !== null) {
        visited[ni] = 1;
        queue.push({ x: nx, y: ny });
      }
    }
  }

  // Mark catchment radius around every energized power tower / plant
  for (const node of energizedNodes) {
    for (let dy = -POWER_CATCHMENT_RADIUS; dy <= POWER_CATCHMENT_RADIUS; dy++) {
      for (let dx = -POWER_CATCHMENT_RADIUS; dx <= POWER_CATCHMENT_RADIUS; dx++) {
        if (Math.abs(dx) + Math.abs(dy) > POWER_CATCHMENT_RADIUS) continue;
        const x = node.x + dx;
        const y = node.y + dy;
        if (inBounds(x, y, w, h)) {
          state.tiles[y][x].powered = true;
        }
      }
    }
  }

  // Calculate total MW capacity vs total MW demand
  const totalCapacityMW = state.powerPlants.reduce((acc, p) => acc + p.capacityMW, 0);
  let totalDemandMW = 0;
  let connectedCount = 0;
  const totalConsumers = state.cities.length + state.industries.length;

  for (const city of state.cities) {
    const powered = state.tiles[city.centerY][city.centerX].powered;
    city.powered = powered;
    if (powered) {
      connectedCount += 1;
      totalDemandMW += Math.round(city.population / 95);
    }
  }

  for (const ind of state.industries) {
    const powered = state.tiles[ind.y][ind.x].powered;
    ind.powered = powered;
    if (powered) {
      connectedCount += 1;
      totalDemandMW += ind.type === 'steelworks' || ind.type === 'factory' ? 16 : 9;
    }
  }

  // Electrified rail demand
  let elecTiles = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (state.tiles[y][x].rail === 'rail' && state.tiles[y][x].electrified && state.tiles[y][x].powered) {
        elecTiles++;
      }
    }
  }
  totalDemandMW += Math.round(elecTiles * 0.45);

  // Apply active power outage crisis penalty & efficiency program multiplier!
  const hasPowerCrisis = state.activeCrises.some((c) => c.kind === 'power_outage');
  const effCap = Math.round(totalCapacityMW * (hasPowerCrisis ? 0.65 : 1.0));
  const effDemand = Math.round(totalDemandMW * state.efficiencyFactor);
  const blackoutRisk = effDemand > effCap || hasPowerCrisis;
  state.power = {
    totalCapacityMW: effCap,
    totalDemandMW: effDemand,
    coveragePct: totalConsumers > 0 ? Math.round((connectedCount / totalConsumers) * 100) : 100,
    blackoutRisk,
  };
}

/**
 * Computes live water treatment & distribution connectivity via BFS from all WaterPlants (ETAs)!
 */
export function recomputeWaterGrid(state: GameState): void {
  const w = state.mapWidth;
  const h = state.mapHeight;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      state.tiles[y][x].watered = false;
    }
  }

  const visited = new Uint8Array(w * h);
  const queue: Array<{ x: number; y: number }> = [];

  for (const wp of state.waterPlants) {
    const idx = wp.y * w + wp.x;
    if (!visited[idx]) {
      visited[idx] = 1;
      queue.push({ x: wp.x, y: wp.y });
    }
  }

  const wetNodes: Array<{ x: number; y: number }> = [];
  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    wetNodes.push(cur);
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    for (const [dx, dy] of dirs) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (!inBounds(nx, ny, w, h)) continue;
      const ni = ny * w + nx;
      if (visited[ni]) continue;
      const nt = state.tiles[ny][nx];
      if (nt.waterPipe || nt.waterPlantId !== null) {
        visited[ni] = 1;
        queue.push({ x: nx, y: ny });
      }
    }
  }

  for (const node of wetNodes) {
    for (let dy = -WATER_CATCHMENT_RADIUS; dy <= WATER_CATCHMENT_RADIUS; dy++) {
      for (let dx = -WATER_CATCHMENT_RADIUS; dx <= WATER_CATCHMENT_RADIUS; dx++) {
        if (Math.abs(dx) + Math.abs(dy) > WATER_CATCHMENT_RADIUS) continue;
        const x = node.x + dx;
        const y = node.y + dy;
        if (inBounds(x, y, w, h)) {
          state.tiles[y][x].watered = true;
        }
      }
    }
  }

  const rawCap = state.waterPlants.reduce((acc, p) => acc + p.capacityML, 0);
  const hasDrought = state.activeCrises.some((c) => c.kind === 'water_drought');
  const effCap = Math.round(rawCap * (hasDrought ? 0.6 : 1.0));

  let totalDemandML = 0;
  let connectedCount = 0;
  const totalConsumers = state.cities.length + state.industries.length;

  for (const city of state.cities) {
    const watered = state.tiles[city.centerY][city.centerX].watered;
    city.watered = watered;
    if (watered) {
      connectedCount += 1;
      totalDemandML += Math.round(city.population / 110);
    }
  }

  for (const ind of state.industries) {
    const watered = state.tiles[ind.y][ind.x].watered;
    ind.watered = watered;
    if (watered) {
      connectedCount += 1;
      totalDemandML += ind.type === 'mill' || ind.type === 'farm' || ind.type === 'steelworks' ? 10 : 6;
    }
  }

  const effDemand = Math.round(totalDemandML * state.efficiencyFactor);
  const shortageRisk = effDemand > effCap || hasDrought;
  state.water = {
    totalCapacityML: effCap,
    totalDemandML: effDemand,
    coveragePct: totalConsumers > 0 ? Math.round((connectedCount / totalConsumers) * 100) : 100,
    shortageRisk,
  };
}

/**
 * Recomputes spatial Pollution (0..100), Civic Safety Coverage (Police, Fire, IBAMA, ETE Sewage),
 * and City Crime / Environment metrics across the entire map!
 */
export function recomputeCivicAndEnvironment(state: GameState): void {
  const w = state.mapWidth;
  const h = state.mapHeight;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      state.tiles[y][x].pollution = 0;
      state.tiles[y][x].safetyScore = 15;
    }
  }

  const addRadial = (
    cx: number,
    cy: number,
    radius: number,
    peak: number,
    field: 'pollution' | 'safetyScore'
  ) => {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const d = Math.abs(dx) + Math.abs(dy);
        if (d > radius) continue;
        const x = cx + dx;
        const y = cy + dy;
        if (!inBounds(x, y, w, h)) continue;
        const falloff = 1 - d / (radius + 1);
        state.tiles[y][x][field] = Math.max(
          0,
          Math.min(100, state.tiles[y][x][field] + peak * falloff)
        );
      }
    }
  };

  // 1. Pollution sources (heavy industry, coal plants, untreated cities, dense road traffic)
  for (const ind of state.industries) {
    const emit =
      ind.type === 'steelworks'
        ? 62
        : ind.type === 'mine' || ind.type === 'factory'
        ? 44
        : ind.type === 'mill'
        ? 22
        : 8;
    addRadial(ind.x, ind.y, 5, emit, 'pollution');
  }
  for (const pp of state.powerPlants) {
    if (!pp.clean) addRadial(pp.x, pp.y, 6, 58, 'pollution');
  }
  for (const city of state.cities) {
    const urbanEmit = Math.min(48, 16 + city.population / 120);
    addRadial(city.centerX, city.centerY, 5, urbanEmit, 'pollution');
  }

  // Road traffic pollution + Forest natural air cleaning
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const t = state.tiles[y][x];
      if (t.trafficLoad > 1.5 && t.road !== 'none') {
        t.pollution = Math.min(100, t.pollution + t.trafficLoad * 3.5);
      }
      if (t.terrain === 'forest') {
        t.pollution = Math.max(0, t.pollution - 12);
      }
    }
  }

  // 2. Civic Facilities mitigation (Police, Fire, IBAMA, ETE Sewage)
  const ibamaMult =
    state.laws.ibamaRigor === 'high' ? 1.3 : state.laws.ibamaRigor === 'low' ? 0.7 : 1.0;
  const policeMult =
    state.laws.policeBudgetLevel === 3 ? 1.28 : state.laws.policeBudgetLevel === 1 ? 0.75 : 1.0;

  for (const fac of state.civicFacilities) {
    if (fac.kind === 'police') {
      addRadial(fac.x, fac.y, fac.radius, 52 * policeMult, 'safetyScore');
    } else if (fac.kind === 'fire_station') {
      addRadial(fac.x, fac.y, fac.radius, 38, 'safetyScore');
    } else if (fac.kind === 'ibama') {
      addRadial(fac.x, fac.y, fac.radius, -38 * ibamaMult, 'pollution');
      addRadial(fac.x, fac.y, fac.radius, 18, 'safetyScore');
    } else if (fac.kind === 'sewage_plant') {
      addRadial(fac.x, fac.y, fac.radius, -46, 'pollution');
    }
  }

  const hasCrimeWave = state.activeCrises.some((c) => c.kind === 'crime_wave');
  const hasPollutionAlert = state.activeCrises.some((c) => c.kind === 'pollution_alert');

  let sumPoll = 0;
  let sumCrime = 0;
  let sewageCov = 0;
  let safetyCov = 0;
  let ibamaCov = 0;

  const isCoveredBy = (cx: number, cy: number, kind: CivicFacilityKind) =>
    state.civicFacilities.some(
      (f) => f.kind === kind && Math.abs(f.x - cx) + Math.abs(f.y - cy) <= f.radius
    );

  for (const city of state.cities) {
    city.policeCovered = isCoveredBy(city.centerX, city.centerY, 'police');
    city.fireCovered = isCoveredBy(city.centerX, city.centerY, 'fire_station');
    city.ibamaCovered = isCoveredBy(city.centerX, city.centerY, 'ibama');
    city.sewageTreated = isCoveredBy(city.centerX, city.centerY, 'sewage_plant');

    const tilePoll = state.tiles[city.centerY][city.centerX].pollution;
    city.pollution = Math.round(
      Math.max(0, Math.min(100, tilePoll + (hasPollutionAlert ? 22 : 0) - (city.sewageTreated ? 12 : 0)))
    );

    const baseCrime =
      26 +
      city.unemployment * 140 +
      (hasCrimeWave ? 24 : 0) -
      (city.policeCovered ? 24 * policeMult : -14) -
      (city.fireCovered ? 4 : 0);
    city.crimeRate = Math.round(Math.max(4, Math.min(92, baseCrime)));

    sumPoll += city.pollution;
    sumCrime += city.crimeRate;
    if (city.sewageTreated) sewageCov++;
    if (city.policeCovered && city.fireCovered) safetyCov++;
    if (city.ibamaCovered) ibamaCov++;
  }

  const n = Math.max(1, state.cities.length);
  state.environment = {
    avgPollution: Math.round(sumPoll / n),
    avgCrime: Math.round(sumCrime / n),
    sewageCoveragePct: Math.round((sewageCov / n) * 100),
    safetyCoveragePct: Math.round((safetyCov / n) * 100),
    ibamaCoveragePct: Math.round((ibamaCov / n) * 100),
  };
}

/**
 * Recomputes tile elevation, slopeMask (Simutrans 4-bit sw|se|ne|nw), and climate
 * from the continuous vertex heightmap `heights`.
 */
export function recomputeSlopesFromHeights(tiles: Tile[][], heights: number[][]): void {
  const h = tiles.length;
  const w = tiles[0].length;

  for (let pass = 0; pass < 5; pass++) {
    for (let vy = 0; vy <= h; vy++) {
      for (let vx = 0; vx <= w; vx++) {
        const cur = heights[vy][vx];
        if (vx > 0 && cur - heights[vy][vx - 1] > 1) heights[vy][vx] = heights[vy][vx - 1] + 1;
        if (vx < w && cur - heights[vy][vx + 1] > 1) heights[vy][vx] = heights[vy][vx + 1] + 1;
        if (vy > 0 && cur - heights[vy - 1][vx] > 1) heights[vy][vx] = heights[vy - 1][vx] + 1;
        if (vy < h && cur - heights[vy + 1][vx] > 1) heights[vy][vx] = heights[vy + 1][vx] + 1;
      }
    }
    // Eliminate opposite-corner saddle tiles (mask 5 or 10)
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const nw = heights[y][x];
        const ne = heights[y][x + 1];
        const se = heights[y + 1][x + 1];
        const sw = heights[y + 1][x];
        const base = Math.min(nw, ne, se, sw);
        if (base === 0 && Math.max(nw, ne, se, sw) === 0) continue;
        const m =
          ((sw > base ? 1 : 0) << 0) |
          ((se > base ? 1 : 0) << 1) |
          ((ne > base ? 1 : 0) << 2) |
          ((nw > base ? 1 : 0) << 3);
        if (m === 5) heights[y][x] = base + 1;
        else if (m === 10) heights[y + 1][x] = base + 1;
      }
    }
  }

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const t = tiles[y][x];
      const nw = heights[y][x];
      const ne = heights[y][x + 1];
      const se = heights[y + 1][x + 1];
      const sw = heights[y + 1][x];
      const base = Math.min(nw, ne, se, sw);
      const maxC = Math.max(nw, ne, se, sw);

      t.elevation = base;
      if (maxC === 0) {
        t.slopeMask = 0;
        t.terrain = 'water';
        t.climate = 'shore';
      } else {
        const bSw = sw > base ? 1 : 0;
        const bSe = se > base ? 1 : 0;
        const bNe = ne > base ? 1 : 0;
        const bNw = nw > base ? 1 : 0;
        const mask = (bSw << 0) | (bSe << 1) | (bNe << 2) | (bNw << 3);
        t.slopeMask = mask === 15 ? 0 : mask;

        if (t.terrain === 'water') t.terrain = 'grass';
        if (base === 0 && mask !== 0) {
          t.climate = 'shore';
          if (t.terrain === 'forest') t.terrain = 'grass';
        } else if (base >= 3) {
          t.climate = mask !== 0 ? 'rock' : 'highland';
          t.terrain = 'hill';
        } else if (base === 2) {
          t.climate = mask !== 0 ? 'highland' : 'meadow';
          if (t.terrain !== 'forest') t.terrain = 'hill';
        } else {
          t.climate = t.terrain === 'forest' ? 'grass' : (x + y) % 5 === 0 ? 'meadow' : 'grass';
        }
      }
    }
  }
}

export function gradeTileFlat(tiles: Tile[][], heights: number[][], x: number, y: number): void {
  const t = tiles[y]?.[x];
  if (!t || t.terrain === 'water' || t.slopeMask === 0) return;
  const target = Math.max(1, t.elevation);
  heights[y][x] = target;
  heights[y][x + 1] = target;
  heights[y + 1][x] = target;
  heights[y + 1][x + 1] = target;
}

/**
 * Checks every tile with road or rail and grades it flat if the way turns on a slope,
 * intersects on a slope, or enters a slope sideways (perpendicular to slope gradient!).
 * This guarantees 100% seamless Simutrans road/rail slopes with zero breaks!
 */
export function enforceCleanWaySlopes(tiles: Tile[][], heights: number[][]): void {
  const h = tiles.length;
  const w = tiles[0].length;
  for (let pass = 0; pass < 3; pass++) {
    let changed = false;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const t = tiles[y][x];
        if (t.terrain === 'water' || t.slopeMask === 0) continue;
        const hasR = tileHasRoad(t);
        const hasT = tileHasRail(t);
        if (!hasR && !hasT) continue;

        // Stations or crossings MUST always be flat!
        if (t.station !== 'none' || (hasR && hasT)) {
          gradeTileFlat(tiles, heights, x, y);
          changed = true;
          continue;
        }

        // Compute RIBI for the active way
        const check = hasR ? tileHasRoad : tileHasRail;
        let ribi = 0;
        if (y > 0 && check(tiles[y - 1][x])) ribi |= 1;
        if (x < w - 1 && check(tiles[y][x + 1])) ribi |= 2;
        if (y < h - 1 && check(tiles[y + 1][x])) ribi |= 4;
        if (x > 0 && check(tiles[y][x - 1])) ribi |= 8;

        const isPureNS = ribi === 5 || ribi === 1 || ribi === 4;
        const isPureEW = ribi === 10 || ribi === 2 || ribi === 8;

        // Valid straight slopes: mask 3 & 12 are N-S ramps; mask 6 & 9 are W-E ramps!
        const validNS = isPureNS && (t.slopeMask === 3 || t.slopeMask === 12);
        const validEW = isPureEW && (t.slopeMask === 6 || t.slopeMask === 9);

        if (!validNS && !validEW) {
          gradeTileFlat(tiles, heights, x, y);
          changed = true;
        }
      }
    }
    if (!changed) break;
    recomputeSlopesFromHeights(tiles, heights);
  }
}

export function flattenPatch(
  heights: number[][],
  cx: number,
  cy: number,
  radius: number,
  targetH = 1
): void {
  const maxY = heights.length - 1;
  const maxX = heights[0].length - 1;
  for (let vy = Math.max(0, cy - radius); vy <= Math.min(maxY, cy + radius + 1); vy++) {
    for (let vx = Math.max(0, cx - radius); vx <= Math.min(maxX, cx + radius + 1); vx++) {
      if (heights[vy][vx] > 0) {
        heights[vy][vx] = targetH;
      }
    }
  }
}

export function generateWorld(customConfig?: Partial<MapConfig>): GameState {
  const cfg: MapConfig = { ...DEFAULT_MAP_CONFIG, ...customConfig };
  const seed =
    cfg.seed && Number.isFinite(cfg.seed) && cfg.seed > 0
      ? Math.floor(cfg.seed)
      : Math.floor(Math.random() * 900000) + 100000;
  const rand = mulberry32(seed);
  const w = cfg.mapSize;
  const h = cfg.mapSize;
  const startYear = Math.max(1960, Math.min(2025, Math.round(cfg.startYear)));
  const shortYear = String(startYear).slice(-2);

  const coarse = Math.max(6, Math.round(w / 7));
  const gridN = Math.ceil((w + 2) / coarse) + 3;
  const noiseGrid: number[][] = Array.from({ length: gridN }, () =>
    Array.from({ length: gridN }, () => rand())
  );
  const sampleNoise = (x: number, y: number) => {
    const gx = x / coarse;
    const gy = y / coarse;
    const x0 = Math.floor(gx);
    const y0 = Math.floor(gy);
    const fx = gx - x0;
    const fy = gy - y0;
    const u = fx * fx * (3 - 2 * fx);
    const v = fy * fy * (3 - 2 * fy);
    const a = noiseGrid[y0][x0];
    const b = noiseGrid[y0][x0 + 1];
    const c = noiseGrid[y0 + 1][x0];
    const d = noiseGrid[y0 + 1][x0 + 1];
    return a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v;
  };

  const riverPhase = rand() * Math.PI * 2;
  const riverCenterY = (x: number) =>
    Math.floor(h * 0.56 + Math.sin(x * (6.6 / w) + riverPhase) * (h * 0.095) + (x - w * 0.5) * 0.1);

  const hillThresh2 =
    cfg.terrainRelief === 'flat' ? 0.84 : cfg.terrainRelief === 'mountainous' ? 0.46 : 0.62;
  const hillThresh3 =
    cfg.terrainRelief === 'flat' ? 0.96 : cfg.terrainRelief === 'mountainous' ? 0.65 : 0.79;

  const heights: number[][] = [];
  for (let vy = 0; vy <= h; vy++) {
    const row: number[] = [];
    for (let vx = 0; vx <= w; vx++) {
      const rCy = riverCenterY(vx);
      const distRiver = Math.abs(vy - rCy);
      const n = sampleNoise(vx, vy);
      let vh = 1;
      if (distRiver <= 2.15) {
        vh = 0;
      } else if (n > hillThresh3 && distRiver > 4.5) {
        vh = 3;
      } else if (n > hillThresh2 && distRiver > 3.2) {
        vh = 2;
      }
      row.push(vh);
    }
    heights.push(row);
  }

  // Dynamically scaled City Anchors based on mapSize & cityCount (3..10)
  const relAnchors: Array<{ rx: number; ry: number }> = [
    { rx: 0.22, ry: 0.24 }, // City 0 (North-West capital)
    { rx: 0.68, ry: 0.24 }, // City 1 (North-East)
    { rx: 0.45, ry: 0.46 }, // City 2 (Center-North of river)
    { rx: 0.24, ry: 0.78 }, // City 3 (South-West)
    { rx: 0.74, ry: 0.78 }, // City 4 (South-East)
    { rx: 0.48, ry: 0.16 }, // City 5
    { rx: 0.16, ry: 0.50 }, // City 6
    { rx: 0.80, ry: 0.50 }, // City 7
    { rx: 0.50, ry: 0.82 }, // City 8
    { rx: 0.36, ry: 0.30 }, // City 9
  ];
  const wantCities = Math.max(3, Math.min(10, Math.round(cfg.cityCount)));
  const cityAnchors = relAnchors.slice(0, wantCities).map((a) => ({
    x: Math.max(6, Math.min(w - 8, Math.round(a.rx * w))),
    y: Math.max(6, Math.min(h - 7, Math.round(a.ry * h))),
  }));
  for (const anc of cityAnchors) {
    flattenPatch(heights, anc.x, anc.y, 4, 1);
  }
  // Flatten the International Border Gateway zone on the East edge
  const gatewayX = w - 2;
  const gatewayY = Math.max(8, Math.min(h - 10, Math.round(h * 0.24)));
  flattenPatch(heights, gatewayX - 1, gatewayY, 3, 1);

  const tiles: Tile[][] = [];
  for (let y = 0; y < h; y++) {
    const row: Tile[] = [];
    for (let x = 0; x < w; x++) {
      const n = sampleNoise(x + 11, y + 7);
      const isForest = n < 0.34;
      row.push({
        x,
        y,
        elevation: 1,
        slopeMask: 0,
        climate: 'grass' as ClimateKind,
        terrain: isForest ? 'forest' : 'grass',
        treeSeed: Math.floor(rand() * 10000),
        road: 'none',
        rail: 'none',
        powerline: false,
        powered: false,
        waterPipe: false,
        watered: false,
        electrified: false,
        hasSignal: false,
        signalRed: false,
        isBridge: false,
        bridgeAxis: null,
        isTunnel: false,
        tunnelMode: 'none',
        tunnelPortalDir: null,
        airportPart: 'none',
        station: 'none',
        stationId: null,
        building: 'none',
        buildingLevel: 1,
        buildingVariant: Math.floor(rand() * 6),
        cityId: null,
        industryId: null,
        industrySubX: 0,
        industrySubY: 0,
        powerPlantId: null,
        waterPlantId: null,
        civicFacilityId: null,
        trafficLoad: 0,
        landValue: 25 + Math.floor(rand() * 20),
        pollution: 0,
        safetyScore: 15,
      });
    }
    tiles.push(row);
  }

  recomputeSlopesFromHeights(tiles, heights);

  let nextId = 1;
  const genId = (prefix: string) => `${prefix}_${nextId++}`;

  const cities: City[] = [];
  const industries: Industry[] = [];
  const powerPlants: PowerPlant[] = [];
  const waterPlants: WaterPlant[] = [];
  const civicFacilities: CivicFacility[] = [];
  const stations: Station[] = [];

  const findFlatLandNear = (tx: number, ty: number, maxR = 7, avoidCity = false) => {
    for (let r = 0; r <= maxR; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const x = tx + dx;
          const y = ty + dy;
          if (!inBounds(x, y, w - 3, h - 3) || x < 2 || y < 2) continue;
          const t = tiles[y][x];
          if (
            t.terrain === 'water' ||
            t.slopeMask !== 0 ||
            t.building !== 'none' ||
            t.station !== 'none' ||
            t.road !== 'none' ||
            t.rail !== 'none'
          )
            continue;
          if (avoidCity && t.cityId !== null) continue;
          return { x, y };
        }
      }
    }
    return null;
  };

  // 1. Place 5 Cities
  cityAnchors.forEach((anchor, idx) => {
    const spot = findFlatLandNear(anchor.x, anchor.y, 7);
    if (!spot) return;
    const { x: cx, y: cy } = spot;
    const cityId = genId('city');
    const initialPop = idx < 2 ? 1850 + Math.floor(rand() * 450) : 1150 + Math.floor(rand() * 500);

    const city: City = {
      id: cityId,
      name: CITY_NAMES[idx % CITY_NAMES.length],
      centerX: cx,
      centerY: cy,
      population: initialPop,
      happiness: 72,
      jobs: Math.floor(initialPop * 0.56),
      unemployment: 0.07,
      foodSupplied: 65,
      goodsSupplied: 55,
      powered: false,
      watered: false,
      sewageTreated: false,
      policeCovered: false,
      fireCovered: false,
      ibamaCovered: false,
      crimeRate: 28,
      pollution: 22,
      migrationNet: 0,
      growthProgress: 0,
      color: CITY_COLORS[idx % CITY_COLORS.length],
    };
    cities.push(city);

    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        const x = cx + dx;
        const y = cy + dy;
        if (!inBounds(x, y, w, h)) continue;
        const t = tiles[y][x];
        if (t.terrain === 'water' || t.slopeMask !== 0) continue;
        if (Math.abs(dx) + Math.abs(dy) <= 4) {
          t.cityId = cityId;
          t.landValue = Math.min(95, 55 + (4 - (Math.abs(dx) + Math.abs(dy))) * 10);
        }
      }
    }

    for (let d = -2; d <= 2; d++) {
      if (inBounds(cx + d, cy, w, h) && tiles[cy][cx + d].terrain !== 'water' && tiles[cy][cx + d].slopeMask === 0) {
        tiles[cy][cx + d].road = 'street';
      }
      if (inBounds(cx, cy + d, w, h) && tiles[cy + d][cx].terrain !== 'water' && tiles[cy + d][cx].slopeMask === 0) {
        tiles[cy + d][cx].road = 'street';
      }
    }

    const hallSpot = { x: cx + 1, y: cy + 1 };
    if (inBounds(hallSpot.x, hallSpot.y, w, h) && tiles[hallSpot.y][hallSpot.x].slopeMask === 0) {
      const th = tiles[hallSpot.y][hallSpot.x];
      th.road = 'none';
      th.building = 'town_hall';
      th.buildingLevel = 2;
      th.terrain = 'grass';
      th.cityId = cityId;
    }

    let placedMarket = false;
    const offsets = [
      { dx: -1, dy: -1, kind: 'shop' as const, lvl: 1 },
      { dx: 1, dy: -1, kind: 'apartment' as const, lvl: 2 },
      { dx: -1, dy: 1, kind: 'house' as const, lvl: 1 },
      { dx: -2, dy: -1, kind: 'house' as const, lvl: 1 },
      { dx: 2, dy: -1, kind: 'house' as const, lvl: 1 },
      { dx: -1, dy: -2, kind: 'house' as const, lvl: 1 },
      { dx: 1, dy: -2, kind: 'shop' as const, lvl: 1 },
      { dx: -2, dy: 1, kind: 'house' as const, lvl: 1 },
      { dx: 2, dy: 1, kind: 'apartment' as const, lvl: 1 },
      { dx: -1, dy: 2, kind: 'house' as const, lvl: 1 },
      { dx: 1, dy: 2, kind: 'office' as const, lvl: 1 },
    ];

    for (const off of offsets) {
      const x = cx + off.dx;
      const y = cy + off.dy;
      if (!inBounds(x, y, w, h)) continue;
      const t = tiles[y][x];
      if (t.terrain === 'water' || t.slopeMask !== 0 || t.road !== 'none' || t.building !== 'none')
        continue;
      t.terrain = 'grass';
      t.cityId = cityId;

      if (!placedMarket && off.kind === 'shop') {
        const indId = genId('ind');
        t.building = 'industry';
        t.industryId = indId;
        industries.push({
          id: indId,
          name: `Mercado ${city.name}`,
          type: 'market',
          x,
          y,
          width: 1,
          height: 1,
          cityId,
          produces: null,
          consumes: idx % 2 === 0 ? 'food' : 'goods',
          inputStock: 18,
          outputStock: 0,
          maxStock: 90,
          productionRate: INDUSTRY_META.market.rate,
          subsidized: false,
          powered: false,
          watered: false,
          ownerName: `Comércio Local ${city.name}`,
          monthlyOutput: 0,
          health: 80,
        });
        placedMarket = true;
      } else {
        t.building = off.kind;
        t.buildingLevel = off.lvl;
      }
    }
  });

  // 2. Place Multi-Tile 2x2 / 2x1 HD Supply-Chain Industries!
  const findMultiTileSpot = (ax: number, ay: number, fw: number, fh: number, maxR = 8) => {
    for (let r = 0; r <= maxR; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const x0 = ax + dx;
          const y0 = ay + dy;
          if (x0 < 2 || y0 < 2 || x0 + fw >= w - 3 || y0 + fh >= h - 3) continue;
          let ok = true;
          for (let oy = 0; oy < fh && ok; oy++) {
            for (let ox = 0; ox < fw && ok; ox++) {
              const t = tiles[y0 + oy][x0 + ox];
              if (
                t.terrain === 'water' ||
                t.building !== 'none' ||
                t.station !== 'none' ||
                t.road !== 'none' ||
                t.rail !== 'none' ||
                t.cityId !== null
              ) {
                ok = false;
              }
            }
          }
          if (ok) return { x: x0, y: y0 };
        }
      }
    }
    return null;
  };

  const allIndustryPlans: Array<{ type: IndustryType; rx: number; ry: number; label: string }> = [
    { type: 'farm', rx: 0.36, ry: 0.13, label: 'Fazenda & Moinho Boa Vista' },
    { type: 'mill', rx: 0.50, ry: 0.21, label: 'Moinho Alimentos Imperial' },
    { type: 'mine', rx: 0.80, ry: 0.45, label: 'Mineradora Serra Alta' },
    { type: 'steelworks', rx: 0.58, ry: 0.67, label: 'Siderúrgica Nacional' },
    { type: 'factory', rx: 0.38, ry: 0.77, label: 'Montadora Progresso' },
    { type: 'farm', rx: 0.14, ry: 0.48, label: 'AgroVale Grãos' },
    { type: 'lumber', rx: 0.76, ry: 0.12, label: 'Serraria Florestal Pinhal' },
    { type: 'mill', rx: 0.30, ry: 0.64, label: 'Alimentos do Sul' },
    { type: 'farm', rx: 0.84, ry: 0.66, label: 'Fazenda Horizonte' },
    { type: 'mine', rx: 0.16, ry: 0.82, label: 'Extração Pedra Branca' },
    { type: 'steelworks', rx: 0.62, ry: 0.36, label: 'Usina Metalúrgica Leste' },
    { type: 'factory', rx: 0.78, ry: 0.84, label: 'Indústria Eletromecânica' },
    { type: 'lumber', rx: 0.22, ry: 0.12, label: 'Madeireira Vale Verde' },
  ];
  const indLimit =
    cfg.industryDensity === 'low' ? 5 : cfg.industryDensity === 'high' ? allIndustryPlans.length : 8;
  const industryPlan = allIndustryPlans.slice(0, indLimit).map((p) => ({
    type: p.type,
    ax: Math.max(4, Math.min(w - 6, Math.round(p.rx * w))),
    ay: Math.max(4, Math.min(h - 6, Math.round(p.ry * h))),
    label: p.label,
  }));

  for (const plan of industryPlan) {
    const meta = INDUSTRY_META[plan.type];
    const spot = findMultiTileSpot(plan.ax, plan.ay, meta.width, meta.height, 8);
    if (!spot) continue;
    const indId = genId('ind');
    // Grade the multi-tile footprint cleanly flat!
    for (let oy = 0; oy < meta.height; oy++) {
      for (let ox = 0; ox < meta.width; ox++) {
        gradeTileFlat(tiles, heights, spot.x + ox, spot.y + oy);
      }
    }
    recomputeSlopesFromHeights(tiles, heights);

    for (let oy = 0; oy < meta.height; oy++) {
      for (let ox = 0; ox < meta.width; ox++) {
        const t = tiles[spot.y + oy][spot.x + ox];
        t.building = 'industry';
        t.industryId = indId;
        t.industrySubX = ox;
        t.industrySubY = oy;
        if (t.terrain === 'forest') t.terrain = 'grass';
      }
    }
    industries.push({
      id: indId,
      name: plan.label,
      type: plan.type,
      x: spot.x,
      y: spot.y,
      width: meta.width,
      height: meta.height,
      cityId: null,
      produces: meta.produces,
      consumes: meta.consumes,
      inputStock: meta.consumes ? 25 : 0,
      outputStock: meta.produces ? 30 : 0,
      maxStock: 120,
      productionRate: meta.rate,
      subsidized: false,
      powered: false,
      watered: false,
      ownerName: plan.label,
      monthlyOutput: 0,
      health: 78,
    });
  }

  // 3. Place 2 Starter Power Plants (1 Thermal Coal Plant + 1 Wind Turbine Park!)
  const addStarterPowerPlant = (ax: number, ay: number, kind: PowerPlantKind, name: string) => {
    const spot = findFlatLandNear(ax, ay, 7, true);
    if (!spot) return null;
    const t = tiles[spot.y][spot.x];
    const id = genId('pp');
    const meta = POWER_PLANT_META[kind];
    t.building = 'power_plant';
    t.powerPlantId = id;
    t.terrain = 'grass';
    const pp: PowerPlant = {
      id,
      name,
      kind,
      x: spot.x,
      y: spot.y,
      capacityMW: meta.capacityMW,
      monthlyCost: meta.monthlyCost,
      clean: meta.clean,
    };
    powerPlants.push(pp);
    return pp;
  };

  const coalPP = addStarterPowerPlant(
    Math.round(w * 0.34),
    Math.round(h * 0.36),
    startYear >= 2000 ? 'gas' : 'coal',
    startYear >= 2000 ? 'Usina a Gás Central' : 'Usina Termelétrica Central'
  );
  addStarterPowerPlant(Math.round(w * 0.59), Math.round(h * 0.11), 'wind', 'Parque Eólico da Serra');

  // 3b. Place Starter Water Treatment Plant (ETA) near the river!
  let starterETA: WaterPlant | null = null;
  {
    let bestSpot: { x: number; y: number } | null = null;
    const minY = Math.round(h * 0.32);
    const maxY = Math.round(h * 0.7);
    const minX = Math.round(w * 0.3);
    const maxX = Math.round(w * 0.62);
    for (let y = minY; y <= maxY && !bestSpot; y++) {
      for (let x = minX; x <= maxX && !bestSpot; x++) {
        const t = tiles[y][x];
        if (t.terrain === 'water' || t.slopeMask !== 0 || t.building !== 'none' || t.cityId !== null) continue;
        let nearWater = false;
        for (let dy = -3; dy <= 3 && !nearWater; dy++) {
          for (let dx = -3; dx <= 3 && !nearWater; dx++) {
            if (inBounds(x + dx, y + dy, w, h) && tiles[y + dy][x + dx].terrain === 'water') nearWater = true;
          }
        }
        if (nearWater) bestSpot = { x, y };
      }
    }
    const spot = bestSpot ?? findFlatLandNear(Math.round(w * 0.42), Math.round(h * 0.55), 8, true);
    if (spot) {
      const t = tiles[spot.y][spot.x];
      const id = genId('wp');
      t.building = 'water_plant';
      t.waterPlantId = id;
      t.terrain = 'grass';
      starterETA = {
        id,
        name: 'ETA Rio Claro (Tratamento)',
        x: spot.x,
        y: spot.y,
        capacityML: 110,
        nearRiver: true,
        monthlyCost: 260,
      };
      waterPlants.push(starterETA);
    }
  }

  // 3c. Place Starter Civic Facilities (1 Police Station in City 0, 1 Fire Station in City 0, 1 IBAMA near forest/river!)
  const addStarterCivic = (ax: number, ay: number, kind: CivicFacilityKind, customName?: string) => {
    const spot = findFlatLandNear(ax, ay, 6, false);
    if (!spot) return null;
    const t = tiles[spot.y][spot.x];
    const meta = CIVIC_META[kind];
    const id = genId('civ');
    t.building = 'civic';
    t.civicFacilityId = id;
    t.terrain = 'grass';
    const fac: CivicFacility = {
      id,
      kind,
      name: customName ?? meta.label,
      x: spot.x,
      y: spot.y,
      radius: meta.radius,
      monthlyCost: meta.monthlyCost,
    };
    civicFacilities.push(fac);
    return fac;
  };
  if (cities.length >= 1) {
    addStarterCivic(cities[0].centerX - 3, cities[0].centerY + 1, 'police', `Delegacia ${cities[0].name}`);
    addStarterCivic(cities[0].centerX + 2, cities[0].centerY - 3, 'fire_station', `Bombeiros ${cities[0].name}`);
    addStarterCivic(Math.round(w * 0.46), Math.round(h * 0.36), 'ibama', 'Base IBAMA Central');
  }

  // 3d. Place 2 Starter River Ports on the riverbanks (near Serra Dourada & near South-East river bend!)
  const placeStarterRiverPort = (targetX: number, targetY: number, name: string, cityId: string | null) => {
    for (let r = 0; r <= 8; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const x = targetX + dx;
          const y = targetY + dy;
          if (!inBounds(x, y, w - 3, h - 3) || x < 2 || y < 2) continue;
          const t = tiles[y][x];
          if (t.terrain !== 'water' || t.isBridge || t.station !== 'none') continue;
          // Must touch a land tile!
          const touchesLand =
            tiles[y - 1][x].terrain !== 'water' ||
            tiles[y + 1][x].terrain !== 'water' ||
            tiles[y][x - 1].terrain !== 'water' ||
            tiles[y][x + 1].terrain !== 'water';
          if (!touchesLand) continue;
          const stId = genId('st');
          t.station = 'river_port';
          t.stationId = stId;
          const st: Station = {
            id: stId,
            name,
            type: 'river_port',
            x,
            y,
            cityId,
            linkedIndustryIds: [],
            waiting: { ...emptyWaiting(), passengers: 26 },
            waitingDestinations: {},
            monthlyThroughput: 0,
          };
          linkStationIndustries(st, industries);
          stations.push(st);
          return st;
        }
      }
    }
    return null;
  };
  if (cities.length >= 3) {
    placeStarterRiverPort(cities[2].centerX, cities[2].centerY + 4, `Porto Fluvial ${cities[2].name}`, cities[2].id);
    const secondPortCity = cities[4] ?? cities[cities.length - 1];
    placeStarterRiverPort(secondPortCity.centerX, secondPortCity.centerY - 5, `Porto Fluvial ${secondPortCity.name}`, secondPortCity.id);
  }

  // 3e. Place 2 Starter Airports (Domestic near Nova Esperança + International near Vale do Sol / South-West!)
  // That way Linhas Aéreas Brasil immediately flies HD BOAC 707 / 747 / Concorde / A320 across the sky!
  const placeStarterAirport = (ax: number, ay: number, name: string, cityId: string | null, isExt = false) => {
    for (let r = 0; r <= 7; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const x = ax + dx;
          const y = ay + dy;
          if (x < 3 || y < 3 || x + 2 >= w - 3 || y + 1 >= h - 3) continue;
          let ok = true;
          for (let ox = 0; ox < 3 && ok; ox++) {
            for (let oy = 0; oy < 2 && ok; oy++) {
              const t = tiles[y + oy][x + ox];
              if (t.terrain === 'water' || t.building !== 'none' || t.station !== 'none' || t.road !== 'none' || t.rail !== 'none') ok = false;
            }
          }
          if (!ok) continue;
          for (let ox = 0; ox < 3; ox++) {
            for (let oy = 0; oy < 2; oy++) {
              gradeTileFlat(tiles, heights, x + ox, y + oy);
            }
          }
          recomputeSlopesFromHeights(tiles, heights);

          const stId = genId('st');
          // 3-tile Runway along (x..x+2, y) + Terminal at (x+1, y+1) + Control Tower at (x, y+1)
          tiles[y][x].airportPart = 'runway';
          tiles[y][x + 1].airportPart = 'runway';
          tiles[y][x + 2].airportPart = 'runway';
          tiles[y][x + 1].station = 'airport';
          tiles[y][x + 1].stationId = stId;
          tiles[y + 1][x].airportPart = 'tower';
          tiles[y + 1][x + 1].airportPart = 'terminal';
          for (let ox = 0; ox < 3; ox++) {
            tiles[y][x + ox].terrain = 'grass';
            tiles[y + 1][x + ox].terrain = 'grass';
          }
          const st: Station = {
            id: stId,
            name,
            type: 'airport',
            x: x + 1,
            y,
            cityId,
            isExternalBorder: isExt,
            linkedIndustryIds: [],
            waiting: { ...emptyWaiting(), passengers: 44 },
            waitingDestinations: {},
            monthlyThroughput: 0,
          };
          stations.push(st);
          return st;
        }
      }
    }
    return null;
  };
  if (cities.length >= 2) {
    const destApCity = cities[3] ?? cities[cities.length - 1];
    placeStarterAirport(cities[0].centerX - 5, cities[0].centerY - 4, `Aeroporto ${cities[0].name}`, cities[0].id);
    placeStarterAirport(destApCity.centerX - 4, destApCity.centerY + 4, `Aeroporto Internacional ${destApCity.name}`, destApCity.id);
  }
  // Includes: Customs Building + External Bus Terminal + External Freight Terminal + External Train Station
  // plus highway & rail stubs extending to the map edge (x = w - 1)!
  // 4. Build INTERNATIONAL BORDER GATEWAY ("Ponte para o Exterior") on the East edge!
  tiles[gatewayY - 1][gatewayX].building = 'border_customs';
  tiles[gatewayY - 1][gatewayX].terrain = 'grass';

  // External Highway going off the Eastern map edge
  tiles[gatewayY][gatewayX + 1].road = 'highway';
  tiles[gatewayY][gatewayX].road = 'highway';
  tiles[gatewayY][gatewayX - 1].road = 'highway';

  // External Bus Terminal at (gatewayX, gatewayY)
  const extBusId = genId('st');
  tiles[gatewayY][gatewayX].station = 'bus_terminal';
  tiles[gatewayY][gatewayX].stationId = extBusId;
  const extBusStation: Station = {
    id: extBusId,
    name: 'Fronteira Exterior (Turismo/Ônibus)',
    type: 'bus_terminal',
    x: gatewayX,
    y: gatewayY,
    cityId: null,
    isExternalBorder: true,
    linkedIndustryIds: [],
    waiting: { ...emptyWaiting(), passengers: 36 },
    waitingDestinations: {},
    monthlyThroughput: 0,
  };
  stations.push(extBusStation);

  // External Freight Terminal at (gatewayX - 1, gatewayY + 1) connected to border highway
  const extFreightId = genId('st');
  tiles[gatewayY + 1][gatewayX - 1].station = 'freight_terminal';
  tiles[gatewayY + 1][gatewayX - 1].stationId = extFreightId;
  tiles[gatewayY + 1][gatewayX - 1].road = 'street';
  const extFreightStation: Station = {
    id: extFreightId,
    name: 'Alfândega Exterior (Exp./Imp.)',
    type: 'freight_terminal',
    x: gatewayX - 1,
    y: gatewayY + 1,
    cityId: null,
    isExternalBorder: true,
    linkedIndustryIds: [],
    waiting: { ...emptyWaiting(), goods: 28, food: 22 },
    waitingDestinations: {},
    monthlyThroughput: 0,
  };
  stations.push(extFreightStation);

  // External Railway Station at (gatewayX, gatewayY + 2) with track extending to map edge!
  const extRailId = genId('st');
  tiles[gatewayY + 2][gatewayX + 1].rail = 'rail';
  tiles[gatewayY + 2][gatewayX + 1].electrified = true;
  tiles[gatewayY + 2][gatewayX].rail = 'rail';
  tiles[gatewayY + 2][gatewayX].electrified = true;
  tiles[gatewayY + 2][gatewayX].station = 'train_station';
  tiles[gatewayY + 2][gatewayX].stationId = extRailId;
  tiles[gatewayY + 2][gatewayX - 1].rail = 'rail';
  tiles[gatewayY + 2][gatewayX - 1].electrified = true;
  const extRailStation: Station = {
    id: extRailId,
    name: 'Ferrovia Internacional (Exterior)',
    type: 'train_station',
    x: gatewayX,
    y: gatewayY + 2,
    cityId: null,
    isExternalBorder: true,
    linkedIndustryIds: [],
    waiting: { ...emptyWaiting(), passengers: 40, goods: 30, food: 24 },
    waitingDestinations: {},
    monthlyThroughput: 0,
  };
  stations.push(extRailStation);

  const external: ExternalTradeState = {
    gatewayX,
    gatewayY,
    roadStationId: extBusId,
    freightStationId: extFreightId,
    railStationId: extRailId,
    monthlyExportsValue: 0,
    monthlyImportsValue: 0,
    lastMonthExports: 0,
    lastMonthImports: 0,
    tradeBalance: 0,
    monthlyTourists: 0,
    lastMonthTourists: 0,
    monthlyNetImmigration: 0,
  };

  // Helper to place starter stations cleanly (with space around them so roads don't pierce depots!)
  const placeStarterStation = (
    tx: number,
    ty: number,
    type: Exclude<StationType, 'none'>,
    name: string,
    cityId: string | null
  ): Station | null => {
    for (let r = 1; r <= 5; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const x = tx + dx;
          const y = ty + dy;
          if (!inBounds(x, y, w - 3, h - 3) || x < 2 || y < 2) continue;
          const t = tiles[y][x];
          if (
            t.terrain === 'water' ||
            t.slopeMask !== 0 ||
            t.building !== 'none' ||
            t.station !== 'none' ||
            t.road !== 'none' ||
            t.rail !== 'none'
          )
            continue;
          const stId = genId('st');
          t.station = type;
          t.stationId = stId;
          t.terrain = 'grass';
          if (type === 'train_station') {
            t.rail = 'rail';
            t.electrified = true;
          } else {
            t.road = 'street';
          }
          const st: Station = {
            id: stId,
            name,
            type,
            x,
            y,
            cityId,
            linkedIndustryIds: [],
            waiting: emptyWaiting(),
            waitingDestinations: {},
            monthlyThroughput: 0,
          };
          linkStationIndustries(st, industries);
          stations.push(st);
          return st;
        }
      }
    }
    return null;
  };

  const layWayBetween = (
    ax: number,
    ay: number,
    bx: number,
    by: number,
    kind: 'street' | 'highway' | 'rail' | 'powerline' | 'water_pipe'
  ) => {
    const mode =
      kind === 'rail'
        ? 'rail'
        : kind === 'powerline'
        ? 'powerline'
        : kind === 'water_pipe'
        ? 'water_pipe'
        : 'road';
    const path = buildInitialCorridorPath(tiles, { x: ax, y: ay }, { x: bx, y: by }, mode);
    for (let i = 0; i < path.length; i++) {
      const p = path[i];
      const t = tiles[p.y][p.x];
      if (kind === 'powerline') {
        if (t.building === 'none' && t.station === 'none') {
          t.powerline = true;
        }
        continue;
      }
      if (kind === 'water_pipe') {
        if (t.terrain !== 'water') {
          t.waterPipe = true;
        }
        continue;
      }
      if (t.building !== 'none') continue;
      if (t.station !== 'none' && i > 0 && i < path.length - 1) continue;

      if (kind === 'rail') {
        if (t.road !== 'none') continue; // strictly avoid road+rail overlap!
        t.rail = 'rail';
        t.electrified = true;
        if (i > 1 && i < path.length - 2 && i % 5 === 0 && t.terrain !== 'water' && t.slopeMask === 0) {
          t.hasSignal = true;
        }
      } else {
        if (t.rail !== 'none') continue; // strictly avoid road+rail overlap!
        if (t.road === 'none') t.road = kind;
      }
      if (t.terrain === 'water') {
        t.isBridge = true;
        const prev = path[Math.max(0, i - 1)];
        const next = path[Math.min(path.length - 1, i + 1)];
        t.bridgeAxis = Math.abs(next.x - prev.x) >= Math.abs(next.y - prev.y) ? 'ew' : 'ns';
      }
    }
  };

  // 5. Build clean, non-overlapping starter corridors!
  if (cities.length >= 3) {
    const c0 = cities[0];
    const c1 = cities[1];
    const c2 = cities[2];

    // Highway corridor: City 0 <-> City 1 <-> International Border Gateway!
    const stBus0 = placeStarterStation(c0.centerX + 3, c0.centerY, 'bus_terminal', `Rodoviária ${c0.name}`, c0.id);
    const stBus1 = placeStarterStation(c1.centerX - 3, c1.centerY, 'bus_terminal', `Rodoviária ${c1.name}`, c1.id);
    if (stBus0 && stBus1) {
      layWayBetween(stBus0.x, stBus0.y, stBus1.x, stBus1.y, 'highway');
      // Connect City 1 directly to the International Border Highway so international tourism & trade start right away!
      layWayBetween(c1.centerX + 2, c1.centerY, gatewayX - 1, gatewayY, 'highway');
      stBus0.waiting.passengers = 30;
      stBus1.waiting.passengers = 28;
    }

    // Freight corridor: Farm -> Mill -> City 0
    const farm0 = industries.find((i) => i.type === 'farm');
    const mill0 = industries.find((i) => i.type === 'mill');
    if (farm0 && mill0) {
      const stFarm = placeStarterStation(farm0.x, farm0.y + 1, 'freight_terminal', 'Terminal Fazenda', null);
      const stMill = placeStarterStation(mill0.x, mill0.y - 1, 'freight_terminal', 'Terminal Moinho', null);
      const stCityCargo = placeStarterStation(c0.centerX, c0.centerY - 3, 'freight_terminal', `Carga ${c0.name}`, c0.id);
      if (stFarm && stMill && stCityCargo) {
        layWayBetween(stFarm.x, stFarm.y, stMill.x, stMill.y, 'street');
        layWayBetween(stMill.x, stMill.y, stCityCargo.x, stCityCargo.y, 'street');
        stFarm.waiting.grains = 32;
        stMill.waiting.food = 28;
      }
    }

    // Dedicated Railway Corridor (south of highway, ZERO overlap with roads!): City 0 <-> City 2!
    const stRail0 = placeStarterStation(c0.centerX - 1, c0.centerY + 4, 'train_station', `Estação Central ${c0.name}`, c0.id);
    const stRail2 = placeStarterStation(c2.centerX - 1, c2.centerY - 3, 'train_station', `Estação ${c2.name}`, c2.id);
    if (stRail0 && stRail2) {
      layWayBetween(stRail0.x, stRail0.y, stRail2.x, stRail2.y, 'rail');
      stRail0.waiting.passengers = 42;
      stRail2.waiting.passengers = 38;
    }

    // Starter High-Voltage Powerline connecting Coal Power Plant -> City 0 and City 2!
    if (coalPP) {
      layWayBetween(coalPP.x, coalPP.y, c0.centerX, c0.centerY + 2, 'powerline');
      layWayBetween(coalPP.x, coalPP.y, c2.centerX, c2.centerY - 1, 'powerline');
    }

    // Starter Treated Water Pipeline connecting ETA -> City 2 and City 0!
    if (starterETA) {
      layWayBetween(starterETA.x, starterETA.y, c2.centerX, c2.centerY, 'water_pipe');
      layWayBetween(starterETA.x, starterETA.y, c0.centerX, c0.centerY + 1, 'water_pipe');
    }
  }

  // Enforce clean Simutrans straight-only slopes on EVERY single road and rail tile!
  enforceCleanWaySlopes(tiles, heights);

  const companies: Company[] = [
    {
      id: genId('comp'),
      name: 'Viação Horizonte',
      specialty: 'bus',
      color: '#0ea5e9',
      accentColor: '#e0f2fe',
      cash: 28000,
      debt: 4000,
      monthlyRevenue: 0,
      monthlyExpense: 0,
      lastMonthProfit: 0,
      reputation: 78,
      isMicro: false,
      foundedMonth: 1,
      bankrupt: false,
      aiCooldown: 1,
      statusNote: 'Analisando corredores regionais e turismo exterior',
    },
    {
      id: genId('comp'),
      name: 'TransCarga Brasil',
      specialty: 'truck',
      color: '#f97316',
      accentColor: '#ffedd5',
      cash: 30000,
      debt: 5000,
      monthlyRevenue: 0,
      monthlyExpense: 0,
      lastMonthProfit: 0,
      reputation: 75,
      isMicro: false,
      foundedMonth: 1,
      bankrupt: false,
      aiCooldown: 2,
      statusNote: 'Avaliando fretes internos e exportações',
    },
    {
      id: genId('comp'),
      name: 'Ferrovia Sul-Norte',
      specialty: 'rail',
      color: '#10b981',
      accentColor: '#d1fae5',
      cash: 58000,
      debt: 8000,
      monthlyRevenue: 0,
      monthlyExpense: 0,
      lastMonthProfit: 0,
      reputation: 82,
      isMicro: false,
      foundedMonth: 1,
      bankrupt: false,
      aiCooldown: 1,
      statusNote: 'Preparando composição ferroviária inaugural',
    },
    {
      id: genId('comp'),
      name: 'Navegação Fluvial Brasil',
      specialty: 'water',
      color: '#06b6d4',
      accentColor: '#cffafe',
      cash: 46000,
      debt: 5000,
      monthlyRevenue: 0,
      monthlyExpense: 0,
      lastMonthProfit: 0,
      reputation: 80,
      isMicro: false,
      foundedMonth: 1,
      bankrupt: false,
      aiCooldown: 2,
      statusNote: 'Preparando balsas e navios nos portos fluviais',
    },
    {
      id: genId('comp'),
      name: 'Linhas Aéreas Brasil',
      specialty: 'air',
      color: '#6366f1',
      accentColor: '#e0e7ff',
      cash: 64000,
      debt: 10000,
      monthlyRevenue: 0,
      monthlyExpense: 0,
      lastMonthProfit: 0,
      reputation: 84,
      isMicro: false,
      foundedMonth: 1,
      bankrupt: false,
      aiCooldown: 1,
      statusNote: 'Preparando voos comerciais entre aeroportos',
    },
    {
      id: genId('comp'),
      name: 'Expresso MicroLog',
      specialty: 'mixed',
      color: '#a855f7',
      accentColor: '#f3e8ff',
      cash: 14000,
      debt: 3500,
      monthlyRevenue: 0,
      monthlyExpense: 0,
      lastMonthProfit: 0,
      reputation: 68,
      isMicro: true,
      foundedMonth: 1,
      bankrupt: false,
      aiCooldown: 3,
      statusNote: 'Microempresa buscando rotas regionais',
    },
  ];

  const totalPop = cities.reduce((acc, c) => acc + c.population, 0);

  const fiscal: FiscalPolicy = {
    icmsCargoTax: 14,
    issPassengerTax: 8,
    fuelTax: 18,
    fleetTax: 4,
    iptuPropertyTax: 8,
    importTariff: 15,
    industrySubsidyRate: 20,
  };

  const monetary: MonetaryPolicy = {
    interestRate: 9.5,
  };

  const laws: TrafficLaws = {
    speedLimit: 80,
    urbanTruckBan: false,
    fareCapEnabled: false,
    fareCapAmount: 12,
    tollFee: 8,
    greenRailIncentive: false,
    policeBudgetLevel: 2,
    ibamaRigor: 'medium',
  };

  const initialTreasury = Math.max(50000, cfg.startingTreasury);
  const initialGdp = totalPop * 42;
  const economy: MacroEconomy = {
    treasury: initialTreasury,
    publicDebt: 30000,
    gdp: initialGdp,
    gdpGrowth: 1.4,
    inflation: 4.2,
    unemployment: 6.8,
    approval: 72,
    totalPopulation: totalPop,
    totalVehicles: 0,
    totalCargoDeliveredMonth: 0,
    totalPassengersMonth: 0,
    activeBudget: createEmptyBudget(),
    lastMonthBudget: createEmptyBudget(),
    history: [
      {
        monthIndex: 0,
        label: `Jan/${shortYear}`,
        gdp: initialGdp,
        inflation: 4.2,
        treasury: initialTreasury,
        population: totalPop,
        approval: 72,
      },
    ],
  };

  const state: GameState = {
    mapWidth: w,
    mapHeight: h,
    heights,
    tiles,
    cities,
    industries,
    powerPlants,
    power: { totalCapacityMW: 0, totalDemandMW: 0, coveragePct: 0, blackoutRisk: false },
    waterPlants,
    water: { totalCapacityML: 0, totalDemandML: 0, coveragePct: 0, shortageRisk: false },
    civicFacilities,
    environment: {
      avgPollution: 20,
      avgCrime: 25,
      sewageCoveragePct: 0,
      safetyCoveragePct: 20,
      ibamaCoveragePct: 20,
    },
    election: {
      termNumber: 1,
      nextElectionYear: startYear + 4,
      projectedVotePct: 62,
      pendingResult: null,
      sandboxMode: cfg.sandboxMode,
    },
    activeCrises: [],
    efficiencyFactor: 1.0,
    nextEventDay: 28,
    lastEventKind: null,
    external,
    stations,
    companies,
    routes: [],
    vehicles: [],
    cityCars: [],
    dayCycle: { timeOfDay: 10.5, mode: 'auto' },
    fiscal,
    monetary,
    laws,
    economy,
    requests: [],
    floatingTexts: [],
    news: [
      {
        id: nextId++,
        monthLabel: `Jan/${shortYear}`,
        text: `${startYear}: Novo território criado (${w}×${h}, ${cities.length} cidades)! Conecte infraestrutura, escolha estilos de vias/pontes/estações e conduza a macroeconomia.`,
        tone: 'neutral',
      },
    ],
    simDay: 1,
    simMonth: 1,
    simYear: startYear,
    dayProgress: 0,
    speed: 1,
    seed,
    nextId,
  };

  recomputePowerGrid(state);
  recomputeWaterGrid(state);
  recomputeCivicAndEnvironment(state);
  return state;
}
