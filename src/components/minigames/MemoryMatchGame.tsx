import { useEffect, useState } from 'react';
import {
  Anchor,
  Crown,
  Flame,
  Gamepad2,
  Ghost,
  RotateCcw,
  Shield,
  Swords,
  Zap,
} from 'lucide-react';
import type { Language } from '../../types';
import { playClickSound, playCorrectSound, playFinishSound, playWrongSound } from '../../utils/sound';

interface MemoryMatchGameProps {
  lang: Language;
  soundEnabled: boolean;
  onFinish: (moves: number) => { isNewBest: boolean };
}

interface CardItem {
  id: number;
  iconKey: number;
  matched: boolean;
}

const ICONS = [Crown, Flame, Gamepad2, Ghost, Shield, Swords, Zap, Anchor];
const ICON_COLORS = [
  'text-amber-500',
  'text-orange-500',
  'text-sky-500',
  'text-purple-500',
  'text-emerald-500',
  'text-rose-500',
  'text-yellow-500',
  'text-cyan-500',
];

function createDeck(): CardItem[] {
  const pairs = ICONS.flatMap((_, idx) => [idx, idx]);
  for (let i = pairs.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
  }
  return pairs.map((iconKey, id) => ({ id, iconKey, matched: false }));
}

export function MemoryMatchGame({ lang, soundEnabled, onFinish }: MemoryMatchGameProps) {
  const [deck, setDeck] = useState<CardItem[]>(() => createDeck());
  const [flipped, setFlipped] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);
  const [done, setDone] = useState(false);
  const [isNewBest, setIsNewBest] = useState(false);

  const isAr = lang === 'ar';
  const matchedPairs = deck.filter((c) => c.matched).length / 2;

  useEffect(() => {
    if (flipped.length !== 2) return;
    const [aIdx, bIdx] = flipped;
    const first = deck[aIdx];
    const second = deck[bIdx];

    setLocked(true);
    const timer = window.setTimeout(() => {
      if (first.iconKey === second.iconKey) {
        if (soundEnabled) playCorrectSound();
        const nextDeck = deck.map((card, i) =>
          i === aIdx || i === bIdx ? { ...card, matched: true } : card
        );
        setDeck(nextDeck);
        const allMatched = nextDeck.every((c) => c.matched);
        if (allMatched) {
          const result = onFinish(moves);
          setIsNewBest(result.isNewBest);
          if (soundEnabled) playFinishSound(result.isNewBest);
          setDone(true);
        }
      } else {
        if (soundEnabled) playWrongSound();
      }
      setFlipped([]);
      setLocked(false);
    }, 520);

    return () => window.clearTimeout(timer);
  }, [deck, flipped, moves, onFinish, soundEnabled]);

  const handleFlip = (index: number) => {
    if (locked || done) return;
    if (flipped.includes(index) || deck[index].matched) return;
    if (soundEnabled) playClickSound();
    const nextFlipped = [...flipped, index];
    setFlipped(nextFlipped);
    if (nextFlipped.length === 2) {
      setMoves((m) => m + 1);
    }
  };

  const handleReset = () => {
    if (soundEnabled) playClickSound();
    setDeck(createDeck());
    setFlipped([]);
    setMoves(0);
    setLocked(false);
    setDone(false);
    setIsNewBest(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600 dark:text-slate-400">
        <div className="flex items-center gap-4 tabular-nums">
          <span>
            {isAr ? `المحاولات: ${moves}` : `Moves: ${moves}`}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {isAr ? `الأزواج: ${matchedPairs} / ${ICONS.length}` : `Pairs: ${matchedPairs} / ${ICONS.length}`}
          </span>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-white/6 dark:text-slate-200 dark:hover:bg-white/12 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isAr ? 'إعادة خلط' : 'Shuffle'}</span>
        </button>
      </div>

      {done ? (
        <div className="flex min-h-[280px] flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-white/10 dark:bg-[#151921]">
          {isNewBest && (
            <p className="mb-2 text-xs font-semibold text-amber-600 dark:text-amber-400">
              {isAr ? 'رقم قياسي جديد!' : 'New Personal Best!'}
            </p>
          )}
          <p className="font-mono tabular-nums text-5xl font-bold text-slate-900 dark:text-slate-50">
            {moves} <span className="text-xl text-slate-500">{isAr ? 'محاولة' : 'moves'}</span>
          </p>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            {isAr ? 'طابقت جميع الأزواج الثمانية بنجاح!' : 'You matched all 8 pairs!'}
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-amber-500 px-6 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>{isAr ? 'العب مجدداً' : 'Play Again'}</span>
          </button>
        </div>
      ) : (
        <div className="mx-auto grid max-w-md grid-cols-4 gap-3">
          {deck.map((card, index) => {
            const isRevealed = card.matched || flipped.includes(index);
            const Icon = ICONS[card.iconKey];
            const colorClass = ICON_COLORS[card.iconKey];
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => handleFlip(index)}
                aria-label={isAr ? `بطاقة ${index + 1}` : `Card ${index + 1}`}
                className={`flex aspect-square min-h-[64px] items-center justify-center rounded-xl border text-2xl transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 cursor-pointer ${
                  card.matched
                    ? 'border-emerald-500/40 bg-emerald-500/10'
                    : isRevealed
                    ? 'border-amber-500/60 bg-white dark:bg-[#1E2430]'
                    : 'border-slate-200 bg-slate-100 hover:border-amber-500/50 hover:bg-slate-200/70 dark:border-white/10 dark:bg-[#151921] dark:hover:bg-[#1D2330]'
                }`}
              >
                {isRevealed ? (
                  <Icon className={`h-8 w-8 ${colorClass}`} aria-hidden="true" />
                ) : (
                  <span className="font-mono text-lg font-bold text-slate-400 dark:text-slate-600">
                    ?
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
