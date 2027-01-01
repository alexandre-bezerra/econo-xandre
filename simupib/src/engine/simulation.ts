import {
  BRIDGE_SURCHARGE,
  BRIDGE_VARIANTS,
  BUILD_COSTS,
  BUS_STATION_VARIANTS,
  CARGO_META,
  CIVIC_META,
  DEFAULT_BUILD_VARIANTS,
  ERA_META,
  ERA_VEHICLE_NAMES,
  FREIGHT_STATION_VARIANTS,
  getEraFromYear,
  INDUSTRY_META,
  MONTH_NAMES,
  MONTHLY_MAINTENANCE,
  POWER_PLANT_META,
  RAIL_VARIANTS,
  ROAD_VARIANTS,
  STATION_CATCHMENT_RADIUS,
  TRAIN_STATION_VARIANTS,
  TUNNEL_VARIANTS,
  VEHICLE_SPECS,
} from './constants';
import {
  createEmptyBudget,
  enforceCleanWaySlopes,
  gradeTileFlat,
  linkStationIndustries,
  recomputeCivicAndEnvironment,
  recomputePowerGrid,
  recomputeSlopesFromHeights,
  recomputeWaterGrid,
} from './mapGen';
import { findNetworkPath, GridPoint, inBounds, tileHasRail, tileHasRoad } from './pathfinding';
import { playSimSound } from './sound';
import {
  BuildVariantSelection,
  CargoType,
  City,
  CityCar,
  CivicFacilityKind,
  Company,
  FundingRequest,
  GameState,
  Industry,
  IndustryType,
  NewsItem,
  PowerPlantKind,
  Route,
  Station,
  StationType,
  ToolId,
  Vehicle,
  VehicleKind,
} from './types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function nextEntityId(state: GameState, prefix: string): string {
  return `${prefix}_${state.nextId++}`;
}

export function getMonthLabel(state: GameState): string {
  return `${MONTH_NAMES[(state.simMonth - 1) % 12]}/${String(state.simYear).slice(-2)}`;
}

export function addNews(
  state: GameState,
  text: string,
  tone: NewsItem['tone'] = 'neutral'
): void {
  state.news.unshift({
    id: state.nextId++,
    monthLabel: getMonthLabel(state),
    text,
    tone,
  });
  if (state.news.length > 36) state.news.length = 36;
}

export function spawnFloatingText(
  state: GameState,
  x: number,
  y: number,
  text: string,
  color: string
): void {
  if (state.floatingTexts.length > 40) {
    state.floatingTexts.shift();
  }
  state.floatingTexts.push({
    id: state.nextId++,
    x,
    y,
    text,
    color,
    life: 0,
    maxLife: 1.6,
  });
}

function findNearestCity(state: GameState, x: number, y: number, maxDist = 7): City | null {
  let best: City | null = null;
  let bestDist = maxDist + 1;
  for (const c of state.cities) {
    const d = Math.abs(c.centerX - x) + Math.abs(c.centerY - y);
    if (d < bestDist) {
      bestDist = d;
      best = c;
    }
  }
  return best;
}

function getStationById(state: GameState, id: string): Station | undefined {
  return state.stations.find((s) => s.id === id);
}

function getCompanyById(state: GameState, id: string): Company | undefined {
  return state.companies.find((c) => c.id === id);
}

function getRouteById(state: GameState, id: string): Route | undefined {
  return state.routes.find((r) => r.id === id);
}

/**
 * Computes effective vehicle speed on current tile.
 */
function computeVehicleSpeed(state: GameState, v: Vehicle): number {
  const spec = VEHICLE_SPECS[v.kind];
  const eraBonus = ERA_META[v.era].speedBonus;
  const tx = clamp(Math.round(v.x), 0, state.mapWidth - 1);
  const ty = clamp(Math.round(v.y), 0, state.mapHeight - 1);
  const tile = state.tiles[ty][tx];

  if (spec.mode === 'rail') {
    const powerBoost = tile.electrified && tile.powered && !state.power.blackoutRisk ? 1.15 : 0.94;
    const styleMult = tile.railStyle ? RAIL_VARIANTS[tile.railStyle].speedMult : 1.0;
    const bridgeMult = tile.isBridge && tile.bridgeStyle ? BRIDGE_VARIANTS[tile.bridgeStyle].speedMult : 1.0;
    const tunnelMult = tile.isTunnel && tile.tunnelStyle ? TUNNEL_VARIANTS[tile.tunnelStyle].speedMult : 1.0;
    return (
      spec.baseSpeed *
      eraBonus *
      powerBoost *
      styleMult *
      bridgeMult *
      tunnelMult *
      (state.laws.greenRailIncentive ? 1.12 : 1.0)
    );
  }
  if (spec.mode === 'water') {
    return spec.baseSpeed * eraBonus;
  }
  if (spec.mode === 'air') {
    return spec.baseSpeed * eraBonus;
  }

  let mult = 1.0;
  if (tile.roadStyle) {
    mult *= ROAD_VARIANTS[tile.roadStyle].speedMult;
  } else if (tile.road === 'highway') {
    mult *= 1.45;
  } else if (tile.road === 'toll') {
    mult *= 0.72;
  }
  if (tile.road === 'toll') mult *= 0.72;
  if (tile.isBridge && tile.bridgeStyle) mult *= BRIDGE_VARIANTS[tile.bridgeStyle].speedMult;
  if (tile.isTunnel && tile.tunnelStyle) mult *= TUNNEL_VARIANTS[tile.tunnelStyle].speedMult;

  // Traffic law speed limit
  if (state.laws.speedLimit === 60) mult *= 0.82;
  else if (state.laws.speedLimit === 110) mult *= 1.22;

  // Congestion slowdown
  const congestion = clamp(1 - tile.trafficLoad * 0.05, 0.45, 1.0);
  return spec.baseSpeed * eraBonus * mult * congestion;
}

function updateRailwaySignals(state: GameState): void {
  const trains = state.vehicles.filter((v) => v.kind === 'passenger_train' || v.kind === 'freight_train');
  for (let y = 0; y < state.mapHeight; y++) {
    for (let x = 0; x < state.mapWidth; x++) {
      const t = state.tiles[y][x];
      if (!t.hasSignal) continue;
      let occupied = false;
      for (const tr of trains) {
        if (Math.abs(tr.x - x) + Math.abs(tr.y - y) <= 3.5) {
          occupied = true;
          break;
        }
      }
      t.signalRed = occupied;
    }
  }
}

function stepVehicles(state: GameState, dtSim: number): void {
  const inflationIdx = 1 + (state.economy.inflation - 4) * 0.015;

  for (let i = state.vehicles.length - 1; i >= 0; i--) {
    const v = state.vehicles[i];
    const route = getRouteById(state, v.routeId);
    const company = getCompanyById(state, v.companyId);
    if (!route || !route.active || !company || company.bankrupt || route.path.length < 2) {
      state.vehicles.splice(i, 1);
      continue;
    }

    if (v.waitTimer > 0) {
      v.waitTimer -= dtSim;
      continue;
    }

    const speed = computeVehicleSpeed(state, v);
    v.speed = speed;
    v.progress += speed * dtSim;

    while (v.progress >= 1) {
      v.progress -= 1;
      const prevIdx = v.pathIndex;
      v.pathIndex += v.direction;

      // Clamp to route ends
      if (v.pathIndex >= route.path.length - 1 || v.pathIndex <= 0) {
        v.pathIndex = clamp(v.pathIndex, 0, route.path.length - 1);
        const arrivedStationId =
          v.pathIndex === route.path.length - 1 ? route.toStationId : route.fromStationId;
        const nextStationId =
          v.pathIndex === route.path.length - 1 ? route.fromStationId : route.toStationId;

        handleStationArrival(state, v, route, company, arrivedStationId, nextStationId, inflationIdx);
        v.direction = v.pathIndex === 0 ? 1 : -1;
        v.progress = 0;
        v.waitTimer = 0.45;
        break;
      }

      // Check tile effects (traffic load & toll booth) — skip for flying airplanes!
      const pt = route.path[v.pathIndex];
      const vMode = VEHICLE_SPECS[v.kind].mode;
      if (vMode !== 'air') {
        const tx = clamp(Math.round(pt.x), 0, state.mapWidth - 1);
        const ty = clamp(Math.round(pt.y), 0, state.mapHeight - 1);
        const tile = state.tiles[ty][tx];
        tile.trafficLoad = Math.min(18, tile.trafficLoad + 1.15);

        if (vMode === 'road' && tile.road === 'toll' && prevIdx !== v.pathIndex) {
          const fee = state.laws.tollFee;
          if (fee > 0) {
            company.cash -= fee;
            company.monthlyExpense += fee;
            route.monthlyCost += fee;
            v.totalProfit -= fee;
            state.economy.treasury += fee;
            state.economy.activeBudget.tollRevenue += fee;
            spawnFloatingText(state, pt.x, pt.y, `+R$${fee}`, '#fbbf24');
          }
        }
      }

      // Fuel expense per tile traveled
      const spec = VEHICLE_SPECS[v.kind];
      let fuelTaxPct = state.fiscal.fuelTax;
      if (state.laws.greenRailIncentive) {
        if (spec.mode === 'rail') fuelTaxPct *= 0.4;
        else fuelTaxPct += 15;
      }
      const baseFuel = spec.fuelPerTile * inflationIdx;
      const fuelTax = baseFuel * (fuelTaxPct / 100);
      const totalFuel = baseFuel + fuelTax;
      company.cash -= totalFuel;
      company.monthlyExpense += totalFuel;
      route.monthlyCost += totalFuel;
      v.totalProfit -= totalFuel;
      state.economy.treasury += fuelTax;
      state.economy.activeBudget.fuelTaxRevenue += fuelTax;
    }

    // Interpolate world coordinates & flight altitude (smooth takeoff climb -> cruise -> landing descent!)
    const curPt = route.path[v.pathIndex];
    const nextIdx = clamp(v.pathIndex + v.direction, 0, route.path.length - 1);
    const nextPt = route.path[nextIdx];
    v.x = curPt.x + (nextPt.x - curPt.x) * v.progress;
    v.y = curPt.y + (nextPt.y - curPt.y) * v.progress;
    if (nextPt.x !== curPt.x || nextPt.y !== curPt.y) {
      v.facingX = nextPt.x - curPt.x;
      v.facingY = nextPt.y - curPt.y;
    }
    if (v.kind === 'airplane') {
      const total = Math.max(1, route.path.length - 1);
      const frac = clamp((v.pathIndex + v.progress * v.direction) / total, 0, 1);
      // Smooth sine arch: 0 on runway -> 85px cruise altitude in sky -> 0 on destination runway!
      v.altitude = Math.sin(frac * Math.PI) * 92;
    } else {
      v.altitude = 0;
    }
  }
}

/**
 * Steps autonomous Civilian City Cars (Tráfego Civil!) driving in right-hand lanes
 * across city streets & intercity highways, adding realistic traffic load & paying tolls!
 */
function stepCityCars(state: GameState, dtSim: number): void {
  const speedMult =
    state.laws.speedLimit === 60 ? 0.82 : state.laws.speedLimit === 110 ? 1.22 : 1.0;

  for (let i = state.cityCars.length - 1; i >= 0; i--) {
    const car = state.cityCars[i];
    car.progress += car.speed * speedMult * dtSim;

    while (car.progress >= 1) {
      car.progress -= 1;
      car.pathIndex += 1;
      if (car.pathIndex >= car.path.length - 1) {
        state.cityCars.splice(i, 1);
        break;
      }
      const pt = car.path[car.pathIndex];
      const tile = state.tiles[pt.y]?.[pt.x];
      if (!tile || !tileHasRoad(tile)) {
        state.cityCars.splice(i, 1);
        break;
      }
      tile.trafficLoad = Math.min(18, tile.trafficLoad + 0.55);
      // Civilian cars also pay tolls at toll plazas!
      if (tile.road === 'toll' && state.laws.tollFee > 0) {
        const fee = Math.max(1, Math.round(state.laws.tollFee * 0.45));
        state.economy.treasury += fee;
        state.economy.activeBudget.tollRevenue += fee;
      }
    }

    if (i < state.cityCars.length && state.cityCars[i] === car) {
      const cur = car.path[car.pathIndex];
      const nxt = car.path[Math.min(car.path.length - 1, car.pathIndex + 1)];
      car.x = cur.x + (nxt.x - cur.x) * car.progress;
      car.y = cur.y + (nxt.y - cur.y) * car.progress;
      if (nxt.x !== cur.x || nxt.y !== cur.y) {
        car.facingX = Math.sign(nxt.x - cur.x);
        car.facingY = Math.sign(nxt.y - cur.y);
      }
    }
  }
}

function spawnCivilianCityCars(state: GameState): void {
  // Better public transit reduces private car congestion; poor transit sends more civilian cars onto roads!
  const transitRelief = Math.min(14, state.vehicles.filter((v) => v.cargo === 'passengers').length * 1.5);
  const targetCars = Math.max(10, Math.min(34, Math.round(state.economy.totalPopulation / 360 - transitRelief)));
  if (state.cityCars.length >= targetCars) return;

  const toSpawn = Math.min(3, targetCars - state.cityCars.length);
  // Collect road tiles across the map
  const roadTiles: GridPoint[] = [];
  for (let y = 0; y < state.mapHeight; y++) {
    for (let x = 0; x < state.mapWidth; x++) {
      const t = state.tiles[y][x];
      if (t.road !== 'none' && t.station === 'none') roadTiles.push({ x, y });
    }
  }
  if (roadTiles.length < 6) return;

  for (let s = 0; s < toSpawn; s++) {
    const start = roadTiles[Math.floor(Math.random() * roadTiles.length)];
    const goal = roadTiles[Math.floor(Math.random() * roadTiles.length)];
    if (Math.abs(start.x - goal.x) + Math.abs(start.y - goal.y) < 4) continue;
    const path = findNetworkPath(state.tiles, start, goal, 'road');
    if (!path || path.length < 4) continue;
    const nextPt = path[1];
    const city = state.cities[0];
    const car: CityCar = {
      id: nextEntityId(state, 'car'),
      x: start.x,
      y: start.y,
      path,
      pathIndex: 0,
      progress: 0,
      facingX: Math.sign(nextPt.x - start.x),
      facingY: Math.sign(nextPt.y - start.y),
      speed: 1.55 + Math.random() * 0.65,
      variant: Math.floor(Math.random() * 6),
      cityId: city?.id ?? '',
    };
    state.cityCars.push(car);
  }
}

function handleStationArrival(
  state: GameState,
  v: Vehicle,
  route: Route,
  company: Company,
  stationId: string,
  otherStationId: string,
  inflationIdx: number
): void {
  const station = getStationById(state, stationId);
  const otherStation = getStationById(state, otherStationId);
  if (!station) return;

  const distFactor = 0.65 + route.path.length * 0.045;
  const cargoMeta = CARGO_META[v.cargo];

  // 1. UNLOAD & COLLECT REVENUE / TAXES
  if (v.load > 0) {
    let unitFare = cargoMeta.basePrice * distFactor * inflationIdx;
    if (v.cargo === 'passengers' && state.laws.fareCapEnabled) {
      unitFare = Math.min(unitFare, state.laws.fareCapAmount);
    }

    const gross = v.load * unitFare;
    const isExport = Boolean(station.isExternalBorder && v.cargo !== 'passengers');
    const isImport = Boolean(otherStation?.isExternalBorder && !station.isExternalBorder && v.cargo !== 'passengers');
    const isForeignTourism = Boolean(
      (station.isExternalBorder || otherStation?.isExternalBorder) && v.cargo === 'passengers'
    );

    let taxRate = v.cargo === 'passengers' ? state.fiscal.issPassengerTax : state.fiscal.icmsCargoTax;
    if (state.laws.greenRailIncentive && VEHICLE_SPECS[v.kind].mode === 'rail') {
      taxRate *= 0.5;
    }
    const taxAmount = gross * (taxRate / 100);
    // Customs import tariff collected when foreign goods enter domestic cities/industries!
    const tariffAmount = isImport ? gross * (state.fiscal.importTariff / 100) : 0;
    const exportBonus = isExport ? gross * 0.14 : 0;
    const net = gross + exportBonus - taxAmount - tariffAmount * 0.45;

    company.cash += net;
    company.monthlyRevenue += net;
    route.monthlyRevenue += net;
    route.monthlyVolume += v.load;
    v.totalProfit += net;
    station.monthlyThroughput += v.load;

    state.economy.treasury += taxAmount + tariffAmount;
    if (tariffAmount > 0) {
      state.economy.activeBudget.tariffRevenue += tariffAmount;
    }
    if (isExport) {
      state.external.monthlyExportsValue += gross + exportBonus;
    } else if (isImport) {
      state.external.monthlyImportsValue += gross;
    }

    if (v.cargo === 'passengers') {
      state.economy.activeBudget.issRevenue += taxAmount;
      state.economy.totalPassengersMonth += v.load;

      if (isForeignTourism) {
        state.external.monthlyTourists += v.load;
      }

      // Boost happiness & intercity / international tourism stimulus
      if (station.cityId) {
        const city = state.cities.find((c) => c.id === station.cityId);
        if (city) {
          city.happiness = clamp(city.happiness + (isForeignTourism ? 0.55 : 0.35), 10, 100);
          city.growthProgress += v.load * (isForeignTourism ? 0.22 : 0.14);
        }
      }
    } else {
      state.economy.activeBudget.icmsRevenue += taxAmount;
      state.economy.totalCargoDeliveredMonth += v.load;

      // Deliver cargo to linked consuming industries or city markets!
      let delivered = false;
      for (const indId of station.linkedIndustryIds) {
        const ind = state.industries.find((x) => x.id === indId);
        if (ind && ind.consumes === v.cargo) {
          ind.inputStock = Math.min(ind.maxStock, ind.inputStock + v.load);
          ind.health = clamp(ind.health + 2.5, 0, 100);
          delivered = true;
          break;
        }
      }
      if (station.cityId && (v.cargo === 'food' || v.cargo === 'goods')) {
        const city = state.cities.find((c) => c.id === station.cityId);
        if (city) {
          if (v.cargo === 'food') city.foodSupplied = clamp(city.foodSupplied + v.load * 0.85, 0, 100);
          if (v.cargo === 'goods') city.goodsSupplied = clamp(city.goodsSupplied + v.load * 0.9, 0, 100);
          city.growthProgress += v.load * 0.22;
        }
      }
      if (!delivered && station.cityId && (v.cargo === 'timber' || v.cargo === 'steel')) {
        const city = state.cities.find((c) => c.id === station.cityId);
        if (city) city.growthProgress += v.load * 0.2;
      }
    }

    if (gross >= 40) {
      const label = isExport
        ? `EXP +R$${Math.round(net)}`
        : isImport
        ? `IMP +R$${Math.round(net)}`
        : isForeignTourism
        ? `TUR +R$${Math.round(net)}`
        : `+R$${Math.round(net)}`;
      spawnFloatingText(
        state,
        station.x,
        station.y,
        label,
        isExport ? '#fbbf24' : v.cargo === 'passengers' ? '#38bdf8' : '#4ade80'
      );
    }
    v.load = 0;
  }

  // 2. LOAD CARGO OR PASSENGERS FOR NEXT LEG
  if (v.cargo === 'passengers') {
    const avail = Math.floor(station.waiting.passengers);
    const take = Math.min(v.capacity, avail);
    if (take > 0) {
      station.waiting.passengers -= take;
      v.load = take;
    }
  } else {
    // Only load cargo if the other station wants it (consuming industry, city, OR International Border Export!)
    const otherAccepts =
      otherStation &&
      (otherStation.isExternalBorder ||
        otherStation.linkedIndustryIds.some((id) => {
          const ind = state.industries.find((x) => x.id === id);
          return ind && ind.consumes === v.cargo;
        }) ||
        (otherStation.cityId !== null && (v.cargo === 'food' || v.cargo === 'goods' || v.cargo === 'timber')));

    if (otherAccepts) {
      const avail = Math.floor(station.waiting[v.cargo]);
      const take = Math.min(v.capacity, avail);
      if (take > 0) {
        station.waiting[v.cargo] -= take;
        v.load = take;
      }
    }
  }
}

/**
 * Daily production, passenger generation, AI company decision-making, and request generation.
 */
function runDailyTick(state: GameState): void {
  // Decay road traffic slightly
  for (let y = 0; y < state.mapHeight; y++) {
    for (let x = 0; x < state.mapWidth; x++) {
      const t = state.tiles[y][x];
      if (t.trafficLoad > 0) {
        t.trafficLoad = Math.max(0, t.trafficLoad * 0.78 - 0.1);
      }
    }
  }

  // 1. Industries produce & distribute output to nearby stations (Power + Water + IBAMA Rigor!)
  const taxDrag = clamp(1 - (state.fiscal.icmsCargoTax - 12) * 0.015, 0.55, 1.25);
  const rateDrag = clamp(1 - (state.monetary.interestRate - 9) * 0.02, 0.6, 1.25);
  const gridFactor = state.power.blackoutRisk ? 0.76 : 1.0;
  const waterFactor = state.water.shortageRisk ? 0.84 : 1.0;
  const firePenalty = state.activeCrises.some((c) => c.kind === 'fire_alert') ? 0.86 : 1.0;

  for (const ind of state.industries) {
    const powerMult = ind.powered ? 1.32 * gridFactor : 0.74;
    const waterMult = ind.watered ? 1.15 * waterFactor : 0.88;
    const isPolluter = ind.type === 'steelworks' || ind.type === 'mine' || ind.type === 'factory';
    const ibamaDrag = isPolluter && state.laws.ibamaRigor === 'high' ? 0.94 : 1.0;
    const prodMultiplier =
      taxDrag * rateDrag * powerMult * waterMult * firePenalty * ibamaDrag * (ind.subsidized ? 1.22 : 1.0);
    const amount = ind.productionRate * prodMultiplier;

    if (ind.type === 'market') {
      // Consumes food or goods for its city
      const consumed = Math.min(ind.inputStock, amount * 0.85);
      ind.inputStock -= consumed;
      ind.monthlyOutput += consumed;
      if (ind.cityId) {
        const city = state.cities.find((c) => c.id === ind.cityId);
        if (city && consumed > 0) {
          if (ind.consumes === 'food') city.foodSupplied = clamp(city.foodSupplied + consumed * 1.1, 0, 100);
          else city.goodsSupplied = clamp(city.goodsSupplied + consumed * 1.1, 0, 100);
        }
      }
      continue;
    }

    if (ind.consumes === null && ind.produces) {
      // Primary producer (farm, mine, lumber)
      const produced = Math.min(ind.maxStock - ind.outputStock, amount);
      ind.outputStock += produced;
      ind.monthlyOutput += produced;
    } else if (ind.consumes && ind.produces) {
      // Secondary processor (mill, steelworks, factory)
      const canMake = Math.min(ind.inputStock, amount);
      if (canMake > 0.1) {
        const space = ind.maxStock - ind.outputStock;
        const made = Math.min(canMake, space);
        ind.inputStock -= made;
        ind.outputStock += made;
        ind.monthlyOutput += made;
        ind.health = clamp(ind.health + 0.5, 10, 100);
      } else {
        ind.health = clamp(ind.health - 0.35, 10, 100);
      }
    }

    // Push output to nearest freight/train/port station within catchment
    if (ind.produces && ind.outputStock >= 2) {
      const nearby = state.stations.filter(
        (s) =>
          (s.type === 'freight_terminal' || s.type === 'train_station' || s.type === 'river_port') &&
          s.linkedIndustryIds.includes(ind.id)
      );
      if (nearby.length > 0) {
        const share = Math.min(ind.outputStock, 10) / nearby.length;
        for (const st of nearby) {
          const cap = st.type === 'train_station' || st.type === 'river_port' ? 240 : 120;
          const room = Math.max(0, cap - st.waiting[ind.produces]);
          const moved = Math.min(share, room);
          st.waiting[ind.produces] += moved;
          ind.outputStock -= moved;
        }
      }
    }
  }

  // 2. Cities generate passengers at connected bus terminals, train stations, and river ports!
  const fareStimulus = state.laws.fareCapEnabled
    ? clamp(1.35 - state.laws.fareCapAmount * 0.02, 0.95, 1.4)
    : 1.0;
  const issDrag = clamp(1 - (state.fiscal.issPassengerTax - 8) * 0.014, 0.65, 1.2);

  for (const city of state.cities) {
    city.foodSupplied = Math.max(15, city.foodSupplied - 0.45);
    city.goodsSupplied = Math.max(15, city.goodsSupplied - 0.4);

    const paxStations = state.stations.filter(
      (s) =>
        s.cityId === city.id &&
        (s.type === 'bus_terminal' ||
          s.type === 'train_station' ||
          s.type === 'river_port' ||
          s.type === 'airport')
    );
    if (paxStations.length === 0) continue;

    const dailyDemand = (city.population / 320) * fareStimulus * issDrag * (0.7 + city.happiness / 180);
    const perStation = dailyDemand / paxStations.length;
    for (const st of paxStations) {
      const cap =
        st.type === 'airport' || st.type === 'train_station' || st.type === 'river_port' ? 280 : 110;
      st.waiting.passengers = Math.min(cap, st.waiting.passengers + perStation * (st.type === 'airport' ? 1.4 : 1.0));
    }
  }

  // Spawn autonomous civilian city cars on streets & highways!
  spawnCivilianCityCars(state);

  // 2b. External Border Gateway generates international tourists & imported goods!
  const tariffDrag = clamp(1 - state.fiscal.importTariff * 0.016, 0.25, 1.15);
  const hasTourismBoom = state.activeCrises.some((c) => c.kind === 'tourism_boom');
  const tourismFactor = clamp(state.economy.approval / 70, 0.45, 1.5) * (hasTourismBoom ? 1.65 : 1.0);
  for (const st of state.stations) {
    if (!st.isExternalBorder) continue;
    if (st.type === 'bus_terminal' || st.type === 'train_station') {
      st.waiting.passengers = Math.min(200, st.waiting.passengers + 6.5 * tourismFactor);
    }
    if (st.type === 'freight_terminal' || st.type === 'train_station') {
      st.waiting.goods = Math.min(120, st.waiting.goods + 4.5 * tariffDrag);
      st.waiting.food = Math.min(120, st.waiting.food + 3.8 * tariffDrag);
    }
  }

  // 2c. Tick active crises (power outages, droughts, tourism booms)
  let crisisEnded = false;
  for (let i = state.activeCrises.length - 1; i >= 0; i--) {
    state.activeCrises[i].daysLeft -= 1;
    if (state.activeCrises[i].daysLeft <= 0) {
      const ended = state.activeCrises[i];
      state.activeCrises.splice(i, 1);
      crisisEnded = true;
      addNews(state, `Evento encerrado: ${ended.label}.`, 'neutral');
    }
  }
  if (crisisEnded) {
    recomputePowerGrid(state);
    recomputeWaterGrid(state);
    recomputeCivicAndEnvironment(state);
  }

  // 3. Autonomous AI Transport Companies evaluate infrastructure & make business decisions
  runAutonomousCompaniesAI(state);

  // 4. Balanced, Varied Governance Events & Public Demands (every ~45-68 sim days, never spammed!)
  for (let i = state.requests.length - 1; i >= 0; i--) {
    state.requests[i].expiresInDays -= 1;
    if (state.requests[i].expiresInDays <= 0) {
      state.requests.splice(i, 1);
    }
  }
  if (state.simDay >= state.nextEventDay && state.requests.length < 2) {
    generateBalancedGovernanceEvent(state);
    state.nextEventDay = state.simDay + 44 + Math.floor(Math.random() * 26);
  }
}

/**
 * Core Autonomous Agent Brain for Private Transport Companies!
 */
function runAutonomousCompaniesAI(state: GameState): void {
  for (const comp of state.companies) {
    if (comp.bankrupt) continue;
    comp.aiCooldown -= 1;
    if (comp.aiCooldown > 0) continue;

    // Think every 3-5 sim days
    comp.aiCooldown = comp.isMicro ? 5 : 3;

    // 1. Check if existing routes need more vehicles due to high waiting queue
    const myRoutes = state.routes.filter((r) => r.companyId === comp.id && r.active);
    let expandedExisting = false;

    for (const route of myRoutes) {
      const fromSt = getStationById(state, route.fromStationId);
      const toSt = getStationById(state, route.toStationId);
      if (!fromSt || !toSt) continue;

      const waiting =
        route.cargo === 'passengers'
          ? fromSt.waiting.passengers + toSt.waiting.passengers
          : fromSt.waiting[route.cargo];
      const routeVehicles = state.vehicles.filter((v) => v.routeId === route.id);
      const kind: VehicleKind =
        route.mode === 'air'
          ? 'airplane'
          : route.mode === 'water'
          ? route.cargo === 'passengers'
            ? 'ferry'
            : 'cargo_ship'
          : route.mode === 'rail'
          ? route.cargo === 'passengers'
            ? 'passenger_train'
            : 'freight_train'
          : route.cargo === 'passengers'
          ? 'bus'
          : 'truck';
      const spec = VEHICLE_SPECS[kind];

      const maxVehiclesPerRoute =
        route.mode === 'rail' || route.mode === 'water' || route.mode === 'air' ? 2 : 4;
      const profitableOrNew = route.monthlyRevenue >= route.monthlyCost * 0.9 || routeVehicles.length === 0;

      if (
        waiting > spec.capacity * (0.9 + routeVehicles.length * 0.55) &&
        routeVehicles.length < maxVehiclesPerRoute &&
        profitableOrNew
      ) {
        if (canAffordVehicle(state, comp, spec.cost)) {
          buyAndSpawnVehicle(state, comp, route, kind);
          comp.statusNote = `Reforçou frota em ${route.name}`;
          expandedExisting = true;
          break;
        } else {
          comp.statusNote = `Sem crédito barato (Selic ${state.monetary.interestRate.toFixed(1)}%) para ampliar frota`;
        }
      }
    }
    if (expandedExisting) continue;

    // 2. Scan for brand-new profitable routes on player-built infrastructure!
    const bestOpp = findBestRouteOpportunity(state, comp);
    if (!bestOpp) {
      if (myRoutes.length === 0) {
        comp.statusNote =
          comp.specialty === 'rail'
            ? 'Aguardando trilhos e estações ferroviárias'
            : comp.specialty === 'water'
            ? 'Aguardando portos fluviais conectados no rio'
            : comp.specialty === 'air'
            ? 'Aguardando aeroportos públicos conectados'
            : 'Aguardando novas vias/terminais rentáveis';
      } else {
        comp.statusNote = `Operando ${myRoutes.length} linha(s) ativa(s)`;
      }
      continue;
    }

    const spec = VEHICLE_SPECS[bestOpp.kind];
    // Economic feasibility check! High taxes, high Selic, or strict fare cap can deter AI!
    if (bestOpp.roiScore < 1.0) {
      comp.statusNote = `Rota ${bestOpp.label} inviável com carga tributária/juros atuais`;
      continue;
    }

    if (!canAffordVehicle(state, comp, spec.cost)) {
      comp.statusNote = `Caixa insuficiente para abrir ${bestOpp.label}`;
      continue;
    }

    // Launch the new route autonomously!
    const route: Route = {
      id: nextEntityId(state, 'route'),
      companyId: comp.id,
      name: bestOpp.label,
      mode: spec.mode,
      cargo: bestOpp.cargo,
      fromStationId: bestOpp.from.id,
      toStationId: bestOpp.to.id,
      path: bestOpp.path,
      monthlyRevenue: 0,
      monthlyCost: 0,
      monthlyVolume: 0,
      lossStreak: 0,
      active: true,
    };
    state.routes.push(route);
    buyAndSpawnVehicle(state, comp, route, bestOpp.kind);
    comp.statusNote = `Inaugurou linha ${route.name}`;
    addNews(
      state,
      `${comp.name} inaugurou linha ${
        spec.mode === 'rail'
          ? 'ferroviária'
          : spec.mode === 'water'
          ? 'fluvial'
          : spec.mode === 'air'
          ? 'aérea'
          : 'rodoviária'
      }: ${route.name}.`,
      'positive'
    );
    playSimSound(
      spec.mode === 'air'
        ? 'plane'
        : spec.mode === 'rail'
        ? 'train'
        : spec.mode === 'water'
        ? 'ship'
        : bestOpp.kind === 'bus'
        ? 'bus'
        : 'truck',
      0.18
    );
  }
}

function canAffordVehicle(state: GameState, comp: Company, cost: number): boolean {
  if (comp.cash >= cost * 1.1) return true;
  // Can borrow from private banks if Selic isn't prohibitive and debt isn't excessive
  const maxDebt = comp.isMicro ? 22000 : 85000;
  if (state.monetary.interestRate <= 16.5 && comp.debt + cost <= maxDebt && comp.cash >= cost * 0.25) {
    return true;
  }
  return false;
}

function buyAndSpawnVehicle(
  state: GameState,
  comp: Company,
  route: Route,
  kind: VehicleKind
): Vehicle {
  const spec = VEHICLE_SPECS[kind];
  const era = getEraFromYear(state.simYear);
  const eraMeta = ERA_META[era];
  if (comp.cash >= spec.cost) {
    comp.cash -= spec.cost;
  } else {
    const down = Math.max(0, comp.cash * 0.5);
    const loan = spec.cost - down;
    comp.cash -= down;
    comp.debt += loan;
  }

  const startPt = route.path[0];
  const nextPt = route.path[1] ?? startPt;
  const v: Vehicle = {
    id: nextEntityId(state, 'veh'),
    companyId: comp.id,
    routeId: route.id,
    kind,
    era,
    modelName: ERA_VEHICLE_NAMES[kind][era],
    cargo: route.cargo,
    capacity: Math.round(spec.capacity * eraMeta.capBonus),
    load: 0,
    pathIndex: 0,
    direction: 1,
    progress: 0,
    x: startPt.x,
    y: startPt.y,
    altitude: 0,
    facingX: Math.sign(nextPt.x - startPt.x),
    facingY: Math.sign(nextPt.y - startPt.y),
    speed: spec.baseSpeed * eraMeta.speedBonus,
    ageMonths: 0,
    totalProfit: 0,
    waitTimer: 0.2,
    cars: spec.cars,
  };
  state.vehicles.push(v);
  return v;
}

interface RouteOpportunity {
  from: Station;
  to: Station;
  cargo: CargoType;
  kind: VehicleKind;
  path: GridPoint[];
  roiScore: number;
  label: string;
}

function findBestRouteOpportunity(state: GameState, comp: Company): RouteOpportunity | null {
  const allowRoadPax = comp.specialty === 'bus' || comp.specialty === 'mixed';
  const allowRoadFreight = comp.specialty === 'truck' || comp.specialty === 'mixed';
  const allowRail = comp.specialty === 'rail' || (!comp.isMicro && comp.specialty === 'mixed');
  const allowWater = comp.specialty === 'water';
  const allowAir = comp.specialty === 'air';

  let best: RouteOpportunity | null = null;

  const isPairServed = (
    aId: string,
    bId: string,
    cargo: CargoType,
    mode: 'road' | 'rail' | 'water' | 'air'
  ) =>
    state.routes.some(
      (r) =>
        r.active &&
        r.mode === mode &&
        r.cargo === cargo &&
        ((r.fromStationId === aId && r.toStationId === bId) ||
          (r.fromStationId === bId && r.toStationId === aId))
    );

  // Evaluate candidate station pairs
  for (let i = 0; i < state.stations.length; i++) {
    const stA = state.stations[i];
    for (let j = i + 1; j < state.stations.length; j++) {
      const stB = state.stations[j];

      // 1. PASSENGER ROUTES (City <-> City, External Border, River Ports, OR Airports!)
      const isCityPair = Boolean(stA.cityId && stB.cityId && stA.cityId !== stB.cityId);
      const isBorderPaxPair = Boolean(
        (stA.isExternalBorder && stB.cityId) || (stB.isExternalBorder && stA.cityId)
      );
      const bothPort = stA.type === 'river_port' && stB.type === 'river_port';
      const bothAir = stA.type === 'airport' && stB.type === 'airport';

      if (isCityPair || isBorderPaxPair || bothPort || bothAir) {
        const bothBus = stA.type === 'bus_terminal' && stB.type === 'bus_terminal';
        const bothRail = stA.type === 'train_station' && stB.type === 'train_station';

        if (bothAir && allowAir && !isPairServed(stA.id, stB.id, 'passengers', 'air')) {
          const path = findNetworkPath(state.tiles, stA, stB, 'air');
          if (path && path.length >= 6) {
            const roi = estimateRouteROI(state, path, 'airplane', 'passengers', comp) * 1.25;
            if (!best || roi > best.roiScore) {
              best = {
                from: stA,
                to: stB,
                cargo: 'passengers',
                kind: 'airplane',
                path,
                roiScore: roi,
                label: `Voo ${stA.name.replace('Aeroporto ', '')} ⇄ ${stB.name.replace('Aeroporto ', '')}`,
              };
            }
          }
        }

        if (bothPort && allowWater && !isPairServed(stA.id, stB.id, 'passengers', 'water')) {
          const path = findNetworkPath(state.tiles, stA, stB, 'water');
          if (path && path.length >= 4) {
            const roi = estimateRouteROI(state, path, 'ferry', 'passengers', comp) * 1.15;
            if (!best || roi > best.roiScore) {
              best = {
                from: stA,
                to: stB,
                cargo: 'passengers',
                kind: 'ferry',
                path,
                roiScore: roi,
                label: `Balsa ${stA.name.replace('Porto Fluvial ', '')} ⇄ ${stB.name.replace('Porto Fluvial ', '')}`,
              };
            }
          }
        }

        if (bothBus && allowRoadPax && !isPairServed(stA.id, stB.id, 'passengers', 'road')) {
          const path = findNetworkPath(state.tiles, stA, stB, 'road', {
            isTruck: false,
            laws: state.laws,
          });
          if (path && path.length >= 4) {
            const roi = estimateRouteROI(state, path, 'bus', 'passengers', comp) * (isBorderPaxPair ? 1.15 : 1.0);
            if (!best || roi > best.roiScore) {
              const nameA = stA.isExternalBorder
                ? 'Exterior'
                : state.cities.find((c) => c.id === stA.cityId)?.name ?? 'Cidade';
              const nameB = stB.isExternalBorder
                ? 'Exterior'
                : state.cities.find((c) => c.id === stB.cityId)?.name ?? 'Cidade';
              best = {
                from: stA,
                to: stB,
                cargo: 'passengers',
                kind: 'bus',
                path,
                roiScore: roi,
                label: isBorderPaxPair ? `Turismo ${nameA} ⇄ ${nameB}` : `${nameA} ⇄ ${nameB}`,
              };
            }
          }
        }

        if (bothRail && allowRail && !isPairServed(stA.id, stB.id, 'passengers', 'rail')) {
          const path = findNetworkPath(state.tiles, stA, stB, 'rail');
          if (path && path.length >= 4) {
            const roi =
              estimateRouteROI(state, path, 'passenger_train', 'passengers', comp) *
              (isBorderPaxPair ? 1.18 : 1.0);
            if (!best || roi > best.roiScore) {
              const nameA = stA.isExternalBorder
                ? 'Exterior'
                : state.cities.find((c) => c.id === stA.cityId)?.name ?? 'Cidade';
              const nameB = stB.isExternalBorder
                ? 'Exterior'
                : state.cities.find((c) => c.id === stB.cityId)?.name ?? 'Cidade';
              best = {
                from: stA,
                to: stB,
                cargo: 'passengers',
                kind: 'passenger_train',
                path,
                roiScore: roi,
                label: isBorderPaxPair ? `Internacional ${nameA} ⇄ ${nameB}` : `Expresso ${nameA} ⇄ ${nameB}`,
              };
            }
          }
        }
      }

      // 2. FREIGHT ROUTES (Producer -> Consumer, Industry -> External Export, OR External Import -> City!)
      const pairs: Array<[Station, Station]> = [
        [stA, stB],
        [stB, stA],
      ];
      for (const [src, dst] of pairs) {
        if (src.isExternalBorder && dst.isExternalBorder) continue;
        const bothRoadCargo = src.type === 'freight_terminal' && dst.type === 'freight_terminal';
        const bothRailCargo = src.type === 'train_station' && dst.type === 'train_station';
        const bothWaterCargo = src.type === 'river_port' && dst.type === 'river_port';
        if (!bothRoadCargo && !bothRailCargo && !bothWaterCargo) continue;
        if (bothRoadCargo && !allowRoadFreight) continue;
        if (bothRailCargo && !allowRail) continue;
        if (bothWaterCargo && !allowWater) continue;

        const mode = bothWaterCargo ? 'water' : bothRailCargo ? 'rail' : 'road';
        const kind: VehicleKind = bothWaterCargo
          ? 'cargo_ship'
          : bothRailCargo
          ? 'freight_train'
          : 'truck';

        // Gather candidate cargoes offered by src (industries OR external border imports!)
        const srcCargos: CargoType[] = [];
        if (src.isExternalBorder) {
          srcCargos.push('goods', 'food');
        } else {
          for (const srcIndId of src.linkedIndustryIds) {
            const srcInd = state.industries.find((x) => x.id === srcIndId);
            if (srcInd?.produces && !srcCargos.includes(srcInd.produces)) {
              srcCargos.push(srcInd.produces);
            }
          }
        }

        for (const cargo of srcCargos) {
          const dstWants =
            dst.isExternalBorder ||
            dst.linkedIndustryIds.some((id) => {
              const di = state.industries.find((x) => x.id === id);
              return di && di.consumes === cargo;
            }) ||
            (dst.cityId !== null && (cargo === 'food' || cargo === 'goods' || cargo === 'timber'));

          if (!dstWants || isPairServed(src.id, dst.id, cargo, mode)) continue;

          const path = findNetworkPath(state.tiles, src, dst, mode, {
            isTruck: mode === 'road',
            laws: state.laws,
          });
          if (!path || path.length < 3) continue;

          let roi = estimateRouteROI(state, path, kind, cargo, comp);
          if (src.isExternalBorder) {
            roi *= clamp(1 - state.fiscal.importTariff * 0.015, 0.35, 1.0);
          } else if (dst.isExternalBorder) {
            roi *= 1.12; // Exports are lucrative!
          }

          if (!best || roi > best.roiScore) {
            const tag = dst.isExternalBorder ? 'Exportação' : src.isExternalBorder ? 'Importação' : CARGO_META[cargo].label;
            best = {
              from: src,
              to: dst,
              cargo,
              kind,
              path,
              roiScore: roi,
              label: `${tag} (${CARGO_META[cargo].short}): ${src.name} → ${dst.name}`,
            };
          }
        }
      }
    }
  }

  return best;
}

function estimateRouteROI(
  state: GameState,
  path: GridPoint[],
  kind: VehicleKind,
  cargo: CargoType,
  comp: Company
): number {
  const spec = VEHICLE_SPECS[kind];
  const dist = path.length;
  const distFactor = 0.65 + dist * 0.045;
  let unitPrice = CARGO_META[cargo].basePrice * distFactor;
  if (cargo === 'passengers' && state.laws.fareCapEnabled) {
    unitPrice = Math.min(unitPrice, state.laws.fareCapAmount);
  }

  const taxPct = cargo === 'passengers' ? state.fiscal.issPassengerTax : state.fiscal.icmsCargoTax;
  const effTax = state.laws.greenRailIncentive && spec.mode === 'rail' ? taxPct * 0.5 : taxPct;

  const estLoad = spec.capacity * (cargo === 'passengers' ? 0.65 : 0.72);
  const netRevenuePerTrip = estLoad * unitPrice * (1 - effTax / 100);

  // Fuel + toll cost per trip (round trip = 2 * dist)
  let fuelTaxPct = state.fiscal.fuelTax;
  if (state.laws.greenRailIncentive) {
    fuelTaxPct = spec.mode === 'rail' ? fuelTaxPct * 0.4 : fuelTaxPct + 15;
  }
  const fuelCost = dist * 2 * spec.fuelPerTile * (1 + fuelTaxPct / 100);

  let tolls = 0;
  if (spec.mode === 'road') {
    for (const p of path) {
      if (state.tiles[p.y][p.x].road === 'toll') tolls += state.laws.tollFee * 2;
    }
  }

  // Monthly financing drag if Selic is high
  const financingPenalty =
    comp.cash < spec.cost ? (spec.cost * (state.monetary.interestRate / 100)) / 18 : 0;

  const tripCost = fuelCost + tolls + spec.monthlyUpkeep * 0.14 + financingPenalty * 0.25;
  if (tripCost <= 1) return 2.5;
  // Slightly favor rail when greenRailIncentive is active
  const greenBonus = state.laws.greenRailIncentive && spec.mode === 'rail' ? 1.18 : 1.0;
  return (netRevenuePerTrip / tripCost) * greenBonus;
}

/**
 * Generates balanced, richly varied governance events:
 * Power Outages, Water Droughts, Infrastructure Repairs, International Tourism Fairs,
 * Energy/Water Efficiency Programs, and occasional realistic Private Sector proposals!
 */
function generateBalancedGovernanceEvent(state: GameState): void {
  const activeCompanies = state.companies.filter((c) => !c.bankrupt);
  const hasPowerOutage = state.activeCrises.some((c) => c.kind === 'power_outage');
  const hasDrought = state.activeCrises.some((c) => c.kind === 'water_drought');
  const hasKindOpen = (k: FundingRequest['kind']) => state.requests.some((r) => r.kind === k);

  // Build weighted candidate pool avoiding repeating lastEventKind back-to-back!
  const candidates: Array<{ kind: FundingRequest['kind']; weight: number }> = [];

  if (!hasPowerOutage && !hasKindOpen('power_crisis')) {
    const w = state.power.coveragePct < 85 || state.power.blackoutRisk ? 3.2 : 1.7;
    candidates.push({ kind: 'power_crisis', weight: w });
  }
  if (!hasDrought && !hasKindOpen('water_crisis')) {
    const w = state.water.coveragePct < 85 || state.water.shortageRisk ? 3.2 : 1.7;
    candidates.push({ kind: 'water_crisis', weight: w });
  }
  if (!state.activeCrises.some((c) => c.kind === 'fire_alert') && !hasKindOpen('fire_crisis')) {
    const unprotectedFire = state.cities.filter((c) => !c.fireCovered).length;
    if (unprotectedFire > 0) candidates.push({ kind: 'fire_crisis', weight: 1.4 + unprotectedFire * 0.4 });
  }
  if (!state.activeCrises.some((c) => c.kind === 'crime_wave') && !hasKindOpen('crime_crisis')) {
    if (state.environment.avgCrime >= 28) {
      candidates.push({ kind: 'crime_crisis', weight: 1.4 + (state.environment.avgCrime - 25) * 0.06 });
    }
  }
  if (!state.activeCrises.some((c) => c.kind === 'pollution_alert') && !hasKindOpen('pollution_crisis')) {
    if (state.environment.avgPollution >= 25 || state.environment.sewageCoveragePct < 60) {
      candidates.push({ kind: 'pollution_crisis', weight: 1.7 });
    }
  }
  if (!hasKindOpen('infra_repair')) {
    candidates.push({ kind: 'infra_repair', weight: 1.4 });
  }
  if (!hasKindOpen('tourism_fair') && !state.activeCrises.some((c) => c.kind === 'tourism_boom')) {
    candidates.push({ kind: 'tourism_fair', weight: 1.3 });
  }
  if (state.efficiencyFactor > 0.86 && !hasKindOpen('efficiency_program')) {
    candidates.push({ kind: 'efficiency_program', weight: 1.1 });
  }

  // Genuine company distress -> Bailout (only if truly in financial trouble)
  const struggling = activeCompanies.find(
    (c) => (c.cash < 4000 || c.lastMonthProfit < -1200) && !state.requests.some((r) => r.companyId === c.id)
  );
  if (struggling && !hasKindOpen('bailout')) {
    candidates.push({ kind: 'bailout', weight: 1.8 });
  }

  // Occasional fleet credit or PPP industry proposal (low weight so never repetitive!)
  if (activeCompanies.length > 0 && !hasKindOpen('fleet_expansion')) {
    candidates.push({ kind: 'fleet_expansion', weight: 0.75 });
  }
  if (!hasKindOpen('new_industry')) {
    candidates.push({ kind: 'new_industry', weight: 0.75 });
  }

  // Filter out exact repeat of lastEventKind when other choices exist
  const filtered =
    candidates.length > 1
      ? candidates.filter((c) => c.kind !== state.lastEventKind)
      : candidates;
  if (filtered.length === 0) return;

  const totalW = filtered.reduce((acc, c) => acc + c.weight, 0);
  let r = Math.random() * totalW;
  let picked = filtered[0].kind;
  for (const c of filtered) {
    r -= c.weight;
    if (r <= 0) {
      picked = c.kind;
      break;
    }
  }
  state.lastEventKind = picked;

  if (picked === 'power_crisis') {
    state.activeCrises.push({
      id: nextEntityId(state, 'cr'),
      kind: 'power_outage',
      label: 'Crise Energética / Pico de Carga (-35% MW)',
      daysLeft: 65,
    });
    recomputePowerGrid(state);
    state.requests.push({
      id: nextEntityId(state, 'req'),
      kind: 'power_crisis',
      severity: 'crisis',
      title: '⚡ Apagão Parcial & Sobrecarga Elétrica',
      applicantName: 'Operador Nacional de Energia',
      amount: 18500,
      subsidizedRate: 0,
      isGrant: true,
      description:
        'Uma onda de calor combinada a falhas em transformadores derrubou 35% da geração elétrica efetiva, ameaçando indústrias e cidades.',
      expectedImpact: 'Investimento emergencial: instala turbina auxiliar (+55 MW permanentes) e encerra o apagão imediatamente.',
      rejectImpact: 'Racionamento mantém queda energética por 65 dias (-5 Aprovação).',
      approveLabel: 'Investir +55 MW',
      rejectLabel: 'Racionar',
      expiresInDays: 45,
      createdAtMonth: state.simMonth,
    });
    addNews(state, 'CRISE ENERGÉTICA: apagão parcial reduz geração em 35%! Investimento emergencial solicitado.', 'negative');
    return;
  }

  if (picked === 'water_crisis') {
    state.activeCrises.push({
      id: nextEntityId(state, 'cr'),
      kind: 'water_drought',
      label: 'Estiagem Severa / Falta d’Água (-40% ML)',
      daysLeft: 65,
    });
    recomputeWaterGrid(state);
    state.requests.push({
      id: nextEntityId(state, 'req'),
      kind: 'water_crisis',
      severity: 'crisis',
      title: '💧 Estiagem Severa & Falta de Água',
      applicantName: 'Companhia de Saneamento Público',
      amount: 16000,
      subsidizedRate: 0,
      isGrant: true,
      description:
        'A redução do nível do rio cortou em 40% a capacidade das estações de tratamento, afetando o abastecimento urbano e agroindustrial.',
      expectedImpact: 'Obra emergencial de bombeamento: amplia +45 ML/dia permanentes na ETA e normaliza o abastecimento agora.',
      rejectImpact: 'Rodízio hídrico dura 65 dias (-6 Aprovação e queda no bem-estar urbano).',
      approveLabel: 'Ampliar ETA (+45 ML)',
      rejectLabel: 'Fazer Rodízio',
      expiresInDays: 45,
      createdAtMonth: state.simMonth,
    });
    addNews(state, 'CRISE HÍDRICA: estiagem reduz água tratada em 40%! Obra emergencial de captação necessária.', 'negative');
    return;
  }

  if (picked === 'fire_crisis') {
    state.activeCrises.push({
      id: nextEntityId(state, 'cr'),
      kind: 'fire_alert',
      label: 'Incêndio Industrial/Florestal (-14% ind.)',
      daysLeft: 50,
    });
    state.requests.push({
      id: nextEntityId(state, 'req'),
      kind: 'fire_crisis',
      severity: 'crisis',
      title: '🔥 Focos de Incêndio em Área Sem Bombeiros',
      applicantName: 'Defesa Civil & Bombeiros',
      amount: 13500,
      subsidizedRate: 0,
      isGrant: true,
      description:
        'Focos de incêndio atingiram áreas industriais e matas sem cobertura do Corpo de Bombeiros, ameaçando a produção.',
      expectedImpact: 'Força-tarefa aérea e brigada emergencial controla o fogo imediatamente (+4% Aprovação).',
      rejectImpact: 'Incêndios persistem por 50 dias (-14% produção industrial e -5% Aprovação).',
      approveLabel: 'Combater Incêndio',
      rejectLabel: 'Conter Localmente',
      expiresInDays: 35,
      createdAtMonth: state.simMonth,
    });
    addNews(state, 'EMERGÊNCIA: focos de incêndio exigem ação dos Bombeiros e Defesa Civil!', 'negative');
    return;
  }

  if (picked === 'crime_crisis') {
    state.activeCrises.push({
      id: nextEntityId(state, 'cr'),
      kind: 'crime_wave',
      label: 'Onda de Criminalidade (+24% crime)',
      daysLeft: 60,
    });
    recomputeCivicAndEnvironment(state);
    state.requests.push({
      id: nextEntityId(state, 'req'),
      kind: 'crime_crisis',
      severity: 'crisis',
      title: '🚨 Onda de Criminalidade & Roubo de Cargas',
      applicantName: 'Secretaria de Segurança Pública',
      amount: 14500,
      subsidizedRate: 0,
      isGrant: true,
      description:
        'A falta de delegacias em cidades em expansão provocou alta nos assaltos a cargas e queda no bem-estar e turismo.',
      expectedImpact: 'Operação integrada de policiamento encerra a onda de crime e eleva Aprovação (+4%).',
      rejectImpact: 'Criminalidade segue alta por 60 dias (-6% Aprovação e queda no turismo).',
      approveLabel: 'Operação Policial',
      rejectLabel: 'Manter Patrulha Atual',
      expiresInDays: 40,
      createdAtMonth: state.simMonth,
    });
    addNews(state, 'SEGURANÇA: onda de criminalidade exige reforço policial e novas Delegacias!', 'negative');
    return;
  }

  if (picked === 'pollution_crisis') {
    state.activeCrises.push({
      id: nextEntityId(state, 'cr'),
      kind: 'pollution_alert',
      label: 'Alerta Ambiental / Esgoto (+22 poluição)',
      daysLeft: 60,
    });
    recomputeCivicAndEnvironment(state);
    state.requests.push({
      id: nextEntityId(state, 'req'),
      kind: 'pollution_crisis',
      severity: 'crisis',
      title: '☣️ Alerta Ambiental — Esgoto & Poluição',
      applicantName: 'IBAMA & Agência Ambiental',
      amount: 15000,
      subsidizedRate: 0,
      isGrant: true,
      description:
        'O despejo de esgoto sem ETE e emissões industriais elevaram a poluição urbana e fluvial acima do limite seguro.',
      expectedImpact: 'Despoluição emergencial + fiscalização IBAMA normaliza o índice ambiental (+4% Aprovação).',
      rejectImpact: 'Alerta ambiental persiste por 60 dias (-5% Aprovação e queda na saúde urbana).',
      approveLabel: 'Plano Ambiental',
      rejectLabel: 'Ignorar Alerta',
      expiresInDays: 40,
      createdAtMonth: state.simMonth,
    });
    addNews(state, 'MEIO AMBIENTE: IBAMA emite alerta de poluição e esgoto não tratado!', 'negative');
    return;
  }

  if (picked === 'infra_repair') {
    state.requests.push({
      id: nextEntityId(state, 'req'),
      kind: 'infra_repair',
      severity: 'request',
      title: '🚧 Manutenção Emergencial de Corredores Viários',
      applicantName: 'Departamento de Estradas',
      amount: 11000,
      subsidizedRate: 0,
      isGrant: true,
      description:
        'O tráfego intenso de caminhões e ônibus desgastou o pavimento e juntas de dilatação em corredores principais.',
      expectedImpact: 'Recapeamento completo melhora fluidez viária e eleva Aprovação Pública (+4%).',
      rejectImpact: 'Adiar obra gera reclamações da população (-3% Aprovação).',
      approveLabel: 'Recapear Vias',
      rejectLabel: 'Adiar Obra',
      expiresInDays: 40,
      createdAtMonth: state.simMonth,
    });
    addNews(state, 'Infraestrutura: Departamento de Estradas solicita verba para recapeamento viário.', 'neutral');
    return;
  }

  if (picked === 'tourism_fair') {
    state.requests.push({
      id: nextEntityId(state, 'req'),
      kind: 'tourism_fair',
      severity: 'opportunity',
      title: '🌐 Feira Internacional de Turismo & Negócios',
      applicantName: 'Secretaria de Turismo & Comércio',
      amount: 12500,
      subsidizedRate: 0,
      isGrant: true,
      description:
        'Promover o país na Fronteira Exterior pode atrair uma onda de turistas e compradores internacionais pelas rodovias e ferrovias.',
      expectedImpact: 'Aumenta em +65% o fluxo de turistas internacionais por 90 dias (+PIB, +ISS, +3% Aprovação).',
      approveLabel: 'Patrocinar Feira',
      rejectLabel: 'Dispensar',
      expiresInDays: 40,
      createdAtMonth: state.simMonth,
    });
    addNews(state, 'Oportunidade: proposta de Feira Internacional de Turismo na Fronteira Exterior.', 'positive');
    return;
  }

  if (picked === 'efficiency_program') {
    state.requests.push({
      id: nextEntityId(state, 'req'),
      kind: 'efficiency_program',
      severity: 'opportunity',
      title: '🌱 Programa Nacional de Eficiência (Água & Luz)',
      applicantName: 'Agência de Saneamento & Energia',
      amount: 19500,
      subsidizedRate: 0,
      isGrant: true,
      description:
        'Instalar medidores inteligentes e combater vazamentos nas adutoras e perdas na rede elétrica reduz permanentemente a demanda pública.',
      expectedImpact: 'Reduz em -12% o consumo total de MW (energia) e ML/dia (água) permanentemente!',
      approveLabel: 'Aprovar Programa',
      rejectLabel: 'Agora Não',
      expiresInDays: 45,
      createdAtMonth: state.simMonth,
    });
    addNews(state, 'Inovação: Programa de Eficiência Energética e Hídrica aguarda aprovação.', 'neutral');
    return;
  }

  if (picked === 'bailout' && struggling) {
    const amount = struggling.isMicro ? 12000 : 20000;
    state.requests.push({
      id: nextEntityId(state, 'req'),
      kind: 'bailout',
      severity: 'crisis',
      title: `Socorro Financeiro — ${struggling.name}`,
      applicantName: struggling.name,
      companyId: struggling.id,
      amount,
      subsidizedRate: Math.max(3, state.monetary.interestRate * 0.45),
      isGrant: false,
      description: `Com caixa reduzido e juros elevados, ${struggling.name} pede crédito emergencial para evitar cortes de frota.`,
      expectedImpact: `Injeta R$ ${amount.toLocaleString('pt-BR')} no caixa da empresa e preserva empregos e linhas.`,
      approveLabel: 'Liberar Crédito',
      rejectLabel: 'Recusar',
      expiresInDays: 40,
      createdAtMonth: state.simMonth,
    });
    addNews(state, `${struggling.name} solicitou crédito emergencial de reestruturação.`, 'alert');
    return;
  }

  if (picked === 'fleet_expansion' && activeCompanies.length > 0) {
    const candidate = activeCompanies[Math.floor(Math.random() * activeCompanies.length)];
    const amount = candidate.specialty === 'rail' ? 24000 : 14000;
    state.requests.push({
      id: nextEntityId(state, 'req'),
      kind: 'fleet_expansion',
      severity: 'request',
      title: `Linha de Crédito Frota — ${candidate.name}`,
      applicantName: candidate.name,
      companyId: candidate.id,
      amount,
      subsidizedRate: Math.max(2.5, state.monetary.interestRate * 0.45),
      isGrant: false,
      description: `${candidate.name} solicita financiamento com juros subsidiados para adquirir veículos mais modernos e atender filas nos terminais.`,
      expectedImpact: `Acelera compra de novos veículos e amplia arrecadação futura de ICMS/ISS.`,
      approveLabel: 'Conceder Crédito',
      rejectLabel: 'Recusar',
      expiresInDays: 40,
      createdAtMonth: state.simMonth,
    });
    return;
  }

  // Rare PPP New Industry Proposal
  const city = state.cities[Math.floor(Math.random() * state.cities.length)];
  if (!city) return;
  const spot = findOpenTileNear(state, city.centerX, city.centerY, 4, 10);
  if (!spot) return;

  const indChoices: IndustryType[] = ['mill', 'factory', 'farm', 'steelworks', 'market'];
  const chosenType = indChoices[Math.floor(Math.random() * indChoices.length)];
  const meta = INDUSTRY_META[chosenType];
  const grantAmount = Math.round(18000 * clamp(state.fiscal.industrySubsidyRate / 100 + 0.35, 0.35, 0.75));
  const applicantPool = ['Cooperativa Empreender', 'Grupo Industrial Horizonte', 'Consórcio AgroSul'];
  const applicant = applicantPool[Math.floor(Math.random() * applicantPool.length)];

  state.requests.push({
    id: nextEntityId(state, 'req'),
    kind: 'new_industry',
    severity: 'opportunity',
    title: `PPP Industrial: ${meta.label} (${city.name})`,
    applicantName: applicant,
    cityId: city.id,
    targetX: spot.x,
    targetY: spot.y,
    industryType: chosenType,
    amount: grantAmount,
    subsidizedRate: 0,
    isGrant: true,
    description: `${applicant} propõe parceria público-privada para instalar ${meta.label} perto de ${city.name}.`,
    expectedImpact: `Constrói ${meta.label} no mapa (+empregos, +PIB e nova demanda logística).`,
    approveLabel: 'Aprovar PPP',
    rejectLabel: 'Recusar',
    expiresInDays: 45,
    createdAtMonth: state.simMonth,
  });
}

function findOpenTileNear(
  state: GameState,
  cx: number,
  cy: number,
  minR: number,
  maxR: number
): GridPoint | null {
  for (let tries = 0; tries < 40; tries++) {
    const dx = Math.floor((Math.random() * 2 - 1) * maxR);
    const dy = Math.floor((Math.random() * 2 - 1) * maxR);
    if (Math.abs(dx) + Math.abs(dy) < minR) continue;
    const x = cx + dx;
    const y = cy + dy;
    if (!inBounds(x, y, state.mapWidth - 2, state.mapHeight - 2) || x < 2 || y < 2) continue;
    const t = state.tiles[y][x];
    if (
      t.terrain !== 'water' &&
      t.building === 'none' &&
      t.station === 'none' &&
      t.road === 'none' &&
      t.rail === 'none'
    ) {
      return { x, y };
    }
  }
  return null;
}

/**
 * Monthly Macroeconomics, Public Budget, Companies Accounting, and City Growth/Migration.
 */
function runMonthlyTick(state: GameState): void {
  const budget = state.economy.activeBudget;

  // 1. Collect IPTU from cities & compute Urban Growth + Migration
  let totalPop = 0;
  let avgHappiness = 0;
  let cityConsumptionGdp = 0;

  // First compute city attractiveness scores for inter-city migration
  const attractiveness = new Map<string, number>();
  for (const city of state.cities) {
    const connectedRoutes = state.routes.filter((r) => {
      if (!r.active) return false;
      const sA = getStationById(state, r.fromStationId);
      const sB = getStationById(state, r.toStationId);
      return sA?.cityId === city.id || sB?.cityId === city.id;
    }).length;

    const supplyScore = (city.foodSupplied + city.goodsSupplied) / 2;
    const taxPenalty = Math.max(0, (state.fiscal.iptuPropertyTax - 10) * 1.6);
    const inflationPenalty = Math.max(0, (state.economy.inflation - 5) * 1.8);
    const truckBonus = state.laws.urbanTruckBan ? 5 : 0;
    const fareBonus = state.laws.fareCapEnabled ? 4 : 0;
    const powerBonus = city.powered ? (state.power.blackoutRisk ? -2 : 7) : -6;
    const waterBonus = city.watered ? (state.water.shortageRisk ? -3 : 8) : -8;
    const sewageBonus = city.sewageTreated ? 6 : -5;
    const safetyBonus = (30 - city.crimeRate) * 0.25 + (city.fireCovered ? 3 : -2);
    const pollPenalty = city.pollution * 0.22;

    city.happiness = clamp(
      38 +
        supplyScore * 0.32 +
        Math.min(18, connectedRoutes * 5) +
        truckBonus +
        fareBonus +
        powerBonus +
        waterBonus +
        sewageBonus +
        safetyBonus -
        pollPenalty -
        taxPenalty -
        inflationPenalty,
      15,
      98
    );

    const score = city.happiness + connectedRoutes * 4 - city.unemployment * 80;
    attractiveness.set(city.id, score);
  }

  const avgAttr =
    state.cities.reduce((acc, c) => acc + (attractiveness.get(c.id) ?? 60), 0) /
    Math.max(1, state.cities.length);

  // International Immigration / Emigration via External Border Gateway!
  const borderConnectedRoutes = state.routes.filter((r) => {
    if (!r.active) return false;
    const sA = getStationById(state, r.fromStationId);
    const sB = getStationById(state, r.toStationId);
    return Boolean(sA?.isExternalBorder || sB?.isExternalBorder);
  }).length;
  let totalForeignMigration = 0;

  for (const city of state.cities) {
    // IPTU revenue
    const iptu = city.population * 0.14 * (state.fiscal.iptuPropertyTax / 10);
    budget.iptuRevenue += iptu;
    state.economy.treasury += iptu;

    // Inter-city + International Migration
    const myAttr = attractiveness.get(city.id) ?? 60;
    const deltaAttr = myAttr - avgAttr;
    const foreignMig =
      borderConnectedRoutes > 0
        ? Math.round(((city.happiness - 55) * 0.5 - Math.max(0, state.economy.inflation - 6) * 2.2))
        : 0;
    totalForeignMigration += foreignMig;
    const migration = Math.round(deltaAttr * 1.25) + foreignMig;
    city.migrationNet = migration;

    // Natural growth driven by happiness, supply, and growthProgress from transport deliveries
    const naturalGrowth = Math.round(
      (city.happiness - 48) * 0.55 + city.growthProgress * 0.25
    );
    const totalGrowth = clamp(naturalGrowth + migration, -45, 115);
    city.population = Math.max(450, city.population + totalGrowth);
    city.jobs = Math.round(
      city.population * clamp(0.5 + (city.goodsSupplied + city.foodSupplied) / 600, 0.42, 0.72)
    );
    city.unemployment = clamp(1 - city.jobs / Math.max(1, city.population * 0.62), 0.02, 0.28);

    // Physical urban expansion on the isometric map!
    if (city.growthProgress >= 28 || totalGrowth >= 24) {
      expandCityBuildings(state, city);
      city.growthProgress = Math.max(0, city.growthProgress - 28);
    }

    totalPop += city.population;
    avgHappiness += city.happiness;
    cityConsumptionGdp += city.population * (28 + (city.foodSupplied + city.goodsSupplied) * 0.22);
  }
  avgHappiness /= Math.max(1, state.cities.length);

  // 2. Infrastructure + Power + Water + Civic Safety maintenance & IBAMA Environmental Fines
  recomputePowerGrid(state);
  recomputeWaterGrid(state);
  recomputeCivicAndEnvironment(state);

  let infraCost = 0;
  let powerMaint = state.powerPlants.reduce((acc, pp) => acc + pp.monthlyCost, 0);
  let waterMaint = state.waterPlants.reduce((acc, wp) => acc + wp.monthlyCost, 0);
  const policeMult =
    state.laws.policeBudgetLevel === 3 ? 1.35 : state.laws.policeBudgetLevel === 1 ? 0.75 : 1.0;
  let civicMaint = state.civicFacilities.reduce(
    (acc, f) => acc + f.monthlyCost * (f.kind === 'police' ? policeMult : 1.0),
    0
  );

  // IBAMA Environmental Fines collected from polluting industries & coal plants inside IBAMA radius!
  const ibamaFineMult =
    state.laws.ibamaRigor === 'high' ? 1.7 : state.laws.ibamaRigor === 'low' ? 0.5 : 1.0;
  let envFines = 0;
  const ibamaPosts = state.civicFacilities.filter((f) => f.kind === 'ibama');
  if (ibamaPosts.length > 0) {
    for (const ind of state.industries) {
      if (ind.type === 'steelworks' || ind.type === 'mine' || ind.type === 'factory') {
        if (ibamaPosts.some((p) => Math.abs(p.x - ind.x) + Math.abs(p.y - ind.y) <= p.radius + 3)) {
          envFines += 480 * ibamaFineMult;
        }
      }
    }
    for (const pp of state.powerPlants) {
      if (!pp.clean && ibamaPosts.some((p) => Math.abs(p.x - pp.x) + Math.abs(p.y - pp.y) <= p.radius + 3)) {
        envFines += 420 * ibamaFineMult;
      }
    }
  }
  budget.envFinesRevenue += envFines;
  state.economy.treasury += envFines;

  for (let y = 0; y < state.mapHeight; y++) {
    for (let x = 0; x < state.mapWidth; x++) {
      const t = state.tiles[y][x];
      if (t.road === 'street') infraCost += MONTHLY_MAINTENANCE.street;
      else if (t.road === 'highway') infraCost += MONTHLY_MAINTENANCE.highway;
      else if (t.road === 'toll') infraCost += MONTHLY_MAINTENANCE.toll;
      if (t.rail === 'rail') infraCost += MONTHLY_MAINTENANCE.rail;
      if (t.powerline) powerMaint += MONTHLY_MAINTENANCE.powerline;
      if (t.waterPipe) waterMaint += MONTHLY_MAINTENANCE.water_pipe;
      if (t.isBridge) infraCost += MONTHLY_MAINTENANCE.bridge;
      if (t.station === 'bus_terminal') infraCost += MONTHLY_MAINTENANCE.bus_terminal;
      else if (t.station === 'freight_terminal') infraCost += MONTHLY_MAINTENANCE.freight_terminal;
      else if (t.station === 'train_station') infraCost += MONTHLY_MAINTENANCE.train_station;
      else if (t.station === 'river_port') infraCost += MONTHLY_MAINTENANCE.river_port;
      else if (t.station === 'airport') infraCost += MONTHLY_MAINTENANCE.airport;
      if (t.isTunnel) infraCost += MONTHLY_MAINTENANCE.tunnel;
    }
  }
  if (state.laws.speedLimit === 110) infraCost *= 1.15;

  const debtInterest = (state.economy.publicDebt * (state.monetary.interestRate / 100)) / 12;
  budget.infraMaintenance = infraCost;
  budget.powerMaintenance = powerMaint;
  budget.waterMaintenance = waterMaint;
  budget.civicMaintenance = civicMaint;
  budget.debtInterest = debtInterest;
  state.economy.treasury -= infraCost + powerMaint + waterMaint + civicMaint + debtInterest;

  if (state.power.blackoutRisk) {
    addNews(
      state,
      `Alerta Energético: demanda (${state.power.totalDemandMW} MW) supera a geração (${state.power.totalCapacityMW} MW)!`,
      'alert'
    );
  }
  if (state.water.shortageRisk) {
    addNews(
      state,
      `Alerta Hídrico: consumo (${state.water.totalDemandML} ML) supera o tratamento (${state.water.totalCapacityML} ML)!`,
      'alert'
    );
  }

  // Finalize Monthly External Trade & Tourism ledger
  const expVal = state.external.monthlyExportsValue;
  const impVal = state.external.monthlyImportsValue;
  state.external.lastMonthExports = Math.round(expVal);
  state.external.lastMonthImports = Math.round(impVal);
  state.external.tradeBalance = Math.round(expVal - impVal);
  state.external.lastMonthTourists = Math.round(state.external.monthlyTourists);
  state.external.monthlyNetImmigration = totalForeignMigration;
  const tradeGdpBoost = (expVal - impVal * 0.4) * 3.0 + state.external.monthlyTourists * 28;
  state.external.monthlyExportsValue = 0;
  state.external.monthlyImportsValue = 0;
  state.external.monthlyTourists = 0;

  // 3. Companies monthly accounting: IPVA (fleet tax), vehicle upkeep, debt interest, route pruning
  let transportGdp = 0;
  for (const comp of state.companies) {
    if (comp.bankrupt) continue;
    const fleet = state.vehicles.filter((v) => v.companyId === comp.id);
    let upkeep = 0;
    let fleetTax = 0;
    for (const v of fleet) {
      v.ageMonths += 1;
      const spec = VEHICLE_SPECS[v.kind];
      upkeep += spec.monthlyUpkeep;
      let ipva = (spec.cost * (state.fiscal.fleetTax / 100)) / 12;
      if (state.laws.greenRailIncentive && spec.mode === 'rail') ipva *= 0.4;
      fleetTax += ipva;
    }

    const compDebtInterest = (comp.debt * (state.monetary.interestRate / 100)) / 12;
    comp.cash -= upkeep + fleetTax + compDebtInterest;
    comp.monthlyExpense += upkeep + fleetTax + compDebtInterest;
    budget.fleetTaxRevenue += fleetTax;
    state.economy.treasury += fleetTax;

    // Auto repay debt if flush with cash
    if (comp.debt > 0 && comp.cash > 24000) {
      const repay = Math.min(comp.debt, (comp.cash - 20000) * 0.45);
      comp.debt -= repay;
      comp.cash -= repay;
    }

    comp.lastMonthProfit = comp.monthlyRevenue - comp.monthlyExpense;
    transportGdp += comp.monthlyRevenue * 3.2;

    // Prune chronically unprofitable routes
    for (const r of state.routes.filter((x) => x.companyId === comp.id && x.active)) {
      if (r.monthlyRevenue < r.monthlyCost * 0.75 && r.monthlyVolume > 0) {
        r.lossStreak += 1;
      } else {
        r.lossStreak = 0;
      }

      if (r.lossStreak >= 3) {
        r.active = false;
        state.vehicles = state.vehicles.filter((v) => v.routeId !== r.id);
        addNews(state, `${comp.name} encerrou a linha deficitária ${r.name}.`, 'negative');
      }
      r.monthlyRevenue = 0;
      r.monthlyCost = 0;
      r.monthlyVolume = 0;
    }

    // Bankruptcy check if cash plunges too deep
    if (comp.cash < -14000) {
      comp.bankrupt = true;
      comp.statusNote = 'Falência decretada';
      for (const r of state.routes.filter((x) => x.companyId === comp.id)) {
        r.active = false;
      }
      state.vehicles = state.vehicles.filter((v) => v.companyId !== comp.id);
      addNews(state, `${comp.name} decretou falência devido a prejuízos acumulados!`, 'negative');
    }

    comp.monthlyRevenue = 0;
    comp.monthlyExpense = 0;
  }

  // 4. Organic Spawn of New Micro-Transport Company when economy is healthy!
  const activeComps = state.companies.filter((c) => !c.bankrupt).length;
  if (
    activeComps < 6 &&
    state.monetary.interestRate <= 11.5 &&
    state.economy.gdpGrowth > 0.5 &&
    Math.random() < 0.18
  ) {
    const names = ['Rápido Interior', 'CargaFácil ME', 'TransUrbano Express', 'Trilho Novo Logística'];
    const used = new Set(state.companies.map((c) => c.name));
    const freshName = names.find((n) => !used.has(n));
    if (freshName) {
      const palette = ['#ec4899', '#14b8a6', '#eab308', '#6366f1'];
      const color = palette[state.companies.length % palette.length];
      state.companies.push({
        id: nextEntityId(state, 'comp'),
        name: freshName,
        specialty: freshName.includes('Trilho') ? 'rail' : 'mixed',
        color,
        accentColor: '#ffffff',
        cash: 16500,
        debt: 3000,
        monthlyRevenue: 0,
        monthlyExpense: 0,
        lastMonthProfit: 0,
        reputation: 70,
        isMicro: true,
        foundedMonth: state.simMonth,
        bankrupt: false,
        aiCooldown: 2,
        statusNote: 'Microempresa recém-fundada',
      });
      addNews(
        state,
        `Empreendedorismo: a microempresa ${freshName} entrou no mercado de transportes!`,
        'positive'
      );
    }
  }

  // 5. Industrial Output GDP + Waiting Bottleneck Inflation
  let industryGdp = 0;
  for (const ind of state.industries) {
    const unitVal = ind.produces ? CARGO_META[ind.produces].basePrice : 32;
    industryGdp += ind.monthlyOutput * unitVal * 4.5;
    ind.monthlyOutput = 0;
  }

  // Calculate waiting bottleneck pressure (unmoved goods = scarcity = inflation!)
  let totalWaiting = 0;
  for (const st of state.stations) {
    st.monthlyThroughput = 0;
    totalWaiting +=
      st.waiting.grains +
      st.waiting.food +
      st.waiting.ore +
      st.waiting.steel +
      st.waiting.goods +
      st.waiting.timber;
  }

  const prevGdp = state.economy.gdp;
  const newGdp = Math.max(
    50000,
    Math.round(prevGdp * 0.55 + (cityConsumptionGdp + industryGdp + transportGdp + tradeGdpBoost) * 0.45)
  );
  const gdpGrowth = ((newGdp - prevGdp) / Math.max(1, prevGdp)) * 100;

  // Inflation dynamics:
  // Low interest rate (< 8%) heats inflation; high Selic (> 11%) cools it.
  // High fuel/ICMS tax & unserved logistics bottlenecks push prices up.
  const monetaryPressure = (8.5 - state.monetary.interestRate) * 0.28;
  const costPush = (state.fiscal.icmsCargoTax - 12) * 0.06 + (state.fiscal.fuelTax - 16) * 0.04;
  const bottleneckPressure = Math.min(2.6, totalWaiting / 180);
  const targetInflation = clamp(3.5 + monetaryPressure + costPush + bottleneckPressure, 0.8, 22.0);
  const newInflation = clamp(state.economy.inflation * 0.72 + targetInflation * 0.28, 0.5, 25.0);

  const avgUnemp =
    (state.cities.reduce((acc, c) => acc + c.unemployment, 0) / Math.max(1, state.cities.length)) * 100;

  // Public Approval
  const approvalTarget = clamp(
    avgHappiness * 0.65 +
      (gdpGrowth > 0 ? Math.min(18, gdpGrowth * 4) : Math.max(-18, gdpGrowth * 5)) -
      Math.max(0, (newInflation - 5.5) * 2.2) +
      16,
    10,
    98
  );

  state.economy.gdp = newGdp;
  state.economy.gdpGrowth = gdpGrowth;
  state.economy.inflation = newInflation;
  state.economy.unemployment = avgUnemp;
  state.economy.totalPopulation = totalPop;
  state.economy.totalVehicles = state.vehicles.length;
  state.economy.approval = Math.round(state.economy.approval * 0.6 + approvalTarget * 0.4);
  state.economy.totalCargoDeliveredMonth = 0;
  state.economy.totalPassengersMonth = 0;
  state.economy.lastMonthBudget = { ...budget };
  state.economy.activeBudget = createEmptyBudget();

  // Advance calendar
  const prevEra = getEraFromYear(state.simYear);
  state.simMonth += 1;
  if (state.simMonth > 12) {
    state.simMonth = 1;
    state.simYear += 1;
  }
  const newEra = getEraFromYear(state.simYear);
  if (newEra !== prevEra) {
    addNews(
      state,
      `Nova Era (${ERA_META[newEra].label} · ${state.simYear}): novas tecnologias de frotas, trens rápidos e arquitetura moderna desbloqueadas!`,
      'positive'
    );
  }
  // Gradually modernize old vehicles (age > 48 months) to current era models
  for (const v of state.vehicles) {
    if (v.era < newEra && v.ageMonths >= 48) {
      v.era = newEra;
      v.modelName = ERA_VEHICLE_NAMES[v.kind][newEra];
      v.capacity = Math.round(VEHICLE_SPECS[v.kind].capacity * ERA_META[newEra].capBonus);
    }
  }

  // Update Democratic Election Polling & Trigger 4-Year Elections (October every 4 years!)
  const ecoScore = clamp(
    60 + gdpGrowth * 4 - Math.max(0, newInflation - 4.5) * 3 - avgUnemp * 1.4,
    10,
    98
  );
  const srvScore = clamp(
    state.power.coveragePct * 0.4 +
      state.water.coveragePct * 0.4 +
      state.environment.sewageCoveragePct * 0.2,
    15,
    100
  );
  const safScore = clamp(100 - state.environment.avgCrime * 1.1, 15, 98);
  const envScore = clamp(100 - state.environment.avgPollution * 1.1 + state.environment.ibamaCoveragePct * 0.15, 15, 98);
  const projectedVote = Math.round(
    clamp(
      state.economy.approval * 0.45 + ecoScore * 0.22 + srvScore * 0.15 + safScore * 0.1 + envScore * 0.08,
      18,
      92
    )
  );
  state.election.projectedVotePct = projectedVote;

  if (
    state.simMonth === 10 &&
    state.simYear >= state.election.nextElectionYear &&
    !state.election.sandboxMode &&
    !state.election.pendingResult
  ) {
    state.speed = 0;
    state.election.pendingResult = {
      year: state.simYear,
      termNumber: state.election.termNumber,
      votePct: projectedVote,
      won: projectedVote >= 50,
      economyScore: Math.round(ecoScore),
      servicesScore: Math.round(srvScore),
      safetyScore: Math.round(safScore),
      environmentScore: Math.round(envScore),
    };
  }

  state.economy.history.push({
    monthIndex: state.economy.history.length,
    label: getMonthLabel(state),
    gdp: newGdp,
    inflation: Number(newInflation.toFixed(1)),
    treasury: Math.round(state.economy.treasury),
    population: totalPop,
    approval: state.economy.approval,
  });
  if (state.economy.history.length > 36) state.economy.history.shift();
}

function expandCityBuildings(state: GameState, city: City): void {
  // Try upgrading an existing house/shop first or building on an empty adjacent tile
  const radius = 5;
  const upgradeCandidates: Array<{ x: number; y: number }> = [];
  const emptyCandidates: Array<{ x: number; y: number }> = [];

  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const x = city.centerX + dx;
      const y = city.centerY + dy;
      if (!inBounds(x, y, state.mapWidth - 1, state.mapHeight - 1) || x < 1 || y < 1) continue;
      const t = state.tiles[y][x];
      if (t.terrain === 'water') continue;

      if (t.cityId === city.id && (t.building === 'house' || t.building === 'shop') && t.buildingLevel < 3) {
        upgradeCandidates.push({ x, y });
      } else if (
        t.building === 'none' &&
        t.station === 'none' &&
        t.road === 'none' &&
        t.rail === 'none' &&
        t.slopeMask === 0 &&
        Math.abs(dx) + Math.abs(dy) <= radius
      ) {
        // Must be adjacent to an existing road or city building
        const adjRoad =
          tileHasRoad(state.tiles[y][x + 1]) ||
          tileHasRoad(state.tiles[y][x - 1]) ||
          tileHasRoad(state.tiles[y + 1][x]) ||
          tileHasRoad(state.tiles[y - 1][x]);
        if (adjRoad) emptyCandidates.push({ x, y });
      }
    }
  }

  if (emptyCandidates.length > 0 && Math.random() < 0.68) {
    const pick = emptyCandidates[Math.floor(Math.random() * emptyCandidates.length)];
    const t = state.tiles[pick.y][pick.x];
    t.cityId = city.id;
    t.terrain = 'grass';
    const r = Math.random();
    t.building = r < 0.55 ? 'house' : r < 0.78 ? 'apartment' : r < 0.9 ? 'shop' : 'office';
    t.buildingLevel = 1;
    t.landValue = Math.min(98, t.landValue + 18);
  } else if (upgradeCandidates.length > 0) {
    const pick = upgradeCandidates[Math.floor(Math.random() * upgradeCandidates.length)];
    const t = state.tiles[pick.y][pick.x];
    t.buildingLevel = Math.min(3, t.buildingLevel + 1);
    if (t.building === 'house' && t.buildingLevel >= 2) t.building = 'apartment';
    if (t.building === 'shop' && t.buildingLevel >= 3) t.building = 'office';
    t.landValue = Math.min(100, t.landValue + 12);
  }
}

/**
 * Main frame step called from requestAnimationFrame.
 */
export function stepSimulation(state: GameState, dtRealSeconds: number): boolean {
  const clampedDt = Math.min(dtRealSeconds, 0.08);
  let stateChangedForUI = false;

  // Animate floating texts even when paused (or slowly)
  for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
    const ft = state.floatingTexts[i];
    ft.life += clampedDt;
    if (ft.life >= ft.maxLife) {
      state.floatingTexts.splice(i, 1);
    }
  }

  if (state.speed === 0) return false;

  const dtSim = clampedDt * state.speed;
  stepVehicles(state, dtSim);
  stepCityCars(state, dtSim);
  updateRailwaySignals(state);

  // Smooth Day/Night Cycle progression (1 full 24h cycle every ~75 sim-seconds when in 'auto' mode!)
  if (state.dayCycle.mode === 'auto') {
    state.dayCycle.timeOfDay = (state.dayCycle.timeOfDay + dtSim * 0.32) % 24;
  } else if (state.dayCycle.mode === 'day') {
    state.dayCycle.timeOfDay = 12;
  } else {
    state.dayCycle.timeOfDay = 23.2;
  }

  // 1 sim day = 2.0 sim-seconds (so 1 month = 60s at 1x, 15s at 4x)
  state.dayProgress += dtSim / 2.0;
  while (state.dayProgress >= 1) {
    state.dayProgress -= 1;
    state.simDay += 1;
    runDailyTick(state);
    stateChangedForUI = true;

    if (state.simDay % 30 === 0) {
      runMonthlyTick(state);
    }
  }

  state.economy.totalVehicles = state.vehicles.length;
  return stateChangedForUI;
}

/**
 * Re-validates active routes when player changes infrastructure or traffic laws!
 */
export function revalidateAllRoutes(state: GameState): void {
  for (const r of state.routes) {
    if (!r.active) continue;
    const fromSt = getStationById(state, r.fromStationId);
    const toSt = getStationById(state, r.toStationId);
    if (!fromSt || !toSt) {
      r.active = false;
      continue;
    }
    const newPath = findNetworkPath(state.tiles, fromSt, toSt, r.mode, {
      isTruck: r.mode === 'road' && r.cargo !== 'passengers',
      laws: state.laws,
    });
    if (!newPath || newPath.length < 2) {
      r.active = false;
      state.vehicles = state.vehicles.filter((v) => v.routeId !== r.id);
    } else {
      r.path = newPath;
      // Keep vehicles within bounds of new path
      for (const v of state.vehicles) {
        if (v.routeId === r.id) {
          v.pathIndex = clamp(v.pathIndex, 0, newPath.length - 1);
          v.x = newPath[v.pathIndex].x;
          v.y = newPath[v.pathIndex].y;
        }
      }
    }
  }
}

/**
 * Applies a player construction tool to one or more tiles.
 */
export function applyBuildTool(
  state: GameState,
  tool: ToolId,
  points: GridPoint[],
  variants: BuildVariantSelection = DEFAULT_BUILD_VARIANTS
): { ok: boolean; spent: number; message?: string } {
  if (tool === 'inspect') return { ok: true, spent: 0 };

  let totalSpent = 0;
  let builtCount = 0;
  let terrainModified = false;
  let lastError: string | undefined;

  const ensureCleanWayGrade = (x: number, y: number) => {
    const t = state.tiles[y][x];
    const clean =
      t.slopeMask === 0 ||
      t.slopeMask === 3 ||
      t.slopeMask === 6 ||
      t.slopeMask === 9 ||
      t.slopeMask === 12;
    if (t.terrain !== 'water' && !clean) {
      gradeTileFlat(state.tiles, state.heights, x, y);
      terrainModified = true;
    }
  };

  const canCrossPerpendicular = (
    x: number,
    y: number,
    existingMode: 'road' | 'rail',
    newAxis: 'ns' | 'ew'
  ): boolean => {
    const t = state.tiles[y][x];
    if (t.terrain === 'water' || t.station !== 'none' || t.building !== 'none') return false;
    const check = existingMode === 'road' ? tileHasRoad : tileHasRail;
    const hasN = y > 0 && check(state.tiles[y - 1][x]);
    const hasS = y < state.mapHeight - 1 && check(state.tiles[y + 1][x]);
    const hasE = x < state.mapWidth - 1 && check(state.tiles[y][x + 1]);
    const hasW = x > 0 && check(state.tiles[y][x - 1]);
    const existingIsNS = (hasN || hasS) && !hasE && !hasW;
    const existingIsEW = (hasE || hasW) && !hasN && !hasS;
    if (newAxis === 'ew' && existingIsNS) return true;
    if (newAxis === 'ns' && existingIsEW) return true;
    return false;
  };

  let powerChanged = false;
  let waterChanged = false;
  let civicChanged = false;

  for (let idx = 0; idx < points.length; idx++) {
    const pt = points[idx];
    if (!inBounds(pt.x, pt.y, state.mapWidth, state.mapHeight)) continue;
    const tile = state.tiles[pt.y][pt.x];
    const prevPt = points[Math.max(0, idx - 1)];
    const nextPt = points[Math.min(points.length - 1, idx + 1)];
    const dragAxis: 'ns' | 'ew' =
      Math.abs(nextPt.x - prevPt.x) >= Math.abs(nextPt.y - prevPt.y) ? 'ew' : 'ns';

    if (tool === 'street' || tool === 'highway') {
      if (tile.building !== 'none' || tile.station !== 'none') {
        lastError = 'Terreno ocupado por edificação ou terminal.';
        continue;
      }
      if (tile.rail !== 'none' && !canCrossPerpendicular(pt.x, pt.y, 'rail', dragAxis)) {
        lastError = 'Estrada e ferrovia não podem se sobrepor — apenas cruzar perpendicularmente!';
        continue;
      }
      const chosenStyle = tool === 'street' ? variants.street : variants.highway;
      const roadMeta = ROAD_VARIANTS[chosenStyle];
      const bridgeMeta = BRIDGE_VARIANTS[variants.roadBridge];
      const isWater = tile.terrain === 'water';
      if (
        tile.road === tool &&
        tile.roadStyle === chosenStyle &&
        (!isWater || tile.bridgeStyle === variants.roadBridge)
      ) {
        continue;
      }
      const bridgeCost = isWater
        ? tile.isBridge && tile.bridgeStyle === variants.roadBridge
          ? 0
          : bridgeMeta.surcharge
        : 0;
      const cost = roadMeta.cost + bridgeCost;
      if (state.economy.treasury < cost) {
        lastError = 'Caixa público insuficiente! Emita títulos no Ministério da Fazenda.';
        break;
      }
      tile.road = tool;
      tile.roadStyle = chosenStyle;
      ensureCleanWayGrade(pt.x, pt.y);
      if (isWater) {
        tile.isBridge = true;
        tile.bridgeAxis = dragAxis;
        tile.bridgeStyle = variants.roadBridge;
      }
      if (tile.terrain === 'forest') tile.terrain = 'grass';
      state.economy.treasury -= cost;
      totalSpent += cost;
      builtCount += 1;
      spawnFloatingText(state, pt.x, pt.y, `-R$${cost}`, '#f87171');
    } else if (tool === 'tunnel') {
      if (tile.terrain === 'water' || tile.building !== 'none' || tile.station !== 'none') {
        lastError = 'Túneis devem ser perfurados em morros/terra firme livre.';
        continue;
      }
      const tMeta = TUNNEL_VARIANTS[variants.tunnel];
      if (tile.isTunnel && tile.tunnelStyle === variants.tunnel) continue;
      const cost = tMeta.cost;
      if (state.economy.treasury < cost) {
        lastError = 'Caixa público insuficiente para perfurar túnel!';
        break;
      }
      const isEndpoint = idx === 0 || idx === points.length - 1;
      tile.isTunnel = true;
      tile.tunnelMode = tMeta.mode;
      tile.tunnelStyle = variants.tunnel;
      if (tMeta.mode === 'rail') {
        tile.rail = 'rail';
        tile.electrified = tMeta.electrified;
        tile.railStyle = tMeta.electrified ? 'high_speed' : 'wood';
      } else {
        tile.road = 'highway';
        tile.roadStyle = variants.tunnel === 'road_concrete' ? 'concrete' : 'highway';
      }
      tile.tunnelPortalDir = isEndpoint ? (dragAxis === 'ew' ? (idx === 0 ? 1 : 3) : idx === 0 ? 0 : 2) : null;
      state.economy.treasury -= cost;
      totalSpent += cost;
      builtCount += 1;
      spawnFloatingText(state, pt.x, pt.y, `-R$${cost}`, '#fbbf24');
    } else if (tool === 'airport') {
      if (
        pt.x < 2 ||
        pt.y < 2 ||
        pt.x + 2 >= state.mapWidth - 2 ||
        pt.y + 1 >= state.mapHeight - 2
      ) {
        lastError = 'Aeroporto (3×2) precisa de espaço longe da borda.';
        continue;
      }
      let ok = true;
      for (let ox = 0; ox < 3 && ok; ox++) {
        for (let oy = 0; oy < 2 && ok; oy++) {
          const checkT = state.tiles[pt.y + oy][pt.x + ox];
          if (
            checkT.terrain === 'water' ||
            checkT.building !== 'none' ||
            checkT.station !== 'none' ||
            checkT.road !== 'none' ||
            checkT.rail !== 'none'
          ) {
            ok = false;
          }
        }
      }
      if (!ok) {
        lastError = 'Aeroporto precisa de área livre 3×2 (pista + torre + terminal)!';
        continue;
      }
      const cost = BUILD_COSTS.airport;
      if (state.economy.treasury < cost) {
        lastError = 'Caixa público insuficiente para Aeroporto!';
        break;
      }
      for (let ox = 0; ox < 3; ox++) {
        for (let oy = 0; oy < 2; oy++) {
          gradeTileFlat(state.tiles, state.heights, pt.x + ox, pt.y + oy);
          state.tiles[pt.y + oy][pt.x + ox].terrain = 'grass';
        }
      }
      terrainModified = true;
      const stId = nextEntityId(state, 'st');
      const nearCity = findNearestCity(state, pt.x + 1, pt.y, 10);
      state.tiles[pt.y][pt.x].airportPart = 'runway';
      state.tiles[pt.y][pt.x + 1].airportPart = 'runway';
      state.tiles[pt.y][pt.x + 2].airportPart = 'runway';
      state.tiles[pt.y][pt.x + 1].station = 'airport';
      state.tiles[pt.y][pt.x + 1].stationId = stId;
      state.tiles[pt.y + 1][pt.x].airportPart = 'tower';
      state.tiles[pt.y + 1][pt.x + 1].airportPart = 'terminal';

      const st: Station = {
        id: stId,
        name: nearCity ? `Aeroporto ${nearCity.name}` : `Aeroporto Regional #${state.stations.length + 1}`,
        type: 'airport',
        x: pt.x + 1,
        y: pt.y,
        cityId: nearCity ? nearCity.id : null,
        linkedIndustryIds: [],
        waiting: {
          passengers: nearCity ? 38 : 20,
          grains: 0,
          food: 0,
          ore: 0,
          steel: 0,
          goods: 0,
          timber: 0,
        },
        waitingDestinations: {},
        monthlyThroughput: 0,
      };
      state.stations.push(st);
      state.economy.treasury -= cost;
      totalSpent += cost;
      builtCount += 1;
      spawnFloatingText(state, pt.x + 1, pt.y, `Aeroporto!`, '#6366f1');
      addNews(state, `Novo Aeroporto Público inaugurado: ${st.name}!`, 'positive');
    } else if (tool === 'toll') {
      if (tile.road !== 'street' && tile.road !== 'highway') {
        lastError = 'Instale o pedágio sobre uma estrada ou rodovia existente.';
        continue;
      }
      if (tile.terrain === 'water' || tile.rail !== 'none') {
        lastError = 'Não é possível instalar pedágio sobre ponte ou cruzamento.';
        continue;
      }
      const cost = BUILD_COSTS.toll;
      if (state.economy.treasury < cost) {
        lastError = 'Caixa público insuficiente!';
        break;
      }
      tile.road = 'toll';
      state.economy.treasury -= cost;
      totalSpent += cost;
      builtCount += 1;
      spawnFloatingText(state, pt.x, pt.y, `-R$${cost}`, '#fbbf24');
    } else if (tool === 'rail') {
      if (tile.building !== 'none' || (tile.station !== 'none' && tile.station !== 'train_station')) {
        lastError = 'Terreno ocupado.';
        continue;
      }
      if (tile.road !== 'none' && !canCrossPerpendicular(pt.x, pt.y, 'road', dragAxis)) {
        lastError = 'Ferrovia e estrada não podem se sobrepor — apenas cruzar perpendicularmente!';
        continue;
      }
      const railMeta = RAIL_VARIANTS[variants.rail];
      const bridgeMeta = BRIDGE_VARIANTS[variants.railBridge];
      const isWater = tile.terrain === 'water';
      if (
        tile.rail === 'rail' &&
        tile.railStyle === variants.rail &&
        (!isWater || tile.bridgeStyle === variants.railBridge)
      ) {
        continue;
      }
      const bridgeCost = isWater
        ? tile.isBridge && tile.bridgeStyle === variants.railBridge
          ? 0
          : bridgeMeta.surcharge
        : 0;
      const cost = railMeta.cost + bridgeCost;
      if (state.economy.treasury < cost) {
        lastError = 'Caixa público insuficiente!';
        break;
      }
      tile.rail = 'rail';
      tile.railStyle = variants.rail;
      tile.electrified = railMeta.electrified;
      ensureCleanWayGrade(pt.x, pt.y);
      if (idx > 0 && idx % 5 === 0 && !isWater && tile.slopeMask === 0 && tile.road === 'none') {
        tile.hasSignal = true;
      }
      if (isWater) {
        tile.isBridge = true;
        tile.bridgeAxis = dragAxis;
        tile.bridgeStyle = variants.railBridge;
      }
      if (tile.terrain === 'forest') tile.terrain = 'grass';
      state.economy.treasury -= cost;
      totalSpent += cost;
      builtCount += 1;
      spawnFloatingText(state, pt.x, pt.y, `-R$${cost}`, '#f87171');
    } else if (tool === 'power_plant') {
      if (
        tile.terrain === 'water' ||
        tile.building !== 'none' ||
        tile.station !== 'none' ||
        tile.road !== 'none' ||
        tile.rail !== 'none'
      ) {
        lastError = 'Escolha um terreno livre para construir a Usina Geradora.';
        continue;
      }
      const kind: PowerPlantKind = variants.power_plant;
      const meta = POWER_PLANT_META[kind];
      const cost = meta.buildCost;
      if (state.economy.treasury < cost) {
        lastError = 'Caixa público insuficiente para Usina Geradora!';
        break;
      }
      if (tile.slopeMask !== 0) {
        gradeTileFlat(state.tiles, state.heights, pt.x, pt.y);
        terrainModified = true;
      }
      const id = nextEntityId(state, 'pp');
      tile.building = 'power_plant';
      tile.powerPlantId = id;
      tile.terrain = 'grass';
      state.powerPlants.push({
        id,
        name: `${meta.label} #${state.powerPlants.length + 1}`,
        kind,
        x: pt.x,
        y: pt.y,
        capacityMW: meta.capacityMW,
        monthlyCost: meta.monthlyCost,
        clean: meta.clean,
      });
      state.economy.treasury -= cost;
      totalSpent += cost;
      builtCount += 1;
      powerChanged = true;
      spawnFloatingText(state, pt.x, pt.y, `+${meta.capacityMW} MW`, '#facc15');
      addNews(state, `Nova geradora inaugurada: ${meta.label} (+${meta.capacityMW} MW).`, 'positive');
    } else if (tool === 'powerline') {
      if (tile.building !== 'none' || tile.station !== 'none') {
        lastError = 'Não é possível passar torre sobre edificações.';
        continue;
      }
      if (tile.powerline) continue;
      const cost = BUILD_COSTS.powerline;
      if (state.economy.treasury < cost) {
        lastError = 'Caixa público insuficiente!';
        break;
      }
      tile.powerline = true;
      state.economy.treasury -= cost;
      totalSpent += cost;
      builtCount += 1;
      powerChanged = true;
    } else if (tool === 'water_plant') {
      if (
        tile.terrain === 'water' ||
        tile.building !== 'none' ||
        tile.station !== 'none' ||
        tile.road !== 'none' ||
        tile.rail !== 'none'
      ) {
        lastError = 'Escolha um terreno livre para construir a Estação de Tratamento de Água (ETA).';
        continue;
      }
      const cost = BUILD_COSTS.water_plant;
      if (state.economy.treasury < cost) {
        lastError = 'Caixa público insuficiente para construir ETA!';
        break;
      }
      if (tile.slopeMask !== 0) {
        gradeTileFlat(state.tiles, state.heights, pt.x, pt.y);
        terrainModified = true;
      }
      // Check if within 3 tiles of river for higher fluvial capacity!
      let nearRiver = false;
      for (let dy = -3; dy <= 3 && !nearRiver; dy++) {
        for (let dx = -3; dx <= 3 && !nearRiver; dx++) {
          const rx = pt.x + dx;
          const ry = pt.y + dy;
          if (inBounds(rx, ry, state.mapWidth, state.mapHeight) && state.tiles[ry][rx].terrain === 'water') {
            nearRiver = true;
          }
        }
      }
      const capML = nearRiver ? 110 : 65;
      const id = nextEntityId(state, 'wp');
      tile.building = 'water_plant';
      tile.waterPlantId = id;
      tile.terrain = 'grass';
      state.waterPlants.push({
        id,
        name: nearRiver
          ? `ETA Fluvial #${state.waterPlants.length + 1}`
          : `Reservatório & Poço #${state.waterPlants.length + 1}`,
        x: pt.x,
        y: pt.y,
        capacityML: capML,
        nearRiver,
        monthlyCost: nearRiver ? 260 : 185,
      });
      state.economy.treasury -= cost;
      totalSpent += cost;
      builtCount += 1;
      waterChanged = true;
      spawnFloatingText(state, pt.x, pt.y, `+${capML} ML`, '#38bdf8');
      addNews(
        state,
        `Nova unidade hídrica inaugurada: ${nearRiver ? 'ETA Fluvial' : 'Reservatório'} (+${capML} ML/dia).`,
        'positive'
      );
    } else if (tool === 'water_pipe') {
      if (tile.terrain === 'water') {
        lastError = 'Passe a adutora por terra firme ao longo da margem.';
        continue;
      }
      if (tile.waterPipe) continue;
      const cost = BUILD_COSTS.water_pipe;
      if (state.economy.treasury < cost) {
        lastError = 'Caixa público insuficiente!';
        break;
      }
      tile.waterPipe = true;
      state.economy.treasury -= cost;
      totalSpent += cost;
      builtCount += 1;
      waterChanged = true;
    } else if (tool === 'river_port') {
      if (tile.terrain !== 'water' || tile.isBridge || tile.station !== 'none') {
        lastError = 'Construa o Porto Fluvial sobre a água do rio, encostado em uma margem!';
        continue;
      }
      const touchesLand =
        (pt.y > 0 && state.tiles[pt.y - 1][pt.x].terrain !== 'water') ||
        (pt.y < state.mapHeight - 1 && state.tiles[pt.y + 1][pt.x].terrain !== 'water') ||
        (pt.x > 0 && state.tiles[pt.y][pt.x - 1].terrain !== 'water') ||
        (pt.x < state.mapWidth - 1 && state.tiles[pt.y][pt.x + 1].terrain !== 'water');
      if (!touchesLand) {
        lastError = 'O Porto Fluvial precisa encostar na margem do rio!';
        continue;
      }
      const cost = BUILD_COSTS.river_port;
      if (state.economy.treasury < cost) {
        lastError = 'Caixa público insuficiente para Porto Fluvial!';
        break;
      }
      const stId = nextEntityId(state, 'st');
      const nearCity = findNearestCity(state, pt.x, pt.y, 8);
      tile.station = 'river_port';
      tile.stationId = stId;
      const st: Station = {
        id: stId,
        name: nearCity ? `Porto Fluvial ${nearCity.name}` : `Porto Fluvial #${state.stations.length + 1}`,
        type: 'river_port',
        x: pt.x,
        y: pt.y,
        cityId: nearCity ? nearCity.id : null,
        linkedIndustryIds: [],
        waiting: {
          passengers: nearCity ? 24 : 0,
          grains: 0,
          food: 0,
          ore: 0,
          steel: 0,
          goods: 0,
          timber: 0,
        },
        waitingDestinations: {},
        monthlyThroughput: 0,
      };
      linkStationIndustries(st, state.industries);
      state.stations.push(st);
      state.economy.treasury -= cost;
      totalSpent += cost;
      builtCount += 1;
      spawnFloatingText(state, pt.x, pt.y, `-R$${cost}`, '#06b6d4');
      addNews(state, `Novo Porto Fluvial inaugurado: ${st.name}!`, 'positive');
    } else if (
      tool === 'police' ||
      tool === 'fire_station' ||
      tool === 'ibama' ||
      tool === 'sewage_plant'
    ) {
      if (
        tile.terrain === 'water' ||
        tile.building !== 'none' ||
        tile.station !== 'none' ||
        tile.road !== 'none' ||
        tile.rail !== 'none'
      ) {
        lastError = 'Escolha um terreno livre para instalar o órgão público.';
        continue;
      }
      const meta = CIVIC_META[tool as CivicFacilityKind];
      if (state.economy.treasury < meta.cost) {
        lastError = `Caixa público insuficiente para ${meta.label}!`;
        break;
      }
      if (tile.slopeMask !== 0) {
        gradeTileFlat(state.tiles, state.heights, pt.x, pt.y);
        terrainModified = true;
      }
      const nearCity = findNearestCity(state, pt.x, pt.y, 7);
      const id = nextEntityId(state, 'civ');
      tile.building = 'civic';
      tile.civicFacilityId = id;
      tile.terrain = 'grass';
      state.civicFacilities.push({
        id,
        kind: tool as CivicFacilityKind,
        name: nearCity ? `${meta.short} ${nearCity.name}` : `${meta.label} #${state.civicFacilities.length + 1}`,
        x: pt.x,
        y: pt.y,
        radius: meta.radius,
        monthlyCost: meta.monthlyCost,
      });
      state.economy.treasury -= meta.cost;
      totalSpent += meta.cost;
      builtCount += 1;
      civicChanged = true;
      spawnFloatingText(state, pt.x, pt.y, meta.short, meta.color);
      addNews(state, `${meta.label} inaugurada${nearCity ? ` em ${nearCity.name}` : ''}!`, 'positive');
    } else if (
      tool === 'bus_terminal' ||
      tool === 'freight_terminal' ||
      tool === 'train_station'
    ) {
      if (tile.terrain === 'water' || tile.building !== 'none' || tile.station !== 'none') {
        lastError = 'Escolha um terreno livre (não sobre água ou prédio).';
        continue;
      }
      if (tool === 'train_station' && tile.road !== 'none') {
        lastError = 'Estação ferroviária não pode ficar sobre estrada.';
        continue;
      }
      if (tool !== 'train_station' && tile.rail !== 'none') {
        lastError = 'Terminal rodoviário não pode ficar sobre trilhos.';
        continue;
      }
      const stationStyle =
        tool === 'bus_terminal'
          ? variants.bus_terminal
          : tool === 'freight_terminal'
          ? variants.freight_terminal
          : variants.train_station;
      const cost =
        tool === 'bus_terminal'
          ? BUS_STATION_VARIANTS[variants.bus_terminal].cost
          : tool === 'freight_terminal'
          ? FREIGHT_STATION_VARIANTS[variants.freight_terminal].cost
          : TRAIN_STATION_VARIANTS[variants.train_station].cost;
      if (state.economy.treasury < cost) {
        lastError = 'Caixa público insuficiente!';
        break;
      }
      if (tile.slopeMask !== 0) {
        gradeTileFlat(state.tiles, state.heights, pt.x, pt.y);
        terrainModified = true;
      }
      const stId = nextEntityId(state, 'st');
      const nearCity = findNearestCity(state, pt.x, pt.y, 7);
      const labelPrefix =
        tool === 'bus_terminal'
          ? 'Rodoviária'
          : tool === 'freight_terminal'
          ? 'Terminal Carga'
          : 'Estação Ferroviária';

      tile.station = tool as Exclude<StationType, 'none'>;
      tile.stationId = stId;
      tile.stationStyle = stationStyle;
      tile.terrain = 'grass';
      if (tool === 'train_station') {
        tile.rail = 'rail';
        tile.electrified = variants.train_station !== 'wood';
        tile.railStyle = variants.train_station === 'modern' ? 'high_speed' : variants.train_station === 'wood' ? 'wood' : 'concrete';
      } else {
        tile.road = tile.road === 'none' ? 'street' : tile.road;
      }

      const st: Station = {
        id: stId,
        name: nearCity ? `${labelPrefix} ${nearCity.name}` : `${labelPrefix} #${state.stations.length + 1}`,
        type: tool,
        style: stationStyle,
        x: pt.x,
        y: pt.y,
        cityId: nearCity ? nearCity.id : null,
        linkedIndustryIds: [],
        waiting: {
          passengers: nearCity && tool !== 'freight_terminal' ? 18 : 0,
          grains: 0,
          food: 0,
          ore: 0,
          steel: 0,
          goods: 0,
          timber: 0,
        },
        waitingDestinations: {},
        monthlyThroughput: 0,
      };
      linkStationIndustries(st, state.industries);
      state.stations.push(st);
      state.economy.treasury -= cost;
      totalSpent += cost;
      builtCount += 1;
      spawnFloatingText(state, pt.x, pt.y, `-R$${cost}`, '#38bdf8');
      addNews(state, `Nova infraestrutura pública inaugurada: ${st.name}.`, 'positive');
    } else if (tool === 'subsidize_industry') {
      if (
        tile.terrain === 'water' ||
        tile.building !== 'none' ||
        tile.station !== 'none' ||
        tile.road !== 'none' ||
        tile.rail !== 'none'
      ) {
        lastError = 'Escolha um terreno livre para subsidiar nova indústria/comércio.';
        continue;
      }
      const cost = BUILD_COSTS.subsidize_industry;
      if (state.economy.treasury < cost) {
        lastError = 'Caixa público insuficiente para subsídio!';
        break;
      }
      if (tile.slopeMask !== 0) {
        gradeTileFlat(state.tiles, state.heights, pt.x, pt.y);
        terrainModified = true;
      }
      const nearCity = findNearestCity(state, pt.x, pt.y, 5);
      let indType: IndustryType = 'factory';
      if (nearCity) {
        indType = Math.random() < 0.55 ? 'market' : 'factory';
      } else if (tile.elevation >= 2) {
        indType = 'mine';
      } else if (tile.terrain === 'forest') {
        indType = 'lumber';
      } else {
        const pool: IndustryType[] = ['farm', 'mill', 'steelworks', 'factory'];
        indType = pool[state.industries.length % pool.length];
      }

      spawnIndustryAt(state, pt.x, pt.y, indType, nearCity?.id ?? null, true);
      state.economy.treasury -= cost;
      state.economy.activeBudget.subsidiesSpent += cost;
      totalSpent += cost;
      builtCount += 1;
      powerChanged = true;
      spawnFloatingText(state, pt.x, pt.y, `Subsídio -R$${cost}`, '#a855f7');
    } else if (tool === 'bulldoze') {
      if (
        tile.road === 'none' &&
        tile.rail === 'none' &&
        tile.station === 'none' &&
        !tile.powerline &&
        !tile.powerPlantId &&
        !tile.waterPipe &&
        !tile.waterPlantId &&
        !tile.civicFacilityId
      ) {
        continue;
      }
      // Protect External Border Gateway stations!
      const stObj = tile.stationId ? getStationById(state, tile.stationId) : null;
      if (stObj?.isExternalBorder || tile.building === 'border_customs') {
        lastError = 'A Fronteira Internacional não pode ser demolida.';
        continue;
      }
      const cost = BUILD_COSTS.bulldoze;
      if (state.economy.treasury < cost) {
        lastError = 'Caixa insuficiente.';
        break;
      }
      if (tile.stationId) {
        const stId = tile.stationId;
        state.stations = state.stations.filter((s) => s.id !== stId);
        tile.station = 'none';
        tile.stationId = null;
      }
      if (tile.powerPlantId) {
        const ppId = tile.powerPlantId;
        state.powerPlants = state.powerPlants.filter((p) => p.id !== ppId);
        tile.powerPlantId = null;
        tile.building = 'none';
        powerChanged = true;
      }
      if (tile.waterPlantId) {
        const wpId = tile.waterPlantId;
        state.waterPlants = state.waterPlants.filter((p) => p.id !== wpId);
        tile.waterPlantId = null;
        tile.building = 'none';
        waterChanged = true;
      }
      if (tile.civicFacilityId) {
        const cId = tile.civicFacilityId;
        state.civicFacilities = state.civicFacilities.filter((f) => f.id !== cId);
        tile.civicFacilityId = null;
        tile.building = 'none';
        civicChanged = true;
      }
      if (tile.powerline) powerChanged = true;
      if (tile.waterPipe) waterChanged = true;
      tile.road = 'none';
      tile.rail = 'none';
      tile.powerline = false;
      tile.waterPipe = false;
      tile.electrified = false;
      tile.hasSignal = false;
      tile.signalRed = false;
      tile.isBridge = false;
      tile.bridgeAxis = null;
      tile.isTunnel = false;
      tile.tunnelMode = 'none';
      tile.tunnelPortalDir = null;
      tile.airportPart = 'none';
      state.economy.treasury -= cost;
      totalSpent += cost;
      builtCount += 1;
      spawnFloatingText(state, pt.x, pt.y, `-R$${cost}`, '#f87171');
    }
  }

  if (builtCount > 0) {
    playSimSound(tool === 'bulldoze' ? 'demolish' : 'build', 0.22, 180);
    if (terrainModified) {
      recomputeSlopesFromHeights(state.tiles, state.heights);
    }
    enforceCleanWaySlopes(state.tiles, state.heights);
    if (powerChanged) {
      recomputePowerGrid(state);
    }
    if (waterChanged) {
      recomputeWaterGrid(state);
    }
    if (civicChanged) {
      recomputeCivicAndEnvironment(state);
    }
    for (const st of state.stations) {
      linkStationIndustries(st, state.industries);
    }
    revalidateAllRoutes(state);
    for (const c of state.companies) {
      c.aiCooldown = Math.min(c.aiCooldown, 1);
    }
    return { ok: true, spent: totalSpent };
  }

  return { ok: false, spent: 0, message: lastError };
}

export function spawnIndustryAt(
  state: GameState,
  x: number,
  y: number,
  type: IndustryType,
  cityId: string | null,
  subsidized: boolean,
  customName?: string
): Industry {
  const tile = state.tiles[y][x];
  const meta = INDUSTRY_META[type];
  const id = nextEntityId(state, 'ind');
  tile.building = 'industry';
  tile.industryId = id;
  if (tile.terrain === 'forest') tile.terrain = 'grass';

  const ind: Industry = {
    id,
    name: customName ?? `${meta.label} #${state.industries.length + 1}`,
    type,
    x,
    y,
    width: 1,
    height: 1,
    cityId,
    produces: meta.produces,
    consumes: meta.consumes,
    inputStock: meta.consumes ? 20 : 0,
    outputStock: meta.produces ? 24 : 0,
    maxStock: 120,
    productionRate: meta.rate,
    subsidized,
    powered: tile.powered,
    watered: tile.watered,
    ownerName: subsidized ? 'Parceria Público-Privada' : 'Iniciativa Privada',
    monthlyOutput: 0,
    health: 85,
  };
  state.industries.push(ind);

  // Link to any nearby existing stations
  for (const st of state.stations) {
    linkStationIndustries(st, state.industries);
  }
  addNews(
    state,
    `Nova unidade inaugurada: ${ind.name}${subsidized ? ' (com subsídio público)' : ''}.`,
    'positive'
  );
  return ind;
}

/**
 * Approves or denies a micro-business or private transport company funding request!
 */
export function resolveFundingRequest(
  state: GameState,
  requestId: string,
  approve: boolean
): { ok: boolean; message: string } {
  const idx = state.requests.findIndex((r) => r.id === requestId);
  if (idx === -1) return { ok: false, message: 'Solicitação expirada.' };
  const req = state.requests[idx];

  if (!approve) {
    state.requests.splice(idx, 1);
    if (req.kind === 'power_crisis') {
      state.economy.approval = clamp(state.economy.approval - 5, 10, 100);
      addNews(state, 'Racionamento de energia decretado; aprovação pública caiu.', 'negative');
      return { ok: true, message: 'Racionamento de energia adotado (-5% Aprovação).' };
    }
    if (req.kind === 'water_crisis') {
      state.economy.approval = clamp(state.economy.approval - 6, 10, 100);
      addNews(state, 'Rodízio de água decretado nas cidades; aprovação pública caiu.', 'negative');
      return { ok: true, message: 'Rodízio de água adotado (-6% Aprovação).' };
    }
    if (req.kind === 'infra_repair') {
      state.economy.approval = clamp(state.economy.approval - 3, 10, 100);
      return { ok: true, message: 'Obra adiada (-3% Aprovação).' };
    }
    if (req.kind === 'fire_crisis' || req.kind === 'crime_crisis' || req.kind === 'pollution_crisis') {
      state.economy.approval = clamp(state.economy.approval - 5, 10, 100);
      return { ok: true, message: 'Ação emergencial recusada (-5% Aprovação).' };
    }
    addNews(state, `Proposta recusada: ${req.title}.`, 'neutral');
    return { ok: true, message: 'Proposta recusada.' };
  }

  if (state.economy.treasury < req.amount) {
    return {
      ok: false,
      message: 'Caixa público insuficiente! Emita títulos públicos ou recuse o pedido.',
    };
  }

  state.economy.treasury -= req.amount;
  state.economy.activeBudget.subsidiesSpent += req.amount;
  state.requests.splice(idx, 1);

  if (req.kind === 'power_crisis') {
    state.activeCrises = state.activeCrises.filter((c) => c.kind !== 'power_outage');
    if (state.powerPlants[0]) {
      state.powerPlants[0].capacityMW += 55;
      spawnFloatingText(state, state.powerPlants[0].x, state.powerPlants[0].y, '+55 MW!', '#facc15');
    }
    recomputePowerGrid(state);
    state.economy.approval = clamp(state.economy.approval + 4, 0, 100);
    addNews(state, 'Crise energética resolvida! +55 MW instalados na rede elétrica.', 'positive');
    return { ok: true, message: 'Crise energética superada (+55 MW permanentes)!' };
  }

  if (req.kind === 'water_crisis') {
    state.activeCrises = state.activeCrises.filter((c) => c.kind !== 'water_drought');
    if (state.waterPlants[0]) {
      state.waterPlants[0].capacityML += 45;
      spawnFloatingText(state, state.waterPlants[0].x, state.waterPlants[0].y, '+45 ML!', '#38bdf8');
    }
    recomputeWaterGrid(state);
    state.economy.approval = clamp(state.economy.approval + 4, 0, 100);
    addNews(state, 'Crise hídrica resolvida! +45 ML/dia ampliados no tratamento de água.', 'positive');
    return { ok: true, message: 'Crise hídrica superada (+45 ML/dia permanentes)!' };
  }

  if (req.kind === 'infra_repair') {
    state.economy.approval = clamp(state.economy.approval + 4, 0, 100);
    addNews(state, 'Recapeamento viário concluído com sucesso! Aprovação em alta.', 'positive');
    return { ok: true, message: 'Corredores viários recapeados (+4% Aprovação)!' };
  }

  if (req.kind === 'tourism_fair') {
    state.activeCrises.push({
      id: nextEntityId(state, 'cr'),
      kind: 'tourism_boom',
      label: 'Boom Turístico Internacional (+65% turistas)',
      daysLeft: 90,
    });
    state.economy.approval = clamp(state.economy.approval + 3, 0, 100);
    addNews(state, 'Feira Internacional aberta! Fluxo de turistas na Fronteira disparou +65%!', 'positive');
    return { ok: true, message: 'Boom turístico internacional ativado por 90 dias!' };
  }

  if (req.kind === 'fire_crisis') {
    state.activeCrises = state.activeCrises.filter((c) => c.kind !== 'fire_alert');
    state.economy.approval = clamp(state.economy.approval + 4, 0, 100);
    addNews(state, 'Bombeiros e brigadas controlaram todos os focos de incêndio!', 'positive');
    return { ok: true, message: 'Incêndios controlados (+4% Aprovação)!' };
  }

  if (req.kind === 'crime_crisis') {
    state.activeCrises = state.activeCrises.filter((c) => c.kind !== 'crime_wave');
    recomputeCivicAndEnvironment(state);
    state.economy.approval = clamp(state.economy.approval + 4, 0, 100);
    addNews(state, 'Operação policial conteve a onda de criminalidade nas cidades e estradas!', 'positive');
    return { ok: true, message: 'Onda de crime contida (+4% Aprovação)!' };
  }

  if (req.kind === 'pollution_crisis') {
    state.activeCrises = state.activeCrises.filter((c) => c.kind !== 'pollution_alert');
    recomputeCivicAndEnvironment(state);
    state.economy.approval = clamp(state.economy.approval + 4, 0, 100);
    addNews(state, 'Ação emergencial do IBAMA e saneamento reduziu a poluição!', 'positive');
    return { ok: true, message: 'Alerta ambiental normalizado (+4% Aprovação)!' };
  }

  if (req.kind === 'efficiency_program') {
    state.efficiencyFactor = Math.max(0.75, state.efficiencyFactor * 0.88);
    recomputePowerGrid(state);
    recomputeWaterGrid(state);
    state.economy.approval = clamp(state.economy.approval + 3, 0, 100);
    addNews(state, 'Programa de Eficiência concluído: consumo de energia e água caiu 12%!', 'positive');
    return { ok: true, message: 'Consumo de energia e água reduzido em 12%!' };
  }

  if (req.kind === 'new_industry' && req.targetX !== undefined && req.targetY !== undefined && req.industryType) {
    const t = state.tiles[req.targetY][req.targetX];
    if (t.building === 'none' && t.terrain !== 'water') {
      spawnIndustryAt(
        state,
        req.targetX,
        req.targetY,
        req.industryType,
        req.cityId ?? null,
        true,
        `${INDUSTRY_META[req.industryType].label} (${req.applicantName})`
      );
      spawnFloatingText(state, req.targetX, req.targetY, `Nova Indústria!`, '#a855f7');
    }
    state.economy.approval = clamp(state.economy.approval + 2, 0, 100);
    return { ok: true, message: `Subsídio aprovado! Nova unidade construída no mapa.` };
  }

  if (req.companyId) {
    const comp = getCompanyById(state, req.companyId);
    if (comp && !comp.bankrupt) {
      comp.cash += req.amount;
      if (!req.isGrant) {
        comp.debt += Math.round(req.amount * 0.55); // Subsidized credit terms
      }
      comp.aiCooldown = 1; // React immediately!
      comp.statusNote = 'Aporte público recebido — expandindo operações!';
      addNews(
        state,
        `Aporte de R$ ${req.amount.toLocaleString('pt-BR')} aprovado para ${comp.name}!`,
        'positive'
      );
    }
  }
  state.economy.approval = clamp(state.economy.approval + 1, 0, 100);
  return { ok: true, message: `Aporte aprovado para ${req.applicantName}!` };
}

export function issuePublicBond(state: GameState, amount: number): void {
  state.economy.treasury += amount;
  state.economy.publicDebt += amount;
  playSimSound('cash', 0.24, 250);
  addNews(
    state,
    `Tesouro emitiu R$ ${amount.toLocaleString('pt-BR')} em títulos públicos (Selic ${state.monetary.interestRate.toFixed(1)}%).`,
    'neutral'
  );
}

export function repayPublicBond(state: GameState, amount: number): boolean {
  const actual = Math.min(amount, state.economy.publicDebt);
  if (actual <= 0 || state.economy.treasury < actual) return false;
  state.economy.treasury -= actual;
  state.economy.publicDebt -= actual;
  addNews(
    state,
    `Tesouro amortizou R$ ${actual.toLocaleString('pt-BR')} da dívida pública.`,
    'positive'
  );
  return true;
}

export function resolveElection(state: GameState, mode: 'continue' | 'sandbox'): void {
  const res = state.election.pendingResult;
  if (!res) return;
  if (res.won) {
    state.election.termNumber += 1;
    state.election.nextElectionYear = state.simYear + 4;
    state.economy.approval = clamp(state.economy.approval + 5, 0, 100);
    addNews(
      state,
      `Vitória Eleitoral (${res.votePct}% dos votos)! Início do ${state.election.termNumber}º Mandato.`,
      'positive'
    );
  } else if (mode === 'sandbox') {
    state.election.sandboxMode = true;
    addNews(state, 'Modo Sandbox Livre ativado — continue governando sem limite de mandato!', 'neutral');
  } else {
    // Political reform & coalition reset
    state.election.termNumber += 1;
    state.election.nextElectionYear = state.simYear + 4;
    state.economy.approval = 58;
    addNews(state, 'Novo pacto de coalizão firmado: governo retomado para novo mandato.', 'neutral');
  }
  state.election.pendingResult = null;
  state.speed = 1;
}

export function advanceHistoricalEra(state: GameState): void {
  const cur = getEraFromYear(state.simYear);
  const nextYears = [1980, 2000, 2015, 2026];
  const targetYear = nextYears[Math.min(cur, nextYears.length - 1)];
  if (state.simYear < targetYear) {
    state.simYear = targetYear;
  } else {
    state.simYear += 10;
  }
  const newEra = getEraFromYear(state.simYear);
  for (const v of state.vehicles) {
    v.era = newEra;
    v.modelName = ERA_VEHICLE_NAMES[v.kind][newEra];
    v.capacity = Math.round(VEHICLE_SPECS[v.kind].capacity * ERA_META[newEra].capBonus);
  }
  // Upgrade some city buildings to reflect new architectural era
  for (const city of state.cities) {
    expandCityBuildings(state, city);
    expandCityBuildings(state, city);
  }
  addNews(
    state,
    `Avanço Histórico → ${state.simYear} (${ERA_META[newEra].label}): frotas e arquitetura modernizadas!`,
    'positive'
  );
}

export function isTileConnectedHint(state: GameState, x: number, y: number): boolean {
  const t = state.tiles[y]?.[x];
  if (!t) return false;
  return tileHasRoad(t) || tileHasRail(t);
}
