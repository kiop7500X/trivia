import { HUROOF_PART_1 } from './part1';
import { HUROOF_PART_2 } from './part2';
import { HUROOF_PART_3 } from './part3';
import { HUROOF_PART_4 } from './part4';
import { ARABIC_LETTERS_28, type HuroofQuestion } from './types';

export { ARABIC_LETTERS_28, type HuroofLetter, type HuroofQuestion } from './types';

const MERGED_RAW: Record<string, Array<[string, string]>> = {
  ...HUROOF_PART_1,
  ...HUROOF_PART_2,
  ...HUROOF_PART_3,
  ...HUROOF_PART_4,
};

export const HUROOF_BY_LETTER: Record<string, HuroofQuestion[]> = {};
export const HUROOF_BANK: HuroofQuestion[] = [];

let nextId = 1;
for (const letter of ARABIC_LETTERS_28) {
  const rows = MERGED_RAW[letter] ?? [];
  const items: HuroofQuestion[] = rows.map(([q, a]) => {
    const item: HuroofQuestion = {
      id: nextId++,
      letter,
      q,
      a,
    };
    HUROOF_BANK.push(item);
    return item;
  });
  HUROOF_BY_LETTER[letter] = items;
}

export const HUROOF_TOTAL_COUNT = HUROOF_BANK.length;

export function normalizeArabic(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '') // Strip diacritics & tatweel
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[^\u0600-\u06FFa-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^ال/, '');
}

export function answersMatch(userInput: string, expectedAnswer: string): boolean {
  const u = normalizeArabic(userInput);
  const e = normalizeArabic(expectedAnswer);
  if (!u || !e) return false;
  if (u === e) return true;
  // Also allow matching without spaces or matching the primary word of a 2-word answer
  if (u.replace(/\s+/g, '') === e.replace(/\s+/g, '')) return true;
  const eWords = e.split(' ').filter(Boolean);
  if (eWords.length > 1 && u.length >= 3 && (eWords[0] === u || eWords[eWords.length - 1] === u)) {
    return true;
  }
  return false;
}

export function drawBoardLetters25(): string[] {
  const pool = [...ARABIC_LETTERS_28];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 25);
}

export function pickLetterQuestion(letter: string, usedIds: Set<number>): HuroofQuestion {
  const pool = HUROOF_BY_LETTER[letter] ?? HUROOF_BANK;
  const unused = pool.filter((item) => !usedIds.has(item.id));
  const candidates = unused.length > 0 ? unused : pool;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

export function buildSameLetterChoices(question: HuroofQuestion): string[] {
  const pool = HUROOF_BY_LETTER[question.letter] ?? HUROOF_BANK;
  const correctNorm = normalizeArabic(question.a);
  const distractors: string[] = [];
  const usedNorms = new Set<string>([correctNorm]);

  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  for (const item of shuffled) {
    const n = normalizeArabic(item.a);
    if (!n || usedNorms.has(n)) continue;
    usedNorms.add(n);
    distractors.push(item.a);
    if (distractors.length === 3) break;
  }

  const all = [question.a, ...distractors];
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return all;
}
