import { useState } from 'react';
import { ArrowLeft, ArrowRight, Trash2, Trophy } from 'lucide-react';
import { GAMES } from '../data/games';
import { GAME_EN_META, getRankByLanguage, UI_COPY } from '../i18n';
import type { GameDefinition, Language, RecentAttempt, StatsMap } from '../types';
import { formatArabicDate } from '../utils/storage';
import { GameCover } from './GameCover';

interface RecordsViewProps {
  stats: StatsMap;
  lang: Language;
  history: RecentAttempt[];
  onPlayGame: (game: GameDefinition) => void;
  onClearAll: () => void;
  onBackHome: () => void;
}

export function RecordsView({
  stats,
  lang,
  history,
  onPlayGame,
  onClearAll,
  onBackHome,
}: RecordsViewProps) {
  const [confirmClear, setConfirmClear] = useState(false);
  const t = UI_COPY[lang];
  const BackArrow = lang === 'ar' ? ArrowRight : ArrowLeft;
  const ForwardArrow = lang === 'ar' ? ArrowLeft : ArrowRight;

  const totalAttempts = Object.values(stats).reduce((s, e) => s + e.attempts, 0);
  const playedGames = Object.keys(stats).length;
  const overallAvg =
    playedGames > 0
      ? Math.round(
          Object.values(stats).reduce((s, e) => s + e.bestPercentage, 0) / playedGames
        )
      : 0;

  return (
    <main className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6 lg:px-8 lg:pt-12">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 cursor-pointer"
        >
          <BackArrow className="h-4 w-4" aria-hidden="true" />
          <span>{t.backToGames}</span>
        </button>

        {totalAttempts > 0 && !confirmClear && (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-600 transition-colors hover:border-rose-400 hover:bg-rose-50 hover:text-rose-700 dark:border-white/10 dark:text-slate-400 dark:hover:border-rose-500/40 dark:hover:bg-rose-500/10 dark:hover:text-rose-300 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.clearRecords}</span>
          </button>
        )}
      </div>

      {confirmClear && (
        <div className="mb-6 flex flex-col gap-3 rounded-xl border border-rose-300 bg-rose-50 p-4 dark:border-rose-500/30 dark:bg-rose-950/35 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-rose-800 dark:text-rose-100">{t.confirmClearText}</p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmClear(false)}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10 cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="button"
              onClick={() => {
                onClearAll();
                setConfirmClear(false);
              }}
              className="rounded-lg bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-500 cursor-pointer"
            >
              {t.confirmClear}
            </button>
          </div>
        </div>
      )}

      <div className="border-b border-slate-200 pb-8 dark:border-white/8">
        <div className="flex items-center gap-3">
          <Trophy className="h-7 w-7 text-amber-500 dark:text-amber-400" aria-hidden="true" />
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-slate-50">
            {t.recordsTitle}
          </h1>
        </div>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{t.recordsSubtitle}</p>

        <div className="mt-6 grid grid-cols-3 gap-6 sm:max-w-lg">
          <div>
            <p className="font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-slate-50">
              {playedGames}/{GAMES.length}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{t.playedGames}</p>
          </div>
          <div>
            <p className="font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-slate-50">
              {totalAttempts}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{t.totalRounds}</p>
          </div>
          <div>
            <p className="font-mono tabular-nums text-2xl font-bold text-amber-600 dark:text-amber-400">
              {playedGames > 0 ? `${overallAvg}%` : '—'}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{t.statAvg}</p>
          </div>
        </div>
      </div>

      {/* Per-game best scores */}
      <section className="pt-8">
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
          {t.bestPerGame}
        </h2>
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {GAMES.map((game) => {
            const entry = stats[game.id];
            const rank = entry ? getRankByLanguage(entry.bestPercentage, lang) : null;
            const enMeta = GAME_EN_META[game.id];
            const displayTitle = lang === 'en' ? game.titleEn : game.titleAr;
            const displayCategory =
              lang === 'en' ? (enMeta?.categoryLabel ?? game.categoryLabel) : game.categoryLabel;

            return (
              <div
                key={game.id}
                className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-white/8 dark:bg-[#151921] dark:shadow-none"
              >
                <div className="flex items-center gap-3 p-4">
                  <GameCover game={game} className="h-14 w-14 shrink-0 rounded-lg" />
                  <div className="min-w-0">
                    <h3 className="font-display truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                      {displayTitle}
                    </h3>
                    <p className="text-xs text-slate-500">{displayCategory}</p>
                  </div>
                </div>

                <div className="mt-auto border-t border-slate-100 px-4 py-3 text-xs dark:border-white/6">
                  {entry ? (
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="font-mono tabular-nums text-sm font-bold text-emerald-600 dark:text-emerald-400">
                          {entry.bestScore}/{entry.bestTotal} ({entry.bestPercentage}%)
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          {rank?.title} · {entry.attempts} {t.attemptsWord}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onPlayGame(game)}
                        className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1.5 font-semibold text-amber-600 hover:bg-slate-200 dark:bg-white/6 dark:text-amber-400 dark:hover:bg-white/12 cursor-pointer whitespace-nowrap"
                      >
                        <span>{t.play}</span>
                        <ForwardArrow className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 dark:text-slate-500">{t.noResultsYet}</span>
                      <button
                        type="button"
                        onClick={() => onPlayGame(game)}
                        className="font-semibold text-amber-600 hover:underline dark:text-amber-400 cursor-pointer"
                      >
                        {t.startNow}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recent Attempts History Table */}
      <section className="mt-12 border-t border-slate-200 pt-8 dark:border-white/8">
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
          {t.recentAttempts}
        </h2>
        {history.length === 0 ? (
          <div className="mt-5 rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-white/8 dark:bg-[#151921] dark:text-slate-400">
            {t.emptyHistory}
          </div>
        ) : (
          <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm dark:border-white/8 dark:bg-[#151921] dark:shadow-none">
            <table
              className={`w-full min-w-[540px] text-sm ${
                lang === 'ar' ? 'text-right' : 'text-left'
              }`}
            >
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-white/8 dark:text-slate-400">
                  <th className="px-4 py-3 font-medium">{t.colGame}</th>
                  <th className="px-4 py-3 font-medium">{t.colScore}</th>
                  <th className="px-4 py-3 font-medium">{t.colPct}</th>
                  <th className="px-4 py-3 font-medium">{t.colStreak}</th>
                  <th className="px-4 py-3 font-medium">{t.colDate}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/6">
                {history.map((item) => {
                  const gameObj = GAMES.find((g) => g.id === item.gameId);
                  const displayTitle = gameObj
                    ? lang === 'en'
                      ? gameObj.titleEn
                      : gameObj.titleAr
                    : item.gameTitle;

                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50 dark:hover:bg-white/[0.02]"
                    >
                      <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">
                        {displayTitle}
                      </td>
                      <td className="font-mono tabular-nums px-4 py-3 text-slate-700 dark:text-slate-200">
                        {item.score} / {item.total}
                      </td>
                      <td
                        className={`font-mono tabular-nums px-4 py-3 font-semibold ${
                          item.percentage >= 75
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : item.percentage >= 50
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {item.percentage}%
                      </td>
                      <td className="font-mono tabular-nums px-4 py-3 text-slate-600 dark:text-slate-300">
                        {item.bestStreak}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                        {formatArabicDate(item.playedAt, lang)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
