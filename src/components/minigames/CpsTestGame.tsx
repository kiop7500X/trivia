import { useCallback, useEffect, useRef, useState } from 'react';
import { Award, MousePointerClick, RotateCcw, Timer, Trophy, Zap } from 'lucide-react';
import type { Language } from '../../types';

interface CpsTestGameProps {
  lang: Language;
  soundEnabled: boolean;
  onFinish: (cps: number) => { isNewBest: boolean };
}

type DurationSec = 3 | 5 | 7 | 10;

const DURATIONS: DurationSec[] = [3, 5, 7, 10];
const CPS_BEST_BY_DURATION_KEY = 'saha_alasila_cps_bests_v1';

interface Ripple {
  id: number;
  x: number;
  y: number;
}

function loadDurationBests(): Partial<Record<DurationSec, number>> {
  try {
    const raw = localStorage.getItem(CPS_BEST_BY_DURATION_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<Record<DurationSec, number>>;
  } catch {
    return {};
  }
}

function saveDurationBests(bests: Partial<Record<DurationSec, number>>): void {
  try {
    localStorage.setItem(CPS_BEST_BY_DURATION_KEY, JSON.stringify(bests));
  } catch {
    // Ignore storage quota errors
  }
}

function playClickTick(enabled: boolean, count: number): void {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520 + Math.min(340, count * 6), ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(240, ctx.currentTime + 0.03);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.035);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.04);
    window.setTimeout(() => ctx.close().catch(() => {}), 80);
  } catch {
    // Ignore audio errors
  }
}

function getTier(cps: number, isAr: boolean): { label: string; color: string } {
  if (cps >= 12) return { label: isAr ? 'أسطوري (خارِق)' : 'Legendary', color: 'text-amber-500 dark:text-amber-400' };
  if (cps >= 9.5) return { label: isAr ? 'محترف (فهد)' : 'Pro Sprinter', color: 'text-rose-500 dark:text-rose-400' };
  if (cps >= 7.5) return { label: isAr ? 'سريع جداً' : 'Very Fast', color: 'text-emerald-500 dark:text-emerald-400' };
  if (cps >= 5.5) return { label: isAr ? 'ممتاز' : 'Solid', color: 'text-sky-500 dark:text-sky-400' };
  return { label: isAr ? 'مبتدئ (حاول أسرع)' : 'Warming Up', color: 'text-slate-500 dark:text-slate-400' };
}

export function CpsTestGame({ lang, soundEnabled, onFinish }: CpsTestGameProps) {
  const isAr = lang === 'ar';
  const [duration, setDuration] = useState<DurationSec>(5);
  const [phase, setPhase] = useState<'IDLE' | 'RUNNING' | 'DONE'>('IDLE');
  const [clicks, setClicks] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [finalCps, setFinalCps] = useState(0);
  const [isNewBest, setIsNewBest] = useState(false);
  const [isNewDurBest, setIsNewDurBest] = useState(false);
  const [durBests, setDurBests] = useState<Partial<Record<DurationSec, number>>>(loadDurationBests);
  const [ripples, setRipples] = useState<Ripple[]>([]);

  const startTimeRef = useRef(0);
  const clicksRef = useRef(0);
  const rafRef = useRef(0);
  const rippleIdRef = useRef(0);
  const durationRef = useRef<DurationSec>(duration);
  durationRef.current = duration;

  const stopTimer = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
  }, []);

  const finishTest = useCallback(() => {
    stopTimer();
    const totalSec = durationRef.current;
    const cps = Number((clicksRef.current / totalSec).toFixed(2));
    setElapsedMs(totalSec * 1000);
    setFinalCps(cps);
    setPhase('DONE');

    const { isNewBest: overallBest } = onFinish(cps);
    setIsNewBest(overallBest);

    setDurBests((prev) => {
      const prevVal = prev[totalSec] ?? 0;
      if (cps > prevVal) {
        const next = { ...prev, [totalSec]: cps };
        saveDurationBests(next);
        setIsNewDurBest(true);
        return next;
      }
      setIsNewDurBest(false);
      return prev;
    });
  }, [onFinish, stopTimer]);

  const tick = useCallback(() => {
    const elapsed = performance.now() - startTimeRef.current;
    const targetMs = durationRef.current * 1000;
    if (elapsed >= targetMs) {
      finishTest();
      return;
    }
    setElapsedMs(elapsed);
    rafRef.current = requestAnimationFrame(tick);
  }, [finishTest]);

  useEffect(() => {
    return () => stopTimer();
  }, [stopTimer]);

  const reset = useCallback(
    (nextDuration?: DurationSec) => {
      stopTimer();
      if (nextDuration !== undefined) setDuration(nextDuration);
      clicksRef.current = 0;
      setClicks(0);
      setElapsedMs(0);
      setFinalCps(0);
      setIsNewBest(false);
      setIsNewDurBest(false);
      setRipples([]);
      setPhase('IDLE');
    },
    [stopTimer]
  );

  const handlePadPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (phase === 'DONE') return;

    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    rippleIdRef.current += 1;
    const id = rippleIdRef.current;
    setRipples((prev) => [...prev.slice(-8), { id, x, y }]);
    window.setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id));
    }, 420);

    if (phase === 'IDLE') {
      clicksRef.current = 1;
      setClicks(1);
      startTimeRef.current = performance.now();
      setElapsedMs(0);
      setPhase('RUNNING');
      playClickTick(soundEnabled, 1);
      rafRef.current = requestAnimationFrame(tick);
      return;
    }

    clicksRef.current += 1;
    setClicks(clicksRef.current);
    playClickTick(soundEnabled, clicksRef.current);
  };

  const remainingSec = Math.max(0, duration - elapsedMs / 1000);
  const progressPct = Math.min(100, (elapsedMs / (duration * 1000)) * 100);
  const liveCps =
    phase === 'RUNNING' && elapsedMs > 80
      ? (clicks / (elapsedMs / 1000)).toFixed(2)
      : phase === 'DONE'
        ? finalCps.toFixed(2)
        : '0.00';
  const tier = getTier(phase === 'DONE' ? finalCps : Number(liveCps), isAr);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#151921]">
      {/* Duration Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-slate-100">
          <Timer className="h-4 w-4 text-amber-500" aria-hidden="true" />
          <span>{isAr ? 'اختر المدة:' : 'Duration:'}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {DURATIONS.map((sec) => {
            const active = duration === sec;
            const dBest = durBests[sec];
            return (
              <button
                key={sec}
                type="button"
                onClick={() => reset(sec)}
                className={`min-h-[42px] rounded-xl border px-4 py-1.5 font-mono text-sm font-bold transition-all cursor-pointer ${
                  active
                    ? 'border-amber-500 bg-amber-500 text-slate-950 shadow-sm'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-amber-400/70 dark:border-white/10 dark:bg-white/5 dark:text-slate-200'
                }`}
              >
                <span>{isAr ? `${sec} ثوانٍ` : `${sec}s`}</span>
                {dBest !== undefined && (
                  <span className={`ms-2 text-[11px] opacity-80`}>
                    ({dBest})
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Stats Strip */}
      <div className="mt-5 grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center dark:border-white/8 dark:bg-slate-950/60">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {isAr ? 'الوقت المتبقي' : 'Time Left'}
          </p>
          <p className="mt-0.5 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white" dir="ltr">
            {remainingSec.toFixed(1)}s
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center dark:border-white/8 dark:bg-slate-950/60">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {isAr ? 'الضغطات' : 'Clicks'}
          </p>
          <p className="mt-0.5 font-mono text-2xl font-bold tabular-nums text-sky-600 dark:text-sky-400" dir="ltr">
            {clicks}
          </p>
        </div>

        <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-center">
          <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
            {isAr ? 'السرعة (CPS)' : 'Speed (CPS)'}
          </p>
          <p className="mt-0.5 font-mono text-2xl font-bold tabular-nums text-amber-600 dark:text-amber-400" dir="ltr">
            {liveCps}
          </p>
        </div>
      </div>

      {/* Countdown Progress Bar */}
      <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
        <div
          style={{ width: `${progressPct}%` }}
          className="h-full rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 transition-[width] duration-75"
        />
      </div>

      {/* Click Arena / Results */}
      {phase !== 'DONE' ? (
        <button
          type="button"
          onPointerDown={handlePadPointerDown}
          className={`relative mt-5 flex h-72 w-full select-none touch-manipulation flex-col items-center justify-center overflow-hidden rounded-2xl border-2 text-center transition-all active:scale-[0.992] cursor-pointer ${
            phase === 'RUNNING'
              ? 'border-amber-500 bg-gradient-to-br from-amber-500/15 via-orange-500/10 to-rose-500/10 dark:from-amber-500/20 dark:to-rose-500/15'
              : 'border-dashed border-slate-300 bg-slate-50 hover:border-amber-500/70 hover:bg-amber-500/5 dark:border-white/15 dark:bg-slate-950/60 dark:hover:border-amber-400/60'
          }`}
        >
          {ripples.map((r) => (
            <span
              key={r.id}
              aria-hidden="true"
              style={{ left: r.x, top: r.y }}
              className="pointer-events-none absolute h-20 w-20 -translate-x-1/2 -translate-y-1/2 animate-ping rounded-full bg-amber-400/35"
            />
          ))}

          <MousePointerClick
            className={`h-12 w-12 transition-transform ${
              phase === 'RUNNING'
                ? 'scale-110 text-amber-500 dark:text-amber-400'
                : 'text-slate-400 dark:text-slate-500'
            }`}
            aria-hidden="true"
          />
          <p className="font-display mt-3 text-2xl font-bold text-slate-900 dark:text-white">
            {phase === 'IDLE'
              ? isAr
                ? 'اضغط هنا للبدء!'
                : 'Click Here to Start!'
              : isAr
                ? 'اضغط بأقصى سرعة!'
                : 'CLICK AS FAST AS YOU CAN!'}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            {phase === 'IDLE'
              ? isAr
                ? `سيبدأ العد التنازلي (${duration} ثوانٍ) فور أول ضغطة`
                : `The ${duration}s timer starts on your very first click`
              : isAr
                ? `${clicks} ضغطة · ${liveCps} ضغطة/ثانية`
                : `${clicks} clicks · ${liveCps} CPS`}
          </p>
        </button>
      ) : (
        <div className="mt-5 flex flex-col items-center justify-center rounded-2xl border border-amber-500/40 bg-gradient-to-br from-amber-500/10 via-white to-slate-50 p-8 text-center dark:from-amber-500/15 dark:via-[#151921] dark:to-slate-950">
          {(isNewBest || isNewDurBest) && (
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
              <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {isAr
                  ? isNewBest
                    ? 'رقم قياسي جديد في CPS!'
                    : `رقم جديد في تحدي ${duration} ثوانٍ!`
                  : isNewBest
                    ? 'New All-Time CPS Record!'
                    : `New Best for ${duration}s!`}
              </span>
            </div>
          )}

          <Zap className="h-10 w-10 text-amber-500" aria-hidden="true" />
          <p className="mt-2 font-mono text-5xl font-black tabular-nums text-slate-900 dark:text-white" dir="ltr">
            {finalCps.toFixed(2)} <span className="text-xl text-amber-500">CPS</span>
          </p>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            {isAr
              ? `${clicks} ضغطة خلال ${duration} ثوانٍ`
              : `${clicks} clicks in ${duration} seconds`}
          </p>

          <div className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-sm font-bold dark:border-white/10 dark:bg-white/5">
            <Award className={`h-4 w-4 ${tier.color}`} aria-hidden="true" />
            <span className={tier.color}>{tier.label}</span>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => reset()}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-amber-500 px-6 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>{isAr ? 'إعادة الاختبار' : 'Try Again'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Personal Bests Breakdown */}
      <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {DURATIONS.map((sec) => {
          const best = durBests[sec];
          return (
            <div
              key={`best-${sec}`}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-center dark:border-white/8 dark:bg-white/4"
            >
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isAr ? `أفضل ${sec}ث` : `Best ${sec}s`}
              </p>
              <p className="font-mono text-sm font-bold tabular-nums text-slate-900 dark:text-white" dir="ltr">
                {best !== undefined ? `${best} CPS` : '—'}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
