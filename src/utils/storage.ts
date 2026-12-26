import type {
  Language,
  MiniGameBestMap,
  MiniGameId,
  RecentAttempt,
  SavedGameStats,
  StatsMap,
  ThemeMode,
} from '../types';

const STATS_KEY = 'saha_alasila_stats_v1';
const HISTORY_KEY = 'saha_alasila_history_v1';
const SOUND_KEY = 'saha_alasila_sound_v1';
const THEME_KEY = 'saha_alasila_theme_v1';
const LANG_KEY = 'saha_alasila_lang_v1';
const MINIGAME_KEY = 'saha_alasila_minigames_v1';

export function loadStats(): StatsMap {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveGameResult(
  gameId: string,
  gameTitle: string,
  score: number,
  total: number,
  bestStreak: number
): { stats: StatsMap; history: RecentAttempt[]; isNewBest: boolean } {
  const percentage = total > 0 ? Math.round((score / total) * 100) : 0;
  const currentStats = loadStats();
  const prev = currentStats[gameId];

  const isNewBest =
    !prev ||
    percentage > prev.bestPercentage ||
    (percentage === prev.bestPercentage && total > prev.bestTotal);

  const updatedEntry: SavedGameStats = {
    bestScore: isNewBest ? score : prev.bestScore,
    bestTotal: isNewBest ? total : prev.bestTotal,
    bestPercentage: isNewBest ? percentage : prev.bestPercentage,
    attempts: (prev?.attempts ?? 0) + 1,
    lastPlayedAt: new Date().toISOString(),
    bestStreak: Math.max(prev?.bestStreak ?? 0, bestStreak),
  };

  const nextStats: StatsMap = {
    ...currentStats,
    [gameId]: updatedEntry,
  };

  const currentHistory = loadHistory();
  const nextAttempt: RecentAttempt = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    gameId,
    gameTitle,
    score,
    total,
    percentage,
    bestStreak,
    playedAt: new Date().toISOString(),
  };

  const nextHistory = [nextAttempt, ...currentHistory].slice(0, 24);

  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(nextStats));
    localStorage.setItem(HISTORY_KEY, JSON.stringify(nextHistory));
  } catch {
    // Ignore storage quota errors gracefully
  }

  return { stats: nextStats, history: nextHistory, isNewBest };
}

export function loadHistory(): RecentAttempt[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function clearAllRecords(): void {
  try {
    localStorage.removeItem(STATS_KEY);
    localStorage.removeItem(HISTORY_KEY);
  } catch {
    // Ignore
  }
}

export function loadSoundEnabled(): boolean {
  try {
    const raw = localStorage.getItem(SOUND_KEY);
    if (raw === null) return true;
    return raw === 'true';
  } catch {
    return true;
  }
}

export function saveSoundEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(SOUND_KEY, String(enabled));
  } catch {
    // Ignore
  }
}

export function loadTheme(): ThemeMode {
  try {
    const raw = localStorage.getItem(THEME_KEY);
    return raw === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore
  }
}

export function loadLanguage(): Language {
  try {
    const raw = localStorage.getItem(LANG_KEY);
    return raw === 'en' ? 'en' : 'ar';
  } catch {
    return 'ar';
  }
}

export function saveLanguage(lang: Language): void {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    // Ignore
  }
}

export function loadMiniGameBests(): MiniGameBestMap {
  try {
    const raw = localStorage.getItem(MINIGAME_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveMiniGameBest(
  gameId: MiniGameId,
  value: number,
  lowerIsBetter = false
): { bests: MiniGameBestMap; isNewBest: boolean } {
  const current = loadMiniGameBests();
  const prev = current[gameId];
  const isNewBest =
    prev === undefined || (lowerIsBetter ? value < prev : value > prev);

  const next: MiniGameBestMap = isNewBest
    ? { ...current, [gameId]: value }
    : current;

  if (isNewBest) {
    try {
      localStorage.setItem(MINIGAME_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  }
  return { bests: next, isNewBest };
}

export function formatArabicDate(iso: string, lang: Language = 'ar'): string {
  try {
    const date = new Date(iso);
    return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'ar-EG', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return '';
  }
}

export function getRankLabel(percentage: number): {
  title: string;
  subtitle: string;
  tone: 'gold' | 'emerald' | 'sky' | 'slate';
} {
  if (percentage >= 90) {
    return {
      title: 'أسطورة اللعبة',
      subtitle: 'معرفة استثنائية بأدق التفاصيل والأسرار.',
      tone: 'gold',
    };
  }
  if (percentage >= 75) {
    return {
      title: 'خبير متمرّس',
      subtitle: 'أداء قوي جداً، تفصل بينك وبين القمة خطوات قليلة.',
      tone: 'emerald',
    };
  }
  if (percentage >= 50) {
    return {
      title: 'لاعب واعد',
      subtitle: 'أساس جيد ومعلومات واضحة، جولة أخرى سترفع رصيدك.',
      tone: 'sky',
    };
  }
  return {
    title: 'مستكشف جديد',
    subtitle: 'بداية طيبة! راجع الإجابات الصحيحة لتتقن تفاصيل اللعبة.',
    tone: 'slate',
  };
}
