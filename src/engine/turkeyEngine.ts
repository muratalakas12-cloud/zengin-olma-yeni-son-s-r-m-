import { cities as rawTurkeyCities } from 'turkey-map-react/data';
type CityType = (typeof rawTurkeyCities)[number];
type Region = NonNullable<CityType['region']>;
import {
  GameState,
  OwnedTurkeyCity,
  TURKEY_BOT_COMMISSION_RATE,
  TURKEY_BOT_DAILY_BASE_COST,
  TURKEY_BOT_DAILY_PER_CITY_COST,
  TURKEY_BOT_HIRE_COST,
  TURKEY_BOT_MAX_UPGRADES_PER_DAY,
  TURKEY_BOT_UNLOCK_CITY_COUNT,
  TURKEY_UNLOCK_DAY,
  TurkeyAssistantBotState,
  TurkeyBotActionEntry,
  TurkeyBotBudgetRatio,
  TurkeyBotDailyReport,
  TurkeyBotStrategy,
  TurkeyCityInvestments,
  TurkeyEconomicShock,
  TurkeyInvestmentType,
  TurkeyRoadConnection,
  TurkeyState,
  TurkeyTransportMode,
} from '../types/game';
import { formatTL, roundCurrency } from '../utils/format';

export type TurkeyBannerKind = 'istanbul' | 'ankara' | 'izmir' | 'coast' | 'anatolia';

export type TurkeyLandmarkKind =
  | 'kiz_kulesi'
  | 'anitkabir'
  | 'saat_kulesi'
  | 'bodrum'
  | 'camii'
  | 'kale'
  | 'surlar'
  | 'dag_gol';

export interface TurkeyCityMeta {
  id: string;
  plateNumber: number;
  name: string;
  path: string;
  region: Region;
  centroid: { x: number; y: number };
  neighbors: string[];
  population: number;
  tier: 1 | 2 | 3 | 4;
  purchasePrice: number;
  description: string;
  bannerKind: TurkeyBannerKind;
  landmarkKind?: TurkeyLandmarkKind;
  featuredOnMap: boolean;
  hasSeaCoast: boolean;
}

// Türkiye'nin denize kıyısı olan 28 ili (Karadeniz, Marmara, Ege, Akdeniz)
export const SEA_COAST_CITY_IDS = new Set<string>([
  'adana',
  'antalya',
  'artvin',
  'aydin',
  'balikesir',
  'bartin',
  'bursa',
  'canakkale',
  'duzce',
  'edirne',
  'giresun',
  'hatay',
  'istanbul',
  'izmir',
  'kastamonu',
  'kirklareli',
  'kocaeli',
  'mersin',
  'mugla',
  'ordu',
  'rize',
  'sakarya',
  'samsun',
  'sinop',
  'tekirdag',
  'trabzon',
  'yalova',
  'zonguldak',
]);

export interface TurkeyInvestmentCatalogItem {
  type: TurkeyInvestmentType;
  emoji: string;
  name: string;
  effectLabel: string;
  minCityLevel: number;
  maxPerCity: number;
  devPoints: number;
  costFactor: number;
  hourlyIncomeFactor: number;
  efficiencyBonusPct: number;
}

export const TURKEY_INVESTMENT_CATALOG: TurkeyInvestmentCatalogItem[] = [
  {
    type: 'house',
    emoji: '🏠',
    name: 'Ev',
    effectLabel: 'Kira geliri sağlar',
    minCityLevel: 1,
    maxPerCity: 5,
    devPoints: 12,
    costFactor: 0.16,
    hourlyIncomeFactor: 0.005,
    efficiencyBonusPct: 0,
  },
  {
    type: 'factory',
    emoji: '🏭',
    name: 'Fabrika',
    effectLabel: 'Üretim geliri sağlar',
    minCityLevel: 1,
    maxPerCity: 5,
    devPoints: 18,
    costFactor: 0.28,
    hourlyIncomeFactor: 0.011,
    efficiencyBonusPct: 0,
  },
  {
    type: 'school',
    emoji: '🏫',
    name: 'Okul',
    effectLabel: 'Şehrin gelişimini artırır (+%5 verim)',
    minCityLevel: 1,
    maxPerCity: 4,
    devPoints: 35,
    costFactor: 0.2,
    hourlyIncomeFactor: 0.0025,
    efficiencyBonusPct: 5,
  },
  {
    type: 'road',
    emoji: '🛣️',
    name: 'Yol',
    effectLabel: 'Ulaşımı ve verimliliği artırır (+%12 verim)',
    minCityLevel: 1,
    maxPerCity: 4,
    devPoints: 20,
    costFactor: 0.22,
    hourlyIncomeFactor: 0,
    efficiencyBonusPct: 12,
  },
  {
    type: 'hospital',
    emoji: '🏥',
    name: 'Hastane',
    effectLabel: 'Gelişimi hızlandırır (+%9 verim)',
    minCityLevel: 2,
    maxPerCity: 4,
    devPoints: 45,
    costFactor: 0.34,
    hourlyIncomeFactor: 0.004,
    efficiencyBonusPct: 9,
  },
  {
    type: 'mall',
    emoji: '🏬',
    name: 'AVM',
    effectLabel: 'Yüksek ticaret geliri sağlar',
    minCityLevel: 3,
    maxPerCity: 4,
    devPoints: 28,
    costFactor: 0.52,
    hourlyIncomeFactor: 0.022,
    efficiencyBonusPct: 0,
  },
];

export const CITY_LEVEL_THRESHOLDS = [0, 40, 95, 170, 270];
export const CITY_LEVEL_INCOME_MULTIPLIERS = [1, 1.25, 1.55, 1.95, 2.45];
export const ROAD_NEIGHBOR_BONUS_PCT = 15;
export const AIR_ROUTE_BONUS_PCT = 22;
export const SEA_ROUTE_BONUS_PCT = 20;
export const MAX_TURKEY_REALTIME_ACCRUAL_HOURS = 8;

const CUSTOM_CITY_OVERRIDES: Record<
  string,
  {
    price?: number;
    tier?: 1 | 2 | 3 | 4;
    description?: string;
    bannerKind?: TurkeyBannerKind;
    landmarkKind?: TurkeyLandmarkKind;
    featuredOnMap?: boolean;
  }
> = {
  istanbul: {
    price: 19500000,
    tier: 4,
    description: 'Boğaz ticareti ve finansın kalbi; en yüksek kira ve AVM getirisi sunar.',
    bannerKind: 'istanbul',
    landmarkKind: 'kiz_kulesi',
    featuredOnMap: true,
  },
  ankara: {
    price: 12500000,
    tier: 4,
    description: 'Başkent Ankara, büyük kamu ve sanayi yatırımları için güçlü fırsatlar sunuyor.',
    bannerKind: 'ankara',
    landmarkKind: 'anitkabir',
    featuredOnMap: true,
  },
  izmir: {
    price: 8500000,
    tier: 4,
    description: 'Ege’nin liman ve ticaret merkezi; turizm ve sanayiyi bir arada büyütür.',
    bannerKind: 'izmir',
    landmarkKind: 'saat_kulesi',
    featuredOnMap: true,
  },
  mugla: {
    price: 3250000,
    tier: 3,
    description: 'Turizm cenneti Muğla, lüks konut ve AVM yatırımlarında yüksek verim sağlar.',
    bannerKind: 'coast',
    landmarkKind: 'bodrum',
    featuredOnMap: true,
  },
  adana: {
    price: 3000000,
    tier: 3,
    description: 'Çukurova’nın bereketli üretim üssü; fabrika yatırımlarıyla hızla kazandırır.',
    bannerKind: 'coast',
    landmarkKind: 'camii',
    featuredOnMap: true,
  },
  trabzon: {
    price: 1950000,
    tier: 3,
    description: 'Karadeniz’in ticaret limanı Trabzon; yol bağlantılarıyla bölgenin kazancını katlar.',
    bannerKind: 'anatolia',
    landmarkKind: 'kale',
    featuredOnMap: true,
  },
  diyarbakir: {
    price: 2250000,
    tier: 3,
    description: 'Güneydoğu’nun tarihi kavşağı; sanayi ve konut yatırımlarıyla istikrarlı gelir üretir.',
    bannerKind: 'anatolia',
    landmarkKind: 'surlar',
    featuredOnMap: true,
  },
  van: {
    price: 1650000,
    tier: 3,
    description: 'Doğu’nun yükselen yıldızı Van; sınır ticareti ve gelişim yatırımlarıyla öne çıkar.',
    bannerKind: 'anatolia',
    landmarkKind: 'dag_gol',
    featuredOnMap: true,
  },
  antalya: {
    price: 5200000,
    tier: 3,
    description: 'Akdeniz’in turizm başkenti; ev ve AVM yatırımlarıyla güçlü nakit akışı sağlar.',
    bannerKind: 'coast',
  },
  bursa: {
    price: 5800000,
    tier: 3,
    description: 'Otomotiv ve tekstil devi Bursa, fabrika verimliliği yüksek sanayi kentidir.',
    bannerKind: 'anatolia',
  },
  kocaeli: {
    price: 4500000,
    tier: 3,
    description: 'Marmara’nın sanayi koridoru; İstanbul bağlantısıyla üretimi zirveye taşır.',
    bannerKind: 'coast',
  },
  konya: {
    price: 3650000,
    tier: 3,
    description: 'Geniş tarım ve üretim havzası Konya, Anadolu yol ağının kilit kavşağıdır.',
    bannerKind: 'anatolia',
  },
  gaziantep: {
    price: 3900000,
    tier: 3,
    description: 'Gastronomi ve üretim merkezi Gaziantep, yüksek ticaret potansiyeli sunar.',
    bannerKind: 'anatolia',
  },
};

function deriveCityTierAndPrice(city: CityType): { tier: 1 | 2 | 3 | 4; price: number } {
  const custom = CUSTOM_CITY_OVERRIDES[city.id];
  if (custom?.tier && custom?.price) {
    return { tier: custom.tier, price: custom.price };
  }
  const pop = city.population ?? 350000;
  if (pop >= 2000000) {
    return {
      tier: 3,
      price: Math.round((4200000 + (pop - 2000000) * 1.1) / 50000) * 50000,
    };
  }
  if (pop >= 900000) {
    return {
      tier: 3,
      price: Math.round((2400000 + (pop - 900000) * 1.15) / 50000) * 50000,
    };
  }
  if (pop >= 400000) {
    return {
      tier: 2,
      price: Math.round((1150000 + (pop - 400000) * 1.85) / 50000) * 50000,
    };
  }
  return {
    tier: 1,
    price: Math.round((380000 + Math.min(360000, pop) * 1.45) / 25000) * 25000,
  };
}

function getDefaultBannerForRegion(region: Region): TurkeyBannerKind {
  if (region === 'akdeniz' || region === 'ege' || region === 'marmara') {
    return 'coast';
  }
  return 'anatolia';
}

function getDefaultDescription(city: CityType, tier: number): string {
  const regionLabel: Record<Region, string> = {
    marmara: 'Marmara',
    ege: 'Ege',
    akdeniz: 'Akdeniz',
    'ic-anadolu': 'İç Anadolu',
    karadeniz: 'Karadeniz',
    'dogu-anadolu': 'Doğu Anadolu',
    'guneydogu-anadolu': 'Güneydoğu Anadolu',
  };
  const rName = regionLabel[city.region ?? 'ic-anadolu'];
  if (tier >= 3) {
    return `${rName} Bölgesi’nin güçlü ticaret ve sanayi merkezlerinden ${city.name}, büyük yatırımlara hazır.`;
  }
  if (tier === 2) {
    return `${rName} Bölgesi’nde stratejik konuma sahip ${city.name}, fabrika ve yol ağlarıyla hızla büyür.`;
  }
  return `${rName} Bölgesi’nin uygun maliyetli başlangıç şehri ${city.name}, ilk yatırımlar için ideal fırsat sunar.`;
}

export const TURKEY_CITIES: TurkeyCityMeta[] = rawTurkeyCities
  .map((c) => {
    const custom = CUSTOM_CITY_OVERRIDES[c.id];
    const { tier, price } = deriveCityTierAndPrice(c);
    const finalTier = custom?.tier ?? tier;
    const finalPrice = custom?.price ?? price;
    const region = (c.region ?? 'ic-anadolu') as Region;
    return {
      id: c.id,
      plateNumber: c.plateNumber,
      name: c.name,
      path: c.path,
      region,
      centroid: c.centroid ?? { x: 500, y: 340 },
      neighbors: c.neighbors ?? [],
      population: c.population ?? 350000,
      tier: finalTier,
      purchasePrice: finalPrice,
      description: custom?.description ?? getDefaultDescription(c, finalTier),
      bannerKind: custom?.bannerKind ?? getDefaultBannerForRegion(region),
      landmarkKind: custom?.landmarkKind,
      featuredOnMap: Boolean(custom?.featuredOnMap),
      hasSeaCoast: SEA_COAST_CITY_IDS.has(c.id),
    };
  })
  .sort((a, b) => a.plateNumber - b.plateNumber);

export const TURKEY_CITY_BY_ID: Record<string, TurkeyCityMeta> = Object.fromEntries(
  TURKEY_CITIES.map((c) => [c.id, c])
);

export function createEmptyInvestments(): TurkeyCityInvestments {
  return {
    factory: 0,
    house: 0,
    school: 0,
    hospital: 0,
    road: 0,
    mall: 0,
  };
}

export function createInitialTurkeyAssistantBot(unlocked = false): TurkeyAssistantBotState {
  return {
    unlocked,
    unlockAckPending: unlocked,
    hired: false,
    enabled: false,
    name: 'Başmühendis Kaya',
    budgetRatio: 0.25,
    strategy: 'balanced',
    lastRunDay: undefined,
    upgradesUsedToday: 0,
    budgetSpentToday: 0,
    totalUpgradesBuilt: 0,
    totalInvestmentSpent: 0,
    totalFeesPaid: 0,
    lastRunSummary: undefined,
    recentActions: [],
  };
}

export function createInitialTurkeyState(unlockedDay?: number): TurkeyState {
  return {
    unlocked: typeof unlockedDay === 'number' && unlockedDay >= TURKEY_UNLOCK_DAY,
    unlockedDay,
    unlockAckPending: typeof unlockedDay === 'number' && unlockedDay >= TURKEY_UNLOCK_DAY,
    day100Completed: false,
    day100AckPending: false,
    cities: {},
    roads: [],
    activeShock: null,
    lastShockDay: undefined,
    lastIncomeTickAt: Date.now(),
    totalIncomeCollected: 0,
    assistantBot: createInitialTurkeyAssistantBot(false),
  };
}

export interface CityShockModifiers {
  affected: boolean;
  incomeDeltaPct: number;
  costDeltaPct: number;
  incomeMultiplier: number;
  costMultiplier: number;
}

export function getCityShockModifiers(
  shock: TurkeyEconomicShock | null | undefined,
  cityMeta: TurkeyCityMeta
): CityShockModifiers {
  if (!shock) {
    return {
      affected: false,
      incomeDeltaPct: 0,
      costDeltaPct: 0,
      incomeMultiplier: 1,
      costMultiplier: 1,
    };
  }

  let isPrimary = false;
  switch (shock.scope) {
    case 'coastal':
      isPrimary = cityMeta.hasSeaCoast;
      break;
    case 'inland':
      isPrimary = !cityMeta.hasSeaCoast;
      break;
    case 'metropol':
      isPrimary = cityMeta.tier >= 3;
      break;
    case 'region':
      isPrimary = cityMeta.region === shock.targetRegion;
      break;
    case 'cities':
      isPrimary = Boolean(shock.targetCityIds?.includes(cityMeta.id));
      break;
    case 'nationwide':
      isPrimary = cityMeta.tier >= 3 || cityMeta.hasSeaCoast;
      break;
  }

  const incomeDeltaPct = isPrimary ? shock.primaryIncomeDeltaPct : shock.secondaryIncomeDeltaPct;
  const costDeltaPct = isPrimary ? shock.primaryCostDeltaPct : shock.secondaryCostDeltaPct;

  return {
    affected: incomeDeltaPct !== 0 || costDeltaPct !== 0,
    incomeDeltaPct,
    costDeltaPct,
    incomeMultiplier: Math.max(0.25, 1 + incomeDeltaPct / 100),
    costMultiplier: Math.max(0.4, 1 + costDeltaPct / 100),
  };
}

export function computeCityLevel(devPoints: number): number {
  let lvl = 1;
  for (let i = 0; i < CITY_LEVEL_THRESHOLDS.length; i++) {
    if (devPoints >= CITY_LEVEL_THRESHOLDS[i]) {
      lvl = i + 1;
    }
  }
  return Math.min(5, lvl);
}

export function getCityNextLevelPoints(level: number): number | null {
  if (level >= 5) return null;
  return CITY_LEVEL_THRESHOLDS[level] ?? null;
}

export function getInvestmentBuildCost(
  cityMeta: TurkeyCityMeta,
  ownedCity: OwnedTurkeyCity,
  type: TurkeyInvestmentType,
  turkey?: TurkeyState | null
): number {
  const item = TURKEY_INVESTMENT_CATALOG.find((x) => x.type === type)!;
  const existingCount = ownedCity.investments[type] ?? 0;
  const countMultiplier = 1 + existingCount * 0.35;
  const { costMultiplier } = getCityShockModifiers(turkey?.activeShock, cityMeta);
  return Math.max(
    15000,
    Math.round((cityMeta.purchasePrice * item.costFactor * countMultiplier * costMultiplier) / 2500) *
      2500
  );
}

export function getCityConnectedRoadCount(turkey: TurkeyState, cityId: string): number {
  return (turkey.roads ?? []).filter(
    (r) => r.fromCityId === cityId || r.toCityId === cityId
  ).length;
}

export function getCityEfficiencyMultiplier(
  turkey: TurkeyState,
  ownedCity: OwnedTurkeyCity
): { multiplier: number; bonusPct: number; connectedRoads: number } {
  const localRoadBonus = (ownedCity.investments.road ?? 0) * 12;
  const schoolBonus = (ownedCity.investments.school ?? 0) * 5;
  const hospitalBonus = (ownedCity.investments.hospital ?? 0) * 9;

  const cityRoutes = (turkey.roads ?? []).filter(
    (r) => r.fromCityId === ownedCity.id || r.toCityId === ownedCity.id
  );
  let routeBonus = 0;
  for (const r of cityRoutes) {
    const mode: TurkeyTransportMode = r.kind ?? 'highway';
    if (mode === 'air') routeBonus += AIR_ROUTE_BONUS_PCT;
    else if (mode === 'sea') routeBonus += SEA_ROUTE_BONUS_PCT;
    else routeBonus += ROAD_NEIGHBOR_BONUS_PCT;
  }
  const interCityRoadBonus = Math.min(180, routeBonus);
  const totalPct = localRoadBonus + schoolBonus + hospitalBonus + interCityRoadBonus;
  return {
    multiplier: 1 + totalPct / 100,
    bonusPct: totalPct,
    connectedRoads: cityRoutes.length,
  };
}

export function getCityHourlyIncome(
  turkey: TurkeyState,
  cityMeta: TurkeyCityMeta,
  ownedCity: OwnedTurkeyCity
): number {
  // Rule 2: Buying a city alone produces 0 TL until an income-producing investment is built.
  let baseHourly = 0;
  for (const item of TURKEY_INVESTMENT_CATALOG) {
    const count = ownedCity.investments[item.type] ?? 0;
    if (count > 0 && item.hourlyIncomeFactor > 0) {
      baseHourly += cityMeta.purchasePrice * item.hourlyIncomeFactor * count;
    }
  }
  if (baseHourly <= 0) return 0;

  const levelIdx = Math.max(0, Math.min(4, (ownedCity.level ?? 1) - 1));
  const levelMult = CITY_LEVEL_INCOME_MULTIPLIERS[levelIdx] ?? 1;
  const { multiplier: effMult } = getCityEfficiencyMultiplier(turkey, ownedCity);
  const { incomeMultiplier } = getCityShockModifiers(turkey.activeShock, cityMeta);

  return Math.max(500, Math.round((baseHourly * levelMult * effMult * incomeMultiplier) / 500) * 500);
}

export function getCityInvestmentCount(ownedCity: OwnedTurkeyCity): number {
  return Object.values(ownedCity.investments).reduce((sum, n) => sum + (Number(n) || 0), 0);
}

export function getRoadConnectionId(
  cityA: string,
  cityB: string,
  mode: TurkeyTransportMode = 'highway'
): string {
  const pair = cityA < cityB ? `${cityA}__${cityB}` : `${cityB}__${cityA}`;
  return mode === 'highway' ? pair : `${mode}__${pair}`;
}

export function canEstablishTransportRoute(
  cityA: TurkeyCityMeta,
  cityB: TurkeyCityMeta,
  mode: TurkeyTransportMode = 'highway'
): boolean {
  if (cityA.id === cityB.id) return false;
  if (mode === 'sea') {
    return cityA.hasSeaCoast && cityB.hasSeaCoast;
  }
  return true;
}

export function getRoadConnectionCost(
  cityA: TurkeyCityMeta,
  cityB: TurkeyCityMeta,
  mode: TurkeyTransportMode = 'highway'
): number {
  const isDirectNeighbor = cityA.neighbors.includes(cityB.id) || cityB.neighbors.includes(cityA.id);
  const combinedBase = (cityA.purchasePrice + cityB.purchasePrice) * 0.055;
  const tierSurcharge = (cityA.tier + cityB.tier) * 45000;
  const distanceFactor = isDirectNeighbor ? 1 : 1.45;
  const baseHighway = (combinedBase + tierSurcharge) * distanceFactor;

  if (mode === 'air') {
    return Math.max(340000, Math.round((baseHighway * 1.4 + 140000) / 10000) * 10000);
  }
  if (mode === 'sea') {
    return Math.max(220000, Math.round((baseHighway * 1.15 + 80000) / 10000) * 10000);
  }
  return Math.max(90000, Math.round(baseHighway / 5000) * 5000);
}

export function getTurkeyPortfolioStats(turkey: TurkeyState | null | undefined): {
  ownedCount: number;
  totalHourlyIncome: number;
  estimatedDailyIncome: number;
  totalUncollectedIncome: number;
  roadsCount: number;
  totalInvestmentsCount: number;
} {
  if (!turkey || !turkey.unlocked) {
    return {
      ownedCount: 0,
      totalHourlyIncome: 0,
      estimatedDailyIncome: 0,
      totalUncollectedIncome: 0,
      roadsCount: 0,
      totalInvestmentsCount: 0,
    };
  }
  const ownedList = Object.values(turkey.cities ?? {});
  let totalHourlyIncome = 0;
  let totalUncollectedIncome = 0;
  let totalInvestmentsCount = 0;

  for (const owned of ownedList) {
    const meta = TURKEY_CITY_BY_ID[owned.id];
    if (!meta) continue;
    totalHourlyIncome += getCityHourlyIncome(turkey, meta, owned);
    totalUncollectedIncome += owned.uncollectedIncome ?? 0;
    totalInvestmentsCount += getCityInvestmentCount(owned);
  }

  return {
    ownedCount: ownedList.length,
    totalHourlyIncome: roundCurrency(totalHourlyIncome),
    estimatedDailyIncome: roundCurrency(totalHourlyIncome * 24),
    totalUncollectedIncome: roundCurrency(totalUncollectedIncome),
    roadsCount: (turkey.roads ?? []).length,
    totalInvestmentsCount,
  };
}

function deductLiquidBalance(
  cash: number,
  bankBalance: number,
  cost: number
): { ok: boolean; nextCash: number; nextBank: number } {
  const total = roundCurrency(cash + bankBalance);
  if (total < cost) {
    return { ok: false, nextCash: cash, nextBank: bankBalance };
  }
  const cashSpend = Math.min(cash, cost);
  const bankSpend = roundCurrency(cost - cashSpend);
  return {
    ok: true,
    nextCash: Math.max(0, roundCurrency(cash - cashSpend)),
    nextBank: Math.max(0, roundCurrency(bankBalance - bankSpend)),
  };
}

export function syncTurkeyIncomeState(
  turkey: TurkeyState | null | undefined,
  nowMs = Date.now()
): { turkey: TurkeyState | null | undefined; accrued: number } {
  if (!turkey || !turkey.unlocked) {
    return { turkey, accrued: 0 };
  }
  const lastAt = turkey.lastIncomeTickAt || nowMs;
  const elapsedSeconds = Math.max(
    0,
    Math.min(MAX_TURKEY_REALTIME_ACCRUAL_HOURS * 3600, (nowMs - lastAt) / 1000)
  );
  if (elapsedSeconds < 2) {
    return { turkey, accrued: 0 };
  }

  const nextCities: Record<string, OwnedTurkeyCity> = {};
  let totalAccrued = 0;

  for (const [cityId, owned] of Object.entries(turkey.cities ?? {})) {
    const meta = TURKEY_CITY_BY_ID[cityId];
    if (!meta) {
      nextCities[cityId] = owned;
      continue;
    }
    const hourly = getCityHourlyIncome(turkey, meta, owned);
    const delta = hourly > 0 ? roundCurrency((hourly / 3600) * elapsedSeconds) : 0;
    totalAccrued = roundCurrency(totalAccrued + delta);
    nextCities[cityId] = {
      ...owned,
      uncollectedIncome: roundCurrency((owned.uncollectedIncome ?? 0) + delta),
    };
  }

  return {
    turkey: {
      ...turkey,
      cities: nextCities,
      lastIncomeTickAt: nowMs,
    },
    accrued: totalAccrued,
  };
}

export function accrueTurkeyDailyCycleIncome(
  turkey: TurkeyState | null | undefined,
  hoursEquivalent = 4,
  nowMs = Date.now()
): { turkey: TurkeyState | null | undefined; accrued: number } {
  if (!turkey || !turkey.unlocked) {
    return { turkey, accrued: 0 };
  }
  const nextCities: Record<string, OwnedTurkeyCity> = {};
  let totalAccrued = 0;

  for (const [cityId, owned] of Object.entries(turkey.cities ?? {})) {
    const meta = TURKEY_CITY_BY_ID[cityId];
    if (!meta) {
      nextCities[cityId] = owned;
      continue;
    }
    const hourly = getCityHourlyIncome(turkey, meta, owned);
    const delta = hourly > 0 ? roundCurrency(hourly * hoursEquivalent) : 0;
    totalAccrued = roundCurrency(totalAccrued + delta);
    nextCities[cityId] = {
      ...owned,
      uncollectedIncome: roundCurrency((owned.uncollectedIncome ?? 0) + delta),
    };
  }

  return {
    turkey: {
      ...turkey,
      cities: nextCities,
      lastIncomeTickAt: nowMs,
    },
    accrued: totalAccrued,
  };
}

export function purchaseTurkeyCityAction(state: GameState, cityId: string): GameState {
  const turkey = state.turkey;
  const meta = TURKEY_CITY_BY_ID[cityId];
  if (!turkey?.unlocked || !meta) return state;
  if (turkey.cities[cityId]) return state;

  const payment = deductLiquidBalance(state.cash, state.bankBalance, meta.purchasePrice);
  if (!payment.ok) return state;

  const newCity: OwnedTurkeyCity = {
    id: cityId,
    purchasedDay: state.day,
    level: 1,
    devPoints: 0,
    investments: createEmptyInvestments(),
    uncollectedIncome: 0,
  };

  const nextCities = {
    ...turkey.cities,
    [cityId]: newCity,
  };
  const nextOwnedCount = Object.keys(nextCities).length;
  const justUnlockedBot =
    nextOwnedCount >= TURKEY_BOT_UNLOCK_CITY_COUNT && !turkey.assistantBot?.unlocked;

  const nextAssistantBot: TurkeyAssistantBotState = justUnlockedBot
    ? {
        ...(turkey.assistantBot ?? createInitialTurkeyAssistantBot(true)),
        unlocked: true,
        unlockAckPending: true,
      }
    : turkey.assistantBot ?? createInitialTurkeyAssistantBot(nextOwnedCount >= TURKEY_BOT_UNLOCK_CITY_COUNT);

  const nextTurkey: TurkeyState = {
    ...turkey,
    cities: nextCities,
    assistantBot: nextAssistantBot,
  };

  const logEntry = {
    id: `log-city-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    day: state.day,
    envelopeNumber: state.envelopesOpenedToday,
    type: 'SURPRISE' as const,
    title: `${meta.name} Satın Alındı!`,
    summary: `${formatTL(meta.purchasePrice)} bedelle mülkiyetine geçti. Gelir için yatırım yapmalısın.`,
    amountText: `-${formatTL(meta.purchasePrice)}`,
    isPositive: true,
  };

  const extraBotLog = justUnlockedBot
    ? [
        {
          id: `log-bot-unlock-${Date.now()}`,
          day: state.day,
          envelopeNumber: state.envelopesOpenedToday,
          type: 'SURPRISE' as const,
          title: 'Başmühendis Kaya Göreve Hazır!',
          summary: `${TURKEY_BOT_UNLOCK_CITY_COUNT} şehre ulaştığın için şehir geliştirme asistanı Kaya açıldı.`,
          amountText: 'Yeni Asistan',
          isPositive: true,
        },
      ]
    : [];

  return {
    ...state,
    cash: payment.nextCash,
    bankBalance: payment.nextBank,
    turkey: nextTurkey,
    stats: {
      ...state.stats,
      turkey: nextTurkey,
    },
    recentLogs: [...extraBotLog, logEntry, ...state.recentLogs].slice(0, 30),
  };
}

export function buildCityInvestmentAction(
  state: GameState,
  cityId: string,
  investmentType: TurkeyInvestmentType
): GameState {
  const turkey = state.turkey;
  const meta = TURKEY_CITY_BY_ID[cityId];
  const owned = turkey?.cities?.[cityId];
  const item = TURKEY_INVESTMENT_CATALOG.find((x) => x.type === investmentType);
  if (!turkey?.unlocked || !meta || !owned || !item) return state;

  const currentCount = owned.investments[investmentType] ?? 0;
  if (currentCount >= item.maxPerCity) return state;
  if (owned.level < item.minCityLevel) return state;

  const cost = getInvestmentBuildCost(meta, owned, investmentType, turkey);
  const payment = deductLiquidBalance(state.cash, state.bankBalance, cost);
  if (!payment.ok) return state;

  const nextDevPoints = owned.devPoints + item.devPoints;
  const nextLevel = computeCityLevel(nextDevPoints);
  const updatedCity: OwnedTurkeyCity = {
    ...owned,
    devPoints: nextDevPoints,
    level: nextLevel,
    investments: {
      ...owned.investments,
      [investmentType]: currentCount + 1,
    },
  };

  const nextTurkey: TurkeyState = {
    ...turkey,
    cities: {
      ...turkey.cities,
      [cityId]: updatedCity,
    },
  };

  const leveledUp = nextLevel > owned.level;
  const logEntry = {
    id: `log-inv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    day: state.day,
    envelopeNumber: state.envelopesOpenedToday,
    type: 'SURPRISE' as const,
    title: `${meta.name} · ${item.name} Kuruldu`,
    summary: leveledUp
      ? `${item.effectLabel} · Şehir ${nextLevel}. seviyeye yükseldi!`
      : `${item.effectLabel} (+${item.devPoints} Gelişim)`,
    amountText: `-${formatTL(cost)}`,
    isPositive: true,
  };

  return {
    ...state,
    cash: payment.nextCash,
    bankBalance: payment.nextBank,
    turkey: nextTurkey,
    stats: {
      ...state.stats,
      turkey: nextTurkey,
    },
    recentLogs: [logEntry, ...state.recentLogs].slice(0, 30),
  };
}

export function buildTurkeyRoadAction(
  state: GameState,
  fromCityId: string,
  toCityId: string,
  mode: TurkeyTransportMode = 'highway'
): GameState {
  const turkey = state.turkey;
  const cityA = TURKEY_CITY_BY_ID[fromCityId];
  const cityB = TURKEY_CITY_BY_ID[toCityId];
  if (!turkey?.unlocked || !cityA || !cityB || fromCityId === toCityId) return state;
  if (!turkey.cities[fromCityId] || !turkey.cities[toCityId]) return state;
  if (!canEstablishTransportRoute(cityA, cityB, mode)) return state;

  const roadId = getRoadConnectionId(fromCityId, toCityId, mode);
  if ((turkey.roads ?? []).some((r) => r.id === roadId)) return state;

  const cost = getRoadConnectionCost(cityA, cityB, mode);
  const payment = deductLiquidBalance(state.cash, state.bankBalance, cost);
  if (!payment.ok) return state;

  const newRoad: TurkeyRoadConnection = {
    id: roadId,
    fromCityId,
    toCityId,
    kind: mode,
    builtDay: state.day,
    cost,
  };

  const nextTurkey: TurkeyState = {
    ...turkey,
    roads: [...(turkey.roads ?? []), newRoad],
  };

  const modeLabel =
    mode === 'air' ? 'Hava Yolu Hattı' : mode === 'sea' ? 'Deniz Yolu Hattı' : 'Şehirlerarası Otoyol';
  const bonusPct =
    mode === 'air'
      ? AIR_ROUTE_BONUS_PCT
      : mode === 'sea'
      ? SEA_ROUTE_BONUS_PCT
      : ROAD_NEIGHBOR_BONUS_PCT;

  const logEntry = {
    id: `log-road-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    day: state.day,
    envelopeNumber: state.envelopesOpenedToday,
    type: 'SURPRISE' as const,
    title: `${cityA.name} – ${cityB.name} ${modeLabel}`,
    summary: `Ulaşım ağı kuruldu! Her iki şehir +%${bonusPct} verimlilik kazandı.`,
    amountText: `-${formatTL(cost)}`,
    isPositive: true,
  };

  return {
    ...state,
    cash: payment.nextCash,
    bankBalance: payment.nextBank,
    turkey: nextTurkey,
    stats: {
      ...state.stats,
      turkey: nextTurkey,
    },
    recentLogs: [logEntry, ...state.recentLogs].slice(0, 30),
  };
}

export type TurkeyRouteBatchScope = 'neighbors' | 'all';

export interface TurkeyBatchRouteSummary {
  eligibleTotal: number;
  connectedCount: number;
  pendingTargets: TurkeyCityMeta[];
  totalCost: number;
}

export function getTurkeyBatchRouteSummary(
  turkey: TurkeyState | null | undefined,
  fromCityId: string,
  mode: TurkeyTransportMode,
  scope: TurkeyRouteBatchScope
): TurkeyBatchRouteSummary {
  const cityA = TURKEY_CITY_BY_ID[fromCityId];
  if (!turkey?.unlocked || !cityA || !turkey.cities?.[fromCityId]) {
    return { eligibleTotal: 0, connectedCount: 0, pendingTargets: [], totalCost: 0 };
  }

  const existingIds = new Set((turkey.roads ?? []).map((r) => r.id));
  const pendingTargets: TurkeyCityMeta[] = [];
  let eligibleTotal = 0;
  let connectedCount = 0;
  let totalCost = 0;

  for (const targetId of Object.keys(turkey.cities)) {
    if (targetId === fromCityId) continue;
    const cityB = TURKEY_CITY_BY_ID[targetId];
    if (!cityB) continue;
    if (!canEstablishTransportRoute(cityA, cityB, mode)) continue;

    if (scope === 'neighbors') {
      const isDirectNeighbor =
        cityA.neighbors.includes(cityB.id) || cityB.neighbors.includes(cityA.id);
      if (!isDirectNeighbor) continue;
    }

    eligibleTotal += 1;
    const roadId = getRoadConnectionId(fromCityId, targetId, mode);
    if (existingIds.has(roadId)) {
      connectedCount += 1;
    } else {
      pendingTargets.push(cityB);
      totalCost += getRoadConnectionCost(cityA, cityB, mode);
    }
  }

  return { eligibleTotal, connectedCount, pendingTargets, totalCost };
}

export function buildTurkeyBatchRoutesAction(
  state: GameState,
  fromCityId: string,
  mode: TurkeyTransportMode,
  scope: TurkeyRouteBatchScope
): GameState {
  const turkey = state.turkey;
  const cityA = TURKEY_CITY_BY_ID[fromCityId];
  if (!turkey?.unlocked || !cityA || !turkey.cities?.[fromCityId]) return state;

  const summary = getTurkeyBatchRouteSummary(turkey, fromCityId, mode, scope);
  if (summary.pendingTargets.length === 0) return state;

  const payment = deductLiquidBalance(state.cash, state.bankBalance, summary.totalCost);
  if (!payment.ok) return state;

  const newRoads: TurkeyRoadConnection[] = summary.pendingTargets.map((cityB) => ({
    id: getRoadConnectionId(fromCityId, cityB.id, mode),
    fromCityId,
    toCityId: cityB.id,
    kind: mode,
    builtDay: state.day,
    cost: getRoadConnectionCost(cityA, cityB, mode),
  }));

  const nextTurkey: TurkeyState = {
    ...turkey,
    roads: [...(turkey.roads ?? []), ...newRoads],
  };

  const modeLabel =
    mode === 'air' ? 'Hava Yolu' : mode === 'sea' ? 'Deniz Yolu' : 'Otoyol';
  const scopeLabel = scope === 'neighbors' ? 'Komşu Şehirler' : 'Tüm Şehirler';
  const bonusPct =
    mode === 'air'
      ? AIR_ROUTE_BONUS_PCT
      : mode === 'sea'
      ? SEA_ROUTE_BONUS_PCT
      : ROAD_NEIGHBOR_BONUS_PCT;

  const logEntry = {
    id: `log-road-batch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    day: state.day,
    envelopeNumber: state.envelopesOpenedToday,
    type: 'SURPRISE' as const,
    title: `${cityA.name} – ${scopeLabel} ${modeLabel}`,
    summary: `${newRoads.length} şehirle ${modeLabel.toLocaleLowerCase('tr-TR')} kuruldu! Her hat +%${bonusPct} verimlilik sağlar.`,
    amountText: `-${formatTL(summary.totalCost)}`,
    isPositive: true,
  };

  return {
    ...state,
    cash: payment.nextCash,
    bankBalance: payment.nextBank,
    turkey: nextTurkey,
    stats: {
      ...state.stats,
      turkey: nextTurkey,
    },
    recentLogs: [logEntry, ...state.recentLogs].slice(0, 30),
  };
}

export function collectTurkeyIncomeAction(state: GameState, targetCityId?: string): GameState {
  const synced = syncTurkeyIncomeState(state.turkey);
  const turkey = synced.turkey;
  if (!turkey?.unlocked) return state;

  let collected = 0;
  const nextCities: Record<string, OwnedTurkeyCity> = {};

  for (const [cityId, owned] of Object.entries(turkey.cities ?? {})) {
    if (!targetCityId || targetCityId === cityId) {
      collected = roundCurrency(collected + (owned.uncollectedIncome ?? 0));
      nextCities[cityId] = {
        ...owned,
        uncollectedIncome: 0,
      };
    } else {
      nextCities[cityId] = owned;
    }
  }

  if (collected < 1) return state;

  const nextTurkey: TurkeyState = {
    ...turkey,
    cities: nextCities,
    totalIncomeCollected: roundCurrency((turkey.totalIncomeCollected ?? 0) + collected),
  };

  const targetMeta = targetCityId ? TURKEY_CITY_BY_ID[targetCityId] : null;
  const logEntry = {
    id: `log-tcol-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    day: state.day,
    envelopeNumber: state.envelopesOpenedToday,
    type: 'CASH' as const,
    title: targetMeta ? `${targetMeta.name} Geliri Toplandı` : 'Türkiye Şehir Gelirleri Toplandı',
    summary: `${formatTL(collected)} şehir geliri nakit bakiyene aktarıldı.`,
    amountText: `+${formatTL(collected)}`,
    isPositive: true,
  };

  return {
    ...state,
    cash: roundCurrency(state.cash + collected),
    turkey: nextTurkey,
    stats: {
      ...state.stats,
      turkey: nextTurkey,
    },
    recentLogs: [logEntry, ...state.recentLogs].slice(0, 30),
  };
}

export function acknowledgeTurkeyUnlockAction(state: GameState): GameState {
  if (!state.turkey?.unlockAckPending) return state;
  const nextTurkey: TurkeyState = {
    ...state.turkey,
    unlockAckPending: false,
  };
  return {
    ...state,
    turkey: nextTurkey,
    stats: {
      ...state.stats,
      turkey: nextTurkey,
    },
  };
}

export function acknowledgeDay100Action(state: GameState): GameState {
  if (!state.turkey?.day100AckPending) return state;
  const nextTurkey: TurkeyState = {
    ...state.turkey,
    day100AckPending: false,
  };
  return {
    ...state,
    turkey: nextTurkey,
    stats: {
      ...state.stats,
      turkey: nextTurkey,
    },
  };
}

const REGION_LABEL_BY_ID: Record<string, string> = {
  marmara: 'Marmara Bölgesi',
  ege: 'Ege Bölgesi',
  akdeniz: 'Akdeniz Bölgesi',
  'ic-anadolu': 'İç Anadolu Bölgesi',
  karadeniz: 'Karadeniz Bölgesi',
  'dogu-anadolu': 'Doğu Anadolu Bölgesi',
  'guneydogu-anadolu': 'Güneydoğu Anadolu Bölgesi',
};

function pickRandomCityIdsForShock(turkey: TurkeyState, count: number): string[] {
  const ownedIds = Object.keys(turkey.cities ?? {});
  const featuredIds = ['istanbul', 'ankara', 'izmir', 'mugla', 'adana', 'trabzon', 'diyarbakir', 'van'];
  const pool = Array.from(new Set([...ownedIds, ...featuredIds])).filter(
    (id) => Boolean(TURKEY_CITY_BY_ID[id])
  );
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.max(2, Math.min(count, shuffled.length)));
}

export function rollTurkeyDailyEconomicShock(
  turkey: TurkeyState | null | undefined,
  nextDay: number
): {
  turkey: TurkeyState | null | undefined;
  startedShock: TurkeyEconomicShock | null;
  expiredTitle?: string;
} {
  if (!turkey || !turkey.unlocked) {
    return { turkey, startedShock: null };
  }

  let currentTurkey = turkey;
  let expiredTitle: string | undefined;

  if (currentTurkey.activeShock && nextDay > currentTurkey.activeShock.endDay) {
    expiredTitle = currentTurkey.activeShock.title;
    currentTurkey = {
      ...currentTurkey,
      activeShock: null,
    };
  }

  // Keep existing active shock running until its endDay
  if (currentTurkey.activeShock) {
    return { turkey: currentTurkey, startedShock: null, expiredTitle };
  }

  const lastShockDay = currentTurkey.lastShockDay ?? 0;
  const shouldTriggerFirst = !lastShockDay && nextDay >= TURKEY_UNLOCK_DAY + 1;
  const cooldownMet = nextDay - lastShockDay >= 2;
  const triggerChance = shouldTriggerFirst ? 1 : cooldownMet ? 0.65 : 0;

  if (Math.random() >= triggerChance) {
    return { turkey: currentTurkey, startedShock: null, expiredTitle };
  }

  const durationDays = Math.random() < 0.5 ? 2 : 3;
  const endDay = nextDay + durationDays - 1;
  const roll = Math.random();
  let newShock: TurkeyEconomicShock;

  if (roll < 0.16) {
    const pickedIds = pickRandomCityIdsForShock(currentTurkey, 3);
    const cityNames = pickedIds.map((id) => TURKEY_CITY_BY_ID[id]?.name).filter(Boolean).join(', ');
    newShock = {
      id: `tshock-${nextDay}-${Math.random().toString(36).slice(2, 6)}`,
      kind: 'city_spotlight_boom',
      title: 'Şehir Kalkınma Hamlesi',
      headline: `${cityNames} için özel yatırım teşviki ve vergi geliri artışı açıklandı!`,
      targetLabel: cityNames,
      scope: 'cities',
      targetCityIds: pickedIds,
      primaryIncomeDeltaPct: 60,
      primaryCostDeltaPct: -30,
      secondaryIncomeDeltaPct: 0,
      secondaryCostDeltaPct: 0,
      startDay: nextDay,
      endDay,
      isPositive: true,
    };
  } else if (roll < 0.30) {
    newShock = {
      id: `tshock-${nextDay}-${Math.random().toString(36).slice(2, 6)}`,
      kind: 'coastal_tourism_boom',
      title: 'Kıyı Turizmi & Liman Patlaması',
      headline: 'Denize kıyısı olan şehirlerde turizm ve liman vergi gelirleri fırladı!',
      targetLabel: '28 Kıyı Şehri',
      scope: 'coastal',
      primaryIncomeDeltaPct: 45,
      primaryCostDeltaPct: -15,
      secondaryIncomeDeltaPct: 0,
      secondaryCostDeltaPct: 0,
      startDay: nextDay,
      endDay,
      isPositive: true,
    };
  } else if (roll < 0.44) {
    newShock = {
      id: `tshock-${nextDay}-${Math.random().toString(36).slice(2, 6)}`,
      kind: 'anatolia_industrial_incentive',
      title: 'Anadolu Üretim & Teşvik Paketi',
      headline: 'İç bölgelerdeki şehirlerde yatırım maliyetleri düştü, üretim vergisi arttı!',
      targetLabel: '53 İç Bölge Şehri',
      scope: 'inland',
      primaryIncomeDeltaPct: 40,
      primaryCostDeltaPct: -25,
      secondaryIncomeDeltaPct: 5,
      secondaryCostDeltaPct: 0,
      startDay: nextDay,
      endDay,
      isPositive: true,
    };
  } else if (roll < 0.58) {
    newShock = {
      id: `tshock-${nextDay}-${Math.random().toString(36).slice(2, 6)}`,
      kind: 'metropol_tax_audit',
      title: 'Büyükşehir Vergi & Maliyet Dalgası',
      headline: 'Büyük şehirlerde inşaat maliyeti ve vergi baskısı artarken Anadolu şehirleri parladı!',
      targetLabel: 'Büyükşehirler (Sv.3-4)',
      scope: 'metropol',
      primaryIncomeDeltaPct: -28,
      primaryCostDeltaPct: 30,
      secondaryIncomeDeltaPct: 22,
      secondaryCostDeltaPct: -18,
      startDay: nextDay,
      endDay,
      isPositive: false,
    };
  } else if (roll < 0.72) {
    const regionKeys = Object.keys(REGION_LABEL_BY_ID);
    const chosenRegion = regionKeys[Math.floor(Math.random() * regionKeys.length)];
    const regionName = REGION_LABEL_BY_ID[chosenRegion] ?? 'Anadolu';
    newShock = {
      id: `tshock-${nextDay}-${Math.random().toString(36).slice(2, 6)}`,
      kind: 'regional_rebuilding_wave',
      title: `${regionName} İmar İndirimi`,
      headline: `${regionName} şehirlerinde vergi geliri geçici düşerken yatırım maliyetleri %35 ucuzladı!`,
      targetLabel: regionName,
      scope: 'region',
      targetRegion: chosenRegion,
      primaryIncomeDeltaPct: -18,
      primaryCostDeltaPct: -35,
      secondaryIncomeDeltaPct: 10,
      secondaryCostDeltaPct: 0,
      startDay: nextDay,
      endDay,
      isPositive: true,
    };
  } else if (roll < 0.84) {
    newShock = {
      id: `tshock-${nextDay}-${Math.random().toString(36).slice(2, 6)}`,
      kind: 'energy_logistics_crunch',
      title: 'Enerji & Lojistik Krizi',
      headline: 'Nakliye maliyetleri iç bölgeleri daha sert vurdu; kıyı limanları daha az etkilendi.',
      targetLabel: 'İç Bölgeler Ağırlıklı',
      scope: 'inland',
      primaryIncomeDeltaPct: -26,
      primaryCostDeltaPct: 26,
      secondaryIncomeDeltaPct: -10,
      secondaryCostDeltaPct: 10,
      startDay: nextDay,
      endDay,
      isPositive: false,
    };
  } else if (roll < 0.93) {
    newShock = {
      id: `tshock-${nextDay}-${Math.random().toString(36).slice(2, 6)}`,
      kind: 'national_inflation_shock',
      title: 'Ulusal Enflasyon & Kur Şoku',
      headline: 'Tüm ülkede inşaat maliyetleri arttı; büyük metropollerde vergi geliri sert geriledi.',
      targetLabel: '81 İl (Büyükşehirler Sert)',
      scope: 'nationwide',
      primaryIncomeDeltaPct: -24,
      primaryCostDeltaPct: 32,
      secondaryIncomeDeltaPct: -12,
      secondaryCostDeltaPct: 18,
      startDay: nextDay,
      endDay,
      isPositive: false,
    };
  } else {
    newShock = {
      id: `tshock-${nextDay}-${Math.random().toString(36).slice(2, 6)}`,
      kind: 'national_export_surge',
      title: 'Ulusal İhracat & Yatırım Rüzgarı',
      headline: 'Tüm Türkiye genelinde şehir gelirleri yükseldi, kıyı ve sanayi illerinde teşvikler arttı!',
      targetLabel: '81 İl (Kıyı & Büyükler Öncelikli)',
      scope: 'nationwide',
      primaryIncomeDeltaPct: 36,
      primaryCostDeltaPct: -20,
      secondaryIncomeDeltaPct: 20,
      secondaryCostDeltaPct: -10,
      startDay: nextDay,
      endDay,
      isPositive: true,
    };
  }

  return {
    turkey: {
      ...currentTurkey,
      activeShock: newShock,
      lastShockDay: nextDay,
    },
    startedShock: newShock,
    expiredTitle,
  };
}

export function getTurkeyBotDailySalary(ownedCitiesCount: number): number {
  return (
    TURKEY_BOT_DAILY_BASE_COST +
    Math.max(0, Math.trunc(ownedCitiesCount)) * TURKEY_BOT_DAILY_PER_CITY_COST
  );
}

export interface TurkeyBotBudgetSnapshot {
  liquidBalance: number;
  dailyBudgetCap: number;
  budgetSpentToday: number;
  remainingBudget: number;
  protectedReserve: number;
  upgradesUsedToday: number;
  remainingUpgrades: number;
}

export function getTurkeyBotBudgetSnapshot(
  liquidBalance: number,
  bot: TurkeyAssistantBotState | null | undefined,
  currentDay: number
): TurkeyBotBudgetSnapshot {
  const safeLiquid = Math.max(0, roundCurrency(liquidBalance));
  const ratio = bot?.budgetRatio ?? 0.25;
  const sameDay = bot?.lastRunDay === currentDay;
  const budgetSpentToday = sameDay ? Math.max(0, roundCurrency(bot?.budgetSpentToday ?? 0)) : 0;
  const upgradesUsedToday = sameDay ? Math.max(0, Math.trunc(bot?.upgradesUsedToday ?? 0)) : 0;

  const dayStartPool = roundCurrency(safeLiquid + budgetSpentToday);
  const dailyBudgetCap = roundCurrency(dayStartPool * ratio);
  const remainingQuota = Math.max(0, roundCurrency(dailyBudgetCap - budgetSpentToday));
  const remainingBudget = Math.min(remainingQuota, safeLiquid);
  const protectedReserve = Math.max(0, roundCurrency(safeLiquid - remainingBudget));
  const remainingUpgrades = Math.max(0, TURKEY_BOT_MAX_UPGRADES_PER_DAY - upgradesUsedToday);

  return {
    liquidBalance: safeLiquid,
    dailyBudgetCap,
    budgetSpentToday,
    remainingBudget,
    protectedReserve,
    upgradesUsedToday,
    remainingUpgrades,
  };
}

export function acknowledgeTurkeyBotUnlockAction(state: GameState): GameState {
  const bot = state.turkey?.assistantBot;
  if (!state.turkey || !bot?.unlockAckPending) return state;
  const nextTurkey: TurkeyState = {
    ...state.turkey,
    assistantBot: {
      ...bot,
      unlockAckPending: false,
    },
  };
  return {
    ...state,
    turkey: nextTurkey,
    stats: {
      ...state.stats,
      turkey: nextTurkey,
    },
  };
}

export function hireTurkeyBotAction(state: GameState): GameState {
  const turkey = state.turkey;
  if (!turkey?.unlocked) return state;
  const ownedCount = Object.keys(turkey.cities ?? {}).length;
  const currentBot = turkey.assistantBot ?? createInitialTurkeyAssistantBot(ownedCount >= TURKEY_BOT_UNLOCK_CITY_COUNT);
  if (!currentBot.unlocked || currentBot.hired) return state;

  const payment = deductLiquidBalance(state.cash, state.bankBalance, TURKEY_BOT_HIRE_COST);
  if (!payment.ok) return state;

  const nextBot: TurkeyAssistantBotState = {
    ...currentBot,
    unlocked: true,
    unlockAckPending: false,
    hired: true,
    enabled: true,
    totalFeesPaid: roundCurrency((currentBot.totalFeesPaid ?? 0) + TURKEY_BOT_HIRE_COST),
    lastRunSummary: 'Sözleşme imzalandı! Bütçe kotan dahilinde şehirlerini geliştirmeye hazırım.',
  };

  const nextTurkey: TurkeyState = {
    ...turkey,
    assistantBot: nextBot,
  };

  const logEntry = {
    id: `log-bot-hire-${Date.now()}`,
    day: state.day,
    envelopeNumber: state.envelopesOpenedToday,
    type: 'SURPRISE' as const,
    title: `${nextBot.name} İşe Alındı`,
    summary: `${formatTL(TURKEY_BOT_HIRE_COST)} kurulum ücretiyle şehir kalkınma asistanı göreve başladı.`,
    amountText: `-${formatTL(TURKEY_BOT_HIRE_COST)}`,
    isPositive: true,
  };

  return {
    ...state,
    cash: payment.nextCash,
    bankBalance: payment.nextBank,
    turkey: nextTurkey,
    stats: {
      ...state.stats,
      turkey: nextTurkey,
    },
    recentLogs: [logEntry, ...state.recentLogs].slice(0, 30),
  };
}

export function toggleTurkeyBotEnabledAction(state: GameState): GameState {
  const turkey = state.turkey;
  const bot = turkey?.assistantBot;
  if (!turkey?.unlocked || !bot?.unlocked || !bot.hired) return state;

  const nextEnabled = !bot.enabled;
  const nextTurkey: TurkeyState = {
    ...turkey,
    assistantBot: {
      ...bot,
      enabled: nextEnabled,
      lastRunSummary: nextEnabled
        ? 'Tekrar iş başındayım patron! Günlük kota dahilinde yatırımları sürdürüyorum.'
        : 'Beklemeye geçtim patron. Duraklatıldığım sürece günlük maaşım kesilmez.',
    },
  };

  return {
    ...state,
    turkey: nextTurkey,
    stats: {
      ...state.stats,
      turkey: nextTurkey,
    },
  };
}

export function updateTurkeyBotConfigAction(
  state: GameState,
  patch: { budgetRatio?: TurkeyBotBudgetRatio; strategy?: TurkeyBotStrategy }
): GameState {
  const turkey = state.turkey;
  const bot = turkey?.assistantBot;
  if (!turkey?.unlocked || !bot?.unlocked) return state;

  const nextRatio =
    patch.budgetRatio === 0.15 || patch.budgetRatio === 0.25 || patch.budgetRatio === 0.4
      ? patch.budgetRatio
      : bot.budgetRatio;
  const nextStrategy =
    patch.strategy === 'balanced' || patch.strategy === 'income' || patch.strategy === 'growth'
      ? patch.strategy
      : bot.strategy;

  const nextTurkey: TurkeyState = {
    ...turkey,
    assistantBot: {
      ...bot,
      budgetRatio: nextRatio,
      strategy: nextStrategy,
    },
  };

  return {
    ...state,
    turkey: nextTurkey,
    stats: {
      ...state.stats,
      turkey: nextTurkey,
    },
  };
}

interface BotUpgradeCandidate {
  cityId: string;
  cityMeta: TurkeyCityMeta;
  ownedCity: OwnedTurkeyCity;
  item: TurkeyInvestmentCatalogItem;
  buildCost: number;
  commissionCost: number;
  totalCost: number;
  nextDevPoints: number;
  nextLevel: number;
  score: number;
}

function pickNextBestBotUpgrade(
  turkey: TurkeyState,
  liquidBalance: number,
  remainingBudget: number,
  strategy: TurkeyBotStrategy
): BotUpgradeCandidate | null {
  const spendCap = Math.min(liquidBalance, remainingBudget);
  if (spendCap < 15000) return null;

  let best: BotUpgradeCandidate | null = null;

  for (const owned of Object.values(turkey.cities ?? {})) {
    const cityMeta = TURKEY_CITY_BY_ID[owned.id];
    if (!cityMeta) continue;

    const currentHourly = getCityHourlyIncome(turkey, cityMeta, owned);
    const { multiplier: effMult } = getCityEfficiencyMultiplier(turkey, owned);
    const { incomeMultiplier } = getCityShockModifiers(turkey.activeShock, cityMeta);
    const levelIdx = Math.max(0, Math.min(4, (owned.level ?? 1) - 1));
    const levelMult = CITY_LEVEL_INCOME_MULTIPLIERS[levelIdx] ?? 1;
    const nextThreshold = getCityNextLevelPoints(owned.level ?? 1);

    for (const item of TURKEY_INVESTMENT_CATALOG) {
      const count = owned.investments[item.type] ?? 0;
      if (count >= item.maxPerCity) continue;
      if ((owned.level ?? 1) < item.minCityLevel) continue;

      const buildCost = getInvestmentBuildCost(cityMeta, owned, item.type, turkey);
      const commissionCost = roundCurrency(buildCost * TURKEY_BOT_COMMISSION_RATE);
      const totalCost = roundCurrency(buildCost + commissionCost);
      if (totalCost > spendCap) continue;

      const nextDevPoints = owned.devPoints + item.devPoints;
      const nextLevel = computeCityLevel(nextDevPoints);
      const levelsUp = nextLevel > (owned.level ?? 1);

      const addedDirectHourly =
        item.hourlyIncomeFactor > 0
          ? cityMeta.purchasePrice * item.hourlyIncomeFactor * levelMult * effMult * incomeMultiplier
          : 0;
      const effValuePerHour =
        item.efficiencyBonusPct > 0 && currentHourly > 0
          ? currentHourly * (item.efficiencyBonusPct / 100)
          : 0;

      // Normalized ROI per 100k TL spent
      const roiScore = ((addedDirectHourly + effValuePerHour) / Math.max(10000, totalCost)) * 2000;
      const devScore = (item.devPoints / Math.max(10000, totalCost)) * 3500;

      let score = roiScore + devScore;

      // Strongly prioritize giving zero-income cities their first income-generating building
      if (currentHourly === 0 && item.hourlyIncomeFactor > 0) {
        score += 180;
      }

      // Bonus for pushing a city across a level threshold
      if (levelsUp) {
        score += 95;
      } else if (nextThreshold && nextDevPoints >= nextThreshold - 15) {
        score += 25;
      }

      // Strategy weighting
      if (strategy === 'income') {
        score += item.hourlyIncomeFactor > 0 ? roiScore * 0.8 + 45 : -10;
      } else if (strategy === 'growth') {
        score += (item.efficiencyBonusPct > 0 || item.devPoints >= 25) ? devScore * 0.9 + 55 : 0;
      } else {
        // Balanced prefers lifting lower-level cities evenly
        score += (5 - (owned.level ?? 1)) * 12;
      }

      if (!best || score > best.score) {
        best = {
          cityId: owned.id,
          cityMeta,
          ownedCity: owned,
          item,
          buildCost,
          commissionCost,
          totalCost,
          nextDevPoints,
          nextLevel,
          score,
        };
      }
    }
  }

  return best;
}

export function runTurkeyBotCycleAction(
  state: GameState,
  options?: { isEndOfDay?: boolean; dayForQuota?: number }
): { nextState: GameState; report: TurkeyBotDailyReport | null } {
  const turkey = state.turkey;
  const bot = turkey?.assistantBot;
  if (!turkey?.unlocked || !bot?.unlocked || !bot.hired || !bot.enabled) {
    return { nextState: state, report: null };
  }

  const ownedCount = Object.keys(turkey.cities ?? {}).length;
  if (ownedCount === 0) {
    return { nextState: state, report: null };
  }

  const targetDay = options?.dayForQuota ?? state.day;
  const isEndOfDay = Boolean(options?.isEndOfDay);

  let nextCash = state.cash;
  let nextBank = state.bankBalance;
  let currentTurkey: TurkeyState = turkey;
  let currentBot: TurkeyAssistantBotState = bot;
  let dailySalaryPaid = 0;

  // Charge daily operating salary during end-of-day cycle
  if (isEndOfDay) {
    const dailySalary = getTurkeyBotDailySalary(ownedCount);
    const salaryPayment = deductLiquidBalance(nextCash, nextBank, dailySalary);
    if (!salaryPayment.ok) {
      const pausedBot: TurkeyAssistantBotState = {
        ...currentBot,
        enabled: false,
        lastRunSummary: `Günlük maaş (${formatTL(dailySalary)}) için bakiye yetersiz kaldığından Kaya beklemeye geçti.`,
      };
      const pausedTurkey: TurkeyState = {
        ...currentTurkey,
        assistantBot: pausedBot,
      };
      const report: TurkeyBotDailyReport = {
        botName: currentBot.name,
        upgradesCount: 0,
        investmentCost: 0,
        commissionCost: 0,
        dailySalaryPaid: 0,
        summary: pausedBot.lastRunSummary ?? 'Bakiye yetersiz.',
      };
      return {
        nextState: {
          ...state,
          turkey: pausedTurkey,
          stats: {
            ...state.stats,
            turkey: pausedTurkey,
          },
        },
        report,
      };
    }

    nextCash = salaryPayment.nextCash;
    nextBank = salaryPayment.nextBank;
    dailySalaryPaid = dailySalary;
    currentBot = {
      ...currentBot,
      totalFeesPaid: roundCurrency((currentBot.totalFeesPaid ?? 0) + dailySalary),
    };
  }

  const snapshot = getTurkeyBotBudgetSnapshot(
    roundCurrency(nextCash + nextBank),
    currentBot,
    targetDay
  );
  let remainingBudget = snapshot.remainingBudget;
  let remainingUpgrades = snapshot.remainingUpgrades;
  let spentThisCycle = 0;
  let investmentCostSum = 0;
  let commissionCostSum = 0;
  const builtEntries: TurkeyBotActionEntry[] = [];
  const newLogs = [...state.recentLogs];

  while (remainingUpgrades > 0 && remainingBudget >= 15000) {
    const candidate = pickNextBestBotUpgrade(
      currentTurkey,
      roundCurrency(nextCash + nextBank),
      remainingBudget,
      currentBot.strategy
    );
    if (!candidate) break;

    const payment = deductLiquidBalance(nextCash, nextBank, candidate.totalCost);
    if (!payment.ok) break;

    nextCash = payment.nextCash;
    nextBank = payment.nextBank;
    remainingBudget = Math.max(0, roundCurrency(remainingBudget - candidate.totalCost));
    remainingUpgrades -= 1;
    spentThisCycle = roundCurrency(spentThisCycle + candidate.totalCost);
    investmentCostSum = roundCurrency(investmentCostSum + candidate.buildCost);
    commissionCostSum = roundCurrency(commissionCostSum + candidate.commissionCost);

    const prevCount = candidate.ownedCity.investments[candidate.item.type] ?? 0;
    const leveledUp = candidate.nextLevel > candidate.ownedCity.level;
    const updatedCity: OwnedTurkeyCity = {
      ...candidate.ownedCity,
      devPoints: candidate.nextDevPoints,
      level: candidate.nextLevel,
      investments: {
        ...candidate.ownedCity.investments,
        [candidate.item.type]: prevCount + 1,
      },
    };

    currentTurkey = {
      ...currentTurkey,
      cities: {
        ...currentTurkey.cities,
        [candidate.cityId]: updatedCity,
      },
    };

    const actionEntry: TurkeyBotActionEntry = {
      id: `bot-act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      day: targetDay,
      cityId: candidate.cityId,
      cityName: candidate.cityMeta.name,
      investmentType: candidate.item.type,
      investmentName: candidate.item.name,
      buildCost: candidate.buildCost,
      commissionCost: candidate.commissionCost,
      totalCost: candidate.totalCost,
      leveledUpTo: leveledUp ? candidate.nextLevel : undefined,
    };
    builtEntries.push(actionEntry);

    newLogs.unshift({
      id: `log-bot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      day: targetDay,
      envelopeNumber: state.envelopesOpenedToday,
      type: 'SURPRISE' as const,
      title: `Kaya: ${candidate.cityMeta.name} · ${candidate.item.name}`,
      summary: leveledUp
        ? `Otomatik yatırım kuruldu ve şehir Sv.${candidate.nextLevel} oldu! (${formatTL(candidate.commissionCost)} komisyon)`
        : `Bütçe kotası dahilinde otomatik yatırım kuruldu (${formatTL(candidate.commissionCost)} komisyon).`,
      amountText: `-${formatTL(candidate.totalCost)}`,
      isPositive: true,
    });
  }

  const sameDay = currentBot.lastRunDay === targetDay;
  const nextUpgradesUsedToday = (sameDay ? currentBot.upgradesUsedToday ?? 0 : 0) + builtEntries.length;
  const nextBudgetSpentToday = roundCurrency(
    (sameDay ? currentBot.budgetSpentToday ?? 0 : 0) + spentThisCycle
  );

  let summaryText = '';
  if (builtEntries.length > 0) {
    const citySummary = builtEntries
      .map((e) => `${e.cityName} (${e.investmentName})`)
      .join(', ');
    summaryText = `${builtEntries.length} yükseltme tamamlandı: ${citySummary}.`;
  } else if (snapshot.remainingUpgrades === 0 || snapshot.remainingBudget <= 0) {
    summaryText = `Bugünkü %${Math.round(currentBot.budgetRatio * 100)} bütçe kotam doldu, kasanı koruyorum patron.`;
  } else {
    summaryText = `Seçili %${Math.round(currentBot.budgetRatio * 100)} bütçe kotası (${formatTL(snapshot.remainingBudget)}) sıradaki yatırım için yetersiz kaldı.`;
  }

  const nextBot: TurkeyAssistantBotState = {
    ...currentBot,
    lastRunDay: targetDay,
    upgradesUsedToday: nextUpgradesUsedToday,
    budgetSpentToday: nextBudgetSpentToday,
    totalUpgradesBuilt: (currentBot.totalUpgradesBuilt ?? 0) + builtEntries.length,
    totalInvestmentSpent: roundCurrency((currentBot.totalInvestmentSpent ?? 0) + investmentCostSum),
    totalFeesPaid: roundCurrency((currentBot.totalFeesPaid ?? 0) + commissionCostSum),
    lastRunSummary: summaryText,
    recentActions: [...[...builtEntries].reverse(), ...(currentBot.recentActions ?? [])].slice(0, 15),
  };

  const finalTurkey: TurkeyState = {
    ...currentTurkey,
    assistantBot: nextBot,
  };

  const report: TurkeyBotDailyReport | null =
    builtEntries.length > 0 || dailySalaryPaid > 0
      ? {
          botName: nextBot.name,
          upgradesCount: builtEntries.length,
          investmentCost: investmentCostSum,
          commissionCost: commissionCostSum,
          dailySalaryPaid,
          summary: summaryText,
        }
      : null;

  return {
    nextState: {
      ...state,
      cash: nextCash,
      bankBalance: nextBank,
      turkey: finalTurkey,
      stats: {
        ...state.stats,
        turkey: finalTurkey,
      },
      recentLogs: newLogs.slice(0, 30),
    },
    report,
  };
}

