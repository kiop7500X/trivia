export type KrillionRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export interface KrillionAnswer {
  displayAr: string;
  displayEn: string;
  /** Accepted Arabic or English aliases (matched with smart normalization) */
  aliases: string[];
  rarity: KrillionRarity;
  /** Meters drilled downward / points earned for guessing this answer (higher = rarer) */
  depth: number;
  /** Estimated % of players who would think of this answer (lower = rarer) */
  pickRate?: number;
}

export interface KrillionPrompt {
  id: string;
  promptAr: string;
  promptEn: string;
  answers: KrillionAnswer[];
}

export interface KrillionGamePack {
  gameId: string;
  prompts: KrillionPrompt[];
}
