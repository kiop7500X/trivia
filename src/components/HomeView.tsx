import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Calculator,
  Crosshair,
  Crown,
  Flame,
  Footprints,
  Gamepad2,
  Gauge,
  Grid2X2,
  Hash,
  Keyboard,
  Layers,
  MousePointerClick,
  Palette,
  Pickaxe,
  Sparkles,
  Store,
  Swords,
  Trophy,
  Zap,
} from 'lucide-react';
import { GAMES } from '../data/games';
import { GAME_EN_META, getCategoryLabel, MINIGAMES_COPY, UI_COPY } from '../i18n';
import type { GameCategory, GameDefinition, Language, MiniGameBestMap, MiniGameId, StatsMap } from '../types';
import { GameCover } from './GameCover';

interface HomeViewProps {
  stats: StatsMap;
  miniGameBests: MiniGameBestMap;
  krillionBests: Record<string, number>;
  lang: Language;
  onSelectGame: (game: GameDefinition) => void;
  onOpenMiniGame: (id?: MiniGameId) => void;
  onOpenKrillion: (gameId?: string) => void;
  onOpenFootballDraft: () => void;
  onOpenFootballCareer: () => void;
  onOpenShooter: () => void;
  onOpenParkour: () => void;
  onOpenHorror: () => void;
  onOpenChess: () => void;
  onOpenSupermarket: () => void;
  onOpenCity: () => void;
  onOpenCardWar: () => void;
  onOpenFighter: () => void;
  onOpenRecords: () => void;
}

const FILTER_IDS: Array<'all' | GameCategory> = [
  'all',
  'survival',
  'platformer',
  'competitive',
  'strategy',
  'horror',
];

const MINI_BUTTONS: Array<{
  id: MiniGameId;
  Icon: typeof Zap;
  tone: string;
}> = [
  { id: 'reaction', Icon: Zap, tone: 'text-emerald-600 dark:text-emerald-400' },
  { id: 'memory', Icon: Layers, tone: 'text-sky-600 dark:text-sky-400' },
  { id: 'aim', Icon: Crosshair, tone: 'text-rose-600 dark:text-rose-400' },
  { id: 'math', Icon: Calculator, tone: 'text-amber-600 dark:text-amber-400' },
  { id: 'pattern', Icon: Grid2X2, tone: 'text-purple-600 dark:text-purple-400' },
  { id: 'football', Icon: Trophy, tone: 'text-emerald-600 dark:text-emerald-400' },
  { id: 'fps', Icon: Gauge, tone: 'text-cyan-600 dark:text-cyan-400' },
  { id: 'merge', Icon: Sparkles, tone: 'text-orange-600 dark:text-orange-400' },
  { id: 'cps', Icon: MousePointerClick, tone: 'text-amber-600 dark:text-amber-400' },
  { id: 'typing', Icon: Keyboard, tone: 'text-sky-600 dark:text-sky-400' },
  { id: 'stroop', Icon: Palette, tone: 'text-purple-600 dark:text-purple-400' },
  { id: 'chimp', Icon: Hash, tone: 'text-cyan-600 dark:text-cyan-400' },
];

export function HomeView({
  stats,
  miniGameBests,
  krillionBests,
  lang,
  onSelectGame,
  onOpenMiniGame,
  onOpenKrillion,
  onOpenFootballDraft,
  onOpenFootballCareer,
  onOpenShooter,
  onOpenParkour,
  onOpenHorror,
  onOpenChess,
  onOpenSupermarket,
  onOpenCity,
  onOpenCardWar,
  onOpenFighter,
  onOpenRecords,
}: HomeViewProps) {
  const [activeCategory, setActiveCategory] = useState<'all' | GameCategory>('all');
  const t = UI_COPY[lang];
  const mt = MINIGAMES_COPY[lang];
  const ForwardArrow = lang === 'ar' ? ArrowLeft : ArrowRight;

  const filteredGames = useMemo(() => {
    if (activeCategory === 'all') return GAMES;
    return GAMES.filter((game) => game.category === activeCategory);
  }, [activeCategory]);

  const totalQuestions = useMemo(
    () => GAMES.reduce((sum, g) => sum + g.questions.length, 0),
    []
  );

  const summary = useMemo(() => {
    const entries = Object.values(stats);
    const gamesPlayed = entries.length;
    const avgBest =
      gamesPlayed > 0
        ? Math.round(entries.reduce((sum, s) => sum + s.bestPercentage, 0) / gamesPlayed)
        : null;
    return { gamesPlayed, avgBest };
  }, [stats]);

  const scrollToCatalog = () => {
    const el = document.getElementById('games-catalog');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <main className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6 lg:px-8 lg:pt-14">
      {/* Focused Hero Section */}
      <section className="animate-fade-up border-b border-slate-200 pb-12 dark:border-white/8">
        <div className="max-w-3xl">
          <p className="mb-3 text-sm font-semibold text-amber-600 dark:text-amber-400">
            {t.heroKicker}
          </p>
          <h1 className="font-display text-balance text-3xl font-bold leading-tight text-slate-900 dark:text-slate-50 sm:text-5xl">
            {t.heroTitle}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-400 sm:text-lg">
            {t.heroSubtitle}
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={scrollToCatalog}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-amber-500 px-6 py-2.5 text-sm font-semibold text-slate-950 transition-colors duration-150 hover:bg-amber-400 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>{t.browseGames}</span>
              <ForwardArrow className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onOpenShooter}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-rose-600 px-5 py-2.5 text-sm font-bold text-white transition-colors duration-150 hover:bg-rose-500 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Crosshair className="h-4 w-4" aria-hidden="true" />
              <span>{t.shooterBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenKrillion()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-stone-900 px-5 py-2.5 text-sm font-bold text-amber-300 ring-1 ring-amber-500/40 transition-colors duration-150 hover:bg-stone-800 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Pickaxe className="h-4 w-4" aria-hidden="true" />
              <span>{lang === 'ar' ? 'كريليون (الحفّار)' : 'Krillion Miner'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenParkour}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-colors duration-150 hover:bg-sky-500 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Footprints className="h-4 w-4" aria-hidden="true" />
              <span>{lang === 'ar' ? 'باركور (50 مرحلة)' : 'Parkour (50 Stages)'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenHorror}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-zinc-950 px-5 py-2.5 text-sm font-bold text-amber-300 ring-1 ring-amber-500/50 shadow-sm transition-colors duration-150 hover:bg-zinc-900 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Flame className="h-4 w-4 text-amber-400" aria-hidden="true" />
              <span>{lang === 'ar' ? 'بيت الفانوس (رعب)' : 'Lantern Manor (Horror)'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenFootballDraft}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white transition-colors duration-150 hover:bg-emerald-500 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 cursor-pointer whitespace-nowrap shrink-0"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5 shrink-0 drop-shadow-sm"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="10.2" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.4" />
                <polygon points="12,7.1 15.6,9.7 14.2,13.9 9.8,13.9 8.4,9.7" fill="#0f172a" />
                <path
                  d="M12 7.1V2.2M15.6 9.7l4.6-1.5M14.2 13.9l2.8 4.4M9.8 13.9l-2.8 4.4M8.4 9.7L3.8 8.2"
                  stroke="#0f172a"
                  strokeWidth="1.25"
                  strokeLinecap="round"
                />
                <polygon points="12,1.8 14.6,3.1 12,4 9.4,3.1" fill="#0f172a" />
                <polygon points="21.9,9.1 20.1,7.3 19.3,9.6 21.1,11.6" fill="#0f172a" />
                <polygon points="2.1,9.1 3.9,7.3 4.7,9.6 2.9,11.6" fill="#0f172a" />
                <polygon points="17.8,19.7 16.4,17.8 14.6,19.4 15.8,21.2" fill="#0f172a" />
                <polygon points="6.2,19.7 7.6,17.8 9.4,19.4 8.2,21.2" fill="#0f172a" />
              </svg>
              <span>{lang === 'ar' ? 'فوتبول درافت' : 'Football Draft'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenFootballCareer}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-lime-600 px-5 py-2.5 text-sm font-bold text-slate-950 ring-1 ring-lime-300/60 shadow-sm transition-colors duration-150 hover:bg-lime-500 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-300 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Trophy className="h-4 w-4" aria-hidden="true" />
              <span>{lang === 'ar' ? 'مسيرة كرة قدم 3D' : 'Football Career 3D'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenChess}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-amber-900 px-5 py-2.5 text-sm font-bold text-amber-100 ring-1 ring-amber-400/50 transition-colors duration-150 hover:bg-amber-800 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Crown className="h-4 w-4 text-amber-300" aria-hidden="true" />
              <span>{lang === 'ar' ? 'شطرنج (500–3000)' : 'Chess (500–3000)'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenSupermarket}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-bold text-white ring-1 ring-teal-300/50 shadow-sm transition-colors duration-150 hover:bg-teal-500 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Store className="h-4 w-4 text-amber-200" aria-hidden="true" />
              <span>{lang === 'ar' ? 'محاكي السوبر ماركت 3D' : 'Supermarket Sim 3D'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenCity}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white ring-1 ring-emerald-300/50 shadow-sm transition-colors duration-150 hover:bg-emerald-600 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Building2 className="h-4 w-4 text-lime-200" aria-hidden="true" />
              <span>{lang === 'ar' ? 'ابنِ مدينتك 3D' : 'Build a City 3D'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenCardWar}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-indigo-700 px-5 py-2.5 text-sm font-bold text-white ring-1 ring-amber-300/55 shadow-sm transition-colors duration-150 hover:bg-indigo-600 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Swords className="h-4 w-4 text-amber-300" aria-hidden="true" />
              <span>{lang === 'ar' ? 'حرب البطاقات' : 'Card War'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenFighter}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-fuchsia-700 px-5 py-2.5 text-sm font-bold text-white ring-1 ring-pink-300/55 shadow-sm transition-colors duration-150 hover:bg-fuchsia-600 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-300 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Flame className="h-4 w-4 text-amber-300" aria-hidden="true" />
              <span>{lang === 'ar' ? 'قتال 2D (20 مقاتل)' : '2D Fighter (20 Heroes)'}</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenMiniGame()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-5 py-2.5 text-sm font-semibold text-amber-700 transition-colors duration-150 hover:bg-amber-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:border-amber-400/35 dark:bg-amber-400/10 dark:text-amber-300 dark:hover:bg-amber-400/20 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Gamepad2 className="h-4 w-4" aria-hidden="true" />
              <span>{t.miniGamesBtn}</span>
            </button>

            <button
              type="button"
              onClick={onOpenRecords}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-800 transition-colors duration-150 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:border-white/12 dark:bg-white/4 dark:text-slate-200 dark:hover:border-white/20 dark:hover:bg-white/8 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Trophy className="h-4 w-4 text-amber-500 dark:text-amber-400" aria-hidden="true" />
              <span>{t.myRecords}</span>
            </button>
          </div>
        </div>

        {/* Clean 4-column unboxed KPI strip */}
        <div className="mt-10 grid grid-cols-2 gap-x-8 gap-y-5 border-t border-slate-200 pt-7 dark:border-white/8 sm:grid-cols-4">
          <div>
            <p className="font-mono tabular-nums text-2xl font-semibold text-slate-900 dark:text-slate-50">
              {GAMES.length}
            </p>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">{t.statGames}</p>
          </div>
          <div>
            <p className="font-mono tabular-nums text-2xl font-semibold text-slate-900 dark:text-slate-50">
              {totalQuestions}
            </p>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">{t.statQuestions}</p>
          </div>
          <div>
            <p className="font-mono tabular-nums text-2xl font-semibold text-slate-900 dark:text-slate-50">
              {summary.gamesPlayed} / {GAMES.length}
            </p>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">{t.statPlayed}</p>
          </div>
          <div>
            <p className="font-mono tabular-nums text-2xl font-semibold text-slate-900 dark:text-slate-50">
              {summary.avgBest !== null ? `${summary.avgBest}%` : '—'}
            </p>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">{t.statAvg}</p>
          </div>
        </div>
      </section>

      {/* 8 Mini-Games Quick Buttons Strip */}
      <section className="border-b border-slate-200 py-10 dark:border-white/8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
              {mt.sectionTitle}
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {mt.sectionSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenMiniGame()}
            className="inline-flex items-center gap-1 self-start text-sm font-semibold text-amber-600 transition-colors hover:text-amber-500 dark:text-amber-400 dark:hover:text-amber-300 sm:self-auto cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>{mt.openAll}</span>
            <ForwardArrow className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {MINI_BUTTONS.map(({ id, Icon, tone }) => {
            const meta = mt.games[id];
            const bestVal = miniGameBests[id];
            return (
              <button
                key={id}
                type="button"
                onClick={() => onOpenMiniGame(id)}
                className="group flex min-h-[76px] flex-col items-start justify-between rounded-xl border border-slate-200 bg-white p-4 text-start transition-all duration-150 hover:-translate-y-0.5 hover:border-amber-500/60 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:border-white/8 dark:bg-[#151921] dark:hover:border-amber-400/45 dark:hover:bg-[#1A202B] dark:hover:shadow-none cursor-pointer"
              >
                <Icon className={`h-5 w-5 ${tone}`} aria-hidden="true" />
                <div className="mt-2.5">
                  <p className="font-display text-sm font-bold text-slate-900 group-hover:text-amber-600 dark:text-slate-50 dark:group-hover:text-amber-300">
                    {meta.title}
                  </p>
                  <p className="mt-0.5 font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
                    {bestVal !== undefined ? `${mt.best} ${bestVal} ${meta.unit}` : mt.noRecord}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Krillion / Minerle Quick Strip for all 20 games */}
      <section className="border-b border-slate-200 py-10 dark:border-white/8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display flex items-center gap-2 text-xl font-bold text-slate-900 dark:text-slate-50">
              <Pickaxe className="h-5 w-5 text-amber-500" aria-hidden="true" />
              <span>
                {lang === 'ar'
                  ? 'كريليون (الحفّار) — 300 سؤال تتجدد يومياً'
                  : 'Krillion Miner — 300 Daily-Rotating Prompts'}
              </span>
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {lang === 'ar'
                ? 'تتغير الأسئلة تلقائياً كل يوم (7 أسئلة بكل جولة) — كل ما كانت إجابتك أندر زادت نقاطك وحفرت أعمق!'
                : 'Fresh 7-question lineup rotates daily across all 20 games — rarer answers earn higher points and dig deeper!'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenKrillion()}
            className="inline-flex items-center gap-1 self-start text-sm font-semibold text-amber-600 transition-colors hover:text-amber-500 dark:text-amber-400 dark:hover:text-amber-300 sm:self-auto cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>{lang === 'ar' ? 'فتح كريليون والعشوائي' : 'Open Krillion Hub'}</span>
            <ForwardArrow className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-5">
          {GAMES.map((game) => {
            const best = krillionBests[game.id] ?? 0;
            return (
              <button
                key={`kr-${game.id}`}
                type="button"
                onClick={() => onOpenKrillion(game.id)}
                className="group flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-start transition-all duration-150 hover:border-amber-500/70 hover:bg-amber-500/5 dark:border-white/8 dark:bg-[#151921] dark:hover:border-amber-400/50 cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="font-display truncate text-xs font-bold text-slate-900 group-hover:text-amber-600 dark:text-slate-100 dark:group-hover:text-amber-300">
                    {lang === 'en' ? game.titleEn : game.titleAr}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400" dir="ltr">
                    {best > 0 ? `${best}m` : lang === 'ar' ? '7 أسئلة' : '7 Qs'}
                  </p>
                </div>
                <Pickaxe className="h-3.5 w-3.5 shrink-0 text-amber-500/70 group-hover:text-amber-500" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </section>

      {/* Games Catalog */}
      <section id="games-catalog" className="scroll-mt-24 pt-12">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
              {t.catalogTitle}
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {t.catalogSubtitle}
            </p>
          </div>

          {/* Interactive category filter controls */}
          <div
            role="tablist"
            aria-label={t.catalogTitle}
            className="flex items-center gap-1 overflow-x-auto rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-white/6 dark:bg-[#151921]"
          >
            {FILTER_IDS.map((catId) => {
              const isActive = activeCategory === catId;
              return (
                <button
                  key={catId}
                  role="tab"
                  aria-selected={isActive}
                  type="button"
                  onClick={() => setActiveCategory(catId)}
                  className={`whitespace-nowrap shrink-0 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors duration-150 cursor-pointer ${
                    isActive
                      ? 'bg-white text-amber-600 shadow-sm dark:bg-[#232A38] dark:text-amber-400 dark:shadow-none'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {getCategoryLabel(catId, lang, GAMES.length)}
                </button>
              );
            })}
          </div>
        </div>

        {/* 4-column desktop grid */}
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {filteredGames.map((game) => {
            const gameStats = stats[game.id];
            const enMeta = GAME_EN_META[game.id];
            const displayTitle = lang === 'en' ? game.titleEn : game.titleAr;
            const secondaryTitle = lang === 'en' ? game.titleAr : game.titleEn;
            const displayCategory =
              lang === 'en' ? (enMeta?.categoryLabel ?? game.categoryLabel) : game.categoryLabel;
            const displayDesc =
              lang === 'en' ? (enMeta?.description ?? game.description) : game.description;

            return (
              <button
                key={game.id}
                type="button"
                onClick={() => onSelectGame(game)}
                className={`group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-500/60 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:border-white/8 dark:bg-[#151921] dark:hover:border-amber-400/45 dark:hover:bg-[#191E28] dark:hover:shadow-none cursor-pointer ${
                  lang === 'ar' ? 'text-right' : 'text-left'
                }`}
              >
                <GameCover game={game} className="aspect-[4/3] w-full">
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent dark:from-[#151921]/85" />
                </GameCover>

                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <span>{displayCategory}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{t.questionsUnit(game.questions.length)}</span>
                  </div>

                  <h3 className="font-display mt-1.5 text-lg font-bold text-slate-900 transition-colors group-hover:text-amber-600 dark:text-slate-50 dark:group-hover:text-amber-300">
                    {displayTitle}
                  </h3>
                  <p className="font-mono text-[11px] text-slate-500">{secondaryTitle}</p>

                  <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {displayDesc}
                  </p>

                  <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs dark:border-white/6 mt-4">
                    {gameStats ? (
                      <span className="tabular-nums font-medium text-emerald-600 dark:text-emerald-400">
                        {t.bestLabel} {gameStats.bestScore}/{gameStats.bestTotal} ({gameStats.bestPercentage}%)
                      </span>
                    ) : (
                      <span className="text-slate-400 dark:text-slate-500">{t.notPlayed}</span>
                    )}
                    <span
                      className={`inline-flex items-center gap-1 font-semibold text-amber-600 transition-transform duration-150 dark:text-amber-400 ${
                        lang === 'ar'
                          ? 'group-hover:-translate-x-0.5'
                          : 'group-hover:translate-x-0.5'
                      }`}
                    >
                      <span>{t.startShort}</span>
                      <ForwardArrow className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* How It Works Section */}
      <section
        id="how-it-works"
        className="scroll-mt-24 mt-20 border-t border-slate-200 pt-12 dark:border-white/8"
      >
        <div className="max-w-xl">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
            {t.howTitle}
          </h2>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            {t.howSubtitle}
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-3">
          <div className="border-t border-slate-200 pt-5 dark:border-white/10">
            <p className="font-mono tabular-nums text-xs font-semibold text-amber-600 dark:text-amber-400">
              01.
            </p>
            <h3 className="font-display mt-2 text-lg font-semibold text-slate-900 dark:text-slate-100">
              {t.step1Title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {t.step1Body}
            </p>
          </div>
          <div className="border-t border-slate-200 pt-5 dark:border-white/10">
            <p className="font-mono tabular-nums text-xs font-semibold text-amber-600 dark:text-amber-400">
              02.
            </p>
            <h3 className="font-display mt-2 text-lg font-semibold text-slate-900 dark:text-slate-100">
              {t.step2Title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {t.step2Body}
            </p>
          </div>
          <div className="border-t border-slate-200 pt-5 dark:border-white/10">
            <p className="font-mono tabular-nums text-xs font-semibold text-amber-600 dark:text-amber-400">
              03.
            </p>
            <h3 className="font-display mt-2 text-lg font-semibold text-slate-900 dark:text-slate-100">
              {t.step3Title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {t.step3Body}
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
