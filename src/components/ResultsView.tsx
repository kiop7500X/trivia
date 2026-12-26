import { Award, CheckCircle2, ClipboardList, Flame, Home, RotateCcw, Trophy, XCircle } from 'lucide-react';
import { getRankByLanguage, UI_COPY } from '../i18n';
import type { AnswerRecord, GameDefinition, Language, SavedGameStats } from '../types';

interface ResultsViewProps {
  game: GameDefinition;
  lang: Language;
  answers: AnswerRecord[];
  bestStreak: number;
  isNewBest: boolean;
  gameStats?: SavedGameStats;
  onReview: () => void;
  onRetry: () => void;
  onChooseAnother: () => void;
}

export function ResultsView({
  game,
  lang,
  answers,
  bestStreak,
  isNewBest,
  gameStats,
  onReview,
  onRetry,
  onChooseAnother,
}: ResultsViewProps) {
  const t = UI_COPY[lang];
  const gameTitle = lang === 'en' ? game.titleEn : game.titleAr;

  const total = answers.length;
  const correctCount = answers.filter((a) => a.isCorrect).length;
  const wrongCount = total - correctCount;
  const percentage = total > 0 ? Math.round((correctCount / total) * 100) : 0;
  const avgSec =
    total > 0
      ? Math.round(answers.reduce((sum, a) => sum + a.timeTakenSec, 0) / total)
      : 0;

  const rank = getRankByLanguage(percentage, lang);

  const toneRing: Record<typeof rank.tone, string> = {
    gold: 'text-amber-500 dark:text-amber-400',
    emerald: 'text-emerald-600 dark:text-emerald-400',
    sky: 'text-sky-600 dark:text-sky-400',
    slate: 'text-slate-600 dark:text-slate-300',
  };

  return (
    <main className="mx-auto max-w-3xl px-4 pb-20 pt-10 sm:px-6 lg:pt-14">
      <section className="animate-fade-up rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm dark:border-white/8 dark:bg-[#151921] dark:shadow-none sm:p-10">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/12">
          <Trophy className={`h-7 w-7 ${toneRing[rank.tone]}`} aria-hidden="true" />
        </div>

        <p className="mt-4 text-xs font-medium text-slate-500 dark:text-slate-400">
          {t.resultFor(gameTitle)}
          {isNewBest && (
            <>
              <span className="mx-2 text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
              <span className="font-semibold text-amber-600 dark:text-amber-400">{t.newBest}</span>
            </>
          )}
        </p>

        <div className="mt-3 flex items-baseline justify-center gap-2 font-mono tabular-nums" dir="ltr">
          <span className="text-6xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-7xl">
            {correctCount}
          </span>
          <span className="text-2xl font-medium text-slate-400 dark:text-slate-500">/ {total}</span>
        </div>

        <p className={`font-display mt-3 text-xl font-bold ${toneRing[rank.tone]}`}>
          {rank.title} · <span className="font-mono tabular-nums">{percentage}%</span>
        </p>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          {rank.subtitle}
        </p>

        <div className="mx-auto mt-7 h-2.5 max-w-md overflow-hidden rounded-full bg-slate-200 dark:bg-white/8">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              percentage >= 75
                ? 'bg-emerald-500'
                : percentage >= 50
                ? 'bg-amber-500'
                : 'bg-rose-500'
            }`}
            style={{ width: `${percentage}%` }}
          />
        </div>

        <div className="mt-8 grid grid-cols-2 gap-4 border-y border-slate-200 py-6 dark:border-white/8 sm:grid-cols-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span className="font-mono tabular-nums text-xl font-bold">{correctCount}</span>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{t.correctAnswers}</p>
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
              <XCircle className="h-4 w-4" aria-hidden="true" />
              <span className="font-mono tabular-nums text-xl font-bold">{wrongCount}</span>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{t.wrongAnswers}</p>
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
              <Flame className="h-4 w-4" aria-hidden="true" />
              <span className="font-mono tabular-nums text-xl font-bold">{bestStreak}</span>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{t.bestStreak}</p>
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 text-sky-600 dark:text-sky-400">
              <Award className="h-4 w-4" aria-hidden="true" />
              <span className="font-mono tabular-nums text-xl font-bold">
                {avgSec}
                {t.secSuffix}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{t.avgTime}</p>
          </div>
        </div>

        {gameStats && (
          <p className="mt-5 text-xs text-slate-500 dark:text-slate-400">
            {t.savedBest(gameTitle)}{' '}
            <span className="font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200">
              {gameStats.bestScore}/{gameStats.bestTotal} ({gameStats.bestPercentage}%)
            </span>
          </p>
        )}

        <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>{t.retry}</span>
          </button>

          <button
            type="button"
            onClick={onReview}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 dark:border-white/12 dark:bg-white/4 dark:text-slate-100 dark:hover:bg-white/8 cursor-pointer whitespace-nowrap"
          >
            <ClipboardList className="h-4 w-4 text-amber-500 dark:text-amber-400" aria-hidden="true" />
            <span>{t.reviewAnswers}</span>
          </button>

          <button
            type="button"
            onClick={onChooseAnother}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-slate-200 px-6 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-slate-100 cursor-pointer whitespace-nowrap"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            <span>{t.chooseAnother}</span>
          </button>
        </div>
      </section>
    </main>
  );
}
