export type CardRarity = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';
export type CardElement = 'fire' | 'water' | 'earth' | 'dark' | 'light' | 'thunder';
export type CardKind = 'monster' | 'spell';
export type SpellEffect = 'buff_atk' | 'heal_lp' | 'destroy_weakest' | 'draw_two' | 'buff_def';

export interface CardDef {
  id: string;
  nameAr: string;
  nameEn: string;
  kind: CardKind;
  rarity: CardRarity;
  element: CardElement;
  stars: number; // 1..8 (5-6 = 1 tribute, 7-8 = 2 tributes)
  tributes: number; // 0, 1, or 2
  atk: number;
  def: number;
  artKey: string;
  spellEffect?: SpellEffect;
  descAr: string;
  descEn: string;
}

export interface RarityMeta {
  labelAr: string;
  labelEn: string;
  border: string;
  frameBg: string;
  badgeBg: string;
  glow: string;
}

export const RARITY_META: Record<CardRarity, RarityMeta> = {
  common: {
    labelAr: 'عادي',
    labelEn: 'Common',
    border: 'border-slate-400',
    frameBg: 'from-slate-700 via-slate-800 to-slate-900',
    badgeBg: 'bg-slate-500 text-white',
    glow: 'shadow-slate-500/20',
  },
  rare: {
    labelAr: 'نادر',
    labelEn: 'Rare',
    border: 'border-sky-400',
    frameBg: 'from-sky-900 via-slate-900 to-blue-950',
    badgeBg: 'bg-sky-500 text-white',
    glow: 'shadow-sky-500/30',
  },
  epic: {
    labelAr: 'ملحمي',
    labelEn: 'Epic',
    border: 'border-purple-400',
    frameBg: 'from-purple-900 via-slate-900 to-indigo-950',
    badgeBg: 'bg-purple-500 text-white',
    glow: 'shadow-purple-500/35',
  },
  legendary: {
    labelAr: 'أسطوري',
    labelEn: 'Legendary',
    border: 'border-amber-400',
    frameBg: 'from-amber-800 via-stone-900 to-yellow-950',
    badgeBg: 'bg-amber-400 text-slate-950',
    glow: 'shadow-amber-400/45',
  },
  mythic: {
    labelAr: 'خرافي',
    labelEn: 'Mythic',
    border: 'border-rose-400',
    frameBg: 'from-rose-900 via-fuchsia-950 to-slate-950',
    badgeBg: 'bg-gradient-to-r from-rose-500 to-amber-400 text-slate-950',
    glow: 'shadow-rose-500/50',
  },
};

export const ELEMENT_COLORS: Record<CardElement, { labelAr: string; labelEn: string; hex: string }> = {
  fire: { labelAr: 'نار', labelEn: 'Fire', hex: '#f97316' },
  water: { labelAr: 'ماء', labelEn: 'Water', hex: '#0ea5e9' },
  earth: { labelAr: 'أرض', labelEn: 'Earth', hex: '#84cc16' },
  dark: { labelAr: 'ظلام', labelEn: 'Dark', hex: '#a855f7' },
  light: { labelAr: 'نور', labelEn: 'Light', hex: '#facc15' },
  thunder: { labelAr: 'رعد', labelEn: 'Thunder', hex: '#38bdf8' },
};

export const ALL_CARDS: CardDef[] = [
  // ── Common Monsters (No Tribute, 1-4 stars) ──
  { id: 'slime_drop', nameAr: 'وحش القطرة', nameEn: 'Aqua Slime', kind: 'monster', rarity: 'common', element: 'water', stars: 2, tributes: 0, atk: 700, def: 900, artKey: 'slime', descAr: 'وحش لطيف سريع الاستدعاء', descEn: 'Fast starter water monster' },
  { id: 'ember_pup', nameAr: 'جرو الجمر', nameEn: 'Ember Pup', kind: 'monster', rarity: 'common', element: 'fire', stars: 2, tributes: 0, atk: 950, def: 600, artKey: 'wolf', descAr: 'هجوم ناري خفيف', descEn: 'Quick fiery strike' },
  { id: 'pebble_imp', nameAr: 'عفريت الحصى', nameEn: 'Pebble Imp', kind: 'monster', rarity: 'common', element: 'earth', stars: 2, tributes: 0, atk: 800, def: 1100, artKey: 'golem', descAr: 'دفاع حجري جيد للبداية', descEn: 'Solid early stone wall' },
  { id: 'spark_bat', nameAr: 'خفاش الشرارة', nameEn: 'Spark Bat', kind: 'monster', rarity: 'common', element: 'thunder', stars: 3, tributes: 0, atk: 1100, def: 750, artKey: 'bat', descAr: 'سريع وخاطف', descEn: 'Fast buzzing attacker' },
  { id: 'sand_viper', nameAr: 'أفعى الرمل', nameEn: 'Sand Viper', kind: 'monster', rarity: 'common', element: 'earth', stars: 3, tributes: 0, atk: 1200, def: 800, artKey: 'snake', descAr: 'تلسع الخصوم الضعاف', descEn: 'Swift desert strike' },
  { id: 'shadow_cat', nameAr: 'قط الظلال', nameEn: 'Shadow Cat', kind: 'monster', rarity: 'common', element: 'dark', stars: 3, tributes: 0, atk: 1150, def: 950, artKey: 'cat', descAr: 'يختبئ في الظل', descEn: 'Sneaky night hunter' },
  { id: 'sun_chick', nameAr: 'حارس الشمس', nameEn: 'Sun Falcon', kind: 'monster', rarity: 'common', element: 'light', stars: 3, tributes: 0, atk: 1250, def: 900, artKey: 'bird', descAr: 'جناحان من نور', descEn: 'Radiant winged scout' },
  { id: 'iron_beetle', nameAr: 'خنفساء الحديد', nameEn: 'Iron Beetle', kind: 'monster', rarity: 'common', element: 'earth', stars: 4, tributes: 0, atk: 1000, def: 1650, artKey: 'shield', descAr: 'درع ممتاز للتضحية لاحقاً', descEn: 'Great blocker & tribute fodder' },

  // ── Rare Monsters (Mostly 0 tribute strong 4-stars, plus 1 tribute) ──
  { id: 'flame_knight', nameAr: 'فارس اللهب', nameEn: 'Flame Knight', kind: 'monster', rarity: 'rare', element: 'fire', stars: 4, tributes: 0, atk: 1550, def: 1100, artKey: 'knight', descAr: 'مقاتل شوارع محبوب', descEn: 'Balanced street warrior' },
  { id: 'frost_wolf', nameAr: 'ذئب الجليد', nameEn: 'Frost Wolf', kind: 'monster', rarity: 'rare', element: 'water', stars: 4, tributes: 0, atk: 1600, def: 1200, artKey: 'wolf', descAr: 'عضّة باردة قاتلة', descEn: 'Chilling frontline striker' },
  { id: 'volt_ninja', nameAr: 'نينجا الرعد', nameEn: 'Volt Ninja', kind: 'monster', rarity: 'rare', element: 'thunder', stars: 4, tributes: 0, atk: 1700, def: 950, artKey: 'ninja', descAr: 'أسرع ضارب من فئة 4 نجوم', descEn: 'High ATK level-4 duelist' },
  { id: 'stone_sentry', nameAr: 'حارس الصخر', nameEn: 'Stone Sentry', kind: 'monster', rarity: 'rare', element: 'earth', stars: 4, tributes: 0, atk: 1250, def: 1950, artKey: 'golem', descAr: 'جدار دفاعي منيع', descEn: 'Tough defensive guardian' },
  { id: 'dusk_mage', nameAr: 'ساحر الغسق', nameEn: 'Dusk Mage', kind: 'monster', rarity: 'rare', element: 'dark', stars: 4, tributes: 0, atk: 1500, def: 1350, artKey: 'mage', descAr: 'طاقة مظلمة متوازنة', descEn: 'Mystic balanced caster' },
  { id: 'magma_ogre', nameAr: 'عملاق الحمم', nameEn: 'Magma Ogre', kind: 'monster', rarity: 'rare', element: 'fire', stars: 5, tributes: 1, atk: 2150, def: 1600, artKey: 'golem', descAr: 'تضحية واحدة مطلوبة', descEn: 'Requires 1 Tribute' },

  // ── Epic Monsters (Strong 4-star & 1-Tribute bosses) ──
  { id: 'cyber_blade', nameAr: 'سيف السايبر', nameEn: 'Cyber Blade', kind: 'monster', rarity: 'epic', element: 'thunder', stars: 4, tributes: 0, atk: 1900, def: 1400, artKey: 'ninja', descAr: 'أقوى مقاتل بدون تضحية تقريباً', descEn: 'Elite zero-tribute ace' },
  { id: 'crimson_drake', nameAr: 'تنين القرمزي', nameEn: 'Crimson Drake', kind: 'monster', rarity: 'epic', element: 'fire', stars: 6, tributes: 1, atk: 2450, def: 1900, artKey: 'dragon', descAr: 'تضحية 1: قوة نارية ساحقة', descEn: '1 Tribute: blazing dragon' },
  { id: 'tidal_leviathan', nameAr: 'وحش الأعماق', nameEn: 'Tidal Serpent', kind: 'monster', rarity: 'epic', element: 'water', stars: 6, tributes: 1, atk: 2400, def: 2150, artKey: 'snake', descAr: 'تضحية 1: صلب وقوي', descEn: '1 Tribute: deep sea crusher' },
  { id: 'golden_paladin', nameAr: 'فارس النور', nameEn: 'Golden Paladin', kind: 'monster', rarity: 'epic', element: 'light', stars: 6, tributes: 1, atk: 2500, def: 2050, artKey: 'knight', descAr: 'تضحية 1: بطل الساحة', descEn: '1 Tribute: shining champion' },
  { id: 'void_reaper', nameAr: 'حاصد الظلام', nameEn: 'Void Reaper', kind: 'monster', rarity: 'epic', element: 'dark', stars: 6, tributes: 1, atk: 2600, def: 1700, artKey: 'mage', descAr: 'تضحية 1: هجوم خارق', descEn: '1 Tribute: lethal striker' },

  // ── Legendary Monsters (2 Tributes!) ──
  { id: 'storm_dragon', nameAr: 'تنين العاصفة', nameEn: 'Storm Dragon', kind: 'monster', rarity: 'legendary', element: 'thunder', stars: 7, tributes: 2, atk: 3000, def: 2500, artKey: 'dragon', descAr: 'تضحيتان: سيد الرعد!', descEn: '2 Tributes: thunder king!' },
  { id: 'solar_phoenix', nameAr: 'العنقاء الشمسية', nameEn: 'Solar Phoenix', kind: 'monster', rarity: 'legendary', element: 'fire', stars: 7, tributes: 2, atk: 2950, def: 2600, artKey: 'bird', descAr: 'تضحيتان: نار لا تنطفئ', descEn: '2 Tributes: blazing legend' },
  { id: 'eclipse_titan', nameAr: 'عملاق الكسوف', nameEn: 'Eclipse Titan', kind: 'monster', rarity: 'legendary', element: 'dark', stars: 8, tributes: 2, atk: 3200, def: 2700, artKey: 'golem', descAr: 'تضحيتان: يدمر كل الخصوم', descEn: '2 Tributes: colossus of dark' },
  { id: 'frost_empress', nameAr: 'إمبراطورة الصقيع', nameEn: 'Frost Empress', kind: 'monster', rarity: 'legendary', element: 'water', stars: 7, tributes: 2, atk: 2900, def: 2900, artKey: 'crown', descAr: 'تضحيتان: هجوم ودفاع متفوق', descEn: '2 Tributes: ice monarch' },

  // ── Mythic Monsters (Ultra-Rare Pack Pulls!) ──
  { id: 'cosmic_dragon', nameAr: 'التنين الكوني', nameEn: 'Cosmic Dragon', kind: 'monster', rarity: 'mythic', element: 'light', stars: 8, tributes: 2, atk: 3800, def: 3200, artKey: 'dragon', descAr: 'تضحيتان: أسطورة حرب البطاقات!', descEn: '2 Tributes: ultimate apex card!' },
  { id: 'abyss_emperor', nameAr: 'إمبراطور الهاوية', nameEn: 'Abyss Emperor', kind: 'monster', rarity: 'mythic', element: 'dark', stars: 8, tributes: 2, atk: 4000, def: 3000, artKey: 'crown', descAr: 'تضحيتان: أقوى هجوم في اللعبة!', descEn: '2 Tributes: supreme 4000 ATK!' },
  { id: 'titan_omega', nameAr: 'تايتان أوميغا', nameEn: 'Omega Guardian', kind: 'monster', rarity: 'mythic', element: 'thunder', stars: 8, tributes: 2, atk: 3500, def: 3800, artKey: 'shield', descAr: 'تضحيتان: درع لا يُخترق', descEn: '2 Tributes: indestructible wall' },

  // ── Spell Cards (Instant board boosts!) ──
  { id: 'spell_sword', nameAr: 'سيف القوة', nameEn: 'Power Blade', kind: 'spell', rarity: 'common', element: 'fire', stars: 0, tributes: 0, atk: 0, def: 0, artKey: 'sword', spellEffect: 'buff_atk', descAr: '+600 هجوم لأقوى وحش عندك', descEn: '+600 ATK to your strongest monster' },
  { id: 'spell_potion', nameAr: 'جرعة الشفاء', nameEn: 'Life Potion', kind: 'spell', rarity: 'common', element: 'light', stars: 0, tributes: 0, atk: 0, def: 0, artKey: 'potion', spellEffect: 'heal_lp', descAr: 'استعد +1000 نقطة حياة', descEn: 'Restore +1000 LP' },
  { id: 'spell_shield', nameAr: 'درع الحماية', nameEn: 'Iron Shield', kind: 'spell', rarity: 'rare', element: 'earth', stars: 0, tributes: 0, atk: 0, def: 0, artKey: 'shield', spellEffect: 'buff_def', descAr: '+700 دفاع لكل وحوشك', descEn: '+700 DEF to all your monsters' },
  { id: 'spell_bolt', nameAr: 'صاعقة التدمير', nameEn: 'Lightning Strike', kind: 'spell', rarity: 'rare', element: 'thunder', stars: 0, tributes: 0, atk: 0, def: 0, artKey: 'bolt', spellEffect: 'destroy_weakest', descAr: 'تدمر أضعف وحش للخصم فوراً', descEn: 'Destroy enemy weakest monster' },
  { id: 'spell_greed', nameAr: 'جشع البطاقات', nameEn: 'Draw Surge', kind: 'spell', rarity: 'epic', element: 'water', stars: 0, tributes: 0, atk: 0, def: 0, artKey: 'cards', spellEffect: 'draw_two', descAr: 'اسحب بطاقتين فوراً!', descEn: 'Draw 2 extra cards!' },
];

export const CARD_BY_ID: Record<string, CardDef> = Object.fromEntries(
  ALL_CARDS.map((c) => [c.id, c])
);

export interface PackDef {
  id: 'wood' | 'gold' | 'mythic';
  nameAr: string;
  nameEn: string;
  keyCost: number;
  cardCount: number;
  accent: string;
  descAr: string;
  descEn: string;
  odds: Record<CardRarity, number>;
}

export const PACK_DEFS: PackDef[] = [
  {
    id: 'wood',
    nameAr: 'بكج الشارع',
    nameEn: 'Street Pack',
    keyCost: 1,
    cardCount: 3,
    accent: 'from-amber-700 to-stone-800 border-amber-500/60',
    descAr: '3 بطاقات · فرصة جيدة للنادرة والملحمية',
    descEn: '3 cards · Good chance for Rare/Epic',
    odds: { common: 55, rare: 30, epic: 11, legendary: 3.5, mythic: 0.5 },
  },
  {
    id: 'gold',
    nameAr: 'البكج الذهبي',
    nameEn: 'Golden Pack',
    keyCost: 3,
    cardCount: 4,
    accent: 'from-amber-500 via-yellow-600 to-amber-800 border-yellow-300',
    descAr: '4 بطاقات · نادرة مضمونة + فرصة أسطورية كبيرة',
    descEn: '4 cards · Guaranteed Rare+ & Legendary odds',
    odds: { common: 25, rare: 38, epic: 24, legendary: 10.5, mythic: 2.5 },
  },
  {
    id: 'mythic',
    nameAr: 'بكج الخرافي',
    nameEn: 'Mythic Vault',
    keyCost: 5,
    cardCount: 5,
    accent: 'from-rose-600 via-fuchsia-700 to-indigo-900 border-rose-300',
    descAr: '5 بطاقات · ملحمية مضمونة + أعلى فرصة للخرافي!',
    descEn: '5 cards · Guaranteed Epic+ & best Mythic odds!',
    odds: { common: 8, rare: 22, epic: 38, legendary: 22, mythic: 10 },
  },
];

export interface StreetOpponent {
  id: string;
  nameAr: string;
  nameEn: string;
  titleAr: string;
  titleEn: string;
  districtAr: string;
  districtEn: string;
  quoteAr: string;
  quoteEn: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  lp: number;
  rewardKeys: number;
  avatarHex: string;
  accentHex: string;
  /** Position % inside the Street Overworld map */
  mapX: number;
  mapY: number;
  deckIds: string[];
}

export const STREET_OPPONENTS: StreetOpponent[] = [
  {
    id: 'tariq',
    nameAr: 'طارق المبتدئ',
    nameEn: 'Tariq the Rookie',
    titleAr: 'سهل جداً',
    titleEn: 'Beginner',
    districtAr: 'الشارع القديم',
    districtEn: 'Old Street',
    quoteAr: 'تعال نشوف أوراقك الجديدة!',
    quoteEn: 'Let me see your starter deck!',
    difficulty: 1,
    lp: 2500,
    rewardKeys: 1,
    avatarHex: '#22c55e',
    accentHex: '#86efac',
    mapX: 16,
    mapY: 72,
    deckIds: ['slime_drop', 'slime_drop', 'ember_pup', 'ember_pup', 'pebble_imp', 'spark_bat', 'sand_viper', 'shadow_cat', 'sun_chick', 'iron_beetle', 'spell_sword', 'spell_potion'],
  },
  {
    id: 'layla',
    nameAr: 'ليلى البطاقة',
    nameEn: 'Layla Swift',
    titleAr: 'سهل',
    titleEn: 'Easy',
    districtAr: 'الشارع القديم',
    districtEn: 'Old Street',
    quoteAr: 'سرعة وحوشي راح تفاجئك!',
    quoteEn: 'My fast monsters will surprise you!',
    difficulty: 1,
    lp: 3000,
    rewardKeys: 1,
    avatarHex: '#38bdf8',
    accentHex: '#bae6fd',
    mapX: 34,
    mapY: 60,
    deckIds: ['sun_chick', 'sun_chick', 'spark_bat', 'spark_bat', 'shadow_cat', 'slime_drop', 'flame_knight', 'frost_wolf', 'iron_beetle', 'pebble_imp', 'spell_sword', 'spell_potion'],
  },
  {
    id: 'kareem',
    nameAr: 'كريم الناري',
    nameEn: 'Kareem Blaze',
    titleAr: 'متوسط',
    titleEn: 'Medium',
    districtAr: 'سوق الألعاب',
    districtEn: 'Arcade Market',
    quoteAr: 'تضحية واحدة تكفي لحرق ملعبك!',
    quoteEn: 'One sacrifice is enough to scorch the field!',
    difficulty: 2,
    lp: 4000,
    rewardKeys: 2,
    avatarHex: '#f97316',
    accentHex: '#fdba74',
    mapX: 52,
    mapY: 74,
    deckIds: ['ember_pup', 'ember_pup', 'flame_knight', 'flame_knight', 'volt_ninja', 'iron_beetle', 'magma_ogre', 'magma_ogre', 'sand_viper', 'spell_sword', 'spell_sword', 'spell_potion', 'spell_bolt'],
  },
  {
    id: 'sara',
    nameAr: 'سارة الأعماق',
    nameEn: 'Sara Tide',
    titleAr: 'متوسط',
    titleEn: 'Medium',
    districtAr: 'سوق الألعاب',
    districtEn: 'Arcade Market',
    quoteAr: 'دفاعي صلب… وبعدها أضرب بقوة!',
    quoteEn: 'Strong wall first, then big crush!',
    difficulty: 2,
    lp: 4500,
    rewardKeys: 2,
    avatarHex: '#0ea5e9',
    accentHex: '#7dd3fc',
    mapX: 68,
    mapY: 56,
    deckIds: ['frost_wolf', 'frost_wolf', 'stone_sentry', 'stone_sentry', 'dusk_mage', 'iron_beetle', 'slime_drop', 'tidal_leviathan', 'tidal_leviathan', 'spell_shield', 'spell_potion', 'spell_greed', 'spell_bolt'],
  },
  {
    id: 'sami',
    nameAr: 'سامي الصخري',
    nameEn: 'Sami Iron',
    titleAr: 'قوي',
    titleEn: 'Hard',
    districtAr: 'جسر النهر',
    districtEn: 'River Bridge',
    quoteAr: 'لن تعبر الجسر إلا إذا هزمت وحوشي!',
    quoteEn: 'You cannot cross the bridge without beating me!',
    difficulty: 3,
    lp: 5000,
    rewardKeys: 3,
    avatarHex: '#84cc16',
    accentHex: '#d9f99d',
    mapX: 25,
    mapY: 36,
    deckIds: ['stone_sentry', 'stone_sentry', 'cyber_blade', 'flame_knight', 'volt_ninja', 'iron_beetle', 'crimson_drake', 'golden_paladin', 'tidal_leviathan', 'spell_shield', 'spell_sword', 'spell_bolt', 'spell_potion', 'spell_greed'],
  },
  {
    id: 'faris',
    nameAr: 'فارس الظلال',
    nameEn: 'Shadow Knight',
    titleAr: 'قوي جداً',
    titleEn: 'Elite',
    districtAr: 'جسر النهر',
    districtEn: 'River Bridge',
    quoteAr: 'وحوش التضحية عندي لا ترحم!',
    quoteEn: 'My tribute monsters show no mercy!',
    difficulty: 4,
    lp: 6000,
    rewardKeys: 4,
    avatarHex: '#a855f7',
    accentHex: '#d8b4fe',
    mapX: 50,
    mapY: 34,
    deckIds: ['dusk_mage', 'dusk_mage', 'cyber_blade', 'cyber_blade', 'volt_ninja', 'void_reaper', 'void_reaper', 'eclipse_titan', 'storm_dragon', 'spell_bolt', 'spell_bolt', 'spell_sword', 'spell_greed', 'spell_potion'],
  },
  {
    id: 'phoenix_boss',
    nameAr: 'سيّد العنقاء',
    nameEn: 'Phoenix Master',
    titleAr: 'زعيم',
    titleEn: 'Boss',
    districtAr: 'ساحة الأبطال',
    districtEn: 'Champion Plaza',
    quoteAr: 'كل خصومي خرجوا خاسرين… هل أنت جاهز؟',
    quoteEn: 'Every challenger before you fell. Ready?',
    difficulty: 4,
    lp: 7000,
    rewardKeys: 4,
    avatarHex: '#f59e0b',
    accentHex: '#fde047',
    mapX: 74,
    mapY: 30,
    deckIds: ['cyber_blade', 'cyber_blade', 'flame_knight', 'frost_wolf', 'crimson_drake', 'golden_paladin', 'solar_phoenix', 'solar_phoenix', 'storm_dragon', 'spell_sword', 'spell_sword', 'spell_bolt', 'spell_greed', 'spell_shield', 'spell_potion'],
  },
  {
    id: 'emperor',
    nameAr: 'الإمبراطور الأسطوري',
    nameEn: 'Supreme Emperor',
    titleAr: 'زعيم نهائي',
    titleEn: 'Final Boss',
    districtAr: 'ساحة الأبطال',
    districtEn: 'Champion Plaza',
    quoteAr: 'افتح بكجات، اجمع أقوى الأوراق، وتعال تحدّاني!',
    quoteEn: 'Open packs, forge your ultimate deck, and challenge me!',
    difficulty: 5,
    lp: 8000,
    rewardKeys: 5,
    avatarHex: '#e11d48',
    accentHex: '#fda4af',
    mapX: 50,
    mapY: 14,
    deckIds: ['cyber_blade', 'cyber_blade', 'volt_ninja', 'crimson_drake', 'void_reaper', 'golden_paladin', 'storm_dragon', 'eclipse_titan', 'frost_empress', 'cosmic_dragon', 'abyss_emperor', 'spell_bolt', 'spell_bolt', 'spell_greed', 'spell_sword', 'spell_potion'],
  },
];

export const STARTER_DECK_IDS: string[] = [
  'slime_drop',
  'slime_drop',
  'ember_pup',
  'ember_pup',
  'pebble_imp',
  'spark_bat',
  'sand_viper',
  'shadow_cat',
  'sun_chick',
  'iron_beetle',
  'flame_knight',
  'frost_wolf',
  'magma_ogre',
  'spell_sword',
  'spell_potion',
  'spell_bolt',
];

export const CARD_WAR_SAVE_KEY = 'saha_alasila_card_war_v1';

export interface CardWarSave {
  keys: number;
  wins: number;
  losses: number;
  defeatedIds: string[];
  ownedCounts: Record<string, number>;
  deckIds: string[];
}

export function createStarterCardWarSave(): CardWarSave {
  const ownedCounts: Record<string, number> = {};
  for (const id of STARTER_DECK_IDS) {
    ownedCounts[id] = (ownedCounts[id] || 0) + 1;
  }
  return {
    keys: 3, // Start with 3 bonus keys so players can taste pack opening right away!
    wins: 0,
    losses: 0,
    defeatedIds: [],
    ownedCounts,
    deckIds: [...STARTER_DECK_IDS],
  };
}

export function loadCardWarSave(): CardWarSave {
  try {
    const raw = localStorage.getItem(CARD_WAR_SAVE_KEY);
    if (!raw) return createStarterCardWarSave();
    const p = JSON.parse(raw) as Partial<CardWarSave>;
    if (!p.ownedCounts || typeof p.ownedCounts !== 'object') return createStarterCardWarSave();
    const deck = Array.isArray(p.deckIds)
      ? p.deckIds.filter((id) => Boolean(CARD_BY_ID[id]))
      : [...STARTER_DECK_IDS];
    return {
      keys: Math.max(0, Number(p.keys) || 0),
      wins: Math.max(0, Number(p.wins) || 0),
      losses: Math.max(0, Number(p.losses) || 0),
      defeatedIds: Array.isArray(p.defeatedIds) ? p.defeatedIds : [],
      ownedCounts: p.ownedCounts,
      deckIds: deck.length >= 10 ? deck : [...STARTER_DECK_IDS],
    };
  } catch {
    return createStarterCardWarSave();
  }
}

export function saveCardWarState(state: CardWarSave): void {
  try {
    localStorage.setItem(CARD_WAR_SAVE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function buildAutoBestDeck(ownedCounts: Record<string, number>): string[] {
  const pool: CardDef[] = [];
  for (const [id, count] of Object.entries(ownedCounts)) {
    const def = CARD_BY_ID[id];
    if (!def) continue;
    for (let i = 0; i < Math.min(count, 3); i++) {
      pool.push(def);
    }
  }
  const score = (c: CardDef) => {
    if (c.kind === 'spell') {
      return c.spellEffect === 'draw_two' ? 2300 : c.spellEffect === 'destroy_weakest' ? 2200 : 1750;
    }
    const pen = c.tributes === 2 ? -450 : c.tributes === 1 ? -150 : 180;
    return c.atk + c.def * 0.35 + pen;
  };
  // Ensure healthy ratio of zero-tribute monsters so hand doesn't brick
  const lowMonsters = pool.filter((c) => c.kind === 'monster' && c.tributes === 0).sort((a, b) => score(b) - score(a));
  const tributes = pool.filter((c) => c.kind === 'monster' && c.tributes > 0).sort((a, b) => score(b) - score(a));
  const spells = pool.filter((c) => c.kind === 'spell').sort((a, b) => score(b) - score(a));

  const picked: string[] = [
    ...lowMonsters.slice(0, 10).map((c) => c.id),
    ...tributes.slice(0, 4).map((c) => c.id),
    ...spells.slice(0, 4).map((c) => c.id),
  ];
  // Fill remaining up to 16 if any category was short
  if (picked.length < 14) {
    const rest = pool.sort((a, b) => score(b) - score(a));
    for (const c of rest) {
      if (picked.length >= 16) break;
      const used = picked.filter((id) => id === c.id).length;
      if (used < Math.min(ownedCounts[c.id] || 0, 3)) picked.push(c.id);
    }
  }
  return picked;
}

export function rollPackCards(pack: PackDef): CardDef[] {
  const results: CardDef[] = [];
  const rollRarity = (minRarity?: CardRarity): CardRarity => {
    const order: CardRarity[] = ['common', 'rare', 'epic', 'legendary', 'mythic'];
    const minIdx = minRarity ? order.indexOf(minRarity) : 0;
    const weights = order.map((r, i) => (i >= minIdx ? pack.odds[r] : 0));
    const total = weights.reduce((a, b) => a + b, 0);
    let rand = Math.random() * total;
    for (let i = 0; i < order.length; i++) {
      rand -= weights[i];
      if (rand <= 0) return order[i];
    }
    return order[minIdx];
  };

  for (let i = 0; i < pack.cardCount; i++) {
    let minR: CardRarity | undefined;
    if (i === pack.cardCount - 1) {
      if (pack.id === 'gold') minR = 'rare';
      if (pack.id === 'mythic') minR = 'epic';
    }
    const r = rollRarity(minR);
    const matching = ALL_CARDS.filter((c) => c.rarity === r);
    const pick = matching[Math.floor(Math.random() * matching.length)] ?? ALL_CARDS[0];
    results.push(pick);
  }
  return results;
}

export function shuffleCards<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// ── Lightweight Web Audio TCG Synth ──
let _cwAudio: AudioContext | null = null;
function cwCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!_cwAudio) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    _cwAudio = new Ctx();
  }
  if (_cwAudio.state === 'suspended') _cwAudio.resume().catch(() => {});
  return _cwAudio;
}

export const cwSound = {
  summon(highLevel = false) {
    const ctx = cwCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = highLevel ? [220, 330, 440, 660] : [260, 390];
    freqs.forEach((f, idx) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = highLevel ? 'sawtooth' : 'triangle';
      o.frequency.setValueAtTime(f, now + idx * 0.055);
      g.gain.setValueAtTime(highLevel ? 0.07 : 0.09, now + idx * 0.055);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.18);
      o.connect(g).connect(ctx.destination);
      o.start(now + idx * 0.055);
      o.stop(now + idx * 0.055 + 0.2);
    });
  },
  attack() {
    const ctx = cwCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(420, now);
    o.frequency.exponentialRampToValueAtTime(90, now + 0.18);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    o.connect(g).connect(ctx.destination);
    o.start(now);
    o.stop(now + 0.21);
  },
  destroy() {
    const ctx = cwCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(160, now);
    o.frequency.exponentialRampToValueAtTime(45, now + 0.26);
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    o.connect(g).connect(ctx.destination);
    o.start(now);
    o.stop(now + 0.29);
  },
  spell() {
    const ctx = cwCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [520, 740, 980].forEach((f, idx) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(f, now + idx * 0.05);
      g.gain.setValueAtTime(0.075, now + idx * 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.05 + 0.16);
      o.connect(g).connect(ctx.destination);
      o.start(now + idx * 0.05);
      o.stop(now + idx * 0.05 + 0.18);
    });
  },
  packReveal(rarity: CardRarity) {
    const ctx = cwCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs =
      rarity === 'mythic'
        ? [523, 659, 784, 1046, 1318]
        : rarity === 'legendary'
          ? [440, 554, 659, 880]
          : rarity === 'epic'
            ? [392, 494, 587]
            : [330, 440];
    freqs.forEach((f, idx) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = rarity === 'mythic' || rarity === 'legendary' ? 'triangle' : 'sine';
      o.frequency.setValueAtTime(f, now + idx * 0.06);
      g.gain.setValueAtTime(0.08, now + idx * 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.25);
      o.connect(g).connect(ctx.destination);
      o.start(now + idx * 0.06);
      o.stop(now + idx * 0.06 + 0.26);
    });
  },
  win() {
    const ctx = cwCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523, 659, 784, 1046].forEach((f, idx) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(f, now + idx * 0.09);
      g.gain.setValueAtTime(0.1, now + idx * 0.09);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.35);
      o.connect(g).connect(ctx.destination);
      o.start(now + idx * 0.09);
      o.stop(now + idx * 0.09 + 0.36);
    });
  },
};
