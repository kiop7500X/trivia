import { useCallback, useEffect, useState } from 'react';
import { Calculator, RotateCcw } from 'lucide-react';
import type { Language } from '../../types';
import { playClickSound, playCorrectSound, playFinishSound, playWrongSound } from '../../utils/sound';

interface SpeedMathGameProps {
  lang: Language;
  soundEnabled: boolean;
  onFinish: (score: number) => { isNewBest: boolean };
}

interface MathProblem {
  prompt: string;
  answer: number;
  options: number[];
}

const DURATION_SEC = 45;

function generateProblem(level: number): MathProblem {
  const ops = level >= 6 ? ['+', '-', '×', '÷'] : level >= 3 ? ['+', '-', '×'] : ['+', '-'];
  const op = ops[Math.floor(Math.random() * ops.length)];
  let a = 0;
  let b = 0;
  let answer = 0;

  if (op === '+') {
    a = 6 + Math.floor(Math.random() * (14 + level * 4));
    b = 5 + Math.floor(Math.random() * (14 + level * 3));
    answer = a + b;
  } else if (op === '-') {
    b = 4 + Math.floor(Math.random() * (12 + level * 2));
    answer = 3 + Math.floor(Math.random() * (14 + level * 3));
    a = answer + b;
  } else if (op === '×') {
    a = 3 + Math.floor(Math.random() * 10);
    b = 3 + Math.floor(Math.random() * 9);
    answer = a * b;
  } else {
    b = 2 + Math.floor(Math.random() * 9);
    answer = 3 + Math.floor(Math.random() * 11);
    a = b * answer;
  }

  const set = new Set<number>([answer]);
  while (set.size < 4) {
    const offset = (Math.floor(Math.random() * 5) + 1) * (Math.random() > 0.5 ? 1 : -1);
    const candidate = Math.max(0, answer + offset);
    set.add(candidate);
  }
  const options = Array.from(set).sort(() => Math.random() - 0.5);

  return { prompt: `${a} ${op} ${b} = ?`, answer, options };
}

export function SpeedMathGame({ lang, soundEnabled, onFinish }: SpeedMathGameProps) {
  const [phase, setPhase] = useState<'IDLE' | 'PLAYING' | 'DONE'>('IDLE');
  const [timeLeft, setTimeLeft] = useState(DURATION_SEC);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [problem, setProblem] = useState<MathProblem>(() => generateProblem(0));
  const [feedback, setFeedback] = useState<'ok' | 'bad' | null>(null);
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

  const handleAnswer = useCallback(
    (value: number) => {
      if (phase !== 'PLAYING') return;
      if (value === problem.answer) {
        if (soundEnabled) playCorrectSound();
        const nextScore = score + 1;
        setScore(nextScore);
        setStreak((s) => s + 1);
        setFeedback('ok');
        setProblem(generateProblem(nextScore));
      } else {
        if (soundEnabled) playWrongSound();
        setStreak(0);
        setFeedback('bad');
        setProblem(generateProblem(score));
      }
      window.setTimeout(() => setFeedback(null), 200);
    },
    [phase, problem.answer, score, soundEnabled]
  );

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const onKey = (e: KeyboardEvent) => {
      const idx = ['1', '2', '3', '4'].indexOf(e.key);
      if (idx !== -1 && problem.options[idx] !== undefined) {
        handleAnswer(problem.options[idx]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleAnswer, phase, problem.options]);

  const handleStart = () => {
    if (soundEnabled) playClickSound();
    setScore(0);
    setStreak(0);
    setTimeLeft(DURATION_SEC);
    setProblem(generateProblem(0));
    setIsNewBest(false);
    setFeedback(null);
    setPhase('PLAYING');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600 dark:text-slate-400 tabular-nums">
        <div className="flex items-center gap-4">
          <span>{isAr ? `النقاط: ${score}` : `Score: ${score}`}</span>
          <span aria-hidden="true">·</span>
          <span>{isAr ? `السلسلة: ${streak}` : `Streak: ${streak}`}</span>
        </div>
        <span className="font-mono font-semibold text-amber-600 dark:text-amber-400">
          {timeLeft} {isAr ? 'ث' : 's'}
        </span>
      </div>

      {phase === 'IDLE' && (
        <div className="flex min-h-[300px] flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-white/10 dark:bg-[#151921]">
          <Calculator className="h-10 w-10 text-amber-500 dark:text-amber-400" aria-hidden="true" />
          <h3 className="font-display mt-4 text-xl font-bold text-slate-900 dark:text-slate-50">
            {isAr ? 'الحساب السريع' : 'Speed Math'}
          </h3>
          <p className="mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400">
            {isAr
              ? `حل أكبر عدد من المعادلات المتدرجة الصعوبة خلال ${DURATION_SEC} ثانية (تدعم الأزرار 1–4).`
              : `Solve as many escalating math equations as possible in ${DURATION_SEC} seconds (keys 1–4 supported).`}
          </p>
          <button
            type="button"
            onClick={handleStart}
            className="mt-6 min-h-[44px] rounded-lg bg-amber-500 px-6 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400 cursor-pointer"
          >
            {isAr ? 'ابدأ السباق' : 'Start Sprint'}
          </button>
        </div>
      )}

      {phase === 'PLAYING' && (
        <div
          className={`rounded-xl border p-8 text-center transition-colors duration-150 ${
            feedback === 'ok'
              ? 'border-emerald-500/60 bg-emerald-500/10'
              : feedback === 'bad'
              ? 'border-rose-500/60 bg-rose-500/10'
              : 'border-slate-200 bg-white dark:border-white/10 dark:bg-[#151921]'
          }`}
        >
          <p
            dir="ltr"
            className="font-mono tabular-nums text-4xl font-bold text-slate-900 dark:text-slate-50 sm:text-5xl"
          >
            {problem.prompt}
          </p>
          <div className="mx-auto mt-8 grid max-w-md grid-cols-2 gap-3">
            {problem.options.map((opt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleAnswer(opt)}
                className="flex min-h-[56px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 font-mono text-2xl font-bold tabular-nums text-slate-900 transition-colors hover:border-amber-500 hover:bg-amber-500/10 active:scale-[0.98] dark:border-white/10 dark:bg-[#1E2430] dark:text-slate-50 dark:hover:border-amber-400 cursor-pointer"
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      )}

      {phase === 'DONE' && (
        <div className="flex min-h-[300px] flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-white/10 dark:bg-[#151921]">
          {isNewBest && (
            <p className="mb-2 text-xs font-semibold text-amber-600 dark:text-amber-400">
              {isAr ? 'رقم قياسي جديد!' : 'New Personal Best!'}
            </p>
          )}
          <p className="font-mono tabular-nums text-5xl font-bold text-slate-900 dark:text-slate-50">
            {score} <span className="text-xl text-slate-500">{isAr ? 'نقطة' : 'pts'}</span>
          </p>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            {isAr ? `أنهيت السباق بحل ${score} معادلة صحيحة!` : `You solved ${score} equations accurately!`}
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
