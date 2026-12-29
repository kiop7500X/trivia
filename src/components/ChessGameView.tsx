import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js';
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Crown,
  Lightbulb,
  Loader2,
  Minus,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trophy,
  Undo2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { Language } from '../types';
import { ChessPieceSvg } from './chess/ChessPieces';
import {
  CHESS_ELO_OPTIONS,
  computeMaterialDiff,
  getEloTierMeta,
  pickChessAiMove,
  playChessSound,
  type PlayerSideChoice,
} from './chess/chessEngine';
import {
  analyzeChessGame,
  CLASSIFICATION_META,
  cpToWinProb,
  formatEvalLabel,
  type GameReviewResult,
  type MoveClassification,
} from './chess/chessReview';

interface ChessGameViewProps {
  lang: Language;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onBackHome: () => void;
}

type BoardThemeId = 'wood' | 'emerald' | 'slate';

const BOARD_THEMES: Record<
  BoardThemeId,
  { labelAr: string; labelEn: string; light: string; dark: string; frame: string; coordLight: string; coordDark: string }
> = {
  wood: {
    labelAr: 'خشب كلاسيك',
    labelEn: 'Classic Wood',
    light: 'bg-[#f0d9b5]',
    dark: 'bg-[#b58863]',
    frame: 'border-[#5a3b24] bg-[#442c1a]',
    coordLight: 'text-[#8b6240]',
    coordDark: 'text-[#f0d9b5]',
  },
  emerald: {
    labelAr: 'أخضر بطولات',
    labelEn: 'Tournament',
    light: 'bg-[#eeeed2]',
    dark: 'bg-[#769656]',
    frame: 'border-[#2f4526] bg-[#24361d]',
    coordLight: 'text-[#5c7840]',
    coordDark: 'text-[#eeeed2]',
  },
  slate: {
    labelAr: 'رمادي ملكي',
    labelEn: 'Midnight Slate',
    light: 'bg-[#dce3ea]',
    dark: 'bg-[#5c738a]',
    frame: 'border-[#1e293b] bg-[#0f172a]',
    coordLight: 'text-[#475569]',
    coordDark: 'text-[#e2e8f0]',
  },
};

interface ChessStats {
  wins: number;
  draws: number;
  losses: number;
  highestEloBeaten: number;
}

const STATS_KEY = 'saha_alasila_chess_stats_v1';

function loadStats(): ChessStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<ChessStats>;
      return {
        wins: Number(p.wins) || 0,
        draws: Number(p.draws) || 0,
        losses: Number(p.losses) || 0,
        highestEloBeaten: Number(p.highestEloBeaten) || 0,
      };
    }
  } catch {
    // ignore storage errors
  }
  return { wins: 0, draws: 0, losses: 0, highestEloBeaten: 0 };
}

function saveStats(s: ChessStats): void {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(s));
  } catch {
    // ignore storage errors
  }
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];
const PRESET_ELOS = [500, 1000, 1500, 2000, 2500, 3000];
const REVIEW_SUMMARY_ORDER: MoveClassification[] = [
  'brilliant',
  'great',
  'best',
  'excellent',
  'good',
  'book',
  'inaccuracy',
  'mistake',
  'blunder',
];

function squareCenterPct(sq: Square, isFlipped: boolean): { x: number; y: number } {
  const fIdx = FILES.indexOf(sq[0]);
  const rIdx = RANKS.indexOf(sq[1]);
  const col = isFlipped ? 7 - fIdx : fIdx;
  const row = isFlipped ? 7 - rIdx : rIdx;
  return { x: (col + 0.5) * 12.5, y: (row + 0.5) * 12.5 };
}

export function ChessGameView({
  lang,
  soundEnabled,
  onToggleSound,
  onBackHome,
}: ChessGameViewProps) {
  const isAr = lang === 'ar';
  const BackArrow = isAr ? ArrowRight : ArrowLeft;

  const gameRef = useRef<Chess>(new Chess());
  const [fen, setFen] = useState<string>(() => gameRef.current.fen());
  const [gameMode, setGameMode] = useState<'ai' | 'pvp'>('ai');
  const [autoFlip, setAutoFlip] = useState<boolean>(false);
  const [elo, setElo] = useState<number>(1200);
  const [sideChoice, setSideChoice] = useState<PlayerSideChoice>('w');
  const [playerColor, setPlayerColor] = useState<Color>('w');
  const [flipped, setFlipped] = useState<boolean>(false);
  const [boardTheme, setBoardTheme] = useState<BoardThemeId>('wood');
  const [selectedSq, setSelectedSq] = useState<Square | null>(null);
  const [legalTargets, setLegalTargets] = useState<Move[]>([]);
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null);
  const [hintMove, setHintMove] = useState<{ from: Square; to: Square } | null>(null);
  const [pendingPromo, setPendingPromo] = useState<{ from: Square; to: Square } | null>(null);
  const [aiThinking, setAiThinking] = useState<boolean>(false);
  const [moveList, setMoveList] = useState<string[]>([]);
  const [stats, setStats] = useState<ChessStats>(() => loadStats());
  const [resultRecorded, setResultRecorded] = useState<boolean>(false);

  // Chess.com-style post-game Review state
  const [reviewActive, setReviewActive] = useState<boolean>(false);
  const [reviewLoading, setReviewLoading] = useState<boolean>(false);
  const [reviewProgress, setReviewProgress] = useState<number>(0);
  const [reviewData, setReviewData] = useState<GameReviewResult | null>(null);
  const [reviewIndex, setReviewIndex] = useState<number>(0); // 0 = initial, 1..N = after move N
  const [reviewPlaying, setReviewPlaying] = useState<boolean>(false);

  const aiTimerRef = useRef<number | null>(null);
  const soundRef = useRef(soundEnabled);
  soundRef.current = soundEnabled;

  // Derived board & status (switches cleanly to reviewed position when Review mode is open)
  const activeFen =
    reviewActive && reviewData && reviewData.fens[reviewIndex]
      ? reviewData.fens[reviewIndex]
      : fen;

  const game = useMemo(() => {
    const g = new Chess();
    try {
      g.load(activeFen);
    } catch {
      // fallback
    }
    return g;
  }, [activeFen]);

  const currentReviewedMove =
    reviewActive && reviewData && reviewIndex > 0
      ? reviewData.moves[reviewIndex - 1] ?? null
      : null;

  const currentEvalCp =
    reviewActive && reviewData
      ? reviewData.evalSeries[reviewIndex] ?? 0
      : 0;

  const currentEvalWp = cpToWinProb(currentEvalCp);
  const currentEvalLabel = formatEvalLabel(currentEvalCp, currentReviewedMove?.isMateAfter);

  const turn = game.turn();
  const isCheck = game.inCheck();
  const isCheckmate = game.isCheckmate();
  const isDraw = game.isDraw() || game.isStalemate();
  const isGameOver = game.isGameOver();
  const material = useMemo(() => computeMaterialDiff(game), [game]);
  const tierMeta = getEloTierMeta(elo);
  const theme = BOARD_THEMES[boardTheme];

  // Find king square in check for crimson glow highlight
  const checkedKingSq = useMemo<Square | null>(() => {
    if (!isCheck) return null;
    const b = game.board();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const pc = b[r][c];
        if (pc && pc.type === 'k' && pc.color === turn) {
          return `${FILES[c]}${RANKS[r]}` as Square;
        }
      }
    }
    return null;
  }, [game, isCheck, turn]);

  // Trigger sound helper based on move characteristics
  const playMoveAudio = useCallback((m: Move, afterGame: Chess) => {
    if (!soundRef.current) return;
    if (afterGame.isGameOver()) playChessSound('gameover');
    else if (afterGame.inCheck()) playChessSound('check');
    else if (m.flags.includes('k') || m.flags.includes('q')) playChessSound('castle');
    else if (m.captured) playChessSound('capture');
    else playChessSound('move');
  }, []);

  // Record finished match once (AI matches only!)
  useEffect(() => {
    if (!isGameOver || resultRecorded || gameMode !== 'ai') return;
    setResultRecorded(true);
    setStats((prev) => {
      const next = { ...prev };
      if (isCheckmate) {
        const winner = turn === 'w' ? 'b' : 'w';
        if (winner === playerColor) {
          next.wins += 1;
          next.highestEloBeaten = Math.max(next.highestEloBeaten, elo);
        } else {
          next.losses += 1;
        }
      } else {
        next.draws += 1;
      }
      saveStats(next);
      return next;
    });
  }, [elo, gameMode, isCheckmate, isGameOver, playerColor, resultRecorded, turn]);

  // AI turn trigger (disabled in local 2-player mode)
  useEffect(() => {
    if (gameMode !== 'ai' || isGameOver || turn === playerColor || pendingPromo) return;

    setAiThinking(true);
    const delay = elo >= 2400 ? 300 : elo >= 1600 ? 240 : 190;
    const timer = window.setTimeout(() => {
      const picked = pickChessAiMove(gameRef.current.fen(), elo);
      if (picked) {
        const executed = gameRef.current.move({
          from: picked.from,
          to: picked.to,
          promotion: picked.promotion ?? 'q',
        });
        if (executed) {
          playMoveAudio(executed, gameRef.current);
          setLastMove({ from: executed.from, to: executed.to });
          setHintMove(null);
          setMoveList(gameRef.current.history());
          setFen(gameRef.current.fen());
        }
      }
      setAiThinking(false);
    }, delay);

    aiTimerRef.current = timer;
    return () => {
      window.clearTimeout(timer);
      aiTimerRef.current = null;
    };
  }, [elo, fen, gameMode, isGameOver, pendingPromo, playMoveAudio, playerColor, turn]);

  const startNewGame = useCallback((nextSide?: PlayerSideChoice, nextMode?: 'ai' | 'pvp') => {
    if (aiTimerRef.current) {
      window.clearTimeout(aiTimerRef.current);
      aiTimerRef.current = null;
    }
    const modeToUse = nextMode ?? gameMode;
    const chosenSide = nextSide ?? sideChoice;
    const resolved: Color =
      modeToUse === 'pvp'
        ? 'w'
        : chosenSide === 'random'
          ? Math.random() < 0.5 ? 'w' : 'b'
          : chosenSide;
    gameRef.current = new Chess();
    setGameMode(modeToUse);
    setPlayerColor(resolved);
    setFlipped(modeToUse === 'pvp' ? false : resolved === 'b');
    setSelectedSq(null);
    setLegalTargets([]);
    setLastMove(null);
    setHintMove(null);
    setPendingPromo(null);
    setAiThinking(false);
    setMoveList([]);
    setResultRecorded(false);
    setReviewActive(false);
    setReviewLoading(false);
    setReviewProgress(0);
    setReviewData(null);
    setReviewIndex(0);
    setReviewPlaying(false);
    setFen(gameRef.current.fen());
  }, [gameMode, sideChoice]);

  // Launch Chess.com-style Game Review analyzer
  const handleStartReview = useCallback(async () => {
    const verboseMoves = gameRef.current.history({ verbose: true });
    if (verboseMoves.length === 0) return;
    if (aiTimerRef.current) {
      window.clearTimeout(aiTimerRef.current);
      aiTimerRef.current = null;
    }
    setAiThinking(false);
    setSelectedSq(null);
    setLegalTargets([]);
    setHintMove(null);
    setReviewPlaying(false);
    setReviewActive(true);

    // Reuse cached review if move count matches
    if (reviewData && reviewData.moves.length === verboseMoves.length) {
      setReviewIndex(1);
      return;
    }

    setReviewLoading(true);
    setReviewProgress(0);
    try {
      const result = await analyzeChessGame(verboseMoves, (pct) => {
        setReviewProgress(pct);
      });
      setReviewData(result);
      setReviewIndex(result.moves.length > 0 ? 1 : 0);
    } finally {
      setReviewLoading(false);
    }
  }, [reviewData]);

  // Auto-step timer in review mode
  useEffect(() => {
    if (!reviewActive || !reviewPlaying || !reviewData) return;
    if (reviewIndex >= reviewData.moves.length) {
      setReviewPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setReviewIndex((prev) => {
        const next = Math.min(reviewData.moves.length, prev + 1);
        if (soundRef.current) playChessSound('move');
        return next;
      });
    }, 1050);
    return () => window.clearTimeout(timer);
  }, [reviewActive, reviewData, reviewIndex, reviewPlaying]);

  // Keyboard navigation inside Review Mode
  useEffect(() => {
    if (!reviewActive || !reviewData) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        setReviewPlaying(false);
        setReviewIndex((i) => Math.min(reviewData.moves.length, i + 1));
      } else if (e.key === 'ArrowLeft') {
        setReviewPlaying(false);
        setReviewIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [reviewActive, reviewData]);

  const executePlayerMove = useCallback(
    (from: Square, to: Square, promotion?: PieceSymbol) => {
      const moved = gameRef.current.move({ from, to, promotion });
      if (!moved) return false;
      playMoveAudio(moved, gameRef.current);
      setSelectedSq(null);
      setLegalTargets([]);
      setHintMove(null);
      setPendingPromo(null);
      setLastMove({ from: moved.from, to: moved.to });
      setMoveList(gameRef.current.history());
      setFen(gameRef.current.fen());
      if (gameMode === 'pvp' && autoFlip && !gameRef.current.isGameOver()) {
        setFlipped(gameRef.current.turn() === 'b');
      }
      return true;
    },
    [autoFlip, gameMode, playMoveAudio]
  );

  const handleSquareClick = (sq: Square) => {
    if (reviewActive || isGameOver || pendingPromo) return;
    if (gameMode === 'ai' && (aiThinking || turn !== playerColor)) return;

    const activeColor = gameMode === 'pvp' ? turn : playerColor;
    const matchingMove = legalTargets.find((m) => m.to === sq);
    if (selectedSq && matchingMove) {
      if (matchingMove.promotion) {
        setPendingPromo({ from: selectedSq, to: sq });
        return;
      }
      executePlayerMove(selectedSq, sq);
      return;
    }

    const piece = gameRef.current.get(sq);
    if (piece && piece.color === activeColor) {
      setSelectedSq(sq);
      setLegalTargets(gameRef.current.moves({ square: sq, verbose: true }));
    } else {
      setSelectedSq(null);
      setLegalTargets([]);
    }
  };

  const handleUndo = () => {
    if (aiThinking || moveList.length === 0) return;
    if (aiTimerRef.current) window.clearTimeout(aiTimerRef.current);
    // Undo 1 move in 2-player mode, or AI reply + player move in AI mode
    if (gameMode === 'ai' && gameRef.current.turn() === playerColor && moveList.length >= 2) {
      gameRef.current.undo();
      gameRef.current.undo();
    } else {
      gameRef.current.undo();
    }
    setSelectedSq(null);
    setLegalTargets([]);
    setHintMove(null);
    setPendingPromo(null);
    setResultRecorded(false);
    const hist = gameRef.current.history({ verbose: true });
    setLastMove(hist.length > 0 ? { from: hist[hist.length - 1].from, to: hist[hist.length - 1].to } : null);
    setMoveList(gameRef.current.history());
    setReviewData(null);
    setReviewActive(false);
    setFen(gameRef.current.fen());
  };

  const handleHint = () => {
    if (isGameOver || aiThinking || (gameMode === 'ai' && turn !== playerColor)) return;
    const hint = pickChessAiMove(gameRef.current.fen(), 2200);
    if (hint) {
      setHintMove({ from: hint.from, to: hint.to });
      setSelectedSq(hint.from);
      setLegalTargets(gameRef.current.moves({ square: hint.from, verbose: true }));
    }
  };

  const stepElo = (delta: number) => {
    setElo((prev) => Math.max(500, Math.min(3000, prev + delta)));
  };

  const displayRanks = flipped ? [...RANKS].reverse() : RANKS;
  const displayFiles = flipped ? [...FILES].reverse() : FILES;
  const legalTargetSet = new Map(legalTargets.map((m) => [m.to, m]));

  // Status banner text
  const statusText = useMemo(() => {
    if (isCheckmate) {
      const whiteWon = turn === 'b';
      if (gameMode === 'pvp') {
        return isAr
          ? whiteWon ? 'كش مات! فاز اللاعب 1 (الأبيض)!' : 'كش مات! فاز اللاعب 2 (الأسود)!'
          : whiteWon ? 'Checkmate! Player 1 (White) wins!' : 'Checkmate! Player 2 (Black) wins!';
      }
      const playerWon = turn !== playerColor;
      return isAr
        ? playerWon
          ? `كش مات! فزت على مستوى ${elo}`
          : `كش مات! فاز الذكاء (${elo})`
        : playerWon
          ? `Checkmate! You beat ${elo} ELO!`
          : `Checkmate! AI (${elo}) won.`;
    }
    if (isDraw) {
      return isAr ? 'تعادل!' : 'Draw!';
    }
    if (gameMode === 'ai' && aiThinking) {
      return isAr ? `الذكاء (${elo}) يفكّر...` : `AI (${elo}) thinking...`;
    }
    if (isCheck) {
      return isAr ? 'كش ملك!' : 'Check!';
    }
    if (gameMode === 'pvp') {
      return turn === 'w'
        ? isAr ? 'دور اللاعب 1 (الأبيض)' : 'Player 1 (White) turn'
        : isAr ? 'دور اللاعب 2 (الأسود)' : 'Player 2 (Black) turn';
    }
    return turn === 'w'
      ? isAr ? 'دور الأبيض' : 'White to move'
      : isAr ? 'دور الأسود' : 'Black to move';
  }, [aiThinking, elo, gameMode, isAr, isCheck, isCheckmate, isDraw, playerColor, turn]);

  // Pair moves for clean algebraic notation table
  const movePairs: Array<{ num: number; w: string; b?: string }> = [];
  for (let i = 0; i < moveList.length; i += 2) {
    movePairs.push({ num: Math.floor(i / 2) + 1, w: moveList[i], b: moveList[i + 1] });
  }

  return (
    <main className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      {/* Header Row */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/12 dark:bg-[#151921] dark:text-slate-200 dark:hover:bg-white/10 cursor-pointer"
          >
            <BackArrow className="h-4 w-4" aria-hidden="true" />
            <span>{isAr ? 'الرئيسية' : 'Home'}</span>
          </button>
          <div>
            <h1 className="font-display flex items-center gap-2 text-2xl font-black text-slate-900 dark:text-slate-50">
              <Crown className="h-6 w-6 text-amber-500" aria-hidden="true" />
              <span>{isAr ? 'الشطرنج الملكي' : 'Royal Chess'}</span>
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isAr
                ? 'مستوى ذكاء من 500 إلى 3000 ELO (بزيادة 100)'
                : 'AI ELO selectable from 500 to 3000 (step 100)'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleSound}
            aria-label="Toggle Sound"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/12 dark:bg-[#151921] dark:text-slate-200 dark:hover:bg-white/10 cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
          <span className="rounded-xl border border-amber-500/30 bg-amber-50 px-3 py-2 font-mono text-xs font-bold text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 tabular-nums">
            {isAr
              ? `فوز ${stats.wins} · تعادل ${stats.draws} · خسارة ${stats.losses}`
              : `W ${stats.wins} · D ${stats.draws} · L ${stats.losses}`}
          </span>
        </div>
      </div>

      {/* Main Split Arena: Left Board / Right Controls & ELO */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_350px]">
        {/* Chess Board Column */}
        <section className="flex flex-col items-center">
          {/* Top Player Strip (Opponent) */}
          <div className="mb-2 flex w-full max-w-[600px] items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 dark:border-white/10 dark:bg-[#151921]">
            <div className="flex items-center gap-2">
              <div className="h-7 w-7">
                <ChessPieceSvg type="k" color={playerColor === 'w' ? 'b' : 'w'} />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {gameMode === 'pvp'
                    ? isAr ? 'لاعب 2 (الأسود)' : 'Player 2 (Black)'
                    : isAr ? `الكمبيوتر — ${tierMeta.labelAr}` : `AI — ${tierMeta.labelEn}`}
                </p>
                <p className={`font-mono text-[11px] font-black ${gameMode === 'pvp' ? 'text-sky-600 dark:text-sky-400' : tierMeta.colorClass}`}>
                  {gameMode === 'pvp' ? (isAr ? 'نفس الجهاز' : 'Local PvP') : `ELO ${elo}`}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1" dir="ltr">
              {(playerColor === 'w' ? material.capturedByBlack : material.capturedByWhite).map((t, i) => (
                <div key={i} className="h-4 w-4 opacity-90">
                  <ChessPieceSvg type={t} color={playerColor} />
                </div>
              ))}
              {((playerColor === 'w' && material.advantage < 0) ||
                (playerColor === 'b' && material.advantage > 0)) && (
                <span className="ms-1 font-mono text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  +{Math.abs(material.advantage)}
                </span>
              )}
            </div>
          </div>

          {/* 8x8 Interactive Board + Optional Review Eval Bar */}
          <div className="flex w-full max-w-[636px] items-stretch justify-center gap-2" dir="ltr">
            {/* Chess.com-style Eval Bar (visible in Review Mode) */}
            {reviewActive && reviewData && !reviewLoading && (
              <div className="relative flex w-7 shrink-0 flex-col overflow-hidden rounded-xl border border-slate-700 bg-[#262421] shadow-lg sm:w-8">
                <div
                  className={`absolute inset-x-0 ${flipped ? 'top-0' : 'bottom-0'} bg-[#f4f3ef] transition-all duration-300`}
                  style={{ height: `${Math.max(4, Math.min(96, currentEvalWp))}%` }}
                />
                <span
                  className={`relative z-10 mt-1 text-center font-mono text-[9px] font-black leading-tight ${
                    flipped ? 'text-slate-900' : 'text-white'
                  }`}
                >
                  {currentEvalCp <= 0 ? currentEvalLabel : ''}
                </span>
                <span
                  className={`relative z-10 mb-1 mt-auto text-center font-mono text-[9px] font-black leading-tight ${
                    flipped ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  {currentEvalCp > 0 ? currentEvalLabel : ''}
                </span>
              </div>
            )}

            <div
              className={`relative w-full max-w-[600px] rounded-2xl border-[6px] p-1.5 shadow-2xl ${theme.frame}`}
              dir="ltr"
            >
              <div className="relative grid aspect-square w-full grid-cols-8 grid-rows-8 overflow-hidden rounded-lg">
                {displayRanks.map((rank, rIdx) =>
                  displayFiles.map((file, cIdx) => {
                    const sq = `${file}${rank}` as Square;
                    const isLight = (FILES.indexOf(file) + Number(rank)) % 2 === 1;
                    const piece = game.get(sq);
                    const isSelected = !reviewActive && selectedSq === sq;
                    const moveOption = reviewActive ? undefined : legalTargetSet.get(sq);
                    const displayedLast = reviewActive
                      ? currentReviewedMove
                        ? { from: currentReviewedMove.from, to: currentReviewedMove.to }
                        : null
                      : lastMove;
                    const isLast = displayedLast && (displayedLast.from === sq || displayedLast.to === sq);
                    const isHint = !reviewActive && hintMove && (hintMove.from === sq || hintMove.to === sq);
                    const isKingChecked = checkedKingSq === sq;
                    const isBadgeTarget = currentReviewedMove && currentReviewedMove.to === sq;
                    const badgeMeta = isBadgeTarget
                      ? CLASSIFICATION_META[currentReviewedMove.classification]
                      : null;

                    return (
                      <button
                        key={sq}
                        type="button"
                        onClick={() => handleSquareClick(sq)}
                        className={`relative flex items-center justify-center transition-colors duration-100 focus:outline-none ${
                          isLight ? theme.light : theme.dark
                        } ${isSelected ? 'ring-inset ring-4 ring-amber-400/90' : ''} ${
                          isKingChecked ? 'bg-rose-500/80!' : ''
                        } ${!reviewActive && (gameMode === 'pvp' || turn === playerColor) && !isGameOver ? 'cursor-pointer' : 'cursor-default'}`}
                      >
                        {/* Last move golden sheen (or classification tint in review mode) */}
                        {isLast && !isKingChecked && (
                          <span
                            className="pointer-events-none absolute inset-0"
                            style={{
                              backgroundColor:
                                reviewActive && currentReviewedMove
                                  ? `${CLASSIFICATION_META[currentReviewedMove.classification].colorHex}45`
                                  : 'rgba(252, 211, 77, 0.38)',
                            }}
                          />
                        )}

                        {/* Hint glow */}
                        {isHint && (
                          <span className="pointer-events-none absolute inset-0 bg-sky-400/42 ring-inset ring-2 ring-sky-500" />
                        )}

                        {/* Rank coordinate on first col */}
                        {cIdx === 0 && (
                          <span
                            className={`pointer-events-none absolute left-1 top-0.5 text-[10px] font-bold leading-none opacity-80 ${
                              isLight ? theme.coordLight : theme.coordDark
                            }`}
                          >
                            {rank}
                          </span>
                        )}

                        {/* File coordinate on bottom row */}
                        {rIdx === 7 && (
                          <span
                            className={`pointer-events-none absolute bottom-0.5 right-1 text-[10px] font-bold leading-none opacity-80 ${
                              isLight ? theme.coordLight : theme.coordDark
                            }`}
                          >
                            {file}
                          </span>
                        )}

                        {/* Legal move indicator */}
                        {moveOption && !piece && (
                          <span className="pointer-events-none h-3.5 w-3.5 rounded-full bg-slate-900/30 sm:h-4 sm:w-4" />
                        )}
                        {moveOption && piece && (
                          <span className="pointer-events-none absolute inset-1 rounded-full border-[4px] border-slate-900/35" />
                        )}

                        {/* Sculpted SVG Chess Piece */}
                        {piece && (
                          <div className={`relative z-10 h-[86%] w-[86%] transition-transform duration-150 ${isSelected ? 'scale-110 -translate-y-0.5' : 'hover:scale-105'}`}>
                            <ChessPieceSvg type={piece.type} color={piece.color} />
                          </div>
                        )}

                        {/* Chess.com-style Classification Badge on reviewed destination square */}
                        {badgeMeta && (
                          <span
                            className={`pointer-events-none absolute -right-0.5 -top-0.5 z-20 flex h-5 min-w-[20px] items-center justify-center rounded-full border border-white/80 px-1 text-[10px] font-black shadow-md sm:h-6 sm:min-w-[24px] sm:text-[11px] ${badgeMeta.badgeBg}`}
                          >
                            {badgeMeta.symbol}
                          </span>
                        )}
                      </button>
                    );
                  })
                )}

                {/* SVG Best-Move Suggestion Arrow inside Review Mode */}
                {reviewActive &&
                  currentReviewedMove &&
                  currentReviewedMove.classification !== 'best' &&
                  currentReviewedMove.classification !== 'brilliant' &&
                  currentReviewedMove.classification !== 'book' &&
                  (currentReviewedMove.bestFrom !== currentReviewedMove.from ||
                    currentReviewedMove.bestTo !== currentReviewedMove.to) && (() => {
                    const start = squareCenterPct(currentReviewedMove.bestFrom, flipped);
                    const end = squareCenterPct(currentReviewedMove.bestTo, flipped);
                    return (
                      <svg
                        viewBox="0 0 100 100"
                        className="pointer-events-none absolute inset-0 z-15 h-full w-full"
                      >
                        <defs>
                          <marker
                            id="chess-best-arrow"
                            markerWidth="4.2"
                            markerHeight="4.2"
                            refX="2.8"
                            refY="2.1"
                            orient="auto"
                          >
                            <polygon points="0,0 4.2,2.1 0,4.2" fill="#22c55e" fillOpacity="0.92" />
                          </marker>
                        </defs>
                        <line
                          x1={start.x}
                          y1={start.y}
                          x2={end.x}
                          y2={end.y}
                          stroke="#22c55e"
                          strokeWidth="2.3"
                          strokeLinecap="round"
                          strokeOpacity="0.86"
                          markerEnd="url(#chess-best-arrow)"
                        />
                      </svg>
                    );
                  })()}
              </div>

              {/* Pawn Promotion Modal */}
              {pendingPromo && !reviewActive && (
                <div className="absolute inset-0 z-20 flex items-center justify-center rounded-xl bg-black/65 backdrop-blur-xs">
                  <div className="rounded-2xl border border-amber-400/60 bg-slate-900 p-4 text-center text-white shadow-2xl">
                    <p className="mb-3 text-xs font-bold text-amber-300">
                      {isAr ? 'اختر قطعة الترقية' : 'Promote Pawn'}
                    </p>
                    <div className="flex items-center gap-2">
                      {(['q', 'r', 'b', 'n'] as const).map((pt) => (
                        <button
                          key={pt}
                          type="button"
                          onClick={() => executePlayerMove(pendingPromo.from, pendingPromo.to, pt)}
                          className="h-14 w-14 rounded-xl border border-white/15 bg-white/10 p-1.5 hover:border-amber-400 hover:bg-amber-500/20 cursor-pointer"
                        >
                          <ChessPieceSvg type={pt} color={gameMode === 'pvp' ? turn : playerColor} />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Game Review Analyzing Overlay */}
              {reviewActive && reviewLoading && (
                <div className="absolute inset-0 z-30 flex items-center justify-center rounded-xl bg-slate-950/80 p-5 backdrop-blur-xs">
                  <div className="w-full max-w-xs rounded-2xl border border-emerald-400/50 bg-slate-900 p-6 text-center text-white shadow-2xl">
                    <Loader2 className="mx-auto h-10 w-10 animate-spin text-emerald-400" />
                    <h2 className="font-display mt-3 text-lg font-black text-emerald-300">
                      {isAr ? 'جاري مراجعة المباراة...' : 'Reviewing Game...'}
                    </h2>
                    <p className="mt-1 text-xs text-slate-300">
                      {isAr
                        ? 'يتم تحليل كل نقلة (بريليانت، رائعة، خطأ، بلندر...)'
                        : 'Classifying every move like Chess.com'}
                    </p>
                    <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-emerald-400 transition-all duration-150"
                        style={{ width: `${reviewProgress}%` }}
                      />
                    </div>
                    <p className="mt-1.5 font-mono text-xs font-bold text-emerald-300">
                      {reviewProgress}%
                    </p>
                  </div>
                </div>
              )}

              {/* Game Over Overlay (with Game Review Button!) */}
              {isGameOver && !reviewActive && (
                <div className="absolute inset-0 z-20 flex items-center justify-center rounded-xl bg-black/65 p-4 backdrop-blur-xs">
                  <div className="w-full max-w-xs rounded-2xl border border-amber-400/60 bg-slate-950 p-6 text-center text-white shadow-2xl">
                    <Trophy
                      className={`mx-auto h-12 w-12 ${
                        isCheckmate && (gameMode === 'pvp' || turn !== playerColor) ? 'text-amber-400' : 'text-slate-400'
                      }`}
                    />
                    <h2 className="font-display mt-2 text-2xl font-black text-amber-300">
                      {statusText}
                    </h2>
                    <p className="mt-1 text-xs text-slate-300">
                      {isAr ? `عدد النقلات: ${moveList.length}` : `Moves played: ${moveList.length}`}
                    </p>
                    <div className="mt-5 flex flex-col gap-2.5">
                      <button
                        type="button"
                        onClick={handleStartReview}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-black text-slate-950 shadow-md hover:bg-emerald-400 cursor-pointer"
                      >
                        <Sparkles className="h-4 w-4" />
                        <span>{isAr ? 'مراجعة المباراة' : 'Game Review'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => startNewGame()}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-black text-slate-950 hover:bg-amber-400 cursor-pointer"
                      >
                        <RotateCcw className="h-4 w-4" />
                        <span>{isAr ? 'مباراة جديدة' : 'Play Again'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Bottom Player Strip (You) */}
          <div className="mt-2 flex w-full max-w-[600px] items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 dark:border-white/10 dark:bg-[#151921]">
            <div className="flex items-center gap-2">
              <div className="h-7 w-7">
                <ChessPieceSvg type="k" color={playerColor} />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {gameMode === 'pvp'
                    ? isAr ? 'لاعب 1 (الأبيض)' : 'Player 1 (White)'
                    : `${isAr ? 'أنت' : 'You'} (${playerColor === 'w' ? (isAr ? 'الأبيض' : 'White') : (isAr ? 'الأسود' : 'Black')})`}
                </p>
                <p className="font-mono text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                  {statusText}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1" dir="ltr">
              {(playerColor === 'w' ? material.capturedByWhite : material.capturedByBlack).map((t, i) => (
                <div key={i} className="h-4 w-4 opacity-90">
                  <ChessPieceSvg type={t} color={playerColor === 'w' ? 'b' : 'w'} />
                </div>
              ))}
              {((playerColor === 'w' && material.advantage > 0) ||
                (playerColor === 'b' && material.advantage < 0)) && (
                <span className="ms-1 font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                  +{Math.abs(material.advantage)}
                </span>
              )}
            </div>
          </div>
        </section>

        {/* Right Panel: Review Report OR Mode Switcher, ELO, Actions & History */}
        <aside className="flex flex-col gap-4">
          {reviewActive ? (
            <div className="flex flex-col gap-3">
              {/* Review Header Card */}
              <div className="rounded-2xl border border-emerald-500/40 bg-white p-4 shadow-sm dark:bg-[#151921]">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-emerald-500" />
                    <h2 className="font-display text-base font-black text-slate-900 dark:text-white">
                      {isAr ? 'مراجعة المباراة' : 'Game Review'}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setReviewActive(false);
                      setReviewPlaying(false);
                    }}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-white/15 dark:text-slate-300 dark:hover:bg-white/10 cursor-pointer"
                    aria-label="Exit Review"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {reviewData && (
                  <>
                    {/* Accuracy Scores */}
                    <div className="mt-3 grid grid-cols-2 gap-2.5">
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center dark:border-white/10 dark:bg-white/5">
                        <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                          {isAr ? 'دقة الأبيض' : 'White Accuracy'}
                        </p>
                        <p className="mt-1 font-mono text-2xl font-black text-slate-900 dark:text-white tabular-nums">
                          {reviewData.whiteAccuracy}%
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-700 bg-slate-900 p-3 text-center text-white">
                        <p className="text-[11px] font-bold text-slate-300">
                          {isAr ? 'دقة الأسود' : 'Black Accuracy'}
                        </p>
                        <p className="mt-1 font-mono text-2xl font-black text-emerald-300 tabular-nums">
                          {reviewData.blackAccuracy}%
                        </p>
                      </div>
                    </div>

                    {/* Interactive Eval Sparkline Graph */}
                    <div className="mt-3 rounded-xl bg-slate-950 p-2" dir="ltr">
                      <svg viewBox="0 0 280 56" className="h-14 w-full">
                        <line x1="0" y1="28" x2="280" y2="28" stroke="#475569" strokeWidth="0.8" strokeDasharray="3,3" />
                        <path
                          d={(() => {
                            const n = Math.max(1, reviewData.evalSeries.length - 1);
                            const pts = reviewData.evalSeries.map((ev, idx) => {
                              const x = (idx / n) * 280;
                              const wp = cpToWinProb(ev);
                              const y = 54 - (wp / 100) * 52;
                              return `${x.toFixed(1)},${y.toFixed(1)}`;
                            });
                            return `M 0,56 L ${pts.join(' L ')} L 280,56 Z`;
                          })()}
                          fill="rgba(248, 250, 252, 0.25)"
                        />
                        <polyline
                          fill="none"
                          stroke="#f8fafc"
                          strokeWidth="1.6"
                          points={(() => {
                            const n = Math.max(1, reviewData.evalSeries.length - 1);
                            return reviewData.evalSeries
                              .map((ev, idx) => {
                                const x = (idx / n) * 280;
                                const wp = cpToWinProb(ev);
                                const y = 54 - (wp / 100) * 52;
                                return `${x.toFixed(1)},${y.toFixed(1)}`;
                              })
                              .join(' ');
                          })()}
                        />
                        {reviewData.evalSeries.length > 1 && (() => {
                          const n = reviewData.evalSeries.length - 1;
                          const cx = (reviewIndex / n) * 280;
                          const cy = 54 - (cpToWinProb(reviewData.evalSeries[reviewIndex] ?? 0) / 100) * 52;
                          const dotColor = currentReviewedMove
                            ? CLASSIFICATION_META[currentReviewedMove.classification].colorHex
                            : '#38bdf8';
                          return <circle cx={cx} cy={cy} r="4" fill={dotColor} stroke="#0f172a" strokeWidth="1.5" />;
                        })()}
                      </svg>
                    </div>

                    {/* Selected Move Coaching Card */}
                    <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-white/10 dark:bg-black/30">
                      {currentReviewedMove ? (
                        (() => {
                          const meta = CLASSIFICATION_META[currentReviewedMove.classification];
                          const moveNum = Math.ceil(currentReviewedMove.ply / 2);
                          return (
                            <>
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`inline-flex h-7 min-w-[28px] items-center justify-center rounded-full px-1.5 text-xs font-black ${meta.badgeBg}`}
                                  >
                                    {meta.symbol}
                                  </span>
                                  <div>
                                    <p className={`text-xs font-black ${meta.textClass}`}>
                                      {moveNum}. {currentReviewedMove.color === 'b' ? '... ' : ''}
                                      <span dir="ltr" className="font-mono">{currentReviewedMove.san}</span> —{' '}
                                      {isAr ? meta.labelAr : meta.labelEn}
                                    </p>
                                    <p className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                                      {isAr ? `الدقة: ${currentReviewedMove.accuracy}%` : `Accuracy: ${currentReviewedMove.accuracy}%`}
                                    </p>
                                  </div>
                                </div>
                                <span
                                  className="rounded-lg bg-slate-900 px-2 py-0.5 font-mono text-xs font-black text-white"
                                  dir="ltr"
                                >
                                  {currentEvalLabel}
                                </span>
                              </div>
                              <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                                {isAr ? currentReviewedMove.noteAr : currentReviewedMove.noteEn}
                              </p>
                              {currentReviewedMove.classification !== 'best' &&
                                currentReviewedMove.classification !== 'brilliant' &&
                                currentReviewedMove.classification !== 'book' && (
                                  <p className="mt-1.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                                    {isAr
                                      ? `أفضل نقلة: ${currentReviewedMove.bestMoveSan} (السهم الأخضر)`
                                      : `Best move: ${currentReviewedMove.bestMoveSan} (green arrow)`}
                                  </p>
                                )}
                            </>
                          );
                        })()
                      ) : (
                        <p className="text-center text-xs text-slate-500 dark:text-slate-400">
                          {isAr
                            ? 'نقطة البداية — اضغط السهم التالي لمراجعة كل نقلة.'
                            : 'Starting position — press Next to review every move.'}
                        </p>
                      )}
                    </div>

                    {/* Playback Controls */}
                    <div className="mt-3 grid grid-cols-5 gap-1.5" dir="ltr">
                      <button
                        type="button"
                        onClick={() => {
                          setReviewPlaying(false);
                          setReviewIndex(0);
                        }}
                        className="flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-white/12 dark:bg-white/5 dark:text-slate-200 cursor-pointer"
                        aria-label="First move"
                      >
                        <ChevronsLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setReviewPlaying(false);
                          setReviewIndex((i) => Math.max(0, i - 1));
                        }}
                        className="flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-white/12 dark:bg-white/5 dark:text-slate-200 cursor-pointer"
                        aria-label="Previous move"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (reviewIndex >= reviewData.moves.length) setReviewIndex(0);
                          setReviewPlaying((p) => !p);
                        }}
                        className="flex h-10 items-center justify-center rounded-xl bg-emerald-500 text-slate-950 hover:bg-emerald-400 cursor-pointer"
                        aria-label={reviewPlaying ? 'Pause' : 'Play'}
                      >
                        {reviewPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setReviewPlaying(false);
                          setReviewIndex((i) => Math.min(reviewData.moves.length, i + 1));
                        }}
                        className="flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-white/12 dark:bg-white/5 dark:text-slate-200 cursor-pointer"
                        aria-label="Next move"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setReviewPlaying(false);
                          setReviewIndex(reviewData.moves.length);
                        }}
                        className="flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-white/12 dark:bg-white/5 dark:text-slate-200 cursor-pointer"
                        aria-label="Last move"
                      >
                        <ChevronsRight className="h-4 w-4" />
                      </button>
                    </div>
                  </>
                )}
              </div>

              {/* Classification Counts Table (Chess.com Breakdown) */}
              {reviewData && (
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#151921]">
                  <div className="mb-2 grid grid-cols-[1fr_36px_28px_36px] items-center gap-1 text-[10px] font-bold text-slate-400">
                    <span>{isAr ? 'التصنيف' : 'Type'}</span>
                    <span className="text-center">{isAr ? 'أبيض' : 'W'}</span>
                    <span />
                    <span className="text-center">{isAr ? 'أسود' : 'B'}</span>
                  </div>
                  <div className="flex flex-col gap-1">
                    {REVIEW_SUMMARY_ORDER.map((cid) => {
                      const meta = CLASSIFICATION_META[cid];
                      const wc = reviewData.whiteCounts[cid];
                      const bc = reviewData.blackCounts[cid];
                      return (
                        <div
                          key={cid}
                          className="grid grid-cols-[1fr_36px_28px_36px] items-center gap-1 rounded-lg px-1.5 py-1 text-xs odd:bg-slate-50 dark:odd:bg-white/4"
                        >
                          <span className={`font-bold ${meta.textClass}`}>
                            {isAr ? meta.labelAr : meta.labelEn}
                          </span>
                          <span className="text-center font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                            {wc}
                          </span>
                          <span
                            className={`mx-auto flex h-5 min-w-[20px] items-center justify-center rounded-full px-1 text-[9px] font-black ${meta.badgeBg}`}
                          >
                            {meta.symbol}
                          </span>
                          <span className="text-center font-mono font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                            {bc}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Clickable Annotated Move List */}
              {reviewData && (
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#151921]">
                  <p className="mb-2 text-xs font-bold text-slate-700 dark:text-slate-300">
                    {isAr ? 'سجل النقلات المقيّم' : 'Evaluated Moves'}
                  </p>
                  <div className="max-h-48 overflow-y-auto rounded-xl bg-slate-50 p-2 font-mono text-xs dark:bg-black/35" dir="ltr">
                    {Array.from({ length: Math.ceil(reviewData.moves.length / 2) }, (_, pairIdx) => {
                      const wm = reviewData.moves[pairIdx * 2];
                      const bm = reviewData.moves[pairIdx * 2 + 1];
                      return (
                        <div key={pairIdx} className="grid grid-cols-[24px_1fr_1fr] items-center gap-1 py-0.5">
                          <span className="text-slate-400">{pairIdx + 1}.</span>
                          {wm && (
                            <button
                              type="button"
                              onClick={() => {
                                setReviewPlaying(false);
                                setReviewIndex(wm.ply);
                              }}
                              className={`flex items-center justify-between rounded px-1.5 py-0.5 text-left cursor-pointer ${
                                reviewIndex === wm.ply
                                  ? 'bg-emerald-500/25 font-black text-emerald-700 dark:text-emerald-200'
                                  : 'hover:bg-black/5 dark:hover:bg-white/10 text-slate-900 dark:text-slate-100'
                              }`}
                            >
                              <span>{wm.san}</span>
                              <span
                                className={`flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[8px] font-black ${CLASSIFICATION_META[wm.classification].badgeBg}`}
                              >
                                {CLASSIFICATION_META[wm.classification].symbol}
                              </span>
                            </button>
                          )}
                          {bm ? (
                            <button
                              type="button"
                              onClick={() => {
                                setReviewPlaying(false);
                                setReviewIndex(bm.ply);
                              }}
                              className={`flex items-center justify-between rounded px-1.5 py-0.5 text-left cursor-pointer ${
                                reviewIndex === bm.ply
                                  ? 'bg-emerald-500/25 font-black text-emerald-700 dark:text-emerald-200'
                                  : 'hover:bg-black/5 dark:hover:bg-white/10 text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              <span>{bm.san}</span>
                              <span
                                className={`flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[8px] font-black ${CLASSIFICATION_META[bm.classification].badgeBg}`}
                              >
                                {CLASSIFICATION_META[bm.classification].symbol}
                              </span>
                            </button>
                          ) : (
                            <span />
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => startNewGame()}
                    className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-2.5 text-xs font-black text-slate-950 hover:bg-amber-400 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>{isAr ? 'مباراة جديدة' : 'New Game'}</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Play Mode Toggle: vs AI vs Local 2 Players (Same Device) */}
              <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-white/10 dark:bg-[#151921]">
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => startNewGame(sideChoice, 'ai')}
                    className={`rounded-xl py-2.5 text-xs font-bold transition-colors cursor-pointer ${
                      gameMode === 'ai'
                        ? 'bg-amber-500 text-slate-950 shadow-sm'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-white/6 dark:text-slate-300 dark:hover:bg-white/12'
                    }`}
                  >
                    {isAr ? 'ضد الكمبيوتر (ELO)' : 'vs AI (ELO)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => startNewGame('w', 'pvp')}
                    className={`rounded-xl py-2.5 text-xs font-bold transition-colors cursor-pointer ${
                      gameMode === 'pvp'
                        ? 'bg-sky-500 text-slate-950 shadow-sm'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-white/6 dark:text-slate-300 dark:hover:bg-white/12'
                    }`}
                  >
                    {isAr ? 'لاعبين (نفس الجهاز)' : '2 Players (Local)'}
                  </button>
                </div>
                {gameMode === 'pvp' && (
                  <label className="mt-2.5 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 dark:bg-black/30 dark:text-slate-200 cursor-pointer">
                    <span>{isAr ? 'تدوير الرقعة تلقائياً مع كل دور' : 'Auto-flip board each turn'}</span>
                    <input
                      type="checkbox"
                      checked={autoFlip}
                      onChange={(e) => setAutoFlip(e.target.checked)}
                      className="h-4 w-4 accent-sky-500 cursor-pointer"
                    />
                  </label>
                )}
              </div>

              {/* ELO 500–3000 Selector Card (AI mode only) */}
              {gameMode === 'ai' && (
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#151921]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    {isAr ? 'قوة الذكاء (ELO)' : 'AI Strength (ELO)'}
                  </span>
                  <span className={`text-xs font-black ${tierMeta.colorClass}`}>
                    {isAr ? tierMeta.labelAr : tierMeta.labelEn}
                  </span>
                </div>

                <div className="mt-2.5 flex items-center justify-between gap-2" dir="ltr">
                  <button
                    type="button"
                    onClick={() => stepElo(-100)}
                    disabled={elo <= 500}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 disabled:opacity-40 dark:border-white/12 dark:bg-white/5 dark:text-white dark:hover:bg-white/12 cursor-pointer"
                    aria-label="Decrease ELO by 100"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <div className="text-center">
                    <p className="font-mono text-3xl font-black leading-none text-amber-600 dark:text-amber-400 tabular-nums">
                      {elo}
                    </p>
                    <p className="mt-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                      500 – 3000 (+100)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => stepElo(100)}
                    disabled={elo >= 3000}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 disabled:opacity-40 dark:border-white/12 dark:bg-white/5 dark:text-white dark:hover:bg-white/12 cursor-pointer"
                    aria-label="Increase ELO by 100"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <input
                  type="range"
                  min={500}
                  max={3000}
                  step={100}
                  value={elo}
                  onChange={(e) => setElo(Number(e.target.value))}
                  className="mt-3 w-full accent-amber-500 cursor-pointer"
                  aria-label="Select ELO"
                />

                {/* Quick Presets */}
                <div className="mt-2.5 grid grid-cols-6 gap-1" dir="ltr">
                  {PRESET_ELOS.map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setElo(v)}
                      className={`rounded-lg py-1 font-mono text-[10px] font-bold transition-colors cursor-pointer ${
                        elo === v
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-white/8 dark:text-slate-300 dark:hover:bg-white/15'
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>

                {/* Dropdown with EVERY single 100 step from 500 to 3000 */}
                <select
                  value={elo}
                  onChange={(e) => setElo(Number(e.target.value))}
                  className="mt-2.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs font-bold text-slate-900 dark:border-white/12 dark:bg-black/40 dark:text-slate-100"
                >
                  {CHESS_ELO_OPTIONS.map((val) => {
                    const tm = getEloTierMeta(val);
                    return (
                      <option key={val} value={val}>
                        {val} — {isAr ? tm.labelAr : tm.labelEn}
                      </option>
                    );
                  })}
                </select>

                {stats.highestEloBeaten > 0 && (
                  <p className="mt-2.5 text-center text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                    {isAr ? `أعلى ELO هزمته: ${stats.highestEloBeaten}` : `Highest ELO Beaten: ${stats.highestEloBeaten}`}
                  </p>
                )}
              </div>
              )}

              {/* Side & Theme Controls */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#151921]">
                {gameMode === 'ai' && (
                  <>
                    <p className="mb-2 text-xs font-bold text-slate-700 dark:text-slate-300">
                      {isAr ? 'اختر لونك' : 'Play As'}
                    </p>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: 'w', labelAr: 'أبيض', labelEn: 'White' },
                          { id: 'b', labelAr: 'أسود', labelEn: 'Black' },
                          { id: 'random', labelAr: 'عشوائي', labelEn: 'Random' },
                        ] as const
                      ).map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => {
                            setSideChoice(s.id);
                            startNewGame(s.id);
                          }}
                          className={`rounded-xl border py-2 text-xs font-bold transition-colors cursor-pointer ${
                            sideChoice === s.id
                              ? 'border-amber-500 bg-amber-500 text-slate-950'
                              : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-amber-400 dark:border-white/10 dark:bg-white/5 dark:text-slate-200'
                          }`}
                        >
                          {isAr ? s.labelAr : s.labelEn}
                        </button>
                      ))}
                    </div>
                  </>
                )}

                <p className="mb-2 mt-3.5 text-xs font-bold text-slate-700 dark:text-slate-300">
                  {isAr ? 'شكل الرقعة' : 'Board Theme'}
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['wood', 'emerald', 'slate'] as const).map((tid) => (
                    <button
                      key={tid}
                      type="button"
                      onClick={() => setBoardTheme(tid)}
                      className={`rounded-xl border py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
                        boardTheme === tid
                          ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300'
                      }`}
                    >
                      {isAr ? BOARD_THEMES[tid].labelAr : BOARD_THEMES[tid].labelEn}
                    </button>
                  ))}
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleUndo}
                    disabled={moveList.length === 0 || aiThinking}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-white/12 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/12 cursor-pointer"
                  >
                    <Undo2 className="h-3.5 w-3.5" />
                    <span>{isAr ? 'تراجع' : 'Undo'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleHint}
                    disabled={isGameOver || aiThinking || (gameMode === 'ai' && turn !== playerColor)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-sky-400/50 bg-sky-50 py-2 text-xs font-bold text-sky-700 hover:bg-sky-100 disabled:opacity-40 dark:bg-sky-950/40 dark:text-sky-300 dark:hover:bg-sky-900/50 cursor-pointer"
                  >
                    <Lightbulb className="h-3.5 w-3.5" />
                    <span>{isAr ? 'تلميح' : 'Hint'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFlipped((f) => !f)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-white/12 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/12 cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>{isAr ? 'قلب الرقعة' : 'Flip'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => startNewGame()}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 py-2 text-xs font-black text-slate-950 hover:bg-amber-400 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>{isAr ? 'لعبة جديدة' : 'New Game'}</span>
                  </button>
                </div>

                {moveList.length >= 2 && (
                  <button
                    type="button"
                    onClick={handleStartReview}
                    className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-500 py-2.5 text-xs font-black text-slate-950 hover:bg-emerald-400 cursor-pointer"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>{isAr ? 'مراجعة المباراة (تحليل النقلات)' : 'Game Review (Analyze Moves)'}</span>
                  </button>
                )}
              </div>

              {/* Move History */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#151921]">
                <p className="mb-2 text-xs font-bold text-slate-700 dark:text-slate-300">
                  {isAr ? 'سجل النقلات' : 'Move History'}
                </p>
                <div className="max-h-44 overflow-y-auto rounded-xl bg-slate-50 p-2 font-mono text-xs dark:bg-black/35" dir="ltr">
                  {movePairs.length === 0 ? (
                    <p className="py-4 text-center text-[11px] text-slate-400">
                      {isAr ? 'ابدأ بأول نقلة!' : 'Make your first move!'}
                    </p>
                  ) : (
                    <div className="flex flex-col gap-0.5">
                      {movePairs.map((pair) => (
                        <div key={pair.num} className="grid grid-cols-[28px_1fr_1fr] gap-2 rounded px-1.5 py-0.5 odd:bg-black/5 dark:odd:bg-white/5">
                          <span className="text-slate-400">{pair.num}.</span>
                          <span className="font-bold text-slate-900 dark:text-slate-100">{pair.w}</span>
                          <span className="font-bold text-slate-600 dark:text-slate-300">{pair.b ?? ''}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </aside>
      </div>
    </main>
  );
}
