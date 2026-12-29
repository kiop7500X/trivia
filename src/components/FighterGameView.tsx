import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Flame,
  RotateCcw,
  Shield,
  Shuffle,
  Sparkles,
  Swords,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import type { Language } from '../types';
import { FighterAvatar } from './fighter/FighterAvatar';
import { drawArena, drawFighter } from './fighter/fighterRenderer';
import {
  ARENA_DEFS,
  type ArenaId,
  FIGHTER_ROSTER,
  type FighterDef,
  type FighterSpecialMove,
  playFighterSound,
} from './fighter/fighterRoster';

interface FighterGameViewProps {
  lang: Language;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onExit: () => void;
}

type Difficulty = 'easy' | 'normal' | 'hard';
type GamePhase = 'select' | 'fight' | 'match_over';

interface ActiveFighter {
  def: FighterDef;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  displayHp: number;
  maxHp: number;
  energy: number;
  pose: 'idle' | 'walk' | 'jump' | 'block' | 'light' | 'heavy' | 'special' | 'hit' | 'ko';
  poseTimer: number;
  attackCooldown: number;
  hitActive: number;
  hitDealt: boolean;
  attackDamage: number;
  attackRange: number;
  attackKnockback: number;
  attackIsHeavy: boolean;
  specialCooldowns: [number, number, number];
  flashHit: number;
  shieldActive: number;
  healActive: number;
  dashTimer: number;
  dashVx: number;
  dashHitDealt: boolean;
  dashDamage: number;
  comboCount: number;
  comboTimer: number;
  roundWins: number;
}

interface Projectile {
  owner: 0 | 1;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  color: string;
  accent: string;
  life: number;
  maxLife: number;
  kind: 'orb' | 'boomerang' | 'meteor';
  returned?: boolean;
  hitSet?: boolean;
}

interface BeamEffect {
  owner: 0 | 1;
  x: number;
  y: number;
  dir: 1 | -1;
  width: number;
  color: string;
  accent: string;
  life: number;
  maxLife: number;
  damageDealt: boolean;
  damage: number;
}

interface ShockwaveEffect {
  owner: 0 | 1;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
  damageDealt: boolean;
  damage: number;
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
  text: string;
  color: string;
  life: number;
  maxLife: number;
  big?: boolean;
}

const ARENA_W = 1100;
const ARENA_H = 560;
const FLOOR_Y = 468;
const GRAVITY = 2150;
const PLAYER_HALF_W = 30;
const MIN_X = 48;
const MAX_X = ARENA_W - 48;

function makeFighter(def: FighterDef, x: number, facing: 1 | -1, roundWins = 0): ActiveFighter {
  return {
    def,
    x,
    y: FLOOR_Y,
    vx: 0,
    vy: 0,
    facing,
    hp: def.stats.hp,
    displayHp: def.stats.hp,
    maxHp: def.stats.hp,
    energy: 30,
    pose: 'idle',
    poseTimer: 0,
    attackCooldown: 0,
    hitActive: 0,
    hitDealt: false,
    attackDamage: 0,
    attackRange: 0,
    attackKnockback: 0,
    attackIsHeavy: false,
    specialCooldowns: [0, 0, 0],
    flashHit: 0,
    shieldActive: 0,
    healActive: 0,
    dashTimer: 0,
    dashVx: 0,
    dashHitDealt: false,
    dashDamage: 0,
    comboCount: 0,
    comboTimer: 0,
    roundWins,
  };
}

export function FighterGameView({
  lang,
  soundEnabled,
  onToggleSound,
  onExit,
}: FighterGameViewProps) {
  const isAr = lang === 'ar';
  const BackArrow = isAr ? ArrowRight : ArrowLeft;

  const [phase, setPhase] = useState<GamePhase>('select');
  const [p1Id, setP1Id] = useState<string>('zain');
  const [p2Id, setP2Id] = useState<string>('lina');
  const [pickSlot, setPickSlot] = useState<'p1' | 'p2'>('p1');
  const [genderFilter, setGenderFilter] = useState<'all' | 'boy' | 'girl'>('all');
  const [arenaId, setArenaId] = useState<ArenaId>('rooftop');
  const [mode, setMode] = useState<'ai' | 'pvp'>('ai');
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  const [winnerSide, setWinnerSide] = useState<0 | 1 | null>(null);

  // Live HUD snapshot synced gently from RAF
  const [hud, setHud] = useState({
    p1Hp: 105,
    p1Max: 105,
    p1Energy: 30,
    p1Wins: 0,
    p1Cds: [0, 0, 0] as [number, number, number],
    p1Combo: 0,
    p2Hp: 98,
    p2Max: 98,
    p2Energy: 30,
    p2Wins: 0,
    p2Cds: [0, 0, 0] as [number, number, number],
    p2Combo: 0,
    timer: 99,
    roundNum: 1,
    banner: '',
  });

  const p1Def = useMemo(() => FIGHTER_ROSTER.find((f) => f.id === p1Id) ?? FIGHTER_ROSTER[0], [p1Id]);
  const p2Def = useMemo(() => FIGHTER_ROSTER.find((f) => f.id === p2Id) ?? FIGHTER_ROSTER[10], [p2Id]);
  const arenaDef = useMemo(() => ARENA_DEFS.find((a) => a.id === arenaId) ?? ARENA_DEFS[0], [arenaId]);

  const filteredRoster = useMemo(
    () => (genderFilter === 'all' ? FIGHTER_ROSTER : FIGHTER_ROSTER.filter((f) => f.gender === genderFilter)),
    [genderFilter]
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const soundRef = useRef(soundEnabled);
  soundRef.current = soundEnabled;
  const keysRef = useRef<Set<string>>(new Set());
  const actionTriggerRef = useRef<((playerIdx: 0 | 1, action: 'light' | 'heavy' | 's1' | 's2' | 's3' | 'jump') => void) | null>(null);

  const startFight = useCallback(() => {
    if (soundRef.current) playFighterSound('dash');
    setWinnerSide(null);
    setPhase('fight');
  }, []);

  const handleRandomPick = () => {
    const pick1 = FIGHTER_ROSTER[Math.floor(Math.random() * FIGHTER_ROSTER.length)];
    let pick2 = FIGHTER_ROSTER[Math.floor(Math.random() * FIGHTER_ROSTER.length)];
    while (pick2.id === pick1.id) {
      pick2 = FIGHTER_ROSTER[Math.floor(Math.random() * FIGHTER_ROSTER.length)];
    }
    setP1Id(pick1.id);
    setP2Id(pick2.id);
  };

  // Main 60fps Canvas Game Loop
  useEffect(() => {
    if (phase !== 'fight') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = ARENA_W * dpr;
    canvas.height = ARENA_H * dpr;

    const fighters: [ActiveFighter, ActiveFighter] = [
      makeFighter(p1Def, 280, 1, 0),
      makeFighter(p2Def, ARENA_W - 280, -1, 0),
    ];
    let projectiles: Projectile[] = [];
    let beams: BeamEffect[] = [];
    let shockwaves: ShockwaveEffect[] = [];
    let particles: Particle[] = [];
    let texts: FloatingText[] = [];

    let roundNum = 1;
    let roundTimer = 99;
    let roundState: 'intro' | 'active' | 'ko_pause' = 'intro';
    let stateTimer = 1.1;
    let bannerText = isAr ? 'الجولة 1 — استعد!' : 'ROUND 1 — FIGHT!';
    let hitstop = 0;
    let shakeTime = 0;
    let shakeAmp = 0;
    let globalTime = 0;
    let lastHudSync = 0;
    let aiDecisionTimer = 0.25;
    let aiAction: 'approach' | 'retreat' | 'block' | 'wait' = 'approach';
    let finished = false;

    const spawnSparks = (x: number, y: number, color: string, count = 12, speed = 280) => {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = speed * (0.35 + Math.random() * 0.75);
        particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 60,
          size: 3 + Math.random() * 5,
          color,
          life: 0.28 + Math.random() * 0.28,
          maxLife: 0.56,
        });
      }
    };

    const addText = (x: number, y: number, text: string, color: string, big = false) => {
      texts.push({ x, y, text, color, life: 0.78, maxLife: 0.78, big });
    };

    const applyDamage = (
      attackerIdx: 0 | 1,
      rawDmg: number,
      knockbackX: number,
      color: string,
      isHeavy: boolean,
      hitY?: number
    ) => {
      if (roundState !== 'active') return;
      const att = fighters[attackerIdx];
      const def = fighters[attackerIdx === 0 ? 1 : 0];
      if (def.hp <= 0) return;

      const defenseMult = 1.12 - def.def.stats.defense * 0.032; // ~0.8..1.05
      const powerMult = 0.85 + att.def.stats.power * 0.04;
      let dmg = Math.max(3, Math.round(rawDmg * powerMult * defenseMult));

      const blocked = def.pose === 'block' || def.shieldActive > 0;
      if (def.shieldActive > 0) {
        dmg = Math.round(dmg * 0.15);
        addText(def.x, def.y - 140, isAr ? 'درع!' : 'SHIELD!', def.def.auraColor);
        if (soundRef.current) playFighterSound('block');
      } else if (blocked) {
        dmg = Math.round(dmg * 0.25);
        def.vx = knockbackX * 0.35;
        addText(def.x, def.y - 140, isAr ? 'صد!' : 'BLOCK!', '#38bdf8');
        if (soundRef.current) playFighterSound('block');
      } else {
        def.vx = knockbackX;
        if (isHeavy) def.vy = Math.min(def.vy, -260);
        def.pose = 'hit';
        def.poseTimer = isHeavy ? 0.32 : 0.2;
        def.flashHit = 0.14;
        att.comboCount += 1;
        att.comboTimer = 2.0;
        att.energy = Math.min(100, att.energy + (isHeavy ? 9 : 6));
        def.energy = Math.min(100, def.energy + 4);
        hitstop = isHeavy ? 0.065 : 0.035;
        shakeTime = isHeavy ? 0.2 : 0.1;
        shakeAmp = isHeavy ? 10 : 5;
        addText(def.x, (hitY ?? def.y - 110) - 24, `-${dmg}`, color, isHeavy);
        if (soundRef.current) playFighterSound(isHeavy ? 'heavy' : 'hit');
      }

      def.hp = Math.max(0, def.hp - dmg);
      spawnSparks(def.x, hitY ?? def.y - 84, blocked ? '#bae6fd' : color, isHeavy ? 18 : 10, isHeavy ? 380 : 250);

      if (def.hp <= 0) {
        def.pose = 'ko';
        def.vx = knockbackX * 1.15;
        def.vy = -340;
        att.roundWins += 1;
        roundState = 'ko_pause';
        stateTimer = 2.1;
        bannerText = isAr ? 'ضربة قاضية! K.O.' : 'K.O.!';
        shakeTime = 0.38;
        shakeAmp = 14;
        if (soundRef.current) playFighterSound('ko');
      }
    };

    const castSpecial = (idx: 0 | 1, slot: 0 | 1 | 2) => {
      if (roundState !== 'active') return;
      const f = fighters[idx];
      const opp = fighters[idx === 0 ? 1 : 0];
      const sp: FighterSpecialMove = f.def.specials[slot];
      if (f.pose === 'hit' || f.pose === 'ko') return;
      if (f.specialCooldowns[slot] > 0 || f.energy < sp.cost) return;

      f.energy = Math.max(0, f.energy - sp.cost);
      f.specialCooldowns[slot] = sp.cooldown;
      f.pose = 'special';
      f.poseTimer = 0.32;
      f.facing = opp.x >= f.x ? 1 : -1;
      addText(f.x, f.y - 155, isAr ? sp.nameAr : sp.nameEn, sp.color, slot === 2);

      if (sp.kind === 'projectile') {
        projectiles.push({
          owner: idx,
          x: f.x + f.facing * 42,
          y: f.y - 82,
          vx: f.facing * 680,
          vy: 0,
          radius: 17,
          damage: sp.damage,
          color: sp.color,
          accent: sp.accent,
          life: 2.0,
          maxLife: 2.0,
          kind: 'orb',
        });
        spawnSparks(f.x + f.facing * 42, f.y - 82, sp.color, 10, 200);
        if (soundRef.current) playFighterSound('shoot');
      } else if (sp.kind === 'triple_shot') {
        for (const vy of [-130, 0, 120]) {
          projectiles.push({
            owner: idx,
            x: f.x + f.facing * 38,
            y: f.y - 82,
            vx: f.facing * 640,
            vy,
            radius: 12,
            damage: sp.damage,
            color: sp.color,
            accent: sp.accent,
            life: 1.6,
            maxLife: 1.6,
            kind: 'orb',
          });
        }
        if (soundRef.current) playFighterSound('shoot');
      } else if (sp.kind === 'boomerang') {
        projectiles.push({
          owner: idx,
          x: f.x + f.facing * 40,
          y: f.y - 82,
          vx: f.facing * 590,
          vy: 0,
          radius: 18,
          damage: sp.damage,
          color: sp.color,
          accent: sp.accent,
          life: 1.9,
          maxLife: 1.9,
          kind: 'boomerang',
          returned: false,
        });
        if (soundRef.current) playFighterSound('shoot');
      } else if (sp.kind === 'dash_strike') {
        f.dashTimer = 0.28;
        f.dashVx = f.facing * 860;
        f.dashHitDealt = false;
        f.dashDamage = sp.damage;
        spawnSparks(f.x, f.y - 60, sp.color, 14, 300);
        if (soundRef.current) playFighterSound('dash');
      } else if (sp.kind === 'blink_strike') {
        spawnSparks(f.x, f.y - 75, sp.color, 14, 240);
        f.x = Math.max(MIN_X, Math.min(MAX_X, opp.x - opp.facing * 64));
        f.facing = opp.x >= f.x ? 1 : -1;
        spawnSparks(f.x, f.y - 75, sp.accent, 16, 260);
        applyDamage(idx, sp.damage, f.facing * 360, sp.color, true);
      } else if (sp.kind === 'beam') {
        beams.push({
          owner: idx,
          x: f.x + f.facing * 38,
          y: f.y - 84,
          dir: f.facing,
          width: 720,
          color: sp.color,
          accent: sp.accent,
          life: 0.52,
          maxLife: 0.52,
          damageDealt: false,
          damage: sp.damage,
        });
        shakeTime = 0.28;
        shakeAmp = 8;
        if (soundRef.current) playFighterSound('beam');
      } else if (sp.kind === 'meteor_rain') {
        for (let i = 0; i < 5; i++) {
          const tx = Math.max(80, Math.min(ARENA_W - 80, opp.x + (i - 2) * 78));
          projectiles.push({
            owner: idx,
            x: tx - f.facing * 80,
            y: -40 - i * 85,
            vx: f.facing * 120,
            vy: 720,
            radius: 22,
            damage: Math.round(sp.damage * 0.42),
            color: sp.color,
            accent: sp.accent,
            life: 2.0,
            maxLife: 2.0,
            kind: 'meteor',
          });
        }
        if (soundRef.current) playFighterSound('beam');
      } else if (sp.kind === 'shockwave') {
        shockwaves.push({
          owner: idx,
          x: f.x,
          y: f.y - 24,
          radius: 24,
          maxRadius: 230,
          color: sp.color,
          life: 0.42,
          maxLife: 0.42,
          damageDealt: false,
          damage: sp.damage,
        });
        shakeTime = 0.24;
        shakeAmp = 9;
        if (soundRef.current) playFighterSound('heavy');
      } else if (sp.kind === 'shield_pulse') {
        f.shieldActive = 1.6;
        shockwaves.push({
          owner: idx,
          x: f.x,
          y: f.y - 68,
          radius: 20,
          maxRadius: 155,
          color: sp.color,
          life: 0.35,
          maxLife: 0.35,
          damageDealt: false,
          damage: sp.damage,
        });
        if (soundRef.current) playFighterSound('block');
      } else if (sp.kind === 'heal_burst') {
        const healAmt = Math.round(f.maxHp * 0.22);
        f.hp = Math.min(f.maxHp, f.hp + healAmt);
        f.healActive = 1.0;
        addText(f.x, f.y - 135, `+${healAmt} HP`, '#4ade80', true);
        spawnSparks(f.x, f.y - 70, '#4ade80', 18, 220);
        shockwaves.push({
          owner: idx,
          x: f.x,
          y: f.y - 60,
          radius: 18,
          maxRadius: 165,
          color: '#4ade80',
          life: 0.38,
          maxLife: 0.38,
          damageDealt: false,
          damage: sp.damage,
        });
        if (soundRef.current) playFighterSound('heal');
      }
    };

    const startAttack = (idx: 0 | 1, heavy: boolean) => {
      if (roundState !== 'active') return;
      const f = fighters[idx];
      if (f.attackCooldown > 0 || f.pose === 'hit' || f.pose === 'ko' || f.pose === 'special') return;
      f.pose = heavy ? 'heavy' : 'light';
      f.poseTimer = heavy ? 0.34 : 0.2;
      f.attackCooldown = heavy ? 0.42 : 0.24;
      f.hitActive = heavy ? 0.16 : 0.11;
      f.hitDealt = false;
      f.attackDamage = heavy ? 13 : 7;
      f.attackRange = heavy ? 114 : 98;
      f.attackKnockback = heavy ? 340 : 140;
      f.attackIsHeavy = heavy;
    };

    const doJump = (idx: 0 | 1) => {
      const f = fighters[idx];
      if (roundState !== 'active' || f.pose === 'hit' || f.pose === 'ko') return;
      if (f.y >= FLOOR_Y - 1) {
        f.vy = -790;
        f.pose = 'jump';
      }
    };

    actionTriggerRef.current = (idx, act) => {
      if (act === 'light') startAttack(idx, false);
      else if (act === 'heavy') startAttack(idx, true);
      else if (act === 'jump') doJump(idx);
      else if (act === 's1') castSpecial(idx, 0);
      else if (act === 's2') castSpecial(idx, 1);
      else if (act === 's3') castSpecial(idx, 2);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      keysRef.current.add(e.code);

      // P1 Specials: Shift+A, Shift+S, Shift+D (explicitly requested!) + quick keys U, I, O
      if (e.shiftKey && !e.repeat) {
        if (e.code === 'KeyA') {
          e.preventDefault();
          castSpecial(0, 0);
          return;
        }
        if (e.code === 'KeyS') {
          e.preventDefault();
          castSpecial(0, 1);
          return;
        }
        if (e.code === 'KeyD') {
          e.preventDefault();
          castSpecial(0, 2);
          return;
        }
      }

      if (!e.repeat) {
        if (e.code === 'KeyU') castSpecial(0, 0);
        else if (e.code === 'KeyI') castSpecial(0, 1);
        else if (e.code === 'KeyO') castSpecial(0, 2);
        else if (e.code === 'KeyJ' || e.code === 'KeyZ' || e.code === 'Space' || e.code === 'KeyF') startAttack(0, false);
        else if (e.code === 'KeyK' || e.code === 'KeyX' || e.code === 'KeyG') startAttack(0, true);
        else if (e.code === 'KeyW') doJump(0);

        if (mode === 'pvp') {
          if (e.code === 'ArrowUp') doJump(1);
          else if (e.code === 'KeyM' || e.code === 'Numpad1') startAttack(1, false);
          else if (e.code === 'Comma' || e.code === 'Numpad2') startAttack(1, true);
          else if (e.code === 'Period' || e.code === 'Numpad4') castSpecial(1, 0);
          else if (e.code === 'Slash' || e.code === 'Numpad5') castSpecial(1, 1);
          else if (e.code === 'Semicolon' || e.code === 'Numpad6') castSpecial(1, 2);
        } else if (e.code === 'ArrowUp') {
          doJump(0);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let raf = 0;
    let lastTime = performance.now();

    const resetRound = () => {
      const w0 = fighters[0].roundWins;
      const w1 = fighters[1].roundWins;
      fighters[0] = makeFighter(p1Def, 280, 1, w0);
      fighters[1] = makeFighter(p2Def, ARENA_W - 280, -1, w1);
      projectiles = [];
      beams = [];
      shockwaves = [];
      particles = [];
      roundNum += 1;
      roundTimer = 99;
      roundState = 'intro';
      stateTimer = 1.05;
      bannerText = isAr ? `الجولة ${roundNum} — استعد!` : `ROUND ${roundNum} — FIGHT!`;
    };

    const loop = (now: number) => {
      const rawDt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      globalTime += rawDt;

      if (hitstop > 0) {
        hitstop -= rawDt;
      } else {
        const dt = rawDt;

        // Round State Machine
        if (roundState === 'intro') {
          stateTimer -= dt;
          if (stateTimer <= 0) {
            roundState = 'active';
            bannerText = '';
          }
        } else if (roundState === 'ko_pause') {
          stateTimer -= dt;
          if (stateTimer <= 0 && !finished) {
            if (fighters[0].roundWins >= 2 || fighters[1].roundWins >= 2) {
              finished = true;
              const winIdx: 0 | 1 = fighters[0].roundWins >= 2 ? 0 : 1;
              setWinnerSide(winIdx);
              if (soundRef.current) playFighterSound('win');
              setPhase('match_over');
              return;
            }
            resetRound();
          }
        } else {
          roundTimer = Math.max(0, roundTimer - dt);
          if (roundTimer <= 0) {
            const winIdx: 0 | 1 = fighters[0].hp >= fighters[1].hp ? 0 : 1;
            fighters[winIdx].roundWins += 1;
            roundState = 'ko_pause';
            stateTimer = 1.8;
            bannerText = isAr ? 'انتهى الوقت!' : 'TIME UP!';
          }
        }

        // Player 1 Input (ignore A/S/D movement when holding Shift so Shift+A/S/D casts specials cleanly)
        const p1 = fighters[0];
        const p2 = fighters[1];
        const keys = keysRef.current;
        const holdingShift = keys.has('ShiftLeft') || keys.has('ShiftRight');

        if (roundState === 'active' && p1.pose !== 'hit' && p1.pose !== 'ko' && p1.dashTimer <= 0) {
          const speed = 290 + p1.def.stats.speed * 18;
          const moveLeft = (!holdingShift && keys.has('KeyA')) || (mode === 'ai' && keys.has('ArrowLeft'));
          const moveRight = (!holdingShift && keys.has('KeyD')) || (mode === 'ai' && keys.has('ArrowRight'));
          const blocking = (!holdingShift && keys.has('KeyS')) || (mode === 'ai' && keys.has('ArrowDown'));

          if (p1.poseTimer <= 0) {
            if (blocking && p1.y >= FLOOR_Y - 1) {
              p1.vx = 0;
              p1.pose = 'block';
            } else if (moveLeft && !moveRight) {
              p1.vx = -speed;
              if (p1.y >= FLOOR_Y - 1) p1.pose = 'walk';
            } else if (moveRight && !moveLeft) {
              p1.vx = speed;
              if (p1.y >= FLOOR_Y - 1) p1.pose = 'walk';
            } else {
              p1.vx = 0;
              if (p1.y >= FLOOR_Y - 1) p1.pose = 'idle';
            }
          }
        }

        // Player 2 Input (2P Local OR Smart AI)
        if (roundState === 'active' && p2.pose !== 'hit' && p2.pose !== 'ko' && p2.dashTimer <= 0) {
          const speed = 290 + p2.def.stats.speed * 18;
          if (mode === 'pvp') {
            if (p2.poseTimer <= 0) {
              if (keys.has('ArrowDown') && p2.y >= FLOOR_Y - 1) {
                p2.vx = 0;
                p2.pose = 'block';
              } else if (keys.has('ArrowLeft') && !keys.has('ArrowRight')) {
                p2.vx = -speed;
                if (p2.y >= FLOOR_Y - 1) p2.pose = 'walk';
              } else if (keys.has('ArrowRight') && !keys.has('ArrowLeft')) {
                p2.vx = speed;
                if (p2.y >= FLOOR_Y - 1) p2.pose = 'walk';
              } else {
                p2.vx = 0;
                if (p2.y >= FLOOR_Y - 1) p2.pose = 'idle';
              }
            }
          } else {
            // AI brain scaled by Easy / Normal / Hard
            const dist = Math.abs(p1.x - p2.x);
            const aggro = difficulty === 'hard' ? 0.92 : difficulty === 'normal' ? 0.65 : 0.38;
            aiDecisionTimer -= dt;
            if (aiDecisionTimer <= 0) {
              aiDecisionTimer = difficulty === 'hard' ? 0.16 : difficulty === 'normal' ? 0.28 : 0.45;
              const r = Math.random();
              if (dist > 260) {
                aiAction = r < 0.78 ? 'approach' : 'wait';
                if (p2.energy >= 18 && r < aggro * 0.55) castSpecial(1, 0);
                else if (p2.energy >= 55 && r < aggro * 0.85) castSpecial(1, 2);
              } else if (dist > 105) {
                if (p2.energy >= 55 && r < aggro * 0.32) castSpecial(1, 2);
                else if (p2.energy >= 26 && r < aggro * 0.55) castSpecial(1, 1);
                else if (p2.energy >= 16 && r < aggro * 0.75) castSpecial(1, 0);
                else aiAction = r < 0.72 ? 'approach' : 'retreat';
              } else {
                if (p1.pose === 'light' || p1.pose === 'heavy' || p1.pose === 'special') {
                  aiAction = r < aggro * 0.62 ? 'block' : 'approach';
                } else if (r < aggro) {
                  startAttack(1, Math.random() < 0.4);
                } else if (r < aggro + 0.15) {
                  aiAction = 'retreat';
                } else {
                  aiAction = 'block';
                }
              }
              if (r < 0.08 && p2.y >= FLOOR_Y - 1) doJump(1);
            }

            if (p2.poseTimer <= 0) {
              const dir = p1.x >= p2.x ? 1 : -1;
              if (aiAction === 'approach') {
                p2.vx = dir * speed * (difficulty === 'easy' ? 0.78 : 0.94);
                if (p2.y >= FLOOR_Y - 1) p2.pose = 'walk';
              } else if (aiAction === 'retreat') {
                p2.vx = -dir * speed * 0.72;
                if (p2.y >= FLOOR_Y - 1) p2.pose = 'walk';
              } else if (aiAction === 'block') {
                p2.vx = 0;
                if (p2.y >= FLOOR_Y - 1) p2.pose = 'block';
              } else {
                p2.vx = 0;
                if (p2.y >= FLOOR_Y - 1) p2.pose = 'idle';
              }
            }
          }
        }

        // Update both fighters
        for (let i = 0; i < 2; i++) {
          const f = fighters[i];
          const opp = fighters[i === 0 ? 1 : 0];
          f.displayHp += (f.hp - f.displayHp) * Math.min(1, dt * 8);
          f.energy = Math.min(100, f.energy + dt * 5.8);
          f.attackCooldown = Math.max(0, f.attackCooldown - dt);
          f.flashHit = Math.max(0, f.flashHit - dt);
          f.shieldActive = Math.max(0, f.shieldActive - dt);
          f.healActive = Math.max(0, f.healActive - dt);
          f.specialCooldowns[0] = Math.max(0, f.specialCooldowns[0] - dt);
          f.specialCooldowns[1] = Math.max(0, f.specialCooldowns[1] - dt);
          f.specialCooldowns[2] = Math.max(0, f.specialCooldowns[2] - dt);
          if (f.comboTimer > 0) {
            f.comboTimer -= dt;
            if (f.comboTimer <= 0) f.comboCount = 0;
          }

          if (f.poseTimer > 0) {
            f.poseTimer -= dt;
            if (f.poseTimer <= 0 && f.pose !== 'ko' && f.y >= FLOOR_Y - 1) {
              f.pose = 'idle';
            }
          }

          if (f.dashTimer > 0) {
            f.dashTimer -= dt;
            f.vx = f.dashVx;
            if (!f.dashHitDealt && Math.abs(f.x - opp.x) < 76 && Math.abs(f.y - opp.y) < 110) {
              f.dashHitDealt = true;
              applyDamage(i as 0 | 1, f.dashDamage, f.facing * 390, f.def.auraColor, true);
            }
          }

          // Active melee hitbox check
          if (f.hitActive > 0) {
            f.hitActive -= dt;
            if (!f.hitDealt) {
              const distX = (opp.x - f.x) * f.facing;
              const distY = Math.abs(opp.y - f.y);
              if (distX > -20 && distX <= f.attackRange && distY < 96) {
                f.hitDealt = true;
                applyDamage(
                  i as 0 | 1,
                  f.attackDamage,
                  f.facing * f.attackKnockback,
                  f.def.accentColor,
                  f.attackIsHeavy
                );
              }
            }
          }

          // Physics
          f.x += f.vx * dt;
          f.y += f.vy * dt;
          f.vy += GRAVITY * dt;
          if (f.y >= FLOOR_Y) {
            f.y = FLOOR_Y;
            f.vy = 0;
          }
          if (f.pose === 'hit' || f.pose === 'ko') {
            f.vx *= Math.pow(0.08, dt);
          }
          f.x = Math.max(MIN_X, Math.min(MAX_X, f.x));

          // Always face opponent when neutral
          if (f.pose === 'idle' || f.pose === 'walk' || f.pose === 'block') {
            f.facing = opp.x >= f.x ? 1 : -1;
          }
        }

        // Prevent fighter overlap
        const dx = fighters[1].x - fighters[0].x;
        if (Math.abs(dx) < PLAYER_HALF_W * 1.9 && Math.abs(fighters[1].y - fighters[0].y) < 88) {
          const push = (PLAYER_HALF_W * 1.9 - Math.abs(dx)) * 0.5;
          const sign = dx >= 0 ? 1 : -1;
          fighters[0].x = Math.max(MIN_X, fighters[0].x - sign * push);
          fighters[1].x = Math.min(MAX_X, fighters[1].x + sign * push);
        }

        // Update projectiles
        for (let i = projectiles.length - 1; i >= 0; i--) {
          const p = projectiles[i];
          p.life -= dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;

          if (p.kind === 'boomerang' && !p.returned && p.life < p.maxLife * 0.55) {
            p.returned = true;
            p.vx = -p.vx * 1.08;
            p.hitSet = false;
          }

          const opp = fighters[p.owner === 0 ? 1 : 0];
          const hitDist = Math.hypot(p.x - opp.x, p.y - (opp.y - 72));
          if (!p.hitSet && hitDist < p.radius + 36 && opp.hp > 0) {
            p.hitSet = true;
            applyDamage(p.owner, p.damage, (p.vx >= 0 ? 1 : -1) * 260, p.color, p.kind === 'meteor', p.y);
            if (p.kind !== 'boomerang') {
              projectiles.splice(i, 1);
              continue;
            }
          }

          if (p.life <= 0 || p.x < -80 || p.x > ARENA_W + 80 || p.y > FLOOR_Y + 12) {
            if (p.kind === 'meteor' && p.y >= FLOOR_Y) {
              spawnSparks(p.x, FLOOR_Y - 12, p.color, 12, 260);
            }
            projectiles.splice(i, 1);
          }
        }

        // Update beams
        for (let i = beams.length - 1; i >= 0; i--) {
          const b = beams[i];
          b.life -= dt;
          const opp = fighters[b.owner === 0 ? 1 : 0];
          if (!b.damageDealt && opp.hp > 0) {
            const inFront = b.dir === 1 ? opp.x >= b.x - 10 && opp.x <= b.x + b.width : opp.x <= b.x + 10 && opp.x >= b.x - b.width;
            if (inFront && Math.abs(opp.y - 72 - b.y) < 88) {
              b.damageDealt = true;
              applyDamage(b.owner, b.damage, b.dir * 420, b.color, true, b.y);
            }
          }
          if (b.life <= 0) beams.splice(i, 1);
        }

        // Update shockwaves
        for (let i = shockwaves.length - 1; i >= 0; i--) {
          const sw = shockwaves[i];
          sw.life -= dt;
          const prog = 1 - sw.life / sw.maxLife;
          sw.radius = 20 + prog * (sw.maxRadius - 20);
          const opp = fighters[sw.owner === 0 ? 1 : 0];
          if (!sw.damageDealt && opp.hp > 0) {
            const d = Math.hypot(opp.x - sw.x, opp.y - 60 - sw.y);
            if (d <= sw.radius + 32) {
              sw.damageDealt = true;
              applyDamage(sw.owner, sw.damage, (opp.x >= sw.x ? 1 : -1) * 340, sw.color, true);
            }
          }
          if (sw.life <= 0) shockwaves.splice(i, 1);
        }

        // Update particles
        for (let i = particles.length - 1; i >= 0; i--) {
          const pt = particles[i];
          pt.life -= dt;
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.vy += 600 * dt;
          if (pt.life <= 0) particles.splice(i, 1);
        }

        // Update floating text
        for (let i = texts.length - 1; i >= 0; i--) {
          const tx = texts[i];
          tx.life -= dt;
          tx.y -= 58 * dt;
          if (tx.life <= 0) texts.splice(i, 1);
        }
      }

      // Render Frame
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (shakeTime > 0) {
        shakeTime -= rawDt;
        const sx = (Math.random() - 0.5) * 2 * shakeAmp;
        const sy = (Math.random() - 0.5) * 2 * shakeAmp;
        ctx.translate(sx, sy);
      }

      drawArena(ctx, ARENA_W, ARENA_H, FLOOR_Y, arenaDef, globalTime);

      // Draw fighters
      for (const f of fighters) {
        drawFighter(ctx, f.def, {
          x: f.x,
          y: f.y,
          facing: f.facing,
          pose: f.pose,
          poseTime: f.poseTimer,
          animTime: globalTime,
          flashHit: f.flashHit,
          shieldActive: f.shieldActive,
          healActive: f.healActive,
        });
      }

      // Draw shockwaves
      for (const sw of shockwaves) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, sw.life / sw.maxLife);
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = 10 * (sw.life / sw.maxLife) + 2;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Draw beams
      for (const b of beams) {
        ctx.save();
        const alpha = Math.max(0, b.life / b.maxLife);
        const hBeam = 46 * (0.5 + 0.5 * alpha);
        const x0 = b.dir === 1 ? b.x : b.x - b.width;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = b.color;
        ctx.fillRect(x0, b.y - hBeam / 2, b.width, hBeam);
        ctx.fillStyle = b.accent;
        ctx.fillRect(x0, b.y - hBeam / 4.2, b.width, hBeam / 2.1);
        ctx.restore();
      }

      // Draw projectiles
      for (const p of projectiles) {
        ctx.save();
        ctx.translate(p.x, p.y);
        if (p.kind === 'boomerang') {
          ctx.rotate(globalTime * 16);
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.arc(0, 0, p.radius, -Math.PI * 0.4, Math.PI * 0.6);
          ctx.stroke();
          ctx.strokeStyle = p.accent;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, p.radius - 3, -Math.PI * 0.35, Math.PI * 0.55);
          ctx.stroke();
        } else {
          const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, p.radius * 1.9);
          glow.addColorStop(0, p.accent);
          glow.addColorStop(0.45, p.color);
          glow.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(0, 0, p.radius * 1.9, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = p.accent;
          ctx.beginPath();
          ctx.arc(0, 0, p.radius * 0.55, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Draw particles
      for (const pt of particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Draw floating text
      ctx.textAlign = 'center';
      for (const tx of texts) {
        ctx.globalAlpha = Math.max(0, tx.life / tx.maxLife);
        ctx.font = tx.big ? '900 28px system-ui, sans-serif' : '800 19px system-ui, sans-serif';
        ctx.strokeStyle = 'rgba(0,0,0,0.85)';
        ctx.lineWidth = 4;
        ctx.strokeText(tx.text, tx.x, tx.y);
        ctx.fillStyle = tx.color;
        ctx.fillText(tx.text, tx.x, tx.y);
      }
      ctx.globalAlpha = 1;

      // Push lightweight HUD snapshot ~20fps
      if (now - lastHudSync > 50) {
        lastHudSync = now;
        setHud({
          p1Hp: Math.ceil(fighters[0].hp),
          p1Max: fighters[0].maxHp,
          p1Energy: Math.floor(fighters[0].energy),
          p1Wins: fighters[0].roundWins,
          p1Cds: [...fighters[0].specialCooldowns] as [number, number, number],
          p1Combo: fighters[0].comboCount,
          p2Hp: Math.ceil(fighters[1].hp),
          p2Max: fighters[1].maxHp,
          p2Energy: Math.floor(fighters[1].energy),
          p2Wins: fighters[1].roundWins,
          p2Cds: [...fighters[1].specialCooldowns] as [number, number, number],
          p2Combo: fighters[1].comboCount,
          timer: Math.ceil(roundTimer),
          roundNum,
          banner: bannerText,
        });
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      actionTriggerRef.current = null;
    };
  }, [arenaDef, difficulty, isAr, mode, p1Def, p2Def, phase]);

  // =================== CHARACTER SELECT SCREEN ===================
  if (phase === 'select') {
    return (
      <div className="min-h-screen bg-[#0b0e14] text-slate-100 pb-14">
        <div className="mx-auto max-w-6xl px-4 pt-5 sm:px-6 lg:px-8">
          {/* Top Bar */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onExit}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-white/8 px-3.5 text-sm font-bold text-white hover:bg-white/15 cursor-pointer"
              >
                <BackArrow className="h-4 w-4" />
                <span>{isAr ? 'الرئيسية' : 'Home'}</span>
              </button>
              <div>
                <h1 className="font-display flex items-center gap-2 text-2xl font-black text-amber-300">
                  <Swords className="h-6 w-6 text-rose-400" />
                  <span>{isAr ? 'حلبة القتال 2D' : '2D Fighter Arena'}</span>
                </h1>
                <p className="text-xs text-slate-400">
                  {isAr
                    ? '20 مقاتلاً بدون وجوه (أولاد وبنات) · ملابس مميزة وكفوف · حركات خاصة بـ Shift + A / S / D'
                    : '20 faceless fighters (boys & girls) · stylish outfits & gloves · specials with Shift + A / S / D'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRandomPick}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-white/8 px-3 text-xs font-bold hover:bg-white/15 cursor-pointer"
              >
                <Shuffle className="h-4 w-4 text-amber-300" />
                <span>{isAr ? 'عشوائي' : 'Random'}</span>
              </button>
              <button
                type="button"
                onClick={onToggleSound}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/8 hover:bg-white/15 cursor-pointer"
                aria-label="Toggle Sound"
              >
                {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* P1 vs P2 Live Animated Showcase */}
          <div className="mb-5 grid grid-cols-1 gap-4 lg:grid-cols-[1fr_auto_1fr] items-stretch">
            {/* P1 Preview */}
            <div
              onClick={() => setPickSlot('p1')}
              className={`rounded-2xl border-2 p-4 transition-all cursor-pointer bg-linear-to-br from-slate-900 to-slate-950 ${
                pickSlot === 'p1' ? 'border-sky-400 shadow-lg shadow-sky-500/20' : 'border-white/10 opacity-85 hover:opacity-100'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-sky-400">
                  {isAr ? 'أنت (اللاعب 1)' : 'YOU (P1)'}
                </span>
                <span className="text-[11px] text-slate-400">
                  {p1Def.gender === 'boy' ? (isAr ? 'ولد' : 'Boy') : isAr ? 'بنت' : 'Girl'}
                  {p1Def.hasGloves ? ` · ${isAr ? 'كفوف' : 'Gloves'}` : ''}
                </span>
              </div>
              <div className="mt-2 flex items-center gap-3">
                <FighterAvatar fighter={p1Def} size={118} facing={1} animated className="shrink-0" />
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-xl font-black text-white" dir="ltr">
                    {isAr ? p1Def.nameAr : p1Def.nameEn}
                  </h2>
                  <p className="text-xs font-semibold" style={{ color: p1Def.auraColor }}>
                    {isAr ? p1Def.titleAr : p1Def.titleEn}
                  </p>
                  <div className="mt-2.5 flex flex-col gap-1 text-[10px]">
                    {p1Def.specials.map((sp) => (
                      <div key={sp.id} className="flex items-center justify-between gap-2 rounded bg-white/6 px-2 py-1">
                        <span className="font-bold text-slate-200 truncate">
                          {isAr ? sp.nameAr : sp.nameEn}
                        </span>
                        <span className="font-mono font-black shrink-0" style={{ color: sp.color }} dir="ltr">
                          {sp.keyHint}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Center VS + Start Fight */}
            <div className="flex flex-col items-center justify-center gap-3 px-2">
              <div className="font-display text-4xl font-black text-amber-400 drop-shadow-md">VS</div>
              <div className="flex items-center gap-1 rounded-xl bg-white/8 p-1">
                <button
                  type="button"
                  onClick={() => setMode('ai')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${mode === 'ai' ? 'bg-amber-500 text-slate-950' : 'text-slate-300'}`}
                >
                  {isAr ? 'ضد AI' : 'vs AI'}
                </button>
                <button
                  type="button"
                  onClick={() => setMode('pvp')}
                  className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${mode === 'pvp' ? 'bg-sky-500 text-slate-950' : 'text-slate-300'}`}
                >
                  <Users className="h-3.5 w-3.5" />
                  <span>{isAr ? 'لاعبين' : '2P'}</span>
                </button>
              </div>
              {mode === 'ai' && (
                <div className="flex items-center gap-1">
                  {(['easy', 'normal', 'hard'] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDifficulty(d)}
                      className={`rounded-lg px-2.5 py-1 text-[10px] font-bold cursor-pointer ${
                        difficulty === d ? 'bg-rose-500 text-white' : 'bg-white/8 text-slate-300'
                      }`}
                    >
                      {d === 'easy' ? (isAr ? 'سهل' : 'Easy') : d === 'normal' ? (isAr ? 'وسط' : 'Normal') : isAr ? 'صعب' : 'Hard'}
                    </button>
                  ))}
                </div>
              )}
              <button
                type="button"
                onClick={startFight}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-amber-500 to-rose-500 px-8 py-3 text-base font-black text-slate-950 shadow-xl shadow-rose-500/25 hover:brightness-110 active:scale-95 cursor-pointer whitespace-nowrap"
              >
                <Flame className="h-5 w-5" />
                <span>{isAr ? 'ابدأ القتال!' : 'FIGHT!'}</span>
              </button>
            </div>

            {/* P2 Preview */}
            <div
              onClick={() => setPickSlot('p2')}
              className={`rounded-2xl border-2 p-4 transition-all cursor-pointer bg-linear-to-br from-slate-900 to-slate-950 ${
                pickSlot === 'p2' ? 'border-rose-400 shadow-lg shadow-rose-500/20' : 'border-white/10 opacity-85 hover:opacity-100'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-rose-400">
                  {mode === 'pvp' ? (isAr ? 'اللاعب 2' : 'PLAYER 2') : isAr ? 'الخصم (AI)' : 'OPPONENT (AI)'}
                </span>
                <span className="text-[11px] text-slate-400">
                  {p2Def.gender === 'boy' ? (isAr ? 'ولد' : 'Boy') : isAr ? 'بنت' : 'Girl'}
                  {p2Def.hasGloves ? ` · ${isAr ? 'كفوف' : 'Gloves'}` : ''}
                </span>
              </div>
              <div className="mt-2 flex items-center gap-3">
                <FighterAvatar fighter={p2Def} size={118} facing={-1} animated className="shrink-0" />
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-xl font-black text-white" dir="ltr">
                    {isAr ? p2Def.nameAr : p2Def.nameEn}
                  </h2>
                  <p className="text-xs font-semibold" style={{ color: p2Def.auraColor }}>
                    {isAr ? p2Def.titleAr : p2Def.titleEn}
                  </p>
                  <div className="mt-2.5 flex flex-col gap-1 text-[10px]">
                    {p2Def.specials.map((sp) => (
                      <div key={sp.id} className="flex items-center justify-between gap-2 rounded bg-white/6 px-2 py-1">
                        <span className="font-bold text-slate-200 truncate">
                          {isAr ? sp.nameAr : sp.nameEn}
                        </span>
                        <span className="font-mono font-black shrink-0" style={{ color: sp.color }} dir="ltr">
                          {sp.keyHint}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Filter & Slot Controls */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 rounded-xl bg-white/6 p-1">
              {(
                [
                  { id: 'all', labelAr: 'الكل (20)', labelEn: 'All (20)' },
                  { id: 'boy', labelAr: 'أولاد (10)', labelEn: 'Boys (10)' },
                  { id: 'girl', labelAr: 'بنات (10)', labelEn: 'Girls (10)' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setGenderFilter(f.id)}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-bold cursor-pointer ${
                    genderFilter === f.id ? 'bg-white text-slate-950' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {isAr ? f.labelAr : f.labelEn}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 text-xs font-bold">
              <button
                type="button"
                onClick={() => setPickSlot('p1')}
                className={`rounded-lg px-3 py-1.5 cursor-pointer ${
                  pickSlot === 'p1' ? 'bg-sky-500 text-slate-950' : 'bg-white/8 text-slate-300'
                }`}
              >
                {isAr ? 'اختيار شخصيتي' : 'Picking P1'}
              </button>
              <button
                type="button"
                onClick={() => setPickSlot('p2')}
                className={`rounded-lg px-3 py-1.5 cursor-pointer ${
                  pickSlot === 'p2' ? 'bg-rose-500 text-white' : 'bg-white/8 text-slate-300'
                }`}
              >
                {isAr ? 'اختيار الخصم' : 'Picking P2'}
              </button>
            </div>
          </div>

          {/* 20-Character Roster Grid */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
            {filteredRoster.map((f) => {
              const isP1 = f.id === p1Id;
              const isP2 = f.id === p2Id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    if (pickSlot === 'p1') setP1Id(f.id);
                    else setP2Id(f.id);
                  }}
                  className={`group relative flex flex-col items-center rounded-2xl border-2 p-2.5 text-center transition-all cursor-pointer bg-slate-900/90 hover:bg-slate-800 ${
                    isP1 && isP2
                      ? 'border-amber-400'
                      : isP1
                        ? 'border-sky-400 ring-2 ring-sky-400/30'
                        : isP2
                          ? 'border-rose-400 ring-2 ring-rose-400/30'
                          : 'border-white/10 hover:border-white/30'
                  }`}
                >
                  {(isP1 || isP2) && (
                    <span
                      className={`absolute right-2 top-2 rounded px-1.5 py-0.5 font-mono text-[9px] font-black ${
                        isP1 ? 'bg-sky-400 text-slate-950' : 'bg-rose-500 text-white'
                      }`}
                    >
                      {isP1 && isP2 ? 'P1·P2' : isP1 ? 'P1' : 'P2'}
                    </span>
                  )}
                  <FighterAvatar fighter={f} size={86} facing={1} />
                  <p className="mt-1 text-sm font-black text-white" dir="ltr">{isAr ? f.nameAr : f.nameEn}</p>
                  <p className="text-[10px] font-semibold text-slate-400 truncate w-full">
                    {isAr ? f.titleAr : f.titleEn}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Arena Selector */}
          <div className="mt-5">
            <p className="mb-2 text-xs font-bold text-slate-400">
              {isAr ? 'اختر حلبة القتال' : 'Select Arena'}
            </p>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {ARENA_DEFS.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setArenaId(a.id)}
                  className={`overflow-hidden rounded-xl border-2 text-left transition-all cursor-pointer ${
                    arenaId === a.id ? 'border-amber-400 shadow-md' : 'border-white/12 opacity-80 hover:opacity-100'
                  }`}
                >
                  <div
                    className="h-12 w-full"
                    style={{
                      background: `linear-gradient(180deg, ${a.skyTop} 0%, ${a.skyBottom} 75%, ${a.floorTop} 75%)`,
                    }}
                  />
                  <div className="bg-slate-900 px-3 py-2 text-center text-xs font-bold text-white">
                    {isAr ? a.nameAr : a.nameEn}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =================== FIGHT & MATCH OVER SCREEN ===================
  const p1Pct = Math.max(0, Math.min(100, (hud.p1Hp / hud.p1Max) * 100));
  const p2Pct = Math.max(0, Math.min(100, (hud.p2Hp / hud.p2Max) * 100));
  const winner = winnerSide === 0 ? p1Def : winnerSide === 1 ? p2Def : null;

  return (
    <div className="min-h-screen bg-[#07090e] text-white flex flex-col">
      {/* Compact Header */}
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPhase('select')}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-white/8 px-3 text-xs font-bold hover:bg-white/15 cursor-pointer"
          >
            <BackArrow className="h-4 w-4" />
            <span>{isAr ? 'تغيير المقاتلين' : 'Fighters'}</span>
          </button>
          <button
            type="button"
            onClick={onExit}
            className="inline-flex h-9 items-center rounded-xl border border-white/15 bg-white/8 px-3 text-xs font-bold hover:bg-white/15 cursor-pointer"
          >
            {isAr ? 'الرئيسية' : 'Home'}
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleSound}
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/8 hover:bg-white/15 cursor-pointer"
        >
          {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
        </button>
      </div>

      {/* Arena Container */}
      <div className="mx-auto w-full max-w-6xl px-3 pb-6">
        {/* Top Fight HUD: HP, Energy, Timer, Round Pips */}
        <div className="mb-2 grid grid-cols-[1fr_auto_1fr] items-center gap-3" dir="ltr">
          {/* P1 Bar */}
          <div>
            <div className="mb-1 flex items-center justify-between text-xs font-black">
              <span className="text-sky-300">{isAr ? p1Def.nameAr : p1Def.nameEn}</span>
              <div className="flex items-center gap-1.5">
                {[0, 1].map((w) => (
                  <span
                    key={w}
                    className={`h-3 w-3 rounded-full border border-white/40 ${hud.p1Wins > w ? 'bg-amber-400' : 'bg-white/10'}`}
                  />
                ))}
                <span className="font-mono text-white">{hud.p1Hp}</span>
              </div>
            </div>
            <div className="h-5 w-full overflow-hidden rounded-lg border-2 border-white/25 bg-slate-900">
              <div
                className="h-full bg-linear-to-r from-emerald-500 to-sky-400 transition-all duration-100"
                style={{ width: `${p1Pct}%` }}
              />
            </div>
            <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full bg-amber-400 transition-all duration-100"
                style={{ width: `${hud.p1Energy}%` }}
              />
            </div>
            {hud.p1Combo >= 2 && (
              <p className="mt-0.5 font-mono text-xs font-black text-amber-300">
                {hud.p1Combo} HITS!
              </p>
            )}
          </div>

          {/* Center Timer */}
          <div className="flex flex-col items-center rounded-2xl border border-amber-400/50 bg-slate-950 px-4 py-1.5 shadow-lg">
            <span className="text-[10px] font-bold text-amber-300">R{hud.roundNum}</span>
            <span className="font-mono text-2xl font-black leading-none tabular-nums">{hud.timer}</span>
          </div>

          {/* P2 Bar */}
          <div>
            <div className="mb-1 flex items-center justify-between text-xs font-black">
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-white">{hud.p2Hp}</span>
                {[0, 1].map((w) => (
                  <span
                    key={w}
                    className={`h-3 w-3 rounded-full border border-white/40 ${hud.p2Wins > w ? 'bg-amber-400' : 'bg-white/10'}`}
                  />
                ))}
              </div>
              <span className="text-rose-300">{isAr ? p2Def.nameAr : p2Def.nameEn}</span>
            </div>
            <div className="h-5 w-full overflow-hidden rounded-lg border-2 border-white/25 bg-slate-900">
              <div
                className="ml-auto h-full bg-linear-to-l from-rose-500 to-orange-400 transition-all duration-100"
                style={{ width: `${p2Pct}%` }}
              />
            </div>
            <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="ml-auto h-full bg-amber-400 transition-all duration-100"
                style={{ width: `${hud.p2Energy}%` }}
              />
            </div>
            {hud.p2Combo >= 2 && (
              <p className="mt-0.5 text-right font-mono text-xs font-black text-rose-300">
                {hud.p2Combo} HITS!
              </p>
            )}
          </div>
        </div>

        {/* Canvas Arena */}
        <div className="relative overflow-hidden rounded-2xl border-2 border-white/15 bg-black shadow-2xl">
          <canvas
            ref={canvasRef}
            className="block aspect-[1100/560] w-full"
          />

          {/* Round / K.O. Banner */}
          {hud.banner && phase === 'fight' && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="rounded-2xl border-2 border-amber-400/80 bg-black/75 px-8 py-4 text-center shadow-2xl backdrop-blur-xs">
                <p className="font-display text-3xl font-black text-amber-300 sm:text-5xl">
                  {hud.banner}
                </p>
              </div>
            </div>
          )}

          {/* Match Over Overlay */}
          {phase === 'match_over' && winner && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/72 p-4 backdrop-blur-xs">
              <div className="w-full max-w-sm rounded-3xl border-2 border-amber-400/70 bg-slate-950 p-6 text-center shadow-2xl">
                <Trophy className="mx-auto h-12 w-12 text-amber-400" />
                <p className="mt-2 text-xs font-bold text-slate-400">
                  {winnerSide === 0
                    ? isAr ? 'فاز اللاعب 1!' : 'PLAYER 1 WINS!'
                    : mode === 'pvp'
                      ? isAr ? 'فاز اللاعب 2!' : 'PLAYER 2 WINS!'
                      : isAr ? 'فاز الخصم!' : 'OPPONENT WINS!'}
                </p>
                <div className="my-2 flex justify-center">
                  <FighterAvatar fighter={winner} size={126} animated />
                </div>
                <h2 className="font-display text-2xl font-black text-amber-300" dir="ltr">
                  {isAr ? winner.nameAr : winner.nameEn}
                </h2>
                <div className="mt-5 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={startFight}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-3 text-sm font-black text-slate-950 hover:bg-amber-400 cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>{isAr ? 'إعادة النزال' : 'Rematch'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhase('select')}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/8 py-2.5 text-sm font-bold text-white hover:bg-white/15 cursor-pointer"
                  >
                    <span>{isAr ? 'تغيير الشخصيات' : 'Change Fighters'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Special Move Buttons + Controls Bar (Clickable & Touch Friendly!) */}
        <div className="mt-3 grid grid-cols-1 gap-2.5 lg:grid-cols-[1fr_auto]">
          <div className="grid grid-cols-3 gap-2">
            {p1Def.specials.map((sp, i) => {
              const ready = hud.p1Energy >= sp.cost && hud.p1Cds[i] <= 0.05;
              return (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => actionTriggerRef.current?.(0, (i === 0 ? 's1' : i === 1 ? 's2' : 's3'))}
                  disabled={!ready}
                  className={`flex flex-col items-start rounded-xl border p-2.5 text-left transition-all cursor-pointer disabled:opacity-45 ${
                    ready ? 'border-white/30 bg-slate-900 hover:bg-slate-800' : 'border-white/10 bg-slate-950'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-1">
                    <span className="inline-flex items-center gap-1 text-xs font-black text-white">
                      {i === 2 ? <Sparkles className="h-3.5 w-3.5 text-amber-300" /> : <Zap className="h-3.5 w-3.5" style={{ color: sp.color }} />}
                      <span className="truncate">{isAr ? sp.nameAr : sp.nameEn}</span>
                    </span>
                    <span className="rounded bg-black/50 px-1.5 py-0.5 font-mono text-[10px] font-black" style={{ color: sp.color }} dir="ltr">
                      {sp.keyHint}
                    </span>
                  </div>
                  <div className="mt-1 flex w-full items-center justify-between text-[10px] text-slate-400">
                    <span>{isAr ? `طاقة ${sp.cost}` : `Energy ${sp.cost}`}</span>
                    <span className="font-mono">{hud.p1Cds[i] > 0.05 ? `${hud.p1Cds[i].toFixed(1)}s` : isAr ? 'جاهز!' : 'READY'}</span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <button
              type="button"
              onClick={() => actionTriggerRef.current?.(0, 'light')}
              className="inline-flex h-12 items-center gap-1.5 rounded-xl bg-sky-600 px-4 text-xs font-black text-white hover:bg-sky-500 cursor-pointer"
            >
              <Swords className="h-4 w-4" />
              <span>{isAr ? 'ضربة (J)' : 'Light (J)'}</span>
            </button>
            <button
              type="button"
              onClick={() => actionTriggerRef.current?.(0, 'heavy')}
              className="inline-flex h-12 items-center gap-1.5 rounded-xl bg-rose-600 px-4 text-xs font-black text-white hover:bg-rose-500 cursor-pointer"
            >
              <Flame className="h-4 w-4" />
              <span>{isAr ? 'قوية (K)' : 'Heavy (K)'}</span>
            </button>
            <button
              type="button"
              onClick={() => actionTriggerRef.current?.(0, 'jump')}
              className="inline-flex h-12 items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 text-xs font-bold text-white hover:bg-white/20 cursor-pointer"
            >
              <span>{isAr ? 'قفز (W)' : 'Jump (W)'}</span>
            </button>
            <span className="inline-flex h-12 items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-3 text-[11px] font-bold text-slate-300">
              <Shield className="h-3.5 w-3.5 text-sky-400" />
              <span>{isAr ? 'صد (S)' : 'Block (S)'}</span>
            </span>
          </div>
        </div>

        <p className="mt-2.5 text-center text-[11px] text-slate-400">
          {mode === 'pvp'
            ? isAr
              ? 'لاعب 1: A/D حركة · W قفز · S صد · J/K ضرب · Shift+A/S/D حركات خاصة  |  لاعب 2: الأسهم حركة/قفز/صد · M/, ضرب · . / ; حركات خاصة'
              : 'P1: A/D Move · W Jump · S Block · J/K Attack · Shift+A/S/D Specials  |  P2: Arrows · M/, Attack · . / ; Specials'
            : isAr
              ? 'الحركة: A/D (أو الأسهم) · قفز: W · صد: S · ضربة خفيفة: J أو Space · ضربة قوية: K · الحركات الخاصة: Shift + A / Shift + S / Shift + D (أو U / I / O)'
              : 'Move: A/D (or Arrows) · Jump: W · Block: S · Light: J/Space · Heavy: K · Specials: Shift+A / Shift+S / Shift+D (or U/I/O)'}
        </p>
      </div>
    </div>
  );
}
