import { useState } from 'react';
import { Hash, RotateCcw, Trophy } from 'lucide-react';
import type { Language } from '../../types';
import { playClickSound, playCorrectSound, playWrongSound } from '../../utils/sound';

interface ChimpTestGameProps {
  lang: Language;
  soundEnabled: boolean;
  onFinish: (maxCount: number) => { isNewBest: boolean };
}

const GRID_SIZE = 20; // 5x4 grid

function generateBoard(count: number): Record<number, number> {
  const indices = Array.from({ length: GRID_SIZE }, (_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  const map: Record<number, number> = {};
  for (let n = 1; n <= count; n++) {
    map[indices[n - 1]] = n;
  }
  return map;
}

export function ChimpTestGame({ lang, soundEnabled, onFinish }: ChimpTestGameProps) {
  const isAr = lang === 'ar';
  const [phase, setPhase] = useState<'IDLE' | 'SHOWING' | 'MASKED' | 'ROUND_CLEAR' | 'OVER'>('IDLE');
  const [count, setCount] = useState(4);
  const [bestCleared, setBestCleared] = useState(0);
  const [strikes, setStrikes] = useState(0);
  const [board, setBoard] = useState<Record<number, number>>({});
  const [nextExpected, setNextExpected] = useState(1);
  const [cleared, setCleared] = useState<number[]>([]);
  const [isNewBest, setIsNewBest] = useState(false);

  const startRound = (numCount: number) => {
    setBoard(generateBoard(numCount));
    setNextExpected(1);
    setCleared([]);
    setPhase('SHOWING');
  };

  const startGame = () => {
    if (soundEnabled) playClickSound();
    setCount(4);
    setBestCleared(0);
    setStrikes(0);
    setIsNewBest(false);
    startRound(4);
  };

  const handleTileClick = (cellIdx: number) => {
    if (phase !== 'SHOWING' && phase !== 'MASKED') return;
    const num = board[cellIdx];
    if (!num || cleared.includes(num)) return;

    if (num === nextExpected) {
      if (soundEnabled) playClickSound();
      const nextCleared = [...cleared, num];
      setCleared(nextCleared);

      // Hide remaining numbers after clicking #1 (classic Chimp Test mechanic!)
      if (num === 1 && count >= 5) {
        setPhase('MASKED');
      }

      if (num === count) {
        if (soundEnabled) playCorrectSound();
        const reached = Math.max(bestCleared, count);
        setBestCleared(reached);
        if (count >= 12) {
          const saved = onFinish(reached);
          setIsNewBest(saved.isNewBest);
          setPhase('OVER');
        } else {
          setPhase('ROUND_CLEAR');
        }
      } else {
        setNextExpected(num + 1);
      }
    } else {
      if (soundEnabled) playWrongSound();
      const nextStrikes = strikes + 1;
      setStrikes(nextStrikes);
      if (nextStrikes >= 3) {
        const saved = onFinish(bestCleared);
        setIsNewBest(saved.isNewBest);
        setPhase('OVER');
      } else {
        // Retry same level
        startRound(count);
      }
    }
  };

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm dark:border-white/10 dark:bg-[#151921] sm:p-8">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-500/15 text-cyan-600 dark:text-cyan-400">
        <Hash className="h-6 w-6" aria-hidden="true" />
      </div>

      <h2 className="font-display mt-3 text-2xl font-bold text-slate-900 dark:text-white">
        {isAr ? 'ذاكرة الأرقام (تحدي الشيمب)' : 'Number Memory (Chimp Test)'}
      </h2>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        {isAr
          ? 'اضغط على الأرقام بالترتيب من 1 إلى آخر رقم — تختفي الأرقام بعد أول ضغطة!'
          : 'Tap tiles in order from 1 upward — numbers hide as soon as you tap #1!'}
      </p>

      <div className="mx-auto mt-5 grid max-w-md grid-cols-3 gap-3 text-xs">
        <div className="rounded-xl bg-slate-100 p-3 dark:bg-white/6">
          <p className="text-slate-500 dark:text-slate-400">{isAr ? 'الأرقام' : 'Numbers'}</p>
          <p className="font-mono text-xl font-black text-cyan-600 dark:text-cyan-400" dir="ltr">
            {count}
          </p>
        </div>
        <div className="rounded-xl bg-slate-100 p-3 dark:bg-white/6">
          <p className="text-slate-500 dark:text-slate-400">{isAr ? 'الأعلى' : 'Cleared'}</p>
          <p className="font-mono text-xl font-black text-emerald-600 dark:text-emerald-400" dir="ltr">
            {bestCleared}
          </p>
        </div>
        <div className="rounded-xl bg-slate-100 p-3 dark:bg-white/6">
          <p className="text-slate-500 dark:text-slate-400">{isAr ? 'المحاولات' : 'Strikes'}</p>
          <p className="font-mono text-xl font-black text-rose-500" dir="ltr">
            {strikes} / 3
          </p>
        </div>
      </div>

      {phase === 'IDLE' && (
        <button
          type="button"
          onClick={startGame}
          className="mt-7 inline-flex min-h-[50px] items-center gap-2 rounded-xl bg-cyan-600 px-8 py-3 text-base font-bold text-white hover:bg-cyan-500 cursor-pointer"
        >
          <Hash className="h-5 w-5" aria-hidden="true" />
          <span>{isAr ? 'ابدأ الاختبار' : 'Start Test'}</span>
        </button>
      )}

      {(phase === 'SHOWING' || phase === 'MASKED') && (
        <div className="mx-auto mt-6 grid max-w-lg grid-cols-5 gap-2.5 sm:gap-3" dir="ltr">
          {Array.from({ length: GRID_SIZE }, (_, idx) => {
            const num = board[idx];
            const isActive = Boolean(num) && !cleared.includes(num);
            if (!isActive) {
              return (
                <div
                  key={idx}
                  className="aspect-square rounded-xl border border-transparent bg-slate-100/50 dark:bg-white/4"
                />
              );
            }
            const hidden = phase === 'MASKED';
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleTileClick(idx)}
                className={`flex aspect-square items-center justify-center rounded-xl font-mono text-2xl font-black transition-all active:scale-95 cursor-pointer sm:text-3xl ${
                  hidden
                    ? 'border-2 border-cyan-400 bg-white text-transparent shadow-sm dark:bg-slate-200'
                    : 'border-2 border-cyan-500/60 bg-slate-950 text-white hover:border-amber-400'
                }`}
              >
                {num}
              </button>
            );
          })}
        </div>
      )}

      {phase === 'ROUND_CLEAR' && (
        <div className="mx-auto mt-6 max-w-md rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-6">
          <p className="font-display text-2xl font-bold text-emerald-600 dark:text-emerald-300">
            {isAr ? `أحسنت! اجتزت ${count} أرقام` : `Cleared ${count} numbers!`}
          </p>
          <button
            type="button"
            onClick={() => {
              const next = count + 1;
              setCount(next);
              startRound(next);
            }}
            className="mt-4 rounded-xl bg-emerald-600 px-8 py-2.5 text-sm font-bold text-white hover:bg-emerald-500 cursor-pointer"
          >
            {isAr ? `التالي (${count + 1} أرقام)` : `Continue (${count + 1})`}
          </button>
        </div>
      )}

      {phase === 'OVER' && (
        <div className="mx-auto mt-6 max-w-md rounded-2xl border border-cyan-500/35 bg-cyan-500/10 p-6">
          <Trophy className="mx-auto h-10 w-10 text-amber-500" aria-hidden="true" />
          <p className="mt-2 font-mono text-4xl font-black text-slate-900 dark:text-white" dir="ltr">
            {bestCleared} {isAr ? 'أرقام' : 'nums'}
          </p>
          {isNewBest && (
            <p className="mt-2 inline-block rounded-lg bg-amber-400 px-3 py-1 text-xs font-black text-slate-950">
              {isAr ? 'رقم قياسي جديد!' : 'New Personal Best!'}
            </p>
          )}
          <button
            type="button"
            onClick={startGame}
            className="mt-5 block mx-auto inline-flex items-center gap-2 rounded-xl bg-amber-500 px-7 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>{isAr ? 'إعادة الاختبار' : 'Play Again'}</span>
          </button>
        </div>
      )}
    </div>
  );
}
