import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  Clock,
  Eye,
  Play,
  RotateCcw,
  Settings2,
  SkipForward,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  HUROOF_TOTAL_COUNT,
  drawBoardLetters25,
  pickLetterQuestion,
  type HuroofQuestion,
} from '../data/huroof';
import type { Language } from '../types';

type TeamId = 'A' | 'B';
type PlayMode = 'pvp' | 'ai';
type AiDifficulty = 'easy' | 'medium' | 'hard';
type ColorKey = 'emerald' | 'orange' | 'sky' | 'rose' | 'violet' | 'amber';

interface HuroofAzizGameProps {
  lang: Language;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onBack: () => void;
}

interface ColorTheme {
  key: ColorKey;
  labelAr: string;
  labelEn: string;
  hex: string;
  hexDark: string;
  swatch: string;
  badgeBg: string;
  text: string;
  ring: string;
  button: string;
}

const COLOR_THEMES: Record<ColorKey, ColorTheme> = {
  emerald: {
    key: 'emerald',
    labelAr: 'أخضر',
    labelEn: 'Green',
    hex: '#10b981',
    hexDark: '#059669',
    swatch: 'bg-emerald-500',
    badgeBg: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35',
    text: 'text-emerald-600 dark:text-emerald-400',
    ring: 'border-emerald-500',
    button: 'bg-emerald-600 hover:bg-emerald-500 text-white',
  },
  orange: {
    key: 'orange',
    labelAr: 'برتقالي',
    labelEn: 'Orange',
    hex: '#f97316',
    hexDark: '#ea580c',
    swatch: 'bg-orange-500',
    badgeBg: 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/35',
    text: 'text-orange-600 dark:text-orange-400',
    ring: 'border-orange-500',
    button: 'bg-orange-500 hover:bg-orange-400 text-white',
  },
  sky: {
    key: 'sky',
    labelAr: 'أزرق',
    labelEn: 'Blue',
    hex: '#0ea5e9',
    hexDark: '#0284c7',
    swatch: 'bg-sky-500',
    badgeBg: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/35',
    text: 'text-sky-600 dark:text-sky-400',
    ring: 'border-sky-500',
    button: 'bg-sky-600 hover:bg-sky-500 text-white',
  },
  rose: {
    key: 'rose',
    labelAr: 'وردي',
    labelEn: 'Rose',
    hex: '#f43f5e',
    hexDark: '#e11d48',
    swatch: 'bg-rose-500',
    badgeBg: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/35',
    text: 'text-rose-600 dark:text-rose-400',
    ring: 'border-rose-500',
    button: 'bg-rose-600 hover:bg-rose-500 text-white',
  },
  violet: {
    key: 'violet',
    labelAr: 'بنفسجي',
    labelEn: 'Violet',
    hex: '#8b5cf6',
    hexDark: '#7c3aed',
    swatch: 'bg-violet-500',
    badgeBg: 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/35',
    text: 'text-violet-600 dark:text-violet-400',
    ring: 'border-violet-500',
    button: 'bg-violet-600 hover:bg-violet-500 text-white',
  },
  amber: {
    key: 'amber',
    labelAr: 'ذهبي',
    labelEn: 'Amber',
    hex: '#f59e0b',
    hexDark: '#d97706',
    swatch: 'bg-amber-500',
    badgeBg: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35',
    text: 'text-amber-600 dark:text-amber-400',
    ring: 'border-amber-500',
    button: 'bg-amber-500 hover:bg-amber-400 text-slate-950',
  },
};

const COLOR_KEYS: ColorKey[] = ['emerald', 'orange', 'sky', 'rose', 'violet', 'amber'];
const AI_ANSWER_SEC = 5;
const GRID_SIZE = 5;

const AI_ACCURACY: Record<AiDifficulty, number> = {
  easy: 0.55,
  medium: 0.74,
  hard: 0.9,
};

function getHexNeighbors(index: number): number[] {
  const r = Math.floor(index / GRID_SIZE);
  const c = index % GRID_SIZE;
  const deltas =
    r % 2 === 0
      ? [
          [0, -1],
          [0, 1],
          [-1, -1],
          [-1, 0],
          [1, -1],
          [1, 0],
        ]
      : [
          [0, -1],
          [0, 1],
          [-1, 0],
          [-1, 1],
          [1, 0],
          [1, 1],
        ];
  const out: number[] = [];
  for (const [dr, dc] of deltas) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE) {
      out.push(nr * GRID_SIZE + nc);
    }
  }
  return out;
}

/**
 * BFS check whether `team` connected its two opposite edges:
 * - Team A connects col 0 <-> col 4
 * - Team B connects row 0 <-> row 4
 */
function findWinningChain(owners: Array<TeamId | null>, team: TeamId): number[] | null {
  const visited = new Set<number>();
  const parent = new Map<number, number | null>();
  const queue: number[] = [];

  for (let i = 0; i < GRID_SIZE; i++) {
    const startIdx = team === 'A' ? i * GRID_SIZE : i;
    if (owners[startIdx] === team) {
      visited.add(startIdx);
      parent.set(startIdx, null);
      queue.push(startIdx);
    }
  }

  while (queue.length > 0) {
    const curr = queue.shift()!;
    const r = Math.floor(curr / GRID_SIZE);
    const c = curr % GRID_SIZE;
    const isGoal = team === 'A' ? c === GRID_SIZE - 1 : r === GRID_SIZE - 1;
    if (isGoal) {
      const chain: number[] = [];
      let p: number | null | undefined = curr;
      while (p !== null && p !== undefined) {
        chain.push(p);
        p = parent.get(p);
      }
      return chain;
    }
    for (const next of getHexNeighbors(curr)) {
      if (!visited.has(next) && owners[next] === team) {
        visited.add(next);
        parent.set(next, curr);
        queue.push(next);
      }
    }
  }
  return null;
}

/**
 * 0-1 BFS shortest path cost for `team` to connect its edges.
 * Unclaimed = 1, Own = 0, Opponent = blocked (999).
 */
function shortestPathCost(owners: Array<TeamId | null>, team: TeamId): number {
  const dist = new Array<number>(25).fill(999);
  const dq: number[] = [];

  for (let i = 0; i < GRID_SIZE; i++) {
    const idx = team === 'A' ? i * GRID_SIZE : i;
    if (owners[idx] === team) {
      dist[idx] = 0;
      dq.unshift(idx);
    } else if (owners[idx] === null) {
      dist[idx] = 1;
      dq.push(idx);
    }
  }

  while (dq.length > 0) {
    const curr = dq.shift()!;
    const r = Math.floor(curr / GRID_SIZE);
    const c = curr % GRID_SIZE;
    if ((team === 'A' && c === GRID_SIZE - 1) || (team === 'B' && r === GRID_SIZE - 1)) {
      return dist[curr];
    }
    for (const next of getHexNeighbors(curr)) {
      const owner = owners[next];
      if (owner !== null && owner !== team) continue;
      const w = owner === team ? 0 : 1;
      if (dist[curr] + w < dist[next]) {
        dist[next] = dist[curr] + w;
        if (w === 0) dq.unshift(next);
        else dq.push(next);
      }
    }
  }
  return 999;
}

function pickAiBestCell(
  owners: Array<TeamId | null>,
  aiTeam: TeamId,
  humanTeam: TeamId
): number {
  const open = owners.map((o, i) => (o === null ? i : -1)).filter((i) => i !== -1);
  if (open.length === 0) return -1;

  let bestScore = -Infinity;
  let bestCells: number[] = [];

  for (const idx of open) {
    const simAi = [...owners];
    simAi[idx] = aiTeam;
    if (findWinningChain(simAi, aiTeam)) return idx; // Immediate win!

    const simHuman = [...owners];
    simHuman[idx] = humanTeam;
    const blocksHumanWin = findWinningChain(simHuman, humanTeam) !== null;
    if (blocksHumanWin) return idx; // Immediate block!

    const aiAfter = shortestPathCost(simAi, aiTeam);
    const humanAfter = shortestPathCost(simHuman, humanTeam);
    const r = Math.floor(idx / GRID_SIZE);
    const c = idx % GRID_SIZE;
    const centerBonus = 2.5 - (Math.abs(r - 2) + Math.abs(c - 2)) * 0.45;
    const score = (10 - aiAfter) * 2.1 + (10 - humanAfter) * 1.4 + centerBonus + Math.random() * 0.6;

    if (score > bestScore - 0.15) {
      if (score > bestScore) {
        bestScore = score;
        bestCells = [idx];
      } else {
        bestCells.push(idx);
      }
    }
  }
  return bestCells[Math.floor(Math.random() * bestCells.length)];
}

function playTone(enabled: boolean, freq: number, duration = 0.12, type: OscillatorType = 'sine', gainVal = 0.08) {
  if (!enabled) return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(gainVal, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
    window.setTimeout(() => void ctx.close(), Math.ceil(duration * 1000) + 100);
  } catch {
    // Ignore audio errors
  }
}

function hexPolygonPoints(cx: number, cy: number, radius: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 180) * (60 * i - 30);
    pts.push(`${(cx + radius * Math.cos(angle)).toFixed(1)},${(cy + radius * Math.sin(angle)).toFixed(1)}`);
  }
  return pts.join(' ');
}

export function HuroofAzizGame({ lang, soundEnabled, onToggleSound, onBack }: HuroofAzizGameProps) {
  const isAr = lang === 'ar';

  // Setup state (customizable everything!)
  const [stage, setStage] = useState<'SETUP' | 'PLAYING' | 'ROUND_END' | 'MATCH_END'>('SETUP');
  const [playMode, setPlayMode] = useState<PlayMode>('ai');
  const [humanTeam, setHumanTeam] = useState<TeamId>('A');
  const [aiDifficulty, setAiDifficulty] = useState<AiDifficulty>('medium');
  const [totalRounds, setTotalRounds] = useState<number>(3);
  const [teamAName, setTeamAName] = useState<string>(isAr ? 'الفريق الأخضر' : 'Green Team');
  const [teamBName, setTeamBName] = useState<string>(isAr ? 'الفريق البرتقالي' : 'Orange Team');
  const [teamAColor, setTeamAColor] = useState<ColorKey>('emerald');
  const [teamBColor, setTeamBColor] = useState<ColorKey>('orange');

  // Match / Round state
  const [letters, setLetters] = useState<string[]>(() => drawBoardLetters25());
  const [owners, setOwners] = useState<Array<TeamId | null>>(() => Array(25).fill(null));
  const [winChain, setWinChain] = useState<number[]>([]);
  const [roundNumber, setRoundNumber] = useState<number>(1);
  const [roundsWon, setRoundsWon] = useState<{ A: number; B: number }>({ A: 0, B: 0 });
  const [roundWinner, setRoundWinner] = useState<TeamId | null>(null);
  const [currentTurn, setCurrentTurn] = useState<TeamId>('A');
  const usedIdsRef = useRef<Set<number>>(new Set());

  // Active hex question modal state
  const [activeCell, setActiveCell] = useState<number | null>(null);
  const [activeQuestion, setActiveQuestion] = useState<HuroofQuestion | null>(null);
  const [hostRevealed, setHostRevealed] = useState<boolean>(false);
  const [aiTimeLeft, setAiTimeLeft] = useState<number>(AI_ANSWER_SEC);
  const [aiThinking, setAiThinking] = useState<boolean>(false);
  const [modalFeedback, setModalFeedback] = useState<{
    text: string;
    tone: 'success' | 'error' | 'info';
  } | null>(null);
  const [lockedInput, setLockedInput] = useState<boolean>(false);

  const aiTeam: TeamId = humanTeam === 'A' ? 'B' : 'A';
  const targetWins = Math.ceil(totalRounds / 2);

  const effectiveTeamName = useCallback(
    (team: TeamId) => {
      if (playMode === 'ai' && team === aiTeam) {
        return isAr ? 'الذكاء الاصطناعي 🤖' : 'AI Opponent 🤖';
      }
      return team === 'A'
        ? teamAName.trim() || (isAr ? 'الفريق الأول' : 'Team A')
        : teamBName.trim() || (isAr ? 'الفريق الثاني' : 'Team B');
    },
    [aiTeam, isAr, playMode, teamAName, teamBName]
  );

  const colorFor = (team: TeamId): ColorTheme => COLOR_THEMES[team === 'A' ? teamAColor : teamBColor];

  const countOwned = useMemo(() => {
    let a = 0;
    let b = 0;
    for (const o of owners) {
      if (o === 'A') a++;
      else if (o === 'B') b++;
    }
    return { A: a, B: b };
  }, [owners]);

  const startMatch = useCallback(() => {
    playTone(soundEnabled, 520, 0.14, 'triangle');
    usedIdsRef.current = new Set();
    setLetters(drawBoardLetters25());
    setOwners(Array(25).fill(null));
    setWinChain([]);
    setRoundNumber(1);
    setRoundsWon({ A: 0, B: 0 });
    setRoundWinner(null);
    setCurrentTurn('A');
    setActiveCell(null);
    setActiveQuestion(null);
    setModalFeedback(null);
    setLockedInput(false);
    setStage('PLAYING');
  }, [soundEnabled]);

  const startNextRound = useCallback(() => {
    playTone(soundEnabled, 560, 0.14, 'triangle');
    setLetters(drawBoardLetters25());
    setOwners(Array(25).fill(null));
    setWinChain([]);
    setRoundWinner(null);
    setRoundNumber((r) => r + 1);
    setCurrentTurn((prev) => (prev === 'A' ? 'B' : 'A'));
    setActiveCell(null);
    setActiveQuestion(null);
    setModalFeedback(null);
    setLockedInput(false);
    setStage('PLAYING');
  }, [soundEnabled]);

  const closeModal = useCallback(() => {
    setActiveCell(null);
    setActiveQuestion(null);
    setModalFeedback(null);
    setHostRevealed(false);
    setLockedInput(false);
    setAiThinking(false);
  }, []);

  const claimCell = useCallback(
    (cellIdx: number, team: TeamId) => {
      const nextOwners = [...owners];
      nextOwners[cellIdx] = team;
      setOwners(nextOwners);

      const chain = findWinningChain(nextOwners, team);
      if (chain) {
        setWinChain(chain);
        setRoundWinner(team);
        playTone(soundEnabled, 660, 0.18, 'triangle', 0.11);
        window.setTimeout(() => playTone(soundEnabled, 880, 0.28, 'triangle', 0.11), 160);

        const nextWins = { ...roundsWon, [team]: roundsWon[team] + 1 };
        setRoundsWon(nextWins);

        window.setTimeout(() => {
          closeModal();
          if (nextWins[team] >= targetWins) {
            setStage('MATCH_END');
          } else {
            setStage('ROUND_END');
          }
        }, 900);
      } else {
        // Check rare draw / full board
        const anyLeft = nextOwners.some((o) => o === null);
        if (!anyLeft) {
          const countA = nextOwners.filter((o) => o === 'A').length;
          const countB = nextOwners.filter((o) => o === 'B').length;
          const winner: TeamId = countA >= countB ? 'A' : 'B';
          setRoundWinner(winner);
          const nextWins = { ...roundsWon, [winner]: roundsWon[winner] + 1 };
          setRoundsWon(nextWins);
          window.setTimeout(() => {
            closeModal();
            if (nextWins[winner] >= targetWins) setStage('MATCH_END');
            else setStage('ROUND_END');
          }, 900);
        } else {
          // Alternate turn normally
          const nextTurn: TeamId = team === 'A' ? 'B' : 'A';
          window.setTimeout(() => {
            closeModal();
            setCurrentTurn(nextTurn);
          }, 850);
        }
      }
    },
    [closeModal, owners, roundsWon, soundEnabled, targetWins]
  );

  const openCell = useCallback(
    (idx: number) => {
      if (stage !== 'PLAYING' || owners[idx] !== null || activeCell !== null) return;
      const letter = letters[idx];
      const q = pickLetterQuestion(letter, usedIdsRef.current);
      usedIdsRef.current.add(q.id);
      playTone(soundEnabled, 440, 0.08, 'sine');
      setActiveCell(idx);
      setActiveQuestion(q);
      setHostRevealed(false);
      setAiTimeLeft(AI_ANSWER_SEC);
      setAiThinking(playMode === 'ai');
      setModalFeedback(null);
      setLockedInput(false);
    },
    [activeCell, letters, owners, playMode, soundEnabled, stage]
  );

  // Skip/swap question for the same letter
  const swapQuestion = useCallback(() => {
    if (!activeQuestion || lockedInput) return;
    const q = pickLetterQuestion(activeQuestion.letter, usedIdsRef.current);
    usedIdsRef.current.add(q.id);
    setActiveQuestion(q);
    setHostRevealed(false);
    setAiTimeLeft(AI_ANSWER_SEC);
    setAiThinking(playMode === 'ai');
    setModalFeedback(null);
  }, [activeQuestion, lockedInput, playMode]);

  // AI auto-picks a hex when it's AI's turn to choose
  useEffect(() => {
    if (stage !== 'PLAYING' || playMode !== 'ai' || currentTurn !== aiTeam || activeCell !== null) return;
    const timer = window.setTimeout(() => {
      const idx = pickAiBestCell(owners, aiTeam, humanTeam);
      if (idx !== -1) openCell(idx);
    }, 850);
    return () => window.clearTimeout(timer);
  }, [activeCell, aiTeam, currentTurn, humanTeam, openCell, owners, playMode, stage]);

  const resolveAiAttempt = useCallback(() => {
    if (activeCell === null || !activeQuestion || lockedInput) return;
    setLockedInput(true);
    setAiThinking(false);
    const acc = AI_ACCURACY[aiDifficulty];
    const aiCorrect = Math.random() < acc;

    if (aiCorrect) {
      playTone(soundEnabled, 310, 0.16, 'sawtooth', 0.07);
      setModalFeedback({
        text: isAr
          ? `أجاب الذكاء الاصطناعي بشكل صحيح: «${activeQuestion.a}» وحصل على الحرف!`
          : `AI answered correctly: "${activeQuestion.a}" and captured the hex!`,
        tone: 'info',
      });
      claimCell(activeCell, aiTeam);
    } else {
      playTone(soundEnabled, 600, 0.12, 'triangle', 0.07);
      setModalFeedback({
        text: isAr
          ? `أخطأ الذكاء الاصطناعي! الإجابة الصحيحة: «${activeQuestion.a}». الدور الآن لك!`
          : `AI missed! Correct answer: "${activeQuestion.a}". Your turn now!`,
        tone: 'success',
      });
      window.setTimeout(() => {
        closeModal();
        setCurrentTurn(humanTeam);
      }, 1500);
    }
  }, [activeCell, activeQuestion, aiDifficulty, aiTeam, claimCell, closeModal, humanTeam, isAr, lockedInput, soundEnabled]);

  // 5-second AI countdown timer during any active question in AI mode (stops if players press Reveal Answer)
  useEffect(() => {
    if (stage !== 'PLAYING' || playMode !== 'ai' || !aiThinking || activeCell === null || lockedInput || hostRevealed) return;

    const startMs = Date.now();
    const interval = window.setInterval(() => {
      const elapsed = (Date.now() - startMs) / 1000;
      const remain = Math.max(0, AI_ANSWER_SEC - elapsed);
      setAiTimeLeft(remain);
      if (remain <= 0) {
        window.clearInterval(interval);
        setHostRevealed(true);
        resolveAiAttempt();
      }
    }, 100);
    return () => window.clearInterval(interval);
  }, [activeCell, aiThinking, hostRevealed, lockedInput, playMode, resolveAiAttempt, stage]);

  const handleRevealAnswer = useCallback(() => {
    setAiThinking(false);
    setHostRevealed(true);
    playTone(soundEnabled, 520, 0.08, 'sine', 0.07);
  }, [soundEnabled]);

  const handleHostAward = useCallback(
    (team: TeamId) => {
      if (activeCell === null || lockedInput) return;
      setLockedInput(true);
      playTone(soundEnabled, 680, 0.14, 'triangle', 0.1);
      setModalFeedback({
        text: isAr
          ? `تم احتساب الحرف لصالح ${effectiveTeamName(team)}!`
          : `Hex awarded to ${effectiveTeamName(team)}!`,
        tone: 'success',
      });
      claimCell(activeCell, team);
    },
    [activeCell, claimCell, effectiveTeamName, isAr, lockedInput, soundEnabled]
  );

  // SVG Hex Board geometry (pixel-perfect interlocking honeycomb)
  const hexR = 46;
  const hexW = Math.sqrt(3) * hexR; // ~79.67
  const hexRowH = hexR * 1.5; // 69
  const padX = 52;
  const padY = 44;
  const svgW = Math.ceil(padX * 2 + GRID_SIZE * hexW + hexW * 0.5);
  const svgH = Math.ceil(padY * 2 + (GRID_SIZE - 1) * hexRowH + hexR * 2);

  const themeA = colorFor('A');
  const themeB = colorFor('B');

  // ============================== SETUP SCREEN ==============================
  if (stage === 'SETUP') {
    return (
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-white/6 dark:text-slate-200 dark:hover:bg-white/12 cursor-pointer"
          >
            {isAr ? <ArrowRight className="h-4 w-4" aria-hidden="true" /> : <ArrowLeft className="h-4 w-4" aria-hidden="true" />}
            <span>{isAr ? 'العودة للألعاب الجماعية' : 'Back to Group Games'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-white/6 dark:text-slate-200 cursor-pointer"
            aria-label={isAr ? 'الصوت' : 'Sound'}
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/8 dark:bg-[#121720] sm:p-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-5 dark:border-white/8">
            <div>
              <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
                {isAr ? 'حروف مع عزيز' : 'Huroof with Aziz'}
              </h1>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {isAr
                  ? `خصص كل شيء قبل البدء · ${HUROOF_TOTAL_COUNT.toLocaleString()} سؤال عربي عبر 28 حرفاً`
                  : `Customize everything before starting · ${HUROOF_TOTAL_COUNT.toLocaleString()} Arabic questions across 28 letters`}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/12 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
              <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
              {isAr ? 'جهاز واحد' : 'One Device'}
            </span>
          </div>

          <div className="space-y-6">
            {/* 1. Play Mode */}
            <div>
              <p className="mb-2.5 text-sm font-bold text-slate-900 dark:text-white">
                {isAr ? '1) وضع اللعب' : '1) Game Mode'}
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setPlayMode('pvp')}
                  className={`flex items-start gap-3 rounded-2xl border p-4 text-start transition-all cursor-pointer ${
                    playMode === 'pvp'
                      ? 'border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/40'
                      : 'border-slate-200 bg-slate-50 hover:border-slate-300 dark:border-white/10 dark:bg-white/4'
                  }`}
                >
                  <Users className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {isAr ? 'مع صديقك (فريقين على نفس الجهاز)' : 'Friend vs Friend (One Device)'}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                      {isAr ? 'تنافس وجهاً لوجه بالأدوار أو عبر وضع الحكم.' : 'Compete side-by-side in turns or host mode.'}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setPlayMode('ai')}
                  className={`flex items-start gap-3 rounded-2xl border p-4 text-start transition-all cursor-pointer ${
                    playMode === 'ai'
                      ? 'border-sky-500 bg-sky-500/10 ring-1 ring-sky-500/40'
                      : 'border-slate-200 bg-slate-50 hover:border-slate-300 dark:border-white/10 dark:bg-white/4'
                  }`}
                >
                  <Bot className="mt-0.5 h-5 w-5 shrink-0 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {isAr ? 'ضد الذكاء الاصطناعي (5 ثوانٍ)' : 'vs AI Opponent (5s Timer)'}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                      {isAr ? 'الذكاء الاصطناعي يختار بذكاء وله 5 ثوانٍ للإجابة!' : 'Smart AI picks cells and answers on a 5-second clock!'}
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {/* 2. Choose your team & AI difficulty (when vs AI) */}
            {playMode === 'ai' && (
              <div className="grid grid-cols-1 gap-4 rounded-2xl border border-sky-500/20 bg-sky-500/5 p-4 sm:grid-cols-2">
                <div>
                  <p className="mb-2 text-xs font-bold text-slate-800 dark:text-slate-200">
                    {isAr ? 'اختر فريقك' : 'Choose Your Team'}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setHumanTeam('A')}
                      className={`rounded-xl border px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
                        humanTeam === 'A'
                          ? `${themeA.badgeBg} border-current`
                          : 'border-slate-200 bg-white text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300'
                      }`}
                    >
                      {isAr ? 'الفريق 1 (يمين ↔ يسار)' : 'Team 1 (Left ↔ Right)'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setHumanTeam('B')}
                      className={`rounded-xl border px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
                        humanTeam === 'B'
                          ? `${themeB.badgeBg} border-current`
                          : 'border-slate-200 bg-white text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300'
                      }`}
                    >
                      {isAr ? 'الفريق 2 (أعلى ↕ أسفل)' : 'Team 2 (Top ↕ Bottom)'}
                    </button>
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-xs font-bold text-slate-800 dark:text-slate-200">
                    {isAr ? 'قوة الذكاء الاصطناعي' : 'AI Difficulty'}
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {(['easy', 'medium', 'hard'] as AiDifficulty[]).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setAiDifficulty(lvl)}
                        className={`rounded-xl border px-2 py-2 text-xs font-bold transition-colors cursor-pointer ${
                          aiDifficulty === lvl
                            ? 'border-sky-500 bg-sky-600 text-white'
                            : 'border-slate-200 bg-white text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300'
                        }`}
                      >
                        {lvl === 'easy'
                          ? isAr ? 'سهل' : 'Easy'
                          : lvl === 'medium'
                            ? isAr ? 'متوسط' : 'Medium'
                            : isAr ? 'صعب' : 'Hard'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 3. Team Names & Colors */}
            <div>
              <p className="mb-2.5 text-sm font-bold text-slate-900 dark:text-white">
                {isAr ? '2) تخصيص أسماء وألوان الفريقين' : '2) Customize Team Names & Colors'}
              </p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {(['A', 'B'] as TeamId[]).map((tId) => {
                  const isAiSlot = playMode === 'ai' && tId === aiTeam;
                  const activeCol = tId === 'A' ? teamAColor : teamBColor;
                  const otherCol = tId === 'A' ? teamBColor : teamAColor;
                  const setCol = tId === 'A' ? setTeamAColor : setTeamBColor;
                  return (
                    <div
                      key={tId}
                      className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-white/4"
                    >
                      <div className="mb-2 flex items-center justify-between text-xs font-bold">
                        <span className={COLOR_THEMES[activeCol].text}>
                          {tId === 'A'
                            ? isAr ? 'الفريق الأول (أفقي ↔)' : 'Team 1 (Horizontal ↔)'
                            : isAr ? 'الفريق الثاني (عمودي ↕)' : 'Team 2 (Vertical ↕)'}
                        </span>
                        {isAiSlot && (
                          <span className="inline-flex items-center gap-1 rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-bold text-sky-700 dark:text-sky-300">
                            <Bot className="h-3 w-3" aria-hidden="true" /> AI
                          </span>
                        )}
                      </div>
                      <input
                        type="text"
                        disabled={isAiSlot}
                        value={isAiSlot ? (isAr ? 'الذكاء الاصطناعي' : 'AI Opponent') : tId === 'A' ? teamAName : teamBName}
                        onChange={(e) => (tId === 'A' ? setTeamAName(e.target.value) : setTeamBName(e.target.value))}
                        placeholder={isAr ? 'اكتب اسم الفريق' : 'Enter team name'}
                        className="mb-3 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 outline-none focus:border-emerald-500 disabled:opacity-60 dark:border-white/15 dark:bg-slate-900 dark:text-white"
                      />
                      <div className="flex flex-wrap gap-2">
                        {COLOR_KEYS.map((ck) => {
                          const ct = COLOR_THEMES[ck];
                          const disabled = ck === otherCol;
                          return (
                            <button
                              key={ck}
                              type="button"
                              disabled={disabled}
                              onClick={() => setCol(ck)}
                              title={isAr ? ct.labelAr : ct.labelEn}
                              className={`h-7 w-7 rounded-full ${ct.swatch} transition-transform cursor-pointer disabled:opacity-25 disabled:cursor-not-allowed ${
                                activeCol === ck ? 'scale-110 ring-2 ring-slate-900 ring-offset-2 dark:ring-white dark:ring-offset-slate-900' : ''
                              }`}
                            />
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 4. Number of Rounds */}
            <div>
              <p className="mb-2.5 text-sm font-bold text-slate-900 dark:text-white">
                {isAr ? '3) عدد الجولات' : '3) Number of Rounds'}
              </p>
              <div className="grid grid-cols-4 gap-2.5">
                {[1, 3, 5, 7].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setTotalRounds(r)}
                    className={`rounded-xl border py-2.5 text-sm font-bold transition-colors cursor-pointer ${
                      totalRounds === r
                        ? 'border-emerald-500 bg-emerald-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-white/5 dark:text-slate-200'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                {isAr
                  ? `الأول إلى ${targetWins} ${targetWins === 1 ? 'فوز' : 'انتصارات'} يفوز بالمباراة · تظهر الأسئلة بدون خيارات مع زر «إظهار الإجابة»`
                  : `First to ${targetWins} ${targetWins === 1 ? 'win' : 'wins'} takes the match · Questions show directly with a Reveal Answer button`}
              </p>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={startMatch}
                className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-8 py-3.5 text-base font-bold text-white shadow-sm transition-colors hover:bg-emerald-500 active:scale-[0.99] cursor-pointer"
              >
                <Play className="h-5 w-5" aria-hidden="true" />
                <span>{isAr ? 'ابدأ المباراة الآن' : 'Start Match Now'}</span>
              </button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  // ============================== PLAYING / ROUND END / MATCH END ==============================
  const matchWinner: TeamId | null =
    roundsWon.A >= targetWins ? 'A' : roundsWon.B >= targetWins ? 'B' : null;

  return (
    <main className="mx-auto max-w-5xl px-3 py-5 sm:px-6 lg:px-8">
      {/* Top Bar Controls */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              closeModal();
              setStage('SETUP');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-white/6 dark:text-slate-200 cursor-pointer"
          >
            <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isAr ? 'الإعدادات' : 'Setup'}</span>
          </button>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-white/6 dark:text-slate-200 cursor-pointer"
          >
            {isAr ? <ArrowRight className="h-3.5 w-3.5" /> : <ArrowLeft className="h-3.5 w-3.5" />}
            <span>{isAr ? 'خروج' : 'Exit'}</span>
          </button>
        </div>

        <div className="inline-flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 dark:bg-white/6 dark:text-slate-200">
          <span>
            {isAr ? `الجولة ${roundNumber} من ${totalRounds}` : `Round ${roundNumber} / ${totalRounds}`}
          </span>
          <span className="text-slate-400">·</span>
          <span className="font-mono">{HUROOF_TOTAL_COUNT}+ Q</span>
        </div>

        <button
          type="button"
          onClick={onToggleSound}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-white/6 dark:text-slate-200 cursor-pointer"
          aria-label={isAr ? 'الصوت' : 'Sound'}
        >
          {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
        </button>
      </div>

      {/* Live Team Scoreboard */}
      <div className="mb-5 grid grid-cols-2 gap-3 sm:gap-4">
        {(['A', 'B'] as TeamId[]).map((tId) => {
          const ct = colorFor(tId);
          const isTurn = stage === 'PLAYING' && currentTurn === tId;
          return (
            <div
              key={tId}
              className={`rounded-2xl border-2 bg-white p-3.5 transition-all dark:bg-[#121720] sm:p-4 ${
                isTurn ? `${ct.ring} shadow-md` : 'border-slate-200 dark:border-white/8'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className={`h-3 w-3 shrink-0 rounded-full ${ct.swatch}`} />
                    <p className="truncate text-sm font-bold text-slate-900 dark:text-white sm:text-base">
                      {effectiveTeamName(tId)}
                    </p>
                  </div>
                  <p className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {tId === 'A'
                      ? isAr ? 'الهدف: توصيل يمين ↔ يسار' : 'Goal: Left ↔ Right'
                      : isAr ? 'الهدف: توصيل أعلى ↕ أسفل' : 'Goal: Top ↕ Bottom'}
                  </p>
                </div>

                <div className="text-end">
                  <p className={`font-mono text-2xl font-black leading-none ${ct.text}`}>
                    {roundsWon[tId]}
                  </p>
                  <p className="mt-0.5 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                    {isAr ? `${countOwned[tId]} حرف` : `${countOwned[tId]} hex`}
                  </p>
                </div>
              </div>
              {isTurn && (
                <div className="mt-2 inline-flex items-center gap-1 rounded-md bg-slate-900 px-2 py-0.5 text-[10px] font-bold text-white dark:bg-white dark:text-slate-950">
                  {playMode === 'ai' && tId === aiTeam
                    ? isAr ? 'دور الذكاء الاصطناعي...' : 'AI is picking...'
                    : isAr ? 'الدور الآن — اختر حرفاً' : 'Your Turn — Pick a Hex'}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Interlocking 5x5 Hexagonal Honeycomb Board */}
      <div dir="ltr" className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-slate-100 p-3 shadow-sm dark:border-white/8 dark:bg-[#0f141c] sm:p-5">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="mx-auto h-auto w-full select-none"
          role="img"
          aria-label={isAr ? 'لوحة حروف مع عزيز السداسية' : 'Huroof with Aziz Hexagonal Grid'}
        >
          {/* Team B Goal Bars (Top & Bottom) */}
          <rect x={padX - 6} y={10} width={svgW - padX * 2 + 12} height={14} rx={7} fill={themeB.hex} />
          <rect x={padX - 6} y={svgH - 24} width={svgW - padX * 2 + 12} height={14} rx={7} fill={themeB.hex} />

          {/* Team A Goal Bars (Left & Right) */}
          <rect x={10} y={padY - 4} width={14} height={svgH - padY * 2 + 8} rx={7} fill={themeA.hex} />
          <rect x={svgW - 24} y={padY - 4} width={14} height={svgH - padY * 2 + 8} rx={7} fill={themeA.hex} />

          {/* 25 Honeycomb Hex Cells */}
          {letters.map((letter, idx) => {
            const r = Math.floor(idx / GRID_SIZE);
            const c = idx % GRID_SIZE;
            const cx = padX + c * hexW + (r % 2 === 1 ? hexW * 0.5 : 0) + hexW * 0.5;
            const cy = padY + r * hexRowH + hexR;
            const owner = owners[idx];
            const isWinHex = winChain.includes(idx);
            const isActive = activeCell === idx;
            const fill =
              owner === 'A'
                ? themeA.hex
                : owner === 'B'
                  ? themeB.hex
                  : isActive
                    ? '#fbbf24'
                    : '#1e293b';
            const stroke = isWinHex ? '#fde047' : isActive ? '#ffffff' : owner ? '#0f172a' : '#334155';
            const clickable = stage === 'PLAYING' && owner === null && activeCell === null && !(playMode === 'ai' && currentTurn === aiTeam);

            return (
              <g
                key={idx}
                onClick={() => clickable && openCell(idx)}
                className={clickable ? 'cursor-pointer transition-opacity hover:opacity-85' : ''}
              >
                <polygon
                  points={hexPolygonPoints(cx, cy, hexR - 2.5)}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isWinHex ? 6 : 3}
                />
                <text
                  x={cx}
                  y={cy + 2}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={owner ? '#ffffff' : isActive ? '#0f172a' : '#f8fafc'}
                  fontSize="30"
                  fontWeight="800"
                  className="pointer-events-none"
                >
                  {letter}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Active Question Modal */}
      {activeCell !== null && activeQuestion && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4">
          <div className="w-full max-w-xl rounded-3xl border border-white/15 bg-white p-6 shadow-2xl dark:bg-[#121720] sm:p-7">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-400 text-2xl font-black text-slate-950 shadow-sm"
                >
                  {activeQuestion.letter}
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
                    {isAr ? `سؤال حرف «${activeQuestion.letter}»` : `Letter "${activeQuestion.letter}" Clue`}
                  </p>
                  <p className={`text-sm font-bold ${colorFor(currentTurn).text}`}>
                    {effectiveTeamName(currentTurn)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={swapQuestion}
                  disabled={lockedInput}
                  title={isAr ? 'سؤال بديل لنفس الحرف' : 'New question'}
                  className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/10 cursor-pointer"
                >
                  <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">{isAr ? 'تبديل' : 'Swap'}</span>
                </button>
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={lockedInput}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 dark:border-white/10 dark:text-slate-300 cursor-pointer"
                  aria-label={isAr ? 'إغلاق' : 'Close'}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* 5-Second AI Countdown Bar */}
            {playMode === 'ai' && !hostRevealed && (
              <div className="mb-4 rounded-xl border border-sky-500/30 bg-sky-500/10 p-3">
                <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-sky-700 dark:text-sky-300">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {isAr
                      ? `مهلة الذكاء الاصطناعي للإجابة: ${aiTimeLeft.toFixed(1)} ث`
                      : `AI answers in: ${aiTimeLeft.toFixed(1)}s`}
                  </span>
                  <span className="font-mono">{AI_ANSWER_SEC}s</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-sky-950/15 dark:bg-white/15">
                  <div
                    className="h-full bg-sky-500 transition-all duration-100"
                    style={{ width: `${Math.min(100, (aiTimeLeft / AI_ANSWER_SEC) * 100)}%` }}
                  />
                </div>
              </div>
            )}

            {/* Question Text (NO multiple-choice options) */}
            <h2 className="font-display mb-5 text-xl font-bold leading-relaxed text-slate-900 dark:text-white sm:text-2xl">
              {activeQuestion.q}
            </h2>

            {/* Reveal Answer Button + Team Award Controls */}
            <div className="space-y-3">
              {!hostRevealed ? (
                <button
                  type="button"
                  onClick={handleRevealAnswer}
                  className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 text-base font-bold text-slate-950 shadow-sm transition-colors hover:bg-amber-400 active:scale-[0.99] cursor-pointer"
                >
                  <Eye className="h-5 w-5" aria-hidden="true" />
                  <span>{isAr ? 'إظهار الإجابة' : 'Reveal Answer'}</span>
                </button>
              ) : (
                <div className="rounded-2xl border-2 border-amber-400/60 bg-amber-500/12 p-5 text-center">
                  <p className="text-xs font-bold text-amber-700 dark:text-amber-300">
                    {isAr ? 'الإجابة الصحيحة' : 'Correct Answer'}
                  </p>
                  <p className="mt-1.5 text-3xl font-black text-slate-900 dark:text-white">
                    {activeQuestion.a}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={lockedInput}
                  onClick={() => handleHostAward('A')}
                  className={`min-h-[48px] rounded-xl px-4 text-sm font-bold transition-colors disabled:opacity-50 cursor-pointer ${themeA.button}`}
                >
                  {isAr ? `فاز ${effectiveTeamName('A')}` : `${effectiveTeamName('A')} Won`}
                </button>
                <button
                  type="button"
                  disabled={lockedInput}
                  onClick={() => handleHostAward('B')}
                  className={`min-h-[48px] rounded-xl px-4 text-sm font-bold transition-colors disabled:opacity-50 cursor-pointer ${themeB.button}`}
                >
                  {isAr ? `فاز ${effectiveTeamName('B')}` : `${effectiveTeamName('B')} Won`}
                </button>
              </div>
              {hostRevealed && !lockedInput && (
                <button
                  type="button"
                  onClick={() => {
                    closeModal();
                    setCurrentTurn((prev) => (prev === 'A' ? 'B' : 'A'));
                  }}
                  className="w-full rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/6 cursor-pointer"
                >
                  {isAr ? 'لا أحد جاوب صح — إغلاق وتبديل الدور' : 'No One Correct — Next Turn'}
                </button>
              )}
            </div>

            {/* Live Feedback Banner */}
            {modalFeedback && (
              <div
                className={`mt-4 rounded-xl px-4 py-3 text-center text-sm font-bold ${
                  modalFeedback.tone === 'success'
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : modalFeedback.tone === 'error'
                      ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                      : 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                }`}
              >
                {modalFeedback.text}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Round Winner Banner */}
      {stage === 'ROUND_END' && roundWinner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4">
          <div className="w-full max-w-md rounded-3xl border border-amber-400/40 bg-white p-7 text-center shadow-2xl dark:bg-[#121720]">
            <Trophy className="mx-auto h-12 w-12 text-amber-400" aria-hidden="true" />
            <h2 className="font-display mt-3 text-2xl font-bold text-slate-900 dark:text-white">
              {isAr ? `فاز بالجولة ${roundNumber}` : `Round ${roundNumber} Winner`}
            </h2>
            <p className={`mt-1 text-xl font-black ${colorFor(roundWinner).text}`}>
              {effectiveTeamName(roundWinner)}
            </p>
            <p className="mt-2 font-mono text-sm text-slate-600 dark:text-slate-300">
              {roundsWon.A} — {roundsWon.B}
            </p>
            <button
              type="button"
              onClick={startNextRound}
              className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 text-sm font-bold text-white hover:bg-emerald-500 cursor-pointer"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>{isAr ? `ابدأ الجولة ${roundNumber + 1}` : `Start Round ${roundNumber + 1}`}</span>
            </button>
          </div>
        </div>
      )}

      {/* Match Champion Banner */}
      {stage === 'MATCH_END' && matchWinner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4">
          <div className="w-full max-w-md rounded-3xl border border-amber-400/50 bg-white p-7 text-center shadow-2xl dark:bg-[#121720]">
            <Trophy className="mx-auto h-14 w-14 text-amber-400" aria-hidden="true" />
            <p className="mt-2 text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              {isAr ? 'بطل المباراة!' : 'Match Champion!'}
            </p>
            <h2 className={`font-display mt-1 text-3xl font-black ${colorFor(matchWinner).text}`}>
              {effectiveTeamName(matchWinner)}
            </h2>
            <p className="mt-2 font-mono text-lg font-bold text-slate-700 dark:text-slate-200">
              {roundsWon.A} — {roundsWon.B}
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={startMatch}
                className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white hover:bg-emerald-500 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>{isAr ? 'إعادة اللعب' : 'Rematch'}</span>
              </button>
              <button
                type="button"
                onClick={() => setStage('SETUP')}
                className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 px-4 text-sm font-bold text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/10 cursor-pointer"
              >
                <Settings2 className="h-4 w-4" aria-hidden="true" />
                <span>{isAr ? 'الإعدادات' : 'Setup'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
