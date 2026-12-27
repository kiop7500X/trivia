import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Crown,
  Flame,
  Footprints,
  Heart,
  HelpCircle,
  Lock,
  Map,
  Play,
  RotateCcw,
  Skull,
  Sparkles,
  Swords,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { GAMES } from '../data/games';
import { QUESTIONS_EN_MAP } from '../data/questionsEn';
import type { Language, TriviaQuestion } from '../types';
import {
  playClickSound,
  playCorrectSound,
  playFinishSound,
  playWrongSound,
} from '../utils/sound';
import {
  PARKOUR_BIOMES,
  TOTAL_PARKOUR_STAGES,
  buildParkourStage,
  type MonsterKind,
  type ParkourBiome,
  type ParkourPlatform,
  type ParkourStage,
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
  totalTriviaRight: number;
}

const STORAGE_KEY = 'saha_alasila_parkour_v1';

function loadProgress(): SavedProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SavedProgress>;
      return {
        highestUnlocked: Math.max(1, Math.min(TOTAL_PARKOUR_STAGES, Number(parsed.highestUnlocked) || 1)),
        clearedStages: Array.isArray(parsed.clearedStages) ? parsed.clearedStages.filter((n) => typeof n === 'number') : [],
        bestScore: Number(parsed.bestScore) || 0,
        totalKills: Number(parsed.totalKills) || 0,
        totalTriviaRight: Number(parsed.totalTriviaRight) || 0,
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
    totalTriviaRight: 0,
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
}

interface RuntimeOrb {
  id: number;
  x: number;
  y: number;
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
  isWave?: boolean;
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

interface BossState {
  active: boolean;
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
  orbDropTimer: number;
  anim: number;
}

interface ActiveTriviaModal {
  question: TriviaQuestion;
  gameTitle: string;
  selectedIndex: number | null;
}

const LOGICAL_H = 720;
const PLAYER_W = 30;
const PLAYER_H = 44;
const GRAVITY = 1720;
const MOVE_SPEED = 320;
const JUMP_VEL = -635;
const DOUBLE_JUMP_VEL = -575;
const BOUNCE_VEL = -880;
const BOSS_MAX_HP = 300;

export function ParkourGameView({
  lang,
  soundEnabled,
  onToggleSound,
  onBackHome,
}: ParkourGameViewProps) {
  const isAr = lang === 'ar';
  const BackArrow = isAr ? ArrowRight : ArrowLeft;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const usedQIdsRef = useRef<Set<string>>(new Set());

  const [progress, setProgress] = useState<SavedProgress>(() => loadProgress());
  const [stageNum, setStageNum] = useState<number>(() => Math.min(TOTAL_PARKOUR_STAGES, loadProgress().highestUnlocked));
  const [screen, setScreen] = useState<'MENU' | 'PLAYING' | 'STAGE_CLEAR' | 'DEAD' | 'BOSS_VICTORY'>('MENU');
  const [stageSelectOpen, setStageSelectOpen] = useState(false);

  const [hudHp, setHudHp] = useState(100);
  const [hudScore, setHudScore] = useState(0);
  const [hudKills, setHudKills] = useState(0);
  const [hudOrbsDone, setHudOrbsDone] = useState(0);
  const [hudOrbsTotal, setHudOrbsTotal] = useState(0);
  const [hudBossHp, setHudBossHp] = useState(BOSS_MAX_HP);
  const [hudBossVisible, setHudBossVisible] = useState(false);
  const [hudSlashReady, setHudSlashReady] = useState(true);
  const [activeTrivia, setActiveTrivia] = useState<ActiveTriviaModal | null>(null);

  const currentBiome: ParkourBiome = useMemo(() => buildParkourStage(stageNum).biome, [stageNum]);

  const soundRef = useRef(soundEnabled);
  soundRef.current = soundEnabled;
  const langRef = useRef(lang);
  langRef.current = lang;
  const screenRef = useRef(screen);
  screenRef.current = screen;
  const triviaOpenRef = useRef(false);
  triviaOpenRef.current = activeTrivia !== null;
  const stageSelectRef = useRef(false);
  stageSelectRef.current = stageSelectOpen;

  // Input flags shared between keyboard, touch buttons, and RAF loop
  const inputRef = useRef({
    left: false,
    right: false,
    jumpPressed: false,
    jumpQueued: 0,
    slashQueued: 0,
  });

  // Mutable simulation ref
  const simRef = useRef<{
    stage: ParkourStage;
    platforms: RuntimePlatform[];
    monsters: RuntimeMonster[];
    orbs: RuntimeOrb[];
    checkpointsReached: boolean[];
    projectiles: Projectile[];
    particles: Particle[];
    texts: FloatingText[];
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
      slashTimer: number;
      slashCd: number;
      dashTimer: number;
      checkpointX: number;
      checkpointY: number;
      anim: number;
    };
    boss: BossState;
    score: number;
    kills: number;
    orbsCollected: number;
    orbsTotal: number;
    camX: number;
    shake: number;
    hitstop: number;
    time: number;
    ambient: Array<{ x: number; y: number; r: number; s: number; a: number }>;
  } | null>(null);

  const pickRandomTrivia = useCallback((): { question: TriviaQuestion; gameTitle: string } => {
    const activeLang = langRef.current;
    const game = GAMES[Math.floor(Math.random() * GAMES.length)];
    const bank =
      activeLang === 'en' && QUESTIONS_EN_MAP[game.id]?.length
        ? QUESTIONS_EN_MAP[game.id]
        : game.questions;
    let pool = bank.filter((q) => !usedQIdsRef.current.has(`${game.id}:${q.id}`));
    if (pool.length === 0) {
      usedQIdsRef.current.clear();
      pool = bank;
    }
    const q = pool[Math.floor(Math.random() * pool.length)];
    usedQIdsRef.current.add(`${game.id}:${q.id}`);
    return {
      question: q,
      gameTitle: activeLang === 'en' ? game.titleEn : game.titleAr,
    };
  }, []);

  const initStageSim = useCallback((num: number, keepScore = false) => {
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
    const monsters: RuntimeMonster[] = stage.monsters.map((m) => ({
      id: m.id,
      kind: m.kind,
      x: m.x,
      y: m.y,
      baseY: m.y,
      w: m.kind === 'guard' ? 38 : m.kind === 'drone' ? 36 : 32,
      h: m.kind === 'guard' ? 46 : m.kind === 'drone' ? 28 : m.kind === 'archer' ? 40 : 28,
      vx: m.speed * (m.id % 2 === 0 ? 1 : -1),
      minX: m.minX,
      maxX: m.maxX,
      hp: m.hp,
      maxHp: m.hp,
      alive: true,
      hitFlash: 0,
      shootTimer: 1.5 + (m.id % 3) * 0.6,
      anim: m.id * 1.1,
    }));
    const orbs: RuntimeOrb[] = stage.orbs.map((o, idx) => ({
      id: o.id,
      x: o.x,
      y: o.y,
      collected: false,
      phase: idx * 1.4,
    }));

    const boss: BossState = {
      active: stage.isBossStage,
      name: stage.bossName || 'AZZOUZ',
      x: 1180,
      y: 448,
      w: 88,
      h: 112,
      vx: 0,
      vy: 0,
      hp: BOSS_MAX_HP,
      maxHp: BOSS_MAX_HP,
      facing: -1,
      state: 'idle',
      stateTimer: 1.5,
      onGround: true,
      hitFlash: 0,
      nextPattern: 0,
      orbDropTimer: 12,
      anim: 0,
    };

    const prevScore = keepScore && simRef.current ? simRef.current.score : 0;
    const prevKills = keepScore && simRef.current ? simRef.current.kills : 0;

    const ambient = Array.from({ length: 34 }, () => ({
      x: Math.random() * Math.max(1400, stage.length),
      y: Math.random() * LOGICAL_H,
      r: 1.5 + Math.random() * 2.5,
      s: 16 + Math.random() * 34,
      a: 0.25 + Math.random() * 0.55,
    }));

    simRef.current = {
      stage,
      platforms,
      monsters,
      orbs,
      checkpointsReached: stage.checkpoints.map(() => false),
      projectiles: [],
      particles: [],
      texts: [],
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
        slashTimer: 0,
        slashCd: 0,
        dashTimer: 0,
        checkpointX: stage.spawnX,
        checkpointY: stage.spawnY,
        anim: 0,
      },
      boss,
      score: prevScore,
      kills: prevKills,
      orbsCollected: 0,
      orbsTotal: orbs.length,
      camX: 0,
      shake: 0,
      hitstop: 0,
      time: 0,
      ambient,
    };

    setStageNum(num);
    setHudHp(100);
    setHudScore(prevScore);
    setHudKills(prevKills);
    setHudOrbsDone(0);
    setHudOrbsTotal(orbs.length);
    setHudBossVisible(stage.isBossStage);
    setHudBossHp(BOSS_MAX_HP);
    setHudSlashReady(true);
    setActiveTrivia(null);
  }, []);

  const persistUpdate = useCallback((updater: (prev: SavedProgress) => SavedProgress) => {
    setProgress((prev) => {
      const next = updater(prev);
      saveProgress(next);
      return next;
    });
  }, []);

  const startStage = useCallback(
    (num: number, keepScore = false) => {
      if (soundRef.current) playClickSound();
      initStageSim(num, keepScore);
      setStageSelectOpen(false);
      setScreen('PLAYING');
    },
    [initStageSim]
  );

  // Initialize first preview stage on mount
  useEffect(() => {
    initStageSim(stageNum, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAnswerTrivia = useCallback(
    (idx: number) => {
      setActiveTrivia((curr) => {
        if (!curr || curr.selectedIndex !== null) return curr;
        const isRight = idx === curr.question.correctIndex;
        if (soundRef.current) {
          if (isRight) playCorrectSound();
          else playWrongSound();
        }
        const sim = simRef.current;
        if (sim) {
          if (isRight) {
            sim.score += 50;
            sim.player.hp = Math.min(sim.player.maxHp, sim.player.hp + 25);
            sim.texts.push({
              x: sim.player.x + sim.player.w / 2,
              y: sim.player.y - 16,
              vy: -55,
              text: '+50 / +25 HP',
              color: '#4ade80',
              life: 1.3,
            });
            for (let i = 0; i < 16; i++) {
              const a = (i / 16) * Math.PI * 2;
              sim.particles.push({
                x: sim.player.x + sim.player.w / 2,
                y: sim.player.y + sim.player.h / 2,
                vx: Math.cos(a) * (100 + Math.random() * 110),
                vy: Math.sin(a) * (100 + Math.random() * 110),
                size: 4 + Math.random() * 3,
                color: i % 2 === 0 ? '#facc15' : '#4ade80',
                life: 0.65,
                maxLife: 0.65,
              });
            }
            setHudScore(sim.score);
            setHudHp(Math.round(sim.player.hp));
            persistUpdate((p) => ({
              ...p,
              bestScore: Math.max(p.bestScore, sim.score),
              totalTriviaRight: p.totalTriviaRight + 1,
            }));
          } else {
            sim.texts.push({
              x: sim.player.x + sim.player.w / 2,
              y: sim.player.y - 16,
              vy: -45,
              text: langRef.current === 'ar' ? 'حظ أوفر!' : 'Nice try!',
              color: '#fca5a5',
              life: 1.0,
            });
          }
        }
        return { ...curr, selectedIndex: idx };
      });
    },
    [persistUpdate]
  );

  const handleCloseTrivia = useCallback(() => {
    setActiveTrivia(null);
    // Clear sticky keys so player doesn't walk off edge immediately after modal
    inputRef.current.left = false;
    inputRef.current.right = false;
  }, []);

  // Keyboard listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (triviaOpenRef.current) {
        if (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4') {
          handleAnswerTrivia(Number(e.key) - 1);
        } else if (e.key === 'Enter' || e.key === ' ') {
          setActiveTrivia((curr) => (curr && curr.selectedIndex !== null ? null : curr));
        }
        return;
      }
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
        e.code === 'KeyJ' ||
        e.code === 'KeyX' ||
        e.code === 'KeyK' ||
        e.code === 'KeyF'
      ) {
        e.preventDefault();
        if (!e.repeat) inputRef.current.slashQueued = 0.14;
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
  }, [handleAnswerTrivia, stageNum, startStage]);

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
    let lastHudSlash = true;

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

    const damagePlayer = (amount: number, knockFromX: number) => {
      const sim = simRef.current;
      if (!sim || sim.player.invuln > 0) return;
      const p = sim.player;
      p.hp = Math.max(0, p.hp - amount);
      p.invuln = 1.0;
      p.vx = p.x + p.w / 2 >= knockFromX ? 280 : -280;
      p.vy = -340;
      sim.shake = 0.25;
      if (soundRef.current) playWrongSound();
      spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#f43f5e', 10, 140);
      sim.texts.push({
        x: p.x + p.w / 2,
        y: p.y - 10,
        vy: -55,
        text: `-${amount}`,
        color: '#fb7185',
        life: 0.8,
      });
      if (p.hp <= 0) {
        setHudHp(0);
        setScreen('DEAD');
      }
    };

    const killMonster = (m: RuntimeMonster) => {
      const sim = simRef.current;
      if (!sim || !m.alive) return;
      m.alive = false;
      sim.kills += 1;
      const pts = m.kind === 'guard' ? 40 : m.kind === 'drone' ? 35 : m.kind === 'archer' ? 30 : 20;
      sim.score += pts;
      setHudKills(sim.kills);
      setHudScore(sim.score);
      sim.shake = Math.max(sim.shake, 0.14);
      sim.hitstop = 0.045;
      if (soundRef.current) playCorrectSound();
      const col = m.kind === 'slime' ? '#4ade80' : m.kind === 'archer' ? '#c084fc' : m.kind === 'guard' ? '#f97316' : '#38bdf8';
      spawnBurst(m.x + m.w / 2, m.y + m.h / 2, col, 18, 210);
      sim.texts.push({
        x: m.x + m.w / 2,
        y: m.y - 10,
        vy: -65,
        text: `+${pts}`,
        color: '#facc15',
        life: 0.9,
      });
      persistUpdate((prev) => ({
        ...prev,
        bestScore: Math.max(prev.bestScore, sim.score),
        totalKills: prev.totalKills + 1,
      }));
    };

    const damageBoss = (amount: number) => {
      const sim = simRef.current;
      if (!sim || !sim.boss.active || sim.boss.hp <= 0) return;
      const b = sim.boss;
      b.hp = Math.max(0, b.hp - amount);
      b.hitFlash = 0.18;
      sim.shake = Math.max(sim.shake, 0.18);
      sim.hitstop = 0.04;
      sim.score += 15;
      setHudScore(sim.score);
      if (soundRef.current) playCorrectSound();
      spawnBurst(b.x + b.w / 2, b.y + b.h / 2, '#facc15', 14, 220);
      sim.texts.push({
        x: b.x + b.w / 2,
        y: b.y - 18,
        vy: -70,
        text: `-${amount}`,
        color: '#fde047',
        life: 0.85,
      });

      if (b.hp <= 0) {
        b.active = false;
        sim.score += 500;
        sim.kills += 1;
        setHudScore(sim.score);
        setHudKills(sim.kills);
        setHudBossHp(0);
        spawnBurst(b.x + b.w / 2, b.y + b.h / 2, '#facc15', 45, 360);
        spawnBurst(b.x + b.w / 2, b.y + b.h / 2, '#a855f7', 35, 320);
        if (soundRef.current) playFinishSound(true);
        persistUpdate((prev) => {
          const cleared = prev.clearedStages.includes(TOTAL_PARKOUR_STAGES)
            ? prev.clearedStages
            : [...prev.clearedStages, TOTAL_PARKOUR_STAGES];
          return {
            ...prev,
            clearedStages: cleared,
            bestScore: Math.max(prev.bestScore, sim.score),
            totalKills: prev.totalKills + 1,
          };
        });
        setScreen('BOSS_VICTORY');
      }
    };

    const tick = (now: number) => {
      const rawDt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      // Keep canvas crisp at any viewport size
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

      const isPlaying = screenRef.current === 'PLAYING' && !triviaOpenRef.current && !stageSelectRef.current;
      const dt = sim.hitstop > 0 ? 0 : rawDt;
      if (sim.hitstop > 0) sim.hitstop = Math.max(0, sim.hitstop - rawDt);

      sim.time += rawDt;

      // Update ambient particles always (nice living menu background too!)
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

        // 1. Update platforms (moving + crumble + bounce animations)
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
              if (plat.crumbleTimer <= 0) {
                plat.crumbleState = 'idle';
              }
            }
          }
        }

        // 2. Player timers & movement
        if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
        if (p.slashTimer > 0) p.slashTimer = Math.max(0, p.slashTimer - dt);
        if (p.slashCd > 0) p.slashCd = Math.max(0, p.slashCd - dt);
        if (p.dashTimer > 0) p.dashTimer = Math.max(0, p.dashTimer - dt);
        if (inp.jumpQueued > 0) inp.jumpQueued = Math.max(0, inp.jumpQueued - dt);
        if (inp.slashQueued > 0) inp.slashQueued = Math.max(0, inp.slashQueued - dt);

        // Slash + dash trigger
        if (inp.slashQueued > 0 && p.slashCd <= 0) {
          inp.slashQueued = 0;
          p.slashTimer = 0.22;
          p.slashCd = 0.34;
          p.dashTimer = 0.14;
          p.vx = p.facing * 520;
          if (soundRef.current) playClickSound();

          // Immediate slash hitbox check against monsters & AZZOUZ
          const sx = p.facing === 1 ? p.x + p.w - 6 : p.x - 68;
          const sy = p.y - 8;
          const sw = 74;
          const sh = p.h + 18;

          for (const m of sim.monsters) {
            if (!m.alive) continue;
            if (sx < m.x + m.w && sx + sw > m.x && sy < m.y + m.h && sy + sh > m.y) {
              m.hp -= 35;
              m.hitFlash = 0.16;
              spawnBurst(m.x + m.w / 2, m.y + m.h / 2, '#f8fafc', 8, 150);
              if (m.hp <= 0) {
                killMonster(m);
              } else {
                sim.texts.push({
                  x: m.x + m.w / 2,
                  y: m.y - 8,
                  vy: -55,
                  text: '-35',
                  color: '#ffffff',
                  life: 0.65,
                });
              }
            }
          }

          const b = sim.boss;
          if (b.active && sx < b.x + b.w && sx + sw > b.x && sy < b.y + b.h && sy + sh > b.y) {
            damageBoss(28);
          }
        }

        // Horizontal movement
        if (p.dashTimer <= 0) {
          const moveDir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
          if (moveDir !== 0) {
            p.facing = moveDir as 1 | -1;
            const targetVx = moveDir * MOVE_SPEED;
            p.vx += (targetVx - p.vx) * Math.min(1, dt * (p.onGround ? 18 : 11));
            p.anim += dt * 11;
          } else {
            p.vx *= Math.pow(0.001, dt * (p.onGround ? 1.8 : 0.45));
            if (Math.abs(p.vx) < 4) p.vx = 0;
          }
        }

        // Coyote time
        if (p.onGround) {
          p.coyote = 0.13;
          p.jumpsLeft = 2;
        } else {
          p.coyote = Math.max(0, p.coyote - dt);
        }

        // Jump + double jump with buffer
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

        // Gravity
        p.vy = Math.min(980, p.vy + GRAVITY * dt);

        // Integrate player X
        p.x += p.vx * dt;
        if (p.x < 24) {
          p.x = 24;
          p.vx = 0;
        }
        if (p.x > sim.stage.length - p.w - 24) {
          p.x = sim.stage.length - p.w - 24;
          p.vx = 0;
        }

        // Integrate player Y & platform collisions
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
              // Carry player with moving platform
              p.x += plat.curX - plat.prevX;
              if (plat.kind === 'crumble' && plat.crumbleState === 'idle') {
                plat.crumbleState = 'shaking';
                plat.crumbleTimer = 0.65;
              }
            }
          }
        }

        // Fall into void -> respawn at checkpoint (small HP penalty)
        if (p.y > sim.stage.killY) {
          p.hp = Math.max(0, p.hp - 20);
          p.x = p.checkpointX;
          p.y = p.checkpointY;
          p.vx = 0;
          p.vy = 0;
          p.invuln = 1.2;
          sim.shake = 0.2;
          if (soundRef.current) playWrongSound();
          if (p.hp <= 0) {
            setHudHp(0);
            setScreen('DEAD');
          }
        }

        // 3. Checkpoints
        sim.stage.checkpoints.forEach((cp, idx) => {
          if (sim.checkpointsReached[idx]) return;
          if (Math.abs(p.x + p.w / 2 - cp.x) < 42 && Math.abs(p.y + p.h - cp.y) < 60) {
            sim.checkpointsReached[idx] = true;
            p.checkpointX = cp.x - p.w / 2;
            p.checkpointY = cp.y - p.h - 4;
            p.hp = Math.min(p.maxHp, p.hp + 15);
            spawnBurst(cp.x, cp.y - 30, '#34d399', 16, 170);
            sim.texts.push({
              x: cp.x,
              y: cp.y - 60,
              vy: -45,
              text: langRef.current === 'ar' ? 'نقطة حفظ!' : 'CHECKPOINT!',
              color: '#34d399',
              life: 1.1,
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

        // 5. Trivia `?` Orbs
        for (const orb of sim.orbs) {
          if (orb.collected) continue;
          const ox = orb.x;
          const oy = orb.y + Math.sin(sim.time * 3.5 + orb.phase) * 7;
          const dist = Math.hypot(p.x + p.w / 2 - ox, p.y + p.h / 2 - oy);
          if (dist < 38) {
            orb.collected = true;
            sim.orbsCollected += 1;
            setHudOrbsDone(sim.orbsCollected);
            if (soundRef.current) playClickSound();
            const picked = pickRandomTrivia();
            setActiveTrivia({
              question: picked.question,
              gameTitle: picked.gameTitle,
              selectedIndex: null,
            });
            break;
          }
        }

        // 6. Monsters AI + stomp/collision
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

          // Archer fires glowing bolts toward player
          if (m.kind === 'archer') {
            m.shootTimer -= dt;
            const dPlayer = Math.hypot(p.x - m.x, p.y - m.y);
            if (m.shootTimer <= 0 && dPlayer < 520) {
              m.shootTimer = 2.4;
              const dir = p.x >= m.x ? 1 : -1;
              sim.projectiles.push({
                x: m.x + m.w / 2,
                y: m.y + 14,
                vx: dir * 320,
                vy: -20,
                r: 7,
                color: '#e879f9',
                life: 2.2,
              });
            }
          }

          // Player <-> Monster overlap
          const overlap =
            p.x + p.w - 3 > m.x &&
            p.x + 3 < m.x + m.w &&
            p.y + p.h > m.y &&
            p.y < m.y + m.h;
          if (overlap) {
            const stomping = p.vy > 80 && p.y + p.h - p.vy * dt <= m.y + m.h * 0.55;
            if (stomping) {
              p.vy = -510;
              p.jumpsLeft = 1;
              m.hp -= 40;
              m.hitFlash = 0.16;
              if (m.hp <= 0) {
                killMonster(m);
              } else {
                spawnBurst(m.x + m.w / 2, m.y + 6, '#facc15', 8, 120);
                if (soundRef.current) playClickSound();
              }
            } else {
              damagePlayer(m.kind === 'guard' ? 22 : 16, m.x + m.w / 2);
            }
          }
        }

        // 7. Boss AI — AZZOUZ (Stage 50!)
        const b = sim.boss;
        if (b.active && b.hp > 0) {
          b.anim += dt * 5;
          if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt);

          const phase = b.hp < b.maxHp * 0.35 ? 3 : b.hp < b.maxHp * 0.68 ? 2 : 1;
          const bCenter = b.x + b.w / 2;
          const pCenter = p.x + p.w / 2;
          b.facing = pCenter >= bCenter ? 1 : -1;

          // Periodic ? Heal orb drop so trivia keeps rewarding mid-boss-fight!
          b.orbDropTimer -= dt;
          if (b.orbDropTimer <= 0 && sim.orbs.filter((o) => !o.collected).length < 2) {
            b.orbDropTimer = 11.5;
            const spots = [
              { x: 270, y: 380 },
              { x: 780, y: 295 },
              { x: 1290, y: 380 },
            ];
            const spot = spots[Math.floor(Math.random() * spots.length)];
            sim.orbs.push({
              id: Date.now() + Math.random(),
              x: spot.x,
              y: spot.y,
              collected: false,
              phase: Math.random() * 4,
            });
            sim.orbsTotal += 1;
            setHudOrbsTotal(sim.orbsTotal);
            spawnBurst(spot.x, spot.y, '#facc15', 14, 150);
          }

          b.stateTimer -= dt;
          const arenaFloor = 560;

          if (b.state === 'idle') {
            b.vx *= Math.pow(0.01, dt);
            if (b.stateTimer <= 0) {
              const pat = b.nextPattern % 3;
              b.nextPattern += 1;
              if (pat === 0) {
                b.state = 'telegraph';
                b.stateTimer = phase === 3 ? 0.45 : 0.65;
              } else if (pat === 1) {
                b.state = 'leap';
                b.vy = -660;
                b.vx = (pCenter - bCenter) * 1.15;
                b.vx = Math.max(-440, Math.min(440, b.vx));
                b.onGround = false;
                b.stateTimer = 2.0;
              } else {
                b.state = 'barrage';
                b.stateTimer = 0.7;
                const count = phase === 3 ? 5 : phase === 2 ? 4 : 3;
                for (let k = 0; k < count; k++) {
                  const spread = (k - (count - 1) / 2) * 0.24;
                  const ang = (b.facing === 1 ? 0 : Math.PI) + spread;
                  sim.projectiles.push({
                    x: bCenter + b.facing * 26,
                    y: b.y + 44,
                    vx: Math.cos(ang) * (phase === 3 ? 390 : 320),
                    vy: Math.sin(ang) * 190,
                    r: 10,
                    color: '#a855f7',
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
              b.vx = b.facing * (phase === 3 ? 640 : phase === 2 ? 560 : 480);
              b.stateTimer = 0.68;
            }
          } else if (b.state === 'charge') {
            if (b.stateTimer <= 0) {
              b.state = 'stunned';
              b.vx = 0;
              b.stateTimer = phase === 3 ? 0.5 : 0.75;
            }
          } else if (b.state === 'leap') {
            if (b.onGround && b.stateTimer < 1.75) {
              // Slam shockwave left & right!
              sim.shake = 0.35;
              spawnBurst(bCenter, arenaFloor - 4, '#facc15', 22, 260);
              const wSpd = phase === 3 ? 440 : 350;
              sim.projectiles.push(
                { x: bCenter - 25, y: arenaFloor - 18, vx: -wSpd, vy: 0, r: 15, color: '#f97316', life: 2.2, fromBoss: true, isWave: true },
                { x: bCenter + 25, y: arenaFloor - 18, vx: wSpd, vy: 0, r: 15, color: '#f97316', life: 2.2, fromBoss: true, isWave: true }
              );
              b.state = 'stunned';
              b.vx = 0;
              b.stateTimer = 0.65;
            }
          } else if (b.state === 'barrage' || b.state === 'stunned') {
            b.vx *= Math.pow(0.02, dt);
            if (b.stateTimer <= 0) {
              b.state = 'idle';
              b.stateTimer = phase === 3 ? 0.55 : phase === 2 ? 0.85 : 1.1;
            }
          }

          b.vy = Math.min(960, b.vy + GRAVITY * 0.92 * dt);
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

          // Player stomp on AZZOUZ's crown!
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
              damageBoss(36);
            } else {
              damagePlayer(20, bCenter);
            }
          }
        }

        // 8. Projectiles
        for (let i = sim.projectiles.length - 1; i >= 0; i--) {
          const pr = sim.projectiles[i];
          pr.x += pr.vx * dt;
          pr.y += pr.vy * dt;
          pr.life -= dt;
          if (pr.life <= 0) {
            sim.projectiles.splice(i, 1);
            continue;
          }
          const d = Math.hypot(p.x + p.w / 2 - pr.x, p.y + p.h / 2 - pr.y);
          if (d < pr.r + 18) {
            damagePlayer(pr.fromBoss ? 18 : 14, pr.x);
            sim.projectiles.splice(i, 1);
          }
        }

        // 9. Stage exit portal check (stages 1..49)
        if (!sim.stage.isBossStage) {
          const gx = sim.stage.goalX;
          const gy = sim.stage.goalY;
          if (Math.abs(p.x + p.w / 2 - gx) < 42 && Math.abs(p.y + p.h / 2 - (gy + 44)) < 58) {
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

        // Sync HUD sparingly
        const roundedHp = Math.round(p.hp);
        if (roundedHp !== lastHudHp) {
          lastHudHp = roundedHp;
          setHudHp(roundedHp);
        }
        if (b.hp !== lastHudBossHp && b.active) {
          lastHudBossHp = b.hp;
          setHudBossHp(b.hp);
        }
        const sReady = p.slashCd <= 0;
        if (sReady !== lastHudSlash) {
          lastHudSlash = sReady;
          setHudSlashReady(sReady);
        }
      }

      // Particles & floating texts update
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

      // Sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
      sky.addColorStop(0, biome.skyTop);
      sky.addColorStop(0.55, biome.skyMid);
      sky.addColorStop(1, biome.skyBottom);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, viewW, LOGICAL_H);

      // Sun / Moon glow
      const sunX = viewW * 0.78 - sim.camX * 0.04;
      const sunY = 120;
      const sunGlow = ctx.createRadialGradient(sunX, sunY, 16, sunX, sunY, 140);
      sunGlow.addColorStop(0, biome.id === 'royal_citadel' ? '#fef08a' : '#fff7ed');
      sunGlow.addColorStop(0.35, biome.accent + '66');
      sunGlow.addColorStop(1, 'transparent');
      ctx.fillStyle = sunGlow;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 140, 0, Math.PI * 2);
      ctx.fill();

      // Parallax far hills / towers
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

      // Parallax near hills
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

      // Apply camera + screen shake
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

        // Moving guide rail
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

        // Body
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

        // Top glossy trim
        ctx.fillStyle =
          plat.kind === 'bounce' ? '#fef08a' : plat.kind === 'moving' ? '#e0f2fe' : plat.kind === 'crumble' ? '#e2e8f0' : biome.platformTop;
        ctx.beginPath();
        ctx.roundRect(px, py, plat.w, 9, [7, 7, 2, 2]);
        ctx.fill();

        // Subtle outline
        ctx.strokeStyle = biome.platformEdge;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(px, py, plat.w, ph, 7);
        ctx.stroke();

        // Bounce pad chevrons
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

      // Checkpoints
      sim.stage.checkpoints.forEach((cp, idx) => {
        const active = sim.checkpointsReached[idx];
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(cp.x - 2, cp.y - 58, 5, 58);
        ctx.fillStyle = active ? '#10b981' : '#f59e0b';
        ctx.beginPath();
        ctx.moveTo(cp.x + 3, cp.y - 58);
        ctx.lineTo(cp.x + 34, cp.y - 45);
        ctx.lineTo(cp.x + 3, cp.y - 32);
        ctx.closePath();
        ctx.fill();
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

      // Stage Exit Portal (stages 1..49)
      if (!sim.stage.isBossStage) {
        const gx = sim.stage.goalX;
        const gy = sim.stage.goalY;
        const pulse = 1 + Math.sin(sim.time * 5) * 0.08;
        const pGlow = ctx.createRadialGradient(gx, gy + 44, 6, gx, gy + 44, 58 * pulse);
        pGlow.addColorStop(0, '#facc15');
        pGlow.addColorStop(0.45, '#38bdf8bb');
        pGlow.addColorStop(1, 'transparent');
        ctx.fillStyle = pGlow;
        ctx.beginPath();
        ctx.arc(gx, gy + 44, 58 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(gx, gy + 44, 24, 40, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.ellipse(gx, gy + 44, 18, 34, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#facc15';
        ctx.font = 'bold 16px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('NEXT', gx, gy - 6);
      }

      // Trivia `?` Orbs
      for (const orb of sim.orbs) {
        if (orb.collected) continue;
        const ox = orb.x;
        const oy = orb.y + Math.sin(sim.time * 3.5 + orb.phase) * 7;
        const glow = ctx.createRadialGradient(ox, oy, 4, ox, oy, 30);
        glow.addColorStop(0, 'rgba(250,204,21,0.9)');
        glow.addColorStop(1, 'rgba(250,204,21,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(ox, oy, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(ox, oy, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#1e1b4b';
        ctx.font = 'bold 19px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('?', ox, oy + 1);
      }
      ctx.textBaseline = 'alphabetic';

      // Monsters
      for (const m of sim.monsters) {
        if (!m.alive) continue;
        const flash = m.hitFlash > 0;
        const cx = m.x + m.w / 2;
        const cy = m.y + m.h / 2;

        if (m.kind === 'slime') {
          const squash = Math.sin(m.anim) * 3;
          ctx.fillStyle = flash ? '#ffffff' : '#22c55e';
          ctx.beginPath();
          ctx.roundRect(m.x - squash * 0.5, m.y + squash, m.w + squash, m.h - squash, [16, 16, 6, 6]);
          ctx.fill();
          ctx.fillStyle = '#052e16';
          ctx.fillRect(cx - 8, m.y + 9 + squash, 4, 6);
          ctx.fillRect(cx + 4, m.y + 9 + squash, 4, 6);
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
          // Shield
          ctx.fillStyle = '#f97316';
          ctx.fillRect(m.vx >= 0 ? m.x + m.w - 6 : m.x - 4, m.y + 14, 10, 24);
        } else {
          // Sky Drone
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
          // Wings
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

        // Monster mini HP bar when injured
        if (m.hp < m.maxHp) {
          const bw = m.w + 6;
          ctx.fillStyle = 'rgba(0,0,0,0.6)';
          ctx.fillRect(cx - bw / 2, m.y - 10, bw, 5);
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(cx - bw / 2, m.y - 10, bw * Math.max(0, m.hp / m.maxHp), 5);
        }
      }

      // FINAL BOSS: AZZOUZ (Stage 50!)
      const b = sim.boss;
      if (b.active && b.hp > 0) {
        const bcx = b.x + b.w / 2;
        const glowColor = b.state === 'telegraph' ? '#ef4444' : b.hitFlash > 0 ? '#ffffff' : '#a855f7';
        const aura = ctx.createRadialGradient(bcx, b.y + b.h / 2, 16, bcx, b.y + b.h / 2, 92);
        aura.addColorStop(0, glowColor + '66');
        aura.addColorStop(1, 'transparent');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(bcx, b.y + b.h / 2, 92, 0, Math.PI * 2);
        ctx.fill();

        // Flowing royal cape
        ctx.fillStyle = '#581c87';
        ctx.beginPath();
        ctx.moveTo(b.x + 10, b.y + 34);
        ctx.lineTo(b.x - b.facing * 26, b.y + b.h + Math.sin(b.anim) * 4);
        ctx.lineTo(b.x + b.w + 10, b.y + b.h);
        ctx.closePath();
        ctx.fill();

        // Body armor
        ctx.fillStyle = b.hitFlash > 0 ? '#ffffff' : b.state === 'telegraph' ? '#991b1b' : '#1e1b4b';
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(b.x, b.y + 26, b.w, b.h - 26, 14);
        ctx.fill();
        ctx.stroke();

        // Shoulders
        ctx.fillStyle = '#7c3aed';
        ctx.beginPath();
        ctx.arc(b.x + 10, b.y + 40, 16, 0, Math.PI * 2);
        ctx.arc(b.x + b.w - 10, b.y + 40, 16, 0, Math.PI * 2);
        ctx.fill();

        // Glowing angry eyes
        const eyeShift = b.facing * 8;
        ctx.fillStyle = b.state === 'telegraph' ? '#fef08a' : '#f43f5e';
        ctx.fillRect(bcx - 20 + eyeShift, b.y + 48, 13, 8);
        ctx.fillRect(bcx + 7 + eyeShift, b.y + 48, 13, 8);

        // Golden King Crown on AZZOUZ!
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(b.x + 12, b.y + 26);
        ctx.lineTo(b.x + 18, b.y - 6);
        ctx.lineTo(b.x + 34, b.y + 12);
        ctx.lineTo(bcx, b.y - 14);
        ctx.lineTo(b.x + b.w - 34, b.y + 12);
        ctx.lineTo(b.x + b.w - 18, b.y - 6);
        ctx.lineTo(b.x + b.w - 12, b.y + 26);
        ctx.closePath();
        ctx.fill();

        // Floating bold name: AZZOUZ
        ctx.font = 'bold 20px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#09061a';
        ctx.fillText('AZZOUZ', bcx + 1, b.y - 24);
        ctx.fillStyle = '#fde047';
        ctx.fillText('AZZOUZ', bcx, b.y - 25);
      }

      // Player character
      const pl = sim.player;
      const blink = pl.invuln > 0 && Math.floor(pl.invuln * 14) % 2 === 0;
      if (!blink) {
        const pcx = pl.x + pl.w / 2;
        // Scarf tail
        ctx.fillStyle = '#f59e0b';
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

        // Torso
        ctx.fillStyle = '#38bdf8';
        ctx.strokeStyle = '#0f172a';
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
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(pcx - 11, pl.y + 2, 22, 4);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(pcx + pl.facing * 3 - 2, pl.y + 8, 3.5, 4);

        // Sword Slash Arc VFX
        if (pl.slashTimer > 0) {
          const arcX = pl.facing === 1 ? pl.x + pl.w + 18 : pl.x - 18;
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 7;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(
            pl.facing === 1 ? pl.x + pl.w - 4 : pl.x + 4,
            pl.y + pl.h / 2,
            46,
            pl.facing === 1 ? -1.1 : Math.PI - 1.1,
            pl.facing === 1 ? 1.1 : Math.PI + 1.1
          );
          ctx.stroke();
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(arcX, pl.y + pl.h / 2, 22, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Projectiles
      for (const pr of sim.projectiles) {
        ctx.fillStyle = pr.color;
        ctx.beginPath();
        if (pr.isWave) {
          ctx.moveTo(pr.x, pr.y - pr.r * 1.4);
          ctx.lineTo(pr.x + pr.r * 1.2, pr.y + pr.r);
          ctx.lineTo(pr.x - pr.r * 1.2, pr.y + pr.r);
          ctx.closePath();
        } else {
          ctx.arc(pr.x, pr.y, pr.r, 0, Math.PI * 2);
        }
        ctx.fill();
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
  }, [persistUpdate, pickRandomTrivia]);

  const biomeLabel = isAr ? currentBiome.nameAr : currentBiome.nameEn;
  const stageList = useMemo(
    () => Array.from({ length: TOTAL_PARKOUR_STAGES }, (_, i) => i + 1),
    []
  );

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

        <div className="flex items-center gap-3 text-xs font-bold tabular-nums">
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

          <div className="hidden items-center gap-1 text-amber-300 sm:flex">
            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="font-mono">{hudOrbsDone}/{hudOrbsTotal}</span>
          </div>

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
            if (screenRef.current === 'PLAYING' && !triviaOpenRef.current && !stageSelectRef.current) {
              inputRef.current.slashQueued = 0.14;
            }
          }}
          className="block h-full w-full"
        />

        {/* Boss HP Bar — AZZOUZ */}
        {screen === 'PLAYING' && hudBossVisible && (
          <div className="pointer-events-none absolute inset-x-0 top-3 flex justify-center px-4">
            <div className="w-full max-w-md rounded-xl border border-yellow-400/60 bg-slate-950/88 px-4 py-2 text-center shadow-xl">
              <div className="flex items-center justify-between text-xs font-black tracking-wider text-yellow-300">
                <span className="inline-flex items-center gap-1.5">
                  <Crown className="h-4 w-4 text-yellow-400" aria-hidden="true" />
                  <span>BOSS: AZZOUZ</span>
                </span>
                <span className="font-mono text-white">
                  {hudBossHp} / {BOSS_MAX_HP}
                </span>
              </div>
              <div className="mt-1.5 h-3 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  style={{ width: `${Math.max(0, (hudBossHp / BOSS_MAX_HP) * 100)}%` }}
                  className="h-full bg-gradient-to-r from-rose-600 via-purple-500 to-yellow-400 transition-all duration-100"
                />
              </div>
            </div>
          </div>
        )}

        {/* Touch Controls for mobile / quick play */}
        {screen === 'PLAYING' && !activeTrivia && !stageSelectOpen && (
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

            <div className="hidden rounded-lg border border-white/15 bg-slate-950/65 px-3 py-1.5 text-[11px] font-medium text-slate-200 md:block">
              {isAr
                ? 'A/D أو الأسهم: حركة · Space: قفز مزدوج · J/Shift/ضغط: سيف + اندفاع'
                : 'A/D or Arrows: Move · Space: Double Jump · J/Shift/Click: Slash Dash'}
            </div>

            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                onPointerDown={() => { inputRef.current.slashQueued = 0.14; }}
                className={`flex h-14 w-14 items-center justify-center rounded-2xl border text-white active:scale-95 cursor-pointer ${
                  hudSlashReady
                    ? 'border-amber-400/70 bg-amber-500/80 text-slate-950'
                    : 'border-white/20 bg-slate-950/65 opacity-60'
                }`}
                aria-label="Slash"
              >
                <Swords className="h-6 w-6" />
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
                  {isAr ? '50 مرحلة · 5 عوالم · وحوش · الزعيم النهائي AZZOUZ' : '50 Stages · 5 Biomes · Monsters · Final Boss AZZOUZ'}
                </span>
              </div>
              <h1 className="font-display mt-3 text-3xl font-black sm:text-4xl">
                {isAr ? 'باركور الأسئلة والوحوش' : 'Parkour Arena — 50 Stages'}
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                {isAr
                  ? 'اقفز عبر 50 مرحلة متدرجة، اذبح الوحوش بالسيف أو بالقفز فوقها، اجمع كرات (?) لحل الأسئلة واستعادة الصحة، واهزم الزعيم النهائي AZZOUZ في المرحلة 50!'
                  : 'Leap through 50 progressive stages, slay monsters with your sword or stomp them, grab (?) orbs for trivia heals, and defeat final boss AZZOUZ on Stage 50!'}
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
                  <span>{isAr ? 'اختر مرحلة (1–50)' : 'Select Stage (1–50)'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => startStage(TOTAL_PARKOUR_STAGES, false)}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-yellow-400/50 bg-purple-700/85 px-5 py-3 text-sm font-bold text-yellow-200 hover:bg-purple-600 cursor-pointer"
                >
                  <Crown className="h-4 w-4 text-yellow-300" aria-hidden="true" />
                  <span>{isAr ? 'تحدي الزعيم AZZOUZ' : 'Boss: AZZOUZ'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Stage Select Drawer (1–50) */}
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
                      ? 'أكمل المراحل بالترتيب أو ادخل مباشرة لقتال الزعيم AZZOUZ بالمرحلة 50'
                      : 'Progress through all 50 stages or jump straight to AZZOUZ on Stage 50'}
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
              </div>

              <div className="grid flex-1 grid-cols-5 gap-2 overflow-y-auto pr-1 sm:grid-cols-10">
                {stageList.map((n) => {
                  const isBoss = n === TOTAL_PARKOUR_STAGES;
                  const unlocked = n <= progress.highestUnlocked || isBoss;
                  const cleared = progress.clearedStages.includes(n);
                  const current = n === stageNum;
                  return (
                    <button
                      key={n}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => startStage(n, false)}
                      className={`relative flex h-12 flex-col items-center justify-center rounded-xl border font-mono text-sm font-black transition-all cursor-pointer ${
                        isBoss
                          ? 'border-yellow-400 bg-purple-700 text-yellow-200 hover:bg-purple-600'
                          : current
                            ? 'border-amber-400 bg-amber-500 text-slate-950'
                            : cleared
                              ? 'border-emerald-400/50 bg-emerald-950/70 text-emerald-300 hover:bg-emerald-900/80'
                              : unlocked
                                ? 'border-white/15 bg-white/8 text-white hover:border-amber-400/60'
                                : 'border-white/5 bg-slate-950/70 text-slate-600 cursor-not-allowed'
                      }`}
                    >
                      {isBoss ? (
                        <Crown className="h-4 w-4 text-yellow-300" aria-hidden="true" />
                      ) : unlocked ? (
                        <span>{n}</span>
                      ) : (
                        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {cleared && !isBoss && (
                        <Check className="absolute right-1 top-1 h-2.5 w-2.5 text-emerald-400" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Trivia `?` Orb Modal */}
        {activeTrivia && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs">
            <div className="w-full max-w-lg rounded-2xl border border-amber-400/50 bg-slate-900 p-5 text-white shadow-2xl sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500/20 px-2.5 py-1 text-xs font-bold text-amber-300">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isAr ? `سؤال ${activeTrivia.gameTitle} (+25 صحة)` : `${activeTrivia.gameTitle} (+25 HP)`}</span>
                </span>
                <span className="font-mono text-xs text-slate-400">+50 PTS</span>
              </div>

              <h3 className="font-display mt-4 text-lg font-bold leading-snug text-white">
                {activeTrivia.question.question}
              </h3>

              <div className="mt-4 grid grid-cols-1 gap-2">
                {activeTrivia.question.options.map((opt, idx) => {
                  const answered = activeTrivia.selectedIndex !== null;
                  const isCorrect = idx === activeTrivia.question.correctIndex;
                  const isSelected = idx === activeTrivia.selectedIndex;
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={answered}
                      onClick={() => handleAnswerTrivia(idx)}
                      className={`rounded-xl border px-4 py-2.5 text-start text-sm font-semibold transition-colors cursor-pointer ${
                        answered
                          ? isCorrect
                            ? 'border-emerald-400 bg-emerald-500/25 text-emerald-200'
                            : isSelected
                              ? 'border-rose-400 bg-rose-500/25 text-rose-200'
                              : 'border-white/8 bg-white/4 text-slate-500'
                          : 'border-white/15 bg-white/6 text-white hover:border-amber-400/60 hover:bg-amber-500/10'
                      }`}
                    >
                      <span className="me-2 font-mono text-xs text-amber-400">{idx + 1}.</span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>

              {activeTrivia.selectedIndex !== null && (
                <div className="mt-4 flex items-center justify-between gap-3">
                  <p
                    className={`text-xs font-bold ${
                      activeTrivia.selectedIndex === activeTrivia.question.correctIndex
                        ? 'text-emerald-400'
                        : 'text-rose-300'
                    }`}
                  >
                    {activeTrivia.selectedIndex === activeTrivia.question.correctIndex
                      ? isAr
                        ? 'إجابة صحيحة! +50 نقطة و +25 صحة'
                        : 'Correct! +50 points & +25 HP'
                      : isAr
                        ? 'إجابة خاطئة — أكمل طريقك!'
                        : 'Wrong answer — keep going!'}
                  </p>
                  <button
                    type="button"
                    onClick={handleCloseTrivia}
                    className="rounded-lg bg-amber-500 px-5 py-2 text-xs font-black text-slate-950 hover:bg-amber-400 cursor-pointer"
                  >
                    {isAr ? 'كمّل الباركور' : 'Resume'}
                  </button>
                </div>
              )}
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
                  ? `النقاط: ${hudScore} · الأسئلة: ${hudOrbsDone}/${hudOrbsTotal} · الوحوش: ${hudKills}`
                  : `Score: ${hudScore} · Trivia: ${hudOrbsDone}/${hudOrbsTotal} · Kills: ${hudKills}`}
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => startStage(Math.min(TOTAL_PARKOUR_STAGES, stageNum + 1), true)}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-amber-500 px-7 py-2.5 text-sm font-black text-slate-950 hover:bg-amber-400 cursor-pointer"
                >
                  {stageNum + 1 === TOTAL_PARKOUR_STAGES ? (
                    <Crown className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Flame className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>
                    {stageNum + 1 === TOTAL_PARKOUR_STAGES
                      ? isAr ? 'قتال الزعيم AZZOUZ!' : 'Fight AZZOUZ!'
                      : isAr ? `المرحلة ${stageNum + 1}` : `Stage ${stageNum + 1}`}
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

        {/* Defeated Overlay */}
        {screen === 'DEAD' && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-rose-950/75 p-4 backdrop-blur-xs">
            <div className="w-full max-w-md rounded-2xl border border-rose-400/50 bg-slate-900 p-7 text-center text-white shadow-2xl">
              <Skull className="mx-auto h-12 w-12 text-rose-400" aria-hidden="true" />
              <h2 className="font-display mt-3 text-3xl font-black text-rose-400">
                {stageNum === TOTAL_PARKOUR_STAGES
                  ? isAr ? 'هزمك AZZOUZ!' : 'Defeated by AZZOUZ!'
                  : isAr ? 'سقطت في المرحلة!' : 'Stage Failed!'}
              </h2>
              <p className="mt-2 font-mono text-sm text-slate-300 tabular-nums">
                {isAr ? `المرحلة ${stageNum} · النقاط: ${hudScore}` : `Stage ${stageNum} · Score: ${hudScore}`}
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => startStage(stageNum, false)}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-amber-500 px-7 py-2.5 text-sm font-black text-slate-950 hover:bg-amber-400 cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>{isAr ? 'حاول مجدداً' : 'Try Again'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStageSelectOpen(true)}
                  className="min-h-[46px] rounded-xl border border-white/15 bg-white/8 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/15 cursor-pointer"
                >
                  {isAr ? 'المراحل' : 'Stages'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* GRAND BOSS VICTORY — AZZOUZ Defeated! */}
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
