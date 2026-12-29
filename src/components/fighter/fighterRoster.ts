export type FighterGender = 'boy' | 'girl';

export type OutfitStyle =
  | 'varsity'
  | 'kimono'
  | 'knight'
  | 'hoodie'
  | 'tracksuit'
  | 'shinobi'
  | 'monk'
  | 'trench'
  | 'armor_vest'
  | 'bomber'
  | 'skirt_kimono'
  | 'mage_cloak'
  | 'desert_tunic'
  | 'skate_coat'
  | 'biker_skirt'
  | 'ranger_cloak'
  | 'crop_hoodie'
  | 'empress_gown'
  | 'valkyrie'
  | 'alchemist';

export type HairStyle =
  | 'spiky'
  | 'swept'
  | 'wavy'
  | 'hood_up'
  | 'curly_fade'
  | 'tied_back'
  | 'buzz'
  | 'slicked'
  | 'tall_spiky'
  | 'aviator'
  | 'high_ponytail'
  | 'witch_hat'
  | 'braid'
  | 'bob'
  | 'twintails'
  | 'messy_bun'
  | 'sleek_pony'
  | 'long_crown'
  | 'winged_hair'
  | 'twin_buns_beret';

export type SpecialKind =
  | 'projectile'
  | 'triple_shot'
  | 'dash_strike'
  | 'blink_strike'
  | 'beam'
  | 'meteor_rain'
  | 'shockwave'
  | 'heal_burst'
  | 'shield_pulse'
  | 'boomerang';

export interface FighterSpecialMove {
  id: string;
  keyHint: 'Shift+A' | 'Shift+S' | 'Shift+D';
  altKey: string;
  nameAr: string;
  nameEn: string;
  kind: SpecialKind;
  cost: number;
  damage: number;
  color: string;
  accent: string;
  cooldown: number; // seconds
}

export interface FighterDef {
  id: string;
  nameAr: string;
  nameEn: string;
  titleAr: string;
  titleEn: string;
  gender: FighterGender;
  skinColor: string; // smooth faceless head tone
  hairColor: string;
  hairStyle: HairStyle;
  outfitStyle: OutfitStyle;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  pantsColor: string;
  bootColor: string;
  hasGloves: boolean;
  gloveColor: string;
  hasScarf: boolean;
  scarfColor: string;
  hasCape: boolean;
  capeColor: string;
  auraColor: string;
  stats: {
    hp: number;
    speed: number; // 1..10
    power: number; // 1..10
    defense: number; // 1..10
  };
  specials: [FighterSpecialMove, FighterSpecialMove, FighterSpecialMove];
}

export const FIGHTER_ROSTER: FighterDef[] = [
  // ===================== 10 BOYS =====================
  {
    id: 'zain',
    nameAr: 'steve',
    nameEn: 'steve',
    titleAr: 'ملاكم اللهب',
    titleEn: 'Flame Boxer',
    gender: 'boy',
    skinColor: '#e6b89c',
    hairColor: '#1f1916',
    hairStyle: 'spiky',
    outfitStyle: 'varsity',
    primaryColor: '#dc2626',
    secondaryColor: '#fef2f2',
    accentColor: '#fbbf24',
    pantsColor: '#1e293b',
    bootColor: '#991b1b',
    hasGloves: true,
    gloveColor: '#ef4444',
    hasScarf: false,
    scarfColor: '#f59e0b',
    hasCape: false,
    capeColor: '#7f1d1d',
    auraColor: '#f97316',
    stats: { hp: 105, speed: 8, power: 9, defense: 7 },
    specials: [
      { id: 'zain_fire', keyHint: 'Shift+A', altKey: 'U', nameAr: 'طلقة اللهب', nameEn: 'Flame Shot', kind: 'projectile', cost: 15, damage: 15, color: '#f97316', accent: '#fef08a', cooldown: 0.9 },
      { id: 'zain_upper', keyHint: 'Shift+S', altKey: 'I', nameAr: 'لكمة الصعود', nameEn: 'Rising Upper', kind: 'dash_strike', cost: 25, damage: 22, color: '#ef4444', accent: '#fde047', cooldown: 1.5 },
      { id: 'zain_ult', keyHint: 'Shift+D', altKey: 'O', nameAr: 'وابل النيازك', nameEn: 'Meteor Barrage', kind: 'meteor_rain', cost: 55, damage: 38, color: '#ea580c', accent: '#fef08a', cooldown: 3.0 },
    ],
  },
  {
    id: 'omar',
    nameAr: 'm7sn',
    nameEn: 'm7sn',
    titleAr: 'ساموراي الصحراء',
    titleEn: 'Desert Samurai',
    gender: 'boy',
    skinColor: '#d9a482',
    hairColor: '#111827',
    hairStyle: 'swept',
    outfitStyle: 'kimono',
    primaryColor: '#1e3a5f',
    secondaryColor: '#f8fafc',
    accentColor: '#eab308',
    pantsColor: '#0f172a',
    bootColor: '#451a03',
    hasGloves: false,
    gloveColor: '#b91c1c',
    hasScarf: true,
    scarfColor: '#dc2626',
    hasCape: false,
    capeColor: '#1e3a8a',
    auraColor: '#38bdf8',
    stats: { hp: 100, speed: 9, power: 8, defense: 7 },
    specials: [
      { id: 'omar_wind', keyHint: 'Shift+A', altKey: 'U', nameAr: 'هلال الرياح', nameEn: 'Wind Crescent', kind: 'boomerang', cost: 15, damage: 14, color: '#38bdf8', accent: '#e0f2fe', cooldown: 1.0 },
      { id: 'omar_flash', keyHint: 'Shift+S', altKey: 'I', nameAr: 'خطوة البرق', nameEn: 'Flash Step', kind: 'blink_strike', cost: 25, damage: 21, color: '#eab308', accent: '#fef9c3', cooldown: 1.6 },
      { id: 'omar_ult', keyHint: 'Shift+D', altKey: 'O', nameAr: 'عاصفة النصل', nameEn: 'Storm Rend', kind: 'beam', cost: 55, damage: 36, color: '#0ea5e9', accent: '#fde047', cooldown: 3.0 },
    ],
  },
  {
    id: 'kareem',
    nameAr: 'robot_73',
    nameEn: 'robot_73',
    titleAr: 'فارس الجليد',
    titleEn: 'Frost Knight',
    gender: 'boy',
    skinColor: '#f0cbb4',
    hairColor: '#cbd5e1',
    hairStyle: 'wavy',
    outfitStyle: 'knight',
    primaryColor: '#334155',
    secondaryColor: '#e0f2fe',
    accentColor: '#38bdf8',
    pantsColor: '#1e293b',
    bootColor: '#0f172a',
    hasGloves: true,
    gloveColor: '#7dd3fc',
    hasScarf: false,
    scarfColor: '#bae6fd',
    hasCape: true,
    capeColor: '#0369a1',
    auraColor: '#7dd3fc',
    stats: { hp: 115, speed: 6, power: 8, defense: 9 },
    specials: [
      { id: 'kareem_ice', keyHint: 'Shift+A', altKey: 'U', nameAr: 'شظية جليد', nameEn: 'Ice Shard', kind: 'projectile', cost: 15, damage: 15, color: '#38bdf8', accent: '#f0f9ff', cooldown: 0.9 },
      { id: 'kareem_shield', keyHint: 'Shift+S', altKey: 'I', nameAr: 'درع الصقيع', nameEn: 'Frost Shield', kind: 'shield_pulse', cost: 25, damage: 18, color: '#0ea5e9', accent: '#e0f2fe', cooldown: 1.8 },
      { id: 'kareem_ult', keyHint: 'Shift+D', altKey: 'O', nameAr: 'انفجار الجليد', nameEn: 'Glacier Nova', kind: 'shockwave', cost: 55, damage: 37, color: '#0284c7', accent: '#e0f2fe', cooldown: 3.0 },
    ],
  },
  {
    id: 'tariq',
    nameAr: 'M-9',
    nameEn: 'M-9',
    titleAr: 'هاكر النيون',
    titleEn: 'Neon Hacker',
    gender: 'boy',
    skinColor: '#d49d7a',
    hairColor: '#0f172a',
    hairStyle: 'hood_up',
    outfitStyle: 'hoodie',
    primaryColor: '#0f172a',
    secondaryColor: '#14b8a6',
    accentColor: '#22d3ee',
    pantsColor: '#1e293b',
    bootColor: '#0d9488',
    hasGloves: true,
    gloveColor: '#22d3ee',
    hasScarf: false,
    scarfColor: '#14b8a6',
    hasCape: false,
    capeColor: '#0f766e',
    auraColor: '#2dd4bf',
    stats: { hp: 96, speed: 10, power: 7, defense: 6 },
    specials: [
      { id: 'tariq_pulse', keyHint: 'Shift+A', altKey: 'U', nameAr: 'نبضة سايبر', nameEn: 'Cyber Pulse', kind: 'triple_shot', cost: 18, damage: 8, color: '#22d3ee', accent: '#a5f3fc', cooldown: 1.1 },
      { id: 'tariq_blink', keyHint: 'Shift+S', altKey: 'I', nameAr: 'انتقال رقمي', nameEn: 'Blink Warp', kind: 'blink_strike', cost: 25, damage: 20, color: '#14b8a6', accent: '#99f6e4', cooldown: 1.5 },
      { id: 'tariq_ult', keyHint: 'Shift+D', altKey: 'O', nameAr: 'شعاع EMP', nameEn: 'EMP Laser', kind: 'beam', cost: 55, damage: 36, color: '#06b6d4', accent: '#ecfeff', cooldown: 3.0 },
    ],
  },
  {
    id: 'faisal',
    nameAr: 'i love pizza',
    nameEn: 'i love pizza',
    titleAr: 'ضارب الرعد',
    titleEn: 'Golden Striker',
    gender: 'boy',
    skinColor: '#c98e68',
    hairColor: '#1c1917',
    hairStyle: 'curly_fade',
    outfitStyle: 'tracksuit',
    primaryColor: '#d97706',
    secondaryColor: '#18181b',
    accentColor: '#fde047',
    pantsColor: '#18181b',
    bootColor: '#f59e0b',
    hasGloves: true,
    gloveColor: '#facc15',
    hasScarf: false,
    scarfColor: '#facc15',
    hasCape: false,
    capeColor: '#b45309',
    auraColor: '#facc15',
    stats: { hp: 100, speed: 9, power: 8, defense: 7 },
    specials: [
      { id: 'faisal_bolt', keyHint: 'Shift+A', altKey: 'U', nameAr: 'ركلة البرق', nameEn: 'Bolt Kick', kind: 'projectile', cost: 15, damage: 15, color: '#facc15', accent: '#fef9c3', cooldown: 0.9 },
      { id: 'faisal_dash', keyHint: 'Shift+S', altKey: 'I', nameAr: 'اندفاع صوتي', nameEn: 'Sonic Dash', kind: 'dash_strike', cost: 25, damage: 22, color: '#f59e0b', accent: '#fef08a', cooldown: 1.4 },
      { id: 'faisal_ult', keyHint: 'Shift+D', altKey: 'O', nameAr: 'شعاع الصاعقة', nameEn: 'Thunder Beam', kind: 'beam', cost: 55, damage: 38, color: '#eab308', accent: '#ffffff', cooldown: 3.0 },
    ],
  },
  {
    id: 'rakan',
    nameAr: 'waterr',
    nameEn: 'waterr',
    titleAr: 'نينجا الظل',
    titleEn: 'Shadow Shinobi',
    gender: 'boy',
    skinColor: '#dfb094',
    hairColor: '#1e1b4b',
    hairStyle: 'tied_back',
    outfitStyle: 'shinobi',
    primaryColor: '#18181b',
    secondaryColor: '#27272a',
    accentColor: '#10b981',
    pantsColor: '#09090b',
    bootColor: '#065f46',
    hasGloves: true,
    gloveColor: '#e2e8f0',
    hasScarf: true,
    scarfColor: '#10b981',
    hasCape: false,
    capeColor: '#064e3b',
    auraColor: '#34d399',
    stats: { hp: 94, speed: 10, power: 8, defense: 6 },
    specials: [
      { id: 'rakan_shuriken', keyHint: 'Shift+A', altKey: 'U', nameAr: 'ثلاثية النجوم', nameEn: 'Shuriken Trio', kind: 'triple_shot', cost: 16, damage: 8, color: '#10b981', accent: '#d1fae5', cooldown: 1.0 },
      { id: 'rakan_smoke', keyHint: 'Shift+S', altKey: 'I', nameAr: 'طيف الدخان', nameEn: 'Smoke Counter', kind: 'blink_strike', cost: 24, damage: 21, color: '#334155', accent: '#34d399', cooldown: 1.4 },
      { id: 'rakan_ult', keyHint: 'Shift+D', altKey: 'O', nameAr: 'قطع الفراغ', nameEn: 'Void Cross', kind: 'meteor_rain', cost: 55, damage: 37, color: '#059669', accent: '#a7f3d0', cooldown: 3.0 },
    ],
  },
  {
    id: 'youssef',
    nameAr: 'o-o',
    nameEn: 'o-o',
    titleAr: 'راهب الزمرد',
    titleEn: 'Emerald Monk',
    gender: 'boy',
    skinColor: '#d19a76',
    hairColor: '#292524',
    hairStyle: 'buzz',
    outfitStyle: 'monk',
    primaryColor: '#4d7c0f',
    secondaryColor: '#ecfccb',
    accentColor: '#eab308',
    pantsColor: '#365314',
    bootColor: '#451a03',
    hasGloves: true,
    gloveColor: '#f59e0b',
    hasScarf: false,
    scarfColor: '#facc15',
    hasCape: false,
    capeColor: '#365314',
    auraColor: '#84cc16',
    stats: { hp: 112, speed: 7, power: 8, defense: 9 },
    specials: [
      { id: 'youssef_chi', keyHint: 'Shift+A', altKey: 'U', nameAr: 'كرة الطاقة', nameEn: 'Chi Orb', kind: 'projectile', cost: 15, damage: 14, color: '#84cc16', accent: '#fef08a', cooldown: 0.9 },
      { id: 'youssef_slam', keyHint: 'Shift+S', altKey: 'I', nameAr: 'ضربة الأرض', nameEn: 'Ground Slam', kind: 'shockwave', cost: 25, damage: 22, color: '#65a30d', accent: '#fef9c3', cooldown: 1.7 },
      { id: 'youssef_ult', keyHint: 'Shift+D', altKey: 'O', nameAr: 'تأمل اللوتس', nameEn: 'Lotus Burst', kind: 'heal_burst', cost: 50, damage: 26, color: '#4ade80', accent: '#fef08a', cooldown: 3.2 },
    ],
  },
  {
    id: 'majid',
    nameAr: '(:',
    nameEn: '(:',
    titleAr: 'المبارز الملكي',
    titleEn: 'Royal Duelist',
    gender: 'boy',
    skinColor: '#edd0bc',
    hairColor: '#3f1d2e',
    hairStyle: 'slicked',
    outfitStyle: 'trench',
    primaryColor: '#881337',
    secondaryColor: '#fff1f2',
    accentColor: '#fbbf24',
    pantsColor: '#1c1917',
    bootColor: '#450a0a',
    hasGloves: false,
    gloveColor: '#9f1239',
    hasScarf: false,
    scarfColor: '#fbbf24',
    hasCape: true,
    capeColor: '#4c0519',
    auraColor: '#fb7185',
    stats: { hp: 102, speed: 8, power: 9, defense: 7 },
    specials: [
      { id: 'majid_fang', keyHint: 'Shift+A', altKey: 'U', nameAr: 'ناب قرمزي', nameEn: 'Crimson Fang', kind: 'boomerang', cost: 16, damage: 15, color: '#f43f5e', accent: '#ffe4e6', cooldown: 1.0 },
      { id: 'majid_vault', keyHint: 'Shift+S', altKey: 'I', nameAr: 'اندفاع النصل', nameEn: 'Vault Strike', kind: 'dash_strike', cost: 25, damage: 23, color: '#be123c', accent: '#fde047', cooldown: 1.5 },
      { id: 'majid_ult', keyHint: 'Shift+D', altKey: 'O', nameAr: 'الخاتمة الكبرى', nameEn: 'Grand Finale', kind: 'beam', cost: 55, damage: 38, color: '#e11d48', accent: '#fde047', cooldown: 3.0 },
    ],
  },
  {
    id: 'nawaf',
    nameAr: '404_not_found',
    nameEn: '404_not_found',
    titleAr: 'عملاق الحمم',
    titleEn: 'Magma Bruiser',
    gender: 'boy',
    skinColor: '#c48a64',
    hairColor: '#7c2d12',
    hairStyle: 'tall_spiky',
    outfitStyle: 'armor_vest',
    primaryColor: '#44403c',
    secondaryColor: '#f97316',
    accentColor: '#fde047',
    pantsColor: '#1c1917',
    bootColor: '#7c2d12',
    hasGloves: true,
    gloveColor: '#ea580c',
    hasScarf: false,
    scarfColor: '#f97316',
    hasCape: false,
    capeColor: '#7c2d12',
    auraColor: '#fb923c',
    stats: { hp: 122, speed: 5, power: 10, defense: 10 },
    specials: [
      { id: 'nawaf_lava', keyHint: 'Shift+A', altKey: 'U', nameAr: 'صخرة حمم', nameEn: 'Lava Boulder', kind: 'projectile', cost: 16, damage: 17, color: '#ea580c', accent: '#fde047', cooldown: 1.1 },
      { id: 'nawaf_quake', keyHint: 'Shift+S', altKey: 'I', nameAr: 'لكمة الزلزال', nameEn: 'Quake Punch', kind: 'shockwave', cost: 26, damage: 24, color: '#dc2626', accent: '#fed7aa', cooldown: 1.7 },
      { id: 'nawaf_ult', keyHint: 'Shift+D', altKey: 'O', nameAr: 'ثوران البركان', nameEn: 'Eruption', kind: 'meteor_rain', cost: 55, damage: 41, color: '#c2410c', accent: '#fef08a', cooldown: 3.1 },
    ],
  },
  {
    id: 'sami',
    nameAr: 'xX_sky_Xx',
    nameEn: 'xX_sky_Xx',
    titleAr: 'طيار السماء',
    titleEn: 'Azure Pilot',
    gender: 'boy',
    skinColor: '#e2b595',
    hairColor: '#451a03',
    hairStyle: 'aviator',
    outfitStyle: 'bomber',
    primaryColor: '#0284c7',
    secondaryColor: '#fef3c7',
    accentColor: '#fbbf24',
    pantsColor: '#334155',
    bootColor: '#78350f',
    hasGloves: true,
    gloveColor: '#92400e',
    hasScarf: true,
    scarfColor: '#f59e0b',
    hasCape: false,
    capeColor: '#0369a1',
    auraColor: '#38bdf8',
    stats: { hp: 100, speed: 9, power: 8, defense: 7 },
    specials: [
      { id: 'sami_rocket', keyHint: 'Shift+A', altKey: 'U', nameAr: 'صاروخ جوي', nameEn: 'Air Rocket', kind: 'projectile', cost: 15, damage: 15, color: '#38bdf8', accent: '#fef08a', cooldown: 0.9 },
      { id: 'sami_jet', keyHint: 'Shift+S', altKey: 'I', nameAr: 'دفع نفاث', nameEn: 'Jet Boost', kind: 'dash_strike', cost: 24, damage: 21, color: '#0ea5e9', accent: '#f8fafc', cooldown: 1.5 },
      { id: 'sami_ult', keyHint: 'Shift+D', altKey: 'O', nameAr: 'قصف مداري', nameEn: 'Orbital Strike', kind: 'meteor_rain', cost: 55, damage: 38, color: '#0284c7', accent: '#fde047', cooldown: 3.0 },
    ],
  },

  // ===================== 10 GIRLS =====================
  {
    id: 'lina',
    nameAr: 'noodles',
    nameEn: 'noodles',
    titleAr: 'مقاتلة الساكورا',
    titleEn: 'Sakura Fighter',
    gender: 'girl',
    skinColor: '#f5d2c0',
    hairColor: '#2a1622',
    hairStyle: 'high_ponytail',
    outfitStyle: 'skirt_kimono',
    primaryColor: '#ec4899',
    secondaryColor: '#fff1f2',
    accentColor: '#fbbf24',
    pantsColor: '#be185d',
    bootColor: '#831843',
    hasGloves: true,
    gloveColor: '#f472b6',
    hasScarf: true,
    scarfColor: '#fbcfe8',
    hasCape: false,
    capeColor: '#db2777',
    auraColor: '#f472b6',
    stats: { hp: 98, speed: 9, power: 8, defense: 7 },
    specials: [
      { id: 'lina_petal', keyHint: 'Shift+A', altKey: 'U', nameAr: 'طلقة البتلات', nameEn: 'Petal Blast', kind: 'triple_shot', cost: 16, damage: 8, color: '#f472b6', accent: '#fff1f2', cooldown: 1.0 },
      { id: 'lina_dash', keyHint: 'Shift+S', altKey: 'I', nameAr: 'اندفاع الشريط', nameEn: 'Ribbon Dash', kind: 'dash_strike', cost: 24, damage: 21, color: '#ec4899', accent: '#fbcfe8', cooldown: 1.4 },
      { id: 'lina_ult', keyHint: 'Shift+D', altKey: 'O', nameAr: 'عاصفة الكرز', nameEn: 'Blossom Storm', kind: 'meteor_rain', cost: 55, damage: 37, color: '#db2777', accent: '#fce7f3', cooldown: 3.0 },
    ],
  },
  {
    id: 'sara',
    nameAr: 'luna_x',
    nameEn: 'luna_x',
    titleAr: 'ساحرة منتصف الليل',
    titleEn: 'Midnight Mage',
    gender: 'girl',
    skinColor: '#f2cfbe',
    hairColor: '#312e81',
    hairStyle: 'witch_hat',
    outfitStyle: 'mage_cloak',
    primaryColor: '#3730a3',
    secondaryColor: '#1e1b4b',
    accentColor: '#fde047',
    pantsColor: '#1e1b4b',
    bootColor: '#0f172a',
    hasGloves: false,
    gloveColor: '#6366f1',
    hasScarf: false,
    scarfColor: '#818cf8',
    hasCape: true,
    capeColor: '#312e81',
    auraColor: '#a78bfa',
    stats: { hp: 92, speed: 8, power: 10, defense: 6 },
    specials: [
      { id: 'sara_star', keyHint: 'Shift+A', altKey: 'U', nameAr: 'نجمة سحرية', nameEn: 'Star Bolt', kind: 'projectile', cost: 15, damage: 16, color: '#a78bfa', accent: '#fef08a', cooldown: 0.9 },
      { id: 'sara_blink', keyHint: 'Shift+S', altKey: 'I', nameAr: 'انتقال نجمي', nameEn: 'Arcane Blink', kind: 'blink_strike', cost: 24, damage: 20, color: '#6366f1', accent: '#e0e7ff', cooldown: 1.5 },
      { id: 'sara_ult', keyHint: 'Shift+D', altKey: 'O', nameAr: 'شعاع المجرة', nameEn: 'Astral Beam', kind: 'beam', cost: 55, damage: 40, color: '#8b5cf6', accent: '#fde047', cooldown: 3.1 },
    ],
  },
  {
    id: 'reem',
    nameAr: 'sun_drop',
    nameEn: 'sun_drop',
    titleAr: 'رامية الشمس',
    titleEn: 'Solar Archer',
    gender: 'girl',
    skinColor: '#e2b294',
    hairColor: '#451a03',
    hairStyle: 'braid',
    outfitStyle: 'desert_tunic',
    primaryColor: '#fffbeb',
    secondaryColor: '#f97316',
    accentColor: '#f59e0b',
    pantsColor: '#9a3412',
    bootColor: '#7c2d12',
    hasGloves: false,
    gloveColor: '#ea580c',
    hasScarf: true,
    scarfColor: '#fb923c',
    hasCape: true,
    capeColor: '#ea580c',
    auraColor: '#fbbf24',
    stats: { hp: 98, speed: 9, power: 8, defense: 7 },
    specials: [
      { id: 'reem_arrow', keyHint: 'Shift+A', altKey: 'U', nameAr: 'سهم الشمس', nameEn: 'Sun Arrow', kind: 'projectile', cost: 14, damage: 15, color: '#fbbf24', accent: '#ffffff', cooldown: 0.85 },
      { id: 'reem_leap', keyHint: 'Shift+S', altKey: 'I', nameAr: 'قفزة الضوء', nameEn: 'Solar Leap', kind: 'boomerang', cost: 22, damage: 19, color: '#f97316', accent: '#fef08a', cooldown: 1.4 },
      { id: 'reem_ult', keyHint: 'Shift+D', altKey: 'O', nameAr: 'مطر الفجر', nameEn: 'Dawn Rain', kind: 'meteor_rain', cost: 55, damage: 38, color: '#f59e0b', accent: '#fef9c3', cooldown: 3.0 },
    ],
  },
  {
    id: 'noor',
    nameAr: 'ice_tea',
    nameEn: 'ice_tea',
    titleAr: 'متزلجة القطب',
    titleEn: 'Arctic Skater',
    gender: 'girl',
    skinColor: '#f6d8ca',
    hairColor: '#e2e8f0',
    hairStyle: 'bob',
    outfitStyle: 'skate_coat',
    primaryColor: '#f8fafc',
    secondaryColor: '#0ea5e9',
    accentColor: '#7dd3fc',
    pantsColor: '#0369a1',
    bootColor: '#e0f2fe',
    hasGloves: true,
    gloveColor: '#bae6fd',
    hasScarf: true,
    scarfColor: '#38bdf8',
    hasCape: false,
    capeColor: '#0284c7',
    auraColor: '#7dd3fc',
    stats: { hp: 96, speed: 10, power: 7, defense: 7 },
    specials: [
      { id: 'noor_lance', keyHint: 'Shift+A', altKey: 'U', nameAr: 'رمح الثلج', nameEn: 'Snow Lance', kind: 'projectile', cost: 15, damage: 14, color: '#7dd3fc', accent: '#ffffff', cooldown: 0.9 },
      { id: 'noor_spin', keyHint: 'Shift+S', altKey: 'I', nameAr: 'انزلاق دوّار', nameEn: 'Spin Glide', kind: 'dash_strike', cost: 24, damage: 21, color: '#0ea5e9', accent: '#e0f2fe', cooldown: 1.4 },
      { id: 'noor_ult', keyHint: 'Shift+D', altKey: 'O', nameAr: 'شفق القطب', nameEn: 'Aurora Freeze', kind: 'shockwave', cost: 55, damage: 36, color: '#38bdf8', accent: '#ecfeff', cooldown: 3.0 },
    ],
  },
  {
    id: 'joud',
    nameAr: 'glitch_01',
    nameEn: 'glitch_01',
    titleAr: 'سايبر بانك',
    titleEn: 'Cyber Punk',
    gender: 'girl',
    skinColor: '#eac0a9',
    hairColor: '#ec4899',
    hairStyle: 'twintails',
    outfitStyle: 'biker_skirt',
    primaryColor: '#18181b',
    secondaryColor: '#e11d48',
    accentColor: '#f43f5e',
    pantsColor: '#881337',
    bootColor: '#09090b',
    hasGloves: false,
    gloveColor: '#f43f5e',
    hasScarf: false,
    scarfColor: '#fb7185',
    hasCape: false,
    capeColor: '#9f1239',
    auraColor: '#fb7185',
    stats: { hp: 96, speed: 9, power: 9, defense: 6 },
    specials: [
      { id: 'joud_disc', keyHint: 'Shift+A', altKey: 'U', nameAr: 'قرص بلازما', nameEn: 'Plasma Disc', kind: 'boomerang', cost: 16, damage: 15, color: '#f43f5e', accent: '#ffe4e6', cooldown: 1.0 },
      { id: 'joud_rush', keyHint: 'Shift+S', altKey: 'I', nameAr: 'اندفاع نيون', nameEn: 'Neon Rush', kind: 'dash_strike', cost: 24, damage: 22, color: '#ec4899', accent: '#a5f3fc', cooldown: 1.4 },
      { id: 'joud_ult', keyHint: 'Shift+D', altKey: 'O', nameAr: 'مدفع خارق', nameEn: 'Hyper Cannon', kind: 'beam', cost: 55, damage: 39, color: '#e11d48', accent: '#22d3ee', cooldown: 3.0 },
    ],
  },
  {
    id: 'mayar',
    nameAr: 'leafy',
    nameEn: 'leafy',
    titleAr: 'حارسة الغابة',
    titleEn: 'Verdant Ranger',
    gender: 'girl',
    skinColor: '#e0b091',
    hairColor: '#5c3a21',
    hairStyle: 'messy_bun',
    outfitStyle: 'ranger_cloak',
    primaryColor: '#15803d',
    secondaryColor: '#fef3c7',
    accentColor: '#a3e635',
    pantsColor: '#3f2e1f',
    bootColor: '#451a03',
    hasGloves: false,
    gloveColor: '#166534',
    hasScarf: false,
    scarfColor: '#4ade80',
    hasCape: true,
    capeColor: '#166534',
    auraColor: '#4ade80',
    stats: { hp: 106, speed: 8, power: 7, defense: 8 },
    specials: [
      { id: 'mayar_leaf', keyHint: 'Shift+A', altKey: 'U', nameAr: 'ورقة مرتدة', nameEn: 'Leaf Boomerang', kind: 'boomerang', cost: 14, damage: 14, color: '#4ade80', accent: '#ecfccb', cooldown: 0.95 },
      { id: 'mayar_heal', keyHint: 'Shift+S', altKey: 'I', nameAr: 'شفاء الطبيعة', nameEn: 'Vine Heal', kind: 'heal_burst', cost: 28, damage: 14, color: '#22c55e', accent: '#fef08a', cooldown: 2.8 },
      { id: 'mayar_ult', keyHint: 'Shift+D', altKey: 'O', nameAr: 'عاصفة الأوراق', nameEn: 'Gale Volley', kind: 'triple_shot', cost: 45, damage: 14, color: '#16a34a', accent: '#bef264', cooldown: 2.4 },
    ],
  },
  {
    id: 'dana',
    nameAr: 'punch_girl',
    nameEn: 'punch_girl',
    titleAr: 'ملاكمة البنفسج',
    titleEn: 'Violet Boxer',
    gender: 'girl',
    skinColor: '#dca584',
    hairColor: '#1e1b4b',
    hairStyle: 'sleek_pony',
    outfitStyle: 'crop_hoodie',
    primaryColor: '#7c3aed',
    secondaryColor: '#f5f3ff',
    accentColor: '#c4b5fd',
    pantsColor: '#1e1b4b',
    bootColor: '#6d28d9',
    hasGloves: true,
    gloveColor: '#a855f7',
    hasScarf: false,
    scarfColor: '#ddd6fe',
    hasCape: false,
    capeColor: '#5b21b6',
    auraColor: '#c084fc',
    stats: { hp: 102, speed: 9, power: 9, defense: 7 },
    specials: [
      { id: 'dana_hook', keyHint: 'Shift+A', altKey: 'U', nameAr: 'ضربة صوتية', nameEn: 'Sonic Hook', kind: 'projectile', cost: 15, damage: 15, color: '#a855f7', accent: '#f3e8ff', cooldown: 0.9 },
      { id: 'dana_jab', keyHint: 'Shift+S', altKey: 'I', nameAr: 'لكمة مزدوجة', nameEn: 'Double Jab', kind: 'dash_strike', cost: 24, damage: 22, color: '#7c3aed', accent: '#ddd6fe', cooldown: 1.4 },
      { id: 'dana_ult', keyHint: 'Shift+D', altKey: 'O', nameAr: 'هجوم البطلة', nameEn: 'Champion Rush', kind: 'shockwave', cost: 55, damage: 38, color: '#9333ea', accent: '#fde047', cooldown: 3.0 },
    ],
  },
  {
    id: 'hala',
    nameAr: 'star_q',
    nameEn: 'star_q',
    titleAr: 'إمبراطورة النار',
    titleEn: 'Coral Empress',
    gender: 'girl',
    skinColor: '#f2ccb7',
    hairColor: '#7f1d1d',
    hairStyle: 'long_crown',
    outfitStyle: 'empress_gown',
    primaryColor: '#be123c',
    secondaryColor: '#fff1f2',
    accentColor: '#fbbf24',
    pantsColor: '#881337',
    bootColor: '#f59e0b',
    hasGloves: false,
    gloveColor: '#f59e0b',
    hasScarf: false,
    scarfColor: '#fbbf24',
    hasCape: true,
    capeColor: '#9f1239',
    auraColor: '#fb923c',
    stats: { hp: 104, speed: 7, power: 10, defense: 8 },
    specials: [
      { id: 'hala_orb', keyHint: 'Shift+A', altKey: 'U', nameAr: 'كرة العنقاء', nameEn: 'Phoenix Orb', kind: 'projectile', cost: 16, damage: 16, color: '#f97316', accent: '#fde047', cooldown: 0.95 },
      { id: 'hala_shield', keyHint: 'Shift+S', altKey: 'I', nameAr: 'درع اللهيب', nameEn: 'Flame Shield', kind: 'shield_pulse', cost: 25, damage: 19, color: '#e11d48', accent: '#fde047', cooldown: 1.8 },
      { id: 'hala_ult', keyHint: 'Shift+D', altKey: 'O', nameAr: 'توهّج الشمس', nameEn: 'Solar Flare', kind: 'beam', cost: 55, damage: 40, color: '#dc2626', accent: '#fef08a', cooldown: 3.1 },
    ],
  },
  {
    id: 'shahad',
    nameAr: 'cloud_9',
    nameEn: 'cloud_9',
    titleAr: 'فارس العاصفة',
    titleEn: 'Storm Valkyrie',
    gender: 'girl',
    skinColor: '#f4d3c2',
    hairColor: '#fde68a',
    hairStyle: 'winged_hair',
    outfitStyle: 'valkyrie',
    primaryColor: '#f8fafc',
    secondaryColor: '#1d4ed8',
    accentColor: '#fbbf24',
    pantsColor: '#1e3a8a',
    bootColor: '#f59e0b',
    hasGloves: false,
    gloveColor: '#3b82f6',
    hasScarf: false,
    scarfColor: '#60a5fa',
    hasCape: true,
    capeColor: '#1d4ed8',
    auraColor: '#60a5fa',
    stats: { hp: 108, speed: 8, power: 9, defense: 8 },
    specials: [
      { id: 'shahad_spear', keyHint: 'Shift+A', altKey: 'U', nameAr: 'رمح البرق', nameEn: 'Lightning Spear', kind: 'projectile', cost: 15, damage: 15, color: '#60a5fa', accent: '#fef08a', cooldown: 0.9 },
      { id: 'shahad_dive', keyHint: 'Shift+S', altKey: 'I', nameAr: 'انقضاض السماء', nameEn: 'Sky Dive', kind: 'blink_strike', cost: 25, damage: 22, color: '#3b82f6', accent: '#e0f2fe', cooldown: 1.5 },
      { id: 'shahad_ult', keyHint: 'Shift+D', altKey: 'O', nameAr: 'نداء العاصفة', nameEn: 'Tempest Call', kind: 'meteor_rain', cost: 55, damage: 39, color: '#2563eb', accent: '#fde047', cooldown: 3.0 },
    ],
  },
  {
    id: 'tala',
    nameAr: 'boba_tea',
    nameEn: 'boba_tea',
    titleAr: 'كيميائية الباستيل',
    titleEn: 'Pastel Alchemist',
    gender: 'girl',
    skinColor: '#f5d5c5',
    hairColor: '#5eead4',
    hairStyle: 'twin_buns_beret',
    outfitStyle: 'alchemist',
    primaryColor: '#10b981',
    secondaryColor: '#fffbeb',
    accentColor: '#fbbf24',
    pantsColor: '#065f46',
    bootColor: '#78350f',
    hasGloves: true,
    gloveColor: '#f8fafc',
    hasScarf: false,
    scarfColor: '#6ee7b7',
    hasCape: false,
    capeColor: '#047857',
    auraColor: '#34d399',
    stats: { hp: 100, speed: 8, power: 8, defense: 8 },
    specials: [
      { id: 'tala_vial', keyHint: 'Shift+A', altKey: 'U', nameAr: 'قارورة التفاعل', nameEn: 'Acid Vial', kind: 'triple_shot', cost: 16, damage: 8, color: '#34d399', accent: '#fef08a', cooldown: 1.0 },
      { id: 'tala_wall', keyHint: 'Shift+S', altKey: 'I', nameAr: 'جدار البلور', nameEn: 'Crystal Wall', kind: 'shield_pulse', cost: 24, damage: 18, color: '#2dd4bf', accent: '#ecfeff', cooldown: 1.7 },
      { id: 'tala_ult', keyHint: 'Shift+D', altKey: 'O', nameAr: 'إكسير النوفا', nameEn: 'Elixir Nova', kind: 'heal_burst', cost: 50, damage: 28, color: '#10b981', accent: '#fde047', cooldown: 3.1 },
    ],
  },
];

export type ArenaId = 'rooftop' | 'sakura' | 'cyber' | 'desert';

export interface ArenaDef {
  id: ArenaId;
  nameAr: string;
  nameEn: string;
  skyTop: string;
  skyBottom: string;
  floorTop: string;
  floorSide: string;
  accent: string;
  particleColor: string;
}

export const ARENA_DEFS: ArenaDef[] = [
  {
    id: 'rooftop',
    nameAr: 'سطح الغروب',
    nameEn: 'Sunset Rooftop',
    skyTop: '#1e1b4b',
    skyBottom: '#fb923c',
    floorTop: '#334155',
    floorSide: '#0f172a',
    accent: '#fbbf24',
    particleColor: '#fde68a',
  },
  {
    id: 'sakura',
    nameAr: 'ساحة الكرز',
    nameEn: 'Cherry Courtyard',
    skyTop: '#4c1d4c',
    skyBottom: '#fbcfe8',
    floorTop: '#57534e',
    floorSide: '#292524',
    accent: '#f472b6',
    particleColor: '#fbcfe8',
  },
  {
    id: 'cyber',
    nameAr: 'جسر النيون',
    nameEn: 'Neon Bridge',
    skyTop: '#020617',
    skyBottom: '#0f172a',
    floorTop: '#1e293b',
    floorSide: '#020617',
    accent: '#22d3ee',
    particleColor: '#67e8f9',
  },
  {
    id: 'desert',
    nameAr: 'قلعة الصحراء',
    nameEn: 'Desert Citadel',
    skyTop: '#7c2d12',
    skyBottom: '#fde68a',
    floorTop: '#b45309',
    floorSide: '#78350f',
    accent: '#f59e0b',
    particleColor: '#fef3c7',
  },
];

let fAudio: AudioContext | null = null;
function getFighterCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!fAudio) fAudio = new Ctx();
  if (fAudio.state === 'suspended') fAudio.resume().catch(() => {});
  return fAudio;
}

export function playFighterSound(
  kind: 'hit' | 'heavy' | 'block' | 'shoot' | 'dash' | 'beam' | 'heal' | 'ko' | 'win'
): void {
  const ctx = getFighterCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);

  switch (kind) {
    case 'hit':
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.exponentialRampToValueAtTime(65, now + 0.08);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.start(now);
      osc.stop(now + 0.1);
      break;
    case 'heavy':
      osc.type = 'square';
      osc.frequency.setValueAtTime(170, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.16);
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      osc.start(now);
      osc.stop(now + 0.18);
      break;
    case 'block':
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.07);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.start(now);
      osc.stop(now + 0.09);
      break;
    case 'shoot':
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(190, now + 0.14);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.16);
      break;
    case 'dash':
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.12);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.start(now);
      osc.stop(now + 0.15);
      break;
    case 'beam':
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.38);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc.start(now);
      osc.stop(now + 0.42);
      break;
    case 'heal':
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.25);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.start(now);
      osc.stop(now + 0.3);
      break;
    case 'ko':
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(35, now + 0.55);
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      osc.start(now);
      osc.stop(now + 0.62);
      break;
    case 'win':
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(554, now + 0.12);
      osc.frequency.setValueAtTime(659, now + 0.24);
      osc.frequency.setValueAtTime(880, now + 0.36);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
      osc.start(now);
      osc.stop(now + 0.68);
      break;
  }
}
