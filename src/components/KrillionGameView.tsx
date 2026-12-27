import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Calendar,
  CheckCircle2,
  Compass,
  Gem,
  Pickaxe,
  RotateCcw,
  Shuffle,
  Sparkles,
  Timer,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { GAMES } from '../data/games';
import {
  buildKrillionRun,
  getKrillionDayKey,
  getLayerForDepth,
  getRarerSuggestions,
  getTimeUntilNextKrillionRotation,
  KRILLION_BY_GAME,
  KRILLION_QUESTIONS_PER_RUN,
  KRILLION_TOTAL_PROMPTS,
  matchKrillionAnswer,
  RARITY_META,
  type KrillionAnswer,
  type KrillionPrompt,
  type KrillionRarity,
  type KrillionRunMode,
} from '../data/krillion';
import type { Language } from '../types';
import { GameCover } from './GameCover';
import { KrillionCharacterDrill } from './KrillionCharacterDrill';
import { KrillionDrillStage } from './KrillionDrillStage';

interface KrillionGameViewProps {
  lang: Language;
  initialGameId: string | null;
  bests: Record<string, number>;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onRecordBest: (gameId: string, depth: number) => { isNewBest: boolean };
  onBackHome: () => void;
}

interface RunItem {
  gameId: string;
  prompt: KrillionPrompt;
}

interface RoundResult {
  gameId: string;
  prompt: KrillionPrompt;
  userInput: string;
  matched: KrillionAnswer | null;
  depthEarned: number;
  timedOut: boolean;
}

const MAX_ATTEMPTS = 2;
const QUESTION_TIME_SECONDS = 20;
const AUTO_NEXT_TIMEOUT_MS = 2400;
const AUTO_NEXT_ANSWER_MS = 4400;

const RARITY_ORDER: KrillionRarity[] = ['legendary', 'epic', 'rare', 'uncommon', 'common'];

const RARITY_DOT_COLOR: Record<KrillionRarity, string> = {
  common: 'bg-slate-400',
  uncommon: 'bg-emerald-500',
  rare: 'bg-sky-500',
  epic: 'bg-purple-500',
  legendary: 'bg-amber-400',
};

function playDrillTone(rarity: KrillionRarity | 'miss' | 'wrong', enabled: boolean) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    if (rarity === 'wrong' || rarity === 'miss') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.16);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.2);
      return;
    }

    const chordMap: Record<KrillionRarity, number[]> = {
      common: [320, 400],
      uncommon: [360, 450, 540],
      rare: [420, 525, 630],
      epic: [440, 554, 659, 880],
      legendary: [523, 659, 784, 1046, 1318],
    };
    const notes = chordMap[rarity];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = rarity === 'legendary' ? 'triangle' : 'sine';
      const t = now + idx * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.07, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.28);
    });
  } catch {
    // ignore audio context restrictions
  }
}

export function KrillionGameView({
  lang,
  initialGameId,
  bests,
  soundEnabled,
  onToggleSound,
  onRecordBest,
  onBackHome,
}: KrillionGameViewProps) {
  const isAr = lang === 'ar';
  const BackArrow = isAr ? ArrowRight : ArrowLeft;
  const ForwardArrow = isAr ? ArrowLeft : ArrowRight;

  const [selectedId, setSelectedId] = useState<string | 'mix' | null>(initialGameId);
  const [runMode, setRunMode] = useState<KrillionRunMode>('daily');
  const [runItems, setRunItems] = useState<RunItem[]>(() =>
    initialGameId ? buildKrillionRun(initialGameId, 'daily') : []
  );
  const [roundIdx, setRoundIdx] = useState(0);
  const [attemptsLeft, setAttemptsLeft] = useState(MAX_ATTEMPTS);
  const [inputVal, setInputVal] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [currentResult, setCurrentResult] = useState<RoundResult | null>(null);
  const [history, setHistory] = useState<RoundResult[]>([]);
  const [totalDepth, setTotalDepth] = useState(0);
  const [isDrilling, setIsDrilling] = useState(false);
  const [lastEarned, setLastEarned] = useState(0);
  const [lastRarity, setLastRarity] = useState<KrillionRarity | null>(null);
  const [timeLeft, setTimeLeft] = useState(QUESTION_TIME_SECONDS);
  const [autoProgress, setAutoProgress] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const [isNewBest, setIsNewBest] = useState(false);
  const [rotationCountdown, setRotationCountdown] = useState(() =>
    getTimeUntilNextKrillionRotation()
  );
  const todayKey = useMemo(() => getKrillionDayKey(), []);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const drillTimerRef = useRef<number | null>(null);
  const autoNextRef = useRef<number | null>(null);

  const gameById = useMemo(
    () => Object.fromEntries(GAMES.map((g) => [g.id, g])),
    []
  );

  const activeItem = runItems[roundIdx] ?? null;
  const activeGame = activeItem ? gameById[activeItem.gameId] : null;
  const selectedGameObj =
    selectedId && selectedId !== 'mix' ? gameById[selectedId] : null;

  useEffect(() => {
    return () => {
      if (drillTimerRef.current) window.clearTimeout(drillTimerRef.current);
      if (autoNextRef.current) window.clearTimeout(autoNextRef.current);
    };
  }, []);

  useEffect(() => {
    if (selectedId && !currentResult && !isFinished) {
      inputRef.current?.focus();
    }
  }, [selectedId, roundIdx, currentResult, isFinished]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setRotationCountdown(getTimeUntilNextKrillionRotation());
    }, 60_000);
    return () => window.clearInterval(id);
  }, []);

  const startRun = useCallback((targetId: string | 'mix', mode: KrillionRunMode = runMode) => {
    if (autoNextRef.current) window.clearTimeout(autoNextRef.current);
    if (drillTimerRef.current) window.clearTimeout(drillTimerRef.current);
    const items = buildKrillionRun(targetId, mode);
    setRunMode(mode);
    setSelectedId(targetId);
    setRunItems(items);
    setRoundIdx(0);
    setAttemptsLeft(MAX_ATTEMPTS);
    setTimeLeft(QUESTION_TIME_SECONDS);
    setAutoProgress(0);
    setInputVal('');
    setFeedback(null);
    setCurrentResult(null);
    setHistory([]);
    setTotalDepth(0);
    setIsDrilling(false);
    setLastEarned(0);
    setLastRarity(null);
    setIsFinished(false);
    setIsNewBest(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [runMode]);

  const triggerDrillEffect = useCallback((earned: number, rarity: KrillionRarity | null) => {
    setTotalDepth((prev) => prev + earned);
    setLastEarned(earned);
    setLastRarity(rarity);
    if (earned > 0) {
      setIsDrilling(true);
      if (drillTimerRef.current) window.clearTimeout(drillTimerRef.current);
      drillTimerRef.current = window.setTimeout(() => setIsDrilling(false), 1800);
    }
  }, []);

  const finalizeRound = useCallback(
    (result: RoundResult) => {
      setCurrentResult(result);
      setHistory((prev) => [...prev, result]);
      triggerDrillEffect(result.depthEarned, result.matched?.rarity ?? null);
      if (result.matched) {
        playDrillTone(result.matched.rarity, soundEnabled);
      } else {
        playDrillTone('miss', soundEnabled);
      }
    },
    [soundEnabled, triggerDrillEffect]
  );

  const handleSubmit = useCallback(
    (e?: React.FormEvent) => {
      if (e) e.preventDefault();
      if (!activeItem || currentResult || isFinished) return;
      const trimmed = inputVal.trim();
      if (!trimmed) {
        setFeedback(
          isAr ? 'اكتب إجابتك أولاً ثم اضغط احفر!' : 'Type an answer first, then drill!'
        );
        return;
      }

      const matched = matchKrillionAnswer(trimmed, activeItem.prompt);
      if (matched) {
        setFeedback(null);
        finalizeRound({
          gameId: activeItem.gameId,
          prompt: activeItem.prompt,
          userInput: trimmed,
          matched,
          depthEarned: matched.depth,
          timedOut: false,
        });
        return;
      }

      const remaining = attemptsLeft - 1;
      if (remaining > 0) {
        setAttemptsLeft(remaining);
        playDrillTone('wrong', soundEnabled);
        setFeedback(
          isAr
            ? 'ما لقينا هذي الإجابة في القائمة — جرّب إجابة ثانية بسرعة (تبقى محاولة واحدة).'
            : "Not on the list — quickly try another answer (1 try left)."
        );
        inputRef.current?.select();
      } else {
        setFeedback(null);
        finalizeRound({
          gameId: activeItem.gameId,
          prompt: activeItem.prompt,
          userInput: trimmed,
          matched: null,
          depthEarned: 0,
          timedOut: false,
        });
      }
    },
    [activeItem, attemptsLeft, currentResult, finalizeRound, inputVal, isAr, isFinished, soundEnabled]
  );

  const handleNext = useCallback(() => {
    if (autoNextRef.current) {
      window.clearTimeout(autoNextRef.current);
      autoNextRef.current = null;
    }
    if (!currentResult || !selectedId) return;
    if (roundIdx + 1 >= runItems.length) {
      const saved = onRecordBest(selectedId, totalDepth);
      setIsNewBest(saved.isNewBest);
      setIsFinished(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setRoundIdx((i) => i + 1);
    setAttemptsLeft(MAX_ATTEMPTS);
    setTimeLeft(QUESTION_TIME_SECONDS);
    setAutoProgress(0);
    setInputVal('');
    setFeedback(null);
    setCurrentResult(null);
  }, [currentResult, onRecordBest, roundIdx, runItems.length, selectedId, totalDepth]);

  // 20-second countdown timer per active prompt
  useEffect(() => {
    if (!selectedId || !activeItem || currentResult || isFinished) return;
    const interval = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [selectedId, activeItem, currentResult, isFinished, roundIdx]);

  // Trigger timeout animation & auto-advance when timer hits 0
  useEffect(() => {
    if (!selectedId || !activeItem || currentResult || isFinished || timeLeft > 0) return;
    setFeedback(null);
    finalizeRound({
      gameId: activeItem.gameId,
      prompt: activeItem.prompt,
      userInput: inputVal.trim(),
      matched: null,
      depthEarned: 0,
      timedOut: true,
    });
  }, [selectedId, activeItem, currentResult, isFinished, timeLeft, finalizeRound, inputVal]);

  // Auto-advance progress bar after reveal (faster for timeout animation)
  useEffect(() => {
    if (!currentResult || isFinished) return;
    const duration = currentResult.timedOut ? AUTO_NEXT_TIMEOUT_MS : AUTO_NEXT_ANSWER_MS;
    const startTime = Date.now();
    setAutoProgress(0);

    const tick = window.setInterval(() => {
      const pct = Math.min(100, ((Date.now() - startTime) / duration) * 100);
      setAutoProgress(pct);
    }, 60);

    autoNextRef.current = window.setTimeout(() => {
      handleNext();
    }, duration);

    return () => {
      window.clearInterval(tick);
      if (autoNextRef.current) window.clearTimeout(autoNextRef.current);
    };
  }, [currentResult, isFinished, handleNext]);

  useEffect(() => {
    if (!currentResult || isFinished) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [currentResult, handleNext, isFinished]);

  const currentLayer = getLayerForDepth(totalDepth);

  const rarityCounts = useMemo(() => {
    const counts: Record<KrillionRarity, number> = {
      common: 0,
      uncommon: 0,
      rare: 0,
      epic: 0,
      legendary: 0,
    };
    for (const r of history) {
      if (r.matched) counts[r.matched.rarity] += 1;
    }
    return counts;
  }, [history]);

  // ─────────────────────────────────────────────
  // HUB VIEW: pick any of the 20 games or Random Mix
  // ─────────────────────────────────────────────
  if (!selectedId || runItems.length === 0) {
    const mixBest = bests['mix'] ?? 0;
    const playedGames = GAMES.filter((g) => (bests[g.id] ?? 0) > 0).length;

    return (
      <main className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 cursor-pointer"
          >
            <BackArrow className="h-4 w-4" aria-hidden="true" />
            <span>{isAr ? 'العودة للرئيسية' : 'Back to Home'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-[#151921] dark:text-slate-200 cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
        </div>

        {/* Hero Banner */}
        <section className="overflow-hidden rounded-2xl border border-amber-500/30 bg-gradient-to-br from-stone-900 via-amber-950 to-slate-950 p-6 text-white shadow-sm sm:p-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-2 rounded-lg bg-amber-500/20 px-3 py-1 text-xs font-bold text-amber-300 ring-1 ring-amber-400/30">
                  <Pickaxe className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {isAr
                      ? `كريليون · ${KRILLION_TOTAL_PROMPTS} سؤال (${KRILLION_QUESTIONS_PER_RUN} بكل جولة)`
                      : `Krillion · ${KRILLION_TOTAL_PROMPTS} Prompts (${KRILLION_QUESTIONS_PER_RUN}/run)`}
                  </span>
                </div>
                <div className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300 ring-1 ring-emerald-400/30">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {isAr
                      ? `تتجدد يومياً · بعد ${rotationCountdown.hours}س ${rotationCountdown.minutes}د`
                      : `Rotates daily · ${rotationCountdown.hours}h ${rotationCountdown.minutes}m`}
                  </span>
                </div>
              </div>
              <h1 className="font-display mt-3 text-3xl font-bold sm:text-4xl">
                {isAr ? 'كل ما كانت إجابتك أندر… حفرت أعمق!' : 'The Rarer Your Answer, The Deeper You Dig!'}
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-amber-100/80 sm:text-base">
                {isAr
                  ? `أسئلة اليوم (${todayKey}) تتبدل تلقائياً كل يوم من بنك ضخم يضم ${KRILLION_TOTAL_PROMPTS} سؤال عبر ${GAMES.length} لعبة — كل إجابة لها نسبة لاعبين، وكل ما قلت النسبة زادت نقاطك وحفارتك نزلت أعمق!`
                  : `Today's lineup (${todayKey}) rotates automatically every day from a ${KRILLION_TOTAL_PROMPTS}-prompt bank across ${GAMES.length} games — rarer answers earn bigger points and drill deeper!`}
              </p>

              <div className="mt-5 flex flex-wrap gap-2 text-xs">
                {RARITY_ORDER.map((rar) => (
                  <span
                    key={rar}
                    className={`rounded-md border px-2.5 py-1 font-semibold ${RARITY_META[rar].badgeClass}`}
                  >
                    {isAr ? RARITY_META[rar].labelAr : RARITY_META[rar].labelEn}{' '}
                    <span className="font-mono tabular-nums opacity-85" dir="ltr">
                      +{RARITY_META[rar].depthRange[0]}–{RARITY_META[rar].depthRange[1]}
                    </span>
                  </span>
                ))}
              </div>
            </div>

            <div className="flex shrink-0 flex-col gap-3 sm:flex-row lg:flex-col">
              {/* Mode Toggle: Daily Auto-Rotated vs Fresh Random */}
              <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-white/10 p-1 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setRunMode('daily')}
                  className={`rounded-lg px-3 py-2 transition-colors cursor-pointer ${
                    runMode === 'daily'
                      ? 'bg-amber-500 text-slate-950 shadow-sm'
                      : 'text-amber-100/80 hover:text-white'
                  }`}
                >
                  {isAr ? 'أسئلة اليوم' : 'Daily Set'}
                </button>
                <button
                  type="button"
                  onClick={() => setRunMode('random')}
                  className={`rounded-lg px-3 py-2 transition-colors cursor-pointer ${
                    runMode === 'random'
                      ? 'bg-amber-500 text-slate-950 shadow-sm'
                      : 'text-amber-100/80 hover:text-white'
                  }`}
                >
                  {isAr ? 'عشوائي جديد' : 'Fresh Random'}
                </button>
              </div>
              <button
                type="button"
                onClick={() => startRun('mix', runMode)}
                className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400 active:scale-[0.98] cursor-pointer whitespace-nowrap"
              >
                <Shuffle className="h-4 w-4" aria-hidden="true" />
                <span>
                  {runMode === 'daily'
                    ? isAr
                      ? 'كوكتيل اليوم (7 أسئلة)'
                      : "Today's Mix (7 Prompts)"
                    : isAr
                      ? 'تحدي عشوائي (7 أسئلة)'
                      : 'Random Mix (7 Prompts)'}
                </span>
              </button>
              <div className="flex items-center justify-between gap-4 rounded-xl bg-white/8 px-4 py-2.5 text-xs text-amber-100/90">
                <span>{isAr ? 'أفضل عمق بالعشوائي:' : 'Best Mix Depth:'}</span>
                <span className="font-mono text-sm font-bold tabular-nums text-amber-300" dir="ltr">
                  {mixBest > 0 ? `${mixBest}m` : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 rounded-xl bg-white/8 px-4 py-2 text-xs text-amber-100/80">
                <span>{isAr ? 'ألعاب جربتها:' : 'Games Played:'}</span>
                <span className="font-mono font-bold tabular-nums text-white" dir="ltr">
                  {playedGames} / {GAMES.length}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* All 20 Games Grid */}
        <section className="mt-10">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
                {isAr ? 'اختر لعبة لبدء الحفر' : 'Pick a Game to Drill'}
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {isAr
                  ? `جميع الألعاب الـ ${GAMES.length} تحتوي الآن على بنك موسّع (${KRILLION_TOTAL_PROMPTS} سؤالاً) — تُختار ${KRILLION_QUESTIONS_PER_RUN} أسئلة متجددة تلقائياً كل يوم`
                  : `All ${GAMES.length} games now include an expanded ${KRILLION_TOTAL_PROMPTS}-prompt bank — ${KRILLION_QUESTIONS_PER_RUN} fresh prompts rotate daily`}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {GAMES.map((game) => {
              const bestDepth = bests[game.id] ?? 0;
              const pack = KRILLION_BY_GAME[game.id];
              const promptCount = pack?.prompts.length ?? 0;
              const layer = bestDepth > 0 ? getLayerForDepth(bestDepth) : null;

              return (
                <button
                  key={game.id}
                  type="button"
                  onClick={() => startRun(game.id)}
                  className={`group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-500/70 hover:shadow-md dark:border-white/8 dark:bg-[#151921] dark:hover:border-amber-400/50 cursor-pointer ${
                    isAr ? 'text-right' : 'text-left'
                  }`}
                >
                  <GameCover game={game} className="aspect-[16/10] w-full">
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                    <div className={`absolute bottom-2.5 ${isAr ? 'right-3' : 'left-3'} inline-flex items-center gap-1.5 rounded-md bg-stone-950/80 px-2.5 py-1 text-[11px] font-bold text-amber-300 backdrop-blur-sm`}>
                      <Pickaxe className="h-3 w-3" aria-hidden="true" />
                      <span className="tabular-nums">
                        {isAr
                          ? `${promptCount} سؤال · ${KRILLION_QUESTIONS_PER_RUN}/يوم`
                          : `${promptCount} Qs · ${KRILLION_QUESTIONS_PER_RUN}/day`}
                      </span>
                    </div>
                  </GameCover>

                  <div className="flex flex-1 flex-col p-4">
                    <h3 className="font-display text-base font-bold text-slate-900 group-hover:text-amber-600 dark:text-slate-50 dark:group-hover:text-amber-300">
                      {isAr ? game.titleAr : game.titleEn}
                    </h3>
                    <p className="font-mono text-[11px] text-slate-500">
                      {isAr ? game.titleEn : game.titleAr}
                    </p>

                    <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-3 mt-4 text-xs dark:border-white/6">
                      {bestDepth > 0 && layer ? (
                        <span className="font-mono font-bold tabular-nums text-emerald-600 dark:text-emerald-400" dir="ltr">
                          {bestDepth}m / pts
                        </span>
                      ) : (
                        <span className="text-slate-400 dark:text-slate-500">
                          {isAr ? 'لم تُحفر بعد' : 'Not drilled'}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                        <span>{isAr ? 'ابدأ الحفر' : 'Drill'}</span>
                        <ForwardArrow className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </main>
    );
  }

  // ─────────────────────────────────────────────
  // FINISHED RUN SUMMARY (after 7 questions)
  // ─────────────────────────────────────────────
  if (isFinished) {
    const answeredCorrect = history.filter((h) => h.matched !== null).length;
    const prevBest = bests[selectedId] ?? totalDepth;
    const runTitle =
      selectedId === 'mix'
        ? isAr
          ? 'تحدي كريليون العشوائي'
          : 'Krillion Random Mix'
        : isAr
          ? selectedGameObj?.titleAr ?? ''
          : selectedGameObj?.titleEn ?? '';

    return (
      <main className="mx-auto max-w-4xl px-4 pb-20 pt-8 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-white/10 dark:bg-[#151921]">
          <div className="bg-gradient-to-br from-stone-900 via-amber-950 to-slate-950 p-6 text-center text-white sm:p-10">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/40">
              <Trophy className="h-8 w-8" aria-hidden="true" />
            </div>

            {isNewBest && (
              <p className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-amber-500 px-3.5 py-1 text-xs font-bold text-slate-950">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isAr ? 'رقم قياسي جديد!' : 'New Personal Best!'}</span>
              </p>
            )}

            <h1 className="font-display text-2xl font-bold sm:text-3xl">{runTitle}</h1>
            <p className="mt-1 text-sm text-amber-100/75">
              {isAr
                ? `وصلت إلى طبقة: ${currentLayer.labelAr}`
                : `Reached Layer: ${currentLayer.labelEn}`}
            </p>

            <div className="mt-6 flex flex-wrap items-baseline justify-center gap-x-6 gap-y-2">
              <div>
                <p className="font-mono text-5xl font-extrabold tabular-nums text-amber-400 sm:text-6xl" dir="ltr">
                  {totalDepth}
                </p>
                <p className="mt-1 text-xs font-semibold text-amber-100/80">
                  {isAr ? 'متر عمق / نقطة' : 'Meters Depth / Points'}
                </p>
              </div>
            </div>

            <div className="mx-auto mt-6 grid max-w-lg grid-cols-3 gap-3 rounded-xl bg-white/8 p-3.5 text-xs">
              <div>
                <p className="font-mono text-lg font-bold tabular-nums text-white" dir="ltr">
                  {answeredCorrect} / {runItems.length}
                </p>
                <p className="text-amber-100/70">{isAr ? 'إجابات صحيحة' : 'Correct'}</p>
              </div>
              <div>
                <p className="font-mono text-lg font-bold tabular-nums text-amber-300" dir="ltr">
                  {Math.max(prevBest, totalDepth)}
                </p>
                <p className="text-amber-100/70">{isAr ? 'أفضل نتيجة' : 'Best Score'}</p>
              </div>
              <div>
                <p className="font-mono text-lg font-bold tabular-nums text-purple-300" dir="ltr">
                  {rarityCounts.legendary + rarityCounts.epic}
                </p>
                <p className="text-amber-100/70">{isAr ? 'ملحمي/أسطوري' : 'Epic / Leg.'}</p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {RARITY_ORDER.map((rar) => (
                <span
                  key={rar}
                  className={`rounded-md border px-2.5 py-1 text-xs font-semibold tabular-nums ${RARITY_META[rar].badgeClass}`}
                >
                  {isAr ? RARITY_META[rar].labelAr : RARITY_META[rar].labelEn}: {rarityCounts[rar]}
                </span>
              ))}
            </div>
          </div>

          {/* Breakdown of all 7 questions */}
          <div className="p-6 sm:p-8">
            <h2 className="font-display mb-4 text-lg font-bold text-slate-900 dark:text-slate-50">
              {isAr ? 'ملخص أسئلتك السبعة' : 'Your 7-Round Breakdown'}
            </h2>
            <div className="space-y-3">
              {history.map((item, idx) => {
                const topRare = getRarerSuggestions(item.prompt, item.matched, 1)[0];
                return (
                  <div
                    key={`${item.prompt.id}-${idx}`}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-white/8 dark:bg-[#1B212C] sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        #{idx + 1} · {isAr ? item.prompt.promptAr : item.prompt.promptEn}
                      </p>
                      {item.matched ? (
                        <div className="mt-1.5 flex flex-wrap items-center gap-2">
                          <span className="font-display text-sm font-bold text-slate-900 dark:text-slate-50">
                            {isAr ? item.matched.displayAr : item.matched.displayEn}
                          </span>
                          <span
                            className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${RARITY_META[item.matched.rarity].badgeClass}`}
                          >
                            {isAr
                              ? RARITY_META[item.matched.rarity].labelAr
                              : RARITY_META[item.matched.rarity].labelEn}
                          </span>
                          <span className="font-mono text-xs text-slate-500 dark:text-slate-400" dir="ltr">
                            {item.matched.pickRate}%
                          </span>
                        </div>
                      ) : (
                        <p className="mt-1 text-sm font-medium text-rose-600 dark:text-rose-400">
                          {item.timedOut
                            ? isAr
                              ? 'انتهى الوقت (20ث)'
                              : 'Timed out (20s)'
                            : isAr
                              ? `غير مطابقة: ${item.userInput}`
                              : `Missed: ${item.userInput}`}
                          {topRare && (
                            <span className="ms-2 text-xs text-slate-500 dark:text-slate-400">
                              ({isAr ? 'مثال نادر:' : 'Rare gem:'}{' '}
                              {isAr ? topRare.displayAr : topRare.displayEn}{' '}
                              <span dir="ltr">{topRare.pickRate}%</span>)
                            </span>
                          )}
                        </p>
                      )}
                    </div>

                    <div className="shrink-0 font-mono text-base font-bold tabular-nums text-amber-600 dark:text-amber-400" dir="ltr">
                      +{item.depthEarned}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => startRun(selectedId, 'random')}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-amber-500 px-6 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
              >
                <Shuffle className="h-4 w-4" aria-hidden="true" />
                <span>{isAr ? '7 أسئلة عشوائية جديدة' : '7 Fresh Random Qs'}</span>
              </button>
              <button
                type="button"
                onClick={() => startRun(selectedId, 'daily')}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-amber-500/50 bg-amber-500/10 px-5 py-2.5 text-sm font-bold text-amber-700 hover:bg-amber-500/20 dark:text-amber-300 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>{isAr ? 'إعادة تشكيلة اليوم' : "Replay Today's Set"}</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-white/12 dark:bg-white/6 dark:text-slate-100 cursor-pointer"
              >
                <Compass className="h-4 w-4" aria-hidden="true" />
                <span>{isAr ? 'تغيير اللعبة' : 'Switch Game'}</span>
              </button>
              <button
                type="button"
                onClick={onBackHome}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-600 hover:text-slate-900 dark:border-white/8 dark:text-slate-300 cursor-pointer"
              >
                <span>{isAr ? 'الرئيسية' : 'Home'}</span>
              </button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  // ─────────────────────────────────────────────
  // ACTIVE 7-QUESTION DRILLING VIEW
  // ─────────────────────────────────────────────
  const rarerSuggestions =
    currentResult && activeItem
      ? getRarerSuggestions(activeItem.prompt, currentResult.matched, 3)
      : [];

  return (
    <main className="mx-auto max-w-6xl px-4 pb-20 pt-6 sm:px-6 lg:px-8">
      {/* Top Action Strip */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            if (autoNextRef.current) window.clearTimeout(autoNextRef.current);
            setSelectedId(null);
          }}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 cursor-pointer"
        >
          <BackArrow className="h-4 w-4" aria-hidden="true" />
          <span>{isAr ? 'كل ألعاب كريليون' : 'All Krillion Games'}</span>
        </button>

        <div className="flex items-center gap-2">
          {/* Live 20s Timer Pill */}
          <div
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
              !currentResult && timeLeft <= 5
                ? 'animate-pulse border-rose-500 bg-rose-500/15 text-rose-600 dark:text-rose-400'
                : !currentResult && timeLeft <= 9
                  ? 'border-orange-500/60 bg-orange-500/12 text-orange-700 dark:text-orange-300'
                  : 'border-slate-200 bg-white text-slate-700 dark:border-white/10 dark:bg-[#151921] dark:text-slate-200'
            }`}
          >
            <Timer className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="font-mono tabular-nums" dir="ltr">
              {currentResult ? '—' : `${timeLeft}s`}
            </span>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-700 dark:text-amber-300">
            <Pickaxe className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="font-mono tabular-nums" dir="ltr">
              {totalDepth} m / pts
            </span>
          </div>
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-[#151921] dark:text-slate-200 cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* 7-Step Progress Bar + Animated 20s Countdown Strip */}
      <div className="mb-6 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-white/8 dark:bg-[#151921]">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-700 dark:text-slate-200">
            {isAr
              ? `السؤال ${roundIdx + 1} من ${runItems.length}`
              : `Question ${roundIdx + 1} of ${runItems.length}`}
          </span>
          <span className="font-medium text-slate-500 dark:text-slate-400">
            {runMode === 'daily'
              ? isAr
                ? `تشكيلة اليوم (${todayKey})`
                : `Daily (${todayKey})`
              : isAr
                ? 'جولة عشوائية'
                : 'Random Run'}{' '}
            ·{' '}
            {selectedId === 'mix'
              ? isAr
                ? 'كوكتيل'
                : 'Mix'
              : isAr
                ? selectedGameObj?.titleAr
                : selectedGameObj?.titleEn}
          </span>
        </div>
        <div className="grid grid-cols-7 gap-2">
          {runItems.map((item, idx) => {
            const done = history[idx];
            const isCurrent = idx === roundIdx && !done;
            let barClass = 'bg-slate-200 dark:bg-white/10';
            if (done) {
              barClass = done.matched ? RARITY_DOT_COLOR[done.matched.rarity] : 'bg-rose-500/75';
            } else if (isCurrent) {
              barClass = 'bg-amber-400 animate-pulse';
            }
            return (
              <div
                key={`${item.prompt.id}-${idx}`}
                className={`h-2.5 rounded-full transition-colors ${barClass}`}
                title={done?.matched ? `${done.matched.displayEn} (${done.matched.pickRate}%)` : undefined}
              />
            );
          })}
        </div>

        {/* Continuous 20-second visual timer bar */}
        {!currentResult && (
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-white/8">
            <div
              className={`h-full rounded-full transition-all duration-1000 ease-linear ${
                timeLeft <= 5
                  ? 'bg-rose-500'
                  : timeLeft <= 9
                    ? 'bg-orange-500'
                    : 'bg-amber-500'
              }`}
              style={{ width: `${(timeLeft / QUESTION_TIME_SECONDS) * 100}%` }}
            />
          </div>
        )}
      </div>

      {/* Main Vertical Stack: BIG Live Drilling Scene on TOP → Question & Answer Card BELOW */}
      <div className="space-y-5">
        {/* TOP: Full-width Scrolling Layered Underground Drilling Animation */}
        <KrillionDrillStage
          gameId={activeItem?.gameId ?? (selectedId !== 'mix' ? selectedId : 'geometry-dash')}
          targetDepth={totalDepth}
          lastEarned={lastEarned}
          lastRarity={lastRarity}
          isTimedOut={Boolean(currentResult?.timedOut)}
          isWrongFinal={Boolean(currentResult && !currentResult.matched && !currentResult.timedOut)}
          lang={lang}
        />

        {/* BOTTOM: Question & Answer Card */}
        <div>
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-white/8 dark:bg-[#151921]">
            {/* Game Strip with Live Mascot */}
            {activeGame && (
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-5 py-3 dark:border-white/6 dark:bg-[#1A202B]">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="h-10 w-14 shrink-0 overflow-hidden rounded-lg">
                    <GameCover game={activeGame} className="h-full w-full" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-display truncate text-sm font-bold text-slate-900 dark:text-slate-50">
                      {isAr ? activeGame.titleAr : activeGame.titleEn}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {isAr
                        ? 'كل ما قلت نسبة اللي يفكرون بإجابتك = اخترقت طبقات أكثر!'
                        : 'Rarer answer = break through deeper underground layers!'}
                    </p>
                  </div>
                </div>
                <div className="shrink-0">
                  <KrillionCharacterDrill
                    gameId={activeGame.id}
                    isDrilling={isDrilling}
                    isTimeout={Boolean(currentResult && !currentResult.matched)}
                    lastEarned={lastEarned}
                    lastRarity={lastRarity}
                    size="sm"
                  />
                </div>
              </div>
            )}

            <div className="p-6 sm:p-8">
              {activeItem && (
                <>
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
                    <Gem className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {isAr
                        ? `سؤال ${roundIdx + 1} · اكتب أي إجابة صحيحة بالعربي أو الإنجليزي`
                        : `Prompt ${roundIdx + 1} · Type any valid answer in Arabic or English`}
                    </span>
                  </p>

                  <h2 className="font-display mt-3 text-2xl font-bold leading-snug text-slate-900 dark:text-slate-50 sm:text-3xl">
                    {isAr ? activeItem.prompt.promptAr : activeItem.prompt.promptEn}
                  </h2>

                  {!currentResult ? (
                    <form onSubmit={handleSubmit} className="mt-7 space-y-4">
                      <div>
                        <input
                          ref={inputRef}
                          type="text"
                          value={inputVal}
                          onChange={(e) => {
                            setInputVal(e.target.value);
                            if (feedback) setFeedback(null);
                          }}
                          placeholder={
                            isAr ? 'اكتب إجابتك هنا (مثلاً: اسم نادر قليل يعرفونه)...' : 'Type your rarest valid answer here...'
                          }
                          className="w-full rounded-xl border-2 border-neutral-400 bg-white px-4 py-4 text-lg font-bold text-black caret-black placeholder:font-medium placeholder:text-neutral-500 outline-none transition-colors focus:border-amber-500 focus:ring-2 focus:ring-amber-500/30 dark:border-neutral-400 dark:bg-black dark:text-white dark:caret-white dark:placeholder:text-neutral-400 dark:focus:border-amber-400 dark:focus:ring-amber-400/30"
                          autoComplete="off"
                        />
                        {feedback && (
                          <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400">
                            <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>{feedback}</span>
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-semibold">
                            {isAr ? 'المحاولات المتبقية:' : 'Attempts left:'}
                          </span>
                          <span className="flex gap-1">
                            {Array.from({ length: MAX_ATTEMPTS }).map((_, i) => (
                              <span
                                key={i}
                                className={`h-2.5 w-2.5 rounded-full ${
                                  i < attemptsLeft
                                    ? 'bg-amber-500'
                                    : 'bg-slate-300 dark:bg-white/15'
                                }`}
                              />
                            ))}
                          </span>
                        </div>

                        <div className="flex items-center gap-2.5">
                          <button
                            type="submit"
                            className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-amber-500 px-7 py-2.5 text-sm font-bold text-slate-950 transition-transform hover:bg-amber-400 active:scale-[0.98] cursor-pointer"
                          >
                            <Pickaxe className="h-4 w-4" aria-hidden="true" />
                            <span>{isAr ? 'احفر بالإجابة!' : 'Drill It!'}</span>
                          </button>
                        </div>
                      </div>

                      {/* Rarity & Points Guide */}
                      <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-white/8 dark:bg-[#0E1218]">
                        <p className="mb-2.5 flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                          <Users className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                          <span>
                            {isAr
                              ? 'كل ما قلت نسبة اللي يفكرون بالإجابة = نقاط وعمق أكبر:'
                              : 'Fewer players thinking of it = bigger points & deeper dig:'}
                          </span>
                        </p>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                          {(['common', 'uncommon', 'rare', 'epic', 'legendary'] as KrillionRarity[]).map(
                            (rar) => {
                              const meta = RARITY_META[rar];
                              return (
                                <div
                                  key={rar}
                                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-center dark:border-white/8 dark:bg-[#151921]"
                                >
                                  <p className={`text-[11px] font-bold ${meta.textClass}`}>
                                    {isAr ? meta.labelAr : meta.labelEn}
                                  </p>
                                  <p className="mt-0.5 font-mono text-[10px] text-slate-500 dark:text-slate-400" dir="ltr">
                                    {meta.defaultRange[0]}–{meta.defaultRange[1]}%
                                  </p>
                                  <p className="font-mono text-xs font-bold text-amber-600 dark:text-amber-400" dir="ltr">
                                    +{meta.depthRange[0]}–{meta.depthRange[1]}
                                  </p>
                                </div>
                              );
                            }
                          )}
                        </div>
                      </div>
                    </form>
                  ) : (
                    /* RESULT REVEAL */
                    <div className="mt-6 space-y-5">
                      {currentResult.matched ? (
                        <div className="rounded-2xl border border-amber-400/40 bg-gradient-to-br from-amber-500/12 via-transparent to-transparent p-5 dark:from-amber-500/15">
                          <div className="flex flex-wrap items-start justify-between gap-4">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <CheckCircle2 className="h-5 w-5 text-emerald-500" aria-hidden="true" />
                                <span
                                  className={`rounded-md border px-2.5 py-0.5 text-xs font-bold ${RARITY_META[currentResult.matched.rarity].badgeClass}`}
                                >
                                  {isAr
                                    ? RARITY_META[currentResult.matched.rarity].labelAr
                                    : RARITY_META[currentResult.matched.rarity].labelEn}
                                </span>
                              </div>
                              <h3 className="font-display mt-2 text-2xl font-bold text-slate-900 dark:text-slate-50">
                                {isAr
                                  ? currentResult.matched.displayAr
                                  : currentResult.matched.displayEn}
                              </h3>
                              <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                                {isAr
                                  ? currentResult.matched.displayEn
                                  : currentResult.matched.displayAr}
                              </p>
                            </div>

                            <div className="rounded-xl bg-amber-500 px-4 py-2.5 text-center text-slate-950 shadow-sm">
                              <p className="font-mono text-2xl font-extrabold tabular-nums leading-none" dir="ltr">
                                +{currentResult.depthEarned}
                              </p>
                              <p className="mt-0.5 text-[10px] font-bold">
                                {isAr ? 'نقطة / متر' : 'pts / meters'}
                              </p>
                            </div>
                          </div>

                          {/* Player pick percentage meter */}
                          <div className="mt-5">
                            <div className="mb-1.5 flex items-center justify-between text-xs">
                              <span className="font-semibold text-slate-700 dark:text-slate-200">
                                {isAr
                                  ? `فقط ${currentResult.matched.pickRate}% من اللاعبين فكروا بهذه الإجابة!`
                                  : `Only ${currentResult.matched.pickRate}% of players thought of this!`}
                              </span>
                              <span className="font-mono font-bold tabular-nums text-slate-600 dark:text-slate-300" dir="ltr">
                                {currentResult.matched.pickRate}%
                              </span>
                            </div>
                            <div className="h-3 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                              <div
                                className={`h-full rounded-full transition-all duration-700 ${RARITY_META[currentResult.matched.rarity].barClass}`}
                                style={{
                                  width: `${Math.min(100, Math.max(4, ((currentResult.matched.pickRate ?? 20) / 56) * 100))}%`,
                                }}
                              />
                            </div>
                            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                              {isAr
                                ? 'كل ما كان الشريط أقصر = إجابة أندر وعمق أكبر!'
                                : 'Shorter bar = rarer answer & deeper drill!'}
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div
                          className={`rounded-2xl border p-5 ${
                            currentResult.timedOut
                              ? 'border-rose-500/60 bg-gradient-to-br from-rose-500/20 via-rose-500/10 to-transparent shadow-sm animate-pulse'
                              : 'border-rose-500/30 bg-rose-500/8'
                          }`}
                        >
                          <div className="flex items-center gap-3 text-rose-600 dark:text-rose-400">
                            {currentResult.timedOut ? (
                              <Timer className="h-8 w-8 shrink-0 animate-bounce" aria-hidden="true" />
                            ) : (
                              <XCircle className="h-6 w-6 shrink-0" aria-hidden="true" />
                            )}
                            <div>
                              <h3 className="font-display text-xl font-bold">
                                {currentResult.timedOut
                                  ? isAr
                                    ? 'انتهى الوقت! ما جاوبت على هذا السؤال'
                                    : "Time's Up! You Didn't Answer"
                                  : isAr
                                    ? `ما تطابقت إجابتك "${currentResult.userInput}" — 0 متر`
                                    : `No match for "${currentResult.userInput}" — 0m`}
                              </h3>
                              {currentResult.timedOut && (
                                <p className="mt-1 text-xs font-semibold text-rose-600/90 dark:text-rose-300">
                                  {roundIdx + 1 >= runItems.length
                                    ? isAr
                                      ? 'جاري عرض النتيجة النهائية تلقائياً...'
                                      : 'Moving automatically to final results...'
                                    : isAr
                                      ? 'جاري الانتقال تلقائياً للسؤال التالي...'
                                      : 'Moving automatically to the next prompt...'}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Rarer Gems You Could Have Used */}
                      {rarerSuggestions.length > 0 && (
                        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-white/8 dark:bg-[#0E1218]">
                          <p className="mb-3 flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                            <Award className="h-4 w-4 text-amber-500" aria-hidden="true" />
                            <span>
                              {isAr
                                ? 'إجابات نادرة كانت بتعطيك نقاط وعمق أعلى:'
                                : 'Rarer answers that would have dug deeper:'}
                            </span>
                          </p>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                            {rarerSuggestions.map((gem) => (
                              <div
                                key={gem.displayEn}
                                className="rounded-lg border border-slate-200 bg-white p-3 dark:border-white/8 dark:bg-[#151921]"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span
                                    className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${RARITY_META[gem.rarity].badgeClass}`}
                                  >
                                    {isAr
                                      ? RARITY_META[gem.rarity].labelAr
                                      : RARITY_META[gem.rarity].labelEn}
                                  </span>
                                  <span className="font-mono text-[11px] font-bold text-slate-500 dark:text-slate-400" dir="ltr">
                                    {gem.pickRate}%
                                  </span>
                                </div>
                                <p className="font-display mt-1.5 text-sm font-bold text-slate-900 dark:text-slate-50">
                                  {isAr ? gem.displayAr : gem.displayEn}
                                </p>
                                <p className="font-mono mt-0.5 text-xs font-bold text-amber-600 dark:text-amber-400" dir="ltr">
                                  +{gem.depth} {isAr ? 'نقطة' : 'pts'}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="space-y-2">
                        <div className="h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                          <div
                            className={`h-full rounded-full transition-all duration-75 ${
                              currentResult.timedOut ? 'bg-rose-500' : 'bg-amber-500'
                            }`}
                            style={{ width: `${autoProgress}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            {isAr
                              ? 'ينتقل تلقائياً للسؤال التالي...'
                              : 'Auto-advancing to next prompt...'}
                          </span>
                          <button
                            type="button"
                            onClick={handleNext}
                            className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-amber-500 px-7 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400 cursor-pointer"
                          >
                            <span>
                              {roundIdx + 1 >= runItems.length
                                ? isAr
                                  ? 'عرض النتيجة النهائية'
                                  : 'See Final Depth'
                                : isAr
                                  ? 'السؤال التالي'
                                  : 'Next Prompt'}
                            </span>
                            <ForwardArrow className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
