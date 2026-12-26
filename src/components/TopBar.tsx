import { Globe, Moon, Shuffle, Sun } from 'lucide-react';
import { UI_COPY } from '../i18n';
import type { AppView, Language, ThemeMode } from '../types';

interface TopBarProps {
  currentView: AppView;
  lang: Language;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onToggleLang: () => void;
  onNavigateHome: () => void;
  onNavigateRecords: () => void;
  onScrollToHowItWorks: () => void;
  onQuickRandom: () => void;
}

export function TopBar({
  currentView,
  lang,
  theme,
  onToggleTheme,
  onToggleLang,
  onNavigateHome,
  onNavigateRecords,
  onScrollToHowItWorks,
  onQuickRandom,
}: TopBarProps) {
  const t = UI_COPY[lang];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/92 backdrop-blur-md transition-colors duration-200 dark:border-white/8 dark:bg-[#0C0F14]/92">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6 lg:px-8">
        {/* Zone 1: Single-element Brand wordmark */}
        <button
          type="button"
          onClick={onNavigateHome}
          className="font-display whitespace-nowrap shrink-0 text-lg font-bold tracking-tight text-slate-900 transition-colors hover:text-amber-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:text-slate-50 dark:hover:text-amber-400 cursor-pointer"
        >
          {t.brand}
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav aria-label="Main navigation" className="hidden items-center gap-7 md:flex">
          <button
            type="button"
            onClick={onNavigateHome}
            className={`whitespace-nowrap shrink-0 text-sm font-medium transition-colors cursor-pointer ${
              currentView === 'HOME'
                ? 'text-amber-600 underline decoration-amber-500/70 underline-offset-8 dark:text-amber-400'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            {t.navGames}
          </button>
          <button
            type="button"
            onClick={onNavigateRecords}
            className={`whitespace-nowrap shrink-0 text-sm font-medium transition-colors cursor-pointer ${
              currentView === 'RECORDS'
                ? 'text-amber-600 underline decoration-amber-500/70 underline-offset-8 dark:text-amber-400'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            {t.navRecords}
          </button>
          <button
            type="button"
            onClick={onScrollToHowItWorks}
            className="whitespace-nowrap shrink-0 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 cursor-pointer"
          >
            {t.navHow}
          </button>
        </nav>

        {/* Zone 3: Language + Theme toggles + Primary action */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onToggleLang}
            aria-label={t.langSwitchAria}
            title={t.langSwitchAria}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-100 px-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:border-white/10 dark:bg-white/6 dark:text-slate-200 dark:hover:bg-white/12 cursor-pointer"
          >
            <Globe className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.langSwitchLabel}</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? t.switchToLight : t.switchToDark}
            title={theme === 'dark' ? t.switchToLight : t.switchToDark}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-100 text-slate-700 transition-colors hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:border-white/10 dark:bg-white/6 dark:text-amber-300 dark:hover:bg-white/12 cursor-pointer"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onQuickRandom}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-amber-500 px-3.5 text-xs font-semibold text-slate-950 transition-colors duration-150 hover:bg-amber-400 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 sm:text-sm sm:px-4 cursor-pointer"
          >
            <Shuffle className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
            <span className="hidden sm:inline">{t.randomChallenge}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
