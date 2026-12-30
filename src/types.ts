export type GameCategory = 'survival' | 'platformer' | 'competitive' | 'horror' | 'strategy';
export type ThemeMode = 'dark' | 'light';
export type Language = 'ar' | 'en';

export interface TriviaQuestion {
  id: number;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
}

export interface GameDefinition {
  id: string;
  titleAr: string;
  titleEn: string;
  category: GameCategory;
  categoryLabel: string;
  description: string;
  coverImage: string;
  accentColor: string;
  fallbackGradient: string;
  releaseYear: string;
  questions: TriviaQuestion[];
}

export interface QuizSettings {
  questionCount: 10 | 20 | 30;
  timerSeconds: 0 | 20;
  shuffle: boolean;
}

export interface AnswerRecord {
  question: TriviaQuestion;
  selectedIndex: number | null; // null means timed out
  isCorrect: boolean;
  timeTakenSec: number;
}

export interface SavedGameStats {
  bestScore: number;
  bestTotal: number;
  bestPercentage: number;
  attempts: number;
  lastPlayedAt: string;
  bestStreak: number;
}

export type StatsMap = Record<string, SavedGameStats>;

export interface RecentAttempt {
  id: string;
  gameId: string;
  gameTitle: string;
  score: number;
  total: number;
  percentage: number;
  bestStreak: number;
  playedAt: string;
}

export type MiniGameId =
  | 'reaction'
  | 'memory'
  | 'aim'
  | 'math'
  | 'pattern'
  | 'football'
  | 'fps'
  | 'merge'
  | 'cps'
  | 'typing'
  | 'stroop'
  | 'chimp';

export type MiniGameBestMap = Partial<Record<MiniGameId, number>>;

export type ShooterMode = 'standard' | 'hardcore' | 'gungame' | 'battleroyale';

export type ShooterWeaponArchetype =
  | 'pistol'
  | 'magnum'
  | 'smg'
  | 'shotgun'
  | 'rifle'
  | 'lmg'
  | 'dmr'
  | 'sniper';

export type ShooterWeaponId =
  | 'makarov'
  | 'glock17'
  | 'usp'
  | 'beretta'
  | 'revolver'
  | 'deagle'
  | 'uzi'
  | 'mp7'
  | 'mp5'
  | 'p90'
  | 'vector'
  | 'nova'
  | 'm870'
  | 'spas12'
  | 'aa12'
  | 'ak47'
  | 'famas'
  | 'm4a1'
  | 'scar'
  | 'aug'
  | 'rpk'
  | 'm249'
  | 'sr25'
  | 'awp'
  | 'barrett'
  | 'adel'
  | 'the_azzooz'
  | 'hyper_nova'
  | 'void_ruler';

export type AppView = 'HOME' | 'SETUP' | 'PLAYING' | 'RESULTS' | 'REVIEW' | 'RECORDS' | 'MINIGAMES' | 'GROUP_GAMES' | 'KRILLION' | 'SHOOTER' | 'FOOTBALL_DRAFT' | 'FOOTBALL_CAREER' | 'PARKOUR' | 'HORROR' | 'CHESS' | 'SUPERMARKET' | 'CITY' | 'CARD_WAR' | 'FIGHTER' | 'HEAD_SOCCER';
