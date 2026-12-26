import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { UI_COPY } from '../i18n';
import type { AnswerRecord, GameDefinition, Language } from '../types';

interface ReviewViewProps {
  game: GameDefinition;
  lang: Language;
  answers: AnswerRecord[];
  onBackToResults: () => void;
  onRetry: () => void;
}

type ReviewFilter = 'all' | 'correct' | 'wrong';

export function ReviewView({ game, lang, answers, onBackToResults, onRetry }: ReviewViewProps) {
  const [filter, setFilter] = useState<ReviewFilter>('all');
  const t = UI_COPY[lang];
  const BackArrow = lang === 'ar' ? ArrowRight : ArrowLeft;
  const gameTitle = lang === 'en' ? game.titleEn : game.titleAr;

  const correctCount = useMemo(() => answers.filter((a) => a.isCorrect).length, [answers]);
  const wrongCount = answers.length - correctCount;

  const visible = useMemo(() => {
    if (filter === 'correct') return answers.filter((a) => a.isCorrect);
    if (filter === 'wrong') return answers.filter((a) => !a.isCorrect);
    return answers;
  }, [answers, filter]);

  return (
    <main className="mx-auto max-w-4xl px-4 pb-20 pt-8 sm:px-6 lg:pt-12">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToResults}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 cursor-pointer"
        >
          <BackArrow className="h-4 w-4" aria-hidden="true" />
          <span>{t.backToResults}</span>
        </button>

        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-400 cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t.retryShort}</span>
        </button>
      </div>

      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 dark:border-white/8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
            {t.reviewTitle(gameTitle)}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 tabular-nums">
            {t.reviewSummary(correctCount, answers.length)}
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-white/6 dark:bg-[#151921]">
          {[
            { id: 'all' as const, label: t.filterAll(answers.length) },
            { id: 'correct' as const, label: t.filterCorrect(correctCount) },
            { id: 'wrong' as const, label: t.filterWrong(wrongCount) },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                filter === tab.id
                  ? 'bg-white text-amber-600 shadow-sm dark:bg-[#232A38] dark:text-amber-400 dark:shadow-none'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="mt-10 rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-white/8 dark:bg-[#151921] dark:text-slate-400">
          {t.emptyReview}
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {visible.map((item, idx) => {
            const correctText = item.question.options[item.question.correctIndex];
            const chosenText =
              item.selectedIndex !== null
                ? item.question.options[item.selectedIndex]
                : t.timedOutText;

            return (
              <article
                key={`${item.question.id}-${idx}`}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/8 dark:bg-[#151921] dark:shadow-none"
              >
                <div className="flex items-start justify-between gap-4">
                  <h2 className="font-display text-base font-semibold leading-snug text-slate-900 dark:text-slate-100">
                    {item.question.question}
                  </h2>
                  {item.isCorrect ? (
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      <span>{t.correctShort}</span>
                    </span>
                  ) : (
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-rose-600 dark:text-rose-400">
                      <XCircle className="h-4 w-4" aria-hidden="true" />
                      <span>{t.wrongShort}</span>
                    </span>
                  )}
                </div>

                <div className="mt-4 grid grid-cols-1 gap-2.5 text-sm sm:grid-cols-2">
                  <div
                    className={`rounded-lg border px-3.5 py-2.5 ${
                      item.isCorrect
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200'
                        : 'border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200'
                    }`}
                  >
                    <p className="text-[11px] opacity-80">{t.yourAnswer}</p>
                    <p className="mt-0.5 font-medium">{chosenText}</p>
                  </div>
                  {!item.isCorrect && (
                    <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
                      <p className="text-[11px] opacity-80">{t.rightAnswer}</p>
                      <p className="mt-0.5 font-medium">{correctText}</p>
                    </div>
                  )}
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {item.question.explanation}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
