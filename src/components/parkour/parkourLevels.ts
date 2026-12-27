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

export type MonsterKind = 'slime' | 'archer' | 'guard' | 'drone';

export interface ParkourMonsterSpawn {
  id: number;
  kind: MonsterKind;
  x: number;
  y: number;
  minX: number;
  maxX: number;
  hp: number;
  speed: number;
}

export interface ParkourOrbSpawn {
  id: number;
  x: number;
  y: number;
}

export interface ParkourCheckpoint {
  x: number;
  y: number;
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
  platforms: ParkourPlatform[];
  spikes: ParkourSpike[];
  monsters: ParkourMonsterSpawn[];
  orbs: ParkourOrbSpawn[];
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

// Fast deterministic PRNG so every stage 1..50 is identical and handcrafted-feeling
function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildParkourStage(stageNumberRaw: number): ParkourStage {
  const stageNumber = Math.max(1, Math.min(TOTAL_PARKOUR_STAGES, Math.floor(stageNumberRaw)));
  const biome = getBiomeForStage(stageNumber);

  // STAGE 50 — Epic Final Boss Arena: AZZOUZ
  if (stageNumber === TOTAL_PARKOUR_STAGES) {
    const platforms: ParkourPlatform[] = [
      // Grand Arena Floor
      { id: 1, x: 40, y: 560, w: 1480, h: 90, kind: 'solid' },
      // Left & Right Low Platforms
      { id: 2, x: 160, y: 430, w: 220, h: 26, kind: 'solid' },
      { id: 3, x: 1180, y: 430, w: 220, h: 26, kind: 'solid' },
      // Center High Throne Platform
      { id: 4, x: 640, y: 350, w: 280, h: 28, kind: 'solid' },
      // Flanking Bounce Pads to dodge AZZOUZ shockwaves & stomp his crown
      { id: 5, x: 430, y: 536, w: 110, h: 24, kind: 'bounce' },
      { id: 6, x: 1020, y: 536, w: 110, h: 24, kind: 'bounce' },
      // Moving Aerial Bridges for stylish escapes
      { id: 7, x: 390, y: 270, w: 140, h: 22, kind: 'moving', moveAxis: 'y', moveRange: 48, moveSpeed: 1.8, movePhase: 0 },
      { id: 8, x: 1030, y: 270, w: 140, h: 22, kind: 'moving', moveAxis: 'y', moveRange: 48, moveSpeed: 1.8, movePhase: Math.PI },
    ];

    // Two helpful initial trivia orbs inside the arena to reward healing/power
    const orbs: ParkourOrbSpawn[] = [
      { id: 1, x: 270, y: 382 },
      { id: 2, x: 1290, y: 382 },
    ];

    return {
      stageNumber: TOTAL_PARKOUR_STAGES,
      biome,
      length: 1600,
      killY: 900,
      spawnX: 200,
      spawnY: 510,
      goalX: 1440,
      goalY: 465,
      isBossStage: true,
      bossName: 'AZZOUZ',
      platforms,
      spikes: [],
      monsters: [],
      orbs,
      checkpoints: [],
    };
  }

  // Stages 1..49 — Progressively longer, richer, prettier action-parkour courses
  const rng = createRng(stageNumber * 9187 + 1337);
  const diff = (stageNumber - 1) / 48; // 0.0 -> 1.0

  const platformCount = Math.round(11 + diff * 13); // 11 platforms on Stage 1 up to 24 on Stage 49
  const platforms: ParkourPlatform[] = [];
  const spikes: ParkourSpike[] = [];
  const monsters: ParkourMonsterSpawn[] = [];
  const orbs: ParkourOrbSpawn[] = [];
  const checkpoints: ParkourCheckpoint[] = [];

  let nextPlatId = 1;
  let nextMonsterId = 1;
  let nextOrbId = 1;

  // Starting sanctuary platform
  const startW = 300;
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

  // Always place one early welcoming trivia orb on easy stages, or scattered on harder ones
  const targetOrbs = stageNumber <= 4 ? 2 : 3;
  const orbStepIndices = new Set<number>();
  for (let o = 0; o < targetOrbs; o++) {
    const idx = Math.max(
      1,
      Math.min(platformCount - 1, Math.round(((o + 0.65) / targetOrbs) * (platformCount - 1)))
    );
    orbStepIndices.add(idx);
  }

  const checkpointIndex = stageNumber >= 5 ? Math.floor(platformCount * 0.5) : -1;

  curX += startW;

  for (let i = 1; i <= platformCount; i++) {
    const isLast = i === platformCount;

    // Guaranteed-reachable jump gaps (player max single jump ~245px horiz, double jump ~430px horiz)
    const minGap = 78 + diff * 55;
    const maxGap = 128 + diff * 92;
    let gap = minGap + rng() * (maxGap - minGap);

    // Slight vertical rhythm (always inside comfortable screen band 230..570)
    const maxUp = 95 + diff * 35;
    const maxDown = 115;
    let deltaY = (rng() - 0.52) * (maxUp + maxDown);
    if (curY + deltaY < 240) deltaY = Math.abs(deltaY) * 0.7;
    if (curY + deltaY > 560) deltaY = -Math.abs(deltaY) * 0.7;

    // Pick platform type progressively
    let kind: PlatformKind = 'solid';
    const roll = rng();
    if (!isLast && i !== checkpointIndex) {
      if (stageNumber >= 2 && roll < 0.14 + diff * 0.18) {
        kind = 'moving';
      } else if (stageNumber >= 3 && roll < 0.25 + diff * 0.22) {
        kind = 'bounce';
      } else if (stageNumber >= 4 && roll < 0.34 + diff * 0.28) {
        kind = 'crumble';
      }
    }

    let w = isLast
      ? 310
      : i === checkpointIndex
        ? 250
        : kind === 'bounce'
          ? 125
          : kind === 'moving'
            ? Math.round(150 - diff * 34)
            : kind === 'crumble'
              ? Math.round(145 - diff * 30)
              : Math.round(255 - diff * 95 + rng() * 65);
    if (w < 112) w = 112;

    // Extra vertical climb after a bounce pad!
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
      h: isLast || i === checkpointIndex ? 50 : kind === 'moving' || kind === 'crumble' ? 24 : 36,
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
    if (i === checkpointIndex) {
      checkpoints.push({ x: nextX + w * 0.5, y: nextY });
    }

    // Trivia `?` Orb above this platform (higher for bounce pads)
    if (orbStepIndices.has(i) && !isLast) {
      orbs.push({
        id: nextOrbId++,
        x: nextX + w * 0.5,
        y: nextY - (kind === 'bounce' ? 115 : 64),
      });
    }

    // Hazards (spikes on wide solid platforms, never blocking spawn/goal/checkpoint)
    if (
      !isLast &&
      i !== checkpointIndex &&
      kind === 'solid' &&
      w >= 185 &&
      stageNumber >= 2 &&
      rng() < 0.25 + diff * 0.35
    ) {
      const spikeW = 36 + (diff > 0.5 && rng() < 0.5 ? 24 : 0);
      const sx = nextX + Math.round(w * 0.48 - spikeW * 0.5);
      spikes.push({ x: sx, y: nextY - 22, w: spikeW, h: 22 });
    }

    // Monsters! Placed safely on solid platforms + aerial drones in later stages
    const canPlaceGroundMonster =
      !isLast && i !== checkpointIndex && kind === 'solid' && w >= 155;
    const monsterChance = 0.48 + diff * 0.38;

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
      // Hovering Sky Drone between/above platforms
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

    // Occasional high bonus solid island on longer stages for fun verticality & extra orb feel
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
      if (orbs.length < targetOrbs + 1) {
        orbs.push({ id: nextOrbId++, x: highX + 75, y: highY - 52 });
      }
    }

    curX = nextX + w;
    curY = nextY;
  }

  const lastPlat = platforms.find((p) => p.x === platforms.reduce((mx, q) => Math.max(mx, q.x), 0)) ?? platforms[platforms.length - 1];

  return {
    stageNumber,
    biome,
    length: curX + 220,
    killY: 880,
    spawnX: 165,
    spawnY: 440,
    goalX: lastPlat.x + lastPlat.w * 0.62,
    goalY: lastPlat.y - 88,
    isBossStage: false,
    platforms,
    spikes,
    monsters,
    orbs,
    checkpoints,
  };
}
