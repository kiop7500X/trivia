import { KRILLION_EXTRA_PART_1 } from './extraPrompts1';
import { KRILLION_EXTRA_PART_2 } from './extraPrompts2';
import { KRILLION_MORE_PART_1 } from './morePrompts1';
import { KRILLION_MORE_PART_2 } from './morePrompts2';
import { KRILLION_PACKS_PART_1 } from './packsPart1';
import { KRILLION_PACKS_PART_2 } from './packsPart2';
import type { KrillionAnswer, KrillionGamePack, KrillionPrompt, KrillionRarity } from './types';

export type { KrillionAnswer, KrillionGamePack, KrillionPrompt, KrillionRarity };

/** Exact number of prompts in every Krillion level/game run */
export const KRILLION_QUESTIONS_PER_RUN = 7;

export const KRILLION_STORAGE_KEY = 'saha_alasila_krillion_bests_v1';

export interface ResolvedKrillionAnswer extends KrillionAnswer {
  pickRate: number;
  depth: number;
}

export interface RarityMeta {
  labelAr: string;
  labelEn: string;
  badgeClass: string;
  barClass: string;
  textClass: string;
  defaultRange: [number, number]; // pickRate % [min, max]
  depthRange: [number, number];   // meters & points [min, max]
}

export const RARITY_META: Record<KrillionRarity, RarityMeta> = {
  common: {
    labelAr: 'شائع',
    labelEn: 'Common',
    badgeClass: 'bg-slate-200 text-slate-800 border-slate-300 dark:bg-slate-700/70 dark:text-slate-100 dark:border-slate-500/40',
    barClass: 'bg-slate-400 dark:bg-slate-400',
    textClass: 'text-slate-700 dark:text-slate-300',
    defaultRange: [38, 54],
    depthRange: [20, 40],
  },
  uncommon: {
    labelAr: 'غير شائع',
    labelEn: 'Uncommon',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-400/40',
    barClass: 'bg-emerald-500',
    textClass: 'text-emerald-700 dark:text-emerald-400',
    defaultRange: [18, 30],
    depthRange: [80, 130],
  },
  rare: {
    labelAr: 'نادر',
    labelEn: 'Rare',
    badgeClass: 'bg-sky-100 text-sky-800 border-sky-300 dark:bg-sky-500/20 dark:text-sky-300 dark:border-sky-400/40',
    barClass: 'bg-sky-500',
    textClass: 'text-sky-700 dark:text-sky-400',
    defaultRange: [7.5, 13.5],
    depthRange: [190, 280],
  },
  epic: {
    labelAr: 'ملحمي',
    labelEn: 'Epic',
    badgeClass: 'bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-500/20 dark:text-purple-300 dark:border-purple-400/40',
    barClass: 'bg-purple-500',
    textClass: 'text-purple-700 dark:text-purple-400',
    defaultRange: [2.6, 5.2],
    depthRange: [380, 520],
  },
  legendary: {
    labelAr: 'أسطوري',
    labelEn: 'Legendary',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-400 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-400/50',
    barClass: 'bg-gradient-to-r from-amber-500 to-orange-500',
    textClass: 'text-amber-600 dark:text-amber-400',
    defaultRange: [0.5, 1.7],
    depthRange: [660, 920],
  },
};

export interface EarthLayer {
  id: string;
  minDepth: number;
  labelAr: string;
  labelEn: string;
  gradientClass: string;
  accentHex: string;
}

export const EARTH_LAYERS: EarthLayer[] = [
  {
    id: 'surface',
    minDepth: 0,
    labelAr: 'سطح الأرض',
    labelEn: 'Surface',
    gradientClass: 'from-emerald-700 via-emerald-800 to-amber-950',
    accentHex: '#34d399',
  },
  {
    id: 'topsoil',
    minDepth: 120,
    labelAr: 'التربة والطين',
    labelEn: 'Topsoil',
    gradientClass: 'from-amber-900 via-stone-800 to-stone-900',
    accentHex: '#d97706',
  },
  {
    id: 'stone',
    minDepth: 420,
    labelAr: 'طبقة الصخر الرسوبي',
    labelEn: 'Limestone & Slate',
    gradientClass: 'from-stone-700 via-slate-800 to-slate-900',
    accentHex: '#94a3b8',
  },
  {
    id: 'coal',
    minDepth: 900,
    labelAr: 'منجم الفحم والبازلت',
    labelEn: 'Coal & Basalt',
    gradientClass: 'from-slate-800 via-zinc-900 to-neutral-950',
    accentHex: '#64748b',
  },
  {
    id: 'gold',
    minDepth: 1500,
    labelAr: 'عروق الحديد والذهب',
    labelEn: 'Iron & Gold Veins',
    gradientClass: 'from-zinc-900 via-amber-950 to-stone-950',
    accentHex: '#f59e0b',
  },
  {
    id: 'diamond',
    minDepth: 2300,
    labelAr: 'كهوف الألماس والكريستال',
    labelEn: 'Diamond Caverns',
    gradientClass: 'from-slate-900 via-cyan-950 to-indigo-950',
    accentHex: '#22d3ee',
  },
  {
    id: 'magma',
    minDepth: 3200,
    labelAr: 'طبقة الصهارة البركانية',
    labelEn: 'Magma Chamber',
    gradientClass: 'from-red-950 via-orange-950 to-stone-950',
    accentHex: '#f97316',
  },
  {
    id: 'core',
    minDepth: 4200,
    labelAr: 'نواة الأرض المتوهجة',
    labelEn: 'Earth’s Core',
    gradientClass: 'from-amber-600 via-orange-600 to-red-700',
    accentHex: '#fde047',
  },
];

export function getLayerForDepth(depth: number): EarthLayer {
  let active = EARTH_LAYERS[0];
  for (const layer of EARTH_LAYERS) {
    if (depth >= layer.minDepth) active = layer;
  }
  return active;
}

export function getNextLayerForDepth(depth: number): EarthLayer | null {
  for (const layer of EARTH_LAYERS) {
    if (layer.minDepth > depth) return layer;
  }
  return null;
}

/** Deterministic string hash for stable pick-rate & depth scaling across sessions */
function stableHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

/** Scales every answer's depth upward & guarantees a realistic pickRate % (lower % = rarer = deeper/higher points) */
function enhancePrompt(prompt: KrillionPrompt): KrillionPrompt {
  const answers: KrillionAnswer[] = prompt.answers.map((a, idx) => {
    const meta = RARITY_META[a.rarity];
    const t = stableHash(`${prompt.id}:${a.displayEn}:${idx}`);
    // If raw depth is already in the upgraded scale (>= 20 and legendary >= 600), keep it; otherwise scale cleanly into meta.depthRange
    const needsDepthScale =
      (a.rarity === 'legendary' && a.depth < 500) ||
      (a.rarity === 'epic' && a.depth < 300) ||
      (a.rarity === 'rare' && a.depth < 160) ||
      (a.rarity === 'uncommon' && a.depth < 70) ||
      (a.rarity === 'common' && a.depth < 18);

    const depth = needsDepthScale
      ? Math.round((meta.depthRange[0] + t * (meta.depthRange[1] - meta.depthRange[0])) / 5) * 5
      : a.depth;

    const pickRate =
      typeof a.pickRate === 'number'
        ? a.pickRate
        : Number(
            (meta.defaultRange[1] - t * (meta.defaultRange[1] - meta.defaultRange[0])).toFixed(1)
          );

    return {
      ...a,
      depth,
      pickRate,
    };
  });

  // Sort internally from commonest to rarest for clean UI display when showing missed rarer gems
  return { ...prompt, answers };
}

function buildMergedPacks(): KrillionGamePack[] {
  const extraMap = new Map<string, KrillionPrompt[]>();
  const appendPrompts = (packs: KrillionGamePack[]) => {
    for (const pack of packs) {
      const existing = extraMap.get(pack.gameId) ?? [];
      extraMap.set(pack.gameId, [...existing, ...pack.prompts]);
    }
  };

  appendPrompts(KRILLION_EXTRA_PART_1);
  appendPrompts(KRILLION_EXTRA_PART_2);
  appendPrompts(KRILLION_MORE_PART_1);
  appendPrompts(KRILLION_MORE_PART_2);

  return [...KRILLION_PACKS_PART_1, ...KRILLION_PACKS_PART_2].map((pack) => {
    // Keep the FULL expanded bank (15 prompts per game = 300 total) for daily rotation & fresh replays
    const combined = [...pack.prompts, ...(extraMap.get(pack.gameId) ?? [])].map(enhancePrompt);
    return {
      gameId: pack.gameId,
      prompts: combined,
    };
  });
}

export const KRILLION_PACKS: KrillionGamePack[] = buildMergedPacks();

export const KRILLION_BY_GAME: Record<string, KrillionGamePack> = Object.fromEntries(
  KRILLION_PACKS.map((p) => [p.gameId, p])
);

export const KRILLION_GAME_IDS: string[] = KRILLION_PACKS.map((p) => p.gameId);

export const KRILLION_TOTAL_PROMPTS: number = KRILLION_PACKS.reduce(
  (sum, pack) => sum + pack.prompts.length,
  0
);

/** Local YYYY-MM-DD key so every day automatically serves a different 7-question lineup */
export function getKrillionDayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Remaining hours & minutes until midnight when the daily Krillion questions rotate */
export function getTimeUntilNextKrillionRotation(now: Date = new Date()): {
  hours: number;
  minutes: number;
} {
  const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
  const diffMs = Math.max(0, nextMidnight.getTime() - now.getTime());
  const totalMinutes = Math.floor(diffMs / 60000);
  return {
    hours: Math.floor(totalMinutes / 60),
    minutes: totalMinutes % 60,
  };
}

/** Seeded deterministic shuffle (Mulberry32) used for automatic daily question rotation */
function seededShuffle<T>(list: T[], seedStr: string): T[] {
  const arr = [...list];
  let seed = 0x811c9dc5;
  for (let i = 0; i < seedStr.length; i++) {
    seed ^= seedStr.charCodeAt(i);
    seed = Math.imul(seed, 0x01000193);
  }
  const nextRand = () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Smart bilingual normalization (handles Arabic alef/ta-marbuta/ya/diacritics/ال & English punctuation) */
export function normalizeKrillionInput(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    // Strip Arabic tashkeel / harakat + tatweel
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    // Normalize Arabic alef forms
    .replace(/[أإآٱ]/g, 'ا')
    // Normalize ta-marbuta and ya/alef-maqsura
    .replace(/ة/g, 'ه')
    .replace(/[ىي]/g, 'ي')
    .replace(/[ؤ]/g, 'و')
    .replace(/[ئ]/g, 'ي')
    // Replace punctuation with space (keep hyphens as spaces too)
    .replace(/[^a-z0-9\u0600-\u06FF]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    // Remove leading Arabic definite article 'ال' on each word for forgiving matching
    .split(' ')
    .map((word) => (word.length > 3 && word.startsWith('ال') ? word.slice(2) : word))
    .join(' ')
    .trim();
}

export function matchKrillionAnswer(
  rawInput: string,
  prompt: KrillionPrompt
): KrillionAnswer | null {
  const norm = normalizeKrillionInput(rawInput);
  if (!norm || norm.length < 2) return null;
  const spaceless = norm.replace(/\s+/g, '');

  // Pass 1: exact normalized or spaceless match
  for (const ans of prompt.answers) {
    for (const alias of ans.aliases) {
      const aNorm = normalizeKrillionInput(alias);
      if (!aNorm) continue;
      if (aNorm === norm || aNorm.replace(/\s+/g, '') === spaceless) {
        return ans;
      }
    }
  }

  // Pass 2: clean parenthetical-stripped exact match & token subset match (for long names)
  const inputTokens = norm.split(' ').filter((w) => w.length >= 2);
  let bestMatch: KrillionAnswer | null = null;
  let bestDepth = -1;

  for (const ans of prompt.answers) {
    for (const alias of ans.aliases) {
      const cleaned = alias.replace(/\([^)]*\)/g, ' ');
      const aNorm = normalizeKrillionInput(cleaned);
      if (!aNorm) continue;

      if (aNorm === norm || aNorm.replace(/\s+/g, '') === spaceless) {
        return ans;
      }

      // Allow matching a multi-word answer with a single distinctive word (>= 4 chars)
      // e.g. "stereo" -> "Stereo Madness", "مالديني" -> "باولو مالديني"
      const aTokens = aNorm.split(' ').filter((w) => w.length >= 2);
      if (
        inputTokens.length === 1 &&
        inputTokens[0].length >= 4 &&
        aTokens.some((tok) => tok === inputTokens[0])
      ) {
        if (ans.depth > bestDepth) {
          bestMatch = ans;
          bestDepth = ans.depth;
        }
      } else if (
        inputTokens.length >= 2 &&
        inputTokens.every((t) => aTokens.includes(t))
      ) {
        if (ans.depth > bestDepth) {
          bestMatch = ans;
          bestDepth = ans.depth;
        }
      }
    }
  }

  return bestMatch;
}

/** Returns up to `count` rarer valid answers the player missed so they can learn & aim deeper */
export function getRarerSuggestions(
  prompt: KrillionPrompt,
  excludeAnswer: KrillionAnswer | null,
  count = 3
): KrillionAnswer[] {
  const candidates = prompt.answers
    .filter((a) => !excludeAnswer || a.displayEn !== excludeAnswer.displayEn)
    .sort((a, b) => (a.pickRate ?? 50) - (b.pickRate ?? 50));
  return candidates.slice(0, count);
}

export type KrillionRunMode = 'daily' | 'random';

/**
 * Selects exact 7 prompts from one game or a mixed 7-prompt run across all 20 games.
 * - 'daily': deterministically rotated using today's date (YYYY-MM-DD), changing automatically every day!
 * - 'random': fresh random 7 drawn from the entire expanded bank (15 per game / 300 total).
 */
export function buildKrillionRun(
  gameId: string | 'mix',
  mode: KrillionRunMode = 'daily'
): Array<{
  gameId: string;
  prompt: KrillionPrompt;
}> {
  const randomShuffle = <T,>(list: T[]): T[] => {
    const arr = [...list];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };

  const dayKey = getKrillionDayKey();
  const pickOrder = <T,>(list: T[], seedSuffix: string): T[] =>
    mode === 'daily' ? seededShuffle(list, `${dayKey}:${seedSuffix}`) : randomShuffle(list);

  if (gameId === 'mix') {
    const pool = KRILLION_PACKS.flatMap((pack) =>
      pack.prompts.map((prompt) => ({ gameId: pack.gameId, prompt }))
    );
    return pickOrder(pool, 'mix').slice(0, KRILLION_QUESTIONS_PER_RUN);
  }

  const pack = KRILLION_BY_GAME[gameId];
  if (!pack) return [];
  return pickOrder(pack.prompts, pack.gameId)
    .slice(0, KRILLION_QUESTIONS_PER_RUN)
    .map((prompt) => ({ gameId: pack.gameId, prompt }));
}

export function loadKrillionBests(): Record<string, number> {
  try {
    const raw = localStorage.getItem(KRILLION_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, number>) : {};
  } catch {
    return {};
  }
}

export function saveKrillionBest(
  gameId: string,
  depth: number
): { bests: Record<string, number>; isNewBest: boolean } {
  const current = loadKrillionBests();
  const prev = current[gameId] ?? 0;
  const isNewBest = depth > prev;
  if (isNewBest) {
    current[gameId] = depth;
    try {
      localStorage.setItem(KRILLION_STORAGE_KEY, JSON.stringify(current));
    } catch {
      // ignore storage quota errors
    }
  }
  return { bests: current, isNewBest };
}
