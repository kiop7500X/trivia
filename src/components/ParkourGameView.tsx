import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Crosshair,
  Crown,
  Flag,
  Flame,
  Footprints,
  Hammer,
  Heart,
  Lock,
  Map,
  Play,
  RotateCcw,
  ShieldAlert,
  Skull,
  Swords,
  Trophy,
  Volume2,
  VolumeX,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import type { Language } from '../types';
import {
  playClickSound,
  playCorrectSound,
  playFinishSound,
  playWrongSound,
} from '../utils/sound';
import {
  BOSS_CONFIGS,
  PARKOUR_BIOMES,
  TOTAL_PARKOUR_STAGES,
  WEAPONS,
  WEAPON_ORDER,
  buildParkourStage,
  isBossStageNumber,
  type BossConfig,
  type MonsterKind,
  type ParkourBiome,
  type ParkourPlatform,
  type ParkourStage,
  type WeaponId,
} from './parkour/parkourLevels';

interface ParkourGameViewProps {
  lang: Language;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onBackHome: () => void;
}

interface SavedProgress {
  highestUnlocked: number;
  clearedStages: number[];
  bestScore: number;
  totalKills: number;
  lastStage?: number;
  ownedWeapons?: WeaponId[];
  weaponLevels?: Partial<Record<WeaponId, number>>;
}

const STORAGE_KEY = 'saha_alasila_parkour_v1';

const STAGE_AUTO_UNLOCKS: Array<{ stage: number; weapon: WeaponId }> = [
  { stage: 1, weapon: 'blade' },
  { stage: 3, weapon: 'axe' },
  { stage: 6, weapon: 'spear' },
  { stage: 10, weapon: 'bow' },
  { stage: 15, weapon: 'blaster' },
  { stage: 22, weapon: 'hammer' },
];

function getWeaponLevel(id: WeaponId, levels: Partial<Record<WeaponId, number>>): number {
  return Math.max(1, Math.floor(Number(levels[id]) || 1));
}

function getWeaponDmg(id: WeaponId, levels: Partial<Record<WeaponId, number>>): number {
  const lvl = getWeaponLevel(id, levels);
  // Balanced scaling: +18% per duplicate level, capped at +90% bonus so weapons stay fair
  const bonus = Math.min(0.9, (lvl - 1) * 0.18);
  return Math.round(WEAPONS[id].damage * (1 + bonus));
}

function getStageUnlockedWeapons(stageReached: number): WeaponId[] {
  return STAGE_AUTO_UNLOCKS.filter((u) => stageReached >= u.stage).map((u) => u.weapon);
}

function sanitizeWeaponList(list: unknown): WeaponId[] {
  const set = new Set<WeaponId>(['blade']);
  if (Array.isArray(list)) {
    for (const item of list) {
      if (typeof item === 'string' && WEAPON_ORDER.includes(item as WeaponId)) {
        set.add(item as WeaponId);
      }
    }
  }
  return WEAPON_ORDER.filter((id) => set.has(id));
}

function sanitizeWeaponLevels(
  raw: unknown,
  owned: WeaponId[]
): Partial<Record<WeaponId, number>> {
  const out: Partial<Record<WeaponId, number>> = { blade: 1 };
  const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  for (const id of WEAPON_ORDER) {
    const val = Math.floor(Number(src[id]) || 0);
    if (val >= 1) {
      out[id] = val;
    } else if (owned.includes(id)) {
      out[id] = 1;
    }
  }
  return out;
}

function loadProgress(): SavedProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SavedProgress>;
      const highestUnlocked = Math.max(1, Math.min(TOTAL_PARKOUR_STAGES, Number(parsed.highestUnlocked) || 1));
      const rawLast = Number(parsed.lastStage) || highestUnlocked;
      const mergedOwned = sanitizeWeaponList([
        ...(Array.isArray(parsed.ownedWeapons) ? parsed.ownedWeapons : []),
        ...getStageUnlockedWeapons(highestUnlocked),
      ]);
      const weaponLevels = sanitizeWeaponLevels(parsed.weaponLevels, mergedOwned);
      return {
        highestUnlocked,
        clearedStages: Array.isArray(parsed.clearedStages) ? parsed.clearedStages.filter((n) => typeof n === 'number') : [],
        bestScore: Number(parsed.bestScore) || 0,
        totalKills: Number(parsed.totalKills) || 0,
        lastStage: Math.max(1, Math.min(highestUnlocked, rawLast)),
        ownedWeapons: mergedOwned,
        weaponLevels,
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    highestUnlocked: 1,
    clearedStages: [],
    bestScore: 0,
    totalKills: 0,
    lastStage: 1,
    ownedWeapons: ['blade'],
    weaponLevels: { blade: 1 },
  };
}

function saveProgress(p: SavedProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    // ignore storage errors
  }
}

interface RuntimePlatform extends ParkourPlatform {
  curX: number;
  curY: number;
  prevX: number;
  prevY: number;
  crumbleState: 'idle' | 'shaking' | 'gone';
  crumbleTimer: number;
  bounceCompress: number;
}

interface RuntimeMonster {
  id: number;
  kind: MonsterKind;
  x: number;
  y: number;
  baseY: number;
  w: number;
  h: number;
  vx: number;
  minX: number;
  maxX: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  hitFlash: number;
  shootTimer: number;
  anim: number;
  noStomp: boolean;
  isMiniBoss: boolean;
  labelAr?: string;
  labelEn?: string;
}

interface RuntimeWeaponPickup {
  id: number;
  x: number;
  y: number;
  weaponId: WeaponId;
  collected: boolean;
  phase: number;
}

interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  life: number;
  fromBoss?: boolean;
  fromPlayer?: boolean;
  damage?: number;
  isWave?: boolean;
  isArrow?: boolean;
  effect?: 'fire' | 'slow';
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
}

interface BossCore {
  id: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  hitFlash: number;
  phase: number;
}

interface DashGhost {
  x: number;
  y: number;
  facing: 1 | -1;
  life: number;
}

interface BossState {
  active: boolean;
  config: BossConfig;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  facing: 1 | -1;
  state: 'idle' | 'telegraph' | 'charge' | 'leap' | 'barrage' | 'stunned';
  stateTimer: number;
  onGround: boolean;
  hitFlash: number;
  nextPattern: number;
  weaponDropTimer: number;
  anim: number;
  shieldActive: boolean;
  vulnerableTimer: number;
  phaseMask: number; // bit 1 = 66% triggered, bit 2 = 33% triggered
}

const LOGICAL_H = 720;
const PLAYER_W = 30;
const PLAYER_H = 44;
const GRAVITY = 1720;
const MOVE_SPEED = 325;
const JUMP_VEL = -635;
const DOUBLE_JUMP_VEL = -575;
const BOUNCE_VEL = -880;
const LETHAL_HIT_DAMAGE = 50;
const DASH_COOLDOWN = 3.0;
const DASH_DURATION = 0.22;
const DASH_SPEED = 860;
const DEFAULT_BOSS_CONFIG = BOSS_CONFIGS[50];
const BOSS_WEAPON_POOL: WeaponId[] = ['axe', 'spear', 'bow', 'blaster', 'hammer'];

function WeaponIcon({ id, className }: { id: WeaponId; className?: string }) {
  if (id === 'bow' || id === 'blaster') return <Crosshair className={className} aria-hidden="true" />;
  if (id === 'hammer') return <Hammer className={className} aria-hidden="true" />;
  if (id === 'spear') return <Zap className={className} aria-hidden="true" />;
  if (id === 'axe') return <Flame className={className} aria-hidden="true" />;
  return <Swords className={className} aria-hidden="true" />;
}

export function ParkourGameView({
  lang,
  soundEnabled,
  onToggleSound,
  onBackHome,
}: ParkourGameViewProps) {
  const isAr = lang === 'ar';
  const BackArrow = isAr ? ArrowRight : ArrowLeft;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [progress, setProgress] = useState<SavedProgress>(() => loadProgress());
  const [stageNum, setStageNum] = useState<number>(() => {
    const p = loadProgress();
    return Math.min(TOTAL_PARKOUR_STAGES, p.lastStage ?? p.highestUnlocked);
  });
  const [screen, setScreen] = useState<'MENU' | 'PLAYING' | 'STAGE_CLEAR' | 'DEAD' | 'BOSS_VICTORY'>('MENU');
  const [stageSelectOpen, setStageSelectOpen] = useState(false);

  const [hudHp, setHudHp] = useState(100);
  const [hudScore, setHudScore] = useState(0);
  const [hudKills, setHudKills] = useState(0);
  const [hudBossHp, setHudBossHp] = useState(DEFAULT_BOSS_CONFIG.hp);
  const [hudBossMaxHp, setHudBossMaxHp] = useState(DEFAULT_BOSS_CONFIG.hp);
  const [hudBossName, setHudBossName] = useState(DEFAULT_BOSS_CONFIG.name);
  const [hudBossVisible, setHudBossVisible] = useState(false);
  const [hudBossShield, setHudBossShield] = useState(false);
  const [hudBossCoresBroken, setHudBossCoresBroken] = useState(0);
  const [hudAttackReady, setHudAttackReady] = useState(true);
  const [hudDashCd, setHudDashCd] = useState(0);
  const [hudOwnedWeapons, setHudOwnedWeapons] = useState<WeaponId[]>(() => loadProgress().ownedWeapons ?? ['blade']);
  const [hudWeaponLevels, setHudWeaponLevels] = useState<Partial<Record<WeaponId, number>>>(
    () => loadProgress().weaponLevels ?? { blade: 1 }
  );
  const [hudEquipped, setHudEquipped] = useState<WeaponId>('blade');
  const [hudCheckpointActive, setHudCheckpointActive] = useState(false);
  const [hudCheckpointDeaths, setHudCheckpointDeaths] = useState(0);
  const [hudSlowed, setHudSlowed] = useState(false);
  const [hudGuardianAlive, setHudGuardianAlive] = useState(false);
  const [hudGuardianName, setHudGuardianName] = useState('');

  const currentBiome: ParkourBiome = useMemo(() => buildParkourStage(stageNum).biome, [stageNum]);

  const soundRef = useRef(soundEnabled);
  soundRef.current = soundEnabled;
  const langRef = useRef(lang);
  langRef.current = lang;
  const screenRef = useRef(screen);
  screenRef.current = screen;
  const stageSelectRef = useRef(false);
  stageSelectRef.current = stageSelectOpen;

  const inputRef = useRef({
    left: false,
    right: false,
    jumpPressed: false,
    jumpQueued: 0,
    attackQueued: 0,
    dashQueued: 0,
  });

  const simRef = useRef<{
    stage: ParkourStage;
    platforms: RuntimePlatform[];
    monsters: RuntimeMonster[];
    weapons: RuntimeWeaponPickup[];
    checkpointsReached: boolean[];
    projectiles: Projectile[];
    particles: Particle[];
    texts: FloatingText[];
    dashGhosts: DashGhost[];
    bossCores: BossCore[];
    player: {
      x: number;
      y: number;
      vx: number;
      vy: number;
      w: number;
      h: number;
      facing: 1 | -1;
      hp: number;
      maxHp: number;
      onGround: boolean;
      coyote: number;
      jumpsLeft: number;
      invuln: number;
      attackTimer: number;
      attackCd: number;
      attackWeapon: WeaponId;
      dashTimer: number;
      dashCd: number;
      isDashing: boolean;
      checkpointX: number;
      checkpointY: number;
      hasCheckpoint: boolean;
      checkpointDeaths: number;
      slowTimer: number;
      ownedWeapons: WeaponId[];
      weaponLevels: Partial<Record<WeaponId, number>>;
      equippedWeapon: WeaponId;
      anim: number;
    };
    boss: BossState;
    score: number;
    kills: number;
    camX: number;
    shake: number;
    hitstop: number;
    time: number;
    ambient: Array<{ x: number; y: number; r: number; s: number; a: number }>;
  } | null>(null);

  const equipWeapon = useCallback((id: WeaponId) => {
    const sim = simRef.current;
    if (!sim || !sim.player.ownedWeapons.includes(id)) return;
    sim.player.equippedWeapon = id;
    setHudEquipped(id);
    if (soundRef.current) playClickSound();
  }, []);

  const initStageSim = useCallback((num: number, keepRunState = false) => {
    const stage = buildParkourStage(num);
    const platforms: RuntimePlatform[] = stage.platforms.map((p) => ({
      ...p,
      curX: p.x,
      curY: p.y,
      prevX: p.x,
      prevY: p.y,
      crumbleState: 'idle',
      crumbleTimer: 0,
      bounceCompress: 0,
    }));
    const monsters: RuntimeMonster[] = stage.monsters.map((m) => {
      const w =
        m.kind === 'armored_slime'
          ? 64
          : m.kind === 'spike_golem'
            ? 58
            : m.kind === 'iron_brute'
              ? 62
              : m.kind === 'fire_mage' || m.kind === 'slow_mage'
                ? m.isMiniBoss
                  ? 52
                  : 38
                : m.kind === 'slime' && m.isMiniBoss
                  ? 52
                  : m.kind === 'guard'
                    ? 38
                    : m.kind === 'drone'
                      ? 36
                      : 32;
      const h =
        m.kind === 'armored_slime'
          ? 54
          : m.kind === 'spike_golem'
            ? 62
            : m.kind === 'iron_brute'
              ? 66
              : m.kind === 'fire_mage' || m.kind === 'slow_mage'
                ? m.isMiniBoss
                  ? 62
                  : 46
                : m.kind === 'slime' && m.isMiniBoss
                  ? 44
                  : m.kind === 'guard'
                    ? 46
                    : m.kind === 'drone'
                      ? 28
                      : m.kind === 'archer'
                        ? 40
                        : 28;
      return {
        id: m.id,
        kind: m.kind,
        x: m.x,
        y: m.y,
        baseY: m.y,
        w,
        h,
        vx: m.speed * (m.id % 2 === 0 ? 1 : -1),
        minX: m.minX,
        maxX: m.maxX,
        hp: m.hp,
        maxHp: m.hp,
        alive: true,
        hitFlash: 0,
        shootTimer: 1.5 + (m.id % 3) * 0.6,
        anim: m.id * 1.1,
        noStomp: Boolean(m.noStomp),
        isMiniBoss: Boolean(m.isMiniBoss),
        labelAr: m.labelAr,
        labelEn: m.labelEn,
      };
    });
    const weapons: RuntimeWeaponPickup[] = stage.weapons.map((wp, idx) => ({
      id: wp.id,
      x: wp.x,
      y: wp.y,
      weaponId: wp.weaponId,
      collected: false,
      phase: idx * 1.35,
    }));

    const cfg = stage.bossConfig ?? DEFAULT_BOSS_CONFIG;
    const coreMaxHp = 38 + cfg.tier * 12;
    const bossCores: BossCore[] = stage.isBossStage
      ? [
          { id: 1, x: 270, y: 378, hp: coreMaxHp, maxHp: coreMaxHp, alive: true, hitFlash: 0, phase: 0 },
          { id: 2, x: 780, y: 296, hp: coreMaxHp, maxHp: coreMaxHp, alive: true, hitFlash: 0, phase: 2.1 },
          { id: 3, x: 1290, y: 378, hp: coreMaxHp, maxHp: coreMaxHp, alive: true, hitFlash: 0, phase: 4.2 },
        ]
      : [];
    const boss: BossState = {
      active: stage.isBossStage,
      config: cfg,
      name: cfg.name,
      x: 1180,
      y: 444,
      w: 88 + cfg.tier * 4,
      h: 110 + cfg.tier * 4,
      vx: 0,
      vy: 0,
      hp: cfg.hp,
      maxHp: cfg.hp,
      facing: -1,
      state: 'idle',
      stateTimer: 1.15,
      onGround: true,
      hitFlash: 0,
      nextPattern: 0,
      weaponDropTimer: 10,
      anim: 0,
      shieldActive: stage.isBossStage,
      vulnerableTimer: 0,
      phaseMask: 0,
    };

    const saved = loadProgress();
    const maxStageReached = Math.max(saved.highestUnlocked, num);
    const prevScore = keepRunState && simRef.current ? simRef.current.score : 0;
    const prevKills = keepRunState && simRef.current ? simRef.current.kills : 0;
    const prevOwned: WeaponId[] = sanitizeWeaponList([
      ...(saved.ownedWeapons ?? []),
      ...getStageUnlockedWeapons(maxStageReached),
      ...(keepRunState && simRef.current ? simRef.current.player.ownedWeapons : []),
    ]);
    const prevLevels: Partial<Record<WeaponId, number>> = sanitizeWeaponLevels(
      keepRunState && simRef.current
        ? { ...(saved.weaponLevels ?? {}), ...simRef.current.player.weaponLevels }
        : saved.weaponLevels,
      prevOwned
    );
    const prevEquipped: WeaponId =
      keepRunState && simRef.current && prevOwned.includes(simRef.current.player.equippedWeapon)
        ? simRef.current.player.equippedWeapon
        : prevOwned[prevOwned.length - 1] ?? 'blade';

    const ambient = Array.from({ length: 34 }, () => ({
      x: Math.random() * Math.max(1400, stage.length),
      y: Math.random() * LOGICAL_H,
      r: 1.5 + Math.random() * 2.5,
      s: 16 + Math.random() * 34,
      a: 0.25 + Math.random() * 0.55,
    }));

    const miniBoss = monsters.find((m) => m.isMiniBoss && m.alive);

    simRef.current = {
      stage,
      platforms,
      monsters,
      weapons,
      checkpointsReached: stage.checkpoints.map(() => false),
      projectiles: [],
      particles: [],
      texts: [],
      dashGhosts: [],
      bossCores,
      player: {
        x: stage.spawnX,
        y: stage.spawnY,
        vx: 0,
        vy: 0,
        w: PLAYER_W,
        h: PLAYER_H,
        facing: 1,
        hp: 100,
        maxHp: 100,
        onGround: false,
        coyote: 0,
        jumpsLeft: 2,
        invuln: 0,
        attackTimer: 0,
        attackCd: 0,
        attackWeapon: prevEquipped,
        dashTimer: 0,
        dashCd: 0,
        isDashing: false,
        checkpointX: stage.spawnX,
        checkpointY: stage.spawnY,
        hasCheckpoint: false,
        checkpointDeaths: 0,
        slowTimer: 0,
        ownedWeapons: prevOwned,
        weaponLevels: prevLevels,
        equippedWeapon: prevEquipped,
        anim: 0,
      },
      boss,
      score: prevScore,
      kills: prevKills,
      camX: 0,
      shake: 0,
      hitstop: 0,
      time: 0,
      ambient,
    };

    setStageNum(num);
    setProgress((prev) => {
      const next: SavedProgress = {
        ...prev,
        lastStage: num,
        highestUnlocked: Math.max(prev.highestUnlocked, num),
        ownedWeapons: prevOwned,
        weaponLevels: prevLevels,
      };
      saveProgress(next);
      return next;
    });
    setHudHp(100);
    setHudScore(prevScore);
    setHudKills(prevKills);
    setHudBossVisible(stage.isBossStage);
    setHudBossShield(stage.isBossStage);
    setHudBossCoresBroken(0);
    setHudBossHp(cfg.hp);
    setHudBossMaxHp(cfg.hp);
    setHudBossName(cfg.name);
    setHudAttackReady(true);
    setHudDashCd(0);
    setHudOwnedWeapons(prevOwned);
    setHudWeaponLevels({ ...prevLevels });
    setHudEquipped(prevEquipped);
    setHudCheckpointActive(false);
    setHudCheckpointDeaths(0);
    setHudSlowed(false);
    setHudGuardianAlive(Boolean(miniBoss));
    setHudGuardianName(
      miniBoss ? (langRef.current === 'ar' ? miniBoss.labelAr ?? '' : miniBoss.labelEn ?? '') : ''
    );
  }, []);

  const persistUpdate = useCallback((updater: (prev: SavedProgress) => SavedProgress) => {
    setProgress((prev) => {
      const next = updater(prev);
      saveProgress(next);
      return next;
    });
  }, []);

  const startStage = useCallback(
    (num: number, keepRunState = false) => {
      if (soundRef.current) playClickSound();
      initStageSim(num, keepRunState);
      setStageSelectOpen(false);
      setScreen('PLAYING');
    },
    [initStageSim]
  );

  // Initialize preview stage on mount
  useEffect(() => {
    initStageSim(stageNum, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keyboard listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (stageSelectRef.current) {
        if (e.key === 'Escape') setStageSelectOpen(false);
        return;
      }
      if (screenRef.current !== 'PLAYING') {
        if (e.key === 'Enter' && screenRef.current === 'STAGE_CLEAR') {
          startStage(Math.min(TOTAL_PARKOUR_STAGES, stageNum + 1), true);
        } else if (e.key === 'Enter' && screenRef.current === 'DEAD') {
          startStage(stageNum, false);
        }
        return;
      }

      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        inputRef.current.left = true;
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        inputRef.current.right = true;
      } else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        if (!e.repeat) {
          inputRef.current.jumpQueued = 0.14;
        }
        inputRef.current.jumpPressed = true;
      } else if (
        e.code === 'ShiftLeft' ||
        e.code === 'ShiftRight' ||
        e.code === 'KeyC' ||
        e.code === 'KeyE' ||
        e.code === 'KeyL'
      ) {
        e.preventDefault();
        if (!e.repeat) inputRef.current.dashQueued = 0.16;
      } else if (
        e.code === 'KeyJ' ||
        e.code === 'KeyX' ||
        e.code === 'KeyK' ||
        e.code === 'KeyF'
      ) {
        e.preventDefault();
        if (!e.repeat) inputRef.current.attackQueued = 0.14;
      } else if (e.key >= '1' && e.key <= '6') {
        const wId = WEAPON_ORDER[Number(e.key) - 1];
        if (wId) equipWeapon(wId);
      } else if (e.code === 'KeyR') {
        startStage(stageNum, false);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        inputRef.current.left = false;
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        inputRef.current.right = false;
      } else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        inputRef.current.jumpPressed = false;
      }
    };

    const onBlur = () => {
      inputRef.current.left = false;
      inputRef.current.right = false;
      inputRef.current.jumpPressed = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [equipWeapon, stageNum, startStage]);

  // Main 60fps simulation & renderer loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();
    let lastHudHp = -1;
    let lastHudBossHp = -1;
    let lastHudAttack = true;
    let lastHudDashCeil = 0;

    const spawnBurst = (x: number, y: number, color: string, count = 12, speed = 170) => {
      const sim = simRef.current;
      if (!sim) return;
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 40 + Math.random() * speed;
        sim.particles.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 45,
          size: 3 + Math.random() * 4,
          color,
          life: 0.35 + Math.random() * 0.3,
          maxLife: 0.65,
        });
      }
    };

    const triggerHardcoreLoss = () => {
      const sim = simRef.current;
      if (!sim) return;
      sim.player.hp = 0;
      setHudHp(0);
      sim.shake = 0.3;
      if (soundRef.current) playWrongSound();
      // Keep ALL unlocked/cleared stages AND unlocked weapons saved,
      // but reset ONLY weapon levels back to Level 1 on death.
      const resetLevels: Partial<Record<WeaponId, number>> = { blade: 1 };
      for (const wId of sim.player.ownedWeapons) {
        resetLevels[wId] = 1;
      }
      sim.player.weaponLevels = resetLevels;
      setHudWeaponLevels({ ...resetLevels });
      persistUpdate((prev) => ({
        ...prev,
        lastStage: sim.stage.stageNumber,
        highestUnlocked: Math.max(prev.highestUnlocked, sim.stage.stageNumber),
        weaponLevels: resetLevels,
      }));
      setScreen('DEAD');
    };

    const handlePlayerDeath = () => {
      const sim = simRef.current;
      if (!sim) return;
      const p = sim.player;
      p.slowTimer = 0;
      setHudSlowed(false);

      if (p.hasCheckpoint) {
        p.checkpointDeaths += 1;
        if (p.checkpointDeaths < 3) {
          // Respawn at active checkpoint (up to 2 retries; 3rd death sends you to stage start)
          p.hp = p.maxHp;
          p.x = p.checkpointX;
          p.y = p.checkpointY;
          p.vx = 0;
          p.vy = -120;
          p.invuln = 1.6;
          sim.shake = 0.25;
          setHudHp(p.maxHp);
          setHudCheckpointDeaths(p.checkpointDeaths);
          if (soundRef.current) playWrongSound();
          spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#34d399', 20, 180);
          sim.texts.push({
            x: p.x + p.w / 2,
            y: p.y - 18,
            vy: -55,
            text:
              langRef.current === 'ar'
                ? `نقطة الحفظ (${p.checkpointDeaths}/3)`
                : `CHECKPOINT (${p.checkpointDeaths}/3)`,
            color: p.checkpointDeaths === 2 ? '#fbbf24' : '#34d399',
            life: 1.45,
          });
          return;
        }

        // 3rd death at checkpoint — RESET back to the START of this stage!
        p.hasCheckpoint = false;
        p.checkpointDeaths = 0;
        p.checkpointX = sim.stage.spawnX;
        p.checkpointY = sim.stage.spawnY;
        sim.checkpointsReached = sim.stage.checkpoints.map(() => false);
        p.hp = p.maxHp;
        p.x = sim.stage.spawnX;
        p.y = sim.stage.spawnY;
        p.vx = 0;
        p.vy = 0;
        p.invuln = 1.6;
        sim.camX = 0;
        sim.shake = 0.35;
        setHudHp(p.maxHp);
        setHudCheckpointActive(false);
        setHudCheckpointDeaths(0);
        // Reset weapon levels to 1 on full death penalty
        const resetLevels: Partial<Record<WeaponId, number>> = { blade: 1 };
        for (const wId of p.ownedWeapons) resetLevels[wId] = 1;
        p.weaponLevels = resetLevels;
        setHudWeaponLevels({ ...resetLevels });
        persistUpdate((prev) => ({
          ...prev,
          lastStage: sim.stage.stageNumber,
          highestUnlocked: Math.max(prev.highestUnlocked, sim.stage.stageNumber),
          weaponLevels: resetLevels,
        }));
        if (soundRef.current) playWrongSound();
        spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#f43f5e', 26, 210);
        sim.texts.push({
          x: p.x + p.w / 2,
          y: p.y - 22,
          vy: -52,
          text:
            langRef.current === 'ar'
              ? '3 وفيات! عدت لبداية المرحلة'
              : '3 DEATHS! BACK TO STAGE START',
          color: '#fb7185',
          life: 1.9,
        });
        return;
      }

      triggerHardcoreLoss();
    };

    const damagePlayer = (_amount: number, knockFromX: number) => {
      const sim = simRef.current;
      if (!sim || sim.player.invuln > 0) return;
      const p = sim.player;
      const dmg = LETHAL_HIT_DAMAGE; // Every hit in Parkour deals 50 HP (2 hits = death!)
      p.hp = Math.max(0, p.hp - dmg);
      p.invuln = 1.05;
      p.vx = p.x + p.w / 2 >= knockFromX ? 300 : -300;
      p.vy = -345;
      sim.shake = 0.32;
      if (soundRef.current) playWrongSound();
      spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#f43f5e', 16, 175);
      sim.texts.push({
        x: p.x + p.w / 2,
        y: p.y - 12,
        vy: -60,
        text: `-${dmg}`,
        color: '#fb7185',
        life: 0.95,
      });
      if (p.hp <= 0) {
        handlePlayerDeath();
      }
    };

    const killMonster = (m: RuntimeMonster) => {
      const sim = simRef.current;
      if (!sim || !m.alive) return;
      m.alive = false;
      sim.kills += 1;
      const pts = m.isMiniBoss
        ? 140
        : m.kind === 'slow_mage'
          ? 50
          : m.kind === 'fire_mage'
            ? 45
            : m.kind === 'guard'
              ? 40
              : m.kind === 'drone'
                ? 35
                : m.kind === 'archer'
                  ? 30
                  : 20;
      sim.score += pts;
      setHudKills(sim.kills);
      setHudScore(sim.score);
      sim.shake = Math.max(sim.shake, m.isMiniBoss ? 0.3 : 0.14);
      sim.hitstop = m.isMiniBoss ? 0.08 : 0.045;
      if (soundRef.current) {
        if (m.isMiniBoss) playFinishSound(true);
        else playCorrectSound();
      }
      const col =
        m.kind === 'armored_slime'
          ? '#10b981'
          : m.kind === 'spike_golem'
            ? '#f59e0b'
            : m.kind === 'iron_brute'
              ? '#ef4444'
              : m.kind === 'fire_mage'
                ? '#fb923c'
                : m.kind === 'slow_mage'
                  ? '#38bdf8'
                  : m.kind === 'slime'
                    ? '#4ade80'
                    : m.kind === 'archer'
                      ? '#c084fc'
                      : m.kind === 'guard'
                        ? '#f97316'
                        : '#38bdf8';
      spawnBurst(m.x + m.w / 2, m.y + m.h / 2, col, m.isMiniBoss ? 34 : 18, m.isMiniBoss ? 290 : 210);
      sim.texts.push({
        x: m.x + m.w / 2,
        y: m.y - 12,
        vy: -65,
        text: m.isMiniBoss
          ? langRef.current === 'ar'
            ? `انفتحت البوابة! +${pts}`
            : `PORTAL OPEN! +${pts}`
          : `+${pts}`,
        color: m.isMiniBoss ? '#34d399' : '#facc15',
        life: m.isMiniBoss ? 1.5 : 0.9,
      });

      if (m.isMiniBoss) {
        const stillAlive = sim.monsters.some((x) => x.isMiniBoss && x.alive);
        setHudGuardianAlive(stillAlive);
      }

      persistUpdate((prev) => ({
        ...prev,
        bestScore: Math.max(prev.bestScore, sim.score),
        totalKills: prev.totalKills + 1,
      }));
    };

    const damageMonster = (m: RuntimeMonster, amount: number, knockDir: 1 | -1, color: string) => {
      const sim = simRef.current;
      if (!sim || !m.alive) return;
      m.hp -= amount;
      m.hitFlash = 0.16;
      // Slight knockback kept inside patrol bounds
      m.x = Math.max(m.minX, Math.min(m.maxX, m.x + knockDir * (m.isMiniBoss ? 12 : 20)));
      spawnBurst(m.x + m.w / 2, m.y + m.h / 2, color, 10, 170);
      if (m.hp <= 0) {
        killMonster(m);
      } else {
        if (soundRef.current) playClickSound();
        sim.texts.push({
          x: m.x + m.w / 2,
          y: m.y - 10,
          vy: -55,
          text: `-${amount}`,
          color,
          life: 0.65,
        });
      }
    };

    const respawnBossCores = (b: BossState) => {
      const sim = simRef.current;
      if (!sim) return;
      const coreMaxHp = 38 + b.config.tier * 12;
      sim.bossCores = [
        { id: Date.now() + 1, x: 270, y: 378, hp: coreMaxHp, maxHp: coreMaxHp, alive: true, hitFlash: 0, phase: 0 },
        { id: Date.now() + 2, x: 780, y: 296, hp: coreMaxHp, maxHp: coreMaxHp, alive: true, hitFlash: 0, phase: 2.1 },
        { id: Date.now() + 3, x: 1290, y: 378, hp: coreMaxHp, maxHp: coreMaxHp, alive: true, hitFlash: 0, phase: 4.2 },
      ];
      b.shieldActive = true;
      b.vulnerableTimer = 0;
      setHudBossShield(true);
      setHudBossCoresBroken(0);
      sim.shake = Math.max(sim.shake, 0.35);
      spawnBurst(b.x + b.w / 2, b.y + b.h / 2, '#38bdf8', 32, 290);
      sim.texts.push({
        x: b.x + b.w / 2,
        y: b.y - 34,
        vy: -42,
        text: langRef.current === 'ar' ? 'تفعّل الدرع! اكسر الكريستالات!' : 'SHIELD UP! BREAK CRYSTALS!',
        color: '#7dd3fc',
        life: 1.85,
      });
    };

    const damageCore = (core: BossCore, amount: number, color: string) => {
      const sim = simRef.current;
      if (!sim || !core.alive) return;
      core.hp -= amount;
      core.hitFlash = 0.16;
      spawnBurst(core.x, core.y, '#7dd3fc', 10, 165);
      if (core.hp <= 0) {
        core.alive = false;
        const broken = sim.bossCores.filter((c) => !c.alive).length;
        setHudBossCoresBroken(broken);
        spawnBurst(core.x, core.y, '#38bdf8', 28, 250);
        if (soundRef.current) playCorrectSound();
        sim.texts.push({
          x: core.x,
          y: core.y - 26,
          vy: -60,
          text:
            langRef.current === 'ar'
              ? `كريستالة مدمرة! (${broken}/3)`
              : `CRYSTAL SHATTERED! (${broken}/3)`,
          color: '#fde047',
          life: 1.35,
        });

        if (broken >= 3 && sim.boss.active) {
          const b = sim.boss;
          b.shieldActive = false;
          b.vulnerableTimer = 7.5;
          b.state = 'stunned';
          b.stateTimer = 3.8;
          b.vx = 0;
          sim.player.hp = Math.min(sim.player.maxHp, sim.player.hp + 50);
          setHudHp(Math.round(sim.player.hp));
          setHudBossShield(false);
          sim.shake = 0.45;
          if (soundRef.current) playFinishSound(true);
          spawnBurst(b.x + b.w / 2, b.y + b.h / 2, '#facc15', 38, 320);
          sim.texts.push({
            x: b.x + b.w / 2,
            y: b.y - 42,
            vy: -48,
            text:
              langRef.current === 'ar'
                ? 'انكسر الدرع! اضرب الآن! (+50 دم)'
                : 'SHIELD BROKEN! STRIKE! (+50 HP)',
            color: '#facc15',
            life: 2.1,
          });
        }
      } else {
        if (soundRef.current) playClickSound();
        sim.texts.push({
          x: core.x,
          y: core.y - 20,
          vy: -50,
          text: `-${amount}`,
          color,
          life: 0.65,
        });
      }
    };

    const damageBoss = (amount: number) => {
      const sim = simRef.current;
      if (!sim || !sim.boss.active || sim.boss.hp <= 0) return;
      const b = sim.boss;

      if (b.shieldActive) {
        // Shielded — player MUST destroy the 3 Mission Crystals first!
        b.hitFlash = 0.1;
        spawnBurst(b.x + b.w / 2, b.y + b.h / 2, '#38bdf8', 8, 130);
        if (soundRef.current) playClickSound();
        if (sim.texts.filter((t) => t.color === '#7dd3fc').length === 0) {
          sim.texts.push({
            x: b.x + b.w / 2,
            y: b.y - 26,
            vy: -45,
            text: langRef.current === 'ar' ? 'اكسر الكريستالات الـ3!' : 'BREAK 3 CRYSTALS!',
            color: '#7dd3fc',
            life: 1.0,
          });
        }
        return;
      }

      const mult = b.vulnerableTimer > 0 ? 2.2 : 1.0;
      const finalDmg = Math.round(amount * mult);
      b.hp = Math.max(0, b.hp - finalDmg);
      b.hitFlash = 0.18;
      sim.shake = Math.max(sim.shake, 0.2);
      sim.hitstop = 0.04;
      sim.score += 20;
      setHudScore(sim.score);
      if (soundRef.current) playCorrectSound();
      spawnBurst(b.x + b.w / 2, b.y + b.h / 2, mult > 1 ? '#fde047' : '#f97316', 14, 220);
      sim.texts.push({
        x: b.x + b.w / 2,
        y: b.y - 18,
        vy: -70,
        text: mult > 1 ? `CRIT -${finalDmg}!` : `-${finalDmg}`,
        color: mult > 1 ? '#fde047' : '#fb923c',
        life: 0.9,
      });

      // Re-shield & trigger new crystal mission waves at 66% and 33% HP!
      if (b.hp > 0 && b.hp <= b.maxHp * 0.66 && (b.phaseMask & 1) === 0) {
        b.phaseMask |= 1;
        respawnBossCores(b);
      } else if (b.hp > 0 && b.hp <= b.maxHp * 0.33 && (b.phaseMask & 2) === 0) {
        b.phaseMask |= 2;
        respawnBossCores(b);
      }

      if (b.hp <= 0) {
        b.active = false;
        b.shieldActive = false;
        sim.bossCores = [];
        const clearedNum = sim.stage.stageNumber;
        const isFinal = clearedNum === TOTAL_PARKOUR_STAGES;
        sim.score += isFinal ? 1000 : 450;
        sim.kills += 1;
        setHudScore(sim.score);
        setHudKills(sim.kills);
        setHudBossHp(0);
        spawnBurst(b.x + b.w / 2, b.y + b.h / 2, '#facc15', 45, 360);
        spawnBurst(b.x + b.w / 2, b.y + b.h / 2, b.config.accentColor, 35, 320);
        if (soundRef.current) playFinishSound(true);
        persistUpdate((prev) => {
          const cleared = prev.clearedStages.includes(clearedNum)
            ? prev.clearedStages
            : [...prev.clearedStages, clearedNum];
          return {
            ...prev,
            highestUnlocked: Math.max(
              prev.highestUnlocked,
              Math.min(TOTAL_PARKOUR_STAGES, clearedNum + 1)
            ),
            clearedStages: cleared,
            bestScore: Math.max(prev.bestScore, sim.score),
            totalKills: prev.totalKills + 1,
          };
        });
        setScreen(isFinal ? 'BOSS_VICTORY' : 'STAGE_CLEAR');
      }
    };

    const tick = (now: number) => {
      const rawDt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.max(320, Math.round(rect.width * dpr));
      const ch = Math.max(240, Math.round(rect.height * dpr));
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }

      const scale = ch / LOGICAL_H;
      const viewW = cw / scale;

      const sim = simRef.current;
      if (!sim) {
        rafId = requestAnimationFrame(tick);
        return;
      }

      const isPlaying = screenRef.current === 'PLAYING' && !stageSelectRef.current;
      const dt = sim.hitstop > 0 ? 0 : rawDt;
      if (sim.hitstop > 0) sim.hitstop = Math.max(0, sim.hitstop - rawDt);

      sim.time += rawDt;

      // Ambient particles
      for (const ap of sim.ambient) {
        ap.y -= ap.s * rawDt;
        ap.x += Math.sin(sim.time * 0.8 + ap.y * 0.01) * 14 * rawDt;
        if (ap.y < -20) {
          ap.y = LOGICAL_H + 20;
          ap.x = sim.camX + Math.random() * viewW;
        }
      }

      if (isPlaying && dt > 0) {
        const p = sim.player;
        const inp = inputRef.current;

        // 1. Platforms
        for (const plat of sim.platforms) {
          plat.prevX = plat.curX;
          plat.prevY = plat.curY;
          if (plat.kind === 'moving' && plat.moveRange && plat.moveSpeed) {
            const offset = Math.sin(sim.time * plat.moveSpeed + (plat.movePhase ?? 0)) * plat.moveRange;
            if (plat.moveAxis === 'y') plat.curY = plat.y + offset;
            else plat.curX = plat.x + offset;
          }
          if (plat.bounceCompress > 0) plat.bounceCompress = Math.max(0, plat.bounceCompress - dt * 5);
          if (plat.kind === 'crumble') {
            if (plat.crumbleState === 'shaking') {
              plat.crumbleTimer -= dt;
              if (plat.crumbleTimer <= 0) {
                plat.crumbleState = 'gone';
                plat.crumbleTimer = 2.6;
                spawnBurst(plat.curX + plat.w / 2, plat.curY + 12, '#cbd5e1', 10, 120);
              }
            } else if (plat.crumbleState === 'gone') {
              plat.crumbleTimer -= dt;
              if (plat.crumbleTimer <= 0) plat.crumbleState = 'idle';
            }
          }
        }

        // 2. Player timers
        if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
        if (p.attackTimer > 0) p.attackTimer = Math.max(0, p.attackTimer - dt);
        if (p.attackCd > 0) p.attackCd = Math.max(0, p.attackCd - dt);
        if (p.dashCd > 0) p.dashCd = Math.max(0, p.dashCd - dt);
        if (p.dashTimer > 0) {
          p.dashTimer = Math.max(0, p.dashTimer - dt);
          if (p.isDashing) {
            sim.dashGhosts.push({ x: p.x, y: p.y, facing: p.facing, life: 0.22 });
            if (p.dashTimer === 0) p.isDashing = false;
          }
        }
        if (p.slowTimer > 0) {
          p.slowTimer = Math.max(0, p.slowTimer - dt);
          if (p.slowTimer === 0) setHudSlowed(false);
        }
        if (inp.jumpQueued > 0) inp.jumpQueued = Math.max(0, inp.jumpQueued - dt);
        if (inp.attackQueued > 0) inp.attackQueued = Math.max(0, inp.attackQueued - dt);
        if (inp.dashQueued > 0) inp.dashQueued = Math.max(0, inp.dashQueued - dt);

        // Dash Action! (3-second cooldown, works in ALL stages, brief i-frames to dodge 2-hit attacks!)
        if (inp.dashQueued > 0 && p.dashCd <= 0) {
          inp.dashQueued = 0;
          const moveDir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
          const dashDir: 1 | -1 = moveDir !== 0 ? (moveDir as 1 | -1) : p.facing;
          p.facing = dashDir;
          p.dashTimer = DASH_DURATION;
          p.isDashing = true;
          p.dashCd = DASH_COOLDOWN;
          p.invuln = Math.max(p.invuln, DASH_DURATION + 0.08);
          p.vx = dashDir * DASH_SPEED;
          p.vy = Math.min(p.vy, 0);
          sim.shake = Math.max(sim.shake, 0.08);
          if (soundRef.current) playClickSound();
          spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#38bdf8', 14, 190);
        }

        // Decay dash ghost trail
        for (let gi = sim.dashGhosts.length - 1; gi >= 0; gi--) {
          sim.dashGhosts[gi].life -= dt;
          if (sim.dashGhosts[gi].life <= 0) sim.dashGhosts.splice(gi, 1);
        }

        // Weapon Attack!
        if (inp.attackQueued > 0 && p.attackCd <= 0) {
          inp.attackQueued = 0;
          const wpn = WEAPONS[p.equippedWeapon];
          const wpnDamage = getWeaponDmg(wpn.id, p.weaponLevels);
          p.attackWeapon = wpn.id;
          p.attackTimer = wpn.kind === 'ranged' ? 0.16 : 0.24;
          p.attackCd = wpn.cooldown;
          if (soundRef.current) playClickSound();

          if (wpn.kind === 'ranged') {
            // Fire ranged arrow / plasma bolt!
            const speed = wpn.projSpeed ?? 760;
            sim.projectiles.push({
              x: p.x + p.w / 2 + p.facing * 20,
              y: p.y + p.h * 0.45,
              vx: p.facing * speed,
              vy: wpn.id === 'bow' ? -18 : 0,
              r: wpn.projRadius ?? 8,
              color: wpn.color,
              life: 1.0,
              fromPlayer: true,
              damage: wpnDamage,
              isArrow: wpn.id === 'bow',
            });
            spawnBurst(p.x + p.w / 2 + p.facing * 20, p.y + p.h * 0.45, wpn.glow, 6, 90);
          } else {
            // Melee slash / cleave / thrust / slam with forward lunge
            if (!p.isDashing) {
              p.dashTimer = 0.13;
              p.vx = p.facing * wpn.dashSpeed;
            }
            const sw = wpn.range;
            const sh = wpn.id === 'hammer' ? p.h + 30 : wpn.id === 'axe' ? p.h + 24 : p.h + 16;
            const sx = p.facing === 1 ? p.x + p.w - 8 : p.x - sw + 8;
            const sy = p.y - (wpn.id === 'hammer' ? 16 : 10);

            for (const m of sim.monsters) {
              if (!m.alive) continue;
              if (sx < m.x + m.w && sx + sw > m.x && sy < m.y + m.h && sy + sh > m.y) {
                damageMonster(m, wpnDamage, p.facing, wpn.glow);
              }
            }

            // Hit Boss Mission Crystals with melee weapons!
            for (const core of sim.bossCores) {
              if (!core.alive) continue;
              const cy = core.y + Math.sin(sim.time * 3.8 + core.phase) * 8;
              if (sx < core.x + 26 && sx + sw > core.x - 26 && sy < cy + 32 && sy + sh > cy - 32) {
                damageCore(core, wpnDamage, wpn.glow);
              }
            }

            const b = sim.boss;
            if (b.active && sx < b.x + b.w && sx + sw > b.x && sy < b.y + b.h && sy + sh > b.y) {
              damageBoss(wpnDamage);
            }

            if (wpn.id === 'hammer') {
              sim.shake = Math.max(sim.shake, 0.16);
              spawnBurst(sx + (p.facing === 1 ? sw * 0.75 : sw * 0.25), p.y + p.h, wpn.color, 14, 180);
            }
          }
        }

        // Horizontal movement
        if (p.dashTimer <= 0) {
          const moveDir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
          if (moveDir !== 0) {
            p.facing = moveDir as 1 | -1;
            const speedMult = p.slowTimer > 0 ? 0.5 : 1;
            const targetVx = moveDir * MOVE_SPEED * speedMult;
            p.vx += (targetVx - p.vx) * Math.min(1, dt * (p.onGround ? 18 : 11));
            p.anim += dt * 11 * speedMult;
          } else {
            p.vx *= Math.pow(0.001, dt * (p.onGround ? 1.8 : 0.45));
            if (Math.abs(p.vx) < 4) p.vx = 0;
          }
        }

        if (p.onGround) {
          p.coyote = 0.13;
          p.jumpsLeft = 2;
        } else {
          p.coyote = Math.max(0, p.coyote - dt);
        }

        if (inp.jumpQueued > 0) {
          if (p.coyote > 0) {
            p.vy = JUMP_VEL;
            p.onGround = false;
            p.coyote = 0;
            p.jumpsLeft = 1;
            inp.jumpQueued = 0;
            spawnBurst(p.x + p.w / 2, p.y + p.h, '#e2e8f0', 6, 90);
          } else if (p.jumpsLeft > 0) {
            p.vy = DOUBLE_JUMP_VEL;
            p.jumpsLeft = 0;
            inp.jumpQueued = 0;
            spawnBurst(p.x + p.w / 2, p.y + p.h, '#38bdf8', 9, 130);
          }
        }

        p.vy = p.isDashing ? 0 : Math.min(980, p.vy + GRAVITY * dt);

        p.x += p.vx * dt;
        if (p.x < 24) {
          p.x = 24;
          p.vx = 0;
        }
        if (p.x > sim.stage.length - p.w - 24) {
          p.x = sim.stage.length - p.w - 24;
          p.vx = 0;
        }

        const prevBottom = p.y + p.h;
        p.y += p.vy * dt;
        p.onGround = false;

        for (const plat of sim.platforms) {
          if (plat.crumbleState === 'gone') continue;
          const overlapX = p.x + p.w > plat.curX + 2 && p.x < plat.curX + plat.w - 2;
          if (
            overlapX &&
            p.vy >= 0 &&
            prevBottom <= plat.curY + 18 &&
            p.y + p.h >= plat.curY
          ) {
            p.y = plat.curY - p.h;
            if (plat.kind === 'bounce') {
              p.vy = BOUNCE_VEL;
              p.onGround = false;
              p.jumpsLeft = 1;
              plat.bounceCompress = 1;
              spawnBurst(p.x + p.w / 2, plat.curY, '#facc15', 10, 140);
              if (soundRef.current) playClickSound();
            } else {
              p.vy = 0;
              p.onGround = true;
              p.x += plat.curX - plat.prevX;
              if (plat.kind === 'crumble' && plat.crumbleState === 'idle') {
                plat.crumbleState = 'shaking';
                plat.crumbleTimer = 0.65;
              }
            }
          }
        }

        // Void Fall: Uses the same 3-death checkpoint rule!
        if (p.y > sim.stage.killY) {
          handlePlayerDeath();
        }

        // 3. Checkpoints
        sim.stage.checkpoints.forEach((cp, idx) => {
          if (sim.checkpointsReached[idx]) return;
          if (Math.abs(p.x + p.w / 2 - cp.x) < 46 && Math.abs(p.y + p.h - cp.y) < 66) {
            sim.checkpointsReached[idx] = true;
            p.hasCheckpoint = true;
            p.checkpointDeaths = 0;
            p.checkpointX = cp.x - p.w / 2;
            p.checkpointY = cp.y - p.h - 4;
            p.hp = Math.min(p.maxHp, p.hp + 20);
            setHudCheckpointActive(true);
            setHudCheckpointDeaths(0);
            spawnBurst(cp.x, cp.y - 34, '#34d399', 22, 190);
            sim.texts.push({
              x: cp.x,
              y: cp.y - 68,
              vy: -48,
              text: langRef.current === 'ar' ? 'نقطة حفظ! (3 محاولات)' : 'CHECKPOINT! (3 TRIES)',
              color: '#34d399',
              life: 1.35,
            });
            if (soundRef.current) playCorrectSound();
          }
        });

        // 4. Spikes hazard
        for (const sp of sim.stage.spikes) {
          if (
            p.x + p.w - 5 > sp.x &&
            p.x + 5 < sp.x + sp.w &&
            p.y + p.h > sp.y + 4 &&
            p.y < sp.y + sp.h
          ) {
            damagePlayer(20, sp.x + sp.w / 2);
          }
        }

        // 5. Weapon Pickups (replacing trivia orbs!)
        for (const wp of sim.weapons) {
          if (wp.collected) continue;
          const ox = wp.x;
          const oy = wp.y + Math.sin(sim.time * 3.5 + wp.phase) * 7;
          const dist = Math.hypot(p.x + p.w / 2 - ox, p.y + p.h / 2 - oy);
          if (dist < 40) {
            wp.collected = true;
            const cfg = WEAPONS[wp.weaponId];
            const wName = langRef.current === 'ar' ? cfg.nameAr : cfg.nameEn;
            const isDuplicate = p.ownedWeapons.includes(wp.weaponId);
            if (!isDuplicate) {
              p.ownedWeapons.push(wp.weaponId);
              p.weaponLevels[wp.weaponId] = 1;
              setHudOwnedWeapons([...p.ownedWeapons]);
            } else {
              p.weaponLevels[wp.weaponId] = getWeaponLevel(wp.weaponId, p.weaponLevels) + 1;
            }
            const newLvl = getWeaponLevel(wp.weaponId, p.weaponLevels);
            const newDmg = getWeaponDmg(wp.weaponId, p.weaponLevels);
            setHudWeaponLevels({ ...p.weaponLevels });
            p.equippedWeapon = wp.weaponId;
            setHudEquipped(wp.weaponId);
            const ownedSnapshot = [...p.ownedWeapons];
            const levelsSnapshot = { ...p.weaponLevels };
            persistUpdate((prev) => ({
              ...prev,
              ownedWeapons: ownedSnapshot,
              weaponLevels: levelsSnapshot,
            }));
            p.hp = Math.min(p.maxHp, p.hp + 15);
            sim.score += isDuplicate ? 40 : 25;
            setHudScore(sim.score);
            if (soundRef.current) playCorrectSound();
            if (isDuplicate) {
              sim.shake = Math.max(sim.shake, 0.12);
              spawnBurst(ox, oy, '#facc15', 28, 250);
              spawnBurst(ox, oy, cfg.glow, 16, 180);
              sim.texts.push({
                x: ox,
                y: oy - 22,
                vy: -64,
                text:
                  langRef.current === 'ar'
                    ? `ترقية ${wName}! Lv.${newLvl} (ضرر ${newDmg})`
                    : `${wName} UP! Lv.${newLvl} (${newDmg} DMG)`,
                color: '#fde047',
                life: 1.8,
              });
            } else {
              spawnBurst(ox, oy, cfg.color, 20, 200);
              sim.texts.push({
                x: ox,
                y: oy - 18,
                vy: -58,
                text: `${wName}! (${newDmg} ${langRef.current === 'ar' ? 'ضرر' : 'DMG'}) +15 HP`,
                color: cfg.glow,
                life: 1.5,
              });
            }
          }
        }

        // 6. Monsters AI + Stomp Protection for Armored Guardians!
        for (const m of sim.monsters) {
          if (!m.alive) continue;
          m.anim += dt * 6;
          if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - dt);

          if (m.kind === 'drone') {
            m.x += m.vx * dt;
            if (m.x < m.minX) { m.x = m.minX; m.vx = Math.abs(m.vx); }
            if (m.x > m.maxX - m.w) { m.x = m.maxX - m.w; m.vx = -Math.abs(m.vx); }
            m.y = m.baseY + Math.sin(sim.time * 2.8 + m.id) * 26;
          } else {
            m.x += m.vx * dt;
            if (m.x < m.minX) { m.x = m.minX; m.vx = Math.abs(m.vx); }
            if (m.x > m.maxX - m.w) { m.x = m.maxX - m.w; m.vx = -Math.abs(m.vx); }
          }

          const dPlayer = Math.hypot(p.x - m.x, p.y - m.y);
          if (m.kind === 'archer') {
            m.shootTimer -= dt;
            if (m.shootTimer <= 0 && dPlayer < 560) {
              m.shootTimer = 2.3;
              const dir = p.x >= m.x ? 1 : -1;
              sim.projectiles.push({
                x: m.x + m.w / 2,
                y: m.y + 14,
                vx: dir * 330,
                vy: -20,
                r: 7,
                color: '#e879f9',
                life: 2.3,
              });
            }
          } else if (m.kind === 'fire_mage') {
            // Fire Mage shoots blazing fireballs at the player!
            m.shootTimer -= dt;
            if (m.shootTimer <= 0 && dPlayer < 640) {
              m.shootTimer = m.isMiniBoss ? 1.55 : 1.95;
              const dx = p.x + p.w / 2 - (m.x + m.w / 2);
              const dy = p.y + p.h / 2 - (m.y + 20);
              const dist = Math.max(1, Math.hypot(dx, dy));
              const spd = m.isMiniBoss ? 395 : 355;
              sim.projectiles.push({
                x: m.x + m.w / 2,
                y: m.y + 20,
                vx: (dx / dist) * spd,
                vy: (dy / dist) * spd * 0.45,
                r: m.isMiniBoss ? 11 : 9,
                color: '#fb923c',
                life: 2.4,
                fromBoss: m.isMiniBoss,
                effect: 'fire',
              });
              spawnBurst(m.x + m.w / 2, m.y + 20, '#f97316', 5, 80);
            }
          } else if (m.kind === 'slow_mage') {
            // Slow Mage shoots icy frost orbs that slow player movement when hit!
            m.shootTimer -= dt;
            if (m.shootTimer <= 0 && dPlayer < 650) {
              m.shootTimer = m.isMiniBoss ? 1.75 : 2.2;
              const dx = p.x + p.w / 2 - (m.x + m.w / 2);
              const dy = p.y + p.h / 2 - (m.y + 20);
              const dist = Math.max(1, Math.hypot(dx, dy));
              const spd = m.isMiniBoss ? 345 : 310;
              sim.projectiles.push({
                x: m.x + m.w / 2,
                y: m.y + 20,
                vx: (dx / dist) * spd,
                vy: (dy / dist) * spd * 0.45,
                r: m.isMiniBoss ? 11 : 9,
                color: '#38bdf8',
                life: 2.6,
                fromBoss: m.isMiniBoss,
                effect: 'slow',
              });
              spawnBurst(m.x + m.w / 2, m.y + 20, '#7dd3fc', 5, 75);
            }
          } else if (
            m.isMiniBoss &&
            (m.kind === 'armored_slime' || m.kind === 'spike_golem' || m.kind === 'iron_brute')
          ) {
            // Stage 5+ Guardians actively fire projectiles!
            m.shootTimer -= dt;
            if (m.shootTimer <= 0 && dPlayer < 680) {
              const isBrute = m.kind === 'iron_brute';
              m.shootTimer = isBrute ? 1.5 : m.kind === 'spike_golem' ? 1.8 : 2.1;
              const dir = p.x >= m.x ? 1 : -1;
              const useSlow = isBrute && Math.floor(sim.time) % 2 === 0;
              sim.projectiles.push({
                x: m.x + m.w / 2,
                y: m.y + m.h * 0.42,
                vx: dir * (isBrute ? 390 : 340),
                vy: m.kind === 'armored_slime' ? -15 : 0,
                r: 10,
                color: useSlow ? '#38bdf8' : m.kind === 'armored_slime' ? '#34d399' : '#fb923c',
                life: 2.4,
                fromBoss: true,
                effect: useSlow ? 'slow' : m.kind === 'armored_slime' ? undefined : 'fire',
              });
            }
          }

          const overlap =
            p.x + p.w - 3 > m.x &&
            p.x + 3 < m.x + m.w &&
            p.y + p.h > m.y &&
            p.y < m.y + m.h;
          if (overlap) {
            const stomping = p.vy > 80 && p.y + p.h - p.vy * dt <= m.y + m.h * 0.55;
            if (stomping) {
              if (m.noStomp) {
                // UN-STOMPABLE! Deflect player upward & tell them to use a weapon!
                p.vy = -460;
                p.jumpsLeft = 1;
                spawnBurst(m.x + m.w / 2, m.y, '#ef4444', 12, 160);
                sim.texts.push({
                  x: m.x + m.w / 2,
                  y: m.y - 24,
                  vy: -60,
                  text: langRef.current === 'ar' ? 'استخدم السلاح!' : 'USE WEAPON!',
                  color: '#fca5a5',
                  life: 1.05,
                });
                damagePlayer(12, m.x + m.w / 2);
              } else {
                p.vy = -510;
                p.jumpsLeft = 1;
                damageMonster(m, 40, p.facing, '#facc15');
              }
            } else {
              damagePlayer(m.isMiniBoss ? 22 : m.kind === 'guard' ? 20 : 15, m.x + m.w / 2);
            }
          }
        }

        // 7. Boss AI (Stages 10, 20, 30, 40, 50)
        const b = sim.boss;
        if (b.active && b.hp > 0) {
          b.anim += dt * 5;
          if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt);
          if (b.vulnerableTimer > 0) b.vulnerableTimer = Math.max(0, b.vulnerableTimer - dt);
          for (const core of sim.bossCores) {
            if (core.hitFlash > 0) core.hitFlash = Math.max(0, core.hitFlash - dt);
          }

          const phase = b.hp < b.maxHp * 0.35 ? 3 : b.hp < b.maxHp * 0.68 ? 2 : 1;
          const bCenter = b.x + b.w / 2;
          const pCenter = p.x + p.w / 2;
          b.facing = pCenter >= bCenter ? 1 : -1;

          // Periodic Weapon + Heal crate drop in Boss Arena
          b.weaponDropTimer -= dt;
          if (b.weaponDropTimer <= 0 && sim.weapons.filter((w) => !w.collected).length < 2) {
            b.weaponDropTimer = 10.5;
            const spots = [
              { x: 270, y: 380 },
              { x: 780, y: 295 },
              { x: 1290, y: 380 },
            ];
            const spot = spots[Math.floor(Math.random() * spots.length)];
            const wId = BOSS_WEAPON_POOL[Math.floor(Math.random() * BOSS_WEAPON_POOL.length)];
            sim.weapons.push({
              id: Date.now() + Math.random(),
              x: spot.x,
              y: spot.y,
              weaponId: wId,
              collected: false,
              phase: Math.random() * 4,
            });
            spawnBurst(spot.x, spot.y, WEAPONS[wId].color, 14, 150);
          }

          b.stateTimer -= dt;
          const arenaFloor = 560;
          const sm = b.config.speedMult;

          if (b.state === 'idle') {
            b.vx *= Math.pow(0.01, dt);
            if (b.stateTimer <= 0) {
              const pat = b.nextPattern % 3;
              b.nextPattern += 1;
              if (pat === 0) {
                b.state = 'telegraph';
                b.stateTimer = Math.max(0.28, (phase === 3 ? 0.38 : 0.56) / sm);
              } else if (pat === 1) {
                b.state = 'leap';
                b.vy = -700 - b.config.tier * 18;
                b.vx = Math.max(-520, Math.min(520, (pCenter - bCenter) * (1.1 + b.config.tier * 0.08)));
                b.onGround = false;
                b.stateTimer = 2.0;
              } else {
                b.state = 'barrage';
                b.stateTimer = 0.58;
                const count = (phase === 3 ? 5 : phase === 2 ? 4 : 3) + (b.config.tier >= 4 ? 1 : 0);
                for (let k = 0; k < count; k++) {
                  const spread = (k - (count - 1) / 2) * 0.22;
                  const ang = (b.facing === 1 ? 0 : Math.PI) + spread;
                  sim.projectiles.push({
                    x: bCenter + b.facing * 26,
                    y: b.y + 44,
                    vx: Math.cos(ang) * (phase === 3 ? 420 : 340) * Math.min(1.4, sm),
                    vy: Math.sin(ang) * 200,
                    r: 10 + (b.config.tier >= 3 ? 2 : 0),
                    color: b.config.accentColor,
                    life: 3.0,
                    fromBoss: true,
                  });
                }
                if (soundRef.current) playWrongSound();
              }
            }
          } else if (b.state === 'telegraph') {
            b.vx = 0;
            if (b.stateTimer <= 0) {
              b.state = 'charge';
              b.vx = b.facing * (phase === 3 ? 620 : 510) * Math.min(1.45, sm);
              b.stateTimer = 0.68;
            }
          } else if (b.state === 'charge') {
            if (b.stateTimer <= 0) {
              b.state = 'stunned';
              b.vx = 0;
              b.stateTimer = Math.max(0.32, (phase === 3 ? 0.44 : 0.68) / Math.min(1.35, sm));
            }
          } else if (b.state === 'leap') {
            if (b.onGround && b.stateTimer < 1.75) {
              sim.shake = 0.35;
              spawnBurst(bCenter, arenaFloor - 4, b.config.accentColor, 22, 260);
              const wSpd = (phase === 3 ? 440 : 350) * Math.min(1.4, sm);
              sim.projectiles.push(
                { x: bCenter - 25, y: arenaFloor - 18, vx: -wSpd, vy: 0, r: 16, color: b.config.eyeColor, life: 2.3, fromBoss: true, isWave: true },
                { x: bCenter + 25, y: arenaFloor - 18, vx: wSpd, vy: 0, r: 16, color: b.config.eyeColor, life: 2.3, fromBoss: true, isWave: true }
              );
              b.state = 'stunned';
              b.vx = 0;
              b.stateTimer = 0.55;
            }
          } else if (b.state === 'barrage' || b.state === 'stunned') {
            b.vx *= Math.pow(0.02, dt);
            if (b.stateTimer <= 0) {
              b.state = 'idle';
              b.stateTimer = Math.max(0.35, (phase === 3 ? 0.5 : phase === 2 ? 0.78 : 0.95) / Math.min(1.4, sm));
            }
          }

          b.vy = Math.min(960, b.vy + GRAVITY * 0.94 * dt);
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          if (b.x < 70) { b.x = 70; b.vx = Math.abs(b.vx) * 0.4; }
          if (b.x > 1470 - b.w) { b.x = 1470 - b.w; b.vx = -Math.abs(b.vx) * 0.4; }
          if (b.y + b.h >= arenaFloor) {
            b.y = arenaFloor - b.h;
            b.vy = 0;
            b.onGround = true;
          } else {
            b.onGround = false;
          }

          const bossOverlap =
            p.x + p.w - 4 > b.x &&
            p.x + 4 < b.x + b.w &&
            p.y + p.h > b.y &&
            p.y < b.y + b.h;
          if (bossOverlap) {
            const stomping = p.vy > 70 && p.y + p.h - p.vy * dt <= b.y + 42;
            if (stomping) {
              p.vy = -610;
              p.jumpsLeft = 1;
              damageBoss(34);
            } else {
              damagePlayer(b.config.damage, bCenter);
            }
          }
        }

        // 8. Projectiles (Player Ranged + Enemy/Boss Shots)
        for (let i = sim.projectiles.length - 1; i >= 0; i--) {
          const pr = sim.projectiles[i];
          pr.x += pr.vx * dt;
          pr.y += pr.vy * dt;
          if (pr.isArrow) pr.vy += 120 * dt;
          pr.life -= dt;
          if (pr.life <= 0) {
            sim.projectiles.splice(i, 1);
            continue;
          }

          if (pr.fromPlayer) {
            let hit = false;
            const dmg = pr.damage ?? 34;
            for (const m of sim.monsters) {
              if (!m.alive) continue;
              if (pr.x + pr.r > m.x && pr.x - pr.r < m.x + m.w && pr.y + pr.r > m.y && pr.y - pr.r < m.y + m.h) {
                damageMonster(m, dmg, pr.vx >= 0 ? 1 : -1, pr.color);
                hit = true;
                break;
              }
            }
            if (!hit && sim.boss.active) {
              for (const core of sim.bossCores) {
                if (!core.alive) continue;
                const cy = core.y + Math.sin(sim.time * 3.8 + core.phase) * 8;
                if (Math.hypot(pr.x - core.x, pr.y - cy) < pr.r + 24) {
                  damageCore(core, dmg, pr.color);
                  hit = true;
                  break;
                }
              }
            }
            if (!hit && sim.boss.active) {
              const bb = sim.boss;
              if (pr.x + pr.r > bb.x && pr.x - pr.r < bb.x + bb.w && pr.y + pr.r > bb.y && pr.y - pr.r < bb.y + bb.h) {
                damageBoss(dmg);
                hit = true;
              }
            }
            if (hit) sim.projectiles.splice(i, 1);
          } else {
            const d = Math.hypot(p.x + p.w / 2 - pr.x, p.y + p.h / 2 - pr.y);
            if (d < pr.r + 18) {
              if (pr.effect === 'slow') {
                p.slowTimer = 3.2;
                setHudSlowed(true);
                spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#38bdf8', 14, 150);
                sim.texts.push({
                  x: p.x + p.w / 2,
                  y: p.y - 26,
                  vy: -48,
                  text: langRef.current === 'ar' ? 'تبطيء!' : 'SLOWED!',
                  color: '#7dd3fc',
                  life: 1.15,
                });
                damagePlayer(pr.fromBoss ? 18 : 14, pr.x);
              } else if (pr.effect === 'fire') {
                spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#f97316', 14, 165);
                sim.texts.push({
                  x: p.x + p.w / 2,
                  y: p.y - 26,
                  vy: -48,
                  text: langRef.current === 'ar' ? 'نار!' : 'BURN!',
                  color: '#fdba74',
                  life: 0.95,
                });
                damagePlayer(pr.fromBoss ? 24 : 20, pr.x);
              } else {
                damagePlayer(pr.fromBoss ? 18 : 14, pr.x);
              }
              sim.projectiles.splice(i, 1);
            }
          }
        }

        // 9. Stage Exit Portal (LOCKED until the stage's Armored Guardian is defeated!)
        if (!sim.stage.isBossStage) {
          const guardianAlive = sim.monsters.some((m) => m.isMiniBoss && m.alive);
          const gx = sim.stage.goalX;
          const gy = sim.stage.goalY;
          if (Math.abs(p.x + p.w / 2 - gx) < 42 && Math.abs(p.y + p.h / 2 - (gy + 44)) < 58) {
            if (guardianAlive) {
              // Gentle hint pushing back if guardian still stands
              if (sim.texts.filter((t) => t.color === '#f87171').length === 0) {
                sim.texts.push({
                  x: gx,
                  y: gy - 26,
                  vy: -38,
                  text: langRef.current === 'ar' ? 'اهزم الوحش المدرّع أولاً!' : 'DEFEAT GUARDIAN FIRST!',
                  color: '#f87171',
                  life: 1.0,
                });
              }
            } else {
              sim.score += 100;
              setHudScore(sim.score);
              if (soundRef.current) playFinishSound(true);
              const clearedNum = sim.stage.stageNumber;
              persistUpdate((prev) => {
                const cleared = prev.clearedStages.includes(clearedNum)
                  ? prev.clearedStages
                  : [...prev.clearedStages, clearedNum];
                return {
                  ...prev,
                  highestUnlocked: Math.max(prev.highestUnlocked, Math.min(TOTAL_PARKOUR_STAGES, clearedNum + 1)),
                  clearedStages: cleared,
                  bestScore: Math.max(prev.bestScore, sim.score),
                };
              });
              setScreen('STAGE_CLEAR');
            }
          }
        }

        const roundedHp = Math.round(p.hp);
        if (roundedHp !== lastHudHp) {
          lastHudHp = roundedHp;
          setHudHp(roundedHp);
        }
        if (b.hp !== lastHudBossHp && b.active) {
          lastHudBossHp = b.hp;
          setHudBossHp(b.hp);
        }
        const aReady = p.attackCd <= 0;
        if (aReady !== lastHudAttack) {
          lastHudAttack = aReady;
          setHudAttackReady(aReady);
        }
        const dCeil = Math.ceil(p.dashCd);
        if (dCeil !== lastHudDashCeil) {
          lastHudDashCeil = dCeil;
          setHudDashCd(dCeil);
        }
      }

      // Particles & floating texts
      for (let i = sim.particles.length - 1; i >= 0; i--) {
        const pt = sim.particles[i];
        pt.x += pt.vx * rawDt;
        pt.y += pt.vy * rawDt;
        pt.vy += 420 * rawDt;
        pt.life -= rawDt;
        if (pt.life <= 0) sim.particles.splice(i, 1);
      }
      for (let i = sim.texts.length - 1; i >= 0; i--) {
        const tx = sim.texts[i];
        tx.y += tx.vy * rawDt;
        tx.life -= rawDt;
        if (tx.life <= 0) sim.texts.splice(i, 1);
      }
      if (sim.shake > 0) sim.shake = Math.max(0, sim.shake - rawDt);

      // Camera smooth follow
      const targetCam = sim.stage.isBossStage
        ? Math.max(0, Math.min(sim.stage.length - viewW, sim.player.x + sim.player.w / 2 - viewW * 0.5))
        : Math.max(0, Math.min(Math.max(0, sim.stage.length - viewW), sim.player.x + sim.player.facing * 95 - viewW * 0.42));
      sim.camX += (targetCam - sim.camX) * Math.min(1, rawDt * 7.5);

      // ================= RENDER =================
      ctx.save();
      ctx.scale(scale, scale);

      const biome = sim.stage.biome;

      // Sky
      const sky = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
      sky.addColorStop(0, biome.skyTop);
      sky.addColorStop(0.55, biome.skyMid);
      sky.addColorStop(1, biome.skyBottom);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, viewW, LOGICAL_H);

      // Sun / Moon glow
      const sunX = viewW * 0.78 - sim.camX * 0.04;
      const sunGlow = ctx.createRadialGradient(sunX, 120, 16, sunX, 120, 140);
      sunGlow.addColorStop(0, biome.id === 'royal_citadel' ? '#fef08a' : '#fff7ed');
      sunGlow.addColorStop(0.35, biome.accent + '66');
      sunGlow.addColorStop(1, 'transparent');
      ctx.fillStyle = sunGlow;
      ctx.beginPath();
      ctx.arc(sunX, 120, 140, 0, Math.PI * 2);
      ctx.fill();

      // Far hills
      ctx.fillStyle = biome.hillFar;
      ctx.beginPath();
      ctx.moveTo(0, LOGICAL_H);
      for (let x = -60; x <= viewW + 120; x += 90) {
        const wx = x + sim.camX * 0.14;
        const h = 420 + Math.sin(wx * 0.0045) * 75 + Math.cos(wx * 0.009) * 35;
        ctx.lineTo(x, h);
      }
      ctx.lineTo(viewW, LOGICAL_H);
      ctx.closePath();
      ctx.fill();

      // Near hills
      ctx.fillStyle = biome.hillNear;
      ctx.beginPath();
      ctx.moveTo(0, LOGICAL_H);
      for (let x = -60; x <= viewW + 120; x += 70) {
        const wx = x + sim.camX * 0.28;
        const h = 515 + Math.sin(wx * 0.007 + 2) * 58 + Math.cos(wx * 0.015) * 24;
        ctx.lineTo(x, h);
      }
      ctx.lineTo(viewW, LOGICAL_H);
      ctx.closePath();
      ctx.fill();

      // Ambient drifting particles
      for (const ap of sim.ambient) {
        const ax = ap.x - sim.camX * 0.45;
        if (ax < -20 || ax > viewW + 20) continue;
        ctx.globalAlpha = ap.a;
        ctx.fillStyle = biome.particleColor;
        ctx.beginPath();
        ctx.arc(ax, ap.y, ap.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      const shX = sim.shake > 0 ? (Math.random() - 0.5) * 18 * sim.shake * 3 : 0;
      const shY = sim.shake > 0 ? (Math.random() - 0.5) * 14 * sim.shake * 3 : 0;
      ctx.save();
      ctx.translate(-Math.round(sim.camX) + shX, shY);

      // Platforms
      for (const plat of sim.platforms) {
        if (plat.crumbleState === 'gone') {
          ctx.strokeStyle = 'rgba(255,255,255,0.22)';
          ctx.setLineDash([6, 6]);
          ctx.strokeRect(plat.curX, plat.curY, plat.w, plat.h);
          ctx.setLineDash([]);
          continue;
        }
        const shakeX = plat.crumbleState === 'shaking' ? (Math.random() - 0.5) * 6 : 0;
        const compY = plat.kind === 'bounce' ? plat.bounceCompress * 7 : 0;
        const px = plat.curX + shakeX;
        const py = plat.curY + compY;
        const ph = Math.max(12, plat.h - compY);

        if (plat.kind === 'moving' && plat.moveRange) {
          ctx.strokeStyle = 'rgba(255,255,255,0.2)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          if (plat.moveAxis === 'y') {
            ctx.moveTo(plat.x + plat.w / 2, plat.y - plat.moveRange);
            ctx.lineTo(plat.x + plat.w / 2, plat.y + plat.moveRange + plat.h);
          } else {
            ctx.moveTo(plat.x - plat.moveRange, plat.y + plat.h / 2);
            ctx.lineTo(plat.x + plat.w + plat.moveRange, plat.y + plat.h / 2);
          }
          ctx.stroke();
        }

        ctx.fillStyle =
          plat.kind === 'moving'
            ? biome.movingColor
            : plat.kind === 'bounce'
              ? biome.bounceColor
              : plat.kind === 'crumble'
                ? biome.crumbleColor
                : biome.platformBody;
        ctx.beginPath();
        ctx.roundRect(px, py, plat.w, ph, 7);
        ctx.fill();

        ctx.fillStyle =
          plat.kind === 'bounce' ? '#fef08a' : plat.kind === 'moving' ? '#e0f2fe' : plat.kind === 'crumble' ? '#e2e8f0' : biome.platformTop;
        ctx.beginPath();
        ctx.roundRect(px, py, plat.w, 9, [7, 7, 2, 2]);
        ctx.fill();

        ctx.strokeStyle = biome.platformEdge;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(px, py, plat.w, ph, 7);
        ctx.stroke();

        if (plat.kind === 'bounce') {
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 2.5;
          const cx = px + plat.w / 2;
          ctx.beginPath();
          ctx.moveTo(cx - 14, py + ph - 5);
          ctx.lineTo(cx, py + 7);
          ctx.lineTo(cx + 14, py + ph - 5);
          ctx.stroke();
        }
      }

      // Checkpoints — Glowing Beacon Flag!
      sim.stage.checkpoints.forEach((cp, idx) => {
        const active = sim.checkpointsReached[idx];
        const glowCol = active ? '#10b981' : '#f59e0b';
        const halo = ctx.createRadialGradient(cp.x, cp.y - 44, 4, cp.x, cp.y - 44, active ? 52 : 34);
        halo.addColorStop(0, glowCol + '77');
        halo.addColorStop(1, 'transparent');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(cp.x, cp.y - 44, active ? 52 : 34, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(cp.x - 3, cp.y - 68, 6, 68);
        ctx.fillStyle = glowCol;
        ctx.beginPath();
        ctx.moveTo(cp.x + 3, cp.y - 68);
        ctx.lineTo(cp.x + 42, cp.y - 52);
        ctx.lineTo(cp.x + 3, cp.y - 36);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = active ? '#d1fae5' : '#fef3c7';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(active ? 'SAVED' : 'CP', cp.x, cp.y - 76);
      });

      // Spikes
      for (const sp of sim.stage.spikes) {
        const count = Math.max(2, Math.floor(sp.w / 14));
        const sw = sp.w / count;
        ctx.fillStyle = biome.hazardColor;
        for (let k = 0; k < count; k++) {
          ctx.beginPath();
          ctx.moveTo(sp.x + k * sw, sp.y + sp.h);
          ctx.lineTo(sp.x + (k + 0.5) * sw, sp.y);
          ctx.lineTo(sp.x + (k + 1) * sw, sp.y + sp.h);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Stage Exit Portal (LOCKED while Armored Guardian lives!)
      if (!sim.stage.isBossStage) {
        const guardianAlive = sim.monsters.some((m) => m.isMiniBoss && m.alive);
        const gx = sim.stage.goalX;
        const gy = sim.stage.goalY;
        const pulse = 1 + Math.sin(sim.time * 5) * 0.08;
        const pGlow = ctx.createRadialGradient(gx, gy + 44, 6, gx, gy + 44, 58 * pulse);
        pGlow.addColorStop(0, guardianAlive ? '#ef4444' : '#facc15');
        pGlow.addColorStop(0.45, guardianAlive ? '#7f1d1dbb' : '#38bdf8bb');
        pGlow.addColorStop(1, 'transparent');
        ctx.fillStyle = pGlow;
        ctx.beginPath();
        ctx.arc(gx, gy + 44, 58 * pulse, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = guardianAlive ? '#f87171' : '#fef08a';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(gx, gy + 44, 24, 40, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = guardianAlive ? '#2c0a0a' : '#0f172a';
        ctx.beginPath();
        ctx.ellipse(gx, gy + 44, 18, 34, 0, 0, Math.PI * 2);
        ctx.fill();

        if (guardianAlive) {
          ctx.strokeStyle = '#fca5a5';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(gx - 12, gy + 32);
          ctx.lineTo(gx + 12, gy + 56);
          ctx.moveTo(gx + 12, gy + 32);
          ctx.lineTo(gx - 12, gy + 56);
          ctx.stroke();
        }

        ctx.fillStyle = guardianAlive ? '#fca5a5' : '#facc15';
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(guardianAlive ? 'LOCKED' : 'NEXT', gx, gy - 6);
      }

      // Weapon Pickups (replacing `?` trivia orbs!)
      for (const wp of sim.weapons) {
        if (wp.collected) continue;
        const cfg = WEAPONS[wp.weaponId];
        const ox = wp.x;
        const oy = wp.y + Math.sin(sim.time * 3.5 + wp.phase) * 7;

        const glow = ctx.createRadialGradient(ox, oy, 4, ox, oy, 34);
        glow.addColorStop(0, cfg.color + 'cc');
        glow.addColorStop(1, 'transparent');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(ox, oy, 34, 0, Math.PI * 2);
        ctx.fill();

        // Pedestal diamond frame
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = cfg.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(ox - 19, oy - 19, 38, 38, 10);
        ctx.fill();
        ctx.stroke();

        // Distinct weapon glyph drawn right on canvas
        ctx.save();
        ctx.translate(ox, oy);
        ctx.strokeStyle = cfg.glow;
        ctx.fillStyle = cfg.color;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        if (wp.weaponId === 'axe') {
          ctx.beginPath();
          ctx.moveTo(-7, 10);
          ctx.lineTo(7, -10);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(6, -5, 7, -Math.PI * 0.6, Math.PI * 0.6);
          ctx.fill();
        } else if (wp.weaponId === 'spear') {
          ctx.beginPath();
          ctx.moveTo(-11, 11);
          ctx.lineTo(8, -8);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(12, -12);
          ctx.lineTo(10, -2);
          ctx.lineTo(2, -10);
          ctx.closePath();
          ctx.fill();
        } else if (wp.weaponId === 'bow') {
          ctx.beginPath();
          ctx.arc(-4, 0, 11, -Math.PI * 0.45, Math.PI * 0.45);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(-8, 0);
          ctx.lineTo(11, 0);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(12, 0);
          ctx.lineTo(6, -4);
          ctx.lineTo(6, 4);
          ctx.closePath();
          ctx.fill();
        } else if (wp.weaponId === 'blaster') {
          ctx.fillRect(-10, -4, 18, 7);
          ctx.fillRect(-8, 3, 5, 7);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(8, -3, 4, 5);
        } else if (wp.weaponId === 'hammer') {
          ctx.beginPath();
          ctx.moveTo(-5, 11);
          ctx.lineTo(3, -5);
          ctx.stroke();
          ctx.fillRect(-5, -12, 16, 9);
        }
        ctx.restore();

        ctx.fillStyle = cfg.glow;
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(langRef.current === 'ar' ? cfg.nameAr : cfg.nameEn, ox, oy - 26);
      }

      // Monsters + Un-Stompable Armored Guardians!
      for (const m of sim.monsters) {
        if (!m.alive) continue;
        const flash = m.hitFlash > 0;
        const cx = m.x + m.w / 2;
        const cy = m.y + m.h / 2;

        if (m.kind === 'armored_slime') {
          // BIG Spiked Emerald/Steel Un-Stompable Slime!
          const squash = Math.sin(m.anim) * 3.5;
          // Spiked crown on top — unmistakable NO STOMP sign!
          ctx.fillStyle = '#e2e8f0';
          for (let s = 0; s < 5; s++) {
            const sx = m.x + 8 + s * 12;
            ctx.beginPath();
            ctx.moveTo(sx - 6, m.y + 8 + squash);
            ctx.lineTo(sx, m.y - 12 + squash);
            ctx.lineTo(sx + 6, m.y + 8 + squash);
            ctx.closePath();
            ctx.fill();
          }
          ctx.fillStyle = flash ? '#ffffff' : '#059669';
          ctx.strokeStyle = '#34d399';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(m.x - squash * 0.5, m.y + squash, m.w + squash, m.h - squash, [22, 22, 8, 8]);
          ctx.fill();
          ctx.stroke();
          // Steel chest band
          ctx.fillStyle = '#334155';
          ctx.fillRect(m.x + 4, m.y + 28 + squash, m.w - 8, 9);
          // Angry glowing eyes
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(cx - 14, m.y + 16 + squash, 9, 6);
          ctx.fillRect(cx + 5, m.y + 16 + squash, 9, 6);
        } else if (m.kind === 'spike_golem') {
          // Heavy Horned Stone/Amber Golem
          ctx.fillStyle = '#fde047';
          for (let s = 0; s < 4; s++) {
            const sx = m.x + 9 + s * 13;
            ctx.beginPath();
            ctx.moveTo(sx - 6, m.y + 10);
            ctx.lineTo(sx, m.y - 12);
            ctx.lineTo(sx + 6, m.y + 10);
            ctx.closePath();
            ctx.fill();
          }
          ctx.fillStyle = flash ? '#ffffff' : '#44403c';
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(m.x, m.y + 6, m.w, m.h - 6, 10);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fb923c';
          ctx.fillRect(cx - 14, m.y + 20, 10, 7);
          ctx.fillRect(cx + 4, m.y + 20, 10, 7);
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(m.x + 8, m.y + 38, m.w - 16, 10);
        } else if (m.kind === 'iron_brute') {
          // Crimson Obsidian Juggernaut
          ctx.fillStyle = '#fda4af';
          for (let s = 0; s < 5; s++) {
            const sx = m.x + 7 + s * 12;
            ctx.beginPath();
            ctx.moveTo(sx - 6, m.y + 8);
            ctx.lineTo(sx, m.y - 14);
            ctx.lineTo(sx + 6, m.y + 8);
            ctx.closePath();
            ctx.fill();
          }
          ctx.fillStyle = flash ? '#ffffff' : '#18181b';
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.roundRect(m.x, m.y + 6, m.w, m.h - 6, 8);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(cx - 16, m.y + 20, 12, 8);
          ctx.fillRect(cx + 4, m.y + 20, 12, 8);
          // Iron shield
          ctx.fillStyle = '#991b1b';
          ctx.fillRect(m.vx >= 0 ? m.x + m.w - 8 : m.x - 6, m.y + 18, 14, 34);
        } else if (m.kind === 'slime') {
          const squash = Math.sin(m.anim) * 3;
          ctx.fillStyle = flash ? '#ffffff' : '#22c55e';
          ctx.beginPath();
          ctx.roundRect(m.x - squash * 0.5, m.y + squash, m.w + squash, m.h - squash, [16, 16, 6, 6]);
          ctx.fill();
          ctx.fillStyle = '#052e16';
          ctx.fillRect(cx - 8, m.y + 9 + squash, 4, 6);
          ctx.fillRect(cx + 4, m.y + 9 + squash, 4, 6);
        } else if (m.kind === 'fire_mage') {
          // Fire Mage (ساحر النار) — crimson robe, glowing flame hood & fire staff!
          const bob = Math.sin(m.anim * 1.4) * 2.5;
          ctx.fillStyle = flash ? '#ffffff' : '#9a3412';
          ctx.strokeStyle = '#fb923c';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.roundRect(m.x + 2, m.y + 14 + bob, m.w - 4, m.h - 14 - bob, [8, 8, 4, 4]);
          ctx.fill();
          ctx.stroke();
          // Flame hood
          ctx.fillStyle = flash ? '#ffffff' : '#ea580c';
          ctx.beginPath();
          ctx.moveTo(cx, m.y - 6 + bob);
          ctx.lineTo(m.x + m.w - 4, m.y + 16 + bob);
          ctx.lineTo(m.x + 4, m.y + 16 + bob);
          ctx.closePath();
          ctx.fill();
          // Fiery eyes
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(cx - 8, m.y + 18 + bob, 6, 4);
          ctx.fillRect(cx + 2, m.y + 18 + bob, 6, 4);
          // Flame Staff
          const staffX = m.vx >= 0 ? m.x + m.w + 3 : m.x - 3;
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(staffX, m.y + m.h);
          ctx.lineTo(staffX, m.y + 6 + bob);
          ctx.stroke();
          ctx.fillStyle = '#fb923c';
          ctx.beginPath();
          ctx.arc(staffX, m.y + 4 + bob, m.isMiniBoss ? 8 : 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(staffX, m.y + 4 + bob, m.isMiniBoss ? 4 : 3, 0, Math.PI * 2);
          ctx.fill();
        } else if (m.kind === 'slow_mage') {
          // Slow/Frost Mage (ساحر التبطيء) — indigo robe, ice hood & frost orb staff!
          const bob = Math.sin(m.anim * 1.4) * 2.5;
          ctx.fillStyle = flash ? '#ffffff' : '#1e3a8a';
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.roundRect(m.x + 2, m.y + 14 + bob, m.w - 4, m.h - 14 - bob, [8, 8, 4, 4]);
          ctx.fill();
          ctx.stroke();
          // Frost hood
          ctx.fillStyle = flash ? '#ffffff' : '#0284c7';
          ctx.beginPath();
          ctx.moveTo(cx, m.y - 6 + bob);
          ctx.lineTo(m.x + m.w - 4, m.y + 16 + bob);
          ctx.lineTo(m.x + 4, m.y + 16 + bob);
          ctx.closePath();
          ctx.fill();
          // Glowing cyan eyes
          ctx.fillStyle = '#e0f2fe';
          ctx.fillRect(cx - 8, m.y + 18 + bob, 6, 4);
          ctx.fillRect(cx + 2, m.y + 18 + bob, 6, 4);
          // Ice Staff
          const staffX = m.vx >= 0 ? m.x + m.w + 3 : m.x - 3;
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(staffX, m.y + m.h);
          ctx.lineTo(staffX, m.y + 6 + bob);
          ctx.stroke();
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(staffX, m.y + 4 + bob, m.isMiniBoss ? 8 : 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#bae6fd';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(staffX, m.y + 4 + bob, m.isMiniBoss ? 11 : 9, 0, Math.PI * 2);
          ctx.stroke();
        } else if (m.kind === 'archer') {
          ctx.fillStyle = flash ? '#ffffff' : '#7e22ce';
          ctx.beginPath();
          ctx.roundRect(m.x + 2, m.y + 10, m.w - 4, m.h - 10, 6);
          ctx.fill();
          ctx.fillStyle = '#1e1b4b';
          ctx.beginPath();
          ctx.arc(cx, m.y + 10, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#f472b6';
          ctx.fillRect(cx - 6, m.y + 7, 12, 4);
        } else if (m.kind === 'guard') {
          ctx.fillStyle = flash ? '#ffffff' : '#dc2626';
          ctx.beginPath();
          ctx.roundRect(m.x, m.y + 10, m.w, m.h - 10, 5);
          ctx.fill();
          ctx.fillStyle = '#475569';
          ctx.fillRect(m.x + 4, m.y, m.w - 8, 16);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(cx - 10, m.y + 6, 20, 4);
          ctx.fillStyle = '#f97316';
          ctx.fillRect(m.vx >= 0 ? m.x + m.w - 6 : m.x - 4, m.y + 14, 10, 24);
        } else {
          ctx.fillStyle = flash ? '#ffffff' : '#0ea5e9';
          ctx.beginPath();
          ctx.ellipse(cx, cy, m.w / 2, m.h / 2, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(cx, cy, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.arc(cx, cy, 3, 0, Math.PI * 2);
          ctx.fill();
          const flap = Math.sin(m.anim * 3) * 8;
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(m.x - 10, cy - flap);
          ctx.lineTo(m.x + 4, cy);
          ctx.moveTo(m.x + m.w + 10, cy - flap);
          ctx.lineTo(m.x + m.w - 4, cy);
          ctx.stroke();
        }

        // Mini-Boss always displays its bold HP bar & WEAPON ONLY tag
        if (m.isMiniBoss) {
          const bw = m.w + 18;
          ctx.fillStyle = 'rgba(0,0,0,0.75)';
          ctx.fillRect(cx - bw / 2, m.y - 24, bw, 7);
          ctx.fillStyle = '#f43f5e';
          ctx.fillRect(cx - bw / 2, m.y - 24, bw * Math.max(0, m.hp / m.maxHp), 7);
          ctx.font = 'bold 11px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#fecaca';
          ctx.fillText(
            langRef.current === 'ar'
              ? `${m.labelAr ?? 'حارس'} · بالسلاح فقط`
              : `${m.labelEn ?? 'GUARDIAN'} · WEAPON ONLY`,
            cx,
            m.y - 30
          );
        } else if (m.hp < m.maxHp) {
          const bw = m.w + 6;
          ctx.fillStyle = 'rgba(0,0,0,0.6)';
          ctx.fillRect(cx - bw / 2, m.y - 10, bw, 5);
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(cx - bw / 2, m.y - 10, bw * Math.max(0, m.hp / m.maxHp), 5);
        }
      }

      // Boss Mission Crystals & Energy Tether Beams!
      const b = sim.boss;
      if (b.active && b.hp > 0) {
        const bc = b.config;
        const bcx = b.x + b.w / 2;
        const bcy = b.y + b.h / 2;

        // Draw glowing energy beams linking active crystals straight to the boss shield
        for (const core of sim.bossCores) {
          if (!core.alive) continue;
          const cy = core.y + Math.sin(sim.time * 3.8 + core.phase) * 8;
          ctx.strokeStyle = 'rgba(56,189,248,0.45)';
          ctx.lineWidth = 3;
          ctx.setLineDash([8, 6]);
          ctx.beginPath();
          ctx.moveTo(core.x, cy);
          ctx.lineTo(bcx, bcy);
          ctx.stroke();
          ctx.setLineDash([]);

          // Crystal diamond glow
          ctx.fillStyle = core.hitFlash > 0 ? '#ffffff' : 'rgba(56,189,248,0.28)';
          ctx.beginPath();
          ctx.arc(core.x, cy, 28 + Math.sin(sim.time * 6 + core.phase) * 3, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = core.hitFlash > 0 ? '#ffffff' : '#38bdf8';
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(core.x, cy - 22);
          ctx.lineTo(core.x + 16, cy);
          ctx.lineTo(core.x, cy + 22);
          ctx.lineTo(core.x - 16, cy);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Small crystal HP bar
          ctx.fillStyle = 'rgba(0,0,0,0.75)';
          ctx.fillRect(core.x - 20, cy - 34, 40, 5);
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(core.x - 20, cy - 34, 40 * Math.max(0, core.hp / core.maxHp), 5);
        }

        const glowColor = b.state === 'telegraph' ? '#ef4444' : b.hitFlash > 0 ? '#ffffff' : bc.accentColor;
        const aura = ctx.createRadialGradient(bcx, bcy, 16, bcx, bcy, 98);
        aura.addColorStop(0, glowColor + '77');
        aura.addColorStop(1, 'transparent');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(bcx, bcy, 98, 0, Math.PI * 2);
        ctx.fill();

        // Boss Energy Shield ring when protected by crystals, or golden vulnerable ring!
        if (b.shieldActive) {
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(bcx, bcy, 76 + Math.sin(sim.time * 7) * 3, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = 'rgba(56,189,248,0.12)';
          ctx.fill();
        } else if (b.vulnerableTimer > 0) {
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 3.5;
          ctx.setLineDash([10, 8]);
          ctx.beginPath();
          ctx.arc(bcx, bcy, 74, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        ctx.fillStyle = bc.capeColor;
        ctx.beginPath();
        ctx.moveTo(b.x + 10, b.y + 34);
        ctx.lineTo(b.x - b.facing * 28, b.y + b.h + Math.sin(b.anim) * 5);
        ctx.lineTo(b.x + b.w + 10, b.y + b.h);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = b.hitFlash > 0 ? '#ffffff' : b.state === 'telegraph' ? '#991b1b' : bc.bodyColor;
        ctx.strokeStyle = bc.accentColor;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.roundRect(b.x, b.y + 26, b.w, b.h - 26, 14);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = bc.accentColor;
        ctx.beginPath();
        ctx.arc(b.x + 10, b.y + 40, 16, 0, Math.PI * 2);
        ctx.arc(b.x + b.w - 10, b.y + 40, 16, 0, Math.PI * 2);
        ctx.fill();

        if (bc.name === 'X') {
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(bcx - 16, b.y + 72);
          ctx.lineTo(bcx + 16, b.y + 100);
          ctx.moveTo(bcx + 16, b.y + 72);
          ctx.lineTo(bcx - 16, b.y + 100);
          ctx.stroke();
        }

        const eyeShift = b.facing * 8;
        ctx.fillStyle = b.state === 'telegraph' ? '#fef08a' : bc.eyeColor;
        ctx.fillRect(bcx - 20 + eyeShift, b.y + 48, 13, 8);
        ctx.fillRect(bcx + 7 + eyeShift, b.y + 48, 13, 8);

        ctx.fillStyle = bc.crownColor;
        ctx.beginPath();
        ctx.moveTo(b.x + 12, b.y + 26);
        ctx.lineTo(b.x + 18, b.y - 6);
        ctx.lineTo(b.x + 34, b.y + 12);
        ctx.lineTo(bcx, b.y - 16);
        ctx.lineTo(b.x + b.w - 34, b.y + 12);
        ctx.lineTo(b.x + b.w - 18, b.y - 6);
        ctx.lineTo(b.x + b.w - 12, b.y + 26);
        ctx.closePath();
        ctx.fill();

        ctx.font = 'bold 21px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#09061a';
        ctx.fillText(bc.name, bcx + 1, b.y - 25);
        ctx.fillStyle = bc.crownColor;
        ctx.fillText(bc.name, bcx, b.y - 26);
      }

      // Dash ghost afterimages
      for (const gh of sim.dashGhosts) {
        ctx.globalAlpha = Math.max(0, gh.life / 0.22) * 0.45;
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.roundRect(gh.x + 2, gh.y + 8, PLAYER_W - 4, PLAYER_H - 8, 8);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Player character + equipped weapon & VFX
      const pl = sim.player;
      const blink = pl.invuln > 0 && !pl.isDashing && Math.floor(pl.invuln * 14) % 2 === 0;
      if (!blink) {
        const pcx = pl.x + pl.w / 2;
        const eqCfg = WEAPONS[pl.equippedWeapon];

        // Scarf tail
        ctx.fillStyle = eqCfg.color;
        ctx.beginPath();
        ctx.moveTo(pcx, pl.y + 18);
        ctx.lineTo(pcx - pl.facing * (18 + Math.abs(pl.vx) * 0.03), pl.y + 22 + Math.sin(pl.anim * 2) * 4);
        ctx.lineTo(pcx - pl.facing * 12, pl.y + 30);
        ctx.closePath();
        ctx.fill();

        // Legs
        const legSwing = Math.abs(pl.vx) > 25 && pl.onGround ? Math.sin(pl.anim * 2) * 6 : 0;
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(pl.x + 5 + legSwing * 0.5, pl.y + 30, 8, 14);
        ctx.fillRect(pl.x + 17 - legSwing * 0.5, pl.y + 30, 8, 14);

        // Frost aura when slowed
        if (pl.slowTimer > 0) {
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(pcx, pl.y + pl.h * 0.5, 28 + Math.sin(sim.time * 12) * 2, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Torso
        ctx.fillStyle = pl.slowTimer > 0 ? '#7dd3fc' : '#38bdf8';
        ctx.strokeStyle = pl.slowTimer > 0 ? '#0284c7' : '#0f172a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(pl.x + 2, pl.y + 14, pl.w - 4, 20, 6);
        ctx.fill();
        ctx.stroke();

        // Head
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath();
        ctx.arc(pcx, pl.y + 9, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Headband & eyes
        ctx.fillStyle = eqCfg.color;
        ctx.fillRect(pcx - 11, pl.y + 2, 22, 4);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(pcx + pl.facing * 3 - 2, pl.y + 8, 3.5, 4);

        // Passive held weapon preview
        ctx.strokeStyle = eqCfg.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(pcx + pl.facing * 8, pl.y + 23);
        ctx.lineTo(pcx + pl.facing * 24, pl.y + 15);
        ctx.stroke();

        // Attack VFX
        if (pl.attackTimer > 0) {
          const aw = WEAPONS[pl.attackWeapon];
          if (aw.id === 'spear') {
            ctx.strokeStyle = aw.glow;
            ctx.lineWidth = 8;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(pcx, pl.y + pl.h * 0.5);
            ctx.lineTo(pcx + pl.facing * aw.range, pl.y + pl.h * 0.5);
            ctx.stroke();
            ctx.strokeStyle = aw.color;
            ctx.lineWidth = 4;
            ctx.stroke();
          } else if (aw.kind === 'melee') {
            ctx.strokeStyle = aw.glow;
            ctx.lineWidth = aw.id === 'hammer' ? 12 : aw.id === 'axe' ? 10 : 7;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.arc(
              pl.facing === 1 ? pl.x + pl.w - 4 : pl.x + 4,
              pl.y + pl.h / 2,
              aw.range * 0.62,
              pl.facing === 1 ? -1.15 : Math.PI - 1.15,
              pl.facing === 1 ? 1.15 : Math.PI + 1.15
            );
            ctx.stroke();
            ctx.strokeStyle = aw.color;
            ctx.lineWidth = 3.5;
            ctx.stroke();
          }
        }
      }

      // Projectiles
      for (const pr of sim.projectiles) {
        ctx.fillStyle = pr.color;
        if (pr.isArrow) {
          ctx.save();
          ctx.translate(pr.x, pr.y);
          ctx.rotate(Math.atan2(pr.vy, pr.vx));
          ctx.fillRect(-14, -2.5, 22, 5);
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.moveTo(14, 0);
          ctx.lineTo(5, -6);
          ctx.lineTo(5, 6);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        } else if (pr.isWave) {
          ctx.beginPath();
          ctx.moveTo(pr.x, pr.y - pr.r * 1.4);
          ctx.lineTo(pr.x + pr.r * 1.2, pr.y + pr.r);
          ctx.lineTo(pr.x - pr.r * 1.2, pr.y + pr.r);
          ctx.closePath();
          ctx.fill();
        } else if (pr.effect === 'fire') {
          // Blazing fireball visual
          ctx.fillStyle = 'rgba(239,68,68,0.45)';
          ctx.beginPath();
          ctx.arc(pr.x, pr.y, pr.r * 1.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#f97316';
          ctx.beginPath();
          ctx.arc(pr.x, pr.y, pr.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(pr.x, pr.y, pr.r * 0.48, 0, Math.PI * 2);
          ctx.fill();
        } else if (pr.effect === 'slow') {
          // Icy frost-slow orb visual
          ctx.fillStyle = 'rgba(56,189,248,0.35)';
          ctx.beginPath();
          ctx.arc(pr.x, pr.y, pr.r * 1.55, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#0ea5e9';
          ctx.beginPath();
          ctx.arc(pr.x, pr.y, pr.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(pr.x, pr.y, pr.r * 0.65, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(pr.x, pr.y, pr.r, 0, Math.PI * 2);
          ctx.fill();
          if (pr.fromPlayer) {
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(pr.x, pr.y, pr.r * 0.45, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Particles
      for (const pt of sim.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
      }
      ctx.globalAlpha = 1;

      // Floating Texts
      for (const tx of sim.texts) {
        ctx.globalAlpha = Math.max(0, tx.life);
        ctx.font = 'bold 17px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#09090b';
        ctx.fillText(tx.text, tx.x + 1, tx.y + 1);
        ctx.fillStyle = tx.color;
        ctx.fillText(tx.text, tx.x, tx.y);
      }
      ctx.globalAlpha = 1;

      ctx.restore();
      ctx.restore();

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [persistUpdate]);

  const biomeLabel = isAr ? currentBiome.nameAr : currentBiome.nameEn;
  const stageList = useMemo(
    () => Array.from({ length: TOTAL_PARKOUR_STAGES }, (_, i) => i + 1),
    []
  );
  const equippedCfg = WEAPONS[hudEquipped];
  const equippedLvl = getWeaponLevel(hudEquipped, hudWeaponLevels);
  const equippedDmg = getWeaponDmg(hudEquipped, hudWeaponLevels);

  return (
    <div className="relative flex h-[calc(100vh-4rem)] min-h-[580px] w-full flex-col overflow-hidden bg-slate-950 select-none">
      {/* Top HUD Bar */}
      <div className="z-20 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-slate-950/92 px-3 py-2 text-white sm:px-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (soundEnabled) playClickSound();
              onBackHome();
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-white/8 px-3 text-xs font-semibold text-white hover:bg-white/15 cursor-pointer"
          >
            <BackArrow className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isAr ? 'خروج' : 'Exit'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (soundEnabled) playClickSound();
              setStageSelectOpen(true);
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 text-xs font-bold text-amber-300 hover:bg-amber-500/25 cursor-pointer"
          >
            <Map className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isAr ? `المرحلة ${stageNum}/${TOTAL_PARKOUR_STAGES}` : `Stage ${stageNum}/${TOTAL_PARKOUR_STAGES}`}</span>
          </button>

          <span className="hidden rounded-lg border border-white/10 bg-white/6 px-2.5 py-1.5 text-[11px] font-semibold text-sky-300 sm:inline">
            {biomeLabel}
          </span>
        </div>

        <div className="flex items-center gap-2.5 text-xs font-bold tabular-nums">
          <div className="flex items-center gap-1.5 rounded-lg bg-white/8 px-2.5 py-1.5">
            <Heart className="h-3.5 w-3.5 text-rose-400" aria-hidden="true" />
            <div className="h-2 w-16 overflow-hidden rounded-full bg-white/15 sm:w-20">
              <div
                style={{ width: `${Math.max(0, Math.min(100, hudHp))}%` }}
                className={`h-full transition-all duration-150 ${hudHp > 35 ? 'bg-emerald-400' : 'bg-rose-500'}`}
              />
            </div>
            <span className="font-mono text-[11px]">{hudHp}</span>
          </div>

          {screen === 'PLAYING' && hudCheckpointActive && (
            <div
              className={`hidden items-center gap-1 rounded-lg border px-2 py-1 text-[11px] sm:flex ${
                hudCheckpointDeaths >= 2
                  ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
                  : 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
              }`}
              title={isAr ? 'نقطة حفظ مفعلة (3 وفيات وتعود للبداية)' : 'Checkpoint Active (3 deaths resets to stage start)'}
            >
              <Flag className="h-3 w-3" aria-hidden="true" />
              <span>
                {isAr ? `محفوظ ${3 - hudCheckpointDeaths}/3` : `CP ${3 - hudCheckpointDeaths}/3`}
              </span>
            </div>
          )}

          {screen === 'PLAYING' && hudSlowed && (
            <div className="flex items-center gap-1 rounded-lg border border-sky-400/50 bg-sky-500/20 px-2 py-1 text-[11px] font-bold text-sky-200">
              <span>{isAr ? 'مبطّأ!' : 'SLOW'}</span>
            </div>
          )}

          {screen === 'PLAYING' && !hudBossVisible && (
            <div
              className={`hidden items-center gap-1 rounded-lg border px-2 py-1 text-[11px] md:flex ${
                hudGuardianAlive
                  ? 'border-rose-400/40 bg-rose-500/15 text-rose-300'
                  : 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
              }`}
            >
              <ShieldAlert className="h-3 w-3" aria-hidden="true" />
              <span>
                {hudGuardianAlive
                  ? isAr
                    ? `حارس: ${hudGuardianName}`
                    : `${hudGuardianName}`
                  : isAr
                    ? 'البوابة مفتوحة!'
                    : 'Portal Open!'}
              </span>
            </div>
          )}

          <div className="hidden items-center gap-1 text-rose-300 sm:flex">
            <Skull className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="font-mono">{hudKills}</span>
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-amber-500/20 px-2.5 py-1.5 text-amber-300">
            <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="font-mono">{hudScore}</span>
          </div>

          <button
            type="button"
            onClick={() => startStage(stageNum, false)}
            aria-label={isAr ? 'إعادة المرحلة' : 'Restart stage'}
            title={isAr ? 'إعادة المرحلة (R)' : 'Restart stage (R)'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/8 text-white hover:bg-white/15 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? (isAr ? 'كتم الصوت' : 'Mute') : (isAr ? 'تفعيل الصوت' : 'Unmute')}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/8 text-white hover:bg-white/15 cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="h-3.5 w-3.5" aria-hidden="true" /> : <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Canvas Playfield */}
      <div className="relative flex-1 overflow-hidden">
        <canvas
          ref={canvasRef}
          onMouseDown={() => {
            if (screenRef.current === 'PLAYING' && !stageSelectRef.current) {
              inputRef.current.attackQueued = 0.14;
            }
          }}
          className="block h-full w-full"
        />

        {/* Dynamic Boss HP Bar + Mission Objective (Stages 10, 20, 30, 40, 50) */}
        {screen === 'PLAYING' && hudBossVisible && (
          <div className="pointer-events-none absolute inset-x-0 top-3 flex justify-center px-4">
            <div className="w-full max-w-md rounded-xl border border-purple-400/70 bg-slate-950/90 px-4 py-2 text-center shadow-xl">
              <div className="flex items-center justify-between text-xs font-black tracking-wider text-purple-300">
                <span className="inline-flex items-center gap-1.5">
                  <Crown className="h-4 w-4 text-yellow-400" aria-hidden="true" />
                  <span>BOSS: {hudBossName}</span>
                </span>
                <span className="font-mono text-white">
                  {hudBossHp} / {hudBossMaxHp}
                </span>
              </div>
              <div className="mt-1.5 h-3 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  style={{ width: `${Math.max(0, (hudBossHp / Math.max(1, hudBossMaxHp)) * 100)}%` }}
                  className="h-full bg-gradient-to-r from-rose-600 via-purple-500 to-yellow-400 transition-all duration-100"
                />
              </div>
              <div className={`mt-1.5 text-[11px] font-bold ${hudBossShield ? 'text-sky-300' : 'text-amber-300'}`}>
                {hudBossShield
                  ? isAr
                    ? `🔒 المهمة: اكسر كريستالات الدرع (${hudBossCoresBroken}/3)`
                    : `MISSION: Break Shield Crystals (${hudBossCoresBroken}/3)`
                  : isAr
                    ? '⚡ الدرع مكسور! اضرب البوس الآن!'
                    : 'SHIELD BROKEN! STRIKE NOW!'}
              </div>
            </div>
          </div>
        )}

        {/* Weapon Slots Bar + Touch Controls */}
        {screen === 'PLAYING' && !stageSelectOpen && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex items-end justify-between px-3 sm:px-6">
            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                onPointerDown={() => { inputRef.current.left = true; }}
                onPointerUp={() => { inputRef.current.left = false; }}
                onPointerLeave={() => { inputRef.current.left = false; }}
                className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/25 bg-slate-950/65 text-white active:bg-sky-500 active:text-slate-950 cursor-pointer"
                aria-label="Left"
              >
                <ArrowLeft className="h-6 w-6" />
              </button>
              <button
                type="button"
                onPointerDown={() => { inputRef.current.right = true; }}
                onPointerUp={() => { inputRef.current.right = false; }}
                onPointerLeave={() => { inputRef.current.right = false; }}
                className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/25 bg-slate-950/65 text-white active:bg-sky-500 active:text-slate-950 cursor-pointer"
                aria-label="Right"
              >
                <ArrowRight className="h-6 w-6" />
              </button>
            </div>

            {/* Compact 1-6 Weapon Bar */}
            <div className="pointer-events-auto hidden flex-col items-center gap-1 md:flex">
              <div className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-slate-950/78 p-1.5">
                {WEAPON_ORDER.map((wId) => {
                  const cfg = WEAPONS[wId];
                  const owned = hudOwnedWeapons.includes(wId);
                  const active = hudEquipped === wId;
                  const lvl = getWeaponLevel(wId, hudWeaponLevels);
                  const effDmg = getWeaponDmg(wId, hudWeaponLevels);
                  return (
                    <button
                      key={wId}
                      type="button"
                      disabled={!owned}
                      onClick={() => equipWeapon(wId)}
                      title={`${cfg.slotKey}: ${isAr ? cfg.nameAr : cfg.nameEn} Lv.${lvl} (${effDmg} DMG)`}
                      className={`relative flex h-10 w-10 items-center justify-center rounded-lg border transition-all ${
                        active
                          ? 'border-amber-400 bg-amber-500/30 text-white scale-105 cursor-pointer'
                          : owned
                            ? 'border-white/15 bg-white/8 text-slate-200 hover:bg-white/15 cursor-pointer'
                            : 'border-white/5 bg-slate-900/60 text-slate-700 cursor-not-allowed'
                      }`}
                    >
                      <WeaponIcon id={wId} className="h-4 w-4" />
                      <span className="absolute right-0.5 top-0 font-mono text-[8px] opacity-75">
                        {cfg.slotKey}
                      </span>
                      {owned && lvl >= 2 && (
                        <span className="absolute -bottom-1 left-0.5 rounded bg-amber-400 px-1 font-mono text-[8px] font-black leading-tight text-slate-950 shadow">
                          Lv.{lvl}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              <span className="rounded bg-slate-950/70 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                {isAr
                  ? `السلاح: ${equippedCfg.nameAr} Lv.${equippedLvl} (${equippedDmg} ضرر) · J/ضغط للهجوم · Shift/C للداش · 1–6 للتبديل`
                  : `${equippedCfg.nameEn} Lv.${equippedLvl} (${equippedDmg} DMG) · J/Click Attack · Shift/C Dash · 1–6 Switch`}
              </span>
            </div>

            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                onPointerDown={() => { inputRef.current.dashQueued = 0.16; }}
                disabled={hudDashCd > 0}
                className={`relative flex h-14 w-14 flex-col items-center justify-center rounded-2xl border text-[10px] font-black transition-all active:scale-95 ${
                  hudDashCd <= 0
                    ? 'border-sky-300 bg-cyan-500/90 text-slate-950 shadow-lg shadow-cyan-500/30 cursor-pointer'
                    : 'border-white/15 bg-slate-950/75 text-slate-400 cursor-not-allowed'
                }`}
                aria-label="Dash"
                title={isAr ? 'داش (Shift / C) كل 3 ثوانٍ' : 'Dash (Shift / C) every 3s'}
              >
                {hudDashCd <= 0 ? (
                  <>
                    <Wind className="h-5 w-5" aria-hidden="true" />
                    <span>{isAr ? 'داش' : 'DASH'}</span>
                  </>
                ) : (
                  <span className="font-mono text-base font-black text-sky-300">{hudDashCd}s</span>
                )}
              </button>
              <button
                type="button"
                onPointerDown={() => { inputRef.current.attackQueued = 0.14; }}
                className={`flex h-14 w-14 items-center justify-center rounded-2xl border active:scale-95 cursor-pointer ${
                  hudAttackReady
                    ? 'border-amber-400/70 bg-amber-500/85 text-slate-950'
                    : 'border-white/20 bg-slate-950/65 text-white opacity-60'
                }`}
                aria-label="Attack"
              >
                <WeaponIcon id={hudEquipped} className="h-6 w-6" />
              </button>
              <button
                type="button"
                onPointerDown={() => { inputRef.current.jumpQueued = 0.14; }}
                className="flex h-14 w-16 items-center justify-center rounded-2xl border border-sky-400/70 bg-sky-500/85 text-sm font-black text-slate-950 active:scale-95 cursor-pointer"
                aria-label="Jump"
              >
                {isAr ? 'قفز' : 'JUMP'}
              </button>
            </div>
          </div>
        )}

        {/* Start Menu Overlay */}
        {screen === 'MENU' && !stageSelectOpen && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
            <div className="w-full max-w-2xl rounded-2xl border border-white/15 bg-slate-900/95 p-6 text-center text-white shadow-2xl sm:p-8">
              <div className="mx-auto inline-flex items-center gap-2 rounded-lg bg-amber-500/20 px-3 py-1 text-xs font-bold text-amber-300">
                <Footprints className="h-4 w-4" aria-hidden="true" />
                <span>
                  {isAr ? '50 مرحلة · أسلحة · نقاط حفظ · وحوش مدرّعة · 5 بوسات' : '50 Stages · Weapons · Checkpoints · Guardians · 5 Bosses'}
                </span>
              </div>
              <h1 className="font-display mt-3 text-3xl font-black sm:text-4xl">
                {isAr ? 'باركور الأسلحة والوحوش' : 'Weapon Parkour — 50 Stages'}
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                {isAr
                  ? 'اجمع 6 أسلحة (سيف، فأس، رمح، قوس، مدفع بلازما، مطرقة) واستخدم نقاط الحفظ في كل مرحلة! كل مرحلة فيها وحش مدرّع لا يُهزم بالقفز فوقه — لازم تهزمه بالسلاح لفتح البوابة، وكل 10 مراحل بوس أقوى!'
                  : 'Collect 6 weapons (Blade, Axe, Spear, Bow, Blaster, Hammer) and activate Checkpoints along the way! Every stage has an un-stompable Armored Guardian you MUST defeat with a weapon to unlock the portal, plus 5 Bosses every 10 stages!'}
              </p>

              <div className="mt-5 grid grid-cols-3 gap-2.5 rounded-xl border border-white/10 bg-slate-950/60 p-3 text-xs tabular-nums">
                <div>
                  <p className="font-mono text-lg font-black text-amber-400">
                    {progress.clearedStages.length}/{TOTAL_PARKOUR_STAGES}
                  </p>
                  <p className="text-slate-400">{isAr ? 'مراحل منجزة' : 'Cleared'}</p>
                </div>
                <div>
                  <p className="font-mono text-lg font-black text-rose-400">{progress.totalKills}</p>
                  <p className="text-slate-400">{isAr ? 'وحوش قُتلت' : 'Monsters Slain'}</p>
                </div>
                <div>
                  <p className="font-mono text-lg font-black text-emerald-400">{progress.bestScore}</p>
                  <p className="text-slate-400">{isAr ? 'أعلى نقاط' : 'Best Score'}</p>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => startStage(stageNum, false)}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-amber-500 px-8 py-3 text-base font-black text-slate-950 hover:bg-amber-400 cursor-pointer"
                >
                  <Play className="h-5 w-5" aria-hidden="true" />
                  <span>{isAr ? `العب المرحلة ${stageNum}` : `Play Stage ${stageNum}`}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStageSelectOpen(true)}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-white/15 bg-white/8 px-5 py-3 text-sm font-bold text-white hover:bg-white/15 cursor-pointer"
                >
                  <Map className="h-4 w-4" aria-hidden="true" />
                  <span>{isAr ? 'خريطة المراحل (1–50)' : 'Stage Map (1–50)'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Stage Select Drawer (1–50) — Strict sequential unlock, Bosses purple & locked */}
        {stageSelectOpen && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/78 p-4 backdrop-blur-xs">
            <div className="flex max-h-[88%] w-full max-w-4xl flex-col rounded-2xl border border-white/15 bg-slate-900 p-5 text-white shadow-2xl">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="font-display text-xl font-bold text-amber-400">
                    {isAr ? 'خريطة المراحل (1 – 50)' : 'Stage Map (1 – 50)'}
                  </h2>
                  <p className="text-xs text-slate-400">
                    {isAr
                      ? 'لازم تلعب بالترتيب من 1 إلى 50! كل مراحل تقدّمك محفوظة تلقائياً — وإذا مت تعيد من بداية نفس المرحلة.'
                      : 'Sequential stages 1→50! All unlocked stages stay saved automatically — dying restarts the current stage.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStageSelectOpen(false)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/8 hover:bg-white/15 cursor-pointer"
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mb-3 flex flex-wrap gap-2 text-[11px] font-semibold">
                {Object.values(PARKOUR_BIOMES).map((b, i) => (
                  <span
                    key={b.id}
                    className="rounded-md border border-white/10 bg-white/5 px-2.5 py-1 text-slate-200"
                  >
                    {i * 10 + 1}–{(i + 1) * 10}: {isAr ? b.nameAr : b.nameEn}
                  </span>
                ))}
                <span className="rounded-md border border-purple-500/60 bg-purple-950/70 px-2.5 py-1 text-purple-300">
                  10/20/30/40/50 = BOSS
                </span>
              </div>

              <div className="grid flex-1 grid-cols-5 gap-2 overflow-y-auto pr-1 sm:grid-cols-10">
                {stageList.map((n) => {
                  const isBoss = isBossStageNumber(n);
                  const bossInfo = BOSS_CONFIGS[n];
                  const unlocked = n <= progress.highestUnlocked;
                  const cleared = progress.clearedStages.includes(n);
                  const current = n === stageNum;
                  return (
                    <button
                      key={n}
                      type="button"
                      disabled={!unlocked}
                      title={isBoss && bossInfo ? `${n}: BOSS ${bossInfo.name}` : `${n}`}
                      onClick={() => startStage(n, false)}
                      className={`relative flex h-12 flex-col items-center justify-center rounded-xl border font-mono text-xs font-black transition-all ${
                        isBoss
                          ? unlocked
                            ? 'border-purple-300 bg-purple-600 text-yellow-200 hover:bg-purple-500 cursor-pointer ring-1 ring-purple-300/60'
                            : 'border-purple-500/75 bg-purple-950/90 text-purple-300/85 cursor-not-allowed'
                          : current && unlocked
                            ? 'border-amber-400 bg-amber-500 text-slate-950 cursor-pointer'
                            : cleared
                              ? 'border-emerald-400/50 bg-emerald-950/70 text-emerald-300 hover:bg-emerald-900/80 cursor-pointer'
                              : unlocked
                                ? 'border-white/15 bg-white/8 text-white hover:border-amber-400/60 cursor-pointer'
                                : 'border-white/5 bg-slate-950/70 text-slate-600 cursor-not-allowed'
                      }`}
                    >
                      {isBoss ? (
                        unlocked ? (
                          <Crown className="h-4 w-4 text-yellow-300" aria-hidden="true" />
                        ) : (
                          <div className="flex flex-col items-center leading-none">
                            <Lock className="h-3 w-3 text-purple-300" aria-hidden="true" />
                            <span className="mt-0.5 text-[9px] text-purple-200">{n}</span>
                          </div>
                        )
                      ) : unlocked ? (
                        <span>{n}</span>
                      ) : (
                        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {cleared && (
                        <Check className="absolute right-1 top-1 h-2.5 w-2.5 text-emerald-400" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Stage Cleared Overlay */}
        {screen === 'STAGE_CLEAR' && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-emerald-950/70 p-4 backdrop-blur-xs">
            <div className="w-full max-w-md rounded-2xl border border-emerald-400/50 bg-slate-900 p-7 text-center text-white shadow-2xl">
              <Trophy className="mx-auto h-12 w-12 text-amber-400" aria-hidden="true" />
              <h2 className="font-display mt-3 text-3xl font-black text-emerald-400">
                {isAr ? `أنهيت المرحلة ${stageNum}!` : `Stage ${stageNum} Clear!`}
              </h2>
              <p className="mt-2 font-mono text-sm text-slate-300 tabular-nums">
                {isAr
                  ? `النقاط: ${hudScore} · الأسلحة: ${hudOwnedWeapons.length}/6 · الوحوش: ${hudKills}`
                  : `Score: ${hudScore} · Weapons: ${hudOwnedWeapons.length}/6 · Kills: ${hudKills}`}
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => startStage(Math.min(TOTAL_PARKOUR_STAGES, stageNum + 1), true)}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-amber-500 px-7 py-2.5 text-sm font-black text-slate-950 hover:bg-amber-400 cursor-pointer"
                >
                  {isBossStageNumber(stageNum + 1) ? (
                    <Crown className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Flame className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>
                    {isBossStageNumber(stageNum + 1)
                      ? isAr
                        ? `قتال البوس ${BOSS_CONFIGS[stageNum + 1]?.name}!`
                        : `Fight ${BOSS_CONFIGS[stageNum + 1]?.name}!`
                      : isAr
                        ? `المرحلة ${stageNum + 1}`
                        : `Stage ${stageNum + 1}`}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => startStage(stageNum, false)}
                  className="min-h-[46px] rounded-xl border border-white/15 bg-white/8 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/15 cursor-pointer"
                >
                  {isAr ? 'إعادة' : 'Replay'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Defeated Overlay — Reset to Stage 1 */}
        {screen === 'DEAD' && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-rose-950/78 p-4 backdrop-blur-xs">
            <div className="w-full max-w-md rounded-2xl border border-rose-400/50 bg-slate-900 p-7 text-center text-white shadow-2xl">
              <Skull className="mx-auto h-12 w-12 text-rose-400" aria-hidden="true" />
              <h2 className="font-display mt-3 text-3xl font-black text-rose-400">
                {isBossStageNumber(stageNum)
                  ? isAr
                    ? `هزمك ${BOSS_CONFIGS[stageNum]?.name}!`
                    : `Defeated by ${BOSS_CONFIGS[stageNum]?.name}!`
                  : isAr
                    ? 'خسرت التحدي!'
                    : 'Run Over!'}
              </h2>
              <p className="mt-2 text-sm text-rose-200/90">
                {isAr
                  ? `كل مراحلك وأسلحتك محفوظة! لكن مستوى الأسلحة فقط رجع إلى Lv.1. أعد من بداية المرحلة ${stageNum}.`
                  : `All stages & unlocked weapons are saved! Only weapon levels reset to Lv.1. Restart from Stage ${stageNum}.`}
              </p>
              <p className="mt-2 font-mono text-xs text-slate-300 tabular-nums">
                {isAr ? `المرحلة الحالية: ${stageNum} · النقاط: ${hudScore}` : `Current Stage: ${stageNum} · Score: ${hudScore}`}
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => startStage(stageNum, false)}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-amber-500 px-7 py-2.5 text-sm font-black text-slate-950 hover:bg-amber-400 cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>{isAr ? `أعد المرحلة ${stageNum}` : `Retry Stage ${stageNum}`}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Grand Boss Victory — AZZOUZ Defeated! */}
        {screen === 'BOSS_VICTORY' && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-purple-950/80 p-4 backdrop-blur-xs">
            <div className="w-full max-w-md rounded-2xl border border-yellow-400/70 bg-slate-900 p-8 text-center text-white shadow-2xl">
              <Crown className="mx-auto h-14 w-14 text-yellow-400" aria-hidden="true" />
              <h2 className="font-display mt-3 text-3xl font-black text-yellow-300">
                {isAr ? 'هزمت الزعيم AZZOUZ!' : 'AZZOUZ DEFEATED!'}
              </h2>
              <p className="mt-2 text-sm text-purple-200">
                {isAr
                  ? 'أكملت جميع الـ 50 مرحلة وقهرت قلعة AZZOUZ الملكية!'
                  : 'You conquered all 50 stages and defeated the Royal Citadel boss!'}
              </p>
              <p className="mt-3 font-mono text-base font-bold text-amber-400 tabular-nums">
                {isAr
                  ? `النقاط: ${hudScore} · الوحوش: ${hudKills}`
                  : `Score: ${hudScore} · Monsters: ${hudKills}`}
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => startStage(TOTAL_PARKOUR_STAGES, false)}
                  className="min-h-[46px] rounded-xl bg-amber-500 px-6 py-2.5 text-sm font-black text-slate-950 hover:bg-amber-400 cursor-pointer"
                >
                  {isAr ? 'قتال AZZOUZ مجدداً' : 'Rematch AZZOUZ'}
                </button>
                <button
                  type="button"
                  onClick={() => startStage(1, false)}
                  className="min-h-[46px] rounded-xl border border-white/15 bg-white/8 px-6 py-2.5 text-sm font-semibold text-white hover:bg-white/15 cursor-pointer"
                >
                  {isAr ? 'العب من المرحلة 1' : 'Play Stage 1'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
