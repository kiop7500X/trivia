import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ArrowLeft,
  ArrowRight,
  Crosshair,
  Heart,
  Plane,
  RotateCcw,
  Shield,
  Skull,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Language, ShooterWeaponId } from '../../types';
import {
  playEmptyClick,
  playGunshot,
  playHitmarkerSound,
  playJumpPadSound,
  playKillSound,
  playLevelUpSound,
  playPlayerHurtSound,
  playReloadSound,
  playWeaponSwitchSound,
} from '../../utils/shooterAudio';
import { WEAPON_BY_ID, type WeaponSpec } from './shooterWeapons';
import { buildWeaponViewModel, type BuiltViewModel } from './shooterModels';
import { LowHealthBloodOverlay } from './LowHealthBloodOverlay';
import { buildJumpPadMesh, type BuiltJumpPad } from './shooterMaps';

interface BattleRoyaleViewProps {
  lang: Language;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onBackToMenu: () => void;
  onExit: () => void;
}

type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
type ChestTier = 'wood' | 'blue' | 'gold';
type BrPhase = 'BUS' | 'DROP' | 'ALIVE' | 'VICTORY' | 'ELIMINATED';

interface RarityMeta {
  hex: number;
  labelAr: string;
  labelEn: string;
  dmgMult: number;
  borderClass: string;
  textClass: string;
  bgClass: string;
}

const RARITY_META: Record<Rarity, RarityMeta> = {
  common: {
    hex: 0xd4d4d8,
    labelAr: 'عادي',
    labelEn: 'Common',
    dmgMult: 1.0,
    borderClass: 'border-zinc-400',
    textClass: 'text-zinc-200',
    bgClass: 'bg-zinc-800/90',
  },
  uncommon: {
    hex: 0x4ade80,
    labelAr: 'جيد',
    labelEn: 'Uncommon',
    dmgMult: 1.15,
    borderClass: 'border-emerald-400',
    textClass: 'text-emerald-300',
    bgClass: 'bg-emerald-950/90',
  },
  rare: {
    hex: 0x38bdf8,
    labelAr: 'نادر',
    labelEn: 'Rare',
    dmgMult: 1.32,
    borderClass: 'border-sky-400',
    textClass: 'text-sky-300',
    bgClass: 'bg-sky-950/90',
  },
  epic: {
    hex: 0xc084fc,
    labelAr: 'أسطوري',
    labelEn: 'Epic',
    dmgMult: 1.5,
    borderClass: 'border-purple-400',
    textClass: 'text-purple-300',
    bgClass: 'bg-purple-950/90',
  },
  legendary: {
    hex: 0xfbbf24,
    labelAr: 'خرافي',
    labelEn: 'Legendary',
    dmgMult: 1.72,
    borderClass: 'border-amber-400',
    textClass: 'text-amber-300',
    bgClass: 'bg-amber-950/90',
  },
};

interface BrSlotItem {
  weaponId: ShooterWeaponId;
  rarity: Rarity;
  mag: number;
  reserve: number;
}

interface AABB {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  maxY: number;
}

interface LandmarkDef {
  id: string;
  kind: 'house' | 'tower' | 'ruin';
  x: number;
  z: number;
  w: number;
  d: number;
  roofHex: number;
  wallHex: number;
  nameAr: string;
  nameEn: string;
}

interface ChestEntity {
  id: number;
  tier: ChestTier;
  pos: THREE.Vector3;
  opened: boolean;
  lidPivot: THREE.Group;
  beam: THREE.Mesh;
}

interface LootEntity {
  id: number;
  kind: 'weapon' | 'medkit';
  weaponId?: ShooterWeaponId;
  rarity?: Rarity;
  pos: THREE.Vector3;
  mesh: THREE.Group;
  picked: boolean;
  bob: number;
}

interface BotEntity {
  id: number;
  name: string;
  state: 'BUS' | 'GLIDE' | 'GROUND' | 'DEAD';
  dropTime: number;
  landTarget: THREE.Vector2;
  pos: THREE.Vector3;
  velY: number;
  yaw: number;
  hp: number;
  maxHp: number;
  weaponId: ShooterWeaponId;
  rarity: Rarity;
  fireCd: number;
  moveTarget: THREE.Vector2;
  retargetTimer: number;
  kills: number;
  color: THREE.Color;
}

interface KillFeedEntry {
  id: number;
  killer: string;
  victim: string;
  weapon: string;
  isPlayerKiller: boolean;
  isPlayerVictim: boolean;
}

const ISLAND_HALF = 148;
const ISLAND_RADIUS = 136;
const BUS_HEIGHT = 78;
const EYE_HEIGHT = 1.68;
const GRAVITY = 24;
const JUMP_SPEED = 9.0;
const WALK_SPEED = 7.4;
const SPRINT_SPEED = 11.4;
const MAX_BOTS = 99;
const TOTAL_PLAYERS = 100;

const CHEST_POOLS: Record<ChestTier, Array<{ id: ShooterWeaponId; rarity: Rarity }>> = {
  wood: [
    { id: 'glock17', rarity: 'common' },
    { id: 'usp', rarity: 'common' },
    { id: 'mp5', rarity: 'common' },
    { id: 'nova', rarity: 'common' },
    { id: 'ak47', rarity: 'uncommon' },
    { id: 'm870', rarity: 'uncommon' },
    { id: 'mp7', rarity: 'uncommon' },
  ],
  blue: [
    { id: 'm4a1', rarity: 'rare' },
    { id: 'p90', rarity: 'rare' },
    { id: 'famas', rarity: 'rare' },
    { id: 'spas12', rarity: 'rare' },
    { id: 'vector', rarity: 'epic' },
    { id: 'aug', rarity: 'epic' },
    { id: 'sr25', rarity: 'epic' },
  ],
  gold: [
    { id: 'scar', rarity: 'legendary' },
    { id: 'awp', rarity: 'legendary' },
    { id: 'barrett', rarity: 'legendary' },
    { id: 'aa12', rarity: 'epic' },
    { id: 'm249', rarity: 'legendary' },
    { id: 'deagle', rarity: 'epic' },
  ],
};

const BOT_NAMES = [
  'Shadow', 'Viper', 'Frost', 'Blaze', 'Titan', 'Falcon', 'Rogue', 'Nova', 'Ghost', 'Wolf',
  'Storm', 'Hawk', 'Raven', 'Lynx', 'Cobra', 'Apex', 'Orbit', 'Drift', 'Pulse', 'Echo',
  'Spike', 'Blade', 'Comet', 'Onyx', 'Cobalt', 'Ember', 'Zenith', 'Striker', 'Hunter', 'Phantom',
  'Ranger', 'Kodiak', 'Cipher', 'Sable', 'Glacier', 'Vortex', 'Bullet', 'Atlas', 'Spartan', 'Nomad',
  'Orion', 'Jagger', 'Maverick', 'Turbo', 'Rocket', 'Brim', 'Claw', 'Fang', 'Dagger', 'Flint',
];

const BOT_PALETTE = [
  0xef4444, 0x3b82f6, 0x10b981, 0xf59e0b, 0x8b5cf6, 0xec4899, 0x14b8a6, 0xf97316, 0x6366f1, 0xeab308,
];

const STORM_PHASES = [
  { waitSec: 32, shrinkSec: 22, targetRadius: 105, dps: 2 },
  { waitSec: 26, shrinkSec: 20, targetRadius: 68, dps: 4 },
  { waitSec: 22, shrinkSec: 18, targetRadius: 38, dps: 6 },
  { waitSec: 18, shrinkSec: 16, targetRadius: 16, dps: 9 },
  { waitSec: 14, shrinkSec: 14, targetRadius: 3, dps: 14 },
];

const LANDMARKS: LandmarkDef[] = [
  // Central Stone Ruin Citadel
  { id: 'citadel', kind: 'ruin', x: 0, z: 0, w: 18, d: 18, roofHex: 0x64748b, wallHex: 0xcbd5e1, nameAr: 'قلعة الوسط', nameEn: 'Central Ruins' },
  // Pleasant Village (NW)
  { id: 'nw1', kind: 'house', x: -58, z: -52, w: 10, d: 8, roofHex: 0xb91c1c, wallHex: 0xf1ead8, nameAr: 'قرية الشمال', nameEn: 'North Village' },
  { id: 'nw2', kind: 'house', x: -40, z: -60, w: 9, d: 8, roofHex: 0x1d4ed8, wallHex: 0xede6d6, nameAr: 'قرية الشمال', nameEn: 'North Village' },
  { id: 'nw3', kind: 'tower', x: -64, z: -32, w: 5.5, d: 5.5, roofHex: 0x78350f, wallHex: 0xa16207, nameAr: 'برج المراقبة', nameEn: 'Watchtower' },
  // Sunny Docks (NE)
  { id: 'ne1', kind: 'house', x: 56, z: -48, w: 11, d: 8, roofHex: 0x0f766e, wallHex: 0xf4eee0, nameAr: 'بيوت الشرق', nameEn: 'East Cottages' },
  { id: 'ne2', kind: 'house', x: 74, z: -36, w: 9, d: 7, roofHex: 0xd97706, wallHex: 0xf5ecd7, nameAr: 'بيوت الشرق', nameEn: 'East Cottages' },
  { id: 'ne3', kind: 'tower', x: 38, z: -68, w: 5.5, d: 5.5, roofHex: 0x713f12, wallHex: 0x92400e, nameAr: 'برج الساحل', nameEn: 'Coast Tower' },
  // Timber Outpost (SW)
  { id: 'sw1', kind: 'house', x: -54, z: 54, w: 10, d: 9, roofHex: 0x9a3412, wallHex: 0xf1e7d5, nameAr: 'مخيم الغرب', nameEn: 'West Outpost' },
  { id: 'sw2', kind: 'house', x: -72, z: 34, w: 9, d: 7, roofHex: 0x475569, wallHex: 0xe7dfd0, nameAr: 'مخيم الغرب', nameEn: 'West Outpost' },
  { id: 'sw3', kind: 'tower', x: -30, z: 72, w: 5.5, d: 5.5, roofHex: 0x7c2d12, wallHex: 0x9a3412, nameAr: 'برج الجنوب', nameEn: 'South Tower' },
  // Amber Ridge (SE)
  { id: 'se1', kind: 'house', x: 52, z: 54, w: 10, d: 8, roofHex: 0xbe123c, wallHex: 0xf3ecdc, nameAr: 'تلة العنبر', nameEn: 'Amber Ridge' },
  { id: 'se2', kind: 'house', x: 72, z: 42, w: 9, d: 8, roofHex: 0x1e40af, wallHex: 0xf0e7d6, nameAr: 'تلة العنبر', nameEn: 'Amber Ridge' },
  { id: 'se3', kind: 'house', x: 26, z: 42, w: 8.5, d: 7.5, roofHex: 0x047857, wallHex: 0xede6d8, nameAr: 'كوخ المرج', nameEn: 'Meadow Cabin' },
  { id: 'nc1', kind: 'house', x: -24, z: -26, w: 8.5, d: 7.5, roofHex: 0xb45309, wallHex: 0xf3ead8, nameAr: 'مزرعة الوسط', nameEn: 'Hill Farm' },
  { id: 'sc1', kind: 'tower', x: 32, z: -18, w: 5.5, d: 5.5, roofHex: 0x78350f, wallHex: 0xa16207, nameAr: 'برج التل', nameEn: 'Ridge Tower' },
];

// Deterministic undulating coastal island heightmap
function brTerrainHeight(x: number, z: number): number {
  const dist = Math.hypot(x, z);
  const hillA = Math.sin(x * 0.032) * Math.cos(z * 0.028) * 3.8;
  const hillB = Math.sin(x * 0.068 + 1.4) * Math.sin(z * 0.062 + 0.7) * 1.4;
  const ridge = Math.exp(-(dist * dist) / 2600) * 3.2;
  let h = 2.6 + hillA + hillB + ridge;

  // Flatten slightly under landmarks so houses never float or sink
  for (let i = 0; i < LANDMARKS.length; i++) {
    const lm = LANDMARKS[i];
    const d = Math.hypot(x - lm.x, z - lm.z);
    if (d < 13) {
      const flatH = lm.kind === 'ruin' ? 5.2 : 2.8;
      const t = Math.max(0, Math.min(1, (13 - d) / 6));
      h = h * (1 - t) + flatH * t;
    }
  }

  // Taper down smoothly into sandy beaches & ocean perimeter
  if (dist > ISLAND_RADIUS - 26) {
    const coastT = Math.min(1, (dist - (ISLAND_RADIUS - 26)) / 28);
    h = h * (1 - coastT) + -2.8 * coastT;
  }
  return h;
}

function makeGrassTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#4e8a42';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const g = 115 + Math.floor(Math.random() * 55);
    ctx.fillStyle = `rgba(${58 + Math.floor(Math.random() * 24)},${g},${42 + Math.floor(Math.random() * 24)},0.35)`;
    ctx.fillRect(x, y, 2, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(18, 18);
  return tex;
}

function buildSkyBus(): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.45, metalness: 0.25 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4, metalness: 0.2 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.15, metalness: 0.6 });
  const balloonMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.72, metalness: 0.0 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.72, metalness: 0.0 });

  // Main bus chassis
  const hull = new THREE.Mesh(new THREE.BoxGeometry(5.2, 4.2, 13.0), bodyMat);
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.7, 13.6), trimMat);
  bumper.position.y = -1.6;
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(5.32, 0.55, 13.1), trimMat);
  stripe.position.y = 0.2;
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.5, 0.25), glassMat);
  windshield.position.set(0, 0.9, -6.5);
  const sideWinL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.25, 10.6), glassMat);
  sideWinL.position.set(-2.62, 0.9, 0);
  const sideWinR = sideWinL.clone();
  sideWinR.position.x = 2.62;

  // Tail turbine
  const turbine = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 2.2, 12), trimMat);
  turbine.rotation.x = Math.PI / 2;
  turbine.position.set(0, -0.2, 7.4);
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.95, 2.8, 10),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  flame.rotation.x = Math.PI / 2;
  flame.position.set(0, -0.2, 9.6);

  // Hot-air balloon overhead
  const balloon = new THREE.Mesh(new THREE.SphereGeometry(6.8, 16, 14), balloonMat);
  balloon.scale.set(1.0, 1.25, 1.0);
  balloon.position.y = 14.5;
  const band = new THREE.Mesh(new THREE.TorusGeometry(6.75, 0.65, 10, 20), stripeMat);
  band.rotation.x = Math.PI / 2;
  band.position.y = 14.5;

  // Cables
  const cableMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 });
  for (const sx of [-1.8, 1.8]) {
    for (const sz of [-3.2, 3.2]) {
      const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 9.5, 5), cableMat);
      cable.position.set(sx, 6.4, sz);
      g.add(cable);
    }
  }

  g.add(hull, bumper, stripe, windshield, sideWinL, sideWinR, turbine, flame, balloon, band);
  return g;
}

function buildChestMesh(tier: ChestTier): { group: THREE.Group; lidPivot: THREE.Group; beam: THREE.Mesh } {
  const group = new THREE.Group();
  const baseHex = tier === 'gold' ? 0xd97706 : tier === 'blue' ? 0x0284c7 : 0x78350f;
  const trimHex = tier === 'gold' ? 0xfef08a : tier === 'blue' ? 0x7dd3fc : 0x94a3b8;
  const beamHex = tier === 'gold' ? 0xfbbf24 : tier === 'blue' ? 0x38bdf8 : 0x4ade80;

  const baseMat = new THREE.MeshStandardMaterial({
    color: baseHex,
    roughness: tier === 'wood' ? 0.85 : 0.35,
    metalness: tier === 'wood' ? 0.1 : 0.7,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: trimHex,
    emissive: beamHex,
    emissiveIntensity: tier === 'gold' ? 0.55 : tier === 'blue' ? 0.35 : 0.15,
    roughness: 0.25,
    metalness: 0.8,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.56, 0.78), baseMat);
  body.position.y = 0.28;
  const strap = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.12, 0.82), trimMat);
  strap.position.y = 0.52;
  const lock = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.1), trimMat);
  lock.position.set(0, 0.48, 0.41);

  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.56, -0.39);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.26, 0.78), baseMat);
  lid.position.set(0, 0.13, 0.39);
  const lidTrim = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 0.16), trimMat);
  lidTrim.position.set(0, 0.26, 0.39);
  lidPivot.add(lid, lidTrim);

  // Beacon pillar so chests are easy & exciting to spot!
  const beamHeight = tier === 'gold' ? 14 : tier === 'blue' ? 9 : 4.5;
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.36, beamHeight, 10, 1, true),
    new THREE.MeshBasicMaterial({
      color: beamHex,
      transparent: true,
      opacity: tier === 'gold' ? 0.34 : tier === 'blue' ? 0.25 : 0.14,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  beam.position.y = beamHeight * 0.5;

  group.add(body, strap, lock, lidPivot, beam);
  return { group, lidPivot, beam };
}

function buildLootMesh(kind: 'weapon' | 'medkit', rarity?: Rarity): THREE.Group {
  const g = new THREE.Group();
  if (kind === 'medkit') {
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.42, 0.5),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 })
    );
    const crossA = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.08, 0.08),
      new THREE.MeshBasicMaterial({ color: 0x10b981 })
    );
    crossA.position.y = 0.22;
    const crossB = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.08, 0.32),
      new THREE.MeshBasicMaterial({ color: 0x10b981 })
    );
    crossB.position.y = 0.22;
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.56, 16),
      new THREE.MeshBasicMaterial({ color: 0x34d399, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = -0.22;
    g.add(box, crossA, crossB, halo);
    return g;
  }

  const meta = RARITY_META[rarity ?? 'common'];
  const barrel = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.16, 0.92),
    new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.4, metalness: 0.7 })
  );
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.2, 0.46),
    new THREE.MeshStandardMaterial({
      color: meta.hex,
      emissive: meta.hex,
      emissiveIntensity: 0.45,
      roughness: 0.3,
    })
  );
  body.position.z = 0.14;
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.38, 0.52, 16),
    new THREE.MeshBasicMaterial({ color: meta.hex, side: THREE.DoubleSide, transparent: true, opacity: 0.7 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = -0.26;
  g.add(barrel, body, ring);
  return g;
}

function buildLandmarkMesh(lm: LandmarkDef, colliders: AABB[]): THREE.Group {
  const g = new THREE.Group();
  const baseY = brTerrainHeight(lm.x, lm.z);
  g.position.set(lm.x, baseY, lm.z);

  const wallMat = new THREE.MeshStandardMaterial({ color: lm.wallHex, roughness: 0.85 });
  const roofMat = new THREE.MeshStandardMaterial({ color: lm.roofHex, roughness: 0.72 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.2, metalness: 0.4 });

  if (lm.kind === 'house') {
    const h = 4.2;
    const t = 0.45;
    // Foundation deck
    const floor = new THREE.Mesh(new THREE.BoxGeometry(lm.w + 0.6, 0.5, lm.d + 0.6), trimMat);
    floor.position.y = 0.2;
    g.add(floor);

    // Back wall
    const back = new THREE.Mesh(new THREE.BoxGeometry(lm.w, h, t), wallMat);
    back.position.set(0, h / 2 + 0.35, -lm.d / 2 + t / 2);
    // Left / Right walls
    const left = new THREE.Mesh(new THREE.BoxGeometry(t, h, lm.d), wallMat);
    left.position.set(-lm.w / 2 + t / 2, h / 2 + 0.35, 0);
    const right = left.clone();
    right.position.x = lm.w / 2 - t / 2;
    // Front wall split for wide doorway
    const segW = (lm.w - 2.8) / 2;
    const frontL = new THREE.Mesh(new THREE.BoxGeometry(segW, h, t), wallMat);
    frontL.position.set(-lm.w / 2 + segW / 2, h / 2 + 0.35, lm.d / 2 - t / 2);
    const frontR = frontL.clone();
    frontR.position.x = lm.w / 2 - segW / 2;
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.0, t), wallMat);
    lintel.position.set(0, h - 0.15, lm.d / 2 - t / 2);

    // Windows
    const winL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.1, 1.4), glassMat);
    winL.position.set(-lm.w / 2, 2.4, 0);
    const winR = winL.clone();
    winR.position.x = lm.w / 2;

    // Pitched Roof
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(lm.w, lm.d) * 0.78, 3.0, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = h + 1.85;

    g.add(back, left, right, frontL, frontR, lintel, winL, winR, roof);

    // Colliders for outer walls leaving doorway open
    colliders.push(
      { minX: lm.x - lm.w / 2, maxX: lm.x + lm.w / 2, minZ: lm.z - lm.d / 2 - 0.2, maxZ: lm.z - lm.d / 2 + 0.7, maxY: baseY + h },
      { minX: lm.x - lm.w / 2 - 0.2, maxX: lm.x - lm.w / 2 + 0.7, minZ: lm.z - lm.d / 2, maxZ: lm.z + lm.d / 2, maxY: baseY + h },
      { minX: lm.x + lm.w / 2 - 0.7, maxX: lm.x + lm.w / 2 + 0.2, minZ: lm.z - lm.d / 2, maxZ: lm.z + lm.d / 2, maxY: baseY + h },
      { minX: lm.x - lm.w / 2, maxX: lm.x - 1.4, minZ: lm.z + lm.d / 2 - 0.7, maxZ: lm.z + lm.d / 2 + 0.2, maxY: baseY + h },
      { minX: lm.x + 1.4, maxX: lm.x + lm.w / 2, minZ: lm.z + lm.d / 2 - 0.7, maxZ: lm.z + lm.d / 2 + 0.2, maxY: baseY + h }
    );
  } else if (lm.kind === 'tower') {
    const legGeo = new THREE.BoxGeometry(0.65, 9.0, 0.65);
    const offsets = [
      [-2.1, -2.1],
      [2.1, -2.1],
      [-2.1, 2.1],
      [2.1, 2.1],
    ];
    for (const [ox, oz] of offsets) {
      const leg = new THREE.Mesh(legGeo, wallMat);
      leg.position.set(ox, 4.5, oz);
      g.add(leg);
      colliders.push({
        minX: lm.x + ox - 0.45,
        maxX: lm.x + ox + 0.45,
        minZ: lm.z + oz - 0.45,
        maxZ: lm.z + oz + 0.45,
        maxY: baseY + 9,
      });
    }
    const deck = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.45, 6.0), roofMat);
    deck.position.y = 8.4;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(4.8, 2.6, 4), roofMat);
    cap.rotation.y = Math.PI / 4;
    cap.position.y = 12.6;
    const rail = new THREE.Mesh(new THREE.BoxGeometry(6.0, 1.0, 0.25), wallMat);
    rail.position.set(0, 9.1, -2.85);
    const rail2 = rail.clone();
    rail2.position.z = 2.85;
    g.add(deck, cap, rail, rail2);
  } else {
    // Central Stone Ruin Citadel — iconic 4-pillar landmark with raised floor & arches
    const stone = new THREE.MeshStandardMaterial({ color: lm.wallHex, roughness: 0.9 });
    const slate = new THREE.MeshStandardMaterial({ color: lm.roofHex, roughness: 0.8 });
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(lm.w, 0.8, lm.d), slate);
    plinth.position.y = 0.2;
    g.add(plinth);
    const pOffsets = [
      [-6.5, -6.5],
      [6.5, -6.5],
      [-6.5, 6.5],
      [6.5, 6.5],
    ];
    for (const [ox, oz] of pOffsets) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(2.2, 8.5, 2.2), stone);
      col.position.set(ox, 4.4, oz);
      g.add(col);
      colliders.push({
        minX: lm.x + ox - 1.2,
        maxX: lm.x + ox + 1.2,
        minZ: lm.z + oz - 1.2,
        maxZ: lm.z + oz + 1.2,
        maxY: baseY + 9,
      });
    }
    const lintelA = new THREE.Mesh(new THREE.BoxGeometry(15.4, 1.4, 1.8), stone);
    lintelA.position.set(0, 8.6, -6.5);
    const lintelB = lintelA.clone();
    lintelB.position.z = 6.5;
    const alter = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.65, 3.2), slate);
    alter.position.set(0, 0.8, 0);
    g.add(lintelA, lintelB, alter);
  }
  return g;
}

export function BattleRoyaleView({
  lang,
  soundEnabled,
  onToggleSound,
  onBackToMenu,
  onExit,
}: BattleRoyaleViewProps) {
  const isAr = lang === 'ar';
  const BackArrow = isAr ? ArrowRight : ArrowLeft;
  const mountRef = useRef<HTMLDivElement | null>(null);
  const minimapRef = useRef<HTMLCanvasElement | null>(null);

  const [phase, setPhase] = useState<BrPhase>('BUS');
  const [pointerLocked, setPointerLocked] = useState(false);
  const [hp, setHp] = useState(100);
  const [aliveCount, setAliveCount] = useState(TOTAL_PLAYERS);
  const [kills, setKills] = useState(0);
  const [placement, setPlacement] = useState(TOTAL_PLAYERS);
  const [altitude, setAltitude] = useState(BUS_HEIGHT);
  const [stormPhase, setStormPhase] = useState(1);
  const [stormTimer, setStormTimer] = useState(STORM_PHASES[0].waitSec);
  const [inStorm, setInStorm] = useState(false);
  const [isAds, setIsAds] = useState(false);
  const [reloading, setReloading] = useState(false);
  const [hitmarker, setHitmarker] = useState<'body' | 'head' | null>(null);
  const [promptText, setPromptText] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [killFeed, setKillFeed] = useState<KillFeedEntry[]>([]);
  const [slots, setSlots] = useState<(BrSlotItem | null)[]>([
    { weaponId: 'glock17', rarity: 'common', mag: 17, reserve: 68 },
    null,
    null,
    null,
    null,
  ]);
  const [activeSlot, setActiveSlot] = useState(0);
  const [matchSeed, setMatchSeed] = useState(1);

  const soundRef = useRef(soundEnabled);
  const langRef = useRef(lang);
  soundRef.current = soundEnabled;
  langRef.current = lang;

  const actionsRef = useRef<{
    jumpFromBus: () => void;
    selectSlot: (idx: number) => void;
    toggleAds: () => void;
  }>({
    jumpFromBus: () => {},
    selectSlot: () => {},
    toggleAds: () => {},
  });

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2400);
  }, []);

  const restartMatch = useCallback(() => {
    setPhase('BUS');
    setHp(100);
    setAliveCount(TOTAL_PLAYERS);
    setKills(0);
    setPlacement(TOTAL_PLAYERS);
    setStormPhase(1);
    setStormTimer(STORM_PHASES[0].waitSec);
    setInStorm(false);
    setIsAds(false);
    setReloading(false);
    setPromptText(null);
    setKillFeed([]);
    setSlots([
      { weaponId: 'glock17', rarity: 'common', mag: 17, reserve: 68 },
      null,
      null,
      null,
      null,
    ]);
    setActiveSlot(0);
    setMatchSeed((s) => s + 1);
  }, []);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x8bc9f6);
    scene.fog = new THREE.Fog(0x9bd2f8, 92, 295);

    const camera = new THREE.PerspectiveCamera(
      72,
      Math.max(1, mount.clientWidth) / Math.max(1, mount.clientHeight),
      0.1,
      460
    );
    scene.add(camera);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    const gl = renderer.getContext();
    let isSoftwareGl = false;
    try {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const rendererName = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
      isSoftwareGl = /SwiftShader|llvmpipe|Software/i.test(rendererName);
    } catch {
      isSoftwareGl = false;
    }

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    mount.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    // Sunny Fortnite-inspired lighting
    scene.add(new THREE.HemisphereLight(0xbbe1ff, 0x5c7344, 0.92));
    const sun = new THREE.DirectionalLight(0xfff1d6, 2.2);
    sun.position.set(110, 155, 85);
    scene.add(sun);

    // Ocean ring extending smoothly to horizon fog
    const oceanGeo = new THREE.PlaneGeometry(780, 780);
    oceanGeo.rotateX(-Math.PI / 2);
    const oceanMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      roughness: 0.28,
      metalness: 0.15,
    });
    const ocean = new THREE.Mesh(oceanGeo, oceanMat);
    ocean.position.y = -0.35;
    scene.add(ocean);

    // Displaced Coastal Island Terrain with vertex colors (sand / lush grass / hilltop)
    const grassTex = makeGrassTexture();
    grassTex.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
    const segs = 76;
    const terrainGeo = new THREE.PlaneGeometry(ISLAND_HALF * 2, ISLAND_HALF * 2, segs, segs);
    terrainGeo.rotateX(-Math.PI / 2);
    const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(posAttr.count * 3);
    const tmpCol = new THREE.Color();

    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vz = posAttr.getZ(i);
      const vy = brTerrainHeight(vx, vz);
      posAttr.setY(i, vy);
      if (vy < 0.75) {
        tmpCol.setHex(0xe5cfa0); // Beach sand
      } else if (vy > 6.2) {
        tmpCol.setHex(0x6c8759); // High meadow rock tint
      } else {
        tmpCol.setHex(0x69ab52); // Lush vibrant grass
      }
      colors[i * 3] = tmpCol.r;
      colors[i * 3 + 1] = tmpCol.g;
      colors[i * 3 + 2] = tmpCol.b;
    }
    terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    terrainGeo.computeVertexNormals();
    const terrain = new THREE.Mesh(
      terrainGeo,
      new THREE.MeshStandardMaterial({
        map: grassTex,
        vertexColors: true,
        roughness: 0.94,
        metalness: 0.0,
      })
    );
    scene.add(terrain);

    // Landmarks + Collision AABBs
    const colliders: AABB[] = [];
    for (const lm of LANDMARKS) {
      scene.add(buildLandmarkMesh(lm, colliders));
    }

    // 10 Glowing Animated Jump Pads around the Battle Royale Island
    const brJumpPads: BuiltJumpPad[] = [];
    const brPadSpots: Array<[number, number]> = [
      [0, 12],
      [28, -22],
      [-28, 22],
      [52, 18],
      [-52, -18],
      [18, 56],
      [-18, -56],
      [74, -44],
      [-74, 44],
      [4, -34],
    ];
    for (const [px, pz] of brPadSpots) {
      const py = Math.max(-0.2, brTerrainHeight(px, pz));
      const built = buildJumpPadMesh(0x22d3ee);
      built.group.position.set(px, py + 0.04, pz);
      scene.add(built.group);
      brJumpPads.push({ ...built, x: px, y: py, z: pz, radius: 2.35, boost: 21.0, cooldown: 0 });
    }

    // Instanced Trees (130 pine trees seated flush on ground)
    const treePositions: Array<{ x: number; y: number; z: number; s: number }> = [];
    let tAttempts = 0;
    while (treePositions.length < 130 && tAttempts < 700) {
      tAttempts++;
      const x = (Math.random() - 0.5) * 235;
      const z = (Math.random() - 0.5) * 235;
      const y = brTerrainHeight(x, z);
      if (y < 1.3 || Math.hypot(x, z) > ISLAND_RADIUS - 14) continue;
      let tooClose = false;
      for (const lm of LANDMARKS) {
        if (Math.hypot(x - lm.x, z - lm.z) < 12) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;
      treePositions.push({ x, y, z, s: 0.8 + Math.random() * 0.65 });
    }

    const trunkGeo = new THREE.CylinderGeometry(0.32, 0.45, 3.0, 6);
    const crownGeo = new THREE.ConeGeometry(2.2, 5.2, 7);
    const trunks = new THREE.InstancedMesh(
      trunkGeo,
      new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.95 }),
      treePositions.length
    );
    const crowns = new THREE.InstancedMesh(
      crownGeo,
      new THREE.MeshStandardMaterial({ color: 0x2f7d32, roughness: 0.88 }),
      treePositions.length
    );
    const dummy = new THREE.Object3D();
    treePositions.forEach((tp, idx) => {
      dummy.position.set(tp.x, tp.y + 1.4 * tp.s, tp.z);
      dummy.scale.setScalar(tp.s);
      dummy.rotation.set(0, Math.random() * Math.PI * 2, 0);
      dummy.updateMatrix();
      trunks.setMatrixAt(idx, dummy.matrix);
      dummy.position.set(tp.x, tp.y + 4.4 * tp.s, tp.z);
      dummy.updateMatrix();
      crowns.setMatrixAt(idx, dummy.matrix);
    });
    trunks.instanceMatrix.needsUpdate = true;
    crowns.instanceMatrix.needsUpdate = true;
    trunks.computeBoundingSphere();
    crowns.computeBoundingSphere();
    scene.add(trunks, crowns);

    // Instanced Boulders (55 rocks)
    const rockGeo = new THREE.DodecahedronGeometry(1.5, 0);
    const rocks = new THREE.InstancedMesh(
      rockGeo,
      new THREE.MeshStandardMaterial({ color: 0x7a858f, roughness: 0.92 }),
      55
    );
    for (let i = 0; i < 55; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 18 + Math.random() * 98;
      const rx = Math.cos(a) * r;
      const rz = Math.sin(a) * r;
      const ry = brTerrainHeight(rx, rz);
      const s = 0.7 + Math.random() * 1.15;
      dummy.position.set(rx, ry + 0.35 * s, rz);
      dummy.scale.set(s * 1.2, s * 0.75, s);
      dummy.rotation.set(Math.random() * 0.4, Math.random() * Math.PI, Math.random() * 0.4);
      dummy.updateMatrix();
      rocks.setMatrixAt(i, dummy.matrix);
    }
    rocks.instanceMatrix.needsUpdate = true;
    rocks.computeBoundingSphere();
    scene.add(rocks);

    // Fluffy Sky Cloud Deck around Bus altitude
    const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.72 });
    const cloudGroup = new THREE.Group();
    for (let i = 0; i < 24; i++) {
      const cg = new THREE.Group();
      const puffCount = 3 + (i % 3);
      for (let p = 0; p < puffCount; p++) {
        const puff = new THREE.Mesh(
          new THREE.SphereGeometry(5 + Math.random() * 4.5, 8, 7),
          cloudMat
        );
        puff.scale.y = 0.45;
        puff.position.set((p - 1) * 5.2, Math.random() * 1.4, (Math.random() - 0.5) * 4);
        cg.add(puff);
      }
      cg.position.set(
        (Math.random() - 0.5) * 280,
        66 + Math.random() * 24,
        (Math.random() - 0.5) * 280
      );
      cloudGroup.add(cg);
    }
    scene.add(cloudGroup);

    // Sky-Bus Flying Vehicle with Randomized Flight Line across the island
    const bus = buildSkyBus();
    const busAngle = Math.random() * Math.PI * 2;
    const busDir = new THREE.Vector2(Math.cos(busAngle), Math.sin(busAngle));
    const busStart = new THREE.Vector3(-busDir.x * 138, BUS_HEIGHT, -busDir.y * 138);
    const busEnd = new THREE.Vector3(busDir.x * 138, BUS_HEIGHT, busDir.y * 138);
    bus.position.copy(busStart);
    bus.rotation.y = Math.atan2(-busDir.x, -busDir.y);
    scene.add(bus);

    // Storm Cylinder Wall (purple glowing boundary)
    const stormWallGeo = new THREE.CylinderGeometry(1, 1, 120, 48, 1, true);
    const stormWall = new THREE.Mesh(
      stormWallGeo,
      new THREE.MeshBasicMaterial({
        color: 0xa855f7,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    scene.add(stormWall);

    // Spawn 38 Chests (Wood / Blue / Gold) inside/beside landmarks & clearings
    const chests: ChestEntity[] = [];
    const loots: LootEntity[] = [];
    let lootIdCounter = 1;

    const addLoot = (kind: 'weapon' | 'medkit', x: number, z: number, weaponId?: ShooterWeaponId, rarity?: Rarity) => {
      const y = brTerrainHeight(x, z) + 0.55;
      const mesh = buildLootMesh(kind, rarity);
      mesh.position.set(x, y, z);
      scene.add(mesh);
      loots.push({
        id: lootIdCounter++,
        kind,
        weaponId,
        rarity,
        pos: new THREE.Vector3(x, y, z),
        mesh,
        picked: false,
        bob: Math.random() * Math.PI * 2,
      });
    };

    const spawnChest = (x: number, z: number, tier: ChestTier, idx: number) => {
      const y = brTerrainHeight(x, z) + (Math.hypot(x, z) < 9 ? 0.6 : 0.05);
      const { group, lidPivot, beam } = buildChestMesh(tier);
      group.position.set(x, y, z);
      scene.add(group);
      chests.push({
        id: idx,
        tier,
        pos: new THREE.Vector3(x, y, z),
        opened: false,
        lidPivot,
        beam,
      });
    };

    // Place guaranteed chests at every landmark (center ruin gets 2 gold chests!)
    let chestIdx = 0;
    LANDMARKS.forEach((lm) => {
      if (lm.kind === 'ruin') {
        spawnChest(lm.x - 3.0, lm.z - 2.0, 'gold', chestIdx++);
        spawnChest(lm.x + 3.0, lm.z + 2.0, 'gold', chestIdx++);
        spawnChest(lm.x + 4.5, lm.z - 4.2, 'blue', chestIdx++);
      } else if (lm.kind === 'tower') {
        spawnChest(lm.x, lm.z + 3.6, 'blue', chestIdx++);
      } else {
        const tier: ChestTier = Math.random() < 0.24 ? 'gold' : Math.random() < 0.52 ? 'blue' : 'wood';
        spawnChest(lm.x, lm.z - 1.2, tier, chestIdx++);
      }
      // Bonus ground medkit nearby many landmarks!
      if (Math.random() < 0.65) {
        addLoot('medkit', lm.x + (Math.random() - 0.5) * 8, lm.z + (Math.random() - 0.5) * 8);
      }
    });

    // Scatter extra chests across island clearings up to 38
    while (chests.length < 38) {
      const a = Math.random() * Math.PI * 2;
      const r = 18 + Math.random() * 92;
      const cx = Math.cos(a) * r;
      const cz = Math.sin(a) * r;
      const roll = Math.random();
      const tier: ChestTier = roll < 0.16 ? 'gold' : roll < 0.45 ? 'blue' : 'wood';
      spawnChest(cx, cz, tier, chestIdx++);
    }

    // Extra world medkits (full 100 HP heal!)
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 16 + Math.random() * 96;
      addLoot('medkit', Math.cos(a) * r, Math.sin(a) * r);
    }

    // 99 AI Bots rendered with blazing-fast InstancedMesh (legs + torso + head + gun + parachute + floating marker!)
    // CRITICAL: frustumCulled = false on all dynamic InstancedMeshes so Three.js never culls enemies when camera turns away from origin!
    const bots: BotEntity[] = [];
    const botLegsGeo = new THREE.BoxGeometry(0.76, 0.78, 0.42);
    const botTorsoGeo = new THREE.BoxGeometry(0.9, 1.02, 0.52);
    const botHeadGeo = new THREE.SphereGeometry(0.32, 10, 10);
    const botGunGeo = new THREE.BoxGeometry(0.16, 0.16, 1.05);
    const botChuteGeo = new THREE.ConeGeometry(2.1, 1.3, 8);
    const botMarkerGeo = new THREE.OctahedronGeometry(0.28, 0);

    const botLegsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
    const botTorsoMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.52,
      metalness: 0.08,
      emissive: 0x1f2937,
      emissiveIntensity: 0.25,
    });
    const botHeadMat = new THREE.MeshStandardMaterial({
      color: 0xf4c794,
      roughness: 0.7,
      emissive: 0x3b2314,
      emissiveIntensity: 0.14,
    });
    const botGunMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.65 });
    const botChuteMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      roughness: 0.5,
      emissive: 0x7c2d12,
      emissiveIntensity: 0.22,
    });
    const botMarkerMat = new THREE.MeshBasicMaterial({ color: 0xff2d55 });

    const botLegsMesh = new THREE.InstancedMesh(botLegsGeo, botLegsMat, MAX_BOTS);
    const botTorsoMesh = new THREE.InstancedMesh(botTorsoGeo, botTorsoMat, MAX_BOTS);
    const botHeadMesh = new THREE.InstancedMesh(botHeadGeo, botHeadMat, MAX_BOTS);
    const botGunMesh = new THREE.InstancedMesh(botGunGeo, botGunMat, MAX_BOTS);
    const botChuteMesh = new THREE.InstancedMesh(botChuteGeo, botChuteMat, MAX_BOTS);
    const botMarkerMesh = new THREE.InstancedMesh(botMarkerGeo, botMarkerMat, MAX_BOTS);

    botLegsMesh.frustumCulled = false;
    botTorsoMesh.frustumCulled = false;
    botHeadMesh.frustumCulled = false;
    botGunMesh.frustumCulled = false;
    botChuteMesh.frustumCulled = false;
    botMarkerMesh.frustumCulled = false;

    const botWeaponChoices: Array<{ id: ShooterWeaponId; rarity: Rarity }> = [
      { id: 'glock17', rarity: 'common' },
      { id: 'mp5', rarity: 'common' },
      { id: 'ak47', rarity: 'uncommon' },
      { id: 'm4a1', rarity: 'rare' },
      { id: 'famas', rarity: 'rare' },
      { id: 'scar', rarity: 'epic' },
    ];

    for (let i = 0; i < MAX_BOTS; i++) {
      const a = (i / MAX_BOTS) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      // Place ~24 bots closer to mid-island so players immediately see enemies after dropping
      const r = i < 24 ? 14 + Math.random() * 32 : 20 + Math.random() * 76;
      const wPick = botWeaponChoices[Math.floor(Math.random() * botWeaponChoices.length)];
      const name = `${BOT_NAMES[i % BOT_NAMES.length]}${Math.floor(10 + Math.random() * 89)}`;
      const color = new THREE.Color(BOT_PALETTE[i % BOT_PALETTE.length]);
      botTorsoMesh.setColorAt(i, color);
      bots.push({
        id: i,
        name,
        state: 'BUS',
        dropTime: i < 18 ? 0.6 + Math.random() * 4.5 : 1.5 + Math.random() * 20, // fast early action + staggered drops
        landTarget: new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r),
        pos: busStart.clone(),
        velY: 0,
        yaw: 0,
        hp: 100,
        maxHp: 100,
        weaponId: wPick.id,
        rarity: wPick.rarity,
        fireCd: 1.0 + Math.random() * 1.8,
        moveTarget: new THREE.Vector2(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6),
        retargetTimer: 2 + Math.random() * 4,
        kills: 0,
        color,
      });
    }
    if (botTorsoMesh.instanceColor) botTorsoMesh.instanceColor.needsUpdate = true;
    scene.add(botLegsMesh, botTorsoMesh, botHeadMesh, botGunMesh, botChuteMesh, botMarkerMesh);

    // Tracer Pool (player + AI crossfire tracers)
    interface BrTracer {
      line: THREE.Line;
      life: number;
      maxLife: number;
    }
    const tracers: BrTracer[] = [];
    const spawnTracer = (from: THREE.Vector3, to: THREE.Vector3, hex: number) => {
      const geo = new THREE.BufferGeometry().setFromPoints([from.clone(), to.clone()]);
      const mat = new THREE.LineBasicMaterial({ color: hex, transparent: true, opacity: 0.9 });
      const line = new THREE.Line(geo, mat);
      scene.add(line);
      tracers.push({ line, life: 0.11, maxLife: 0.11 });
    };

    // First-Person ViewModel Anchor
    const vmAnchor = new THREE.Group();
    camera.add(vmAnchor);
    let currentVm: BuiltViewModel | null = null;
    let currentVmWeapon: ShooterWeaponId | null = null;

    const rebuildViewModel = (weaponId: ShooterWeaponId) => {
      if (currentVmWeapon === weaponId && currentVm) return;
      if (currentVm) vmAnchor.remove(currentVm.group);
      currentVm = buildWeaponViewModel(WEAPON_BY_ID[weaponId]);
      vmAnchor.add(currentVm.group);
      currentVmWeapon = weaponId;
    };

    // Player & Match Simulation State
    let curPhase: BrPhase = 'BUS';
    let busProgress = 0; // 0..1 across island
    let elapsed = 0;
    const playerPos = busStart.clone();
    let playerVelY = 0;
    let onGround = false;
    let yaw = 0;
    let pitch = -0.15;
    let playerHp = 100;
    let playerKills = 0;
    let alive = TOTAL_PLAYERS;
    let adsActive = false;
    let firingHeld = false;
    let fireCooldown = 0;
    let reloadTimer = 0;
    let recoilKick = 0;
    let muzzleFlashTimer = 0;
    let lastKillFeedId = 1;
    let lastHudSync = 0;

    const invSlots: (BrSlotItem | null)[] = [
      { weaponId: 'glock17', rarity: 'common', mag: 17, reserve: 68 },
      null,
      null,
      null,
      null,
    ];
    let curSlotIdx = 0;
    rebuildViewModel('glock17');

    // Storm Circle State
    let stormCenter = new THREE.Vector2(0, 0);
    let stormRadius = ISLAND_RADIUS + 18;
    let nextCenter = new THREE.Vector2((Math.random() - 0.5) * 44, (Math.random() - 0.5) * 44);
    let nextRadius = STORM_PHASES[0].targetRadius;
    let startRadius = stormRadius;
    let startCenter = stormCenter.clone();
    let sPhaseIdx = 0;
    let sPhaseTimer = STORM_PHASES[0].waitSec;
    let sShrinking = false;
    let stormDmgAcc = 0;

    const keys: Record<string, boolean> = {};
    let isDragging = false;

    const syncSlots = () => {
      setSlots(invSlots.map((s) => (s ? { ...s } : null)));
      setActiveSlot(curSlotIdx);
    };

    const pushKillFeed = (entry: Omit<KillFeedEntry, 'id'>) => {
      const next: KillFeedEntry = { ...entry, id: lastKillFeedId++ };
      setKillFeed((prev) => [next, ...prev].slice(0, 5));
    };

    const selectSlot = (idx: number) => {
      if (idx < 0 || idx > 4) return;
      if (!invSlots[idx]) return;
      curSlotIdx = idx;
      reloadTimer = 0;
      setReloading(false);
      adsActive = false;
      setIsAds(false);
      rebuildViewModel(invSlots[idx]!.weaponId);
      if (soundRef.current) playWeaponSwitchSound();
      syncSlots();
    };

    const jumpFromBus = () => {
      if (curPhase !== 'BUS') return;
      curPhase = 'DROP';
      setPhase('DROP');
      playerPos.copy(bus.position);
      playerPos.y -= 3.5;
      playerVelY = -6;
      pitch = -0.35; // gentle clean downward view toward island
      camera.up.set(0, 1, 0);
      camera.rotation.order = 'YXZ';
      camera.rotation.set(pitch, yaw, 0);
      if (soundRef.current) playWeaponSwitchSound();
      showToast(langRef.current === 'ar' ? 'انطلقت! وجّه بـ WASD نحو البيوت والصناديق!' : 'Dropped! Steer with WASD toward houses & chests!');
    };

    const toggleAds = () => {
      if (curPhase !== 'ALIVE') return;
      adsActive = !adsActive;
      setIsAds(adsActive);
    };

    const resolvePlayerCollision = (nx: number, nz: number, py: number): [number, number] => {
      const rad = 0.55;
      let fx = Math.max(-ISLAND_HALF + 8, Math.min(ISLAND_HALF - 8, nx));
      let fz = Math.max(-ISLAND_HALF + 8, Math.min(ISLAND_HALF - 8, nz));
      for (const box of colliders) {
        if (py > box.maxY) continue;
        const cx = Math.max(box.minX, Math.min(fx, box.maxX));
        const cz = Math.max(box.minZ, Math.min(fz, box.maxZ));
        const dx = fx - cx;
        const dz = fz - cz;
        const d2 = dx * dx + dz * dz;
        if (d2 < rad * rad && d2 > 1e-6) {
          const d = Math.sqrt(d2);
          fx += (dx / d) * (rad - d);
          fz += (dz / d) * (rad - d);
        }
      }
      return [fx, fz];
    };

    const eliminatePlayer = (killerName: string, weaponLabel: string) => {
      if (curPhase === 'ELIMINATED' || curPhase === 'VICTORY') return;
      curPhase = 'ELIMINATED';
      setPlacement(alive);
      setPhase('ELIMINATED');
      setHp(0);
      pushKillFeed({
        killer: killerName,
        victim: langRef.current === 'ar' ? 'أنت' : 'YOU',
        weapon: weaponLabel,
        isPlayerKiller: false,
        isPlayerVictim: true,
      });
      document.exitPointerLock?.();
    };

    const pickupLoot = (it: LootEntity) => {
      if (it.picked) return;
      if (it.kind === 'medkit') {
        it.picked = true;
        it.mesh.visible = false;
        playerHp = 100;
        setHp(100);
        if (soundRef.current) playLevelUpSound();
        showToast(langRef.current === 'ar' ? 'ميدكت! صحتك عادت كاملة 100!' : 'MEDKIT! Restored to FULL 100 HP!');
        return;
      }

      if (!it.weaponId || !it.rarity) return;
      const spec = WEAPON_BY_ID[it.weaponId];
      const newItem: BrSlotItem = {
        weaponId: it.weaponId,
        rarity: it.rarity,
        mag: spec.magSize,
        reserve: spec.reserveAmmo,
      };
      const emptyIdx = invSlots.findIndex((s) => s === null);
      if (emptyIdx !== -1) {
        invSlots[emptyIdx] = newItem;
        curSlotIdx = emptyIdx;
      } else {
        // Swap current active slot
        invSlots[curSlotIdx] = newItem;
      }
      it.picked = true;
      it.mesh.visible = false;
      rebuildViewModel(it.weaponId);
      if (soundRef.current) playWeaponSwitchSound();
      const rm = RARITY_META[it.rarity];
      showToast(
        langRef.current === 'ar'
          ? `التقطت ${spec.shortAr} (${rm.labelAr})`
          : `Equipped ${rm.labelEn} ${spec.shortEn}`
      );
      syncSlots();
    };

    const openChest = (chest: ChestEntity) => {
      if (chest.opened) return;
      chest.opened = true;
      chest.beam.visible = false;
      const pool = CHEST_POOLS[chest.tier];
      const drop = pool[Math.floor(Math.random() * pool.length)];
      addLoot('weapon', chest.pos.x + (Math.random() - 0.5) * 1.4, chest.pos.z + 1.15, drop.id, drop.rarity);
      if (chest.tier === 'gold' || Math.random() < 0.48) {
        addLoot('medkit', chest.pos.x - 1.1, chest.pos.z + 1.25);
      }
      if (soundRef.current) playLevelUpSound();
      const chestLabel =
        chest.tier === 'gold'
          ? langRef.current === 'ar'
            ? 'صندوق ذهبي!'
            : 'Gold Chest!'
          : chest.tier === 'blue'
            ? langRef.current === 'ar'
              ? 'صندوق أزرق!'
              : 'Rare Chest!'
            : langRef.current === 'ar'
              ? 'صندوق عادي!'
              : 'Chest opened!';
      showToast(chestLabel);
    };

    const tryInteract = () => {
      if (curPhase !== 'ALIVE') return;
      for (const ch of chests) {
        if (!ch.opened && ch.pos.distanceTo(playerPos) < 3.6) {
          openChest(ch);
          return;
        }
      }
      for (const it of loots) {
        if (!it.picked && it.pos.distanceTo(playerPos) < 3.2) {
          pickupLoot(it);
          return;
        }
      }
    };

    const startReload = () => {
      const slot = invSlots[curSlotIdx];
      if (!slot || reloadTimer > 0) return;
      const spec = WEAPON_BY_ID[slot.weaponId];
      if (slot.mag >= spec.magSize || slot.reserve <= 0) return;
      reloadTimer = spec.reloadMs / 1000;
      setReloading(true);
      if (soundRef.current) playReloadSound();
    };

    const tmpRayDir = new THREE.Vector3();
    const tmpRayEnd = new THREE.Vector3();
    const tmpToBot = new THREE.Vector3();
    const tmpMuzzleWorld = new THREE.Vector3();
    const tmpHitPos = new THREE.Vector3();

    const firePlayerWeapon = () => {
      if (curPhase !== 'ALIVE' || reloadTimer > 0 || fireCooldown > 0) return;
      const slot = invSlots[curSlotIdx];
      if (!slot) return;
      const spec: WeaponSpec = WEAPON_BY_ID[slot.weaponId];
      if (slot.mag <= 0) {
        if (soundRef.current) playEmptyClick();
        startReload();
        return;
      }

      slot.mag -= 1;
      fireCooldown = spec.fireRateMs / 1000;
      recoilKick = spec.recoilKick;
      pitch = Math.min(Math.PI * 0.48, pitch + spec.camRecoil * (adsActive ? 0.45 : 1));
      muzzleFlashTimer = 0.045;
      if (soundRef.current) playGunshot(spec.archetype, 1, spec.hasSuppressor);

      const dmgMult = RARITY_META[slot.rarity].dmgMult;
      const camPos = camera.position;
      const pellets = spec.pellets || 1;
      let hitAny: 'body' | 'head' | null = null;

      tmpMuzzleWorld.set(0.22, -0.18, -0.75).applyMatrix4(camera.matrixWorld);

      for (let p = 0; p < pellets; p++) {
        tmpRayDir.set(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
        const spread = adsActive ? spec.spread * 0.25 : spec.spread * 1.1;
        tmpRayDir.x += (Math.random() - 0.5) * spread;
        tmpRayDir.y += (Math.random() - 0.5) * spread;
        tmpRayDir.z += (Math.random() - 0.5) * spread;
        tmpRayDir.normalize();

        let closestBot: BotEntity | null = null;
        let closestDist = 185;
        let isHead = false;

        for (let i = 0; i < bots.length; i++) {
          const b = bots[i];
          if (b.state === 'DEAD' || b.state === 'BUS') continue;
          // Capsule approx center matching enhanced silhouette
          tmpToBot.set(b.pos.x - camPos.x, b.pos.y + 1.15 - camPos.y, b.pos.z - camPos.z);
          const proj = tmpToBot.dot(tmpRayDir);
          if (proj < 0 || proj > closestDist) continue;
          tmpHitPos.copy(camPos).addScaledVector(tmpRayDir, proj);
          const dx = tmpHitPos.x - b.pos.x;
          const dz = tmpHitPos.z - b.pos.z;
          const dy = tmpHitPos.y - b.pos.y;
          if (Math.hypot(dx, dz) < 0.84 && dy >= -0.1 && dy <= 2.28) {
            closestDist = proj;
            closestBot = b;
            isHead = dy >= 1.56;
          }
        }

        tmpRayEnd.copy(camPos).addScaledVector(tmpRayDir, closestBot ? closestDist : 110);
        spawnTracer(tmpMuzzleWorld, tmpRayEnd, RARITY_META[slot.rarity].hex);

        if (closestBot) {
          const dmg = spec.damage * dmgMult * (isHead ? spec.headshotMult : 1);
          closestBot.hp -= dmg;
          hitAny = isHead ? 'head' : hitAny ?? 'body';
          if (closestBot.hp <= 0) {
            closestBot.state = 'DEAD';
            alive -= 1;
            playerKills += 1;
            setKills(playerKills);
            setAliveCount(alive);
            if (soundRef.current) playKillSound();
            pushKillFeed({
              killer: langRef.current === 'ar' ? 'أنت' : 'YOU',
              victim: closestBot.name,
              weapon: spec.shortEn,
              isPlayerKiller: true,
              isPlayerVictim: false,
            });
            // Drop eliminated bot's loot!
            addLoot('weapon', closestBot.pos.x, closestBot.pos.z, closestBot.weaponId, closestBot.rarity);
            if (Math.random() < 0.45) {
              addLoot('medkit', closestBot.pos.x + 0.9, closestBot.pos.z + 0.7);
            }
            if (alive <= 1) {
              curPhase = 'VICTORY';
              setPlacement(1);
              setPhase('VICTORY');
              document.exitPointerLock?.();
            }
          }
        }
      }

      if (hitAny) {
        if (soundRef.current) playHitmarkerSound(hitAny === 'head');
        setHitmarker(hitAny);
        window.setTimeout(() => setHitmarker(null), 115);
      }

      syncSlots();
    };

    actionsRef.current = { jumpFromBus, selectSlot, toggleAds };

    // Input listeners
    const onPointerLockChange = () => setPointerLocked(document.pointerLockElement === renderer.domElement);
    const onMouseMove = (e: MouseEvent) => {
      if (document.pointerLockElement === renderer.domElement || isDragging) {
        const sens = adsActive ? 0.0012 : 0.0022;
        yaw -= e.movementX * sens;
        // Standard FPS look: move mouse UP (negative movementY) => look UP (positive pitch)
        pitch = Math.max(-Math.PI * 0.45, Math.min(Math.PI * 0.45, pitch - e.movementY * sens));
      }
    };
    const onMouseDown = (e: MouseEvent) => {
      if (curPhase === 'VICTORY' || curPhase === 'ELIMINATED') return;
      if (document.pointerLockElement !== renderer.domElement) {
        renderer.domElement.requestPointerLock?.();
      }
      isDragging = true;
      if (e.button === 2) {
        adsActive = true;
        setIsAds(true);
      } else if (e.button === 0 && curPhase === 'ALIVE') {
        firingHeld = true;
        firePlayerWeapon();
      }
    };
    const onMouseUp = (e: MouseEvent) => {
      isDragging = false;
      if (e.button === 2) {
        adsActive = false;
        setIsAds(false);
      } else if (e.button === 0) {
        firingHeld = false;
      }
    };
    const onContextMenu = (e: MouseEvent) => e.preventDefault();
    const onKeyDown = (e: KeyboardEvent) => {
      keys[e.code] = true;
      if (e.code === 'Space') {
        if (curPhase === 'BUS') {
          jumpFromBus();
        } else if (curPhase === 'ALIVE' && onGround) {
          playerVelY = JUMP_SPEED;
          onGround = false;
        }
      } else if (e.code === 'KeyE') {
        tryInteract();
      } else if (e.code === 'KeyR') {
        startReload();
      } else if (e.code === 'KeyQ') {
        toggleAds();
      } else if (e.code === 'Digit1') selectSlot(0);
      else if (e.code === 'Digit2') selectSlot(1);
      else if (e.code === 'Digit3') selectSlot(2);
      else if (e.code === 'Digit4') selectSlot(3);
      else if (e.code === 'Digit5') selectSlot(4);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };
    const onResize = () => {
      if (!mount) return;
      camera.aspect = Math.max(1, mount.clientWidth) / Math.max(1, mount.clientHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(mount.clientWidth, mount.clientHeight);
    };

    document.addEventListener('pointerlockchange', onPointerLockChange);
    window.addEventListener('mousemove', onMouseMove);
    renderer.domElement.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    renderer.domElement.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('resize', onResize);

    // Reusable scratch matrices/vectors (ZERO allocations inside tick!)
    const mDummy = new THREE.Object3D();
    const vFrom = new THREE.Vector3();
    const vTo = new THREE.Vector3();
    const camEuler = new THREE.Euler(0, 0, 0, 'YXZ');

    // Helper: crisp 2D Minimap draw
    const drawMinimap = () => {
      const mc = minimapRef.current;
      if (!mc) return;
      const ctx = mc.getContext('2d');
      if (!ctx) return;
      const sz = mc.width;
      const half = sz / 2;
      const scale = half / (ISLAND_HALF + 6);

      ctx.clearRect(0, 0, sz, sz);
      // Ocean backdrop
      ctx.fillStyle = '#0c4a6e';
      ctx.fillRect(0, 0, sz, sz);

      // Island circle
      ctx.beginPath();
      ctx.arc(half, half, ISLAND_RADIUS * scale, 0, Math.PI * 2);
      ctx.fillStyle = '#3f7d3a';
      ctx.fill();

      // Landmarks
      ctx.fillStyle = '#d6c7a1';
      for (const lm of LANDMARKS) {
        const lx = half + lm.x * scale;
        const lz = half + lm.z * scale;
        ctx.fillRect(lx - 2.5, lz - 2.5, 5, 5);
      }

      // Gold chests ping
      ctx.fillStyle = '#fbbf24';
      for (const ch of chests) {
        if (ch.opened || ch.tier !== 'gold') continue;
        ctx.beginPath();
        ctx.arc(half + ch.pos.x * scale, half + ch.pos.z * scale, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Storm purple circle
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(half + stormCenter.x * scale, half + stormCenter.y * scale, Math.max(1, stormRadius * scale), 0, Math.PI * 2);
      ctx.stroke();

      // Next safe white dashed circle
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(half + nextCenter.x * scale, half + nextCenter.y * scale, Math.max(1, nextRadius * scale), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Alive enemies within radar range (~75m)
      const refX = curPhase === 'BUS' ? bus.position.x : playerPos.x;
      const refZ = curPhase === 'BUS' ? bus.position.z : playerPos.z;
      for (let i = 0; i < bots.length; i++) {
        const b = bots[i];
        if (b.state === 'DEAD' || b.state === 'BUS') continue;
        const dBot = Math.hypot(b.pos.x - refX, b.pos.z - refZ);
        if (dBot > 75) continue;
        ctx.fillStyle = b.state === 'GLIDE' ? '#fb923c' : '#ff2d55';
        ctx.beginPath();
        ctx.arc(half + b.pos.x * scale, half + b.pos.z * scale, dBot < 26 ? 3.2 : 2.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Player arrow
      const px = half + (curPhase === 'BUS' ? bus.position.x : playerPos.x) * scale;
      const pz = half + (curPhase === 'BUS' ? bus.position.z : playerPos.z) * scale;
      ctx.save();
      ctx.translate(px, pz);
      ctx.rotate(-yaw);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(0, -5);
      ctx.lineTo(3.5, 4);
      ctx.lineTo(-3.5, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    // Main loop
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      // Move Sky-Bus smoothly across the island
      if (busProgress < 1) {
        busProgress = Math.min(1, busProgress + dt * 0.036);
        bus.position.lerpVectors(busStart, busEnd, busProgress);
        if (busProgress >= 1 && curPhase === 'BUS') {
          jumpFromBus();
        }
      }

      // Storm Zone shrink progression
      if (curPhase !== 'VICTORY' && curPhase !== 'ELIMINATED') {
        const sp = STORM_PHASES[Math.min(sPhaseIdx, STORM_PHASES.length - 1)];
        sPhaseTimer -= dt;
        if (!sShrinking) {
          if (sPhaseTimer <= 0) {
            sShrinking = true;
            sPhaseTimer = sp.shrinkSec;
            startRadius = stormRadius;
            startCenter.copy(stormCenter);
            nextRadius = sp.targetRadius;
          }
        } else {
          const t = 1 - Math.max(0, sPhaseTimer) / sp.shrinkSec;
          stormRadius = startRadius + (nextRadius - startRadius) * t;
          stormCenter.lerpVectors(startCenter, nextCenter, t);
          if (sPhaseTimer <= 0) {
            sShrinking = false;
            if (sPhaseIdx < STORM_PHASES.length - 1) {
              sPhaseIdx += 1;
              sPhaseTimer = STORM_PHASES[sPhaseIdx].waitSec;
              const offset = STORM_PHASES[sPhaseIdx].targetRadius * 0.4;
              nextCenter.set(
                stormCenter.x + (Math.random() - 0.5) * offset,
                stormCenter.y + (Math.random() - 0.5) * offset
              );
            } else {
              sPhaseTimer = 0;
            }
          }
        }

        stormWall.position.set(stormCenter.x, 45, stormCenter.y);
        stormWall.scale.set(Math.max(1, stormRadius), 1, Math.max(1, stormRadius));

        // Storm damage to player
        if (curPhase === 'ALIVE') {
          const dStorm = Math.hypot(playerPos.x - stormCenter.x, playerPos.z - stormCenter.y);
          const outside = dStorm > stormRadius;
          setInStorm(outside);
          if (outside) {
            stormDmgAcc += dt * sp.dps;
            if (stormDmgAcc >= 1) {
              const dmg = Math.floor(stormDmgAcc);
              stormDmgAcc -= dmg;
              playerHp = Math.max(0, playerHp - dmg);
              setHp(playerHp);
              if (playerHp <= 0) eliminatePlayer(langRef.current === 'ar' ? 'الزون' : 'The Storm', 'Storm');
            }
          }
        }
      }

      // Update player phase physics & camera
      if (curPhase === 'BUS') {
        vmAnchor.visible = false;
        const backDist = 18;
        const camX = bus.position.x + Math.sin(yaw) * backDist;
        const camZ = bus.position.z + Math.cos(yaw) * backDist;
        camera.position.set(camX, bus.position.y + 7.5, camZ);
        camera.lookAt(bus.position.x, bus.position.y + 1.5, bus.position.z);
      } else if (curPhase === 'DROP') {
        vmAnchor.visible = false;
        const fwd = (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) - (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0);
        const str = (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) - (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0);
        const sinY = Math.sin(yaw);
        const cosY = Math.cos(yaw);
        const moveSpd = 21;
        playerPos.x += (-sinY * fwd + cosY * str) * moveSpd * dt;
        playerPos.z += (-cosY * fwd - sinY * str) * moveSpd * dt;

        const gY = brTerrainHeight(playerPos.x, playerPos.z);
        const agl = playerPos.y - gY;
        const glideFall = agl > 26 ? -17 : -8.5; // Opens glider smoothly near ground!
        playerVelY += (glideFall - playerVelY) * Math.min(1, dt * 3);
        playerPos.y += playerVelY * dt;

        if (playerPos.y <= gY) {
          playerPos.y = gY;
          playerVelY = 0;
          onGround = true;
          curPhase = 'ALIVE';
          setPhase('ALIVE');
          pitch = 0;
          vmAnchor.visible = true;
          showToast(langRef.current === 'ar' ? 'ابحث عن الصناديق (E) والميدكت!' : 'Find Chests (E) & Full-Heal Medkits!');
        }

        camera.position.set(playerPos.x, playerPos.y + EYE_HEIGHT, playerPos.z);
        camera.up.set(0, 1, 0);
        camEuler.set(pitch, yaw, 0, 'YXZ');
        camera.quaternion.setFromEuler(camEuler);
      } else if (curPhase === 'ALIVE') {
        const fwd = (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) - (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0);
        const str = (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) - (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0);
        const sprinting = Boolean(keys['ShiftLeft'] || keys['ShiftRight']) && !adsActive && fwd > 0;
        const spd = adsActive ? WALK_SPEED * 0.62 : sprinting ? SPRINT_SPEED : WALK_SPEED;

        if (fwd !== 0 || str !== 0) {
          const sinY = Math.sin(yaw);
          const cosY = Math.cos(yaw);
          let vx = -sinY * fwd + cosY * str;
          let vz = -cosY * fwd - sinY * str;
          const len = Math.hypot(vx, vz) || 1;
          vx = (vx / len) * spd;
          vz = (vz / len) * spd;
          const [nx, nz] = resolvePlayerCollision(playerPos.x + vx * dt, playerPos.z + vz * dt, playerPos.y);
          playerPos.x = nx;
          playerPos.z = nz;
        }

        playerVelY -= GRAVITY * dt;
        playerPos.y += playerVelY * dt;
        const gY = Math.max(-0.2, brTerrainHeight(playerPos.x, playerPos.z));
        if (playerPos.y <= gY) {
          playerPos.y = gY;
          playerVelY = 0;
          onGround = true;
        }

        // Animated Jump Pads: launch skyward across the island!
        const secNow = now * 0.001;
        for (const pad of brJumpPads) {
          if (pad.cooldown > 0) pad.cooldown = Math.max(0, pad.cooldown - dt);
          pad.ring.scale.setScalar(1 + Math.sin(secNow * 4.5) * 0.09);
          pad.chevron.position.y = 0.78 + ((secNow * 1.65) % 0.98);
          (pad.chevron.material as THREE.MeshBasicMaterial).opacity =
            0.85 - ((secNow * 1.65) % 0.98) * 0.68;
          if (
            pad.cooldown <= 0 &&
            Math.hypot(playerPos.x - pad.x, playerPos.z - pad.z) < pad.radius &&
            Math.abs(playerPos.y - pad.y) < 1.8
          ) {
            playerVelY = pad.boost;
            onGround = false;
            pad.cooldown = 0.5;
            if (soundRef.current) playJumpPadSound();
          }
        }

        camera.position.set(playerPos.x, playerPos.y + EYE_HEIGHT, playerPos.z);
        camera.up.set(0, 1, 0);
        camEuler.set(pitch, yaw, 0, 'YXZ');
        camera.quaternion.setFromEuler(camEuler);

        // Auto-reload & Firing
        if (fireCooldown > 0) fireCooldown -= dt;
        if (reloadTimer > 0) {
          reloadTimer -= dt;
          if (reloadTimer <= 0) {
            const slot = invSlots[curSlotIdx];
            if (slot) {
              const spec = WEAPON_BY_ID[slot.weaponId];
              const need = spec.magSize - slot.mag;
              const take = Math.min(need, slot.reserve);
              slot.mag += take;
              slot.reserve -= take;
              syncSlots();
            }
            setReloading(false);
          }
        }
        const curSlot = invSlots[curSlotIdx];
        if (firingHeld && curSlot && WEAPON_BY_ID[curSlot.weaponId].auto) {
          firePlayerWeapon();
        }

        // Smooth FOV zoom for ADS scope
        const targetFov = adsActive && curSlot ? WEAPON_BY_ID[curSlot.weaponId].adsFov : sprinting ? 78 : 72;
        if (Math.abs(camera.fov - targetFov) > 0.1) {
          camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 12);
          camera.updateProjectionMatrix();
        }

        // Viewmodel recoil & muzzle flash
        vmAnchor.visible = !(adsActive && curSlot && WEAPON_BY_ID[curSlot.weaponId].scopeType === 'sniper');
        recoilKick *= Math.max(0, 1 - dt * 16);
        vmAnchor.position.set(adsActive ? -0.11 : 0.24, adsActive ? -0.15 : -0.22, -0.45 + recoilKick * 0.65);
        if (currentVm) {
          currentVm.muzzleFlash.visible = muzzleFlashTimer > 0;
          if (muzzleFlashTimer > 0) muzzleFlashTimer -= dt;
        }

        // Auto-pickup medkits on walk-over (full 100 HP heal if injured!)
        for (const it of loots) {
          if (it.picked) continue;
          if (it.kind === 'medkit' && playerHp < 100 && it.pos.distanceTo(playerPos) < 2.2) {
            pickupLoot(it);
          }
        }

        // Context interact prompt
        let nextPrompt: string | null = null;
        for (const ch of chests) {
          if (!ch.opened && ch.pos.distanceTo(playerPos) < 3.6) {
            nextPrompt =
              langRef.current === 'ar'
                ? ch.tier === 'gold'
                  ? '[E] فتح صندوق ذهبي'
                  : ch.tier === 'blue'
                    ? '[E] فتح صندوق نادر'
                    : '[E] فتح صندوق'
                : ch.tier === 'gold'
                  ? '[E] Open Gold Chest'
                  : ch.tier === 'blue'
                    ? '[E] Open Rare Chest'
                    : '[E] Open Chest';
            break;
          }
        }
        if (!nextPrompt) {
          for (const it of loots) {
            if (!it.picked && it.pos.distanceTo(playerPos) < 3.2) {
              if (it.kind === 'medkit') {
                nextPrompt = langRef.current === 'ar' ? '[E] ميدكت (+صحة كاملة)' : '[E] Medkit (Full 100 HP)';
              } else if (it.weaponId && it.rarity) {
                const sp = WEAPON_BY_ID[it.weaponId];
                const rm = RARITY_META[it.rarity];
                nextPrompt = langRef.current === 'ar' ? `[E] ${sp.shortAr} (${rm.labelAr})` : `[E] ${rm.labelEn} ${sp.shortEn}`;
              }
              break;
            }
          }
        }
        setPromptText(nextPrompt);
      }

      // Animate chest lids opening & floating loot
      for (const ch of chests) {
        if (ch.opened && ch.lidPivot.rotation.x > -1.35) {
          ch.lidPivot.rotation.x = Math.max(-1.35, ch.lidPivot.rotation.x - dt * 4.5);
        }
      }
      for (const it of loots) {
        if (it.picked) continue;
        it.bob += dt * 2.5;
        it.mesh.rotation.y += dt * 1.4;
        it.mesh.position.y = it.pos.y + Math.sin(it.bob) * 0.08;
      }

      // Update 99 AI Bots (Staggered drop, storm rotation, Bot-vs-Bot fighting!)
      const hideBotInstance = (idx: number) => {
        mDummy.position.set(0, -120, 0);
        mDummy.rotation.set(0, 0, 0);
        mDummy.scale.setScalar(0.0001);
        mDummy.updateMatrix();
        botLegsMesh.setMatrixAt(idx, mDummy.matrix);
        botTorsoMesh.setMatrixAt(idx, mDummy.matrix);
        botHeadMesh.setMatrixAt(idx, mDummy.matrix);
        botGunMesh.setMatrixAt(idx, mDummy.matrix);
        botChuteMesh.setMatrixAt(idx, mDummy.matrix);
        botMarkerMesh.setMatrixAt(idx, mDummy.matrix);
      };

      for (let i = 0; i < bots.length; i++) {
        const b = bots[i];
        if (b.state === 'DEAD') {
          hideBotInstance(i);
          continue;
        }

        if (b.state === 'BUS') {
          if (elapsed >= b.dropTime) {
            b.state = 'GLIDE';
            b.pos.copy(bus.position);
            b.pos.y -= 2.5;
          } else {
            hideBotInstance(i);
            continue;
          }
        }

        if (b.state === 'GLIDE') {
          const dx = b.landTarget.x - b.pos.x;
          const dz = b.landTarget.y - b.pos.z;
          const dist = Math.hypot(dx, dz) || 1;
          const step = Math.min(dist, 16 * dt);
          b.pos.x += (dx / dist) * step;
          b.pos.z += (dz / dist) * step;
          b.pos.y -= 9.5 * dt;
          const gY = brTerrainHeight(b.pos.x, b.pos.z);
          if (b.pos.y <= gY) {
            b.pos.y = gY;
            b.state = 'GROUND';
          }
        } else {
          // Ground AI: rotate inward toward safe zone, fight nearest bot or player!
          const distToSafe = Math.hypot(b.pos.x - stormCenter.x, b.pos.z - stormCenter.y);
          b.retargetTimer -= dt;
          if (distToSafe > stormRadius * 0.85) {
            b.moveTarget.set(
              stormCenter.x + (Math.random() - 0.5) * stormRadius * 0.35,
              stormCenter.y + (Math.random() - 0.5) * stormRadius * 0.35
            );
          } else if (b.retargetTimer <= 0) {
            b.retargetTimer = 3.5 + Math.random() * 4.5;
            const ang = Math.random() * Math.PI * 2;
            const rr = Math.min(stormRadius * 0.72, Math.random() * 85);
            b.moveTarget.set(stormCenter.x + Math.cos(ang) * rr, stormCenter.y + Math.sin(ang) * rr);
          }

          const mdx = b.moveTarget.x - b.pos.x;
          const mdz = b.moveTarget.y - b.pos.z;
          const mLen = Math.hypot(mdx, mdz);
          if (mLen > 2) {
            const bSpd = distToSafe > stormRadius ? 6.6 : 4.2;
            b.pos.x += (mdx / mLen) * bSpd * dt;
            b.pos.z += (mdz / mLen) * bSpd * dt;
            b.yaw = Math.atan2(mdx, mdz);
          }
          b.pos.y = Math.max(-0.2, brTerrainHeight(b.pos.x, b.pos.z));

          // Storm tick damage on bots
          if (distToSafe > stormRadius) {
            b.hp -= STORM_PHASES[Math.min(sPhaseIdx, STORM_PHASES.length - 1)].dps * 1.15 * dt;
            if (b.hp <= 0) {
              b.state = 'DEAD';
              alive -= 1;
              setAliveCount(alive);
              if (curPhase === 'ALIVE' && alive <= 1) {
                curPhase = 'VICTORY';
                setPlacement(1);
                setPhase('VICTORY');
                document.exitPointerLock?.();
              }
              continue;
            }
          }

          // Combat: bots fight BOTH EACH OTHER and the player!
          b.fireCd -= dt;
          if (b.fireCd <= 0) {
            b.fireCd = 0.85 + Math.random() * 1.6;
            let bestTargetBot: BotEntity | null = null;
            let bestDist = 52;

            // Check a small random sample of other bots for O(1) blazing speed
            for (let s = 0; s < 10; s++) {
              const cand = bots[Math.floor(Math.random() * bots.length)];
              if (!cand || cand.id === b.id || cand.state !== 'GROUND') continue;
              const d = Math.hypot(cand.pos.x - b.pos.x, cand.pos.z - b.pos.z);
              if (d < bestDist) {
                bestDist = d;
                bestTargetBot = cand;
              }
            }

            const pDist = curPhase === 'ALIVE' ? Math.hypot(playerPos.x - b.pos.x, playerPos.z - b.pos.z) : 999;
            if (pDist < bestDist && pDist < 48) {
              // Fair shot at player
              b.yaw = Math.atan2(playerPos.x - b.pos.x, playerPos.z - b.pos.z);
              if (pDist < 42) {
                vFrom.set(b.pos.x, b.pos.y + 1.25, b.pos.z);
                vTo.set(playerPos.x + (Math.random() - 0.5) * 1.8, playerPos.y + 1.1, playerPos.z + (Math.random() - 0.5) * 1.8);
                spawnTracer(vFrom, vTo, 0xf97316);
                const hitChance = Math.max(0.14, 0.42 - pDist / 110);
                if (Math.random() < hitChance) {
                  const dmg = 5 + Math.floor(Math.random() * 8);
                  playerHp = Math.max(0, playerHp - dmg);
                  setHp(playerHp);
                  if (soundRef.current) playPlayerHurtSound();
                  if (playerHp <= 0) {
                    eliminatePlayer(b.name, WEAPON_BY_ID[b.weaponId].shortEn);
                  }
                }
              }
            } else if (bestTargetBot) {
              b.yaw = Math.atan2(bestTargetBot.pos.x - b.pos.x, bestTargetBot.pos.z - b.pos.z);
              // Show tracers when near the player for lively battle royale atmosphere!
              if (Math.hypot(b.pos.x - playerPos.x, b.pos.z - playerPos.z) < 75) {
                vFrom.set(b.pos.x, b.pos.y + 1.25, b.pos.z);
                vTo.set(bestTargetBot.pos.x, bestTargetBot.pos.y + 1.1, bestTargetBot.pos.z);
                spawnTracer(vFrom, vTo, 0xfef08a);
              }
              const bDmg = 14 + Math.random() * 18;
              bestTargetBot.hp -= bDmg;
              if (bestTargetBot.hp <= 0) {
                bestTargetBot.state = 'DEAD';
                b.kills += 1;
                alive -= 1;
                setAliveCount(alive);
                if (alive % 2 === 0 || alive <= 25) {
                  pushKillFeed({
                    killer: b.name,
                    victim: bestTargetBot.name,
                    weapon: WEAPON_BY_ID[b.weaponId].shortEn,
                    isPlayerKiller: false,
                    isPlayerVictim: false,
                  });
                }
                if (curPhase === 'ALIVE' && alive <= 1) {
                  curPhase = 'VICTORY';
                  setPlacement(1);
                  setPhase('VICTORY');
                  document.exitPointerLock?.();
                }
              }
            }
          }
        }

        // Write instance transforms (legs + torso + head + weapon + chute + glowing floating marker)
        mDummy.rotation.set(0, b.yaw, 0);
        mDummy.scale.setScalar(1);

        mDummy.position.set(b.pos.x, b.pos.y + 0.39, b.pos.z);
        mDummy.updateMatrix();
        botLegsMesh.setMatrixAt(i, mDummy.matrix);

        mDummy.position.set(b.pos.x, b.pos.y + 1.28, b.pos.z);
        mDummy.updateMatrix();
        botTorsoMesh.setMatrixAt(i, mDummy.matrix);

        mDummy.position.set(b.pos.x, b.pos.y + 1.98, b.pos.z);
        mDummy.updateMatrix();
        botHeadMesh.setMatrixAt(i, mDummy.matrix);

        // Gun protruding forward in bot's facing direction
        mDummy.position.set(
          b.pos.x + Math.sin(b.yaw) * 0.56,
          b.pos.y + 1.28,
          b.pos.z + Math.cos(b.yaw) * 0.56
        );
        mDummy.updateMatrix();
        botGunMesh.setMatrixAt(i, mDummy.matrix);

        // Floating bright red diamond marker bobbing above head for clear visibility
        mDummy.position.set(b.pos.x, b.pos.y + 2.85 + Math.sin(elapsed * 4.2 + i) * 0.12, b.pos.z);
        mDummy.rotation.set(0, elapsed * 2.2 + i, 0);
        mDummy.scale.setScalar(1);
        mDummy.updateMatrix();
        botMarkerMesh.setMatrixAt(i, mDummy.matrix);

        if (b.state === 'GLIDE') {
          mDummy.position.set(b.pos.x, b.pos.y + 3.55, b.pos.z);
          mDummy.rotation.set(0, b.yaw, 0);
          mDummy.scale.setScalar(1);
        } else {
          mDummy.position.set(0, -120, 0);
          mDummy.rotation.set(0, 0, 0);
          mDummy.scale.setScalar(0.0001);
        }
        mDummy.updateMatrix();
        botChuteMesh.setMatrixAt(i, mDummy.matrix);
      }

      botLegsMesh.instanceMatrix.needsUpdate = true;
      botTorsoMesh.instanceMatrix.needsUpdate = true;
      botHeadMesh.instanceMatrix.needsUpdate = true;
      botGunMesh.instanceMatrix.needsUpdate = true;
      botChuteMesh.instanceMatrix.needsUpdate = true;
      botMarkerMesh.instanceMatrix.needsUpdate = true;

      // Update tracers
      for (let i = tracers.length - 1; i >= 0; i--) {
        const tr = tracers[i];
        tr.life -= dt;
        if (tr.life <= 0) {
          scene.remove(tr.line);
          tr.line.geometry.dispose();
          (tr.line.material as THREE.Material).dispose();
          tracers.splice(i, 1);
        } else {
          (tr.line.material as THREE.LineBasicMaterial).opacity = tr.life / tr.maxLife;
        }
      }

      // Throttled HUD updates + crisp 2D minimap
      if (now - lastHudSync > 120) {
        lastHudSync = now;
        setStormPhase(sPhaseIdx + 1);
        setStormTimer(Math.max(0, Math.ceil(sPhaseTimer)));
        const gY = brTerrainHeight(playerPos.x, playerPos.z);
        setAltitude(Math.max(0, Math.round(playerPos.y - gY)));
        drawMinimap();
      }

      renderer.render(scene, camera);
      if (isSoftwareGl) {
        window.setTimeout(() => {
          rafId = requestAnimationFrame(tick);
        }, 0);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      document.exitPointerLock?.();
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      window.removeEventListener('mousemove', onMouseMove);
      renderer.domElement.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      botLegsGeo.dispose();
      botTorsoGeo.dispose();
      botHeadGeo.dispose();
      botGunGeo.dispose();
      botChuteGeo.dispose();
      botMarkerGeo.dispose();
      botLegsMat.dispose();
      botTorsoMat.dispose();
      botHeadMat.dispose();
      botGunMat.dispose();
      botChuteMat.dispose();
      botMarkerMat.dispose();
      envTarget.dispose();
      grassTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
    };
  }, [matchSeed, showToast]);

  const activeItem = slots[activeSlot];
  const activeSpec = activeItem ? WEAPON_BY_ID[activeItem.weaponId] : null;
  const activeRarity = activeItem ? RARITY_META[activeItem.rarity] : null;
  const showSniperScope = Boolean(isAds && activeSpec?.scopeType === 'sniper' && phase === 'ALIVE');
  const showHoloScope = Boolean(isAds && activeSpec && activeSpec.scopeType !== 'sniper' && phase === 'ALIVE');

  return (
    <div className="relative h-screen w-full overflow-hidden bg-sky-900 select-none">
      {/* 3D WebGL Canvas */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* Low-HP red corner blood overlay */}
      <LowHealthBloodOverlay hp={hp} active={phase === 'ALIVE'} />

      {/* Storm edge tint */}
      {inStorm && phase === 'ALIVE' && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-10 border-[10px] border-purple-500/65 shadow-[inset_0_0_90px_rgba(168,85,247,0.65)]"
        />
      )}

      {/* Clear Open Sniper Scope */}
      {showSniperScope && (
        <div className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center">
          <div className="relative h-[74vmin] w-[74vmin] rounded-full border-[3px] border-slate-900/90 shadow-[0_0_0_9999px_rgba(2,6,23,0.92)]">
            <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-slate-950/90" />
            <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-slate-950/90" />
            <span className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-rose-500" />
          </div>
        </div>
      )}

      {/* Clear Red-Dot ADS */}
      {showHoloScope && (
        <div className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center">
          <div className="relative h-12 w-12 rounded-full border-[1.5px] border-amber-300/90">
            <span className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-rose-500" />
          </div>
        </div>
      )}

      {/* Hipfire Crosshair */}
      {phase === 'ALIVE' && !isAds && (
        <div className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center">
          <div className="relative h-7 w-7">
            <span className="absolute left-1/2 top-1/2 h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow" />
            <span className="absolute left-1/2 top-0 h-2 w-0.5 -translate-x-1/2 bg-white shadow" />
            <span className="absolute bottom-0 left-1/2 h-2 w-0.5 -translate-x-1/2 bg-white shadow" />
            <span className="absolute left-0 top-1/2 h-0.5 w-2 -translate-y-1/2 bg-white shadow" />
            <span className="absolute right-0 top-1/2 h-0.5 w-2 -translate-y-1/2 bg-white shadow" />
          </div>
        </div>
      )}

      {/* Hitmarker */}
      {hitmarker && phase === 'ALIVE' && (
        <div className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center">
          <Crosshair
            className={`h-8 w-8 rotate-45 ${hitmarker === 'head' ? 'text-amber-400' : 'text-white'}`}
            aria-hidden="true"
          />
        </div>
      )}

      {/* Center Interact Prompt */}
      {phase === 'ALIVE' && promptText && (
        <div className="pointer-events-none fixed left-1/2 top-[58%] z-20 -translate-x-1/2 rounded-lg border border-amber-400/60 bg-slate-950/88 px-4 py-1.5 text-xs font-bold text-amber-200 shadow-lg">
          {promptText}
        </div>
      )}

      {/* Toast */}
      {toastMsg && (
        <div className="pointer-events-none fixed left-1/2 top-20 z-30 -translate-x-1/2 rounded-xl border border-sky-400/50 bg-slate-950/90 px-5 py-2 text-xs font-bold text-sky-200 shadow-xl">
          {toastMsg}
        </div>
      )}

      {/* Top HUD */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-start justify-between gap-3 p-4">
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              document.exitPointerLock?.();
              onBackToMenu();
            }}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-white/15 bg-slate-950/85 px-3 text-xs font-bold text-white hover:bg-slate-900 cursor-pointer"
          >
            <BackArrow className="h-4 w-4" aria-hidden="true" />
            <span>{isAr ? 'الأطوار' : 'Modes'}</span>
          </button>
          <button
            type="button"
            onClick={onToggleSound}
            aria-label="Toggle Sound"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-slate-950/85 text-white hover:bg-slate-900 cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
          <div className="flex items-center gap-3 rounded-lg border border-white/15 bg-slate-950/85 px-3.5 py-2 text-xs font-bold text-white tabular-nums">
            <span className="inline-flex items-center gap-1 text-emerald-400">
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              {aliveCount}
            </span>
            <span className="inline-flex items-center gap-1 text-amber-400">
              <Skull className="h-3.5 w-3.5" aria-hidden="true" />
              {kills}
            </span>
            <span className="rounded bg-purple-600/35 px-2 py-0.5 font-mono text-[11px] text-purple-200">
              Z{stormPhase} · {stormTimer}s
            </span>
          </div>
        </div>

        {/* Killfeed + Minimap */}
        <div className="flex flex-col items-end gap-2">
          <canvas
            ref={minimapRef}
            width={136}
            height={136}
            className="rounded-xl border-2 border-white/30 bg-sky-950 shadow-xl"
          />
          <div className="hidden w-56 flex-col items-end gap-1 sm:flex">
            {killFeed.map((kf) => (
              <div
                key={kf.id}
                className="rounded-md border border-white/10 bg-slate-950/82 px-2 py-1 text-[10px] font-semibold text-white"
              >
                <span className={kf.isPlayerKiller ? 'text-amber-300' : 'text-sky-300'}>{kf.killer}</span>
                <span className="mx-1 text-slate-400">[{kf.weapon}]</span>
                <span className={kf.isPlayerVictim ? 'text-rose-400 font-bold' : 'text-zinc-200'}>{kf.victim}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Sky-Bus Drop Banner */}
      {phase === 'BUS' && (
        <div className="pointer-events-none fixed inset-x-0 bottom-16 z-30 flex flex-col items-center gap-3 p-4">
          <div className="rounded-xl border border-amber-400/60 bg-slate-950/88 px-5 py-2.5 text-center text-white shadow-2xl">
            <p className="inline-flex items-center gap-2 text-sm font-black text-amber-300">
              <Plane className="h-4 w-4" aria-hidden="true" />
              <span>{isAr ? 'أنت في الباص الطائر فوق السحاب!' : 'Riding the Sky-Bus above the clouds!'}</span>
            </p>
            <p className="mt-1 text-xs text-slate-300">
              {isAr ? 'اضغط Space للقفز والنزول على البيوت والصناديق' : 'Press SPACE to jump out and drop anywhere!'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => actionsRef.current.jumpFromBus()}
            className="pointer-events-auto rounded-xl bg-amber-500 px-8 py-3 text-base font-black text-slate-950 shadow-xl hover:bg-amber-400 cursor-pointer"
          >
            {isAr ? 'قفز من الباص (Space)' : 'DROP NOW (SPACE)'}
          </button>
        </div>
      )}

      {/* Gliding HUD */}
      {phase === 'DROP' && (
        <div className="pointer-events-none fixed left-1/2 bottom-16 z-30 -translate-x-1/2 rounded-xl border border-sky-400/50 bg-slate-950/85 px-5 py-2 text-center text-xs font-bold text-sky-200">
          {isAr ? `جاري النزول · الارتفاع ${altitude}م · وجّه بـ WASD` : `Gliding · Alt ${altitude}m · Steer with WASD`}
        </div>
      )}

      {/* Pointer lock reminder */}
      {phase === 'ALIVE' && !pointerLocked && (
        <div className="pointer-events-none fixed left-1/2 top-20 z-20 -translate-x-1/2 rounded-lg border border-white/15 bg-slate-950/85 px-3.5 py-1.5 text-xs text-white">
          {isAr ? 'اضغط داخل الشاشة للتصويب بالماوس' : 'Click inside to lock mouse aim'}
        </div>
      )}

      {/* Bottom Ground Combat HUD */}
      {phase === 'ALIVE' && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-wrap items-end justify-between gap-3 p-4">
          {/* Health Bar */}
          <div className="w-60 rounded-xl border border-white/15 bg-slate-950/88 p-3 text-white">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="inline-flex items-center gap-1.5 text-emerald-300">
                <Heart className="h-3.5 w-3.5 fill-emerald-400 text-emerald-400" aria-hidden="true" />
                {isAr ? 'الصحة' : 'HP'}
              </span>
              <span className="font-mono text-base tabular-nums">{hp} / 100</span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-white/15">
              <div
                style={{ width: `${Math.min(100, hp)}%` }}
                className={`h-full transition-all duration-150 ${hp > 40 ? 'bg-emerald-500' : 'bg-rose-500'}`}
              />
            </div>
            <p className="mt-1.5 inline-flex items-center gap-1 text-[10px] text-slate-400">
              <Shield className="h-3 w-3 text-sky-400" aria-hidden="true" />
              {isAr ? 'الميدكت يعيد صحتك كاملة 100' : 'Medkits restore FULL 100 HP'}
            </p>
          </div>

          {/* 5-Slot Rarity Hotbar + Ammo */}
          <div className="pointer-events-auto flex flex-col items-end gap-2">
            {activeItem && activeSpec && activeRarity && (
              <div className={`rounded-xl border px-4 py-2 text-end text-white ${activeRarity.borderClass} ${activeRarity.bgClass}`}>
                <p className={`text-[11px] font-bold ${activeRarity.textClass}`}>
                  {isAr ? `${activeSpec.shortAr} · ${activeRarity.labelAr}` : `${activeRarity.labelEn} ${activeSpec.shortEn}`}
                </p>
                <p className="font-mono text-2xl font-black leading-tight tabular-nums" dir="ltr">
                  {activeItem.mag} <span className="text-sm text-slate-400">/ {activeItem.reserve}</span>
                </p>
                {reloading && (
                  <p className="text-[10px] font-bold text-amber-300">{isAr ? 'جاري التلقيم...' : 'Reloading...'}</p>
                )}
              </div>
            )}

            <div className="flex items-center gap-1.5">
              {slots.map((s, idx) => {
                const isSel = idx === activeSlot;
                const sp = s ? WEAPON_BY_ID[s.weaponId] : null;
                const rm = s ? RARITY_META[s.rarity] : null;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => actionsRef.current.selectSlot(idx)}
                    className={`relative flex h-14 w-16 flex-col items-center justify-center rounded-xl border-2 text-center transition-all cursor-pointer sm:w-20 ${
                      isSel && rm
                        ? `${rm.borderClass} ${rm.bgClass} scale-105`
                        : s && rm
                          ? `${rm.borderClass}/60 bg-slate-950/85 opacity-85`
                          : 'border-white/15 bg-slate-950/65 text-zinc-500'
                    }`}
                  >
                    <span className="absolute left-1.5 top-0.5 font-mono text-[9px] text-slate-400">
                      {idx + 1}
                    </span>
                    {sp && rm ? (
                      <>
                        <span className="line-clamp-1 px-1 text-[10px] font-bold text-white">
                          {isAr ? sp.shortAr : sp.shortEn}
                        </span>
                        <span className={`text-[9px] font-bold ${rm.textClass}`}>
                          {isAr ? rm.labelAr : rm.labelEn}
                        </span>
                      </>
                    ) : (
                      <span className="text-[10px]">—</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* VICTORY ROYALE */}
      {phase === 'VICTORY' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-amber-950/82 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border-2 border-amber-400 bg-slate-950 p-8 text-center text-white shadow-2xl">
            <Trophy className="mx-auto h-16 w-16 text-amber-400" aria-hidden="true" />
            <h2 className="font-display mt-3 text-4xl font-black text-amber-300">
              {isAr ? 'فيكتوري رويال! #1' : 'VICTORY ROYALE! #1'}
            </h2>
            <p className="mt-2 font-mono text-sm text-slate-200 tabular-nums">
              {isAr ? `المركز: #1 / 100 · القتلات: ${kills}` : `Placement: #1 / 100 · Eliminations: ${kills}`}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={restartMatch}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-amber-500 px-7 py-2.5 text-sm font-black text-slate-950 hover:bg-amber-400 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>{isAr ? 'العب مجدداً' : 'Play Again'}</span>
              </button>
              <button
                type="button"
                onClick={onBackToMenu}
                className="min-h-[46px] rounded-xl border border-white/15 bg-white/8 px-6 py-2.5 text-sm font-semibold text-white hover:bg-white/15 cursor-pointer"
              >
                {isAr ? 'أطوار الشوتر' : 'Shooter Modes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ELIMINATED */}
      {phase === 'ELIMINATED' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-rose-950/84 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-rose-500/60 bg-slate-950 p-8 text-center text-white shadow-2xl">
            <Skull className="mx-auto h-14 w-14 text-rose-400" aria-hidden="true" />
            <h2 className="font-display mt-3 text-3xl font-black text-rose-400">
              {isAr ? `تم إقصاؤك — #${placement}` : `ELIMINATED — #${placement}`}
            </h2>
            <p className="mt-2 font-mono text-sm text-slate-300 tabular-nums">
              {isAr ? `القتلات: ${kills} · متبقٍ: ${aliveCount}` : `Eliminations: ${kills} · Alive: ${aliveCount}`}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={restartMatch}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-amber-500 px-7 py-2.5 text-sm font-black text-slate-950 hover:bg-amber-400 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>{isAr ? 'انزل مرة أخرى' : 'Drop Again'}</span>
              </button>
              <button
                type="button"
                onClick={onExit}
                className="min-h-[46px] rounded-xl border border-white/15 bg-white/8 px-6 py-2.5 text-sm font-semibold text-white hover:bg-white/15 cursor-pointer"
              >
                {isAr ? 'خروج' : 'Exit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
