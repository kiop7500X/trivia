import { useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard, RotateCcw, Trophy } from 'lucide-react';
import type { Language } from '../../types';
import { playClickSound, playCorrectSound, playWrongSound } from '../../utils/sound';

interface TypingSpeedGameProps {
  lang: Language;
  soundEnabled: boolean;
  onFinish: (wpm: number) => { isNewBest: boolean };
}

const WORDS_EN = [
  'minecraft', 'creeper', 'diamond', 'nether', 'redstone', 'portal', 'fortnite', 'victory',
  'sniper', 'headshot', 'grenade', 'reload', 'rocket', 'aerial', 'turbo', 'champion',
  'legend', 'ranked', 'bossfight', 'shield', 'armor', 'potion', 'weapon', 'quest',
  'shadow', 'phantom', 'hunter', 'stealth', 'combo', 'arcade', 'speedrun', 'pixel',
  'dragon', 'castle', 'knight', 'wizard', 'galaxy', 'meteor', 'strike', 'tactical',
  'arena', 'duel', 'clutch', 'respawn', 'turret', 'beacon', 'compass', 'crystal',
];

const WORDS_AR = [
  'ماينكرافت', 'دايموند', 'كريبر', 'سنايبر', 'قنبلة', 'تحدي', 'أسطورة', 'مغامرة',
  'بطولة', 'مهارة', 'سرعة', 'تصويب', 'درع', 'سلاح', 'خريطة', 'فوز',
  'مباراة', 'تكتيك', 'فريق', 'مقاتل', 'قائد', 'حارس', 'هدف', 'صاروخ',
  'كنز', 'قلعة', 'نينجا', 'بطل', 'مكافأة', 'إنجاز', 'مهمة', 'منافس',
  'مواجهة', 'جولة', 'ساحة', 'مضمار', 'شجاعة', 'تركيز', 'دقة', 'ذاكرة',
];

const ROUND_SECONDS = 30;

function pickWord(pool: string[], prev?: string): string {
  for (let i = 0; i < 8; i++) {
    const candidate = pool[Math.floor(Math.random() * pool.length)];
    if (candidate !== prev) return candidate;
  }
  return pool[0];
}

export function TypingSpeedGame({ lang, soundEnabled, onFinish }: TypingSpeedGameProps) {
  const isAr = lang === 'ar';
  const pool = isAr ? WORDS_AR : WORDS_EN;

  const [phase, setPhase] = useState<'IDLE' | 'PLAYING' | 'DONE'>('IDLE');
  const [target, setTarget] = useState(() => pickWord(pool));
  const [input, setInput] = useState('');
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [wordsDone, setWordsDone] = useState(0);
  const [charsOk, setCharsOk] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [isNewBest, setIsNewBest] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const charsOkRef = useRef(0);
  const wordsDoneRef = useRef(0);
  const finishedRef = useRef(false);

  useEffect(() => {
    setTarget(pickWord(isAr ? WORDS_AR : WORDS_EN));
    setInput('');
  }, [isAr]);

  const finishRound = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const wpm = Math.max(0, Math.round((charsOkRef.current / 5) * (60 / ROUND_SECONDS)));
    const saved = onFinish(wpm);
    setIsNewBest(saved.isNewBest);
    setPhase('DONE');
  }, [onFinish]);

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          finishRound();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [finishRound, phase]);

  const start = () => {
    if (soundEnabled) playClickSound();
    finishedRef.current = false;
    charsOkRef.current = 0;
    wordsDoneRef.current = 0;
    setWordsDone(0);
    setCharsOk(0);
    setMistakes(0);
    setTimeLeft(ROUND_SECONDS);
    setTarget(pickWord(pool));
    setInput('');
    setIsNewBest(false);
    setPhase('PLAYING');
    window.setTimeout(() => inputRef.current?.focus(), 40);
  };

  const handleChange = (val: string) => {
    if (phase !== 'PLAYING') return;
    const trimmed = val.trimStart();
    const clean = trimmed.replace(/\s+$/, '');

    // Auto-submit on exact match OR space press
    if (clean === target) {
      if (soundEnabled) playCorrectSound();
      wordsDoneRef.current += 1;
      charsOkRef.current += target.length + 1;
      setWordsDone(wordsDoneRef.current);
      setCharsOk(charsOkRef.current);
      setTarget((curr) => pickWord(pool, curr));
      setInput('');
      return;
    }

    if (trimmed.endsWith(' ')) {
      if (soundEnabled) playWrongSound();
      setMistakes((m) => m + 1);
      setTarget((curr) => pickWord(pool, curr));
      setInput('');
      return;
    }

    setInput(trimmed);
  };

  const elapsed = Math.max(1, ROUND_SECONDS - timeLeft);
  const liveWpm = Math.round((charsOk / 5) * (60 / elapsed));
  const finalWpm = Math.round((charsOk / 5) * (60 / ROUND_SECONDS));
  const accuracy =
    wordsDone + mistakes > 0
      ? Math.round((wordsDone / (wordsDone + mistakes)) * 100)
      : 100;

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm dark:border-white/10 dark:bg-[#151921] sm:p-8">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-500/15 text-sky-600 dark:text-sky-400">
        <Keyboard className="h-6 w-6" aria-hidden="true" />
      </div>

      <h2 className="font-display mt-3 text-2xl font-bold text-slate-900 dark:text-white">
        {isAr ? 'سرعة الكتابة (30 ثانية)' : 'Typing Speed Test (30s)'}
      </h2>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        {isAr
          ? 'اكتب الكلمات بسرعة ودقة لقياس سرعتك (WPM)!'
          : 'Type each gaming word accurately to boost your WPM score!'}
      </p>

      <div className="mx-auto mt-5 grid max-w-md grid-cols-3 gap-3 text-xs">
        <div className="rounded-xl bg-slate-100 p-3 dark:bg-white/6">
          <p className="text-slate-500 dark:text-slate-400">{isAr ? 'الوقت' : 'Time'}</p>
          <p className="font-mono text-xl font-black text-amber-600 dark:text-amber-400" dir="ltr">
            {timeLeft}s
          </p>
        </div>
        <div className="rounded-xl bg-slate-100 p-3 dark:bg-white/6">
          <p className="text-slate-500 dark:text-slate-400">{isAr ? 'السرعة' : 'WPM'}</p>
          <p className="font-mono text-xl font-black text-sky-600 dark:text-sky-400" dir="ltr">
            {phase === 'DONE' ? finalWpm : liveWpm}
          </p>
        </div>
        <div className="rounded-xl bg-slate-100 p-3 dark:bg-white/6">
          <p className="text-slate-500 dark:text-slate-400">{isAr ? 'كلمات' : 'Words'}</p>
          <p className="font-mono text-xl font-black text-emerald-600 dark:text-emerald-400" dir="ltr">
            {wordsDone}
          </p>
        </div>
      </div>

      {phase === 'IDLE' && (
        <button
          type="button"
          onClick={start}
          className="mt-7 inline-flex min-h-[50px] items-center gap-2 rounded-xl bg-sky-600 px-8 py-3 text-base font-bold text-white hover:bg-sky-500 cursor-pointer"
        >
          <Keyboard className="h-5 w-5" aria-hidden="true" />
          <span>{isAr ? 'ابدأ الاختبار' : 'Start Typing'}</span>
        </button>
      )}

      {phase === 'PLAYING' && (
        <div className="mx-auto mt-6 max-w-lg">
          <div className="rounded-2xl border-2 border-sky-500/40 bg-slate-50 px-6 py-7 dark:bg-slate-950/70">
            <p className="font-display text-3xl font-black tracking-wide text-slate-900 dark:text-white sm:text-4xl">
              {target.split('').map((ch, i) => {
                const typed = input[i];
                const tone =
                  typed === undefined
                    ? ''
                    : typed === ch
                      ? 'text-emerald-500'
                      : 'text-rose-500 underline';
                return (
                  <span key={`${i}-${ch}`} className={tone}>
                    {ch}
                  </span>
                );
              })}
            </p>
          </div>

          <input
            ref={inputRef}
            type="text"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            value={input}
            onChange={(e) => handleChange(e.target.value)}
            placeholder={isAr ? 'اكتب الكلمة هنا...' : 'Type the word here...'}
            className="mt-4 w-full rounded-xl border-2 border-slate-300 bg-white px-5 py-4 text-center text-xl font-bold text-slate-900 focus:border-sky-500 focus:outline-none dark:border-white/20 dark:bg-black dark:text-white"
          />
          <p className="mt-2 text-xs text-slate-500">
            {isAr ? 'تنتقل الكلمة تلقائياً فور كتابتها بشكل صحيح.' : 'Advances automatically on exact match.'}
          </p>
        </div>
      )}

      {phase === 'DONE' && (
        <div className="mx-auto mt-6 max-w-md rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-6">
          <Trophy className="mx-auto h-10 w-10 text-amber-500" aria-hidden="true" />
          <p className="mt-2 font-mono text-4xl font-black text-slate-900 dark:text-white" dir="ltr">
            {finalWpm} WPM
          </p>
          <p className="mt-1 text-sm font-semibold text-slate-600 dark:text-slate-300">
            {isAr
              ? `الكلمات: ${wordsDone} · الدقة: ${accuracy}%`
              : `Words: ${wordsDone} · Accuracy: ${accuracy}%`}
          </p>
          {isNewBest && (
            <p className="mt-2 inline-block rounded-lg bg-amber-400 px-3 py-1 text-xs font-black text-slate-950">
              {isAr ? 'رقم قياسي جديد!' : 'New Personal Best!'}
            </p>
          )}
          <button
            type="button"
            onClick={start}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-amber-500 px-7 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>{isAr ? 'إعادة الاختبار' : 'Try Again'}</span>
          </button>
        </div>
      )}
    </div>
  );
}
