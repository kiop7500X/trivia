import * as THREE from 'three';

export const GRID_SIZE = 16;
export const TILE_SIZE = 3.2;

export type BuildingType =
  | 'cottage'
  | 'villa'
  | 'townhouse'
  | 'tower'
  | 'shop'
  | 'road'
  | 'park'
  | 'fountain'
  | 'lamp'
  | 'pond'
  | 'cage';

export type HouseColorId =
  | 'cream'
  | 'sky'
  | 'terracotta'
  | 'mint'
  | 'sun'
  | 'slate'
  | 'coral'
  | 'lavender';

export type CityDayTime = 'day' | 'sunset' | 'night';

export interface HouseColorPalette {
  id: HouseColorId;
  labelAr: string;
  labelEn: string;
  wall: number;
  roof: number;
  trim: number;
  swatchHex: string;
}

export const HOUSE_COLORS: HouseColorPalette[] = [
  { id: 'cream', labelAr: 'كريمي', labelEn: 'Cream', wall: 0xf5efe0, roof: 0xb45309, trim: 0x78350f, swatchHex: '#f5efe0' },
  { id: 'sky', labelAr: 'سماوي', labelEn: 'Sky', wall: 0xdbeafe, roof: 0x1d4ed8, trim: 0x1e3a8a, swatchHex: '#60a5fa' },
  { id: 'terracotta', labelAr: 'تيراكوتا', labelEn: 'Terracotta', wall: 0xfde2d2, roof: 0xc2410c, trim: 0x7c2d12, swatchHex: '#ea580c' },
  { id: 'mint', labelAr: 'نعناعي', labelEn: 'Mint', wall: 0xd1fae5, roof: 0x047857, trim: 0x064e3b, swatchHex: '#34d399' },
  { id: 'sun', labelAr: 'ذهبي', labelEn: 'Sunny', wall: 0xfef3c7, roof: 0xd97706, trim: 0x92400e, swatchHex: '#fbbf24' },
  { id: 'slate', labelAr: 'رمادي حديث', labelEn: 'Modern Slate', wall: 0xe2e8f0, roof: 0x334155, trim: 0x0f172a, swatchHex: '#64748b' },
  { id: 'coral', labelAr: 'مرجاني', labelEn: 'Coral', wall: 0xffe4e6, roof: 0xbe123c, trim: 0x881337, swatchHex: '#fb7185' },
  { id: 'lavender', labelAr: 'لافندر', labelEn: 'Lavender', wall: 0xede9fe, roof: 0x6d28d9, trim: 0x4c1d95, swatchHex: '#a78bfa' },
];

export const COLOR_BY_ID: Record<HouseColorId, HouseColorPalette> = Object.fromEntries(
  HOUSE_COLORS.map((c) => [c.id, c])
) as Record<HouseColorId, HouseColorPalette>;

export interface BuildingDef {
  type: BuildingType;
  labelAr: string;
  labelEn: string;
  cost: number;
  popCap: number;
  incomePerFloor: number;
  isHouse: boolean;
  maxFloors: number;
  defaultFloors: number;
  accentHex: string;
}

export const BUILDING_DEFS: BuildingDef[] = [
  { type: 'cottage', labelAr: 'بيت صغير', labelEn: 'Cottage', cost: 120, popCap: 4, incomePerFloor: 8, isHouse: true, maxFloors: 2, defaultFloors: 1, accentHex: '#f59e0b' },
  { type: 'villa', labelAr: 'فيلا', labelEn: 'Villa', cost: 280, popCap: 8, incomePerFloor: 15, isHouse: true, maxFloors: 3, defaultFloors: 2, accentHex: '#0ea5e9' },
  { type: 'townhouse', labelAr: 'منزل صفّي', labelEn: 'Townhouse', cost: 220, popCap: 7, incomePerFloor: 12, isHouse: true, maxFloors: 4, defaultFloors: 2, accentHex: '#fb7185' },
  { type: 'tower', labelAr: 'برج سكني', labelEn: 'Tower', cost: 450, popCap: 16, incomePerFloor: 24, isHouse: true, maxFloors: 5, defaultFloors: 3, accentHex: '#8b5cf6' },
  { type: 'shop', labelAr: 'مقهى ومتجر', labelEn: 'Café & Shop', cost: 260, popCap: 2, incomePerFloor: 28, isHouse: true, maxFloors: 3, defaultFloors: 1, accentHex: '#10b981' },
  { type: 'road', labelAr: 'طريق', labelEn: 'Road', cost: 20, popCap: 0, incomePerFloor: 0, isHouse: false, maxFloors: 1, defaultFloors: 1, accentHex: '#64748b' },
  { type: 'park', labelAr: 'حديقة وأشجار', labelEn: 'Park', cost: 60, popCap: 0, incomePerFloor: 3, isHouse: false, maxFloors: 1, defaultFloors: 1, accentHex: '#22c55e' },
  { type: 'fountain', labelAr: 'ساحة ونافورة', labelEn: 'Plaza', cost: 180, popCap: 0, incomePerFloor: 6, isHouse: false, maxFloors: 1, defaultFloors: 1, accentHex: '#38bdf8' },
  { type: 'lamp', labelAr: 'عمود إنارة', labelEn: 'Lamp', cost: 35, popCap: 0, incomePerFloor: 0, isHouse: false, maxFloors: 1, defaultFloors: 1, accentHex: '#fde047' },
  { type: 'pond', labelAr: 'بركة ماء', labelEn: 'Pond', cost: 80, popCap: 0, incomePerFloor: 2, isHouse: false, maxFloors: 1, defaultFloors: 1, accentHex: '#06b6d4' },
  { type: 'cage', labelAr: 'قفص المشاغبين', labelEn: 'Town Cage', cost: 90, popCap: 0, incomePerFloor: 0, isHouse: false, maxFloors: 1, defaultFloors: 1, accentHex: '#94a3b8' },
];

export const BUILDING_BY_TYPE: Record<BuildingType, BuildingDef> = Object.fromEntries(
  BUILDING_DEFS.map((b) => [b.type, b])
) as Record<BuildingType, BuildingDef>;

export interface TileData {
  type: BuildingType;
  colorId: HouseColorId;
  floors: number;
  rot: number; // 0..3 quarter turns
}

export type PrankId =
  | 'tickle'
  | 'spin'
  | 'bounce'
  | 'zap'
  | 'pie'
  | 'freeze'
  | 'alarm'
  | 'shrink'
  | 'dizzy'
  | 'anvil';

export interface PrankDef {
  id: PrankId;
  labelAr: string;
  labelEn: string;
  burstAr: string;
  burstEn: string;
  duration: number;
  accentHex: string;
}

export const PRANK_DEFS: PrankDef[] = [
  { id: 'tickle', labelAr: 'دغدغة جنونية', labelEn: 'Tickle Attack', burstAr: 'هاهاها!', burstEn: 'HAHA!', duration: 2.8, accentHex: '#facc15' },
  { id: 'spin', labelAr: 'إعصار دوّار', labelEn: 'Tornado Spin', burstAr: 'وووش!', burstEn: 'WHOOSH!', duration: 2.6, accentHex: '#38bdf8' },
  { id: 'bounce', labelAr: 'نابض القفز', labelEn: 'Pogo Bounce', burstAr: 'بوينغ!', burstEn: 'BOING!', duration: 2.8, accentHex: '#4ade80' },
  { id: 'zap', labelAr: 'صعقة كرتونية', labelEn: 'Comic Zap', burstAr: 'زاااب!', burstEn: 'ZAP!', duration: 2.2, accentHex: '#fde047' },
  { id: 'pie', labelAr: 'كعكة في الوجه', labelEn: 'Cream Pie', burstAr: 'سبلات!', burstEn: 'SPLAT!', duration: 2.8, accentHex: '#f9a8d4' },
  { id: 'freeze', labelAr: 'مكعب الثلج', labelEn: 'Ice Cube', burstAr: 'بررر!', burstEn: 'BRRR!', duration: 3.6, accentHex: '#67e8f9' },
  { id: 'alarm', labelAr: 'المنبّه العملاق', labelEn: 'Mega Alarm', burstAr: 'رينننغ!', burstEn: 'RING!', duration: 2.4, accentHex: '#fb7185' },
  { id: 'shrink', labelAr: 'تقليص الحجم', labelEn: 'Shrink Ray', burstAr: 'بييييب!', burstEn: 'TINY!', duration: 3.8, accentHex: '#c084fc' },
  { id: 'dizzy', labelAr: 'جري بدوخة', labelEn: 'Dizzy Run', burstAr: 'آآآخ!', burstEn: 'DIZZY!', duration: 3.2, accentHex: '#fb923c' },
  { id: 'anvil', labelAr: 'سندان ثقيل', labelEn: '100T Anvil', burstAr: 'بونك!', burstEn: 'BONK!', duration: 3.0, accentHex: '#94a3b8' },
];

export interface CitizenMeta {
  id: string;
  name: string;
  inCage: boolean;
  punishCount: number;
}

export interface CitySave {
  tiles: Record<string, TileData>;
  citizenCount: number;
  citizensMeta?: CitizenMeta[];
  coins: number;
  dayTime: CityDayTime;
}

export const CITY_SAVE_KEY = 'saha_alasila_city_builder_v1';

export function tileKey(gx: number, gz: number): string {
  return `${gx},${gz}`;
}

export function gridToWorld(gx: number, gz: number): [number, number] {
  const half = (GRID_SIZE - 1) / 2;
  return [(gx - half) * TILE_SIZE, (gz - half) * TILE_SIZE];
}

export function createStarterCity(): CitySave {
  const tiles: Record<string, TileData> = {};
  const set = (gx: number, gz: number, type: BuildingType, colorId: HouseColorId = 'cream', floors = 1, rot = 0) => {
    tiles[tileKey(gx, gz)] = { type, colorId, floors, rot };
  };

  // Cross-roads leading into a lovely central town plaza
  for (let i = 4; i <= 11; i++) {
    set(i, 7, 'road');
    set(7, i, 'road');
  }
  set(7, 7, 'fountain');
  set(8, 7, 'fountain');

  // Cozy colorful neighborhood around the plaza
  set(5, 6, 'cottage', 'cream', 1, 0);
  set(6, 6, 'villa', 'sky', 2, 0);
  set(9, 6, 'townhouse', 'coral', 2, 0);
  set(10, 6, 'shop', 'mint', 1, 0);
  set(6, 8, 'tower', 'lavender', 3, 2);
  set(9, 8, 'cottage', 'sun', 1, 2);
  set(5, 8, 'park');
  set(10, 8, 'park');
  set(8, 5, 'pond');
  set(8, 6, 'cage');
  set(6, 5, 'lamp');
  set(9, 5, 'lamp');
  set(6, 9, 'lamp');
  set(9, 9, 'lamp');
  set(8, 9, 'park');
  set(4, 6, 'park');
  set(11, 8, 'villa', 'terracotta', 2, 2);

  return {
    tiles,
    citizenCount: 14,
    citizensMeta: Array.from({ length: 14 }, (_, i) => ({
      id: `cit-init-${i}`,
      name: '',
      inCage: false,
      punishCount: 0,
    })),
    coins: 5000,
    dayTime: 'day',
  };
}

export function loadCitySave(): CitySave {
  try {
    const raw = localStorage.getItem(CITY_SAVE_KEY);
    if (!raw) return createStarterCity();
    const p = JSON.parse(raw) as Partial<CitySave>;
    if (!p.tiles || typeof p.tiles !== 'object') return createStarterCity();
    const count = Math.max(0, Math.min(80, Number(p.citizenCount) || 0));
    const meta: CitizenMeta[] = Array.isArray(p.citizensMeta)
      ? p.citizensMeta.slice(0, count).map((m, i) => ({
          id: typeof m?.id === 'string' && m.id ? m.id : `cit-${i}-${Date.now()}`,
          name: typeof m?.name === 'string' ? m.name.slice(0, 20) : '',
          inCage: Boolean(m?.inCage),
          punishCount: Number(m?.punishCount) || 0,
        }))
      : [];
    return {
      tiles: p.tiles,
      citizenCount: count,
      citizensMeta: meta,
      coins: Math.max(0, Number(p.coins) || 5000),
      dayTime: p.dayTime === 'sunset' || p.dayTime === 'night' ? p.dayTime : 'day',
    };
  } catch {
    return createStarterCity();
  }
}

export function saveCityState(state: CitySave): void {
  try {
    localStorage.setItem(CITY_SAVE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

// ── Lightweight Web Audio City Synth SFX ──
let _cityAudio: AudioContext | null = null;
function cityCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!_cityAudio) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    _cityAudio = new Ctx();
  }
  if (_cityAudio.state === 'suspended') _cityAudio.resume().catch(() => {});
  return _cityAudio;
}

export const citySound = {
  place() {
    const ctx = cityCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(240, now);
    o.frequency.exponentialRampToValueAtTime(480, now + 0.08);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    o.connect(g).connect(ctx.destination);
    o.start(now);
    o.stop(now + 0.13);
  },
  edit() {
    const ctx = cityCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(520, now);
    o.frequency.exponentialRampToValueAtTime(660, now + 0.06);
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    o.connect(g).connect(ctx.destination);
    o.start(now);
    o.stop(now + 0.1);
  },
  slap() {
    const ctx = cityCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Crisp cartoon smack + skyward launching whistle
    const o1 = ctx.createOscillator();
    const g1 = ctx.createGain();
    o1.type = 'sawtooth';
    o1.frequency.setValueAtTime(220, now);
    o1.frequency.exponentialRampToValueAtTime(60, now + 0.08);
    g1.gain.setValueAtTime(0.18, now);
    g1.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    o1.connect(g1).connect(ctx.destination);
    o1.start(now);
    o1.stop(now + 0.1);

    const o2 = ctx.createOscillator();
    const g2 = ctx.createGain();
    o2.type = 'sine';
    o2.frequency.setValueAtTime(340, now + 0.06);
    o2.frequency.exponentialRampToValueAtTime(1650, now + 0.85);
    g2.gain.setValueAtTime(0.09, now + 0.06);
    g2.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    o2.connect(g2).connect(ctx.destination);
    o2.start(now + 0.06);
    o2.stop(now + 0.95);
  },
  citizen() {
    const ctx = cityCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523, 659, 784].forEach((f, idx) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(f, now + idx * 0.045);
      g.gain.setValueAtTime(0.065, now + idx * 0.045);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.045 + 0.12);
      o.connect(g).connect(ctx.destination);
      o.start(now + idx * 0.045);
      o.stop(now + idx * 0.045 + 0.13);
    });
  },
  demolish() {
    const ctx = cityCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(170, now);
    o.frequency.exponentialRampToValueAtTime(65, now + 0.16);
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    o.connect(g).connect(ctx.destination);
    o.start(now);
    o.stop(now + 0.19);
  },
  cage(locked: boolean) {
    const ctx = cityCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(locked ? 220 : 340, now);
    o.frequency.exponentialRampToValueAtTime(locked ? 110 : 520, now + 0.14);
    g.gain.setValueAtTime(0.075, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    o.connect(g).connect(ctx.destination);
    o.start(now);
    o.stop(now + 0.2);
  },
  prank(id: PrankId) {
    const ctx = cityCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    if (id === 'bounce' || id === 'tickle') {
      o.type = 'sine';
      o.frequency.setValueAtTime(300, now);
      o.frequency.exponentialRampToValueAtTime(760, now + 0.1);
      o.frequency.exponentialRampToValueAtTime(420, now + 0.2);
    } else if (id === 'zap' || id === 'alarm') {
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(id === 'zap' ? 880 : 620, now);
      o.frequency.linearRampToValueAtTime(id === 'zap' ? 240 : 940, now + 0.14);
      o.frequency.linearRampToValueAtTime(id === 'zap' ? 760 : 620, now + 0.26);
    } else if (id === 'shrink') {
      o.type = 'triangle';
      o.frequency.setValueAtTime(900, now);
      o.frequency.exponentialRampToValueAtTime(1400, now + 0.22);
    } else if (id === 'anvil') {
      o.type = 'triangle';
      o.frequency.setValueAtTime(280, now);
      o.frequency.exponentialRampToValueAtTime(62, now + 0.22);
    } else if (id === 'freeze') {
      o.type = 'sine';
      o.frequency.setValueAtTime(1180, now);
      o.frequency.exponentialRampToValueAtTime(1560, now + 0.18);
    } else {
      o.type = 'triangle';
      o.frequency.setValueAtTime(380, now);
      o.frequency.exponentialRampToValueAtTime(590, now + 0.18);
    }
    g.gain.setValueAtTime(0.085, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    o.connect(g).connect(ctx.destination);
    o.start(now);
    o.stop(now + 0.3);
  },
};

// Shared soft contact shadow disc for citizens
let _citShadowMat: THREE.MeshBasicMaterial | null = null;
let _citShadowGeo: THREE.CircleGeometry | null = null;
function getCitizenShadow() {
  if (!_citShadowMat) {
    const cv = document.createElement('canvas');
    cv.width = 64;
    cv.height = 64;
    const ctx = cv.getContext('2d');
    if (ctx) {
      const gr = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
      gr.addColorStop(0, 'rgba(0,0,0,0.42)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, 64, 64);
    }
    _citShadowMat = new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(cv),
      transparent: true,
      depthWrite: false,
    });
  }
  if (!_citShadowGeo) {
    _citShadowGeo = new THREE.CircleGeometry(0.28, 16);
    _citShadowGeo.rotateX(-Math.PI / 2);
  }
  return { mat: _citShadowMat, geo: _citShadowGeo };
}

export interface BuiltCitizen {
  id: string;
  name: string;
  inCage: boolean;
  punishCount: number;
  group: THREE.Group;
  bodyRoot: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  hitCylinder: THREE.Mesh;
  nameSprite: THREE.Sprite;
  burstSprite: THREE.Sprite;
  iceMesh: THREE.Mesh;
  anvilMesh: THREE.Mesh;
  ringMesh: THREE.Mesh;
  pieMesh: THREE.Mesh;
  x: number;
  z: number;
  tx: number;
  tz: number;
  speed: number;
  phase: number;
  prank: PrankId | null;
  prankTimer: number;
  prankDuration: number;
  dizzyCenterX: number;
  dizzyCenterZ: number;
  slappedToSun?: boolean;
  slapTime?: number;
  slapStartX?: number;
  slapStartZ?: number;
  slapTargetX?: number;
  slapTargetY?: number;
  slapTargetZ?: number;
}

function makeTextSprite(text: string, bgColor: string, textColor: string, scaleW = 1.6): THREE.Sprite {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 64;
  const ctx = cv.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 64);
    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.roundRect(10, 8, 236, 48, 22);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.font = 'bold 26px sans-serif';
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text.slice(0, 18), 128, 33);
  }
  const tex = new THREE.CanvasTexture(cv);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(scaleW, scaleW * 0.25, 1);
  return sp;
}

export function setCitizenNameLabel(c: BuiltCitizen, name: string, isInCage: boolean): void {
  const label = name.trim();
  c.name = label;
  c.inCage = isInCage;
  if (!label && !isInCage) {
    c.nameSprite.visible = false;
    return;
  }
  const display = isInCage ? (label ? `🔒 ${label}` : '🔒') : label;
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 64;
  const ctx = cv.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 64);
    ctx.fillStyle = isInCage ? 'rgba(185,28,28,0.92)' : 'rgba(15,23,42,0.88)';
    ctx.beginPath();
    ctx.roundRect(10, 8, 236, 48, 22);
    ctx.fill();
    ctx.strokeStyle = isInCage ? '#fca5a5' : '#fde047';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.font = 'bold 26px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(display.slice(0, 18), 128, 33);
  }
  const mat = c.nameSprite.material as THREE.SpriteMaterial;
  if (mat.map) mat.map.dispose();
  mat.map = new THREE.CanvasTexture(cv);
  mat.needsUpdate = true;
  c.nameSprite.visible = true;
}

export function setCitizenBurstLabel(c: BuiltCitizen, text: string, colorHex: string): void {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 72;
  const ctx = cv.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 72);
    ctx.fillStyle = colorHex;
    ctx.beginPath();
    ctx.roundRect(18, 8, 220, 56, 20);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.font = '900 32px sans-serif';
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text.slice(0, 12), 128, 37);
  }
  const mat = c.burstSprite.material as THREE.SpriteMaterial;
  if (mat.map) mat.map.dispose();
  mat.map = new THREE.CanvasTexture(cv);
  mat.needsUpdate = true;
  c.burstSprite.visible = true;
}

export function buildCitizenMesh(meta?: CitizenMeta): BuiltCitizen {
  const shirts = [0xef4444, 0x3b82f6, 0x10b981, 0xf59e0b, 0xec4899, 0x8b5cf6, 0x06b6d4, 0xffffff];
  const pantsList = [0x1e293b, 0x334155, 0x1d4ed8, 0x44403c, 0x3f6212];
  const skins = [0xf5d0b5, 0xe0ac69, 0xc68642, 0x8d5524, 0xf1c27d];
  const hairs = [0x1c1917, 0x451a03, 0x713f12, 0x3f3f46];

  const group = new THREE.Group();
  const bodyRoot = new THREE.Group();
  group.add(bodyRoot);

  const sh = getCitizenShadow();
  const sd = new THREE.Mesh(sh.geo, sh.mat);
  sd.position.y = 0.03;
  group.add(sd);

  const shirtMat = new THREE.MeshStandardMaterial({ color: shirts[Math.floor(Math.random() * shirts.length)], roughness: 0.72 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsList[Math.floor(Math.random() * pantsList.length)], roughness: 0.82 });
  const skinMat = new THREE.MeshStandardMaterial({ color: skins[Math.floor(Math.random() * skins.length)], roughness: 0.65 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairs[Math.floor(Math.random() * hairs.length)], roughness: 0.8 });

  const legGeo = new THREE.BoxGeometry(0.11, 0.28, 0.11);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.07, 0.14, 0);
  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.07, 0.14, 0);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.30, 0.16), shirtMat);
  torso.position.y = 0.42;
  torso.castShadow = true;

  const armGeo = new THREE.BoxGeometry(0.085, 0.26, 0.085);
  const leftArm = new THREE.Mesh(armGeo, shirtMat);
  leftArm.position.set(-0.18, 0.42, 0);
  const rightArm = new THREE.Mesh(armGeo, shirtMat);
  rightArm.position.set(0.18, 0.42, 0);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), skinMat);
  head.position.y = 0.70;
  head.castShadow = true;

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.15, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  );
  hair.position.set(0, 0.72, -0.01);

  bodyRoot.add(leftLeg, rightLeg, torso, leftArm, rightArm, head, hair);

  // Invisible generous click hitbox cylinder so clicking a walking citizen feels easy!
  const hitCylinder = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.45, 1.35, 8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitCylinder.position.y = 0.65;
  const id = meta?.id ?? `cit-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  hitCylinder.userData = { citizenId: id };
  group.add(hitCylinder);

  // Comic prank props (hidden unless active)
  const iceMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.98, 0.68),
    new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.52,
      roughness: 0.08,
      metalness: 0.15,
    })
  );
  iceMesh.position.y = 0.5;
  iceMesh.visible = false;
  group.add(iceMesh);

  const anvilMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.36, 0.44),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.65 })
  );
  anvilMesh.position.y = 2.6;
  anvilMesh.visible = false;
  group.add(anvilMesh);

  const ringMesh = new THREE.Mesh(
    new THREE.TorusGeometry(0.48, 0.055, 8, 24),
    new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.85 })
  );
  ringMesh.rotation.x = Math.PI / 2;
  ringMesh.position.y = 0.42;
  ringMesh.visible = false;
  group.add(ringMesh);

  const pieMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.19, 0.19, 0.09, 12),
    new THREE.MeshBasicMaterial({ color: 0xfffbeb })
  );
  pieMesh.rotation.x = Math.PI / 2;
  pieMesh.position.set(0, 0.72, 0.18);
  pieMesh.visible = false;
  bodyRoot.add(pieMesh);

  const nameSprite = makeTextSprite('', 'rgba(15,23,42,0.88)', '#ffffff', 1.65);
  nameSprite.position.y = 1.22;
  nameSprite.visible = false;
  group.add(nameSprite);

  const burstSprite = makeTextSprite('!', '#facc15', '#0f172a', 1.55);
  burstSprite.position.y = 1.68;
  burstSprite.visible = false;
  group.add(burstSprite);

  const citizen: BuiltCitizen = {
    id,
    name: meta?.name ?? '',
    inCage: meta?.inCage ?? false,
    punishCount: meta?.punishCount ?? 0,
    group,
    bodyRoot,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    hitCylinder,
    nameSprite,
    burstSprite,
    iceMesh,
    anvilMesh,
    ringMesh,
    pieMesh,
    x: 0,
    z: 0,
    tx: 0,
    tz: 0,
    speed: 1.55 + Math.random() * 0.85,
    phase: Math.random() * Math.PI * 2,
    prank: null,
    prankTimer: 0,
    prankDuration: 0,
    dizzyCenterX: 0,
    dizzyCenterZ: 0,
  };

  if (citizen.name || citizen.inCage) {
    setCitizenNameLabel(citizen, citizen.name, citizen.inCage);
  }
  return citizen;
}

/** Procedural charming 3D architectural builder for every City tile type */
export function buildCityTileMesh(data: TileData, isNight: boolean): THREE.Group {
  const group = new THREE.Group();
  const pal = COLOR_BY_ID[data.colorId] ?? HOUSE_COLORS[0];
  const wallMat = new THREE.MeshStandardMaterial({ color: pal.wall, roughness: 0.72 });
  const roofMat = new THREE.MeshStandardMaterial({ color: pal.roof, roughness: 0.58 });
  const trimMat = new THREE.MeshStandardMaterial({ color: pal.trim, roughness: 0.65 });
  const windowMat = new THREE.MeshBasicMaterial({ color: isNight ? 0xfef08a : 0x7dd3fc });
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 });

  // Subtle paved yard pad under every house/building
  const makeBasePad = (hex = 0xd6d3d1) => {
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(TILE_SIZE - 0.14, 0.12, TILE_SIZE - 0.14),
      new THREE.MeshStandardMaterial({ color: hex, roughness: 0.9 })
    );
    pad.position.y = 0.06;
    pad.receiveShadow = true;
    group.add(pad);
  };

  if (data.type === 'road') {
    const asphalt = new THREE.Mesh(
      new THREE.BoxGeometry(TILE_SIZE, 0.09, TILE_SIZE),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 })
    );
    asphalt.position.y = 0.045;
    asphalt.receiveShadow = true;
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    for (const o of [-0.7, 0.7]) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 0.62), stripeMat);
      s.position.set(0, 0.1, o);
      group.add(s);
    }
    group.add(asphalt);
  } else if (data.type === 'park') {
    makeBasePad(0x4ade80);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85, flatShading: true });
    for (const [tx, tz, sc] of [[-0.75, -0.65, 1.0], [0.72, -0.55, 0.85], [0.1, 0.75, 0.95]]) {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.85 * sc, 6), trunkMat);
      trunk.position.set(tx, 0.48 * sc, tz);
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.58 * sc, 0), leafMat);
      crown.position.set(tx, 1.15 * sc, tz);
      crown.castShadow = true;
      group.add(trunk, crown);
    }
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.18, 0.34), trimMat);
    bench.position.set(-0.65, 0.25, 0.68);
    group.add(bench);
  } else if (data.type === 'fountain') {
    makeBasePad(0xe7e5e4);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 0.38, 12), new THREE.MeshStandardMaterial({ color: 0xa8a29e, roughness: 0.75 }));
    rim.position.y = 0.28;
    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(0.92, 0.92, 0.16, 16),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.88 })
    );
    water.position.y = 0.42;
    const jet = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 1.05, 8),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.85 })
    );
    jet.position.y = 0.92;
    jet.name = 'fountainJet';
    group.add(rim, water, jet);
  } else if (data.type === 'pond') {
    makeBasePad(0x86efac);
    const water = new THREE.Mesh(
      new THREE.CylinderGeometry(1.22, 1.12, 0.1, 12),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.14, metalness: 0.25, transparent: true, opacity: 0.9 })
    );
    water.position.y = 0.13;
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.9, flatShading: true });
    for (const [rx, rz] of [[-1.0, 0.5], [1.0, -0.4], [0.5, 1.0]]) {
      const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26, 0), rockMat);
      r.position.set(rx, 0.2, rz);
      group.add(r);
    }
    group.add(water);
  } else if (data.type === 'lamp') {
    makeBasePad(0xd6d3d1);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 2.35, 8), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.7 }));
    pole.position.y = 1.24;
    pole.castShadow = true;
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 12, 10),
      new THREE.MeshBasicMaterial({ color: isNight ? 0xfef08a : 0xfffbeb })
    );
    bulb.position.y = 2.48;
    group.add(pole, bulb);
    if (isNight) {
      const glow = new THREE.Mesh(
        new THREE.SphereGeometry(0.62, 10, 8),
        new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.22 })
      );
      glow.position.y = 2.48;
      group.add(glow);
    }
  } else if (data.type === 'cottage') {
    makeBasePad(0xbef264);
    const h = 1.25 * data.floors;
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.15, h, 1.9), wallMat);
    body.position.y = 0.12 + h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.78, 1.15, 4), roofMat);
    roof.position.y = 0.12 + h + 0.56;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.72, 0.08), doorMat);
    door.position.set(0, 0.48, 0.96);
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.85, 0.32), trimMat);
    chimney.position.set(0.62, 0.12 + h + 0.55, -0.35);
    group.add(body, roof, door, chimney);
    for (let fl = 0; fl < data.floors; fl++) {
      for (const wx of [-0.62, 0.62]) {
        const w = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.38, 0.08), windowMat);
        w.position.set(wx, 0.72 + fl * 1.22, 0.96);
        group.add(w);
      }
    }
  } else if (data.type === 'villa') {
    makeBasePad(0xd9f99d);
    const h = 1.22 * data.floors;
    const main = new THREE.Mesh(new THREE.BoxGeometry(2.45, h, 2.15), wallMat);
    main.position.y = 0.12 + h / 2;
    main.castShadow = true;
    main.receiveShadow = true;
    const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.22, 2.38), roofMat);
    roofSlab.position.y = 0.12 + h + 0.11;
    roofSlab.castShadow = true;
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.78, 0.08), trimMat);
    door.position.set(-0.55, 0.51, 1.09);
    const pool = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.08, 0.65),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    pool.position.set(0.68, 0.16, 1.08);
    group.add(main, roofSlab, door, pool);
    for (let fl = 0; fl < data.floors; fl++) {
      for (const wx of [-0.72, 0, 0.72]) {
        const w = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.08), windowMat);
        w.position.set(wx, 0.8 + fl * 1.18, 1.08);
        group.add(w);
      }
      if (fl > 0) {
        const bal = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.26, 0.34), trimMat);
        bal.position.set(0, 0.25 + fl * 1.22, 1.22);
        group.add(bal);
      }
    }
  } else if (data.type === 'townhouse') {
    makeBasePad(0xd6d3d1);
    const h = 1.25 * data.floors;
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, h, 2.2), wallMat);
    body.position.y = 0.12 + h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.24, 2.38), roofMat);
    cornice.position.y = 0.12 + h + 0.12;
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.78, 0.08), doorMat);
    door.position.set(0, 0.51, 1.11);
    group.add(body, cornice, door);
    for (let fl = 0; fl < data.floors; fl++) {
      for (const wx of [-0.66, 0.66]) {
        const wF = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.08), windowMat);
        wF.position.set(wx, 0.78 + fl * 1.22, 1.11);
        const wB = wF.clone();
        wB.position.z = -1.11;
        group.add(wF, wB);
      }
    }
  } else if (data.type === 'tower') {
    makeBasePad(0xcbd5e1);
    const h = 1.48 * data.floors;
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.3, h, 2.3), wallMat);
    body.position.y = 0.12 + h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.28, 2.48), roofMat);
    cap.position.y = 0.12 + h + 0.14;
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 1.1, 8), trimMat);
    spire.position.y = 0.12 + h + 0.8;
    group.add(body, cap, spire);
    for (let fl = 0; fl < data.floors; fl++) {
      for (const wx of [-0.7, 0, 0.7]) {
        for (const side of [-1, 1]) {
          const wf = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.54, 0.08), windowMat);
          wf.position.set(wx, 0.88 + fl * 1.42, side * 1.16);
          const ws = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.54, 0.42), windowMat);
          ws.position.set(side * 1.16, 0.88 + fl * 1.42, wx);
          group.add(wf, ws);
        }
      }
    }
  } else if (data.type === 'shop') {
    makeBasePad(0xe2e8f0);
    const h = 1.32 * data.floors;
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.45, h, 2.15), wallMat);
    body.position.y = 0.12 + h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.24, 2.28), trimMat);
    roof.position.y = 0.12 + h + 0.12;
    const awning = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.16, 0.72), roofMat);
    awning.position.set(0, 1.08, 1.32);
    awning.rotation.x = 0.28;
    const storefront = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.75, 0.08), windowMat);
    storefront.position.set(0, 0.54, 1.09);
    group.add(body, roof, awning, storefront);
    for (let fl = 1; fl < data.floors; fl++) {
      for (const wx of [-0.65, 0.65]) {
        const w = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.08), windowMat);
        w.position.set(wx, 0.75 + fl * 1.28, 1.09);
        group.add(w);
      }
    }
  } else if (data.type === 'cage') {
    makeBasePad(0x94a3b8);
    const barMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.8 });
    const postMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.85 });
    const size = 1.22;
    const h = 2.05;
    // Four sturdy corner posts
    for (const [px, pz] of [[-size, -size], [size, -size], [-size, size], [size, size]]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, h, 0.16), postMat);
      post.position.set(px, 0.12 + h / 2, pz);
      post.castShadow = true;
      group.add(post);
    }
    // Iron bars around all 4 sides
    const barGeo = new THREE.CylinderGeometry(0.036, 0.036, h - 0.1, 6);
    for (let i = -2; i <= 2; i++) {
      const off = i * 0.42;
      for (const side of [-size, size]) {
        const bx = new THREE.Mesh(barGeo, barMat);
        bx.position.set(off, 0.12 + h / 2, side);
        const bz = new THREE.Mesh(barGeo, barMat);
        bz.position.set(side, 0.12 + h / 2, off);
        group.add(bx, bz);
      }
    }
    // Top roof frame + bars
    const roofRim = new THREE.Mesh(new THREE.BoxGeometry(size * 2 + 0.18, 0.14, size * 2 + 0.18), postMat);
    roofRim.position.y = 0.12 + h;
    group.add(roofRim);
    // Bright warning stripe on front gate
    const lockPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.36, 0.12),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.5 })
    );
    lockPlate.position.set(0, 1.05, size + 0.08);
    group.add(lockPlate);
  }

  group.rotation.y = data.rot * (Math.PI / 2);
  return group;
}
