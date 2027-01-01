export type TerrainType = 'water' | 'grass' | 'forest' | 'hill';

export type ClimateKind = 'shore' | 'grass' | 'meadow' | 'highland' | 'rock';

export type EraId = 0 | 1 | 2 | 3; // 0: 1960s, 1: 1980s, 2: 2000s, 3: 2015+

export type RoadType = 'none' | 'street' | 'highway' | 'toll';
export type RailType = 'none' | 'rail';

export type StationType =
  | 'none'
  | 'bus_terminal'
  | 'freight_terminal'
  | 'train_station'
  | 'river_port'
  | 'airport';

export type CivicFacilityKind = 'police' | 'fire_station' | 'ibama' | 'sewage_plant';

export type CargoType = 'passengers' | 'grains' | 'food' | 'ore' | 'steel' | 'goods' | 'timber';

export type IndustryType =
  | 'farm'
  | 'mill'
  | 'mine'
  | 'steelworks'
  | 'factory'
  | 'lumber'
  | 'market';

export type PowerPlantKind = 'coal' | 'gas' | 'wind' | 'solar';

export type RoadStyleId = 'dirt' | 'cobble' | 'city_road' | 'highway' | 'concrete';
export type RailStyleId = 'wood' | 'concrete' | 'high_speed';
export type BridgeStyleId =
  | 'road_wood'
  | 'road_brick'
  | 'road_concrete'
  | 'road_truss'
  | 'rail_brick'
  | 'rail_steel'
  | 'rail_hs';
export type TunnelStyleId =
  | 'road_stone'
  | 'road_brick'
  | 'road_concrete'
  | 'rail_stone'
  | 'rail_concrete';
export type BusStationStyleId = 'old' | 'standard' | 'modern';
export type FreightStationStyleId = 'small' | 'standard' | 'large';
export type TrainStationStyleId = 'wood' | 'classic' | 'modern';
export type StationStyleId = BusStationStyleId | FreightStationStyleId | TrainStationStyleId;

export interface BuildVariantSelection {
  street: 'dirt' | 'cobble' | 'city_road';
  highway: 'highway' | 'concrete';
  roadBridge: 'road_wood' | 'road_brick' | 'road_concrete' | 'road_truss';
  rail: 'wood' | 'concrete' | 'high_speed';
  railBridge: 'rail_brick' | 'rail_steel' | 'rail_hs';
  tunnel: TunnelStyleId;
  bus_terminal: BusStationStyleId;
  freight_terminal: FreightStationStyleId;
  train_station: TrainStationStyleId;
  power_plant: PowerPlantKind;
}

export interface MapConfig {
  mapSize: 40 | 52 | 68 | 84;
  cityCount: number;
  industryDensity: 'low' | 'medium' | 'high';
  terrainRelief: 'flat' | 'hills' | 'mountainous';
  startYear: number;
  startingTreasury: number;
  sandboxMode: boolean;
  seed?: number;
}

export type BuildingKind =
  | 'none'
  | 'town_hall'
  | 'house'
  | 'apartment'
  | 'shop'
  | 'office'
  | 'industry'
  | 'power_plant'
  | 'water_plant'
  | 'civic'
  | 'border_customs';

export interface Tile {
  x: number;
  y: number;
  elevation: number;
  slopeMask: number;
  climate: ClimateKind;
  terrain: TerrainType;
  treeSeed: number;
  road: RoadType;
  roadStyle?: RoadStyleId;
  rail: RailType;
  railStyle?: RailStyleId;
  powerline: boolean;
  powered: boolean;
  waterPipe: boolean; // water distribution pipeline
  watered: boolean; // supplied with treated water via BFS
  electrified: boolean;
  hasSignal: boolean;
  signalRed: boolean;
  isBridge: boolean;
  bridgeAxis: 'ns' | 'ew' | null;
  bridgeStyle?: BridgeStyleId;
  isTunnel: boolean; // underground road/rail bore inside hill
  tunnelMode: 'none' | 'road' | 'rail';
  tunnelPortalDir: number | null; // 0..3 hillside portal entrance
  tunnelStyle?: TunnelStyleId;
  airportPart: 'none' | 'runway' | 'terminal' | 'tower';
  station: StationType;
  stationId: string | null;
  stationStyle?: StationStyleId;
  building: BuildingKind;
  buildingLevel: number;
  buildingVariant: number;
  cityId: string | null;
  industryId: string | null;
  industrySubX: number; // multi-tile factory sub-tile X (0..w-1)
  industrySubY: number; // multi-tile factory sub-tile Y (0..h-1)
  powerPlantId: string | null;
  waterPlantId: string | null;
  civicFacilityId: string | null;
  trafficLoad: number;
  landValue: number;
  pollution: number; // 0..100 live spatial pollution
  safetyScore: number; // 0..100 civic safety coverage
}

export interface CivicFacility {
  id: string;
  kind: CivicFacilityKind;
  name: string;
  x: number;
  y: number;
  radius: number;
  monthlyCost: number;
}

export interface EnvironmentState {
  avgPollution: number; // 0..100
  avgCrime: number; // 0..100
  sewageCoveragePct: number; // 0..100
  safetyCoveragePct: number; // 0..100
  ibamaCoveragePct: number; // 0..100
}

export interface ElectionResult {
  year: number;
  termNumber: number;
  votePct: number;
  won: boolean;
  economyScore: number;
  servicesScore: number;
  safetyScore: number;
  environmentScore: number;
}

export interface ElectionState {
  termNumber: number;
  nextElectionYear: number;
  projectedVotePct: number;
  pendingResult: ElectionResult | null;
  sandboxMode: boolean;
}

export interface PowerPlant {
  id: string;
  name: string;
  kind: PowerPlantKind;
  x: number;
  y: number;
  capacityMW: number;
  monthlyCost: number;
  clean: boolean;
}

export interface PowerGridState {
  totalCapacityMW: number;
  totalDemandMW: number;
  coveragePct: number;
  blackoutRisk: boolean;
}

export interface WaterPlant {
  id: string;
  name: string;
  x: number;
  y: number;
  capacityML: number; // Megaliters/day treated water
  nearRiver: boolean;
  monthlyCost: number;
}

export interface WaterGridState {
  totalCapacityML: number;
  totalDemandML: number;
  coveragePct: number;
  shortageRisk: boolean;
}

export interface ActiveCrisis {
  id: string;
  kind: 'power_outage' | 'water_drought' | 'tourism_boom' | 'crime_wave' | 'fire_alert' | 'pollution_alert';
  label: string;
  daysLeft: number;
}

export interface ExternalTradeState {
  gatewayX: number;
  gatewayY: number;
  roadStationId: string;
  freightStationId: string;
  railStationId: string;
  monthlyExportsValue: number;
  monthlyImportsValue: number;
  lastMonthExports: number;
  lastMonthImports: number;
  tradeBalance: number; // exports - imports
  monthlyTourists: number;
  lastMonthTourists: number;
  monthlyNetImmigration: number;
}

export interface City {
  id: string;
  name: string;
  centerX: number;
  centerY: number;
  population: number;
  happiness: number; // 0..100
  jobs: number;
  unemployment: number; // 0..1
  foodSupplied: number;
  goodsSupplied: number;
  powered: boolean;
  watered: boolean;
  sewageTreated: boolean;
  policeCovered: boolean;
  fireCovered: boolean;
  ibamaCovered: boolean;
  crimeRate: number; // 0..100
  pollution: number; // 0..100
  migrationNet: number;
  growthProgress: number;
  color: string;
}

export interface Industry {
  id: string;
  name: string;
  type: IndustryType;
  x: number;
  y: number;
  width: number; // multi-tile footprint width (1 or 2)
  height: number; // multi-tile footprint height (1 or 2)
  cityId: string | null;
  produces: CargoType | null;
  consumes: CargoType | null;
  inputStock: number;
  outputStock: number;
  maxStock: number;
  productionRate: number;
  subsidized: boolean;
  powered: boolean;
  watered: boolean;
  ownerName: string;
  monthlyOutput: number;
  health: number;
}

export interface Station {
  id: string;
  name: string;
  type: Exclude<StationType, 'none'>;
  style?: StationStyleId;
  x: number;
  y: number;
  cityId: string | null;
  isExternalBorder?: boolean;
  linkedIndustryIds: string[];
  waiting: Record<CargoType, number>;
  waitingDestinations: Partial<Record<string, number>>;
  monthlyThroughput: number;
}

export type VehicleKind =
  | 'bus'
  | 'truck'
  | 'passenger_train'
  | 'freight_train'
  | 'ferry'
  | 'cargo_ship'
  | 'airplane';

export interface Route {
  id: string;
  companyId: string;
  name: string;
  mode: 'road' | 'rail' | 'water' | 'air';
  cargo: CargoType;
  fromStationId: string;
  toStationId: string;
  path: Array<{ x: number; y: number }>;
  monthlyRevenue: number;
  monthlyCost: number;
  monthlyVolume: number;
  lossStreak: number;
  active: boolean;
}

export interface Vehicle {
  id: string;
  companyId: string;
  routeId: string;
  kind: VehicleKind;
  era: EraId;
  modelName: string;
  cargo: CargoType;
  capacity: number;
  load: number;
  pathIndex: number;
  direction: 1 | -1;
  progress: number;
  x: number;
  y: number;
  altitude: number; // 0 for ground/water, >0 for flying airplanes!
  facingX: number;
  facingY: number;
  speed: number;
  ageMonths: number;
  totalProfit: number;
  waitTimer: number;
  cars: number;
}

export interface CityCar {
  id: string;
  x: number;
  y: number;
  path: Array<{ x: number; y: number }>;
  pathIndex: number;
  progress: number;
  facingX: number;
  facingY: number;
  speed: number;
  variant: number; // 0..5 pak128.Britain city cars
  cityId: string;
}

export interface DayCycleState {
  timeOfDay: number; // 0..24 hours (12 = noon, 0 = midnight)
  mode: 'auto' | 'day' | 'night';
}

export type CompanySpecialty = 'bus' | 'truck' | 'rail' | 'water' | 'air' | 'mixed';

export interface Company {
  id: string;
  name: string;
  specialty: CompanySpecialty;
  color: string;
  accentColor: string;
  cash: number;
  debt: number;
  monthlyRevenue: number;
  monthlyExpense: number;
  lastMonthProfit: number;
  reputation: number;
  isMicro: boolean;
  foundedMonth: number;
  bankrupt: boolean;
  aiCooldown: number;
  statusNote: string;
}

export interface FiscalPolicy {
  icmsCargoTax: number;
  issPassengerTax: number;
  fuelTax: number;
  fleetTax: number;
  iptuPropertyTax: number;
  importTariff: number; // 0..45% customs tariff on external imports
  industrySubsidyRate: number;
}

export interface MonetaryPolicy {
  interestRate: number;
}

export interface TrafficLaws {
  speedLimit: 60 | 80 | 110;
  urbanTruckBan: boolean;
  fareCapEnabled: boolean;
  fareCapAmount: number;
  tollFee: number;
  greenRailIncentive: boolean;
  policeBudgetLevel: 1 | 2 | 3; // 1=Básico, 2=Padrão, 3=Reforçado
  ibamaRigor: 'low' | 'medium' | 'high';
}

export type RequestKind =
  | 'power_crisis'
  | 'water_crisis'
  | 'fire_crisis'
  | 'crime_crisis'
  | 'pollution_crisis'
  | 'infra_repair'
  | 'tourism_fair'
  | 'efficiency_program'
  | 'fleet_expansion'
  | 'bailout'
  | 'new_industry';

export interface FundingRequest {
  id: string;
  kind: RequestKind;
  severity: 'crisis' | 'opportunity' | 'request';
  title: string;
  applicantName: string;
  companyId?: string;
  cityId?: string;
  targetX?: number;
  targetY?: number;
  industryType?: IndustryType;
  amount: number;
  subsidizedRate: number;
  isGrant: boolean;
  description: string;
  expectedImpact: string;
  rejectImpact?: string;
  approveLabel?: string;
  rejectLabel?: string;
  expiresInDays: number;
  createdAtMonth: number;
}

export interface FloatingText {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface NewsItem {
  id: number;
  monthLabel: string;
  text: string;
  tone: 'positive' | 'negative' | 'neutral' | 'alert';
}

export interface MacroHistoryPoint {
  monthIndex: number;
  label: string;
  gdp: number;
  inflation: number;
  treasury: number;
  population: number;
  approval: number;
}

export interface PublicBudget {
  icmsRevenue: number;
  issRevenue: number;
  fuelTaxRevenue: number;
  fleetTaxRevenue: number;
  iptuRevenue: number;
  tollRevenue: number;
  tariffRevenue: number;
  envFinesRevenue: number;
  infraMaintenance: number;
  powerMaintenance: number;
  waterMaintenance: number;
  civicMaintenance: number;
  debtInterest: number;
  subsidiesSpent: number;
}

export interface MacroEconomy {
  treasury: number;
  publicDebt: number;
  gdp: number;
  gdpGrowth: number;
  inflation: number;
  unemployment: number;
  approval: number;
  totalPopulation: number;
  totalVehicles: number;
  totalCargoDeliveredMonth: number;
  totalPassengersMonth: number;
  activeBudget: PublicBudget;
  lastMonthBudget: PublicBudget;
  history: MacroHistoryPoint[];
}

export type ToolId =
  | 'inspect'
  | 'street'
  | 'highway'
  | 'tunnel'
  | 'toll'
  | 'rail'
  | 'bus_terminal'
  | 'freight_terminal'
  | 'train_station'
  | 'river_port'
  | 'airport'
  | 'power_plant'
  | 'powerline'
  | 'water_plant'
  | 'water_pipe'
  | 'sewage_plant'
  | 'police'
  | 'fire_station'
  | 'ibama'
  | 'subsidize_industry'
  | 'bulldoze';

export type OverlayMode =
  | 'none'
  | 'traffic'
  | 'land_value'
  | 'logistics'
  | 'power'
  | 'water'
  | 'pollution'
  | 'civic';

export type SelectionTarget =
  | { kind: 'tile'; x: number; y: number }
  | { kind: 'city'; id: string }
  | { kind: 'industry'; id: string }
  | { kind: 'station'; id: string }
  | { kind: 'vehicle'; id: string }
  | { kind: 'power_plant'; id: string }
  | { kind: 'water_plant'; id: string }
  | { kind: 'civic'; id: string }
  | { kind: 'border' }
  | null;

export interface GameState {
  mapWidth: number;
  mapHeight: number;
  heights: number[][];
  tiles: Tile[][];
  cities: City[];
  industries: Industry[];
  powerPlants: PowerPlant[];
  power: PowerGridState;
  waterPlants: WaterPlant[];
  water: WaterGridState;
  civicFacilities: CivicFacility[];
  environment: EnvironmentState;
  election: ElectionState;
  activeCrises: ActiveCrisis[];
  efficiencyFactor: number;
  nextEventDay: number;
  lastEventKind: RequestKind | null;
  external: ExternalTradeState;
  stations: Station[];
  companies: Company[];
  routes: Route[];
  vehicles: Vehicle[];
  cityCars: CityCar[];
  dayCycle: DayCycleState;
  fiscal: FiscalPolicy;
  monetary: MonetaryPolicy;
  laws: TrafficLaws;
  economy: MacroEconomy;
  requests: FundingRequest[];
  floatingTexts: FloatingText[];
  news: NewsItem[];
  simDay: number;
  simMonth: number;
  simYear: number;
  dayProgress: number;
  speed: 0 | 1 | 2 | 4;
  seed: number;
  nextId: number;
}
