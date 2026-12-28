export type ProductId =
  | 'bread'
  | 'milk'
  | 'cereal'
  | 'juice'
  | 'pasta'
  | 'water'
  | 'eggs'
  | 'cheese'
  | 'coffee'
  | 'chocolate'
  | 'cookies'
  | 'olive_oil';

export type ShelfKind = 'gondola' | 'bakery' | 'fridge';

export interface ProductDef {
  id: ProductId;
  nameAr: string;
  nameEn: string;
  category: 'bakery' | 'dairy' | 'grocery' | 'snacks';
  shelfKind: ShelfKind;
  boxQty: number;
  boxCost: number;
  marketPrice: number;
  color: string;
  accent: string;
  iconBg: string;
  licenseTier: number; // 0 = unlocked at start
  size: [number, number, number]; // width, height, depth in 3D meters
  shape: 'loaf' | 'carton' | 'box' | 'bottle' | 'jar' | 'tray';
}

export interface LicenseDef {
  tier: number;
  nameAr: string;
  nameEn: string;
  cost: number;
  requiredLevel: number;
  products: ProductId[];
}

export interface ExpansionDef {
  level: number;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  cost: number;
  requiredLevel: number;
}

export interface ShelfSlotState {
  id: string;
  productId: ProductId | null;
  count: number;
  maxCount: number;
  kind: ShelfKind;
  expansionLevel: number; // visible when storeExpansion >= this
  pos: [number, number, number]; // world position of shelf unit center
  rotY: number;
  bayIndex: number; // 0..2 vertical tier
}

export interface DeliveryBoxState {
  id: number;
  productId: ProductId;
  qty: number;
  x: number;
  z: number;
}

export interface SupermarketSave {
  cash: number;
  day: number;
  xp: number;
  level: number;
  storeExpansion: number; // 1..4
  unlockedLicenses: number[];
  hasCashier: boolean;
  hasRestocker: boolean;
  prices: Record<ProductId, number>;
  shelves: Array<{ id: string; productId: ProductId | null; count: number }>;
  shelfLayout?: Record<string, { x: number; z: number; rotY: number }>;
  boxes: DeliveryBoxState[];
  totalRevenue: number;
  totalCustomers: number;
  daysOpen: number;
}

export const SUPERMARKET_SAVE_KEY = 'saha_alasila_supermarket_v1';

export const PRODUCTS: ProductDef[] = [
  {
    id: 'bread',
    nameAr: 'خبز طازج',
    nameEn: 'Fresh Bread',
    category: 'bakery',
    shelfKind: 'bakery',
    boxQty: 8,
    boxCost: 12,
    marketPrice: 3.0,
    color: '#d97706',
    accent: '#fde68a',
    iconBg: '#78350f',
    licenseTier: 0,
    size: [0.32, 0.16, 0.19],
    shape: 'loaf',
  },
  {
    id: 'milk',
    nameAr: 'حليب طازج',
    nameEn: 'Fresh Milk',
    category: 'dairy',
    shelfKind: 'fridge',
    boxQty: 8,
    boxCost: 16,
    marketPrice: 3.5,
    color: '#f8fafc',
    accent: '#38bdf8',
    iconBg: '#0c4a6e',
    licenseTier: 0,
    size: [0.16, 0.3, 0.16],
    shape: 'carton',
  },
  {
    id: 'cereal',
    nameAr: 'كورن فليكس',
    nameEn: 'Cereal Box',
    category: 'grocery',
    shelfKind: 'gondola',
    boxQty: 8,
    boxCost: 22,
    marketPrice: 4.5,
    color: '#f59e0b',
    accent: '#ef4444',
    iconBg: '#9a3412',
    licenseTier: 0,
    size: [0.22, 0.31, 0.1],
    shape: 'box',
  },
  {
    id: 'juice',
    nameAr: 'عصير برتقال',
    nameEn: 'Orange Juice',
    category: 'dairy',
    shelfKind: 'fridge',
    boxQty: 8,
    boxCost: 18,
    marketPrice: 3.75,
    color: '#fb923c',
    accent: '#fef08a',
    iconBg: '#c2410c',
    licenseTier: 0,
    size: [0.14, 0.31, 0.14],
    shape: 'bottle',
  },
  {
    id: 'pasta',
    nameAr: 'معكرونة فاخرة',
    nameEn: 'Gold Pasta',
    category: 'grocery',
    shelfKind: 'gondola',
    boxQty: 10,
    boxCost: 20,
    marketPrice: 3.5,
    color: '#1d4ed8',
    accent: '#facc15',
    iconBg: '#1e3a8a',
    licenseTier: 1,
    size: [0.22, 0.27, 0.09],
    shape: 'box',
  },
  {
    id: 'water',
    nameAr: 'مياه معدنية',
    nameEn: 'Spring Water',
    category: 'dairy',
    shelfKind: 'fridge',
    boxQty: 12,
    boxCost: 14,
    marketPrice: 2.25,
    color: '#0ea5e9',
    accent: '#e0f2fe',
    iconBg: '#0369a1',
    licenseTier: 1,
    size: [0.13, 0.3, 0.13],
    shape: 'bottle',
  },
  {
    id: 'eggs',
    nameAr: 'بيض مزرعة',
    nameEn: 'Farm Eggs',
    category: 'dairy',
    shelfKind: 'fridge',
    boxQty: 8,
    boxCost: 24,
    marketPrice: 5.0,
    color: '#e7e5e4',
    accent: '#d97706',
    iconBg: '#57534e',
    licenseTier: 1,
    size: [0.28, 0.12, 0.19],
    shape: 'tray',
  },
  {
    id: 'cookies',
    nameAr: 'بسكويت مقرمش',
    nameEn: 'Choco Cookies',
    category: 'snacks',
    shelfKind: 'bakery',
    boxQty: 10,
    boxCost: 24,
    marketPrice: 4.25,
    color: '#92400e',
    accent: '#fcd34d',
    iconBg: '#451a03',
    licenseTier: 2,
    size: [0.24, 0.14, 0.14],
    shape: 'box',
  },
  {
    id: 'cheese',
    nameAr: 'جبن شيدر',
    nameEn: 'Aged Cheese',
    category: 'dairy',
    shelfKind: 'fridge',
    boxQty: 8,
    boxCost: 30,
    marketPrice: 6.25,
    color: '#facc15',
    accent: '#b45309',
    iconBg: '#854d0e',
    licenseTier: 2,
    size: [0.23, 0.14, 0.18],
    shape: 'tray',
  },
  {
    id: 'coffee',
    nameAr: 'قهوة عربية',
    nameEn: 'Roast Coffee',
    category: 'grocery',
    shelfKind: 'gondola',
    boxQty: 6,
    boxCost: 36,
    marketPrice: 9.0,
    color: '#451a03',
    accent: '#d6a46c',
    iconBg: '#290f02',
    licenseTier: 3,
    size: [0.16, 0.25, 0.16],
    shape: 'jar',
  },
  {
    id: 'chocolate',
    nameAr: 'شوكولاتة فاخرة',
    nameEn: 'Royal Cocoa',
    category: 'snacks',
    shelfKind: 'gondola',
    boxQty: 10,
    boxCost: 34,
    marketPrice: 5.75,
    color: '#6b21a8',
    accent: '#fde047',
    iconBg: '#3b0764',
    licenseTier: 3,
    size: [0.22, 0.28, 0.08],
    shape: 'box',
  },
  {
    id: 'olive_oil',
    nameAr: 'زيت زيتون بكر',
    nameEn: 'Olive Oil',
    category: 'grocery',
    shelfKind: 'gondola',
    boxQty: 6,
    boxCost: 48,
    marketPrice: 12.0,
    color: '#4d7c0f',
    accent: '#bef264',
    iconBg: '#1a2e05',
    licenseTier: 3,
    size: [0.14, 0.34, 0.14],
    shape: 'bottle',
  },
];

export const PRODUCT_BY_ID: Record<ProductId, ProductDef> = Object.fromEntries(
  PRODUCTS.map((p) => [p.id, p])
) as Record<ProductId, ProductDef>;

export const LICENSES: LicenseDef[] = [
  {
    tier: 1,
    nameAr: 'رخصة الأساسيات',
    nameEn: 'Essentials License',
    cost: 120,
    requiredLevel: 1,
    products: ['pasta', 'water', 'eggs'],
  },
  {
    tier: 2,
    nameAr: 'رخصة الأجبان والمخبوزات',
    nameEn: 'Bakery & Cheese License',
    cost: 260,
    requiredLevel: 2,
    products: ['cookies', 'cheese'],
  },
  {
    tier: 3,
    nameAr: 'رخصة المنتجات الفاخرة',
    nameEn: 'Gourmet License',
    cost: 480,
    requiredLevel: 3,
    products: ['coffee', 'chocolate', 'olive_oil'],
  },
];

export const EXPANSIONS: ExpansionDef[] = [
  {
    level: 2,
    nameAr: 'توسعة قسم المخبز والبقالة',
    nameEn: 'Bakery & Aisle Expansion',
    descAr: 'يفتح 3 رفوف جديدة لعرض منتجات إضافية ويزيد إقبال الزبائن.',
    descEn: 'Unlocks 3 new display shelves and boosts customer traffic.',
    cost: 220,
    requiredLevel: 2,
  },
  {
    level: 3,
    nameAr: 'توسعة قسم التبريد والمشروبات',
    nameEn: 'Chiller Wing Expansion',
    descAr: 'يفتح ثلاجتين ورفوف مخبوزات إضافية بسعة أكبر.',
    descEn: 'Unlocks 2 extra coolers and bakery racks for bigger stock.',
    cost: 460,
    requiredLevel: 3,
  },
  {
    level: 4,
    nameAr: 'هايبر ماركت كبير',
    nameEn: 'Grand Hypermarket Hall',
    descAr: 'أكبر توسعة للمحل! صف كامل من الرفوف الفاخرة وأعلى عدد زبائن.',
    descEn: 'Full grand hall with premium shelves and maximum shoppers.',
    cost: 850,
    requiredLevel: 4,
  },
];

export const CASHIER_COST = 320;
export const RESTOCKER_COST = 420;

export function xpForLevel(level: number): number {
  return 100 + (level - 1) * 140;
}

export interface ShelfUnitDef {
  unitId: string;
  kind: ShelfKind;
  expansionLevel: number;
  x: number;
  z: number;
  rotY: number;
  bays: number;
  maxPerBay: number;
  defaultProducts?: Array<ProductId | null>;
  defaultCounts?: number[];
}

export const SHELF_UNITS: ShelfUnitDef[] = [
  // Starter Store (Expansion Level 1)
  {
    unitId: 'bakery_1',
    kind: 'bakery',
    expansionLevel: 1,
    x: -5.2,
    z: -4.2,
    rotY: 0,
    bays: 2,
    maxPerBay: 8,
    defaultProducts: ['bread', 'bread'],
    defaultCounts: [6, 5],
  },
  {
    unitId: 'fridge_1',
    kind: 'fridge',
    expansionLevel: 1,
    x: -5.6,
    z: 0.4,
    rotY: Math.PI / 2,
    bays: 3,
    maxPerBay: 8,
    defaultProducts: ['milk', 'juice', 'milk'],
    defaultCounts: [6, 6, 4],
  },
  {
    unitId: 'gondola_1',
    kind: 'gondola',
    expansionLevel: 1,
    x: 0.6,
    z: -1.4,
    rotY: 0,
    bays: 3,
    maxPerBay: 8,
    defaultProducts: ['cereal', 'cereal', 'bread'],
    defaultCounts: [6, 5, 4],
  },

  // Expansion Level 2
  {
    unitId: 'gondola_2',
    kind: 'gondola',
    expansionLevel: 2,
    x: 0.6,
    z: 1.5,
    rotY: 0,
    bays: 3,
    maxPerBay: 8,
    defaultProducts: [null, null, null],
    defaultCounts: [0, 0, 0],
  },
  {
    unitId: 'bakery_2',
    kind: 'bakery',
    expansionLevel: 2,
    x: -1.2,
    z: -4.2,
    rotY: 0,
    bays: 2,
    maxPerBay: 8,
    defaultProducts: [null, null],
    defaultCounts: [0, 0],
  },
  {
    unitId: 'gondola_3',
    kind: 'gondola',
    expansionLevel: 2,
    x: 4.1,
    z: -4.2,
    rotY: 0,
    bays: 3,
    maxPerBay: 8,
    defaultProducts: [null, null, null],
    defaultCounts: [0, 0, 0],
  },

  // Expansion Level 3
  {
    unitId: 'fridge_2',
    kind: 'fridge',
    expansionLevel: 3,
    x: -5.6,
    z: -2.2,
    rotY: Math.PI / 2,
    bays: 3,
    maxPerBay: 8,
    defaultProducts: [null, null, null],
    defaultCounts: [0, 0, 0],
  },
  {
    unitId: 'gondola_4',
    kind: 'gondola',
    expansionLevel: 3,
    x: 4.5,
    z: -0.6,
    rotY: Math.PI / 2,
    bays: 3,
    maxPerBay: 8,
    defaultProducts: [null, null, null],
    defaultCounts: [0, 0, 0],
  },

  // Expansion Level 4 (Grand Hypermarket)
  {
    unitId: 'fridge_3',
    kind: 'fridge',
    expansionLevel: 4,
    x: 1.6,
    z: -4.4,
    rotY: 0,
    bays: 3,
    maxPerBay: 8,
    defaultProducts: [null, null, null],
    defaultCounts: [0, 0, 0],
  },
  {
    unitId: 'gondola_5',
    kind: 'gondola',
    expansionLevel: 4,
    x: 6.2,
    z: -1.6,
    rotY: Math.PI / 2,
    bays: 3,
    maxPerBay: 8,
    defaultProducts: [null, null, null],
    defaultCounts: [0, 0, 0],
  },
  {
    unitId: 'bakery_3',
    kind: 'bakery',
    expansionLevel: 4,
    x: 6.2,
    z: 1.8,
    rotY: -Math.PI / 2,
    bays: 2,
    maxPerBay: 8,
    defaultProducts: [null, null],
    defaultCounts: [0, 0],
  },
];

export function buildInitialShelves(): ShelfSlotState[] {
  const slots: ShelfSlotState[] = [];
  for (const unit of SHELF_UNITS) {
    for (let bay = 0; bay < unit.bays; bay++) {
      slots.push({
        id: `${unit.unitId}_b${bay}`,
        productId: unit.defaultProducts?.[bay] ?? null,
        count: unit.defaultCounts?.[bay] ?? 0,
        maxCount: unit.maxPerBay,
        kind: unit.kind,
        expansionLevel: unit.expansionLevel,
        pos: [unit.x, bay, unit.z],
        rotY: unit.rotY,
        bayIndex: bay,
      });
    }
  }
  return slots;
}

export function buildDefaultPrices(): Record<ProductId, number> {
  const out = {} as Record<ProductId, number>;
  for (const p of PRODUCTS) {
    out[p.id] = p.marketPrice;
  }
  return out;
}

export function defaultSave(): SupermarketSave {
  const slots = buildInitialShelves();
  return {
    cash: 250,
    day: 1,
    xp: 0,
    level: 1,
    storeExpansion: 1,
    unlockedLicenses: [0],
    hasCashier: false,
    hasRestocker: false,
    prices: buildDefaultPrices(),
    shelves: slots.map((s) => ({ id: s.id, productId: s.productId, count: s.count })),
    boxes: [
      { id: 1, productId: 'bread', qty: 8, x: -3.4, z: 7.4 },
      { id: 2, productId: 'milk', qty: 8, x: -2.1, z: 7.5 },
    ],
    totalRevenue: 0,
    totalCustomers: 0,
    daysOpen: 1,
  };
}

export function loadSupermarketSave(): SupermarketSave {
  try {
    const raw = localStorage.getItem(SUPERMARKET_SAVE_KEY);
    if (!raw) return defaultSave();
    const parsed = JSON.parse(raw) as Partial<SupermarketSave>;
    const def = defaultSave();
    const prices = { ...def.prices };
    if (parsed.prices && typeof parsed.prices === 'object') {
      for (const p of PRODUCTS) {
        const val = Number((parsed.prices as Record<string, unknown>)[p.id]);
        if (Number.isFinite(val) && val >= 0.5 && val <= 99) {
          prices[p.id] = Math.round(val * 4) / 4;
        }
      }
    }
    return {
      cash: Number.isFinite(parsed.cash) ? Math.max(0, Number(parsed.cash)) : def.cash,
      day: Math.max(1, Math.floor(Number(parsed.day) || 1)),
      xp: Math.max(0, Math.floor(Number(parsed.xp) || 0)),
      level: Math.max(1, Math.floor(Number(parsed.level) || 1)),
      storeExpansion: Math.max(1, Math.min(4, Math.floor(Number(parsed.storeExpansion) || 1))),
      unlockedLicenses: Array.isArray(parsed.unlockedLicenses)
        ? Array.from(new Set([0, ...parsed.unlockedLicenses.filter((n) => typeof n === 'number')]))
        : [0],
      hasCashier: Boolean(parsed.hasCashier),
      hasRestocker: Boolean(parsed.hasRestocker),
      prices,
      shelves: Array.isArray(parsed.shelves) ? parsed.shelves : def.shelves,
      shelfLayout:
        parsed.shelfLayout && typeof parsed.shelfLayout === 'object'
          ? parsed.shelfLayout
          : {},
      boxes: Array.isArray(parsed.boxes) ? parsed.boxes : def.boxes,
      totalRevenue: Math.max(0, Number(parsed.totalRevenue) || 0),
      totalCustomers: Math.max(0, Math.floor(Number(parsed.totalCustomers) || 0)),
      daysOpen: Math.max(1, Math.floor(Number(parsed.daysOpen) || 1)),
    };
  } catch {
    return defaultSave();
  }
}

export function saveSupermarketState(state: SupermarketSave): void {
  try {
    localStorage.setItem(SUPERMARKET_SAVE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

export function priceMood(price: number, marketPrice: number): 'great' | 'fair' | 'high' | 'gouge' {
  const ratio = price / marketPrice;
  if (ratio <= 0.96) return 'great';
  if (ratio <= 1.16) return 'fair';
  if (ratio <= 1.38) return 'high';
  return 'gouge';
}
