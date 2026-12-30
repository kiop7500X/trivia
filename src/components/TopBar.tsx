import { Globe, Moon, Sun, Trophy } from 'lucide-react';
import { UI_COPY } from '../i18n';
import type { AppView, Language, ThemeMode } from '../types';

export type HomeTab = 'main' | 'mini' | 'group' | 'quizzes';

interface TopBarProps {
  currentView: AppView;
  activeTab: HomeTab;
  lang: Language;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onToggleLang: () => void;
  onSelectTab: (tab: HomeTab) => void;
  onNavigateRecords: () => void;
}

const TAB_LABELS: Record<HomeTab, { ar: string; en: string }> = {
  main: { ar: 'الألعاب الرئيسية', en: 'Main Games' },
  mini: { ar: 'الميني جيمز', en: 'Mini Games' },
  group: { ar: 'الألعاب الجماعية', en: 'Group Games' },
  quizzes: { ar: 'الأسئلة', en: 'Quizzes' },
};

const TAB_ORDER: HomeTab[] = ['main', 'mini', 'group', 'quizzes'];

export function TopBar({
  currentView,
  activeTab,
  lang,
  theme,
  onToggleTheme,
  onToggleLang,
  onSelectTab,
  onNavigateRecords,
}: TopBarProps) {
  const t = UI_COPY[lang];

  const isTabActive = (tab: HomeTab) => {
    if (currentView === 'HOME') return activeTab === tab;
    if (tab === 'mini' && currentView === 'MINIGAMES') return true;
    if (tab === 'group' && currentView === 'GROUP_GAMES') return true;
    if (tab === 'quizzes' && (currentView === 'SETUP' || currentView === 'PLAYING' || currentView === 'RESULTS' || currentView === 'REVIEW')) return true;
    return false;
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md transition-colors duration-200 dark:border-white/8 dark:bg-[#0C0F14]/95">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:gap-8 lg:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('main')}
          className="font-display whitespace-nowrap shrink-0 text-xl font-bold tracking-tight text-slate-900 transition-colors hover:text-amber-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:text-slate-50 dark:hover:text-amber-400 cursor-pointer"
        >
          {t.brand}
        </button>

        {/* Zone 2: The 4 Main Hub Options */}
        <nav aria-label={lang === 'ar' ? 'الأقسام الرئيسية' : 'Main sections'} className="hidden items-center gap-1 md:flex">
          {TAB_ORDER.map((tab) => {
            const active = isTabActive(tab);
            return (
              <button
                key={tab}
                type="button"
                onClick={() => onSelectTab(tab)}
                className={`relative whitespace-nowrap shrink-0 rounded-lg px-4 py-2 text-sm font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white dark:bg-amber-400 dark:text-slate-950'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/8 dark:hover:text-white'
                }`}
              >
                {TAB_LABELS[tab][lang]}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Minimal Utility Controls (Records, Language, Theme) */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onNavigateRecords}
            aria-label={t.navRecords}
            title={t.navRecords}
            className={`inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 cursor-pointer ${
              currentView === 'RECORDS'
                ? 'border-amber-500/60 bg-amber-500/12 text-amber-700 dark:text-amber-300'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-white/6 dark:text-slate-200 dark:hover:bg-white/12'
            }`}
          >
            <Trophy className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
            <span className="hidden sm:inline">{t.navRecords}</span>
          </button>

          <button
            type="button"
            onClick={onToggleLang}
            aria-label={t.langSwitchAria}
            title={t.langSwitchAria}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:border-white/10 dark:bg-white/6 dark:text-slate-200 dark:hover:bg-white/12 cursor-pointer"
          >
            <Globe className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.langSwitchLabel}</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? t.switchToLight : t.switchToDark}
            title={theme === 'dark' ? t.switchToLight : t.switchToDark}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:border-white/10 dark:bg-white/6 dark:text-amber-300 dark:hover:bg-white/12 cursor-pointer"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Compact single-row mobile tab bar for the 4 options */}
      <nav
        aria-label={lang === 'ar' ? 'الأقسام الرئيسية للجوال' : 'Mobile sections'}
        className="flex items-center gap-1.5 overflow-x-auto border-t border-slate-100 px-3 py-2 md:hidden dark:border-white/6"
      >
        {TAB_ORDER.map((tab) => {
          const active = isTabActive(tab);
          return (
            <button
              key={`m-${tab}`}
              type="button"
              onClick={() => onSelectTab(tab)}
              className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-slate-900 text-white dark:bg-amber-400 dark:text-slate-950'
                  : 'bg-slate-100 text-slate-600 dark:bg-white/6 dark:text-slate-300'
              }`}
            >
              {TAB_LABELS[tab][lang]}
            </button>
          );
        })}
      </nav>
    </header>
  );
}

