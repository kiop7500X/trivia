export type BiomeId = 'sky_ruins' | 'sunset_canyon' | 'emerald_gardens' | 'volcanic_towers' | 'royal_citadel';

export interface ParkourBiome {
  id: BiomeId;
  nameAr: string;
  nameEn: string;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  hillFar: string;
  hillNear: string;
  accent: string;
  platformTop: string;
  platformBody: string;
  platformEdge: string;
  movingColor: string;
  bounceColor: string;
  crumbleColor: string;
  particleColor: string;
  hazardColor: string;
  isDark: boolean;
}

export type PlatformKind = 'solid' | 'moving' | 'bounce' | 'crumble';

export interface ParkourPlatform {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: PlatformKind;
  moveAxis?: 'x' | 'y';
  moveRange?: number;
  moveSpeed?: number;
  movePhase?: number;
}

export interface ParkourSpike {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type WeaponId = 'blade' | 'axe' | 'spear' | 'bow' | 'blaster' | 'hammer';

export interface WeaponConfig {
  id: WeaponId;
  nameAr: string;
  nameEn: string;
  kind: 'melee' | 'ranged';
  damage: number;
  range: number;
  cooldown: number;
  dashSpeed: number;
  projSpeed?: number;
  projRadius?: number;
  color: string;
  glow: string;
  slotKey: number;
}

export const WEAPON_ORDER: WeaponId[] = ['blade', 'axe', 'spear', 'bow', 'blaster', 'hammer'];

export const WEAPONS: Record<WeaponId, WeaponConfig> = {
  blade: {
    id: 'blade',
    nameAr: 'سيف الحديد',
    nameEn: 'Iron Blade',
    kind: 'melee',
    damage: 28,
    range: 76,
    cooldown: 0.30,
    dashSpeed: 470,
    color: '#e2e8f0',
    glow: '#38bdf8',
    slotKey: 1,
  },
  axe: {
    id: 'axe',
    nameAr: 'فأس العاصفة',
    nameEn: 'Storm Axe',
    kind: 'melee',
    damage: 48,
    range: 92,
    cooldown: 0.42,
    dashSpeed: 410,
    color: '#f59e0b',
    glow: '#fde047',
    slotKey: 2,
  },
  spear: {
    id: 'spear',
    nameAr: 'رمح البرق',
    nameEn: 'Bolt Spear',
    kind: 'melee',
    damage: 40,
    range: 122,
    cooldown: 0.28,
    dashSpeed: 560,
    color: '#38bdf8',
    glow: '#bae6fd',
    slotKey: 3,
  },
  bow: {
    id: 'bow',
    nameAr: 'قوس النار',
    nameEn: 'Flame Bow',
    kind: 'ranged',
    damage: 38,
    range: 640,
    cooldown: 0.34,
    dashSpeed: 0,
    projSpeed: 740,
    projRadius: 9,
    color: '#fb923c',
    glow: '#fed7aa',
    slotKey: 4,
  },
  blaster: {
    id: 'blaster',
    nameAr: 'مدفع البلازما',
    nameEn: 'Pulse Blaster',
    kind: 'ranged',
    damage: 34,
    range: 720,
    cooldown: 0.22,
    dashSpeed: 0,
    projSpeed: 880,
    projRadius: 8,
    color: '#22d3ee',
    glow: '#a5f3fc',
    slotKey: 5,
  },
  hammer: {
    id: 'hammer',
    nameAr: 'مطرقة الرعد',
    nameEn: 'Thunder Hammer',
    kind: 'melee',
    damage: 66,
    range: 108,
    cooldown: 0.48,
    dashSpeed: 390,
    color: '#a855f7',
    glow: '#e9d5ff',
    slotKey: 6,
  },
};

export type MonsterKind =
  | 'slime'
  | 'archer'
  | 'guard'
  | 'drone'
  | 'armored_slime'
  | 'spike_golem'
  | 'iron_brute';

export interface ParkourMonsterSpawn {
  id: number;
  kind: MonsterKind;
  x: number;
  y: number;
  minX: number;
  maxX: number;
  hp: number;
  speed: number;
  noStomp?: boolean;
  isMiniBoss?: boolean;
  labelAr?: string;
  labelEn?: string;
}

export interface ParkourWeaponSpawn {
  id: number;
  x: number;
  y: number;
  weaponId: WeaponId;
}

export interface ParkourCheckpoint {
  x: number;
  y: number;
}

export interface BossConfig {
  stageNumber: number;
  tier: 1 | 2 | 3 | 4 | 5;
  name: string;
  hp: number;
  bodyColor: string;
  capeColor: string;
  accentColor: string;
  eyeColor: string;
  crownColor: string;
  speedMult: number;
  damage: number;
}

export const BOSS_CONFIGS: Record<number, BossConfig> = {
  10: {
    stageNumber: 10,
    tier: 1,
    name: 'SSL GUY',
    hp: 300,
    bodyColor: '#0f172a',
    capeColor: '#0369a1',
    accentColor: '#38bdf8',
    eyeColor: '#22d3ee',
    crownColor: '#7dd3fc',
    speedMult: 1.05,
    damage: 22,
  },
  20: {
    stageNumber: 20,
    tier: 2,
    name: 'THE SHADOW',
    hp: 400,
    bodyColor: '#18181b',
    capeColor: '#451a03',
    accentColor: '#f59e0b',
    eyeColor: '#fb923c',
    crownColor: '#fbbf24',
    speedMult: 1.18,
    damage: 25,
  },
  30: {
    stageNumber: 30,
    tier: 3,
    name: '???',
    hp: 500,
    bodyColor: '#062c22',
    capeColor: '#4c1d95',
    accentColor: '#34d399',
    eyeColor: '#f472b6',
    crownColor: '#a78bfa',
    speedMult: 1.32,
    damage: 28,
  },
  40: {
    stageNumber: 40,
    tier: 4,
    name: 'X',
    hp: 620,
    bodyColor: '#1c0609',
    capeColor: '#7f1d1d',
    accentColor: '#ef4444',
    eyeColor: '#fef08a',
    crownColor: '#fb7185',
    speedMult: 1.45,
    damage: 32,
  },
  50: {
    stageNumber: 50,
    tier: 5,
    name: 'AZZOUZ',
    hp: 760,
    bodyColor: '#1e1b4b',
    capeColor: '#581c87',
    accentColor: '#a855f7',
    eyeColor: '#f43f5e',
    crownColor: '#facc15',
    speedMult: 1.58,
    damage: 35,
  },
};

export function isBossStageNumber(stageNumber: number): boolean {
  return stageNumber in BOSS_CONFIGS;
}

export interface ParkourStage {
  stageNumber: number; // 1..50
  biome: ParkourBiome;
  length: number;
  killY: number;
  spawnX: number;
  spawnY: number;
  goalX: number;
  goalY: number;
  isBossStage: boolean;
  bossName?: string;
  bossConfig?: BossConfig;
  platforms: ParkourPlatform[];
  spikes: ParkourSpike[];
  monsters: ParkourMonsterSpawn[];
  weapons: ParkourWeaponSpawn[];
  checkpoints: ParkourCheckpoint[];
}

export const TOTAL_PARKOUR_STAGES = 50;

export const PARKOUR_BIOMES: Record<BiomeId, ParkourBiome> = {
  sky_ruins: {
    id: 'sky_ruins',
    nameAr: 'أطلال السماء',
    nameEn: 'Sky Ruins',
    skyTop: '#0f294a',
    skyMid: '#2563a8',
    skyBottom: '#7dd3fc',
    hillFar: '#1e3a5f',
    hillNear: '#274c77',
    accent: '#38bdf8',
    platformTop: '#a3e635',
    platformBody: '#64748b',
    platformEdge: '#334155',
    movingColor: '#0284c7',
    bounceColor: '#f59e0b',
    crumbleColor: '#94a3b8',
    particleColor: 'rgba(255,255,255,0.65)',
    hazardColor: '#f43f5e',
    isDark: false,
  },
  sunset_canyon: {
    id: 'sunset_canyon',
    nameAr: 'وادي الغروب',
    nameEn: 'Sunset Canyon',
    skyTop: '#3b102f',
    skyMid: '#b45309',
    skyBottom: '#fdba74',
    hillFar: '#5c1d2e',
    hillNear: '#7c2d12',
    accent: '#fb923c',
    platformTop: '#f59e0b',
    platformBody: '#9a3412',
    platformEdge: '#431407',
    movingColor: '#ea580c',
    bounceColor: '#facc15',
    crumbleColor: '#b45309',
    particleColor: 'rgba(254,215,170,0.6)',
    hazardColor: '#e11d48',
    isDark: true,
  },
  emerald_gardens: {
    id: 'emerald_gardens',
    nameAr: 'حدائق الزمرد',
    nameEn: 'Emerald Gardens',
    skyTop: '#062c22',
    skyMid: '#0f766e',
    skyBottom: '#6ee7b7',
    hillFar: '#064e3b',
    hillNear: '#065f46',
    accent: '#34d399',
    platformTop: '#4ade80',
    platformBody: '#3f6212',
    platformEdge: '#1a2e05',
    movingColor: '#14b8a6',
    bounceColor: '#fbbf24',
    crumbleColor: '#57534e',
    particleColor: 'rgba(167,243,208,0.65)',
    hazardColor: '#fb7185',
    isDark: true,
  },
  volcanic_towers: {
    id: 'volcanic_towers',
    nameAr: 'أبراج البركان',
    nameEn: 'Volcanic Towers',
    skyTop: '#190507',
    skyMid: '#581212',
    skyBottom: '#b91c1c',
    hillFar: '#2c0a0a',
    hillNear: '#450a0a',
    accent: '#f97316',
    platformTop: '#f97316',
    platformBody: '#292524',
    platformEdge: '#0c0a09',
    movingColor: '#dc2626',
    bounceColor: '#fde047',
    crumbleColor: '#57534e',
    particleColor: 'rgba(253,186,116,0.8)',
    hazardColor: '#ef4444',
    isDark: true,
  },
  royal_citadel: {
    id: 'royal_citadel',
    nameAr: 'قلعة عزوز الملكية',
    nameEn: 'Royal Citadel',
    skyTop: '#0b0720',
    skyMid: '#2e1065',
    skyBottom: '#6d28d9',
    hillFar: '#1e1b4b',
    hillNear: '#312e81',
    accent: '#eab308',
    platformTop: '#facc15',
    platformBody: '#1e1b4b',
    platformEdge: '#09061a',
    movingColor: '#8b5cf6',
    bounceColor: '#f59e0b',
    crumbleColor: '#6366f1',
    particleColor: 'rgba(253,224,71,0.75)',
    hazardColor: '#f43f5e',
    isDark: true,
  },
};

export function getBiomeForStage(stageNumber: number): ParkourBiome {
  if (stageNumber <= 10) return PARKOUR_BIOMES.sky_ruins;
  if (stageNumber <= 20) return PARKOUR_BIOMES.sunset_canyon;
  if (stageNumber <= 30) return PARKOUR_BIOMES.emerald_gardens;
  if (stageNumber <= 40) return PARKOUR_BIOMES.volcanic_towers;
  return PARKOUR_BIOMES.royal_citadel;
}

// Fast deterministic PRNG so every stage 1..50 is consistent and handcrafted-feeling
function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PICKUP_POOL: WeaponId[] = ['axe', 'spear', 'bow', 'blaster', 'hammer'];

export function buildParkourStage(stageNumberRaw: number): ParkourStage {
  const stageNumber = Math.max(1, Math.min(TOTAL_PARKOUR_STAGES, Math.floor(stageNumberRaw)));
  const biome = getBiomeForStage(stageNumber);

  // STAGES 10, 20, 30, 40, 50 — Escalating Boss Arenas!
  const bossConfig = BOSS_CONFIGS[stageNumber];
  if (bossConfig) {
    const platforms: ParkourPlatform[] = [
      { id: 1, x: 40, y: 560, w: 1480, h: 90, kind: 'solid' },
      { id: 2, x: 160, y: 430, w: 220, h: 26, kind: 'solid' },
      { id: 3, x: 1180, y: 430, w: 220, h: 26, kind: 'solid' },
      { id: 4, x: 640, y: 350, w: 280, h: 28, kind: 'solid' },
      { id: 5, x: 430, y: 536, w: 110, h: 24, kind: 'bounce' },
      { id: 6, x: 1020, y: 536, w: 110, h: 24, kind: 'bounce' },
      { id: 7, x: 390, y: 270, w: 140, h: 22, kind: 'moving', moveAxis: 'y', moveRange: 48, moveSpeed: 1.4 + bossConfig.tier * 0.25, movePhase: 0 },
      { id: 8, x: 1030, y: 270, w: 140, h: 22, kind: 'moving', moveAxis: 'y', moveRange: 48, moveSpeed: 1.4 + bossConfig.tier * 0.25, movePhase: Math.PI },
    ];

    const spikes: ParkourSpike[] =
      bossConfig.tier >= 3
        ? [
            { x: 580, y: 538, w: 36, h: 22 },
            { x: 944, y: 538, w: 36, h: 22 },
          ]
        : [];

    // Weapon crates inside Boss Arena!
    const w1 = PICKUP_POOL[(bossConfig.tier + 1) % PICKUP_POOL.length];
    const w2 = PICKUP_POOL[(bossConfig.tier + 3) % PICKUP_POOL.length];
    const weapons: ParkourWeaponSpawn[] = [
      { id: 1, x: 270, y: 382, weaponId: w1 },
      { id: 2, x: 1290, y: 382, weaponId: w2 },
    ];

    return {
      stageNumber,
      biome,
      length: 1600,
      killY: 900,
      spawnX: 200,
      spawnY: 510,
      goalX: 1440,
      goalY: 465,
      isBossStage: true,
      bossName: bossConfig.name,
      bossConfig,
      platforms,
      spikes,
      monsters: [],
      weapons,
      checkpoints: [],
    };
  }

  // Stages 1..49 — Action-parkour courses with Checkpoints, Weapons, and Un-stompable Armored Guardians!
  const rng = createRng(stageNumber * 9187 + 1337);
  const diff = (stageNumber - 1) / 48; // 0.0 -> 1.0

  const platformCount = Math.round(11 + diff * 13); // 11 -> 24
  const platforms: ParkourPlatform[] = [];
  const spikes: ParkourSpike[] = [];
  const monsters: ParkourMonsterSpawn[] = [];
  const weapons: ParkourWeaponSpawn[] = [];
  const checkpoints: ParkourCheckpoint[] = [];

  let nextPlatId = 1;
  let nextMonsterId = 1;
  let nextWeaponId = 1;

  // Starting sanctuary platform with a welcoming weapon crate nearby!
  const startW = 310;
  let curX = 60;
  let curY = 500;
  platforms.push({
    id: nextPlatId++,
    x: curX,
    y: curY,
    w: startW,
    h: 56,
    kind: 'solid',
  });

  // Always place one early weapon crate right on Stage 1..49 starting path!
  const startWeapon: WeaponId = PICKUP_POOL[(stageNumber - 1) % PICKUP_POOL.length];
  weapons.push({
    id: nextWeaponId++,
    x: curX + 245,
    y: curY - 46,
    weaponId: startWeapon,
  });

  // Additional weapon pickups scattered through the stage
  const targetWeapons = stageNumber <= 6 ? 2 : 3;
  const weaponStepIndices = new Set<number>();
  for (let wIdx = 0; wIdx < targetWeapons; wIdx++) {
    const idx = Math.max(
      2,
      Math.min(platformCount - 2, Math.round(((wIdx + 0.5) / targetWeapons) * (platformCount - 2)))
    );
    weaponStepIndices.add(idx);
  }

  // Checkpoints on EVERY non-boss stage! (1 checkpoint on short stages, 2 on longer stages)
  const checkpointIndices = new Set<number>();
  if (platformCount >= 16) {
    checkpointIndices.add(Math.floor(platformCount * 0.36));
    checkpointIndices.add(Math.floor(platformCount * 0.7));
  } else {
    checkpointIndices.add(Math.floor(platformCount * 0.5));
  }

  curX += startW;

  for (let i = 1; i <= platformCount; i++) {
    const isLast = i === platformCount;
    const isCheckpoint = checkpointIndices.has(i) && !isLast;

    // Guaranteed-reachable jump gaps
    const minGap = 78 + diff * 55;
    const maxGap = 128 + diff * 92;
    let gap = minGap + rng() * (maxGap - minGap);

    const maxUp = 95 + diff * 35;
    const maxDown = 115;
    let deltaY = (rng() - 0.52) * (maxUp + maxDown);
    if (curY + deltaY < 240) deltaY = Math.abs(deltaY) * 0.7;
    if (curY + deltaY > 560) deltaY = -Math.abs(deltaY) * 0.7;

    let kind: PlatformKind = 'solid';
    const roll = rng();
    if (!isLast && !isCheckpoint) {
      if (stageNumber >= 2 && roll < 0.14 + diff * 0.18) {
        kind = 'moving';
      } else if (stageNumber >= 3 && roll < 0.25 + diff * 0.22) {
        kind = 'bounce';
      } else if (stageNumber >= 4 && roll < 0.34 + diff * 0.28) {
        kind = 'crumble';
      }
    }

    // Final platform is wide enough to serve as a mini-arena for the Un-Stompable Guardian!
    let w = isLast
      ? 430
      : isCheckpoint
        ? 250
        : kind === 'bounce'
          ? 125
          : kind === 'moving'
            ? Math.round(150 - diff * 34)
            : kind === 'crumble'
              ? Math.round(145 - diff * 30)
              : Math.round(255 - diff * 95 + rng() * 65);
    if (w < 112) w = 112;

    let nextY = Math.round(curY + deltaY);
    if (i > 1 && platforms[platforms.length - 1].kind === 'bounce') {
      nextY = Math.max(220, curY - 125 - Math.round(rng() * 55));
      gap = Math.min(gap + 45, 290);
    }

    const nextX = Math.round(curX + gap);

    const plat: ParkourPlatform = {
      id: nextPlatId++,
      x: nextX,
      y: nextY,
      w,
      h: isLast || isCheckpoint ? 52 : kind === 'moving' || kind === 'crumble' ? 24 : 36,
      kind,
    };

    if (kind === 'moving') {
      const vertical = rng() < 0.42;
      plat.moveAxis = vertical ? 'y' : 'x';
      plat.moveRange = vertical ? 46 + Math.round(rng() * 38) : 52 + Math.round(rng() * 56);
      plat.moveSpeed = 1.2 + diff * 1.15 + rng() * 0.5;
      plat.movePhase = rng() * Math.PI * 2;
    }

    platforms.push(plat);

    // Checkpoint flag
    if (isCheckpoint) {
      checkpoints.push({ x: nextX + w * 0.5, y: nextY });
    }

    // Weapon Pickup Crate above this platform
    if (weaponStepIndices.has(i) && !isLast) {
      const wPick = PICKUP_POOL[(stageNumber + i) % PICKUP_POOL.length];
      weapons.push({
        id: nextWeaponId++,
        x: nextX + w * 0.5,
        y: nextY - (kind === 'bounce' ? 112 : 60),
        weaponId: wPick,
      });
    }

    // Hazards (spikes on wide solid platforms, never blocking spawn/goal/checkpoint)
    if (
      !isLast &&
      !isCheckpoint &&
      kind === 'solid' &&
      w >= 185 &&
      stageNumber >= 2 &&
      rng() < 0.25 + diff * 0.35
    ) {
      const spikeW = 36 + (diff > 0.5 && rng() < 0.5 ? 24 : 0);
      const sx = nextX + Math.round(w * 0.48 - spikeW * 0.5);
      spikes.push({ x: sx, y: nextY - 22, w: spikeW, h: 22 });
    }

    // Regular monsters on intermediate platforms
    const canPlaceGroundMonster =
      !isLast && !isCheckpoint && kind === 'solid' && w >= 155;
    const monsterChance = 0.45 + diff * 0.36;

    if (canPlaceGroundMonster && rng() < monsterChance) {
      const mRoll = rng();
      let mKind: MonsterKind = 'slime';
      if (stageNumber >= 12 && mRoll > 0.72) {
        mKind = 'guard';
      } else if (stageNumber >= 5 && mRoll > 0.42) {
        mKind = 'archer';
      }
      const mHp = mKind === 'guard' ? 55 + Math.round(diff * 35) : mKind === 'archer' ? 35 + Math.round(diff * 20) : 25 + Math.round(diff * 15);
      const mSpeed = mKind === 'slime' ? 72 + diff * 55 : mKind === 'guard' ? 52 + diff * 32 : 28;
      monsters.push({
        id: nextMonsterId++,
        kind: mKind,
        x: nextX + w * 0.65,
        y: nextY - 38,
        minX: nextX + 22,
        maxX: nextX + w - 22,
        hp: mHp,
        speed: mSpeed,
      });
    } else if (!isLast && stageNumber >= 8 && rng() < 0.16 + diff * 0.22) {
      const droneY = Math.max(150, nextY - 120 - Math.round(rng() * 35));
      monsters.push({
        id: nextMonsterId++,
        kind: 'drone',
        x: nextX + w * 0.5,
        y: droneY,
        minX: Math.max(120, nextX - 50),
        maxX: nextX + w + 50,
        hp: 30 + Math.round(diff * 20),
        speed: 85 + diff * 55,
      });
    }

    // Occasional high bonus island with an extra weapon pickup
    if (
      !isLast &&
      i > 1 &&
      i < platformCount - 1 &&
      i % 6 === 0 &&
      nextY > 360 &&
      rng() < 0.55
    ) {
      const highX = nextX + Math.round(w * 0.1);
      const highY = nextY - 135;
      platforms.push({
        id: nextPlatId++,
        x: highX,
        y: highY,
        w: 150,
        h: 22,
        kind: 'solid',
      });
      if (weapons.length < targetWeapons + 2) {
        weapons.push({
          id: nextWeaponId++,
          x: highX + 75,
          y: highY - 50,
          weaponId: PICKUP_POOL[(stageNumber + 2 + i) % PICKUP_POOL.length],
        });
      }
    }

    curX = nextX + w;
    curY = nextY;
  }

  // Last platform — Spawn the strong UN-STOMPABLE ARMORED GUARDIAN that MUST be defeated with a WEAPON!
  const lastPlat = platforms.find((p) => p.x === platforms.reduce((mx, q) => Math.max(mx, q.x), 0)) ?? platforms[platforms.length - 1];
  const guardianKind: MonsterKind =
    stageNumber <= 16 ? 'armored_slime' : stageNumber <= 32 ? 'spike_golem' : 'iron_brute';
  const guardianHp =
    guardianKind === 'armored_slime'
      ? Math.round(80 + stageNumber * 3.5)
      : guardianKind === 'spike_golem'
        ? Math.round(125 + (stageNumber - 16) * 4)
        : Math.round(180 + (stageNumber - 32) * 5);
  const guardianH = guardianKind === 'armored_slime' ? 54 : guardianKind === 'spike_golem' ? 62 : 66;
  const guardianLabelAr =
    guardianKind === 'armored_slime' ? 'سلايم مدرّع' : guardianKind === 'spike_golem' ? 'غولم الأشواك' : 'الوحش المدرّع';
  const guardianLabelEn =
    guardianKind === 'armored_slime' ? 'IRON SLIME' : guardianKind === 'spike_golem' ? 'SPIKE GOLEM' : 'IRON BRUTE';

  monsters.push({
    id: nextMonsterId++,
    kind: guardianKind,
    x: lastPlat.x + lastPlat.w * 0.44,
    y: lastPlat.y - guardianH,
    minX: lastPlat.x + 28,
    maxX: lastPlat.x + lastPlat.w - 110,
    hp: guardianHp,
    speed: 68 + diff * 48,
    noStomp: true,
    isMiniBoss: true,
    labelAr: guardianLabelAr,
    labelEn: guardianLabelEn,
  });

  return {
    stageNumber,
    biome,
    length: curX + 240,
    killY: 880,
    spawnX: 155,
    spawnY: 440,
    goalX: lastPlat.x + lastPlat.w * 0.80,
    goalY: lastPlat.y - 88,
    isBossStage: false,
    platforms,
    spikes,
    monsters,
    weapons,
    checkpoints,
  };
}
