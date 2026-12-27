import { useCallback, useEffect, useRef, useState } from 'react';
import { Palette, RotateCcw, Trophy } from 'lucide-react';
import type { Language } from '../../types';
import { playClickSound, playCorrectSound, playWrongSound } from '../../utils/sound';

interface ColorStroopGameProps {
  lang: Language;
  soundEnabled: boolean;
  onFinish: (score: number) => { isNewBest: boolean };
}

interface ColorItem {
  id: string;
  ar: string;
  en: string;
  textClass: string;
  btnClass: string;
}

const COLORS: ColorItem[] = [
  { id: 'red', ar: 'أحمر', en: 'RED', textClass: 'text-rose-500', btnClass: 'bg-rose-500 hover:bg-rose-400 text-white' },
  { id: 'blue', ar: 'أزرق', en: 'BLUE', textClass: 'text-sky-500', btnClass: 'bg-sky-500 hover:bg-sky-400 text-white' },
  { id: 'green', ar: 'أخضر', en: 'GREEN', textClass: 'text-emerald-500', btnClass: 'bg-emerald-500 hover:bg-emerald-400 text-white' },
  { id: 'yellow', ar: 'أصفر', en: 'YELLOW', textClass: 'text-amber-400', btnClass: 'bg-amber-400 hover:bg-amber-300 text-slate-950' },
  { id: 'purple', ar: 'بنفسجي', en: 'PURPLE', textClass: 'text-purple-500', btnClass: 'bg-purple-500 hover:bg-purple-400 text-white' },
];

const ROUND_SEC = 30;

function nextRound(): { word: ColorItem; ink: ColorItem } {
  const word = COLORS[Math.floor(Math.random() * COLORS.length)];
  let ink = COLORS[Math.floor(Math.random() * COLORS.length)];
  if (Math.random() < 0.78 && ink.id === word.id) {
    const others = COLORS.filter((c) => c.id !== word.id);
    ink = others[Math.floor(Math.random() * others.length)];
  }
  return { word, ink };
}

export function ColorStroopGame({ lang, soundEnabled, onFinish }: ColorStroopGameProps) {
  const isAr = lang === 'ar';
  const [phase, setPhase] = useState<'IDLE' | 'PLAYING' | 'DONE'>('IDLE');
  const [round, setRound] = useState(() => nextRound());
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ROUND_SEC);
  const [flash, setFlash] = useState<'ok' | 'bad' | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);

  const scoreRef = useRef(0);
  const doneRef = useRef(false);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    const saved = onFinish(scoreRef.current);
    setIsNewBest(saved.isNewBest);
    setPhase('DONE');
  }, [onFinish]);

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const id = window.setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          finish();
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [finish, phase]);

  const start = () => {
    if (soundEnabled) playClickSound();
    doneRef.current = false;
    scoreRef.current = 0;
    setScore(0);
    setStreak(0);
    setTimeLeft(ROUND_SEC);
    setRound(nextRound());
    setFlash(null);
    setIsNewBest(false);
    setPhase('PLAYING');
  };

  const handlePick = (colorId: string) => {
    if (phase !== 'PLAYING') return;
    if (colorId === round.ink.id) {
      if (soundEnabled) playCorrectSound();
      const nextStreak = streak + 1;
      const bonus = nextStreak >= 5 ? 2 : 1;
      scoreRef.current += bonus;
      setScore(scoreRef.current);
      setStreak(nextStreak);
      setFlash('ok');
    } else {
      if (soundEnabled) playWrongSound();
      setStreak(0);
      setFlash('bad');
    }
    window.setTimeout(() => setFlash(null), 160);
    setRound(nextRound());
  };

  return (
    <div
      className={`rounded-3xl border p-6 text-center shadow-sm transition-colors sm:p-8 ${
        flash === 'ok'
          ? 'border-emerald-500 bg-emerald-500/10'
          : flash === 'bad'
            ? 'border-rose-500 bg-rose-500/10'
            : 'border-slate-200 bg-white dark:border-white/10 dark:bg-[#151921]'
      }`}
    >
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-500/15 text-purple-600 dark:text-purple-400">
        <Palette className="h-6 w-6" aria-hidden="true" />
      </div>

      <h2 className="font-display mt-3 text-2xl font-bold text-slate-900 dark:text-white">
        {isAr ? 'خدعة الألوان (ستروب)' : 'Color Stroop Trick'}
      </h2>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        {isAr
          ? 'اضغط على لون الخط المكتوب به الكلمة وليس معنى الكلمة!'
          : 'Tap the INK COLOR of the word, NOT what the word says!'}
      </p>

      <div className="mx-auto mt-5 grid max-w-md grid-cols-3 gap-3 text-xs">
        <div className="rounded-xl bg-slate-100 p-3 dark:bg-white/6">
          <p className="text-slate-500 dark:text-slate-400">{isAr ? 'الوقت' : 'Time'}</p>
          <p className="font-mono text-xl font-black text-amber-600 dark:text-amber-400" dir="ltr">
            {timeLeft}s
          </p>
        </div>
        <div className="rounded-xl bg-slate-100 p-3 dark:bg-white/6">
          <p className="text-slate-500 dark:text-slate-400">{isAr ? 'النقاط' : 'Score'}</p>
          <p className="font-mono text-xl font-black text-emerald-600 dark:text-emerald-400" dir="ltr">
            {score}
          </p>
        </div>
        <div className="rounded-xl bg-slate-100 p-3 dark:bg-white/6">
          <p className="text-slate-500 dark:text-slate-400">{isAr ? 'سلسلة' : 'Streak'}</p>
          <p className="font-mono text-xl font-black text-purple-600 dark:text-purple-400" dir="ltr">
            {streak >= 5 ? `${streak} (2x)` : streak}
          </p>
        </div>
      </div>

      {phase === 'IDLE' && (
        <button
          type="button"
          onClick={start}
          className="mt-7 inline-flex min-h-[50px] items-center gap-2 rounded-xl bg-purple-600 px-8 py-3 text-base font-bold text-white hover:bg-purple-500 cursor-pointer"
        >
          <Palette className="h-5 w-5" aria-hidden="true" />
          <span>{isAr ? 'ابدأ التحدي' : 'Start Stroop'}</span>
        </button>
      )}

      {phase === 'PLAYING' && (
        <div className="mx-auto mt-6 max-w-lg">
          <div className="rounded-2xl border border-slate-200 bg-slate-950 px-6 py-10 dark:border-white/10">
            <p className={`font-display text-5xl font-black tracking-wider sm:text-6xl ${round.ink.textClass}`}>
              {isAr ? round.word.ar : round.word.en}
            </p>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
            {COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => handlePick(c.id)}
                className={`min-h-[54px] rounded-xl px-3 py-3 text-sm font-black shadow-sm transition-transform active:scale-95 cursor-pointer ${c.btnClass}`}
              >
                {isAr ? c.ar : c.en}
              </button>
            ))}
          </div>
        </div>
      )}

      {phase === 'DONE' && (
        <div className="mx-auto mt-6 max-w-md rounded-2xl border border-purple-500/35 bg-purple-500/10 p-6">
          <Trophy className="mx-auto h-10 w-10 text-amber-500" aria-hidden="true" />
          <p className="mt-2 font-mono text-4xl font-black text-slate-900 dark:text-white" dir="ltr">
            {score} {isAr ? 'نقطة' : 'pts'}
          </p>
          {isNewBest && (
            <p className="mt-2 inline-block rounded-lg bg-amber-400 px-3 py-1 text-xs font-black text-slate-950">
              {isAr ? 'رقم قياسي جديد!' : 'New Personal Best!'}
            </p>
          )}
          <button
            type="button"
            onClick={start}
            className="mt-5 block mx-auto inline-flex items-center gap-2 rounded-xl bg-amber-500 px-7 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>{isAr ? 'العب مجدداً' : 'Play Again'}</span>
          </button>
        </div>
      )}
    </div>
  );
}
