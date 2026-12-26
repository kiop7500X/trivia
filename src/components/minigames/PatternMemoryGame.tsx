import { useEffect, useRef, useState } from 'react';
import { Grid2X2, RotateCcw } from 'lucide-react';
import type { Language } from '../../types';
import { playClickSound, playFinishSound, playPadTone, playWrongSound } from '../../utils/sound';

interface PatternMemoryGameProps {
  lang: Language;
  soundEnabled: boolean;
  onFinish: (level: number) => { isNewBest: boolean };
}

const PAD_STYLES = [
  { base: 'bg-emerald-600/25 border-emerald-500/40', active: 'bg-emerald-500 border-emerald-300 scale-[0.97]' },
  { base: 'bg-rose-600/25 border-rose-500/40', active: 'bg-rose-500 border-rose-300 scale-[0.97]' },
  { base: 'bg-amber-500/25 border-amber-500/40', active: 'bg-amber-400 border-amber-200 scale-[0.97]' },
  { base: 'bg-sky-600/25 border-sky-500/40', active: 'bg-sky-500 border-sky-300 scale-[0.97]' },
];

export function PatternMemoryGame({ lang, soundEnabled, onFinish }: PatternMemoryGameProps) {
  const [phase, setPhase] = useState<'IDLE' | 'SHOWING' | 'INPUT' | 'DONE'>('IDLE');
  const [sequence, setSequence] = useState<number[]>([]);
  const [playerIndex, setPlayerIndex] = useState(0);
  const [activePad, setActivePad] = useState<number | null>(null);
  const [levelReached, setLevelReached] = useState(0);
  const [isNewBest, setIsNewBest] = useState(false);

  const timersRef = useRef<number[]>([]);
  const isAr = lang === 'ar';

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const playSequence = (seq: number[]) => {
    clearTimers();
    setPhase('SHOWING');
    setPlayerIndex(0);

    seq.forEach((pad, step) => {
      const startDelay = 450 + step * 620;
      const t1 = window.setTimeout(() => {
        setActivePad(pad);
        if (soundEnabled) playPadTone(pad);
      }, startDelay);
      const t2 = window.setTimeout(() => {
        setActivePad(null);
      }, startDelay + 380);
      timersRef.current.push(t1, t2);
    });

    const endTimer = window.setTimeout(() => {
      setPhase('INPUT');
    }, 450 + seq.length * 620 + 80);
    timersRef.current.push(endTimer);
  };

  const handleStart = () => {
    if (soundEnabled) playClickSound();
    const first = [Math.floor(Math.random() * 4)];
    setSequence(first);
    setLevelReached(1);
    setIsNewBest(false);
    playSequence(first);
  };

  const handlePadPress = (pad: number) => {
    if (phase !== 'INPUT') return;
    setActivePad(pad);
    if (soundEnabled) playPadTone(pad);
    const t = window.setTimeout(() => setActivePad(null), 180);
    timersRef.current.push(t);

    if (pad !== sequence[playerIndex]) {
      const achieved = Math.max(0, sequence.length - 1);
      setLevelReached(achieved);
      const result = onFinish(achieved);
      setIsNewBest(result.isNewBest);
      if (soundEnabled) {
        if (result.isNewBest && achieved > 0) playFinishSound(true);
        else playWrongSound();
      }
      setPhase('DONE');
      return;
    }

    const nextIdx = playerIndex + 1;
    if (nextIdx >= sequence.length) {
      const nextSeq = [...sequence, Math.floor(Math.random() * 4)];
      setSequence(nextSeq);
      setLevelReached(nextSeq.length);
      const nextTimer = window.setTimeout(() => playSequence(nextSeq), 450);
      timersRef.current.push(nextTimer);
    } else {
      setPlayerIndex(nextIdx);
    }
  };

  const padLabelsAr = ['أخضر', 'أحمر', 'أصفر', 'أزرق'];
  const padLabelsEn = ['Green', 'Red', 'Amber', 'Blue'];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600 dark:text-slate-400">
        <span className="tabular-nums">
          {isAr ? `المستوى: ${phase === 'IDLE' ? 0 : sequence.length}` : `Level: ${phase === 'IDLE' ? 0 : sequence.length}`}
        </span>
        <span className="font-medium text-amber-600 dark:text-amber-400">
          {phase === 'SHOWING'
            ? isAr ? 'راقب التسلسل...' : 'Watch the pattern...'
            : phase === 'INPUT'
            ? isAr ? 'دورك الآن!' : 'Your turn!'
            : ''}
        </span>
      </div>

      {phase === 'IDLE' && (
        <div className="flex min-h-[300px] flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-white/10 dark:bg-[#151921]">
          <Grid2X2 className="h-10 w-10 text-amber-500 dark:text-amber-400" aria-hidden="true" />
          <h3 className="font-display mt-4 text-xl font-bold text-slate-900 dark:text-slate-50">
            {isAr ? 'تذكّر التسلسل' : 'Pattern Repeat'}
          </h3>
          <p className="mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400">
            {isAr
              ? 'راقب ترتيب إضاءة المربعات الأربعة وأعد الضغط عليها بنفس الترتيب تماماً.'
              : 'Watch the lit pads in order and repeat the exact sequence back.'}
          </p>
          <button
            type="button"
            onClick={handleStart}
            className="mt-6 min-h-[44px] rounded-lg bg-amber-500 px-6 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400 cursor-pointer"
          >
            {isAr ? 'ابدأ اللعبة' : 'Start Game'}
          </button>
        </div>
      )}

      {(phase === 'SHOWING' || phase === 'INPUT') && (
        <div className="mx-auto grid max-w-sm grid-cols-2 gap-4">
          {PAD_STYLES.map((style, idx) => {
            const lit = activePad === idx;
            return (
              <button
                key={idx}
                type="button"
                disabled={phase === 'SHOWING'}
                onClick={() => handlePadPress(idx)}
                aria-label={isAr ? padLabelsAr[idx] : padLabelsEn[idx]}
                className={`aspect-square min-h-[112px] rounded-2xl border-2 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                  lit ? style.active : style.base
                } ${phase === 'INPUT' ? 'cursor-pointer' : 'cursor-default'}`}
              />
            );
          })}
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
            {levelReached} <span className="text-xl text-slate-500">{isAr ? 'مستوى' : 'lvl'}</span>
          </p>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            {isAr ? `تذكّرت بنجاح ${levelReached} خطوات متتالية!` : `You memorized ${levelReached} consecutive steps!`}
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
