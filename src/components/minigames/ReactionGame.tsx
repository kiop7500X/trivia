import { useEffect, useRef, useState } from 'react';
import { RotateCcw, Zap } from 'lucide-react';
import type { Language } from '../../types';
import { playClickSound, playCorrectSound, playFinishSound, playWrongSound } from '../../utils/sound';

interface ReactionGameProps {
  lang: Language;
  soundEnabled: boolean;
  onFinish: (avgMs: number) => { isNewBest: boolean };
}

type Phase = 'IDLE' | 'WAITING' | 'READY' | 'TOO_EARLY' | 'ROUND_RESULT' | 'DONE';
const TOTAL_ROUNDS = 5;

export function ReactionGame({ lang, soundEnabled, onFinish }: ReactionGameProps) {
  const [phase, setPhase] = useState<Phase>('IDLE');
  const [rounds, setRounds] = useState<number[]>([]);
  const [lastMs, setLastMs] = useState<number | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);

  const timeoutRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);

  const clearTimer = () => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearTimer();
  }, []);

  const scheduleReady = () => {
    clearTimer();
    setPhase('WAITING');
    const delay = 1400 + Math.random() * 2600;
    timeoutRef.current = window.setTimeout(() => {
      startTimeRef.current = performance.now();
      setPhase('READY');
    }, delay);
  };

  const handleStart = () => {
    if (soundEnabled) playClickSound();
    setRounds([]);
    setLastMs(null);
    setIsNewBest(false);
    scheduleReady();
  };

  const handleArenaClick = () => {
    if (phase === 'WAITING') {
      clearTimer();
      if (soundEnabled) playWrongSound();
      setPhase('TOO_EARLY');
      return;
    }

    if (phase === 'READY') {
      const elapsed = Math.max(1, Math.round(performance.now() - startTimeRef.current));
      setLastMs(elapsed);
      const nextRounds = [...rounds, elapsed];
      setRounds(nextRounds);

      if (nextRounds.length >= TOTAL_ROUNDS) {
        const avg = Math.round(nextRounds.reduce((a, b) => a + b, 0) / nextRounds.length);
        const result = onFinish(avg);
        setIsNewBest(result.isNewBest);
        if (soundEnabled) playFinishSound(result.isNewBest);
        setPhase('DONE');
      } else {
        if (soundEnabled) playCorrectSound();
        setPhase('ROUND_RESULT');
      }
      return;
    }

    if (phase === 'TOO_EARLY' || phase === 'ROUND_RESULT') {
      if (soundEnabled) playClickSound();
      scheduleReady();
    }
  };

  const avgMs =
    rounds.length > 0 ? Math.round(rounds.reduce((a, b) => a + b, 0) / rounds.length) : 0;

  const isAr = lang === 'ar';

  const arenaTone =
    phase === 'READY'
      ? 'bg-emerald-600 text-white border-emerald-500'
      : phase === 'WAITING'
      ? 'bg-rose-600 text-white border-rose-500'
      : phase === 'TOO_EARLY'
      ? 'bg-amber-500 text-slate-950 border-amber-400'
      : 'bg-slate-100 text-slate-900 border-slate-200 dark:bg-[#151921] dark:text-slate-100 dark:border-white/10';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600 dark:text-slate-400">
        <span className="tabular-nums">
          {isAr ? `الجولة ${Math.min(rounds.length + (phase === 'DONE' ? 0 : 1), TOTAL_ROUNDS)} / ${TOTAL_ROUNDS}` : `Round ${Math.min(rounds.length + (phase === 'DONE' ? 0 : 1), TOTAL_ROUNDS)} / ${TOTAL_ROUNDS}`}
        </span>
        {rounds.length > 0 && (
          <span className="font-mono tabular-nums">
            {isAr ? `المتوسط الحالي: ${avgMs} مللي ثانية` : `Current avg: ${avgMs} ms`}
          </span>
        )}
      </div>

      {phase === 'IDLE' && (
        <div className="flex min-h-[280px] flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-white/10 dark:bg-[#151921]">
          <Zap className="h-10 w-10 text-amber-500 dark:text-amber-400" aria-hidden="true" />
          <h3 className="font-display mt-4 text-xl font-bold text-slate-900 dark:text-slate-50">
            {isAr ? 'اختبار سرعة رد الفعل' : 'Reaction Time Test'}
          </h3>
          <p className="mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400">
            {isAr
              ? 'انتظر حتى يتحوّل الصندوق من الأحمر إلى الأخضر، ثم اضغط بأقصى سرعة ممكنة على مدى 5 جولات.'
              : 'Wait for the panel to turn from red to emerald green, then click as fast as possible across 5 rounds.'}
          </p>
          <button
            type="button"
            onClick={handleStart}
            className="mt-6 min-h-[44px] rounded-lg bg-amber-500 px-6 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400 cursor-pointer"
          >
            {isAr ? 'ابدأ الاختبار' : 'Start Test'}
          </button>
        </div>
      )}

      {phase !== 'IDLE' && phase !== 'DONE' && (
        <button
          type="button"
          onMouseDown={handleArenaClick}
          className={`flex min-h-[300px] w-full flex-col items-center justify-center rounded-xl border-2 p-8 text-center transition-colors duration-100 select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${arenaTone}`}
        >
          {phase === 'WAITING' && (
            <>
              <p className="font-display text-3xl font-bold">
                {isAr ? 'انتظر اللون الأخضر...' : 'Wait for green...'}
              </p>
              <p className="mt-2 text-sm opacity-90">
                {isAr ? 'لا تضغط مبكراً' : 'Do not click early'}
              </p>
            </>
          )}
          {phase === 'READY' && (
            <p className="font-display text-4xl font-bold">
              {isAr ? 'اضغط الآن!' : 'Click now!'}
            </p>
          )}
          {phase === 'TOO_EARLY' && (
            <>
              <p className="font-display text-2xl font-bold">
                {isAr ? 'ضغطت مبكراً!' : 'Too early!'}
              </p>
              <p className="mt-2 text-sm font-medium">
                {isAr ? 'اضغط للمحاولة مرة أخرى' : 'Click to retry this round'}
              </p>
            </>
          )}
          {phase === 'ROUND_RESULT' && lastMs !== null && (
            <>
              <p className="font-mono tabular-nums text-5xl font-bold text-emerald-600 dark:text-emerald-400">
                {lastMs} {isAr ? 'مللي ث' : 'ms'}
              </p>
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
                {isAr ? 'اضغط لبدء الجولة التالية' : 'Click to continue to the next round'}
              </p>
            </>
          )}
        </button>
      )}

      {phase === 'DONE' && (
        <div className="flex min-h-[280px] flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-white/10 dark:bg-[#151921]">
          {isNewBest && (
            <p className="mb-2 text-xs font-semibold text-amber-600 dark:text-amber-400">
              {isAr ? 'رقم قياسي جديد!' : 'New Personal Best!'}
            </p>
          )}
          <p className="font-mono tabular-nums text-5xl font-bold text-slate-900 dark:text-slate-50">
            {avgMs} <span className="text-xl text-slate-500">{isAr ? 'مللي ث' : 'ms'}</span>
          </p>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            {isAr ? 'متوسط سرعة رد فعلك عبر 5 جولات' : 'Average reaction speed across 5 rounds'}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-3 font-mono text-xs text-slate-500 dark:text-slate-400">
            {rounds.map((ms, i) => (
              <span key={i} className="tabular-nums">
                #{i + 1}: {ms}ms
              </span>
            ))}
          </div>
          <button
            type="button"
            onClick={handleStart}
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-amber-500 px-6 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>{isAr ? 'العب مجدداً' : 'Play Again'}</span>
          </button>
        </div>
      )}
    </div>
  );
}
