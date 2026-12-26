import { useCallback, useEffect, useState } from 'react';
import { Crosshair, RotateCcw } from 'lucide-react';
import type { Language } from '../../types';
import { playClickSound, playCorrectSound, playFinishSound } from '../../utils/sound';

interface AimTrainerGameProps {
  lang: Language;
  soundEnabled: boolean;
  onFinish: (score: number) => { isNewBest: boolean };
}

const DURATION_SEC = 25;

interface TargetPos {
  x: number;
  y: number;
  size: number;
}

function randomTarget(): TargetPos {
  return {
    x: 12 + Math.random() * 76,
    y: 16 + Math.random() * 68,
    size: 46 + Math.floor(Math.random() * 14),
  };
}

export function AimTrainerGame({ lang, soundEnabled, onFinish }: AimTrainerGameProps) {
  const [phase, setPhase] = useState<'IDLE' | 'PLAYING' | 'DONE'>('IDLE');
  const [timeLeft, setTimeLeft] = useState(DURATION_SEC);
  const [score, setScore] = useState(0);
  const [misses, setMisses] = useState(0);
  const [target, setTarget] = useState<TargetPos>(() => randomTarget());
  const [isNewBest, setIsNewBest] = useState(false);

  const isAr = lang === 'ar';

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    if (timeLeft <= 0) {
      const result = onFinish(score);
      setIsNewBest(result.isNewBest);
      if (soundEnabled) playFinishSound(result.isNewBest);
      setPhase('DONE');
      return;
    }
    const timer = window.setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [onFinish, phase, score, soundEnabled, timeLeft]);

  const handleStart = () => {
    if (soundEnabled) playClickSound();
    setScore(0);
    setMisses(0);
    setTimeLeft(DURATION_SEC);
    setTarget(randomTarget());
    setIsNewBest(false);
    setPhase('PLAYING');
  };

  const handleHit = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (phase !== 'PLAYING') return;
      if (soundEnabled) playCorrectSound();
      setScore((s) => s + 1);
      setTarget(randomTarget());
    },
    [phase, soundEnabled]
  );

  const handleMiss = () => {
    if (phase !== 'PLAYING') return;
    setMisses((m) => m + 1);
  };

  const totalClicks = score + misses;
  const accuracy = totalClicks > 0 ? Math.round((score / totalClicks) * 100) : 100;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600 dark:text-slate-400 tabular-nums">
        <div className="flex items-center gap-4">
          <span>{isAr ? `الأهداف: ${score}` : `Hits: ${score}`}</span>
          <span aria-hidden="true">·</span>
          <span>{isAr ? `الدقة: ${accuracy}%` : `Accuracy: ${accuracy}%`}</span>
        </div>
        <span className="font-mono font-semibold text-amber-600 dark:text-amber-400">
          {timeLeft} {isAr ? 'ث' : 's'}
        </span>
      </div>

      {phase === 'IDLE' && (
        <div className="flex min-h-[320px] flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-white/10 dark:bg-[#151921]">
          <Crosshair className="h-10 w-10 text-amber-500 dark:text-amber-400" aria-hidden="true" />
          <h3 className="font-display mt-4 text-xl font-bold text-slate-900 dark:text-slate-50">
            {isAr ? 'تدريب التصويب' : 'Aim Trainer'}
          </h3>
          <p className="mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400">
            {isAr
              ? `أصب أكبر عدد ممكن من الأهداف خلال ${DURATION_SEC} ثانية مع الحفاظ على دقتك.`
              : `Hit as many moving targets as possible within ${DURATION_SEC} seconds while keeping high accuracy.`}
          </p>
          <button
            type="button"
            onClick={handleStart}
            className="mt-6 min-h-[44px] rounded-lg bg-amber-500 px-6 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400 cursor-pointer"
          >
            {isAr ? 'ابدأ التدريب' : 'Start Training'}
          </button>
        </div>
      )}

      {phase === 'PLAYING' && (
        <div
          onMouseDown={handleMiss}
          className="relative h-[340px] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 select-none dark:border-white/10 dark:bg-[#11151D]"
        >
          <button
            type="button"
            onMouseDown={handleHit}
            aria-label={isAr ? 'هدف' : 'Target'}
            style={{
              left: `${target.x}%`,
              top: `${target.y}%`,
              width: `${target.size}px`,
              height: `${target.size}px`,
              transform: 'translate(-50%, -50%)',
            }}
            className="absolute flex items-center justify-center rounded-full bg-rose-500 text-white shadow-md transition-transform duration-75 active:scale-90 cursor-crosshair focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <span className="h-4 w-4 rounded-full border-2 border-white" />
          </button>
        </div>
      )}

      {phase === 'DONE' && (
        <div className="flex min-h-[320px] flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-white/10 dark:bg-[#151921]">
          {isNewBest && (
            <p className="mb-2 text-xs font-semibold text-amber-600 dark:text-amber-400">
              {isAr ? 'رقم قياسي جديد!' : 'New Personal Best!'}
            </p>
          )}
          <p className="font-mono tabular-nums text-5xl font-bold text-slate-900 dark:text-slate-50">
            {score} <span className="text-xl text-slate-500">{isAr ? 'هدف' : 'hits'}</span>
          </p>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 tabular-nums">
            {isAr ? `الدقة: ${accuracy}% · الأخطاء: ${misses}` : `Accuracy: ${accuracy}% · Misses: ${misses}`}
          </p>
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
