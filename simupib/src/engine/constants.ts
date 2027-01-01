import {
  CargoType,
  CivicFacilityKind,
  EraId,
  IndustryType,
  PowerPlantKind,
  ToolId,
  VehicleKind,
} from './types';

export const MAP_SIZE = 44;
export const TILE_WIDTH = 128; // Official Simutrans pak128.Britain HD!
export const TILE_HEIGHT = 64;
export const ELEVATION_STEP = 16; // Smooth pak128.Britain half-height slopes!
export const STATION_CATCHMENT_RADIUS = 5;
export const POWER_CATCHMENT_RADIUS = 4;
export const WATER_CATCHMENT_RADIUS = 4;

export function getEraFromYear(year: number): EraId {
  if (year < 1980) return 0;
  if (year < 2000) return 1;
  if (year < 2015) return 2;
  return 3;
}

export const ERA_META: Record<
  EraId,
  { label: string; years: string; speedBonus: number; capBonus: number; spriteTag: string }
> = {
  0: { label: 'Era Clássica', years: '1960–1979', speedBonus: 0.9, capBonus: 0.85, spriteTag: '1960' },
  1: { label: 'Industrial', years: '1980–1999', speedBonus: 1.05, capBonus: 1.0, spriteTag: '1980' },
  2: { label: 'Globalização', years: '2000–2014', speedBonus: 1.22, capBonus: 1.2, spriteTag: '2000' },
  3: { label: 'Alta Velocidade', years: '2015+', speedBonus: 1.42, capBonus: 1.4, spriteTag: '2015' },
};

export const ERA_VEHICLE_NAMES: Record<VehicleKind, Record<EraId, string>> = {
  bus: {
    0: 'AEC Regent Clássico',
    1: 'Leyland Atlantean',
    2: 'Dennis Dart Urbano',
    3: 'Dennis Enviro400 HD',
  },
  truck: {
    0: 'Leyland Comet Carga',
    1: 'Leyland DAF 65',
    2: 'DAF LF Logístico',
    3: 'DAF CF Pesado',
  },
  passenger_train: {
    0: 'BR Class 37 + Mk1',
    1: 'InterCity 125 HST',
    2: 'Virgin Pendolino 390',
    3: 'High Speed Javelin 395',
  },
  freight_train: {
    0: 'BR Class 37 Carga',
    1: 'BR Class 47 Carga',
    2: 'Class 66 EWS Carga',
    3: 'Class 66 Expresso',
  },
  ferry: {
    0: 'Vapor Fluvial Clássico',
    1: 'Balsa Fluvial Regional',
    2: 'Catamarã Rápido',
    3: 'Ferry-Boat Expresso',
  },
  cargo_ship: {
    0: 'Barcaça Diesel 1960',
    1: 'Graneleiro Fluvial',
    2: 'Cargueiro Fluvial HD',
    3: 'Navio Logístico Moderno',
  },
  airplane: {
    0: 'Boeing 707 BOAC',
    1: 'Boeing 747-100 Jumbo',
    2: 'Supersônico Concorde',
    3: 'Airbus A320 Moderno',
  },
};

export const CIVIC_META: Record<
  CivicFacilityKind,
  { label: string; short: string; radius: number; cost: number; monthlyCost: number; color: string; description: string }
> = {
  police: {
    label: 'Delegacia de Polícia',
    short: 'Delegacia',
    radius: 8,
    cost: 9500,
    monthlyCost: 260,
    color: '#3b82f6',
    description: 'Reduz criminalidade urbana, protege cargas contra roubos e atrai turismo.',
  },
  fire_station: {
    label: 'Corpo de Bombeiros',
    short: 'Bombeiros',
    radius: 8,
    cost: 10500,
    monthlyCost: 280,
    color: '#ef4444',
    description: 'Protege cidades, indústrias e florestas contra incêndios e emergências.',
  },
  ibama: {
    label: 'Posto do IBAMA',
    short: 'IBAMA',
    radius: 9,
    cost: 11000,
    monthlyCost: 250,
    color: '#10b981',
    description: 'Fiscaliza poluidores (arrecada multas ambientais), reduz poluição e evita queimadas.',
  },
  sewage_plant: {
    label: 'ETE (Trat. de Esgoto)',
    short: 'ETE Esgoto',
    radius: 7,
    cost: 12500,
    monthlyCost: 230,
    color: '#a855f7',
    description: 'Trata esgoto urbano e industrial, reduzindo poluição e elevando saúde/bem-estar.',
  },
};

export const POWER_PLANT_META: Record<
  PowerPlantKind,
  { label: string; capacityMW: number; monthlyCost: number; clean: boolean }
> = {
  coal: { label: 'Usina Termelétrica', capacityMW: 120, monthlyCost: 420, clean: false },
  wind: { label: 'Parque Eólico', capacityMW: 65, monthlyCost: 190, clean: true },
  solar: { label: 'Usina Solar Fotovoltaica', capacityMW: 80, monthlyCost: 210, clean: true },
};

export const BUILD_COSTS: Record<Exclude<ToolId, 'inspect'>, number> = {
  street: 350,
  highway: 900,
  tunnel: 2800,
  toll: 2200,
  rail: 1100,
  bus_terminal: 3500,
  freight_terminal: 4500,
  train_station: 8500,
  river_port: 9500,
  airport: 26000,
  power_plant: 16000,
  powerline: 260,
  water_plant: 13500,
  water_pipe: 220,
  sewage_plant: CIVIC_META.sewage_plant.cost,
  police: CIVIC_META.police.cost,
  fire_station: CIVIC_META.fire_station.cost,
  ibama: CIVIC_META.ibama.cost,
  subsidize_industry: 14000,
  bulldoze: 150,
};

export const BRIDGE_SURCHARGE = 1400;

export const MONTHLY_MAINTENANCE = {
  street: 8,
  highway: 22,
  tunnel: 32,
  toll: 35,
  rail: 18,
  powerline: 4,
  water_pipe: 3,
  bus_terminal: 65,
  freight_terminal: 85,
  train_station: 160,
  river_port: 140,
  airport: 340,
  bridge: 25,
};

export const CARGO_META: Record<
  CargoType,
  { label: string; unit: string; basePrice: number; color: string; short: string }
> = {
  passengers: { label: 'Passageiros', unit: 'pass.', basePrice: 14, color: '#38bdf8', short: 'PAX' },
  grains: { label: 'Grãos', unit: 't', basePrice: 22, color: '#facc15', short: 'GRÃ' },
  food: { label: 'Alimentos', unit: 't', basePrice: 36, color: '#4ade80', short: 'ALI' },
  ore: { label: 'Minério', unit: 't', basePrice: 24, color: '#a8a29e', short: 'MIN' },
  steel: { label: 'Aço', unit: 't', basePrice: 44, color: '#94a3b8', short: 'AÇO' },
  goods: { label: 'Manufaturados', unit: 't', basePrice: 58, color: '#c084fc', short: 'MAN' },
  timber: { label: 'Madeira', unit: 't', basePrice: 20, color: '#d97706', short: 'MAD' },
};

export const INDUSTRY_META: Record<
  IndustryType,
  {
    label: string;
    produces: CargoType | null;
    consumes: CargoType | null;
    rate: number;
    width: number;
    height: number;
    color: string;
    accent: string;
    urbanOnly?: boolean;
  }
> = {
  farm: {
    label: 'Fazenda Agroindustrial',
    produces: 'grains',
    consumes: null,
    rate: 4.5,
    width: 2,
    height: 1,
    color: '#ca8a04',
    accent: '#84cc16',
  },
  mill: {
    label: 'Moinho & Alimentos',
    produces: 'food',
    consumes: 'grains',
    rate: 4.2,
    width: 2,
    height: 1,
    color: '#ea580c',
    accent: '#fde047',
  },
  mine: {
    label: 'Mineradora (2×2)',
    produces: 'ore',
    consumes: null,
    rate: 4.4,
    width: 2,
    height: 2,
    color: '#57534e',
    accent: '#f97316',
  },
  steelworks: {
    label: 'Siderúrgica (2×2)',
    produces: 'steel',
    consumes: 'ore',
    rate: 4.0,
    width: 2,
    height: 2,
    color: '#334155',
    accent: '#ef4444',
  },
  lumber: {
    label: 'Serraria Florestal (2×2)',
    produces: 'timber',
    consumes: null,
    rate: 4.0,
    width: 2,
    height: 2,
    color: '#78350f',
    accent: '#22c55e',
  },
  factory: {
    label: 'Montadora de Bens (2×2)',
    produces: 'goods',
    consumes: 'steel',
    rate: 3.8,
    width: 2,
    height: 2,
    color: '#4f46e5',
    accent: '#a855f7',
  },
  market: {
    label: 'Supermercado & Comércio',
    produces: null,
    consumes: 'food',
    rate: 5.0,
    width: 1,
    height: 1,
    color: '#0284c7',
    accent: '#38bdf8',
    urbanOnly: true,
  },
};

export const VEHICLE_SPECS: Record<
  VehicleKind,
  {
    label: string;
    mode: 'road' | 'rail' | 'water' | 'air';
    cost: number;
    capacity: number;
    baseSpeed: number;
    fuelPerTile: number;
    monthlyUpkeep: number;
    cars: number;
  }
> = {
  bus: {
    label: 'Ônibus Rodoviário',
    mode: 'road',
    cost: 6500,
    capacity: 36,
    baseSpeed: 2.3,
    fuelPerTile: 2.6,
    monthlyUpkeep: 340,
    cars: 1,
  },
  truck: {
    label: 'Caminhão de Carga',
    mode: 'road',
    cost: 7800,
    capacity: 28,
    baseSpeed: 1.95,
    fuelPerTile: 3.4,
    monthlyUpkeep: 410,
    cars: 1,
  },
  passenger_train: {
    label: 'Trem de Passageiros',
    mode: 'rail',
    cost: 22000,
    capacity: 110,
    baseSpeed: 3.3,
    fuelPerTile: 1.9,
    monthlyUpkeep: 780,
    cars: 4,
  },
  freight_train: {
    label: 'Trem Cargueiro',
    mode: 'rail',
    cost: 25000,
    capacity: 95,
    baseSpeed: 2.75,
    fuelPerTile: 2.3,
    monthlyUpkeep: 860,
    cars: 4,
  },
  ferry: {
    label: 'Balsa Fluvial',
    mode: 'water',
    cost: 15000,
    capacity: 85,
    baseSpeed: 1.55,
    fuelPerTile: 1.4,
    monthlyUpkeep: 460,
    cars: 1,
  },
  cargo_ship: {
    label: 'Navio Cargueiro',
    mode: 'water',
    cost: 19000,
    capacity: 120,
    baseSpeed: 1.35,
    fuelPerTile: 1.5,
    monthlyUpkeep: 520,
    cars: 1,
  },
  airplane: {
    label: 'Aeronave Comercial',
    mode: 'air',
    cost: 34000,
    capacity: 145,
    baseSpeed: 4.8,
    fuelPerTile: 4.2,
    monthlyUpkeep: 1100,
    cars: 1,
  },
};

export const CITY_NAMES = [
  'Nova Esperança',
  'Porto Verde',
  'Serra Dourada',
  'Vale do Sol',
  'Ribeirão Claro',
  'Monte Azul',
];

export const CITY_COLORS = ['#38bdf8', '#34d399', '#fbbf24', '#f472b6', '#a78bfa', '#fb923c'];

export const MONTH_NAMES = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
];

export const TOOL_LIST: Array<{
  id: ToolId;
  label: string;
  shortLabel: string;
  cost: number;
  hotkey: string;
  description: string;
  tab: 'transport' | 'civic' | 'both';
}> = [
  {
    id: 'inspect',
    label: 'Inspecionar',
    shortLabel: 'Inspec.',
    cost: 0,
    hotkey: '1',
    description: 'Clique em cidades, indústrias, usinas, órgãos públicos, fronteira ou veículos.',
    tab: 'both',
  },
  {
    id: 'street',
    label: 'Estrada Municipal',
    shortLabel: 'Estrada',
    cost: BUILD_COSTS.street,
    hotkey: '2',
    description: 'Vias urbanas e vicinais. Cria pontes sobre água e cancela em cruzamentos.',
    tab: 'transport',
  },
  {
    id: 'highway',
    label: 'Rodovia Expressa',
    shortLabel: 'Rodovia',
    cost: BUILD_COSTS.highway,
    hotkey: '3',
    description: 'Via asfáltica rápida de mão dupla (+45% velocidade).',
    tab: 'transport',
  },
  {
    id: 'tunnel',
    label: 'Túnel Rodoviário',
    shortLabel: 'Túnel',
    cost: BUILD_COSTS.tunnel,
    hotkey: 't',
    description: 'Arraste através de morros/colinas para perfurar túnel com portais de alvenaria!',
    tab: 'transport',
  },
  {
    id: 'toll',
    label: 'Praça de Pedágio',
    shortLabel: 'Pedágio',
    cost: BUILD_COSTS.toll,
    hotkey: '4',
    description: 'Instale sobre uma estrada para arrecadar tarifa por veículo.',
    tab: 'transport',
  },
  {
    id: 'bus_terminal',
    label: 'Terminal Rodoviário',
    shortLabel: 'Rodoviária',
    cost: BUILD_COSTS.bus_terminal,
    hotkey: '5',
    description: 'Abrigo de passageiros na via para ônibus privados.',
    tab: 'transport',
  },
  {
    id: 'freight_terminal',
    label: 'Terminal de Carga',
    shortLabel: 'T. Carga',
    cost: BUILD_COSTS.freight_terminal,
    hotkey: '6',
    description: 'Pátio de carga fechado para caminhões (conecte pela entrada lateral).',
    tab: 'transport',
  },
  {
    id: 'rail',
    label: 'Ferrovia (Trilhos)',
    shortLabel: 'Ferrovia',
    cost: BUILD_COSTS.rail,
    hotkey: '7',
    description: 'Trilhos com catenária, sinais automáticos e pontes metálicas.',
    tab: 'transport',
  },
  {
    id: 'train_station',
    label: 'Estação Ferroviária',
    shortLabel: 'Est. Trem',
    cost: BUILD_COSTS.train_station,
    hotkey: '8',
    description: 'Plataforma ferroviária passante aberta (passageiros + cargas).',
    tab: 'transport',
  },
  {
    id: 'river_port',
    label: 'Porto Fluvial',
    shortLabel: 'Porto',
    cost: BUILD_COSTS.river_port,
    hotkey: '9',
    description: 'Construa sobre o rio (junto à margem) para ativar balsas e navios cargueiros!',
    tab: 'transport',
  },
  {
    id: 'airport',
    label: 'Aeroporto Público',
    shortLabel: 'Aeroporto',
    cost: BUILD_COSTS.airport,
    hotkey: 'v',
    description: 'Constrói pista, torre e terminal (3×1) para voos comerciais e turismo aéreo!',
    tab: 'transport',
  },
  {
    id: 'power_plant',
    label: 'Usina Geradora',
    shortLabel: 'Usina MW',
    cost: BUILD_COSTS.power_plant,
    hotkey: 'q',
    description: 'Constrói geradora de energia (Eólica em colinas, Solar na Era 2000+, Termelétrica).',
    tab: 'civic',
  },
  {
    id: 'powerline',
    label: 'Linha Elétrica',
    shortLabel: 'Rede Elét.',
    cost: BUILD_COSTS.powerline,
    hotkey: 'p',
    description: 'Arraste torres de alta tensão das usinas até cidades, indústrias e ferrovias.',
    tab: 'civic',
  },
  {
    id: 'water_plant',
    label: 'Estação Trat. Água (ETA)',
    shortLabel: 'ETA Água',
    cost: BUILD_COSTS.water_plant,
    hotkey: 'u',
    description: 'Captação e tratamento de água (110 ML perto do rio; 65 ML em poço).',
    tab: 'civic',
  },
  {
    id: 'water_pipe',
    label: 'Adutora / Rede de Água',
    shortLabel: 'Rede Água',
    cost: BUILD_COSTS.water_pipe,
    hotkey: 'g',
    description: 'Arraste tubulações de água tratada das ETAs até cidades e indústrias.',
    tab: 'civic',
  },
  {
    id: 'sewage_plant',
    label: 'ETE (Trat. de Esgoto)',
    shortLabel: 'ETE Esgoto',
    cost: BUILD_COSTS.sewage_plant,
    hotkey: 'e',
    description: CIVIC_META.sewage_plant.description,
    tab: 'civic',
  },
  {
    id: 'police',
    label: 'Delegacia de Polícia',
    shortLabel: 'Delegacia',
    cost: BUILD_COSTS.police,
    hotkey: 'l',
    description: CIVIC_META.police.description,
    tab: 'civic',
  },
  {
    id: 'fire_station',
    label: 'Corpo de Bombeiros',
    shortLabel: 'Bombeiros',
    cost: BUILD_COSTS.fire_station,
    hotkey: 'b',
    description: CIVIC_META.fire_station.description,
    tab: 'civic',
  },
  {
    id: 'ibama',
    label: 'Posto do IBAMA',
    shortLabel: 'IBAMA',
    cost: BUILD_COSTS.ibama,
    hotkey: 'm',
    description: CIVIC_META.ibama.description,
    tab: 'civic',
  },
  {
    id: 'subsidize_industry',
    label: 'Subsidiar Indústria',
    shortLabel: 'Subsídio',
    cost: BUILD_COSTS.subsidize_industry,
    hotkey: 'i',
    description: 'Incentivo público direto para atrair nova indústria ou comércio.',
    tab: 'civic',
  },
  {
    id: 'bulldoze',
    label: 'Demolir Infra',
    shortLabel: 'Demolir',
    cost: BUILD_COSTS.bulldoze,
    hotkey: '0',
    description: 'Remove estradas, trilhos, portos, linhas elétricas ou órgãos públicos.',
    tab: 'both',
  },
];
