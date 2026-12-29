export type DraftPosition = 'GK' | 'CB' | 'LB' | 'RB' | 'CM' | 'CAM' | 'LW' | 'RW' | 'ST';
export type DraftPlayerPosition = DraftPosition | 'ALL';

export function matchesSlotPosition(playerPos: DraftPlayerPosition, slotPos: DraftPosition): boolean {
  return playerPos === 'ALL' || playerPos === slotPos;
}

export type DraftVarietyMode = 'standard' | 'wild' | 'legends' | 'balanced';

export type DraftCardTier = 'mythic' | 'blue' | 'legend' | 'special' | 'gold' | 'silver' | 'bronze';

export interface DraftPlayer {
  id: string;
  name: string;
  rating: number;
  position: DraftPlayerPosition;
  isCustom?: boolean;
  group?: 'custom' | 'english' | 'real' | 'weird';
}

export interface FormationSlot {
  id: string;
  label: DraftPosition;
  x: number; // % from left (0–100)
  y: number; // % from top (0–100, GK near 88)
}

export interface FormationDef {
  id: string;
  name: string;
  nameAr: string;
  slots: FormationSlot[];
}

export interface VarietyModeDef {
  id: DraftVarietyMode;
  labelEn: string;
  labelAr: string;
  descEn: string;
  descAr: string;
  /** Minimum OVR required in pool */
  minRating: number;
  /** Steepness of inverse exponential penalty for high ratings (higher = rarer high OVRs) */
  steepness: number;
  /** Chance a candidate slot picks a wildcard off-position player */
  wildcardChance: number;
}

export const DRAFT_STORAGE_KEY = 'saha_alasila_football_draft_best_v1';

export const VARIETY_MODES: VarietyModeDef[] = [
  {
    id: 'standard',
    labelEn: 'Realistic Odds',
    labelAr: 'نسب واقعية',
    descEn: 'Higher OVR = much lower % chance to appear',
    descAr: 'كل ما زاد التقييم قلّت نسبة الظهور بشكل كبير',
    minRating: 0,
    steepness: 0.088,
    wildcardChance: 0.16,
  },
  {
    id: 'wild',
    labelEn: 'Wild Boost',
    labelAr: 'تشكيلة نارية',
    descEn: 'Boosts rare stars slightly, 99s stay ultra rare',
    descAr: 'فرصة أعلى قليلاً للنجوم مع بقاء الـ99 نادراً جداً',
    minRating: 0,
    steepness: 0.052,
    wildcardChance: 0.28,
  },
  {
    id: 'legends',
    labelEn: 'Elite 85+',
    labelAr: 'نخبة +85 فقط',
    descEn: 'Only 85+ players in pool, 99s remain rarest',
    descAr: 'لاعبون 85 فأعلى فقط، وأصحاب 99 الأندر',
    minRating: 85,
    steepness: 0.105,
    wildcardChance: 0.22,
  },
  {
    id: 'balanced',
    labelEn: 'Open Variety',
    labelAr: 'تنوع متوازن',
    descEn: 'Softer curve so you see more of all 431 players',
    descAr: 'توزيع أخف لتجربة أكبر عدد من الـ431 لاعباً',
    minRating: 0,
    steepness: 0.025,
    wildcardChance: 0.35,
  },
];

export const FORMATIONS: FormationDef[] = [
  {
    id: '4-3-3-att',
    name: '4-3-3 Attack',
    nameAr: '4-3-3 هجومي',
    slots: [
      { id: 'gk', label: 'GK', x: 50, y: 87 },
      { id: 'lb', label: 'LB', x: 16, y: 69 },
      { id: 'cb1', label: 'CB', x: 38, y: 73 },
      { id: 'cb2', label: 'CB', x: 62, y: 73 },
      { id: 'rb', label: 'RB', x: 84, y: 69 },
      { id: 'cm1', label: 'CM', x: 28, y: 49 },
      { id: 'cam', label: 'CAM', x: 50, y: 37 },
      { id: 'cm2', label: 'CM', x: 72, y: 49 },
      { id: 'lw', label: 'LW', x: 19, y: 20 },
      { id: 'st', label: 'ST', x: 50, y: 13 },
      { id: 'rw', label: 'RW', x: 81, y: 20 },
    ],
  },
  {
    id: '4-2-3-1',
    name: '4-2-3-1',
    nameAr: '4-2-3-1',
    slots: [
      { id: 'gk', label: 'GK', x: 50, y: 87 },
      { id: 'lb', label: 'LB', x: 15, y: 69 },
      { id: 'cb1', label: 'CB', x: 38, y: 73 },
      { id: 'cb2', label: 'CB', x: 62, y: 73 },
      { id: 'rb', label: 'RB', x: 85, y: 69 },
      { id: 'cm1', label: 'CM', x: 34, y: 54 },
      { id: 'cm2', label: 'CM', x: 66, y: 54 },
      { id: 'lw', label: 'LW', x: 19, y: 33 },
      { id: 'cam', label: 'CAM', x: 50, y: 33 },
      { id: 'rw', label: 'RW', x: 81, y: 33 },
      { id: 'st', label: 'ST', x: 50, y: 13 },
    ],
  },
  {
    id: '4-4-2',
    name: '4-4-2 Classic',
    nameAr: '4-4-2 كلاسيك',
    slots: [
      { id: 'gk', label: 'GK', x: 50, y: 87 },
      { id: 'lb', label: 'LB', x: 15, y: 69 },
      { id: 'cb1', label: 'CB', x: 38, y: 73 },
      { id: 'cb2', label: 'CB', x: 62, y: 73 },
      { id: 'rb', label: 'RB', x: 85, y: 69 },
      { id: 'lw', label: 'LW', x: 16, y: 43 },
      { id: 'cm1', label: 'CM', x: 38, y: 47 },
      { id: 'cm2', label: 'CM', x: 62, y: 47 },
      { id: 'rw', label: 'RW', x: 84, y: 43 },
      { id: 'st1', label: 'ST', x: 35, y: 17 },
      { id: 'st2', label: 'ST', x: 65, y: 17 },
    ],
  },
  {
    id: '3-4-3',
    name: '3-4-3 Wide',
    nameAr: '3-4-3 هجومي',
    slots: [
      { id: 'gk', label: 'GK', x: 50, y: 87 },
      { id: 'cb1', label: 'CB', x: 25, y: 71 },
      { id: 'cb2', label: 'CB', x: 50, y: 73 },
      { id: 'cb3', label: 'CB', x: 75, y: 71 },
      { id: 'lb', label: 'LB', x: 14, y: 47 },
      { id: 'cm1', label: 'CM', x: 38, y: 49 },
      { id: 'cm2', label: 'CM', x: 62, y: 49 },
      { id: 'rb', label: 'RB', x: 86, y: 47 },
      { id: 'lw', label: 'LW', x: 20, y: 20 },
      { id: 'st', label: 'ST', x: 50, y: 13 },
      { id: 'rw', label: 'RW', x: 80, y: 20 },
    ],
  },
  {
    id: '4-1-2-1-2',
    name: '4-1-2-1-2 Diamond',
    nameAr: '4-1-2-1-2 الماسية',
    slots: [
      { id: 'gk', label: 'GK', x: 50, y: 87 },
      { id: 'lb', label: 'LB', x: 15, y: 69 },
      { id: 'cb1', label: 'CB', x: 38, y: 73 },
      { id: 'cb2', label: 'CB', x: 62, y: 73 },
      { id: 'rb', label: 'RB', x: 85, y: 69 },
      { id: 'cm1', label: 'CM', x: 26, y: 49 },
      { id: 'cm2', label: 'CM', x: 74, y: 49 },
      { id: 'cam1', label: 'CAM', x: 50, y: 34 },
      { id: 'cam2', label: 'CAM', x: 50, y: 55 },
      { id: 'st1', label: 'ST', x: 34, y: 15 },
      { id: 'st2', label: 'ST', x: 66, y: 15 },
    ],
  },
];

/**
 * Total Roster = 431 Unique Players:
 *  - 29 user-requested core players (ONLY original entries use "jr")
 *  - 152 real international / classic football stars (NO "jr")
 *  - 180 English / club players (NO "jr")
 *  - 70 weird / gaming English names (NO "jr")
 */
const BASE_DRAFT_PLAYERS: DraftPlayer[] = [
  // ── 1) User-Requested Core Roster (29 Entries — ONLY original entries use "jr") ──
  { id: 'u-m-azzah', name: 'm.azzah jr', rating: 99, position: 'ST', isCustom: true, group: 'custom' },
  { id: 'u-a-jazi', name: 'a.jazi jr', rating: 99, position: 'CM', isCustom: true, group: 'custom' },
  { id: 'u-b-motiry', name: 'b.motiry jr', rating: 99, position: 'CAM', isCustom: true, group: 'custom' },
  { id: 'u-ronaldih', name: 'ronaldih', rating: 98, position: 'LW', isCustom: true, group: 'custom' },
  { id: 'u-st-guy', name: 'st guy', rating: 98, position: 'ST', isCustom: true, group: 'custom' },
  { id: 'u-creeper', name: 'creeper', rating: 98, position: 'LB', isCustom: true, group: 'custom' },
  { id: 'u-blocka3', name: 'blocka3', rating: 98, position: 'CB', isCustom: true, group: 'custom' },
  { id: 'u-venom', name: 'venom', rating: 97, position: 'CB', isCustom: true, group: 'custom' },
  { id: 'u-all', name: 'all_', rating: 98, position: 'ALL', isCustom: true, group: 'custom' },
  { id: 'u-adel', name: 'adel jr', rating: 97, position: 'GK', isCustom: true, group: 'custom' },
  { id: 'u-cr7', name: 'CR7', rating: 97, position: 'LW', isCustom: true, group: 'custom' },
  { id: 'u-ssl-in-rl', name: 'ssl in rl', rating: 97, position: 'RW', isCustom: true, group: 'custom' },
  { id: 'u-3lawy-999', name: '3lawy_999', rating: 97, position: 'RB', isCustom: true, group: 'custom' },
  { id: 'u-fessi', name: 'fessi', rating: 97, position: 'CAM', isCustom: true, group: 'custom' },
  { id: 'u-enderman', name: 'enderman', rating: 97, position: 'CM', isCustom: true, group: 'custom' },
  { id: 'u-bluey', name: 'bluey jr', rating: 96, position: 'CB', isCustom: true, group: 'custom' },
  { id: 'u-m-hesham', name: 'm.hesham jr', rating: 96, position: 'CM', isCustom: true, group: 'custom' },
  { id: 'u-a-ayed-95', name: 'a.ayed', rating: 95, position: 'CAM', isCustom: true, group: 'custom' },
  { id: 'u-sami', name: 'sami jr', rating: 94, position: 'LW', isCustom: true, group: 'custom' },
  { id: 'u-rayan', name: 'rayan jr', rating: 93, position: 'RB', isCustom: true, group: 'custom' },
  { id: 'u-a-sufuiny', name: 'a.sufuiny jr', rating: 92, position: 'ST', isCustom: true, group: 'custom' },
  { id: 'u-roaf', name: 'roaf jr', rating: 91, position: 'CM', isCustom: true, group: 'custom' },
  { id: 'u-a-ayed-90', name: 'a.ayed', rating: 90, position: 'CM', isCustom: true, group: 'custom' },
  { id: 'u-yass-ar', name: 'yass-ar jr', rating: 89, position: 'CB', isCustom: true, group: 'custom' },
  { id: 'u-oqla', name: 'oqla jr', rating: 88, position: 'GK', isCustom: true, group: 'custom' },
  { id: 'u-a-hassan', name: 'a.hassan', rating: 87, position: 'LW', isCustom: true, group: 'custom' },
  { id: 'u-n-nasser', name: 'n.nasser', rating: 85, position: 'RW', isCustom: true, group: 'custom' },
  { id: 'u-i-weal', name: 'i.weal jr', rating: 79, position: 'CAM', isCustom: true, group: 'custom' },
  { id: 'u-n-fahd', name: 'n.fahd jr', rating: 74, position: 'LB', isCustom: true, group: 'custom' },
  { id: 'u-steve', name: 'steve jr', rating: 70, position: 'LB', isCustom: true, group: 'custom' },
  { id: 'u-mohab', name: 'mohab jr', rating: 66, position: 'RB', isCustom: true, group: 'custom' },

  // ── 2) 52 English Players (NO Arabic names, NO "jr") ──
  // GK (5)
  { id: 'en-gk-1', name: 'Jack Carter', rating: 84, position: 'GK', group: 'english' },
  { id: 'en-gk-2', name: 'Oliver Grant', rating: 79, position: 'GK', group: 'english' },
  { id: 'en-gk-3', name: 'Ethan Wells', rating: 75, position: 'GK', group: 'english' },
  { id: 'en-gk-4', name: 'Mason Price', rating: 70, position: 'GK', group: 'english' },
  { id: 'en-gk-5', name: 'Noah Bennett', rating: 63, position: 'GK', group: 'english' },
  // CB (7)
  { id: 'en-cb-1', name: 'Liam Dawson', rating: 85, position: 'CB', group: 'english' },
  { id: 'en-cb-2', name: 'Harry Fletcher', rating: 82, position: 'CB', group: 'english' },
  { id: 'en-cb-3', name: 'Ryan Mitchell', rating: 78, position: 'CB', group: 'english' },
  { id: 'en-cb-4', name: 'Callum Reid', rating: 74, position: 'CB', group: 'english' },
  { id: 'en-cb-5', name: 'George Turner', rating: 71, position: 'CB', group: 'english' },
  { id: 'en-cb-6', name: 'Ben Harrison', rating: 67, position: 'CB', group: 'english' },
  { id: 'en-cb-7', name: 'Dan Cooper', rating: 62, position: 'CB', group: 'english' },
  // LB (5)
  { id: 'en-lb-1', name: 'Tyler Morgan', rating: 81, position: 'LB', group: 'english' },
  { id: 'en-lb-2', name: 'Jake Hughes', rating: 77, position: 'LB', group: 'english' },
  { id: 'en-lb-3', name: 'Sam Walker', rating: 73, position: 'LB', group: 'english' },
  { id: 'en-lb-4', name: 'Owen Bailey', rating: 69, position: 'LB', group: 'english' },
  { id: 'en-lb-5', name: 'Charlie Wood', rating: 64, position: 'LB', group: 'english' },
  // RB (5)
  { id: 'en-rb-1', name: 'Max Edwards', rating: 83, position: 'RB', group: 'english' },
  { id: 'en-rb-2', name: 'Leo Collins', rating: 78, position: 'RB', group: 'english' },
  { id: 'en-rb-3', name: 'Dylan Ward', rating: 74, position: 'RB', group: 'english' },
  { id: 'en-rb-4', name: 'Toby Morris', rating: 68, position: 'RB', group: 'english' },
  { id: 'en-rb-5', name: 'Billy Cox', rating: 61, position: 'RB', group: 'english' },
  // CM (7)
  { id: 'en-cm-1', name: 'Adam Brooks', rating: 84, position: 'CM', group: 'english' },
  { id: 'en-cm-2', name: 'Luke Palmer', rating: 80, position: 'CM', group: 'english' },
  { id: 'en-cm-3', name: 'Jamie Fisher', rating: 76, position: 'CM', group: 'english' },
  { id: 'en-cm-4', name: 'Nathan Ellis', rating: 73, position: 'CM', group: 'english' },
  { id: 'en-cm-5', name: 'Scott Gibson', rating: 69, position: 'CM', group: 'english' },
  { id: 'en-cm-6', name: 'Joe Parker', rating: 66, position: 'CM', group: 'english' },
  { id: 'en-cm-7', name: 'Matt Shaw', rating: 62, position: 'CM', group: 'english' },
  // CAM (6)
  { id: 'en-cam-1', name: 'Alfie Clarke', rating: 83, position: 'CAM', group: 'english' },
  { id: 'en-cam-2', name: 'Josh Evans', rating: 78, position: 'CAM', group: 'english' },
  { id: 'en-cam-3', name: 'Harvey Dixon', rating: 74, position: 'CAM', group: 'english' },
  { id: 'en-cam-4', name: 'Lewis Hunt', rating: 71, position: 'CAM', group: 'english' },
  { id: 'en-cam-5', name: 'Kieran Mason', rating: 67, position: 'CAM', group: 'english' },
  { id: 'en-cam-6', name: 'Connor Webb', rating: 64, position: 'CAM', group: 'english' },
  // LW (5)
  { id: 'en-lw-1', name: 'Archie Knight', rating: 81, position: 'LW', group: 'english' },
  { id: 'en-lw-2', name: 'Logan Foster', rating: 76, position: 'LW', group: 'english' },
  { id: 'en-lw-3', name: 'Theo Saunders', rating: 72, position: 'LW', group: 'english' },
  { id: 'en-lw-4', name: 'Reece Barnes', rating: 68, position: 'LW', group: 'english' },
  { id: 'en-lw-5', name: 'Zac Powell', rating: 63, position: 'LW', group: 'english' },
  // RW (5)
  { id: 'en-rw-1', name: 'Finley Hayes', rating: 82, position: 'RW', group: 'english' },
  { id: 'en-rw-2', name: 'Caleb Ford', rating: 77, position: 'RW', group: 'english' },
  { id: 'en-rw-3', name: 'Isaac Ross', rating: 73, position: 'RW', group: 'english' },
  { id: 'en-rw-4', name: 'Bradley Kelly', rating: 69, position: 'RW', group: 'english' },
  { id: 'en-rw-5', name: 'Aaron Chapman', rating: 64, position: 'RW', group: 'english' },
  // ST (7)
  { id: 'en-st-1', name: 'Cole Richardson', rating: 84, position: 'ST', group: 'english' },
  { id: 'en-st-2', name: 'Rhys Bennett', rating: 80, position: 'ST', group: 'english' },
  { id: 'en-st-3', name: 'Jordan Watts', rating: 76, position: 'ST', group: 'english' },
  { id: 'en-st-4', name: 'Callum Booth', rating: 72, position: 'ST', group: 'english' },
  { id: 'en-st-5', name: 'Dean Harper', rating: 68, position: 'ST', group: 'english' },
  { id: 'en-st-6', name: 'Tom Griffin', rating: 65, position: 'ST', group: 'english' },
  { id: 'en-st-7', name: 'Jayden Holmes', rating: 61, position: 'ST', group: 'english' },

  // ── 3) 80 Real Football Players (English spelling, NO "jr") ──
  // GK (8)
  { id: 'rf-gk-1', name: 'Thibaut Courtois', rating: 90, position: 'GK', group: 'real' },
  { id: 'rf-gk-2', name: 'Alisson Becker', rating: 89, position: 'GK', group: 'real' },
  { id: 'rf-gk-3', name: 'Gianluigi Donnarumma', rating: 89, position: 'GK', group: 'real' },
  { id: 'rf-gk-4', name: 'Marc-Andre ter Stegen', rating: 88, position: 'GK', group: 'real' },
  { id: 'rf-gk-5', name: 'Jan Oblak', rating: 88, position: 'GK', group: 'real' },
  { id: 'rf-gk-6', name: 'Ederson', rating: 87, position: 'GK', group: 'real' },
  { id: 'rf-gk-7', name: 'Emiliano Martinez', rating: 87, position: 'GK', group: 'real' },
  { id: 'rf-gk-8', name: 'Manuel Neuer', rating: 86, position: 'GK', group: 'real' },
  // CB (11)
  { id: 'rf-cb-1', name: 'Virgil van Dijk', rating: 90, position: 'CB', group: 'real' },
  { id: 'rf-cb-2', name: 'Ruben Dias', rating: 88, position: 'CB', group: 'real' },
  { id: 'rf-cb-3', name: 'William Saliba', rating: 88, position: 'CB', group: 'real' },
  { id: 'rf-cb-4', name: 'Antonio Rudiger', rating: 88, position: 'CB', group: 'real' },
  { id: 'rf-cb-5', name: 'Gabriel Magalhaes', rating: 87, position: 'CB', group: 'real' },
  { id: 'rf-cb-6', name: 'Alessandro Bastoni', rating: 87, position: 'CB', group: 'real' },
  { id: 'rf-cb-7', name: 'Marquinhos', rating: 86, position: 'CB', group: 'real' },
  { id: 'rf-cb-8', name: 'Ronald Araujo', rating: 85, position: 'CB', group: 'real' },
  { id: 'rf-cb-9', name: 'Eder Militao', rating: 85, position: 'CB', group: 'real' },
  { id: 'rf-cb-10', name: 'Sergio Ramos', rating: 84, position: 'CB', group: 'real' },
  { id: 'rf-cb-11', name: 'John Stones', rating: 84, position: 'CB', group: 'real' },
  // LB (7)
  { id: 'rf-lb-1', name: 'Theo Hernandez', rating: 87, position: 'LB', group: 'real' },
  { id: 'rf-lb-2', name: 'Alphonso Davies', rating: 85, position: 'LB', group: 'real' },
  { id: 'rf-lb-3', name: 'Joao Cancelo', rating: 85, position: 'LB', group: 'real' },
  { id: 'rf-lb-4', name: 'Alejandro Grimaldo', rating: 86, position: 'LB', group: 'real' },
  { id: 'rf-lb-5', name: 'Andy Robertson', rating: 84, position: 'LB', group: 'real' },
  { id: 'rf-lb-6', name: 'Nuno Mendes', rating: 84, position: 'LB', group: 'real' },
  { id: 'rf-lb-7', name: 'Luke Shaw', rating: 82, position: 'LB', group: 'real' },
  // RB (7)
  { id: 'rf-rb-1', name: 'Trent Alexander-Arnold', rating: 87, position: 'RB', group: 'real' },
  { id: 'rf-rb-2', name: 'Achraf Hakimi', rating: 86, position: 'RB', group: 'real' },
  { id: 'rf-rb-3', name: 'Dani Carvajal', rating: 86, position: 'RB', group: 'real' },
  { id: 'rf-rb-4', name: 'Jules Kounde', rating: 85, position: 'RB', group: 'real' },
  { id: 'rf-rb-5', name: 'Kyle Walker', rating: 84, position: 'RB', group: 'real' },
  { id: 'rf-rb-6', name: 'Jeremie Frimpong', rating: 84, position: 'RB', group: 'real' },
  { id: 'rf-rb-7', name: 'Reece James', rating: 83, position: 'RB', group: 'real' },
  // CM (11)
  { id: 'rf-cm-1', name: 'Rodri', rating: 91, position: 'CM', group: 'real' },
  { id: 'rf-cm-2', name: 'Federico Valverde', rating: 89, position: 'CM', group: 'real' },
  { id: 'rf-cm-3', name: 'Pedri', rating: 87, position: 'CM', group: 'real' },
  { id: 'rf-cm-4', name: 'Declan Rice', rating: 87, position: 'CM', group: 'real' },
  { id: 'rf-cm-5', name: 'Luka Modric', rating: 86, position: 'CM', group: 'real' },
  { id: 'rf-cm-6', name: 'Frenkie de Jong', rating: 86, position: 'CM', group: 'real' },
  { id: 'rf-cm-7', name: 'Joshua Kimmich', rating: 86, position: 'CM', group: 'real' },
  { id: 'rf-cm-8', name: 'Nicolo Barella', rating: 86, position: 'CM', group: 'real' },
  { id: 'rf-cm-9', name: 'Vitinha', rating: 85, position: 'CM', group: 'real' },
  { id: 'rf-cm-10', name: 'Toni Kroos', rating: 88, position: 'CM', group: 'real' },
  { id: 'rf-cm-11', name: 'Eduardo Camavinga', rating: 84, position: 'CM', group: 'real' },
  // CAM (9)
  { id: 'rf-cam-1', name: 'Jude Bellingham', rating: 91, position: 'CAM', group: 'real' },
  { id: 'rf-cam-2', name: 'Kevin De Bruyne', rating: 90, position: 'CAM', group: 'real' },
  { id: 'rf-cam-3', name: 'Jamal Musiala', rating: 88, position: 'CAM', group: 'real' },
  { id: 'rf-cam-4', name: 'Florian Wirtz', rating: 88, position: 'CAM', group: 'real' },
  { id: 'rf-cam-5', name: 'Martin Odegaard', rating: 88, position: 'CAM', group: 'real' },
  { id: 'rf-cam-6', name: 'Bruno Fernandes', rating: 87, position: 'CAM', group: 'real' },
  { id: 'rf-cam-7', name: 'Cole Palmer', rating: 86, position: 'CAM', group: 'real' },
  { id: 'rf-cam-8', name: 'Bernardo Silva', rating: 87, position: 'CAM', group: 'real' },
  { id: 'rf-cam-9', name: 'Dani Olmo', rating: 85, position: 'CAM', group: 'real' },
  // LW (8)
  { id: 'rf-lw-1', name: 'Vinicius', rating: 91, position: 'LW', group: 'real' },
  { id: 'rf-lw-2', name: 'Rafael Leao', rating: 86, position: 'LW', group: 'real' },
  { id: 'rf-lw-3', name: 'Son Heung-min', rating: 86, position: 'LW', group: 'real' },
  { id: 'rf-lw-4', name: 'Khvicha Kvaratskhelia', rating: 86, position: 'LW', group: 'real' },
  { id: 'rf-lw-5', name: 'Nico Williams', rating: 85, position: 'LW', group: 'real' },
  { id: 'rf-lw-6', name: 'Luis Diaz', rating: 85, position: 'LW', group: 'real' },
  { id: 'rf-lw-7', name: 'Neymar', rating: 87, position: 'LW', group: 'real' },
  { id: 'rf-lw-8', name: 'Marcus Rashford', rating: 83, position: 'LW', group: 'real' },
  // RW (8)
  { id: 'rf-rw-1', name: 'Lionel Messi', rating: 92, position: 'RW', group: 'real' },
  { id: 'rf-rw-2', name: 'Mohamed Salah', rating: 90, position: 'RW', group: 'real' },
  { id: 'rf-rw-3', name: 'Bukayo Saka', rating: 88, position: 'RW', group: 'real' },
  { id: 'rf-rw-4', name: 'Lamine Yamal', rating: 87, position: 'RW', group: 'real' },
  { id: 'rf-rw-5', name: 'Phil Foden', rating: 87, position: 'RW', group: 'real' },
  { id: 'rf-rw-6', name: 'Rodrygo', rating: 86, position: 'RW', group: 'real' },
  { id: 'rf-rw-7', name: 'Ousmane Dembele', rating: 86, position: 'RW', group: 'real' },
  { id: 'rf-rw-8', name: 'Riyad Mahrez', rating: 84, position: 'RW', group: 'real' },
  // ST (11)
  { id: 'rf-st-1', name: 'Kylian Mbappe', rating: 92, position: 'ST', group: 'real' },
  { id: 'rf-st-2', name: 'Erling Haaland', rating: 91, position: 'ST', group: 'real' },
  { id: 'rf-st-3', name: 'Harry Kane', rating: 90, position: 'ST', group: 'real' },
  { id: 'rf-st-4', name: 'Lautaro Martinez', rating: 89, position: 'ST', group: 'real' },
  { id: 'rf-st-5', name: 'Robert Lewandowski', rating: 88, position: 'ST', group: 'real' },
  { id: 'rf-st-6', name: 'Cristiano Ronaldo', rating: 88, position: 'ST', group: 'real' },
  { id: 'rf-st-7', name: 'Antoine Griezmann', rating: 87, position: 'ST', group: 'real' },
  { id: 'rf-st-8', name: 'Victor Osimhen', rating: 87, position: 'ST', group: 'real' },
  { id: 'rf-st-9', name: 'Alexander Isak', rating: 86, position: 'ST', group: 'real' },
  { id: 'rf-st-10', name: 'Karim Benzema', rating: 86, position: 'ST', group: 'real' },
  { id: 'rf-st-11', name: 'Julian Alvarez', rating: 85, position: 'ST', group: 'real' },

  // ── 4) 20 Weird Funny English Names (NO "jr") ──
  { id: 'wd-1', name: 'Sir Bouncesalot', rating: 76, position: 'GK', group: 'weird' },
  { id: 'wd-2', name: 'Butterfingers Bob', rating: 64, position: 'GK', group: 'weird' },
  { id: 'wd-3', name: 'Concrete Kevin', rating: 80, position: 'CB', group: 'weird' },
  { id: 'wd-4', name: 'Brick Wall Barry', rating: 73, position: 'CB', group: 'weird' },
  { id: 'wd-5', name: 'Elbows McGraw', rating: 69, position: 'CB', group: 'weird' },
  { id: 'wd-6', name: 'Slippery Pete', rating: 71, position: 'LB', group: 'weird' },
  { id: 'wd-7', name: 'Socks McGee', rating: 65, position: 'LB', group: 'weird' },
  { id: 'wd-8', name: 'Turbo Noodle', rating: 75, position: 'RB', group: 'weird' },
  { id: 'wd-9', name: 'Mr. Slide Tackle', rating: 68, position: 'RB', group: 'weird' },
  { id: 'wd-10', name: 'Cheese Wheel', rating: 74, position: 'CM', group: 'weird' },
  { id: 'wd-11', name: 'Professor Offside', rating: 67, position: 'CM', group: 'weird' },
  { id: 'wd-12', name: 'Biscuit Bandit', rating: 78, position: 'CAM', group: 'weird' },
  { id: 'wd-13', name: 'Toast Malone', rating: 72, position: 'CAM', group: 'weird' },
  { id: 'wd-14', name: 'Waffle King', rating: 79, position: 'LW', group: 'weird' },
  { id: 'wd-15', name: 'Noodle Legs', rating: 63, position: 'LW', group: 'weird' },
  { id: 'wd-16', name: 'Crisp Merchant', rating: 76, position: 'RW', group: 'weird' },
  { id: 'wd-17', name: 'Disco Winger', rating: 70, position: 'RW', group: 'weird' },
  { id: 'wd-18', name: 'Captain Potato', rating: 77, position: 'ST', group: 'weird' },
  { id: 'wd-19', name: 'Big Loaf', rating: 66, position: 'ST', group: 'weird' },
  { id: 'wd-20', name: 'Thunder Belly', rating: 62, position: 'ST', group: 'weird' },
];

// ── 5) Extra 250 Unique Players (100 + 150 Expansion — NO Arabic names, NO "jr") ──
const EXTRA_REAL_SPECS: Array<[string, number, DraftPosition]> = [
  // Legends & International Stars (100)
  ['Zinedine Zidane', 94, 'CAM'], ['Ronaldinho', 94, 'LW'], ['Pele', 95, 'ST'], ['Diego Maradona', 95, 'CAM'],
  ['Ronaldo Nazario', 94, 'ST'], ['Johan Cruyff', 93, 'CAM'], ['Paolo Maldini', 94, 'CB'], ['Roberto Carlos', 91, 'LB'],
  ['Cafu', 91, 'RB'], ['Iker Casillas', 91, 'GK'], ['Lev Yashin', 93, 'GK'], ['Gianluigi Buffon', 92, 'GK'],
  ['Xavi Hernandez', 92, 'CM'], ['Andres Iniesta', 92, 'CM'], ['Andrea Pirlo', 90, 'CM'], ['Steven Gerrard', 89, 'CM'],
  ['Frank Lampard', 89, 'CM'], ['Paul Scholes', 88, 'CM'], ['David Beckham', 88, 'RW'], ['Thierry Henry', 93, 'ST'],
  ['Didier Drogba', 89, 'ST'], ['Samuel Etoo', 90, 'ST'], ['Kaka', 91, 'CAM'], ['Luis Figo', 90, 'RW'],
  ['Wayne Rooney', 89, 'ST'], ['Gareth Bale', 89, 'RW'], ['Eden Hazard', 89, 'LW'], ['Zlatan Ibrahimovic', 90, 'ST'],
  ['Sergio Aguero', 89, 'ST'], ['Carlos Tevez', 87, 'ST'], ['Arjen Robben', 89, 'RW'], ['Franck Ribery', 89, 'LW'],
  ['Wesley Sneijder', 87, 'CAM'], ['Bastian Schweinsteiger', 88, 'CM'], ['Philipp Lahm', 90, 'RB'], ['Carles Puyol', 90, 'CB'],
  ['Fabio Cannavaro', 91, 'CB'], ['Alessandro Nesta', 91, 'CB'], ['Rio Ferdinand', 89, 'CB'], ['Nemanja Vidic', 89, 'CB'],
  ['John Terry', 89, 'CB'], ['Ashley Cole', 88, 'LB'], ['Marcelo', 89, 'LB'], ['Dani Alves', 89, 'RB'],
  ['Petr Cech', 89, 'GK'], ['Edwin van der Sar', 89, 'GK'], ['Oliver Kahn', 90, 'GK'], ['Dida', 87, 'GK'],
  ['Declan Gallagher', 81, 'CB'], ['Bruno Guimaraes', 86, 'CM'], ['Alexis Mac Allister', 85, 'CM'], ['Enzo Fernandez', 83, 'CM'],
  ['Moises Caicedo', 83, 'CM'], ['Martinelli', 84, 'LW'], ['Ollie Watkins', 84, 'ST'], ['Dominik Szoboszlai', 84, 'CAM'],
  ['Diogo Jota', 84, 'ST'], ['Cody Gakpo', 83, 'LW'], ['Darwin Nunez', 83, 'ST'], ['Kai Havertz', 83, 'CAM'],
  ['Leandro Trossard', 83, 'LW'], ['Ben White', 83, 'RB'], ['Jurrien Timber', 82, 'RB'], ['Pau Cubarsi', 82, 'CB'],
  ['Gavi', 84, 'CM'], ['Fermin Lopez', 81, 'CAM'], ['Raphinha', 86, 'RW'], ['Jules Alvarez', 82, 'CM'],
  ['Pedro Porro', 83, 'RB'], ['Cristian Romero', 85, 'CB'], ['Micky van de Ven', 83, 'CB'], ['James Maddison', 84, 'CAM'],
  ['Dejan Kulusevski', 83, 'RW'], ['Guglielmo Vicario', 84, 'GK'], ['Mike Maignan', 87, 'GK'], ['Gregor Kobel', 86, 'GK'],
  ['Unai Simon', 85, 'GK'], ['David Raya', 85, 'GK'], ['Giorgi Mamardashvili', 84, 'GK'], ['Yann Sommer', 85, 'GK'],
  ['Josko Gvardiol', 85, 'LB'], ['Matthijs de Ligt', 84, 'CB'], ['Dayot Upamecano', 84, 'CB'], ['Kim Min-jae', 84, 'CB'],
  ['Ibrahima Konate', 84, 'CB'], ['Piero Hincapie', 82, 'CB'], ['Jonathan Tah', 85, 'CB'], ['Benjamin Pavard', 84, 'RB'],
  ['Diogo Dalot', 82, 'RB'], ['Denzel Dumfries', 83, 'RB'], ['Federico Dimarco', 85, 'LB'], ['Ferland Mendy', 83, 'LB'],
  ['Marc Cucurella', 82, 'LB'], ['Destiny Udogie', 82, 'LB'], ['Alejandro Balde', 82, 'LB'], ['Hakan Calhanoglu', 86, 'CM'],
  ['Aurelien Tchouameni', 85, 'CM'], ['Warren Zaire-Emery', 82, 'CM'], ['Joao Neves', 83, 'CM'], ['Teun Koopmeiners', 83, 'CM'],
];

const EXTRA_ENGLISH_FIRST = [
  'Liam', 'Noah', 'Oliver', 'Elijah', 'James', 'Lucas', 'Henry', 'Alexander', 'Sebastian', 'Jack',
  'Daniel', 'Matthew', 'Samuel', 'David', 'Joseph', 'Carter', 'Wyatt', 'Julian', 'Grayson', 'Isaac',
  'Gabriel', 'Anthony', 'Hudson', 'Lincoln', 'Thomas', 'Charles', 'Joshua', 'Ezra', 'Andrew', 'Nolan',
];
const EXTRA_ENGLISH_LAST = [
  'Miller', 'Wilson', 'Taylor', 'Anderson', 'Thomas', 'Jackson', 'White', 'Harris', 'Martin', 'Thompson',
  'Clark', 'Lewis', 'Robinson', 'Hall', 'Allen', 'Young', 'King', 'Wright', 'Scott', 'Green',
  'Baker', 'Adams', 'Nelson', 'Hill', 'Campbell', 'Roberts', 'Carter', 'Phillips', 'Evans', 'Turner',
];
const EXTRA_WEIRD_SPECS: Array<[string, number, DraftPosition]> = [
  ['Pixel Knight', 86, 'ST'], ['Lag Spike', 74, 'CM'], ['Blaze Runner', 88, 'LW'], ['Iron Golem', 91, 'CB'],
  ['Shadow Fox', 84, 'RW'], ['Turbo Taco', 79, 'ST'], ['Neon Striker', 87, 'CAM'], ['Glitch Keeper', 82, 'GK'],
  ['Frostbite Max', 83, 'LB'], ['Skywalker Ben', 85, 'RB'], ['Mega Biscuit', 71, 'CB'], ['Rocket Boots', 88, 'RW'],
  ['Laser Feet', 86, 'LW'], ['Pancake Pro', 73, 'CM'], ['Cyber Wolf', 89, 'ST'], ['Sonic Dribble', 87, 'CAM'],
  ['Bouncy Castle', 75, 'GK'], ['Slippery Glove', 69, 'GK'], ['Captain Clutch', 90, 'CM'], ['Phantom Back', 81, 'RB'],
  ['Obsidian Wall', 92, 'CB'], ['Emerald Pass', 85, 'CM'], ['Diamond Shot', 91, 'ST'], ['Goldfish Greg', 64, 'LB'],
  ['Couch Potato', 62, 'RB'], ['Noodle Keeper', 66, 'GK'], ['Spark Plug', 78, 'RW'], ['Storm Chaser', 84, 'LW'],
  ['Midnight Owl', 80, 'CAM'], ['Pizza Delivery', 72, 'ST'], ['Cactus Jack', 77, 'CB'], ['Volcano Vic', 83, 'ST'],
  ['Ninja Turtle', 85, 'RB'], ['Velcro Boots', 82, 'CAM'], ['Turbo Hamster', 68, 'LB'], ['Sniper Sam', 88, 'ST'],
  ['Cloud Nine', 80, 'LW'], ['Brick Layer', 74, 'CB'], ['Espresso Ed', 76, 'CM'], ['Velvet Touch', 86, 'CAM'],
  ['Thunder Bolt', 89, 'RW'], ['Arctic Fox', 82, 'LB'], ['Blizzard GK', 84, 'GK'], ['Gravy Boat', 63, 'CM'],
  ['Popcorn Pete', 67, 'LW'], ['Magnetic Dan', 79, 'GK'], ['Jetpack Joe', 87, 'RW'], ['Stealth Mode', 83, 'CM'],
  ['Golden Glove', 90, 'GK'], ['Meteor Strike', 92, 'ST'],
];

const ALL_DRAFT_POS: DraftPosition[] = ['GK', 'CB', 'LB', 'RB', 'CM', 'CAM', 'LW', 'RW', 'ST'];

function buildExtraPlayers(): DraftPlayer[] {
  const out: DraftPlayer[] = [];
  const usedNames = new Set(BASE_DRAFT_PLAYERS.map((p) => p.name.toLowerCase()));

  // 100 real legends & current stars
  EXTRA_REAL_SPECS.forEach(([name, rating, position], i) => {
    const key = name.toLowerCase();
    if (!usedNames.has(key)) {
      usedNames.add(key);
      out.push({ id: `xr-${i + 1}`, name, rating, position, group: 'real' });
    }
  });

  // 50 fun weird & gaming players
  EXTRA_WEIRD_SPECS.forEach(([name, rating, position], i) => {
    const key = name.toLowerCase();
    if (!usedNames.has(key)) {
      usedNames.add(key);
      out.push({ id: `xw-${i + 1}`, name, rating, position, group: 'weird' });
    }
  });

  // Remaining English players to add exactly 250 new expansion entries total
  let idx = 0;
  while (out.length < 250) {
    const f = EXTRA_ENGLISH_FIRST[idx % EXTRA_ENGLISH_FIRST.length];
    const l = EXTRA_ENGLISH_LAST[Math.floor(idx / EXTRA_ENGLISH_FIRST.length + idx * 7) % EXTRA_ENGLISH_LAST.length];
    const candidate = `${f} ${l}`;
    idx++;
    if (usedNames.has(candidate.toLowerCase())) continue;
    usedNames.add(candidate.toLowerCase());
    const pos = ALL_DRAFT_POS[out.length % ALL_DRAFT_POS.length];
    const rating = 61 + ((out.length * 13 + idx * 5) % 28); // 61..88 varied ratings
    out.push({ id: `xe-${out.length + 1}`, name: candidate, rating, position: pos, group: 'english' });
  }

  return out;
}

export const DRAFT_PLAYERS: DraftPlayer[] = [...BASE_DRAFT_PLAYERS, ...buildExtraPlayers()];

export function getCardTier(rating: number): DraftCardTier {
  if (rating >= 99) return 'mythic';
  if (rating >= 97) return 'blue';
  if (rating >= 92) return 'legend';
  if (rating >= 86) return 'special';
  if (rating >= 78) return 'gold';
  if (rating >= 70) return 'silver';
  return 'bronze';
}

export interface TierStyle {
  labelEn: string;
  labelAr: string;
  cardBg: string;
  border: string;
  text: string;
  subText: string;
  kitPrimary: string;
  kitAccent: string;
  badgeBg: string;
  glow: string;
}

export const TIER_STYLES: Record<DraftCardTier, TierStyle> = {
  mythic: {
    labelEn: '99 Icon',
    labelAr: 'أيقونة 99',
    cardBg: 'bg-gradient-to-br from-neutral-950 via-amber-950 to-black',
    border: 'border-amber-300',
    text: 'text-amber-200',
    subText: 'text-amber-300/80',
    kitPrimary: '#f59e0b',
    kitAccent: '#fef08a',
    badgeBg: 'bg-amber-400 text-neutral-950',
    glow: 'shadow-[0_0_24px_rgba(251,191,36,0.45)]',
  },
  blue: {
    labelEn: 'Blue 97-98',
    labelAr: 'زرقاء 97-98',
    cardBg: 'bg-gradient-to-br from-blue-950 via-sky-700 to-indigo-950',
    border: 'border-sky-300',
    text: 'text-sky-100',
    subText: 'text-sky-200/85',
    kitPrimary: '#0284c7',
    kitAccent: '#bae6fd',
    badgeBg: 'bg-sky-400 text-slate-950',
    glow: 'shadow-[0_0_22px_rgba(56,189,248,0.5)]',
  },
  legend: {
    labelEn: 'Legend',
    labelAr: 'أسطوري',
    cardBg: 'bg-gradient-to-br from-emerald-950 via-teal-900 to-slate-950',
    border: 'border-emerald-300',
    text: 'text-emerald-100',
    subText: 'text-emerald-300/80',
    kitPrimary: '#10b981',
    kitAccent: '#a7f3d0',
    badgeBg: 'bg-emerald-400 text-slate-950',
    glow: 'shadow-[0_0_18px_rgba(16,185,129,0.35)]',
  },
  special: {
    labelEn: 'Elite',
    labelAr: 'نخبة',
    cardBg: 'bg-gradient-to-br from-indigo-950 via-purple-900 to-slate-950',
    border: 'border-purple-300',
    text: 'text-purple-100',
    subText: 'text-purple-200/80',
    kitPrimary: '#8b5cf6',
    kitAccent: '#e9d5ff',
    badgeBg: 'bg-purple-400 text-slate-950',
    glow: 'shadow-[0_0_16px_rgba(168,85,247,0.3)]',
  },
  gold: {
    labelEn: 'Gold',
    labelAr: 'ذهبي',
    cardBg: 'bg-gradient-to-br from-amber-300 via-yellow-200 to-amber-400',
    border: 'border-amber-600',
    text: 'text-amber-950',
    subText: 'text-amber-900/80',
    kitPrimary: '#d97706',
    kitAccent: '#fef3c7',
    badgeBg: 'bg-amber-900 text-amber-100',
    glow: '',
  },
  silver: {
    labelEn: 'Silver',
    labelAr: 'فضي',
    cardBg: 'bg-gradient-to-br from-slate-200 via-slate-100 to-slate-300',
    border: 'border-slate-500',
    text: 'text-slate-900',
    subText: 'text-slate-700',
    kitPrimary: '#475569',
    kitAccent: '#e2e8f0',
    badgeBg: 'bg-slate-800 text-white',
    glow: '',
  },
  bronze: {
    labelEn: 'Bronze',
    labelAr: 'برونزي',
    cardBg: 'bg-gradient-to-br from-orange-300 via-amber-200 to-orange-400',
    border: 'border-orange-700',
    text: 'text-orange-950',
    subText: 'text-orange-900/80',
    kitPrimary: '#9a3412',
    kitAccent: '#fed7aa',
    badgeBg: 'bg-orange-900 text-orange-100',
    glow: '',
  },
};

export function getVarietyModeDef(mode: DraftVarietyMode): VarietyModeDef {
  return VARIETY_MODES.find((m) => m.id === mode) ?? VARIETY_MODES[0];
}

/** Inverse-exponential weight: strictly guarantees higher rating = lower % chance to show! */
export function computeRawWeight(rating: number, mode: DraftVarietyMode): number {
  const def = getVarietyModeDef(mode);
  if (rating < def.minRating) return 0;
  return Math.exp((100 - rating) * def.steepness);
}

export interface PlayerWithOdds extends DraftPlayer {
  weight: number;
  showPercent: number; // global % chance within the active variety pool
}

export function getPoolWithOdds(mode: DraftVarietyMode): PlayerWithOdds[] {
  const def = getVarietyModeDef(mode);
  const eligible = DRAFT_PLAYERS.filter((p) => p.rating >= def.minRating);
  const weights = eligible.map((p) => computeRawWeight(p.rating, mode));
  const totalWeight = weights.reduce((acc, w) => acc + w, 0) || 1;

  return eligible.map((player, idx) => ({
    ...player,
    weight: weights[idx],
    showPercent: (weights[idx] / totalWeight) * 100,
  }));
}

export function formatShowPercent(pct: number): string {
  if (pct <= 0) return '0%';
  if (pct < 1) return `${pct.toFixed(2)}%`;
  return `${pct.toFixed(1)}%`;
}

/** Weighted random draw without replacement */
function drawWeighted(pool: PlayerWithOdds[], count: number): PlayerWithOdds[] {
  const remaining = [...pool];
  const chosen: PlayerWithOdds[] = [];
  for (let i = 0; i < count && remaining.length > 0; i++) {
    const total = remaining.reduce((sum, item) => sum + item.weight, 0);
    let r = Math.random() * total;
    let pickIdx = 0;
    for (let j = 0; j < remaining.length; j++) {
      r -= remaining[j].weight;
      if (r <= 0) {
        pickIdx = j;
        break;
      }
    }
    chosen.push(remaining[pickIdx]);
    remaining.splice(pickIdx, 1);
  }
  return chosen;
}

/** Picks 5 unique weighted-random candidates biased toward the clicked position */
export function pickDraftCandidates(
  slotPos: DraftPosition,
  mode: DraftVarietyMode,
  excludeIds: Set<string>,
  count = 5
): PlayerWithOdds[] {
  const def = getVarietyModeDef(mode);
  const fullPool = getPoolWithOdds(mode).filter((p) => !excludeIds.has(p.id));
  const samePos = fullPool.filter((p) => matchesSlotPosition(p.position, slotPos));
  const otherPos = fullPool.filter((p) => !matchesSlotPosition(p.position, slotPos));

  const chosen: PlayerWithOdds[] = [];
  const usedIds = new Set<string>();

  for (let i = 0; i < count; i++) {
    const wantWildcard =
      otherPos.length > 0 &&
      (samePos.filter((p) => !usedIds.has(p.id)).length === 0 || Math.random() < def.wildcardChance);
    const source = wantWildcard
      ? otherPos.filter((p) => !usedIds.has(p.id))
      : samePos.filter((p) => !usedIds.has(p.id));

    const finalSource = source.length > 0 ? source : fullPool.filter((p) => !usedIds.has(p.id));
    if (finalSource.length === 0) break;
    const [picked] = drawWeighted(finalSource, 1);
    if (picked) {
      chosen.push(picked);
      usedIds.add(picked.id);
    }
  }

  return chosen;
}

export function loadDraftBestOvr(): number {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return 0;
    const num = Number(raw);
    return Number.isFinite(num) ? num : 0;
  } catch {
    return 0;
  }
}

export function saveDraftBestOvr(ovr: number): { best: number; isNewBest: boolean } {
  const prev = loadDraftBestOvr();
  const isNewBest = ovr > prev;
  if (isNewBest) {
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, String(ovr));
    } catch {
      // ignore storage quota errors
    }
  }
  return { best: Math.max(prev, ovr), isNewBest };
}

export function isAttackPos(pos: DraftPosition): boolean {
  return pos === 'ST' || pos === 'LW' || pos === 'RW';
}

export function isMidPos(pos: DraftPosition): boolean {
  return pos === 'CM' || pos === 'CAM';
}

export function isDefPos(pos: DraftPosition): boolean {
  return pos === 'CB' || pos === 'LB' || pos === 'RB';
}
