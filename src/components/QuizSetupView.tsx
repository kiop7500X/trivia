import { ArrowLeft, ArrowRight, Check, Clock, Layers, Pickaxe, Shuffle, Trophy } from 'lucide-react';
import { GAME_EN_META, UI_COPY } from '../i18n';
import type { GameDefinition, Language, QuizSettings, SavedGameStats } from '../types';
import { GameCover } from './GameCover';

interface QuizSetupViewProps {
  game: GameDefinition;
  lang: Language;
  gameStats?: SavedGameStats;
  settings: QuizSettings;
  onChangeSettings: (next: QuizSettings) => void;
  onStart: () => void;
  onPlayKrillion: () => void;
  onBack: () => void;
}

export function QuizSetupView({
  game,
  lang,
  gameStats,
  settings,
  onChangeSettings,
  onStart,
  onPlayKrillion,
  onBack,
}: QuizSetupViewProps) {
  const t = UI_COPY[lang];
  const enMeta = GAME_EN_META[game.id];
  const displayTitle = lang === 'en' ? game.titleEn : game.titleAr;
  const secondaryTitle = lang === 'en' ? game.titleAr : game.titleEn;
  const displayCategory =
    lang === 'en' ? (enMeta?.categoryLabel ?? game.categoryLabel) : game.categoryLabel;
  const displayDesc =
    lang === 'en' ? (enMeta?.description ?? game.description) : game.description;

  const BackArrow = lang === 'ar' ? ArrowRight : ArrowLeft;
  const ForwardArrow = lang === 'ar' ? ArrowLeft : ArrowRight;

  const counts: Array<{ value: 10 | 20 | 30; label: string; hint: string }> = [
    { value: 10, label: t.q10, hint: t.q10Hint },
    { value: 20, label: t.q20, hint: t.q20Hint },
    { value: 30, label: t.q30, hint: t.q30Hint },
  ];

  return (
    <main className="mx-auto max-w-4xl px-4 pb-20 pt-8 sm:px-6 lg:px-8 lg:pt-12">
      <button
        type="button"
        onClick={onBack}
        className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 cursor-pointer"
      >
        <BackArrow className="h-4 w-4" aria-hidden="true" />
        <span>{t.backToGames}</span>
      </button>

      <div className="animate-fade-up overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-white/8 dark:bg-[#151921] dark:shadow-none">
        {/* Top split header */}
        <div className="grid grid-cols-1 items-stretch md:grid-cols-12">
          <GameCover
            game={game}
            className="aspect-[4/3] w-full md:col-span-5 md:aspect-auto md:h-full"
          >
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent dark:from-[#151921]/80" />
          </GameCover>

          <div className="flex flex-col justify-center p-6 sm:p-8 md:col-span-7">
            <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
              {displayCategory} · {game.releaseYear} · {t.questionsUnit(game.questions.length)}
            </p>
            <h1 className="font-display mt-2 text-3xl font-bold text-slate-900 dark:text-slate-50">
              {displayTitle}
            </h1>
            <p className="font-mono mt-0.5 text-xs text-slate-500">{secondaryTitle}</p>
            <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {displayDesc}
            </p>

            {gameStats && (
              <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-200 pt-4 text-xs dark:border-white/8">
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-400">
                  <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="tabular-nums">
                    {t.bestLabel} {gameStats.bestScore}/{gameStats.bestTotal} ({gameStats.bestPercentage}%)
                  </span>
                </span>
                <span className="text-slate-400 dark:text-slate-600" aria-hidden="true">·</span>
                <span className="tabular-nums text-slate-500 dark:text-slate-400">
                  {t.attemptsCount(gameStats.attempts)}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Quiz Settings Controls */}
        <div className="border-t border-slate-200 p-6 dark:border-white/8 sm:p-8">
          <div className="space-y-6">
            {/* Count selector */}
            <div>
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
                <Layers className="h-4 w-4 text-amber-500 dark:text-amber-400" aria-hidden="true" />
                <span>{t.questionCountTitle}</span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {counts.map((opt) => {
                  const selected = settings.questionCount === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        onChangeSettings({ ...settings, questionCount: opt.value })
                      }
                      className={`flex items-center justify-between rounded-xl border px-4 py-3 transition-colors duration-150 cursor-pointer ${
                        lang === 'ar' ? 'text-right' : 'text-left'
                      } ${
                        selected
                          ? 'border-amber-500 bg-amber-500/10 text-amber-900 dark:border-amber-400 dark:bg-amber-500/12 dark:text-amber-200'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-white/8 dark:bg-[#1B212C] dark:text-slate-300 dark:hover:border-white/20'
                      }`}
                    >
                      <div>
                        <p className="font-display text-base font-bold tabular-nums">{opt.label}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{opt.hint}</p>
                      </div>
                      {selected && (
                        <Check
                          className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Timer and Shuffle row */}
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
                  <Clock className="h-4 w-4 text-amber-500 dark:text-amber-400" aria-hidden="true" />
                  <span>{t.timerTitle}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 rounded-lg bg-slate-100 p-1 dark:bg-[#0E1218]">
                  {[
                    { value: 0 as const, label: t.noTimer },
                    { value: 20 as const, label: t.sec20 },
                  ].map((item) => {
                    const active = settings.timerSeconds === item.value;
                    return (
                      <button
                        key={item.value}
                        type="button"
                        onClick={() =>
                          onChangeSettings({ ...settings, timerSeconds: item.value })
                        }
                        className={`min-h-[40px] whitespace-nowrap rounded-md px-3 text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'bg-white text-amber-600 shadow-sm dark:bg-[#232A38] dark:text-amber-400 dark:shadow-none'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
                  <Shuffle className="h-4 w-4 text-amber-500 dark:text-amber-400" aria-hidden="true" />
                  <span>{t.orderTitle}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 rounded-lg bg-slate-100 p-1 dark:bg-[#0E1218]">
                  {[
                    { value: true, label: t.shuffled },
                    { value: false, label: t.ordered },
                  ].map((s) => {
                    const active = settings.shuffle === s.value;
                    return (
                      <button
                        key={String(s.value)}
                        type="button"
                        onClick={() =>
                          onChangeSettings({ ...settings, shuffle: s.value })
                        }
                        className={`min-h-[40px] whitespace-nowrap rounded-md px-3 text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'bg-white text-amber-600 shadow-sm dark:bg-[#232A38] dark:text-amber-400 dark:shadow-none'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                        }`}
                      >
                        {s.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-col-reverse items-stretch justify-between gap-3 border-t border-slate-200 pt-6 dark:border-white/8 sm:flex-row sm:items-center">
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.keyboardHint}</p>
            <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={onPlayKrillion}
                className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl bg-stone-900 px-5 py-3 text-sm font-bold text-amber-300 ring-1 ring-amber-500/40 transition-colors duration-150 hover:bg-stone-800 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 cursor-pointer whitespace-nowrap"
              >
                <Pickaxe className="h-4 w-4" aria-hidden="true" />
                <span>
                  {lang === 'ar' ? 'العب كريليون لهذه اللعبة (7 أسئلة)' : 'Play Krillion (7 Prompts)'}
                </span>
              </button>
              <button
                type="button"
                onClick={onStart}
                className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-500 px-8 py-3 text-sm font-bold text-slate-950 transition-colors duration-150 hover:bg-amber-400 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 cursor-pointer whitespace-nowrap"
              >
                <span>{t.startChallenge}</span>
                <ForwardArrow className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
