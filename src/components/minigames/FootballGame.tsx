import { useEffect, useRef, useState } from 'react';
import { RotateCcw, Trophy } from 'lucide-react';
import type { Language } from '../../types';
import { playClickSound, playCorrectSound, playFinishSound, playWrongSound } from '../../utils/sound';

interface FootballGameProps {
  lang: Language;
  soundEnabled: boolean;
  onFinish: (goals: number) => { isNewBest: boolean };
}

const MAX_SHOTS = 7;

export function FootballGame({ lang, soundEnabled, onFinish }: FootballGameProps) {
  const isAr = lang === 'ar';
  const [phase, setPhase] = useState<'IDLE' | 'AIM' | 'FLIGHT' | 'RESULT' | 'DONE'>('IDLE');
  const [shotsTaken, setShotsTaken] = useState(0);
  const [goals, setGoals] = useState(0);
  const [ballPos, setBallPos] = useState<{ x: number; y: number; scale: number }>({
    x: 50,
    y: 84,
    scale: 1,
  });
  const [keeperX, setKeeperX] = useState(50);
  const [lastOutcome, setLastOutcome] = useState<'GOAL' | 'SAVED' | 'MISS' | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);

  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const resetMatch = () => {
    if (soundEnabled) playClickSound();
    setShotsTaken(0);
    setGoals(0);
    setBallPos({ x: 50, y: 84, scale: 1 });
    setKeeperX(50);
    setLastOutcome(null);
    setIsNewBest(false);
    setPhase('AIM');
  };

  const shootAt = (targetX: number, targetY: number) => {
    if (phase !== 'AIM') return;
    if (soundEnabled) playClickSound();

    // Keeper dives intelligently toward one of 3 zones with slight randomness
    const zones = [24, 50, 76];
    const diveX = zones[Math.floor(Math.random() * zones.length)] + (Math.random() - 0.5) * 10;

    setPhase('FLIGHT');
    setBallPos({ x: targetX, y: targetY, scale: 0.52 });
    setKeeperX(diveX);

    timerRef.current = window.setTimeout(() => {
      const inGoalX = targetX >= 15 && targetX <= 85;
      const inGoalY = targetY >= 18 && targetY <= 52;
      const keeperBlocked = Math.abs(targetX - diveX) < 12.5;

      let outcome: 'GOAL' | 'SAVED' | 'MISS' = 'MISS';
      let nextGoals = goals;
      if (!inGoalX || !inGoalY) {
        outcome = 'MISS';
        if (soundEnabled) playWrongSound();
      } else if (keeperBlocked) {
        outcome = 'SAVED';
        if (soundEnabled) playWrongSound();
      } else {
        outcome = 'GOAL';
        nextGoals = goals + 1;
        setGoals(nextGoals);
        if (soundEnabled) playCorrectSound();
      }

      const nextShots = shotsTaken + 1;
      setShotsTaken(nextShots);
      setLastOutcome(outcome);
      setPhase('RESULT');

      timerRef.current = window.setTimeout(() => {
        if (nextShots >= MAX_SHOTS) {
          const saved = onFinish(nextGoals);
          setIsNewBest(saved.isNewBest);
          if (soundEnabled) playFinishSound(saved.isNewBest);
          setPhase('DONE');
        } else {
          setBallPos({ x: 50, y: 84, scale: 1 });
          setKeeperX(50);
          setLastOutcome(null);
          setPhase('AIM');
        }
      }, 950);
    }, 420);
  };

  const handleFieldClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (phase !== 'AIM') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    // Clamp shot comfortably near the goal mouth
    shootAt(Math.max(10, Math.min(90, x)), Math.max(14, Math.min(55, y)));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600 dark:text-slate-400 tabular-nums">
        <div className="flex items-center gap-4">
          <span>
            {isAr ? `الأهداف: ${goals}` : `Goals: ${goals}`}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {isAr ? `الركلات: ${shotsTaken} / ${MAX_SHOTS}` : `Shots: ${shotsTaken} / ${MAX_SHOTS}`}
          </span>
        </div>
        <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
          {phase === 'AIM' ? (isAr ? 'اضغط داخل المرمى للتسديد!' : 'Click inside the goal to shoot!') : ''}
        </span>
      </div>

      {phase === 'IDLE' && (
        <div className="flex min-h-[340px] flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-white/10 dark:bg-[#151921]">
          <Trophy className="h-10 w-10 text-emerald-500" aria-hidden="true" />
          <h3 className="font-display mt-4 text-xl font-bold text-slate-900 dark:text-slate-50">
            {isAr ? 'كرة قدم — تحدي ركلات الترجيح' : 'Football Penalty Challenge'}
          </h3>
          <p className="mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400">
            {isAr
              ? `سجّل أكبر عدد من الأهداف خلال ${MAX_SHOTS} ركلات ترجيح وتفوّق على حارس المرمى.`
              : `Score as many goals as you can in ${MAX_SHOTS} penalties against the diving keeper.`}
          </p>
          <button
            type="button"
            onClick={resetMatch}
            className="mt-6 min-h-[44px] rounded-lg bg-amber-500 px-6 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400 cursor-pointer"
          >
            {isAr ? 'ابدأ المباراة' : 'Kick Off'}
          </button>
        </div>
      )}

      {(phase === 'AIM' || phase === 'FLIGHT' || phase === 'RESULT') && (
        <div
          onClick={handleFieldClick}
          className="relative h-[360px] w-full overflow-hidden rounded-xl border border-emerald-700/40 bg-gradient-to-b from-slate-900 via-emerald-950 to-emerald-800 select-none cursor-crosshair"
        >
          {/* Stadium lights & crowd horizon */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[28%] bg-gradient-to-b from-slate-950 to-slate-800/80" />
          <div className="pointer-events-none absolute left-[18%] top-3 h-2 w-12 rounded-full bg-amber-100/80 blur-[2px]" />
          <div className="pointer-events-none absolute right-[18%] top-3 h-2 w-12 rounded-full bg-amber-100/80 blur-[2px]" />

          {/* Grass pitch stripes */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[72%] bg-[repeating-linear-gradient(90deg,rgba(255,255,255,0.04)_0,rgba(255,255,255,0.04)_48px,transparent_48px,transparent_96px)]" />

          {/* Goal frame & net */}
          <div
            className="pointer-events-none absolute border-x-4 border-t-4 border-white/95 bg-[repeating-linear-gradient(0deg,rgba(255,255,255,0.14)_0,rgba(255,255,255,0.14)_1px,transparent_1px,transparent_14px),repeating-linear-gradient(90deg,rgba(255,255,255,0.14)_0,rgba(255,255,255,0.14)_1px,transparent_1px,transparent_14px)]"
            style={{ left: '15%', right: '15%', top: '18%', height: '34%' }}
          />

          {/* Diving Goalkeeper */}
          <div
            style={{
              left: `${keeperX}%`,
              top: '36%',
              transform: 'translate(-50%, -50%)',
            }}
            className="pointer-events-none absolute flex flex-col items-center transition-all duration-300 ease-out"
          >
            <div className="h-5 w-5 rounded-full bg-amber-200 border border-slate-900" />
            <div className="mt-0.5 flex items-center">
              <div className="h-2.5 w-6 rounded-full bg-amber-400" />
              <div className="h-11 w-9 rounded-md bg-amber-400 border border-slate-900" />
              <div className="h-2.5 w-6 rounded-full bg-amber-400" />
            </div>
            <div className="flex gap-1.5">
              <div className="h-7 w-3 rounded-b bg-slate-900" />
              <div className="h-7 w-3 rounded-b bg-slate-900" />
            </div>
          </div>

          {/* Football */}
          <div
            style={{
              left: `${ballPos.x}%`,
              top: `${ballPos.y}%`,
              transform: `translate(-50%, -50%) scale(${ballPos.scale})`,
            }}
            className="pointer-events-none absolute flex h-12 w-12 items-center justify-center rounded-full border-2 border-slate-900 bg-white shadow-xl transition-all duration-300 ease-out"
          >
            <div className="h-4 w-4 rounded-full bg-slate-900" />
          </div>

          {/* Outcome Banner */}
          {lastOutcome && (
            <div className="pointer-events-none absolute inset-x-0 top-1/2 flex -translate-y-1/2 justify-center">
              <span
                className={`rounded-lg px-5 py-2 font-display text-2xl font-bold shadow-lg ${
                  lastOutcome === 'GOAL'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-rose-600 text-white'
                }`}
              >
                {lastOutcome === 'GOAL'
                  ? isAr ? 'هدف!' : 'GOAL!'
                  : lastOutcome === 'SAVED'
                  ? isAr ? 'تصدى لها الحارس!' : 'SAVED!'
                  : isAr ? 'خارج المرمى!' : 'MISSED!'}
              </span>
            </div>
          )}
        </div>
      )}

      {phase === 'DONE' && (
        <div className="flex min-h-[340px] flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-white/10 dark:bg-[#151921]">
          {isNewBest && (
            <p className="mb-2 text-xs font-semibold text-amber-600 dark:text-amber-400">
              {isAr ? 'رقم قياسي جديد!' : 'New Personal Best!'}
            </p>
          )}
          <p className="font-mono tabular-nums text-5xl font-bold text-slate-900 dark:text-slate-50">
            {goals} <span className="text-xl text-slate-500">/ {MAX_SHOTS}</span>
          </p>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            {isAr ? `سجّلت ${goals} أهداف من أصل ${MAX_SHOTS} ركلات!` : `You scored ${goals} out of ${MAX_SHOTS} penalties!`}
          </p>
          <button
            type="button"
            onClick={resetMatch}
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
