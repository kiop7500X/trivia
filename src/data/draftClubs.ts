import type { DraftPlayer } from './footballDraft';

export type LeagueId = 'epl' | 'laliga' | 'seriea' | 'ligue1' | 'saudi' | 'bundesliga';

export interface RealClub {
  id: string;
  nameEn: string;
  nameAr: string;
  shortCode: string;
  league: LeagueId;
  rating: number;
  primaryColor: string;
  secondaryColor: string;
  stars: string[]; // used in opponent goal/event text
}

export interface LeagueMeta {
  id: LeagueId;
  nameEn: string;
  nameAr: string;
  color: string;
}

export const DRAFT_LEAGUES: LeagueMeta[] = [
  { id: 'epl', nameEn: 'Premier League', nameAr: 'الدوري الإنجليزي', color: '#38003c' },
  { id: 'laliga', nameEn: 'La Liga', nameAr: 'الدوري الإسباني', color: '#ee8707' },
  { id: 'seriea', nameEn: 'Serie A', nameAr: 'الدوري الإيطالي', color: '#024494' },
  { id: 'ligue1', nameEn: 'Ligue 1', nameAr: 'الدوري الفرنسي', color: '#091c3e' },
  { id: 'saudi', nameEn: 'Saudi Pro League', nameAr: 'الدوري السعودي', color: '#047857' },
  { id: 'bundesliga', nameEn: 'Bundesliga', nameAr: 'الدوري الألماني', color: '#d20515' },
];

export const REAL_CLUBS: RealClub[] = [
  // English Premier League
  { id: 'mci', nameEn: 'Manchester City', nameAr: 'مانشستر سيتي', shortCode: 'MCI', league: 'epl', rating: 90, primaryColor: '#6cabdd', secondaryColor: '#1c2c5b', stars: ['Haaland', 'Foden', 'De Bruyne', 'Bernardo'] },
  { id: 'ars', nameEn: 'Arsenal', nameAr: 'آرسنال', shortCode: 'ARS', league: 'epl', rating: 88, primaryColor: '#ef0107', secondaryColor: '#ffffff', stars: ['Saka', 'Odegaard', 'Rice', 'Martinelli'] },
  { id: 'liv', nameEn: 'Liverpool', nameAr: 'ليفربول', shortCode: 'LIV', league: 'epl', rating: 89, primaryColor: '#c8102e', secondaryColor: '#f6eb61', stars: ['Salah', 'Mac Allister', 'Diaz', 'Szoboszlai'] },
  { id: 'che', nameEn: 'Chelsea', nameAr: 'تشيلسي', shortCode: 'CHE', league: 'epl', rating: 84, primaryColor: '#034694', secondaryColor: '#ffffff', stars: ['Palmer', 'Jackson', 'Caicedo', 'Neto'] },
  { id: 'mun', nameEn: 'Manchester United', nameAr: 'مانشستر يونايتد', shortCode: 'MUN', league: 'epl', rating: 83, primaryColor: '#da291c', secondaryColor: '#fbe122', stars: ['Bruno', 'Rashford', 'Garnacho', 'Hojlund'] },

  // Spanish La Liga
  { id: 'rma', nameEn: 'Real Madrid', nameAr: 'ريال مدريد', shortCode: 'RMA', league: 'laliga', rating: 91, primaryColor: '#ffffff', secondaryColor: '#febe10', stars: ['Mbappe', 'Bellingham', 'Vinicius', 'Rodrygo'] },
  { id: 'bar', nameEn: 'Barcelona', nameAr: 'برشلونة', shortCode: 'BAR', league: 'laliga', rating: 89, primaryColor: '#004d98', secondaryColor: '#a50044', stars: ['Lewandowski', 'Lamine Yamal', 'Pedri', 'Raphinha'] },
  { id: 'atm', nameEn: 'Atletico Madrid', nameAr: 'أتلتيكو مدريد', shortCode: 'ATM', league: 'laliga', rating: 85, primaryColor: '#cb3524', secondaryColor: '#1f3a93', stars: ['Griezmann', 'Alvarez', 'De Paul', 'Oblak'] },
  { id: 'sev', nameEn: 'Sevilla', nameAr: 'إشبيلية', shortCode: 'SEV', league: 'laliga', rating: 80, primaryColor: '#d4021d', secondaryColor: '#ffffff', stars: ['Lukebakio', 'Saul', 'Sow', 'Nyland'] },

  // Italian Serie A
  { id: 'int', nameEn: 'Inter Milan', nameAr: 'إنتر ميلان', shortCode: 'INT', league: 'seriea', rating: 87, primaryColor: '#010e80', secondaryColor: '#000000', stars: ['Lautaro', 'Barella', 'Thuram', 'Calhanoglu'] },
  { id: 'acm', nameEn: 'AC Milan', nameAr: 'ميلان', shortCode: 'ACM', league: 'seriea', rating: 84, primaryColor: '#fb090b', secondaryColor: '#000000', stars: ['Leao', 'Pulisic', 'Hernandez', 'Reijnders'] },
  { id: 'juv', nameEn: 'Juventus', nameAr: 'يوفنتوس', shortCode: 'JUV', league: 'seriea', rating: 85, primaryColor: '#111111', secondaryColor: '#ffffff', stars: ['Vlahovic', 'Yildiz', 'Koopmeiners', 'Locatelli'] },
  { id: 'nap', nameEn: 'Napoli', nameAr: 'نابولي', shortCode: 'NAP', league: 'seriea', rating: 84, primaryColor: '#12a0d7', secondaryColor: '#003c82', stars: ['Lukaku', 'Kvaratskhelia', 'McTominay', 'Politano'] },

  // French Ligue 1
  { id: 'psg', nameEn: 'Paris Saint-Germain', nameAr: 'باريس سان جيرمان', shortCode: 'PSG', league: 'ligue1', rating: 88, primaryColor: '#004170', secondaryColor: '#da291c', stars: ['Dembele', 'Barcola', 'Vitinha', 'Hakimi'] },
  { id: 'mon', nameEn: 'AS Monaco', nameAr: 'موناكو', shortCode: 'ASM', league: 'ligue1', rating: 82, primaryColor: '#e2001a', secondaryColor: '#ffffff', stars: ['Golovin', 'Akliouche', 'Ben Seghir', 'Embolo'] },
  { id: 'om', nameEn: 'Marseille', nameAr: 'مارسيليا', shortCode: 'OM', league: 'ligue1', rating: 81, primaryColor: '#2faee0', secondaryColor: '#ffffff', stars: ['Greenwood', 'Rabiot', 'Hojbjerg', 'Wahi'] },

  // Saudi Pro League
  { id: 'hil', nameEn: 'Al-Hilal', nameAr: 'الهلال', shortCode: 'HIL', league: 'saudi', rating: 86, primaryColor: '#0038a8', secondaryColor: '#ffffff', stars: ['Mitrovic', 'Salem', 'Milinkovic-Savic', 'Neves'] },
  { id: 'nas', nameEn: 'Al-Nassr', nameAr: 'النصر', shortCode: 'NSR', league: 'saudi', rating: 84, primaryColor: '#ffd400', secondaryColor: '#002776', stars: ['Ronaldo', 'Mane', 'Talisca', 'Brozovic'] },
  { id: 'itt', nameEn: 'Al-Ittihad', nameAr: 'الاتحاد', shortCode: 'ITT', league: 'saudi', rating: 83, primaryColor: '#facc15', secondaryColor: '#09090b', stars: ['Benzema', 'Diaby', 'Kante', 'Fabinho'] },
  { id: 'ahl', nameEn: 'Al-Ahli', nameAr: 'الأهلي', shortCode: 'AHL', league: 'saudi', rating: 82, primaryColor: '#059669', secondaryColor: '#ffffff', stars: ['Mahrez', 'Toney', 'Firmino', 'Kessie'] },

  // German Bundesliga
  { id: 'bay', nameEn: 'Bayern Munich', nameAr: 'بايرن ميونخ', shortCode: 'BAY', league: 'bundesliga', rating: 89, primaryColor: '#dc052d', secondaryColor: '#ffffff', stars: ['Kane', 'Musiala', 'Olise', 'Kimmich'] },
  { id: 'lev', nameEn: 'Bayer Leverkusen', nameAr: 'باير ليفركوزن', shortCode: 'B04', league: 'bundesliga', rating: 86, primaryColor: '#e32221', secondaryColor: '#000000', stars: ['Wirtz', 'Xhaka', 'Grimaldo', 'Boniface'] },
  { id: 'bvb', nameEn: 'Borussia Dortmund', nameAr: 'بوروسيا دورتموند', shortCode: 'BVB', league: 'bundesliga', rating: 85, primaryColor: '#fde100', secondaryColor: '#000000', stars: ['Guirassy', 'Brandt', 'Adeyemi', 'Sabitzer'] },
  { id: 'rbl', nameEn: 'RB Leipzig', nameAr: 'لايبزيغ', shortCode: 'RBL', league: 'bundesliga', rating: 83, primaryColor: '#dd0741', secondaryColor: '#ffffff', stars: ['Sesko', 'Openda', 'Xavi Simons', 'Baumgartner'] },
];

export type MatchEventType = 'goal_user' | 'goal_opp' | 'save' | 'chance' | 'yellow' | 'whistle';

export interface MatchEvent {
  minute: number;
  type: MatchEventType;
  actor: string;
  textAr: string;
  textEn: string;
  userScoreAt: number;
  oppScoreAt: number;
}

export interface SimulatedMatch {
  opponent: RealClub;
  league: LeagueMeta;
  userGoals: number;
  oppGoals: number;
  userPossession: number;
  userShots: number;
  oppShots: number;
  userXg: string;
  oppXg: string;
  motm: string;
  events: MatchEvent[];
}

export interface DraftMatchRecord {
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
}

const MATCH_RECORD_KEY = 'saha_alasila_draft_match_record_v1';

export function loadDraftMatchRecord(): DraftMatchRecord {
  try {
    const raw = localStorage.getItem(MATCH_RECORD_KEY);
    if (!raw) return { wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0 };
    const p = JSON.parse(raw) as Partial<DraftMatchRecord>;
    return {
      wins: Number(p.wins) || 0,
      draws: Number(p.draws) || 0,
      losses: Number(p.losses) || 0,
      goalsFor: Number(p.goalsFor) || 0,
      goalsAgainst: Number(p.goalsAgainst) || 0,
    };
  } catch {
    return { wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0 };
  }
}

export function saveDraftMatchResult(userGoals: number, oppGoals: number): DraftMatchRecord {
  const prev = loadDraftMatchRecord();
  const next: DraftMatchRecord = {
    wins: prev.wins + (userGoals > oppGoals ? 1 : 0),
    draws: prev.draws + (userGoals === oppGoals ? 1 : 0),
    losses: prev.losses + (userGoals < oppGoals ? 1 : 0),
    goalsFor: prev.goalsFor + userGoals,
    goalsAgainst: prev.goalsAgainst + oppGoals,
  };
  try {
    localStorage.setItem(MATCH_RECORD_KEY, JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
  return next;
}

export function getLeagueMeta(id: LeagueId): LeagueMeta {
  return DRAFT_LEAGUES.find((l) => l.id === id) ?? DRAFT_LEAGUES[0];
}

export function pickRandomClub(leagueFilter: 'ALL' | LeagueId = 'ALL'): RealClub {
  const list =
    leagueFilter === 'ALL' ? REAL_CLUBS : REAL_CLUBS.filter((c) => c.league === leagueFilter);
  return list[Math.floor(Math.random() * list.length)] ?? REAL_CLUBS[0];
}

function samplePoisson(lambda: number): number {
  const safe = Math.max(0.15, Math.min(5.2, lambda));
  const L = Math.exp(-safe);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= Math.random();
  } while (p > L && k < 8);
  return Math.max(0, Math.min(6, k - 1));
}

function pickWeightedScorer(starters: DraftPlayer[]): DraftPlayer {
  const posWeight = (pos: DraftPlayer['position']) => {
    switch (pos) {
      case 'ST':
        return 4.6;
      case 'RW':
      case 'LW':
        return 3.4;
      case 'CAM':
        return 2.9;
      case 'CM':
        return 1.5;
      case 'CB':
      case 'LB':
      case 'RB':
        return 0.5;
      default:
        return 0.08;
    }
  };
  const weights = starters.map((p) => posWeight(p.position) * (1 + (p.rating - 70) / 80));
  const total = weights.reduce((a, b) => a + b, 0) || 1;
  let r = Math.random() * total;
  for (let i = 0; i < starters.length; i++) {
    r -= weights[i];
    if (r <= 0) return starters[i];
  }
  return starters[0];
}

/** Generates a complete animated 90-minute match simulation weighted by Team OVR & Chemistry */
export function simulateDraftMatch(
  starters: DraftPlayer[],
  teamOvr: number,
  chemPercent: number,
  opponent: RealClub
): SimulatedMatch {
  const effectiveUser = teamOvr + (chemPercent - 60) * 0.04;
  const diff = effectiveUser - opponent.rating;

  const userLambda = Math.max(0.45, Math.min(4.6, 1.55 + diff * 0.14));
  const oppLambda = Math.max(0.35, Math.min(4.2, 1.45 - diff * 0.13));

  const userGoals = samplePoisson(userLambda);
  const oppGoals = samplePoisson(oppLambda);

  const gkPlayer = starters.find((p) => p.position === 'GK') ?? starters[0];
  const rawEvents: Array<Omit<MatchEvent, 'userScoreAt' | 'oppScoreAt'>> = [];
  const usedMinutes = new Set<number>();

  const pickMinute = (min: number, max: number) => {
    for (let tries = 0; tries < 25; tries++) {
      const m = min + Math.floor(Math.random() * (max - min + 1));
      if (!usedMinutes.has(m)) {
        usedMinutes.add(m);
        return m;
      }
    }
    return Math.min(90, min + Math.floor(Math.random() * (max - min + 1)));
  };

  // User goals
  const goalCounts = new Map<string, number>();
  for (let i = 0; i < userGoals; i++) {
    const scorer = pickWeightedScorer(starters);
    goalCounts.set(scorer.name, (goalCounts.get(scorer.name) ?? 0) + 1);
    const min = pickMinute(5, 89);
    rawEvents.push({
      minute: min,
      type: 'goal_user',
      actor: scorer.name,
      textAr: `هدف رائع لفريقك عن طريق ${scorer.name}!`,
      textEn: `GOAL! ${scorer.name} finds the back of the net!`,
    });
  }

  // Opponent goals
  for (let i = 0; i < oppGoals; i++) {
    const oppStar = opponent.stars[Math.floor(Math.random() * opponent.stars.length)];
    const min = pickMinute(6, 88);
    rawEvents.push({
      minute: min,
      type: 'goal_opp',
      actor: oppStar,
      textAr: `هدف لصالح ${opponent.nameAr} بتوقيع ${oppStar}!`,
      textEn: `Goal for ${opponent.nameEn} scored by ${oppStar}!`,
    });
  }

  // Atmospheric highlights: big saves, close chances, yellow cards
  const saveCount = 2;
  for (let i = 0; i < saveCount; i++) {
    rawEvents.push({
      minute: pickMinute(10, 86),
      type: 'save',
      actor: gkPlayer.name,
      textAr: `تصدّي خرافي من الحارس ${gkPlayer.name}!`,
      textEn: `Huge diving save by ${gkPlayer.name}!`,
    });
  }

  for (let i = 0; i < 2; i++) {
    const att = pickWeightedScorer(starters);
    rawEvents.push({
      minute: pickMinute(8, 84),
      type: 'chance',
      actor: att.name,
      textAr: `تسديدة صاروخية من ${att.name} تمر بجوار القائم!`,
      textEn: `${att.name} rattles a shot just wide of the post!`,
    });
  }

  const cardPlayer = starters[Math.floor(Math.random() * starters.length)];
  rawEvents.push({
    minute: pickMinute(18, 79),
    type: 'yellow',
    actor: cardPlayer.name,
    textAr: `بطاقة صفراء على ${cardPlayer.name} بعد تدخّل قوي.`,
    textEn: `Yellow card shown to ${cardPlayer.name} for a late tackle.`,
  });

  rawEvents.sort((a, b) => a.minute - b.minute);

  // Build running scorelines at each event minute
  let uScore = 0;
  let oScore = 0;
  const events: MatchEvent[] = rawEvents.map((ev) => {
    if (ev.type === 'goal_user') uScore++;
    if (ev.type === 'goal_opp') oScore++;
    return { ...ev, userScoreAt: uScore, oppScoreAt: oScore };
  });

  // Determine Man of the Match from drafted starters
  let motm = starters[0]?.name ?? 'Squad Star';
  let topScore = -1;
  for (const [name, cnt] of goalCounts.entries()) {
    if (cnt > topScore) {
      topScore = cnt;
      motm = name;
    }
  }
  if (userGoals === 0) {
    motm = gkPlayer.name;
  }

  const userPossession = Math.max(32, Math.min(72, Math.round(50 + diff * 1.35 + (Math.random() * 8 - 4))));
  const userShots = Math.max(userGoals + 3, Math.round(userLambda * 4.8 + Math.random() * 4));
  const oppShots = Math.max(oppGoals + 2, Math.round(oppLambda * 4.5 + Math.random() * 4));
  const userXg = Math.max(userGoals * 0.55 + 0.35, userLambda * (0.85 + Math.random() * 0.35)).toFixed(2);
  const oppXg = Math.max(oppGoals * 0.55 + 0.25, oppLambda * (0.82 + Math.random() * 0.35)).toFixed(2);

  return {
    opponent,
    league: getLeagueMeta(opponent.league),
    userGoals,
    oppGoals,
    userPossession,
    userShots,
    oppShots,
    userXg,
    oppXg,
    motm,
    events,
  };
}
