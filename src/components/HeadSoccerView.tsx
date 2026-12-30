import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Flame,
  Play,
  RotateCcw,
  Search,
  Swords,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import type { Language } from '../types';
import {
  advanceHeadTournament,
  createHeadTournament,
  getHeadRoundLabel,
  getPlayerCurrentHeadMatch,
  HEAD_TEAMS,
  type HeadTeam,
  type HeadTournamentRound,
  type HeadTournamentState,
} from './headSoccer/headSoccerData';
import {
  playCrossbarClang,
  playGoalCheer,
  playHeadBounce,
  playHeadKick,
  playSlideStunSound,
  playWhistleSound,
} from './headSoccer/headSoccerAudio';

interface HeadSoccerViewProps {
  lang: Language;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onBackHome: () => void;
}

type GameMode = 'ai' | '2p' | 'tournament';
type AiDifficulty = 'easy' | 'medium' | 'hard';
type Screen = 'menu' | 'bracket' | 'playing';

const W = 960;
const H = 540;
const GROUND_Y = 468;
const GOAL_WIDTH = 72;
const GOAL_HEIGHT = 172;
const CROSSBAR_Y = GROUND_Y - GOAL_HEIGHT;
const GRAVITY = 1520;
const BALL_RADIUS = 19;
const HEAD_RADIUS = 27;
const MATCH_DURATION = 60;
const STORAGE_TROPHIES = 'saha_head_soccer_trophies_v1';
const STORAGE_WINS = 'saha_head_soccer_wins_v1';

interface PlayerEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  onGround: boolean;
  kickTimer: number; // >0 swinging foot
  kickPower: boolean;
  powerCd: number; // seconds remaining
  slideTimer: number; // >0 sliding
  slideCd: number;
  stunTimer: number; // >0 dizzy with stars!
  hurtFlash: number;
  team: HeadTeam;
}

interface BallEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  powerTimer: number; // fiery ball!
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface InputFlags {
  left: boolean;
  right: boolean;
  jump: boolean;
  kick: boolean;
  power: boolean;
  slide: boolean;
}

interface SavedStats {
  wins: number;
  trophies: number;
}

function loadHeadStats(): SavedStats {
  try {
    return {
      wins: Number(localStorage.getItem(STORAGE_WINS) || '0') || 0,
      trophies: Number(localStorage.getItem(STORAGE_TROPHIES) || '0') || 0,
    };
  } catch {
    return { wins: 0, trophies: 0 };
  }
}

function saveHeadStats(stats: SavedStats) {
  try {
    localStorage.setItem(STORAGE_WINS, String(stats.wins));
    localStorage.setItem(STORAGE_TROPHIES, String(stats.trophies));
  } catch {
    // ignore storage errors
  }
}

function createPlayer(x: number, facing: 1 | -1, team: HeadTeam): PlayerEntity {
  return {
    x,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    facing,
    onGround: true,
    kickTimer: 0,
    kickPower: false,
    powerCd: 0,
    slideTimer: 0,
    slideCd: 0,
    stunTimer: 0,
    hurtFlash: 0,
    team,
  };
}

function createBall(): BallEntity {
  return {
    x: W / 2,
    y: 230,
    vx: (Math.random() - 0.5) * 60,
    vy: -140,
    angle: 0,
    spin: 0,
    powerTimer: 0,
  };
}

export function HeadSoccerView({
  lang,
  soundEnabled,
  onToggleSound,
  onBackHome,
}: HeadSoccerViewProps) {
  const isAr = lang === 'ar';
  const BackArrow = isAr ? ArrowRight : ArrowLeft;

  const [screen, setScreen] = useState<Screen>('menu');
  const [mode, setMode] = useState<GameMode>('tournament');
  const [difficulty, setDifficulty] = useState<AiDifficulty>('medium');
  const [p1TeamId, setP1TeamId] = useState<string>('ksa');
  const [p2TeamId, setP2TeamId] = useState<string>('bra');
  const [teamSearch, setTeamSearch] = useState<string>('');
  const [tournament, setTournament] = useState<HeadTournamentState | null>(null);
  const [stats, setStats] = useState<SavedStats>(() => loadHeadStats());

  const [matchTeams, setMatchTeams] = useState<[HeadTeam, HeadTeam]>([
    HEAD_TEAMS[0],
    HEAD_TEAMS[1],
  ]);
  const [matchLabel, setMatchLabel] = useState<string>('');
  const [hudScore, setHudScore] = useState<[number, number]>([0, 0]);
  const [hudTime, setHudTime] = useState<number>(MATCH_DURATION);
  const [hudGolden, setHudGolden] = useState<boolean>(false);
  const [hudPowerReady, setHudPowerReady] = useState<[number, number]>([1, 1]);
  const [hudSlideReady, setHudSlideReady] = useState<[number, number]>([1, 1]);
  const [hudMatchOver, setHudMatchOver] = useState<{
    scoreA: number;
    scoreB: number;
    winner: 'p1' | 'p2';
  } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const soundRef = useRef(soundEnabled);
  soundRef.current = soundEnabled;

  // Refs for live game loop
  const keysRef = useRef<Set<string>>(new Set());
  const touchP1Ref = useRef<InputFlags>({
    left: false,
    right: false,
    jump: false,
    kick: false,
    power: false,
    slide: false,
  });

  const simRef = useRef<{
    active: boolean;
    p1: PlayerEntity;
    p2: PlayerEntity;
    ball: BallEntity;
    score: [number, number];
    timeLeft: number;
    goldenGoal: boolean;
    goalPause: number;
    goalScorer: 0 | 1 | null;
    ended: boolean;
    shake: number;
    netShakeL: number;
    netShakeR: number;
    particles: Particle[];
    crowdPhase: number;
    cloudX: number;
    lastHudSync: number;
  }>({
    active: false,
    p1: createPlayer(230, 1, HEAD_TEAMS[0]),
    p2: createPlayer(W - 230, -1, HEAD_TEAMS[1]),
    ball: createBall(),
    score: [0, 0],
    timeLeft: MATCH_DURATION,
    goldenGoal: false,
    goalPause: 0,
    goalScorer: null,
    ended: false,
    shake: 0,
    netShakeL: 0,
    netShakeR: 0,
    particles: [],
    crowdPhase: 0,
    cloudX: 0,
    lastHudSync: 0,
  });

  const modeRef = useRef(mode);
  modeRef.current = mode;
  const diffRef = useRef(difficulty);
  diffRef.current = difficulty;

  const startLiveMatch = useCallback(
    (teamA: HeadTeam, teamB: HeadTeam, label: string, selectedMode: GameMode) => {
      setMatchTeams([teamA, teamB]);
      setMatchLabel(label);
      setMode(selectedMode);
      setHudScore([0, 0]);
      setHudTime(MATCH_DURATION);
      setHudGolden(false);
      setHudPowerReady([1, 1]);
      setHudSlideReady([1, 1]);
      setHudMatchOver(null);

      simRef.current = {
        active: true,
        p1: createPlayer(240, 1, teamA),
        p2: createPlayer(W - 240, -1, teamB),
        ball: createBall(),
        score: [0, 0],
        timeLeft: MATCH_DURATION,
        goldenGoal: false,
        goalPause: 0,
        goalScorer: null,
        ended: false,
        shake: 0,
        netShakeL: 0,
        netShakeR: 0,
        particles: [],
        crowdPhase: 0,
        cloudX: 0,
        lastHudSync: 0,
      };
      setScreen('playing');
      if (soundRef.current) playWhistleSound();
    },
    []
  );

  const handleStartFromMenu = () => {
    const teamA = HEAD_TEAMS.find((t) => t.id === p1TeamId) ?? HEAD_TEAMS[0];
    let teamB = HEAD_TEAMS.find((t) => t.id === p2TeamId) ?? HEAD_TEAMS[1];
    if (mode !== 'tournament' && teamB.id === teamA.id) {
      teamB = HEAD_TEAMS[(HEAD_TEAMS.indexOf(teamA) + 1) % HEAD_TEAMS.length];
    }

    if (mode === 'tournament') {
      const fresh = createHeadTournament(teamA.id);
      setTournament(fresh);
      setScreen('bracket');
    } else {
      startLiveMatch(
        teamA,
        teamB,
        mode === '2p'
          ? isAr ? 'مباراة سريعة (لاعبان)' : 'Quick Match (2P)'
          : isAr ? 'مباراة سريعة ضد الكمبيوتر' : 'Quick Match vs AI',
        mode
      );
    }
  };

  const handlePlayTournamentMatch = () => {
    if (!tournament || tournament.status !== 'active') return;
    const found = getPlayerCurrentHeadMatch(tournament);
    if (!found || !found.match.teamA || !found.match.teamB) return;
    const isA = found.match.teamA.id === tournament.playerTeamId;
    const myTeam = isA ? found.match.teamA : found.match.teamB;
    const oppTeam = isA ? found.match.teamB : found.match.teamA;
    startLiveMatch(
      myTeam,
      oppTeam,
      getHeadRoundLabel(tournament.currentRound, lang),
      'tournament'
    );
  };

  const handleAfterMatchContinue = () => {
    if (!hudMatchOver) return;
    const p1Won = hudMatchOver.winner === 'p1';

    if (mode === 'tournament' && tournament) {
      const next = advanceHeadTournament(
        tournament,
        hudMatchOver.scoreA,
        hudMatchOver.scoreB
      );
      setTournament(next);
      if (next.status === 'champion') {
        const updated = { wins: stats.wins + 1, trophies: stats.trophies + 1 };
        setStats(updated);
        saveHeadStats(updated);
      } else if (p1Won) {
        const updated = { ...stats, wins: stats.wins + 1 };
        setStats(updated);
        saveHeadStats(updated);
      }
      simRef.current.active = false;
      setScreen('bracket');
      return;
    }

    if (p1Won && mode === 'ai') {
      const updated = { ...stats, wins: stats.wins + 1 };
      setStats(updated);
      saveHeadStats(updated);
    }
    simRef.current.active = false;
    setScreen('menu');
  };

  const handleRematch = () => {
    startLiveMatch(matchTeams[0], matchTeams[1], matchLabel, mode);
  };

  // Keyboard bindings during live play
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (screen !== 'playing') return;
      const code = e.code;
      if (
        [
          'ArrowUp',
          'ArrowDown',
          'ArrowLeft',
          'ArrowRight',
          'Space',
        ].includes(code)
      ) {
        e.preventDefault();
      }
      keysRef.current.add(code);
    };
    const up = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };
    window.addEventListener('keydown', down, { passive: false });
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [screen]);

  // Main Physics + Rendering Loop
  useEffect(() => {
    if (screen !== 'playing') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const spawnParticles = (
      x: number,
      y: number,
      count: number,
      color: string,
      speed = 260
    ) => {
      const s = simRef.current;
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = (0.3 + Math.random() * 0.85) * speed;
        s.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 90,
          life: 0.45 + Math.random() * 0.45,
          maxLife: 0.9,
          size: 3 + Math.random() * 5,
          color,
        });
      }
    };

    const readInputs = (sim: typeof simRef.current): [InputFlags, InputFlags] => {
      const k = keysRef.current;
      const touch = touchP1Ref.current;
      const twoPlayer = modeRef.current === '2p';

      const p1: InputFlags = {
        left: k.has('KeyA') || (!twoPlayer && k.has('ArrowLeft')) || touch.left,
        right: k.has('KeyD') || (!twoPlayer && k.has('ArrowRight')) || touch.right,
        jump: k.has('KeyW') || (!twoPlayer && k.has('ArrowUp')) || touch.jump,
        kick:
          k.has('Space') ||
          k.has('KeyF') ||
          k.has('KeyK') ||
          (!twoPlayer && k.has('Enter')) ||
          touch.kick,
        power:
          k.has('ShiftLeft') ||
          k.has('KeyQ') ||
          k.has('KeyL') ||
          touch.power,
        slide:
          k.has('KeyS') ||
          k.has('KeyE') ||
          k.has('KeyT') ||
          (!twoPlayer && k.has('ArrowDown')) ||
          touch.slide,
      };

      if (twoPlayer) {
        const p2: InputFlags = {
          left: k.has('ArrowLeft'),
          right: k.has('ArrowRight'),
          jump: k.has('ArrowUp'),
          kick: k.has('Enter') || k.has('Slash') || k.has('Numpad0'),
          power: k.has('ShiftRight') || k.has('Period') || k.has('Numpad1'),
          slide: k.has('ArrowDown'),
        };
        return [p1, p2];
      }

      // Smart, fun AI opponent (scales with team skill & difficulty)
      const diff = diffRef.current;
      const skill = sim.p2.team.skill;
      const smartness =
        modeRef.current === 'tournament'
          ? 0.45 + skill * 0.1
          : diff === 'easy'
            ? 0.42
            : diff === 'hard'
              ? 0.92
              : 0.68;

      const ball = sim.ball;
      const me = sim.p2;
      const opp = sim.p1;
      const ai: InputFlags = {
        left: false,
        right: false,
        jump: false,
        kick: false,
        power: false,
        slide: false,
      };

      const targetX =
        ball.x > W * 0.15
          ? ball.x + (ball.vx > 0 ? 18 : 28)
          : W * 0.66;

      if (targetX < me.x - 18) ai.left = true;
      else if (targetX > me.x + 18) ai.right = true;

      // Stay back if ball flies past toward right goal
      if (ball.x > me.x + 20 && ball.x < W - 40) {
        ai.right = true;
        ai.left = false;
      }

      const distBall = Math.hypot(ball.x - me.x, ball.y - (me.y - 52));
      const distOpp = Math.abs(opp.x - me.x);

      // Jump to head high balls
      if (
        me.onGround &&
        ball.y < GROUND_Y - 95 &&
        ball.y > GROUND_Y - 260 &&
        Math.abs(ball.x - me.x) < 78 &&
        Math.random() < 0.12 * smartness
      ) {
        ai.jump = true;
      }

      // Kick or Power Shot when ball is in striking zone in front of AI
      if (distBall < 86 && ball.x <= me.x + 24) {
        if (me.powerCd <= 0 && ball.x < W * 0.72 && Math.random() < 0.08 * smartness) {
          ai.power = true;
        } else if (Math.random() < 0.25 * smartness) {
          ai.kick = true;
        }
      }

      // Occasional slide tackle if player is close with ball
      if (
        me.slideCd <= 0 &&
        me.onGround &&
        opp.stunTimer <= 0 &&
        distOpp < 145 &&
        opp.x < me.x &&
        ball.x < me.x &&
        Math.abs(ball.x - opp.x) < 90 &&
        Math.random() < 0.015 * smartness
      ) {
        ai.slide = true;
      }

      return [p1, ai];
    };

    const stepPlayer = (p: PlayerEntity, inp: InputFlags, dt: number, minX: number, maxX: number) => {
      if (p.powerCd > 0) p.powerCd = Math.max(0, p.powerCd - dt);
      if (p.slideCd > 0) p.slideCd = Math.max(0, p.slideCd - dt);
      if (p.kickTimer > 0) p.kickTimer = Math.max(0, p.kickTimer - dt);
      if (p.hurtFlash > 0) p.hurtFlash = Math.max(0, p.hurtFlash - dt);

      if (p.stunTimer > 0) {
        p.stunTimer = Math.max(0, p.stunTimer - dt);
        p.vx *= 0.88;
        p.slideTimer = 0;
      } else if (p.slideTimer > 0) {
        p.slideTimer = Math.max(0, p.slideTimer - dt);
        p.vx *= 0.96;
        // Grass dust while sliding
        if (Math.random() < 0.5) {
          spawnParticles(p.x - p.facing * 18, GROUND_Y - 4, 1, '#a3e635', 110);
        }
      } else {
        const moveSpeed = 350;
        let dir = 0;
        if (inp.left) dir -= 1;
        if (inp.right) dir += 1;
        if (dir !== 0) {
          p.vx = dir * moveSpeed;
        } else {
          p.vx *= 0.72;
          if (Math.abs(p.vx) < 4) p.vx = 0;
        }

        // Jump
        if (inp.jump && p.onGround) {
          p.vy = -660;
          p.onGround = false;
        }

        // Slide Tackle!
        if (inp.slide && p.onGround && p.slideCd <= 0) {
          p.slideTimer = 0.42;
          p.slideCd = 2.6;
          p.vx = p.facing * 590;
          spawnParticles(p.x, GROUND_Y - 6, 8, '#84cc16', 180);
          if (soundRef.current) playHeadBounce();
        }

        // Power Shot!
        if (inp.power && p.powerCd <= 0 && p.kickTimer <= 0) {
          p.kickTimer = 0.24;
          p.kickPower = true;
          p.powerCd = 4.2;
        } else if (inp.kick && p.kickTimer <= 0) {
          p.kickTimer = 0.19;
          p.kickPower = false;
        }
      }

      p.x += p.vx * dt;
      p.vy += GRAVITY * dt;
      p.y += p.vy * dt;

      if (p.y >= GROUND_Y) {
        p.y = GROUND_Y;
        p.vy = 0;
        p.onGround = true;
      }

      if (p.x < minX) {
        p.x = minX;
        p.vx = Math.max(0, p.vx);
      }
      if (p.x > maxX) {
        p.x = maxX;
        p.vx = Math.min(0, p.vx);
      }
    };

    const collideBallWithPlayer = (p: PlayerEntity, ball: BallEntity, s: typeof simRef.current) => {
      // 1) Head circle collision
      const headCx = p.x;
      const headCy = p.y - 60;
      const dxH = ball.x - headCx;
      const dyH = ball.y - headCy;
      const distH = Math.hypot(dxH, dyH);
      const minH = HEAD_RADIUS + BALL_RADIUS;

      if (distH < minH && distH > 0.001) {
        const nx = dxH / distH;
        const ny = dyH / distH;
        ball.x = headCx + nx * (minH + 1);
        ball.y = headCy + ny * (minH + 1);

        const bounceSpd = Math.max(360, Math.hypot(ball.vx, ball.vy) * 0.92);
        ball.vx = nx * bounceSpd + p.vx * 0.55;
        ball.vy = ny * bounceSpd + p.vy * 0.45 - 60;
        ball.spin = (Math.random() - 0.5) * 14;
        if (soundRef.current) playHeadBounce();
        spawnParticles(ball.x - nx * BALL_RADIUS, ball.y - ny * BALL_RADIUS, 4, '#ffffff', 120);
      }

      // 2) Body torso capsule/circle collision
      const bodyCx = p.x;
      const bodyCy = p.y - 24;
      const dxB = ball.x - bodyCx;
      const dyB = ball.y - bodyCy;
      const distB = Math.hypot(dxB, dyB);
      const minB = 22 + BALL_RADIUS;
      if (distB < minB && distB > 0.001) {
        const nx = dxB / distB;
        const ny = dyB / distB;
        ball.x = bodyCx + nx * (minB + 1);
        ball.y = bodyCy + ny * (minB + 1);
        ball.vx = nx * 280 + p.vx * 0.6;
        ball.vy = Math.min(-120, ny * 260);
      }

      // 3) Active kick / Power Shot hit box!
      if (p.kickTimer > 0.04 && p.stunTimer <= 0) {
        const footX = p.x + p.facing * 38;
        const footY = p.y - 24;
        const distF = Math.hypot(ball.x - footX, ball.y - footY);
        if (distF < 52) {
          if (p.kickPower) {
            ball.vx = p.facing * 980;
            ball.vy = -270 - (ball.y < p.y - 40 ? 110 : 0);
            ball.powerTimer = 0.85;
            ball.spin = p.facing * 26;
            s.shake = 12;
            spawnParticles(ball.x, ball.y, 18, '#f59e0b', 380);
            spawnParticles(ball.x, ball.y, 12, '#fef08a', 260);
            if (soundRef.current) playHeadKick(true);
          } else {
            ball.vx = p.facing * 590 + p.vx * 0.2;
            ball.vy = -380;
            ball.spin = p.facing * 14;
            s.shake = 4;
            spawnParticles(ball.x, ball.y, 7, '#f8fafc', 180);
            if (soundRef.current) playHeadKick(false);
          }
          p.kickTimer = 0.02; // single contact per kick
        }
      }

      // 4) Slide tackle ball touch
      if (p.slideTimer > 0) {
        const slideFootX = p.x + p.facing * 34;
        const slideFootY = GROUND_Y - 12;
        const distS = Math.hypot(ball.x - slideFootX, ball.y - slideFootY);
        if (distS < 44) {
          ball.vx = p.facing * 520;
          ball.vy = -260;
          if (soundRef.current) playHeadBounce();
        }
      }
    };

    const drawBackground = (s: typeof simRef.current) => {
      // Bright daytime stadium sky
      const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      sky.addColorStop(0, '#0284c7');
      sky.addColorStop(0.55, '#38bdf8');
      sky.addColorStop(1, '#bae6fd');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, GROUND_Y);

      // Sun with subtle warm halo
      const sunGrad = ctx.createRadialGradient(780, 92, 12, 780, 92, 115);
      sunGrad.addColorStop(0, '#fef9c3');
      sunGrad.addColorStop(0.35, 'rgba(254, 240, 138, 0.55)');
      sunGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(780, 92, 115, 0, Math.PI * 2);
      ctx.fill();

      // Drifting clouds
      ctx.fillStyle = 'rgba(255,255,255,0.82)';
      const drawCloud = (cx: number, cy: number, sc: number) => {
        const rx = ((cx + s.cloudX) % (W + 240)) - 120;
        ctx.beginPath();
        ctx.arc(rx, cy, 24 * sc, 0, Math.PI * 2);
        ctx.arc(rx + 26 * sc, cy - 10 * sc, 30 * sc, 0, Math.PI * 2);
        ctx.arc(rx + 56 * sc, cy, 22 * sc, 0, Math.PI * 2);
        ctx.fill();
      };
      drawCloud(120, 96, 1.0);
      drawCloud(480, 74, 0.85);
      drawCloud(820, 128, 1.15);

      // Stadium floodlight towers
      for (const tx of [125, W - 125]) {
        ctx.fillStyle = '#334155';
        ctx.fillRect(tx - 6, 120, 12, 190);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(tx - 28, 102, 56, 26);
        ctx.fillStyle = '#fef9c3';
        for (let i = -2; i <= 2; i++) {
          ctx.fillRect(tx + i * 10 - 3, 108, 6, 6);
          ctx.fillRect(tx + i * 10 - 3, 117, 6, 6);
        }
      }

      // Grandstand tier
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 275, W, 193);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 275, W, 18);

      // Animated cheering crowd silhouettes
      const shirtColors = ['#ef4444', '#f59e0b', '#38bdf8', '#22c55e', '#f8fafc', '#a855f7', '#eab308'];
      const rows = [
        { y: 312, step: 22 },
        { y: 344, step: 24 },
        { y: 378, step: 26 },
        { y: 414, step: 28 },
      ];
      const excite = s.goalPause > 0 ? 11 : 2.5;
      rows.forEach((row, rIdx) => {
        for (let x = 10; x < W; x += row.step) {
          const id = (x * 7 + rIdx * 31) % 97;
          const bob = Math.sin(s.crowdPhase * (s.goalPause > 0 ? 14 : 3.2) + id) * excite;
          const color = shirtColors[id % shirtColors.length];
          ctx.fillStyle = color;
          ctx.fillRect(x - 6, row.y + bob, 12, 20);
          ctx.fillStyle = '#e5b89b';
          ctx.beginPath();
          ctx.arc(x, row.y - 5 + bob, 5.5, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // Advertising boards
      const boardGrad = ctx.createLinearGradient(0, GROUND_Y - 34, 0, GROUND_Y);
      boardGrad.addColorStop(0, '#0f172a');
      boardGrad.addColorStop(1, '#1e293b');
      ctx.fillStyle = boardGrad;
      ctx.fillRect(0, GROUND_Y - 34, W, 34);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y - 34);
      ctx.lineTo(W, GROUND_Y - 34);
      ctx.stroke();

      // Lush striped pitch
      const stripeW = W / 12;
      for (let i = 0; i < 12; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#16a34a' : '#15803d';
        ctx.fillRect(i * stripeW, GROUND_Y, stripeW + 1, H - GROUND_Y);
      }

      // Crisp white turf line + center spot
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, GROUND_Y, W, 5);
      ctx.beginPath();
      ctx.arc(W / 2, GROUND_Y + 26, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(W / 2 - 2, GROUND_Y, 4, H - GROUND_Y);

      // Subtle grass rim
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(0, GROUND_Y - 2, W, 4);
    };

    const drawGoals = (s: typeof simRef.current) => {
      const drawSingleGoal = (isLeft: boolean) => {
        const x0 = isLeft ? 0 : W - GOAL_WIDTH;
        const postX = isLeft ? GOAL_WIDTH : W - GOAL_WIDTH;
        const wobble = (isLeft ? s.netShakeL : s.netShakeR) * 10;

        // Back netting glow
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        ctx.fillRect(x0, CROSSBAR_Y, GOAL_WIDTH, GOAL_HEIGHT);

        // Netting mesh
        ctx.strokeStyle = 'rgba(241,245,249,0.68)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let gx = 0; gx <= GOAL_WIDTH; gx += 12) {
          ctx.moveTo(x0 + gx, CROSSBAR_Y);
          ctx.quadraticCurveTo(
            x0 + gx + (isLeft ? -wobble : wobble),
            CROSSBAR_Y + GOAL_HEIGHT / 2,
            x0 + gx,
            GROUND_Y
          );
        }
        for (let gy = CROSSBAR_Y; gy <= GROUND_Y; gy += 14) {
          ctx.moveTo(x0, gy);
          ctx.lineTo(x0 + GOAL_WIDTH, gy);
        }
        ctx.stroke();

        // Crossbar & front post
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(x0, CROSSBAR_Y - 7, GOAL_WIDTH + (isLeft ? 5 : -5), 9);
        ctx.fillRect(postX - 5, CROSSBAR_Y - 7, 10, GOAL_HEIGHT + 9);

        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(postX - 5, CROSSBAR_Y - 7, 10, GOAL_HEIGHT + 9);
      };

      drawSingleGoal(true);
      drawSingleGoal(false);
    };

    const drawPlayer = (p: PlayerEntity, time: number) => {
      // Ground shadow
      const groundDist = Math.max(0, GROUND_Y - p.y);
      const shadowScale = Math.max(0.35, 1 - groundDist / 320);
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(p.x, GROUND_Y + 6, 30 * shadowScale, 8 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(p.x, p.y);

      // Slide tackle horizontal lean!
      if (p.slideTimer > 0) {
        ctx.translate(0, -14);
        ctx.rotate(-p.facing * 1.15);
      } else if (p.stunTimer > 0) {
        // Woozy swaying when stunned
        ctx.rotate(Math.sin(time * 16) * 0.16);
      }

      // Boot & swinging leg
      const kickSwing =
        p.kickTimer > 0
          ? -p.facing * (p.kickPower ? 1.25 : 0.95)
          : p.slideTimer > 0
            ? -p.facing * 0.5
            : Math.sin(p.x * 0.09) * (Math.abs(p.vx) > 20 ? 0.35 : 0);

      ctx.save();
      ctx.translate(p.facing * 5, -20);
      ctx.rotate(kickSwing);
      // Leg
      ctx.fillStyle = p.team.shorts;
      ctx.fillRect(-7, 0, 14, 15);
      ctx.fillStyle = p.team.skin;
      ctx.fillRect(-5, 12, 10, 10);
      // Boot
      ctx.fillStyle = p.kickPower && p.kickTimer > 0 ? '#f59e0b' : '#111827';
      ctx.beginPath();
      ctx.roundRect(-6 + (p.facing > 0 ? 0 : -10), 18, 22, 11, 5);
      ctx.fill();
      ctx.restore();

      // Jersey torso
      ctx.fillStyle = p.team.jersey;
      ctx.beginPath();
      ctx.roundRect(-18, -42, 36, 28, 8);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Stripe accent
      ctx.fillStyle = p.team.jerseyAlt;
      ctx.fillRect(-6, -41, 12, 26);

      // Big expressive cartoon head!
      ctx.save();
      ctx.translate(0, -64);

      // Head shadow / skin base
      ctx.fillStyle = p.hurtFlash > 0 ? '#fca5a5' : p.team.skin;
      ctx.beginPath();
      ctx.arc(0, 0, HEAD_RADIUS, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Hair styles
      ctx.fillStyle = p.team.hair;
      if (p.team.hairStyle === 'spiky') {
        ctx.beginPath();
        ctx.moveTo(-24, -10);
        ctx.lineTo(-16, -32);
        ctx.lineTo(-4, -22);
        ctx.lineTo(4, -36);
        ctx.lineTo(14, -22);
        ctx.lineTo(24, -28);
        ctx.lineTo(22, -8);
        ctx.closePath();
        ctx.fill();
      } else if (p.team.hairStyle === 'curly') {
        for (let i = -3; i <= 3; i++) {
          ctx.beginPath();
          ctx.arc(i * 7, -21 + Math.abs(i) * 2.5, 9, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (p.team.hairStyle === 'mohawk') {
        ctx.beginPath();
        ctx.roundRect(-8, -38, 16, 22, 6);
        ctx.fill();
      } else if (p.team.hairStyle === 'bandana') {
        ctx.beginPath();
        ctx.arc(0, -3, HEAD_RADIUS, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = p.team.jersey;
        ctx.fillRect(-HEAD_RADIUS, -14, HEAD_RADIUS * 2, 7);
      } else {
        // fade
        ctx.beginPath();
        ctx.arc(0, -6, HEAD_RADIUS - 1, Math.PI * 1.05, Math.PI * 1.95);
        ctx.fill();
      }

      // Face orientation
      const fx = p.facing * 9;
      if (p.stunTimer > 0) {
        // Dizzy X eyes!
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 2.6;
        for (const ox of [-6, 6]) {
          ctx.beginPath();
          ctx.moveTo(fx + ox - 3.5, -5);
          ctx.lineTo(fx + ox + 3.5, 2);
          ctx.moveTo(fx + ox + 3.5, -5);
          ctx.lineTo(fx + ox - 3.5, 2);
          ctx.stroke();
        }
        // Wavy mouth
        ctx.beginPath();
        ctx.arc(fx, 13, 6, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        // Crisp cartoon eyes
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(fx - 5, -2, 6, 0, Math.PI * 2);
        ctx.arc(fx + 7, -2, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(fx - 3 + p.facing * 1.5, -2, 3, 0, Math.PI * 2);
        ctx.arc(fx + 9 + p.facing * 1.5, -2, 3, 0, Math.PI * 2);
        ctx.fill();

        // Determined eyebrows
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(fx - 10, -10);
        ctx.lineTo(fx - 1, -8);
        ctx.moveTo(fx + 3, -8);
        ctx.lineTo(fx + 12, -10);
        ctx.stroke();

        // Mouth
        ctx.beginPath();
        ctx.arc(fx + 1, 10, p.kickTimer > 0 ? 5.5 : 4, 0, Math.PI);
        ctx.stroke();
      }

      // Dizzy orbiting golden stars above head when stunned!
      if (p.stunTimer > 0) {
        for (let i = 0; i < 3; i++) {
          const ang = time * 6.5 + (i * Math.PI * 2) / 3;
          const sx = Math.cos(ang) * 28;
          const sy = -36 + Math.sin(ang) * 8;
          ctx.fillStyle = '#facc15';
          ctx.strokeStyle = '#b45309';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(sx, sy, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      ctx.restore();

      // Power ready glow ring behind boot
      if (p.powerCd <= 0 && p.stunTimer <= 0) {
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p.facing * 10, -14, 15, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    };

    const drawBall = (ball: BallEntity) => {
      // Ground shadow
      const dist = Math.max(0, GROUND_Y - ball.y);
      const sc = Math.max(0.28, 1 - dist / 420);
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.ellipse(ball.x, GROUND_Y + 6, BALL_RADIUS * 1.15 * sc, 6 * sc, 0, 0, Math.PI * 2);
      ctx.fill();

      // Fiery trail during power shot!
      if (ball.powerTimer > 0) {
        const trailGrad = ctx.createRadialGradient(ball.x, ball.y, 4, ball.x, ball.y, BALL_RADIUS * 2.5);
        trailGrad.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
        trailGrad.addColorStop(0.5, 'rgba(249, 115, 22, 0.72)');
        trailGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = trailGrad;
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, BALL_RADIUS * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.save();
      ctx.translate(ball.x, ball.y);
      ctx.rotate(ball.angle);

      // Classic soccer ball
      ctx.fillStyle = ball.powerTimer > 0 ? '#fef08a' : '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, BALL_RADIUS, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Pentagon panels
      ctx.fillStyle = ball.powerTimer > 0 ? '#ea580c' : '#0f172a';
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
        const px = Math.cos(a) * 7.5;
        const py = Math.sin(a) * 7.5;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();

      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 16, Math.sin(a) * 16, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.033, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const s = simRef.current;

      s.crowdPhase += dt;
      s.cloudX += dt * 14;
      s.shake = Math.max(0, s.shake - dt * 28);
      s.netShakeL = Math.max(0, s.netShakeL - dt * 3.5);
      s.netShakeR = Math.max(0, s.netShakeR - dt * 3.5);

      if (s.active && !s.ended) {
        if (s.goalPause > 0) {
          s.goalPause -= dt;
          if (s.goalPause <= 0) {
            if (s.goldenGoal) {
              s.ended = true;
              setHudMatchOver({
                scoreA: s.score[0],
                scoreB: s.score[1],
                winner: s.score[0] >= s.score[1] ? 'p1' : 'p2',
              });
            } else {
              // Reset kickoff
              s.p1.x = 240;
              s.p1.y = GROUND_Y;
              s.p1.vx = 0;
              s.p1.vy = 0;
              s.p1.stunTimer = 0;
              s.p1.slideTimer = 0;
              s.p2.x = W - 240;
              s.p2.y = GROUND_Y;
              s.p2.vx = 0;
              s.p2.vy = 0;
              s.p2.stunTimer = 0;
              s.p2.slideTimer = 0;
              s.ball = createBall();
              s.goalScorer = null;
              if (soundRef.current) playWhistleSound();
            }
          }
        } else {
          // Match timer
          if (!s.goldenGoal) {
            s.timeLeft = Math.max(0, s.timeLeft - dt);
            if (s.timeLeft <= 0) {
              if (s.score[0] !== s.score[1]) {
                s.ended = true;
                if (soundRef.current) playWhistleSound();
                setHudMatchOver({
                  scoreA: s.score[0],
                  scoreB: s.score[1],
                  winner: s.score[0] > s.score[1] ? 'p1' : 'p2',
                });
              } else {
                s.goldenGoal = true;
                if (soundRef.current) playWhistleSound();
              }
            }
          }

          const [inp1, inp2] = readInputs(s);
          stepPlayer(s.p1, inp1, dt, GOAL_WIDTH + 22, W - GOAL_WIDTH - 22);
          stepPlayer(s.p2, inp2, dt, GOAL_WIDTH + 22, W - GOAL_WIDTH - 22);

          // Player-vs-Player collision + Slide Tackle STUN!
          const dxP = s.p2.x - s.p1.x;
          const dyP = Math.abs(s.p2.y - s.p1.y);
          if (Math.abs(dxP) < 52 && dyP < 70) {
            if (s.p1.slideTimer > 0 && s.p2.stunTimer <= 0 && s.p2.slideTimer <= 0) {
              s.p2.stunTimer = 2.25;
              s.p2.hurtFlash = 0.25;
              s.p2.vx = 380;
              s.p2.vy = -340;
              s.p2.onGround = false;
              s.shake = 9;
              spawnParticles(s.p2.x, s.p2.y - 50, 14, '#facc15', 260);
              if (soundRef.current) playSlideStunSound();
            } else if (s.p2.slideTimer > 0 && s.p1.stunTimer <= 0 && s.p1.slideTimer <= 0) {
              s.p1.stunTimer = 2.25;
              s.p1.hurtFlash = 0.25;
              s.p1.vx = -380;
              s.p1.vy = -340;
              s.p1.onGround = false;
              s.shake = 9;
              spawnParticles(s.p1.x, s.p1.y - 50, 14, '#facc15', 260);
              if (soundRef.current) playSlideStunSound();
            } else {
              // Gentle body separation
              const overlap = (52 - Math.abs(dxP)) * 0.5;
              const sign = dxP >= 0 ? 1 : -1;
              s.p1.x = Math.max(GOAL_WIDTH + 22, s.p1.x - sign * overlap);
              s.p2.x = Math.min(W - GOAL_WIDTH - 22, s.p2.x + sign * overlap);
            }
          }

          // Ball physics (track previous position so goals only trigger from front BELOW crossbar!)
          const b = s.ball;
          const prevX = b.x;
          const prevY = b.y;
          if (b.powerTimer > 0) {
            b.powerTimer = Math.max(0, b.powerTimer - dt);
            spawnParticles(b.x, b.y, 1, Math.random() > 0.4 ? '#f97316' : '#fef08a', 90);
          }

          b.vy += 980 * dt;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          b.angle += b.spin * dt;
          b.vx *= 0.996;

          // Ground bounce
          if (b.y + BALL_RADIUS >= GROUND_Y) {
            b.y = GROUND_Y - BALL_RADIUS;
            if (Math.abs(b.vy) > 95) {
              b.vy = -b.vy * 0.78;
              b.spin = b.vx * 0.04;
              if (soundRef.current && Math.abs(b.vy) > 190) playHeadBounce();
            } else {
              b.vy = 0;
              b.vx *= 0.95;
            }
          }

          // Ceiling bounce
          if (b.y - BALL_RADIUS < 12) {
            b.y = 12 + BALL_RADIUS;
            b.vy = Math.abs(b.vy) * 0.75;
          }

          // Solid goal roofs! If ball comes from ABOVE the crossbar, ALWAYS bounce up & BACK into play!
          const roofLeft = b.x - BALL_RADIUS < GOAL_WIDTH + 4;
          const roofRight = b.x + BALL_RADIUS > W - GOAL_WIDTH - 4;
          if (roofLeft && prevY + BALL_RADIUS <= CROSSBAR_Y + 6 && b.y + BALL_RADIUS >= CROSSBAR_Y - 4) {
            b.y = CROSSBAR_Y - BALL_RADIUS - 4;
            b.vy = -Math.max(210, Math.abs(b.vy) * 0.78);
            b.vx = Math.max(220, Math.abs(b.vx) * 0.85);
            s.shake = 5;
            if (soundRef.current) playCrossbarClang();
          } else if (roofRight && prevY + BALL_RADIUS <= CROSSBAR_Y + 6 && b.y + BALL_RADIUS >= CROSSBAR_Y - 4) {
            b.y = CROSSBAR_Y - BALL_RADIUS - 4;
            b.vy = -Math.max(210, Math.abs(b.vy) * 0.78);
            b.vx = -Math.max(220, Math.abs(b.vx) * 0.85);
            s.shake = 5;
            if (soundRef.current) playCrossbarClang();
          }

          // Side walls above goal always bounce back toward center of pitch
          if (b.x - BALL_RADIUS < 0 && b.y <= CROSSBAR_Y + 6) {
            b.x = BALL_RADIUS;
            b.vx = Math.max(180, Math.abs(b.vx) * 0.84);
          }
          if (b.x + BALL_RADIUS > W && b.y <= CROSSBAR_Y + 6) {
            b.x = W - BALL_RADIUS;
            b.vx = -Math.max(180, Math.abs(b.vx) * 0.84);
          }

          // Front crossbar corner collisions
          const hitCrossbar = (cx: number, cy: number, pushDir: 1 | -1) => {
            const dx = b.x - cx;
            const dy = b.y - cy;
            const dist = Math.hypot(dx, dy);
            if (dist < BALL_RADIUS + 10 && dist > 0.001) {
              const nx = dx / dist;
              const ny = dy / dist;
              b.x = cx + nx * (BALL_RADIUS + 11);
              b.y = cy + ny * (BALL_RADIUS + 11);
              const spd = Math.max(340, Math.hypot(b.vx, b.vy) * 0.88);
              b.vx = nx * spd + pushDir * 60;
              b.vy = ny * spd;
              s.shake = 7;
              if (soundRef.current) playCrossbarClang();
            }
          };
          hitCrossbar(GOAL_WIDTH, CROSSBAR_Y, 1);
          hitCrossbar(W - GOAL_WIDTH, CROSSBAR_Y, -1);

          // Collide with both players
          collideBallWithPlayer(s.p1, b, s);
          collideBallWithPlayer(s.p2, b, s);

          // STRICT GOAL CHECK: ball must enter from the front BELOW the crossbar!
          const belowBar = b.y - BALL_RADIUS * 0.25 >= CROSSBAR_Y + 4 && prevY >= CROSSBAR_Y - 2;
          if (belowBar) {
            if (b.x < GOAL_WIDTH - 4 && prevX >= GOAL_WIDTH - 16) {
              s.score[1] += 1;
              s.goalPause = 1.65;
              s.goalScorer = 1;
              s.netShakeL = 1;
              s.shake = 12;
              spawnParticles(GOAL_WIDTH, b.y, 28, '#facc15', 380);
              spawnParticles(GOAL_WIDTH, b.y, 20, '#38bdf8', 320);
              if (soundRef.current) playGoalCheer();
            } else if (b.x > W - GOAL_WIDTH + 4 && prevX <= W - GOAL_WIDTH + 16) {
              s.score[0] += 1;
              s.goalPause = 1.65;
              s.goalScorer = 0;
              s.netShakeR = 1;
              s.shake = 12;
              spawnParticles(W - GOAL_WIDTH, b.y, 28, '#facc15', 380);
              spawnParticles(W - GOAL_WIDTH, b.y, 20, '#22c55e', 320);
              if (soundRef.current) playGoalCheer();
            }
          } else {
            // Never allow a ball above the crossbar to linger behind the goal line
            if (b.x < GOAL_WIDTH && b.y < CROSSBAR_Y + 4) {
              b.vx = Math.max(160, Math.abs(b.vx));
              b.vy = Math.min(b.vy, -120);
            } else if (b.x > W - GOAL_WIDTH && b.y < CROSSBAR_Y + 4) {
              b.vx = -Math.max(160, Math.abs(b.vx));
              b.vy = Math.min(b.vy, -120);
            }
          }
        }
      }

      // Update particles
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.life -= dt;
        if (pt.life <= 0) {
          s.particles.splice(i, 1);
          continue;
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 480 * dt;
      }

      // Sync React HUD at ~10Hz to keep canvas silky 60fps
      if (now - s.lastHudSync > 100) {
        s.lastHudSync = now;
        setHudScore([s.score[0], s.score[1]]);
        setHudTime(Math.ceil(s.timeLeft));
        setHudGolden(s.goldenGoal);
        setHudPowerReady([
          Math.max(0, Math.min(1, 1 - s.p1.powerCd / 4.2)),
          Math.max(0, Math.min(1, 1 - s.p2.powerCd / 4.2)),
        ]);
        setHudSlideReady([
          Math.max(0, Math.min(1, 1 - s.p1.slideCd / 2.6)),
          Math.max(0, Math.min(1, 1 - s.p2.slideCd / 2.6)),
        ]);
      }

      // RENDER
      ctx.save();
      if (s.shake > 0.2) {
        ctx.translate(
          (Math.random() - 0.5) * s.shake,
          (Math.random() - 0.5) * s.shake
        );
      }

      drawBackground(s);
      drawPlayer(s.p1, now / 1000);
      drawPlayer(s.p2, now / 1000);
      drawBall(s.ball);
      drawGoals(s);

      // Particles
      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // GOAL Banner overlay
      if (s.goalPause > 0 && s.goalScorer !== null) {
        const team = s.goalScorer === 0 ? s.p1.team : s.p2.team;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.58)';
        ctx.fillRect(0, 175, W, 118);
        ctx.fillStyle = '#facc15';
        ctx.font = '900 58px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(isAr ? 'هدف!!' : 'GOAL!!', W / 2, 238);
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 22px sans-serif';
        ctx.fillText(
          `${team.flag} ${isAr ? team.nameAr : team.nameEn}`,
          W / 2,
          274
        );
      }

      ctx.restore();

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [screen, isAr]);

  const setTouchFlag = (key: keyof InputFlags, value: boolean) => {
    touchP1Ref.current[key] = value;
  };

  // SCREEN 1: MENU
  if (screen === 'menu') {
    const teamA = HEAD_TEAMS.find((t) => t.id === p1TeamId) ?? HEAD_TEAMS[0];
    const teamB = HEAD_TEAMS.find((t) => t.id === p2TeamId) ?? HEAD_TEAMS[1];

    return (
      <div className="min-h-screen bg-[#F6F7F9] text-slate-900 dark:bg-[#0C0F14] dark:text-[#F1F5F9]">
        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between border-b border-slate-200 pb-5 dark:border-white/10">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
            >
              <BackArrow className="h-4 w-4" />
              <span>{isAr ? 'الرئيسية' : 'Home'}</span>
            </button>
            <h1 className="font-display text-xl font-extrabold sm:text-2xl">
              {isAr ? 'كرة الرأس 1v1' : 'Head Soccer 1v1'}
            </h1>
            <button
              type="button"
              onClick={onToggleSound}
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-[#151921] dark:text-slate-200 cursor-pointer"
              aria-label="Toggle sound"
            >
              {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left: Mode & Controls */}
            <div className="space-y-5 lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-white/10 dark:bg-[#151921]">
                <img
                  src="/src/assets/images/main_head_soccer_1798641405904.jpg"
                  alt={isAr ? 'كرة الرأس 1v1' : 'Head Soccer 1v1'}
                  className="aspect-[16/9] w-full object-cover"
                />
                <div className="p-5">
                  <div className="flex items-center gap-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Trophy className="h-3.5 w-3.5 text-amber-500" />
                      {isAr ? `البطولات: ${stats.trophies}` : `Trophies: ${stats.trophies}`}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Swords className="h-3.5 w-3.5 text-emerald-500" />
                      {isAr ? `الانتصارات: ${stats.wins}` : `Wins: ${stats.wins}`}
                    </span>
                  </div>

                  <p className="mt-4 text-sm font-bold text-slate-900 dark:text-white">
                    {isAr ? 'اختر نمط اللعب' : 'Select Mode'}
                  </p>
                  <div className="mt-2.5 grid grid-cols-3 gap-2">
                    {[
                      { id: 'tournament' as GameMode, icon: Trophy, ar: 'بطولة 16', en: 'Cup (16)' },
                      { id: 'ai' as GameMode, icon: Zap, ar: 'ضد AI', en: 'vs AI' },
                      { id: '2p' as GameMode, icon: Users, ar: 'لاعبان 2P', en: '2 Players' },
                    ].map((opt) => {
                      const Icon = opt.icon;
                      const active = mode === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setMode(opt.id)}
                          className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border px-2 py-3 text-xs font-bold transition-colors cursor-pointer ${
                            active
                              ? 'border-amber-500 bg-amber-500 text-slate-950'
                              : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-white/10 dark:bg-[#0C0F14] dark:text-slate-300'
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                          <span>{isAr ? opt.ar : opt.en}</span>
                        </button>
                      );
                    })}
                  </div>

                  {mode === 'ai' && (
                    <div className="mt-4">
                      <p className="text-xs font-bold text-slate-600 dark:text-slate-400">
                        {isAr ? 'مستوى الذكاء الاصطناعي' : 'AI Difficulty'}
                      </p>
                      <div className="mt-2 grid grid-cols-3 gap-2">
                        {(['easy', 'medium', 'hard'] as AiDifficulty[]).map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => setDifficulty(d)}
                            className={`rounded-lg py-2 text-xs font-bold cursor-pointer ${
                              difficulty === d
                                ? 'bg-slate-900 text-white dark:bg-emerald-500 dark:text-slate-950'
                                : 'bg-slate-100 text-slate-600 dark:bg-white/8 dark:text-slate-300'
                            }`}
                          >
                            {d === 'easy'
                              ? isAr ? 'سهل' : 'Easy'
                              : d === 'medium'
                                ? isAr ? 'متوسط' : 'Medium'
                                : isAr ? 'صعب' : 'Hard'}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="mt-5 rounded-xl bg-slate-50 p-3.5 text-xs text-slate-700 dark:bg-[#0C0F14] dark:text-slate-300">
                    <p className="font-bold text-slate-900 dark:text-white">
                      {isAr ? 'أزرار التحكم:' : 'Controls:'}
                    </p>
                    <p className="mt-1">
                      {isAr
                        ? 'تحرك: A / D أو ← / → · قفز: W أو ↑'
                        : 'Move: A/D or ←/→ · Jump: W or ↑'}
                    </p>
                    <p className="mt-0.5">
                      {isAr
                        ? 'تسديد عادي: Space / F · باور شوت: Shift / Q · زحلقة (تدويخ الخصم!): S / E'
                        : 'Kick: Space/F · Power Shot: Shift/Q · Slide Stun: S/E'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleStartFromMenu}
                    className="mt-5 flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white hover:bg-emerald-500 cursor-pointer"
                  >
                    <Play className="h-4 w-4" />
                    <span>
                      {mode === 'tournament'
                        ? isAr ? 'ابدأ البطولة (دور 16)' : 'Start Tournament (R16)'
                        : isAr ? 'ابدأ المباراة الآن' : 'Kick Off Match'}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* Right: All World Countries Picker with Search */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#151921] lg:col-span-7">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-display text-lg font-bold">
                    {isAr ? `اختر منتخبك (${HEAD_TEAMS.length} دولة)` : `Pick Your Country (${HEAD_TEAMS.length})`}
                  </h2>
                  <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    {teamA.flag} {isAr ? teamA.nameAr : teamA.nameEn}
                    {mode !== 'tournament' && ` VS ${teamB.flag} ${isAr ? teamB.nameAr : teamB.nameEn}`}
                  </p>
                </div>
                <div className="relative w-full sm:w-56">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={teamSearch}
                    onChange={(e) => setTeamSearch(e.target.value)}
                    placeholder={isAr ? 'ابحث عن أي دولة...' : 'Search any country...'}
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-xs focus:border-emerald-500 focus:outline-none dark:border-white/15 dark:bg-[#0C0F14] dark:text-white"
                  />
                </div>
              </div>

              <div className="mt-4 grid max-h-[340px] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-4">
                {HEAD_TEAMS.filter((t) => {
                  const q = teamSearch.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    t.nameEn.toLowerCase().includes(q) ||
                    t.nameAr.includes(q) ||
                    t.short.toLowerCase().includes(q)
                  );
                }).map((team) => {
                  const isP1 = p1TeamId === team.id;
                  const isP2 = mode !== 'tournament' && p2TeamId === team.id;
                  return (
                    <button
                      key={team.id}
                      type="button"
                      onClick={() => setP1TeamId(team.id)}
                      className={`flex flex-col items-center gap-1 rounded-xl border p-2.5 text-center transition-colors cursor-pointer ${
                        isP1
                          ? 'border-emerald-500 bg-emerald-500/12 dark:border-emerald-400'
                          : isP2
                            ? 'border-rose-500/60 bg-rose-500/8'
                            : 'border-slate-200 hover:border-slate-300 dark:border-white/8 dark:hover:border-white/20'
                      }`}
                    >
                      <span className="text-2xl">{team.flag}</span>
                      <span className="truncate w-full text-[11px] font-bold">{isAr ? team.nameAr : team.nameEn}</span>
                      <span
                        className="mt-0.5 h-1.5 w-8 rounded-full"
                        style={{ backgroundColor: team.jersey }}
                      />
                    </button>
                  );
                })}
              </div>

              {mode !== 'tournament' && (
                <div className="mt-5 border-t border-slate-200 pt-4 dark:border-white/10">
                  <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">
                    {mode === '2p'
                      ? isAr ? 'اختر منتخب اللاعب الثاني (P2)' : 'Pick Player 2 Country'
                      : isAr ? 'اختر منتخب الخصم (AI)' : 'Pick Opponent Country'}
                  </h3>
                  <div className="mt-2.5 flex max-h-[140px] flex-wrap gap-1.5 overflow-y-auto pr-1">
                    {HEAD_TEAMS.filter((t) => {
                      const q = teamSearch.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        t.nameEn.toLowerCase().includes(q) ||
                        t.nameAr.includes(q) ||
                        t.short.toLowerCase().includes(q)
                      );
                    }).map((team) => (
                      <button
                        key={`p2-${team.id}`}
                        type="button"
                        onClick={() => setP2TeamId(team.id)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                          p2TeamId === team.id
                            ? 'border-rose-500 bg-rose-500 text-white'
                            : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-white/10 dark:bg-[#0C0F14] dark:text-slate-300'
                        }`}
                      >
                        <span>{team.flag}</span>
                        <span>{team.short}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // SCREEN 2: 16-TEAM KNOCKOUT TOURNAMENT BRACKET
  if (screen === 'bracket' && tournament) {
    const myMatch = tournament.status === 'active' ? getPlayerCurrentHeadMatch(tournament) : null;
    const opp =
      myMatch && myMatch.match.teamA && myMatch.match.teamB
        ? myMatch.match.teamA.id === tournament.playerTeamId
          ? myMatch.match.teamB
          : myMatch.match.teamA
        : null;
    const myTeam = HEAD_TEAMS.find((t) => t.id === tournament.playerTeamId) ?? HEAD_TEAMS[0];

    return (
      <div className="min-h-screen bg-[#F6F7F9] text-slate-900 dark:bg-[#0C0F14] dark:text-[#F1F5F9]">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5 dark:border-white/10">
            <button
              type="button"
              onClick={() => setScreen('menu')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
            >
              <BackArrow className="h-4 w-4" />
              <span>{isAr ? 'العودة للقائمة' : 'Back to Menu'}</span>
            </button>
            <h1 className="font-display text-xl font-extrabold sm:text-2xl">
              {isAr ? 'بطولة كرة الرأس — دور 16 إلى النهائي' : 'Head Soccer Cup — R16 to Final'}
            </h1>
            <button
              type="button"
              onClick={onToggleSound}
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-700 dark:border-white/10 dark:bg-[#151921] dark:text-slate-200 cursor-pointer"
              aria-label="Toggle sound"
            >
              {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-500/40 bg-white p-6 dark:border-amber-400/30 dark:bg-[#151921]">
            <div>
              <p className="text-xs font-bold text-amber-600 dark:text-amber-400">
                {tournament.status === 'champion'
                  ? isAr ? '🏆 بطل العالم!' : '🏆 World Champion!'
                  : tournament.status === 'eliminated'
                    ? isAr
                      ? `خرجت من ${getHeadRoundLabel(tournament.currentRound, 'ar')}`
                      : `Eliminated in ${getHeadRoundLabel(tournament.currentRound, 'en')}`
                    : isAr
                      ? `الدور الحالي: ${getHeadRoundLabel(tournament.currentRound, 'ar')}`
                      : `Current Stage: ${getHeadRoundLabel(tournament.currentRound, 'en')}`}
              </p>
              <h2 className="font-display mt-1 text-2xl font-bold">
                {myTeam.flag} {isAr ? myTeam.nameAr : myTeam.nameEn}
                {opp && (
                  <>
                    <span className="mx-3 text-amber-500">VS</span>
                    {opp.flag} {isAr ? opp.nameAr : opp.nameEn}
                  </>
                )}
              </h2>
            </div>

            {tournament.status === 'active' && opp ? (
              <button
                type="button"
                onClick={handlePlayTournamentMatch}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-emerald-600 px-7 py-3 text-sm font-bold text-white hover:bg-emerald-500 cursor-pointer"
              >
                <Play className="h-4 w-4" />
                <span>{isAr ? 'العب المباراة' : 'Play Match'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setTournament(createHeadTournament(myTeam.id))}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-amber-500 px-7 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{isAr ? 'بطولة جديدة' : 'New Tournament'}</span>
              </button>
            )}
          </div>

          <div className="mt-6 overflow-x-auto pb-4">
            <div className="grid min-w-[760px] grid-cols-4 gap-4">
              {([0, 1, 2, 3] as HeadTournamentRound[]).map((roundIdx) => (
                <div key={roundIdx} className="space-y-3">
                  <p className="border-b border-slate-200 pb-2 text-center text-xs font-bold text-slate-700 dark:border-white/10 dark:text-slate-300">
                    {getHeadRoundLabel(roundIdx, lang)}
                  </p>
                  <div className="flex flex-col justify-around gap-3">
                    {tournament.rounds[roundIdx].map((m) => {
                      const isMine =
                        m.teamA?.id === tournament.playerTeamId ||
                        m.teamB?.id === tournament.playerTeamId;
                      return (
                        <div
                          key={m.id}
                          className={`rounded-xl border p-3 text-xs ${
                            isMine
                              ? 'border-amber-500 bg-amber-500/10 dark:border-amber-400'
                              : 'border-slate-200 bg-white dark:border-white/8 dark:bg-[#151921]'
                          }`}
                        >
                          {[
                            { team: m.teamA, score: m.scoreA },
                            { team: m.teamB, score: m.scoreB },
                          ].map((row, idx) => {
                            const won = row.team && m.winnerId === row.team.id;
                            return (
                              <div
                                key={idx}
                                className={`flex items-center justify-between gap-2 py-1 ${
                                  idx === 1 ? 'border-t border-slate-100 dark:border-white/6' : ''
                                } ${won ? 'font-bold text-emerald-700 dark:text-emerald-400' : 'text-slate-700 dark:text-slate-300'}`}
                              >
                                <span className="truncate">
                                  {row.team
                                    ? `${row.team.flag} ${isAr ? row.team.nameAr : row.team.nameEn}`
                                    : isAr ? 'يتحدد لاحقاً' : 'TBD'}
                                </span>
                                <span className="font-mono font-bold tabular-nums">
                                  {row.score !== null ? row.score : '–'}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // SCREEN 3: LIVE 2D CANVAS MATCH
  return (
    <div className="min-h-screen bg-[#0B111B] text-white">
      <div className="mx-auto max-w-5xl px-3 py-4 sm:px-6">
        {/* Compact Scoreboard HUD */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#141C29] px-4 py-2.5">
          <button
            type="button"
            onClick={() => {
              simRef.current.active = false;
              setScreen(mode === 'tournament' && tournament ? 'bracket' : 'menu');
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
          >
            <BackArrow className="h-4 w-4" />
            <span>{isAr ? 'خروج' : 'Exit'}</span>
          </button>

          <div className="flex items-center gap-4 sm:gap-6">
            <div className="flex items-center gap-2 text-sm font-bold">
              <span className="text-xl">{matchTeams[0].flag}</span>
              <span className="hidden sm:inline">{isAr ? matchTeams[0].nameAr : matchTeams[0].nameEn}</span>
              <span className="rounded-lg bg-black/40 px-3 py-1 font-mono text-xl font-black text-amber-400 tabular-nums">
                {hudScore[0]}
              </span>
            </div>

            <div className="text-center">
              <p className={`font-mono text-lg font-extrabold tabular-nums ${hudGolden ? 'text-amber-400' : 'text-white'}`}>
                {hudGolden ? (isAr ? 'هدف ذهبي!' : 'GOLDEN') : `${String(Math.floor(hudTime / 60))}:${String(hudTime % 60).padStart(2, '0')}`}
              </p>
              <p className="text-[10px] font-semibold text-slate-400">{matchLabel}</p>
            </div>

            <div className="flex items-center gap-2 text-sm font-bold">
              <span className="rounded-lg bg-black/40 px-3 py-1 font-mono text-xl font-black text-sky-400 tabular-nums">
                {hudScore[1]}
              </span>
              <span className="hidden sm:inline">{isAr ? matchTeams[1].nameAr : matchTeams[1].nameEn}</span>
              <span className="text-xl">{matchTeams[1].flag}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleSound}
            className="rounded-lg border border-white/10 bg-white/5 p-2 text-slate-200 hover:bg-white/10 cursor-pointer"
            aria-label="Toggle sound"
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
        </div>

        {/* Canvas Container */}
        <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-slate-900 shadow-2xl">
          <canvas
            ref={canvasRef}
            width={W}
            height={H}
            className="block aspect-[16/9] w-full"
          />

          {/* Match Over Overlay */}
          {hudMatchOver && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/75 p-6 text-center">
              <p className="text-sm font-bold text-amber-400">{matchLabel}</p>
              <h2 className="font-display mt-2 text-4xl font-black text-white">
                {hudMatchOver.winner === 'p1'
                  ? mode === '2p'
                    ? `${matchTeams[0].flag} ${isAr ? 'فاز اللاعب 1!' : 'P1 Wins!'}`
                    : isAr ? '🏆 فوز رائع!' : '🏆 Victory!'
                  : mode === '2p'
                    ? `${matchTeams[1].flag} ${isAr ? 'فاز اللاعب 2!' : 'P2 Wins!'}`
                    : isAr ? 'خسرت المباراة' : 'Defeat'}
              </h2>
              <p className="mt-2 font-mono text-3xl font-extrabold text-amber-300 tabular-nums">
                {hudMatchOver.scoreA} – {hudMatchOver.scoreB}
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleAfterMatchContinue}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-emerald-500 cursor-pointer"
                >
                  <span>
                    {mode === 'tournament'
                      ? isAr ? 'عرض جدول البطولة' : 'View Bracket'
                      : isAr ? 'العودة للقائمة' : 'Back to Menu'}
                  </span>
                </button>
                {mode !== 'tournament' && (
                  <button
                    type="button"
                    onClick={handleRematch}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-amber-500 px-6 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>{isAr ? 'إعادة المباراة' : 'Rematch'}</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Cooldown Bars + On-Screen Controls */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          {/* Move / Jump buttons */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onPointerDown={() => setTouchFlag('left', true)}
              onPointerUp={() => setTouchFlag('left', false)}
              onPointerLeave={() => setTouchFlag('left', false)}
              className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-lg font-bold active:bg-white/25 select-none cursor-pointer"
            >
              ←
            </button>
            <button
              type="button"
              onPointerDown={() => setTouchFlag('right', true)}
              onPointerUp={() => setTouchFlag('right', false)}
              onPointerLeave={() => setTouchFlag('right', false)}
              className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-lg font-bold active:bg-white/25 select-none cursor-pointer"
            >
              →
            </button>
            <button
              type="button"
              onPointerDown={() => setTouchFlag('jump', true)}
              onPointerUp={() => setTouchFlag('jump', false)}
              onPointerLeave={() => setTouchFlag('jump', false)}
              className="flex h-12 items-center justify-center rounded-xl border border-white/15 bg-white/10 px-4 text-xs font-bold active:bg-white/25 select-none cursor-pointer"
            >
              {isAr ? 'قفز (W)' : 'Jump (W)'}
            </button>
          </div>

          {/* Action buttons: Normal Kick, Power Shot, Slide Tackle */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onPointerDown={() => setTouchFlag('kick', true)}
              onPointerUp={() => setTouchFlag('kick', false)}
              onPointerLeave={() => setTouchFlag('kick', false)}
              className="flex h-12 items-center gap-1.5 rounded-xl bg-sky-600 px-4 text-xs font-bold text-white active:bg-sky-500 select-none cursor-pointer"
            >
              <span>{isAr ? 'شوت عادي (Space)' : 'Kick (Space)'}</span>
            </button>

            <button
              type="button"
              onPointerDown={() => setTouchFlag('power', true)}
              onPointerUp={() => setTouchFlag('power', false)}
              onPointerLeave={() => setTouchFlag('power', false)}
              className={`relative flex h-12 items-center gap-1.5 overflow-hidden rounded-xl px-4 text-xs font-bold select-none cursor-pointer ${
                hudPowerReady[0] >= 1
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-white/10 text-slate-300'
              }`}
            >
              <Flame className="h-4 w-4" />
              <span>{isAr ? 'باور شوت (Q)' : 'Power (Q)'}</span>
              <span
                className="absolute bottom-0 left-0 h-1 bg-amber-300"
                style={{ width: `${hudPowerReady[0] * 100}%` }}
              />
            </button>

            <button
              type="button"
              onPointerDown={() => setTouchFlag('slide', true)}
              onPointerUp={() => setTouchFlag('slide', false)}
              onPointerLeave={() => setTouchFlag('slide', false)}
              className={`relative flex h-12 items-center gap-1.5 overflow-hidden rounded-xl px-4 text-xs font-bold select-none cursor-pointer ${
                hudSlideReady[0] >= 1
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white/10 text-slate-300'
              }`}
            >
              <Zap className="h-4 w-4" />
              <span>{isAr ? 'زحلقة تدويخ (S)' : 'Slide Stun (S)'}</span>
              <span
                className="absolute bottom-0 left-0 h-1 bg-emerald-300"
                style={{ width: `${hudSlideReady[0] * 100}%` }}
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
