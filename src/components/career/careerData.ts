import type { Language } from '../../types';

export type CareerPosition = 'ST' | 'LW' | 'RW' | 'CAM' | 'CM' | 'CB' | 'GK';

export type LeagueTier = 1 | 2 | 3 | 4 | 5;

export interface WorldLeague {
  id: string;
  nameAr: string;
  nameEn: string;
  countryAr: string;
  countryEn: string;
  region: 'europe' | 'south_america' | 'arab_mena' | 'asia' | 'north_america' | 'africa' | 'weak_world';
  tier: LeagueTier;
  avgRating: number;
  flag: string;
}

export interface WorldClub {
  id: string;
  nameAr: string;
  nameEn: string;
  shortCode: string;
  leagueId: string;
  rating: number; // 38 - 93
  primaryColor: string;
  secondaryColor: string;
  stadiumEn: string;
  stadiumAr: string;
}

export interface NationalTeam {
  id: string;
  nameAr: string;
  nameEn: string;
  flag: string;
  rating: number;
  primaryColor: string;
  secondaryColor: string;
  shortCode: string;
}

export interface SquadPlayer {
  id: string;
  name: string;
  position: 'GK' | 'LB' | 'CB' | 'RB' | 'CM' | 'CAM' | 'LW' | 'ST' | 'RW';
  number: number;
  rating: number;
  isUser?: boolean;
}

export interface MatchDifficultyMeta {
  key: 'easy' | 'balanced' | 'hard' | 'extreme';
  labelAr: string;
  labelEn: string;
  colorClass: string;
}

export interface MatchFixture {
  id: string;
  matchNumber: number;
  isInternational: boolean;
  isHome: boolean;
  opponentId: string;
  opponentNameAr: string;
  opponentNameEn: string;
  opponentShort: string;
  opponentRating: number;
  opponentPrimary: string;
  opponentSecondary: string;
  opponentFlag?: string;
  leagueNameAr: string;
  leagueNameEn: string;
  stadiumNameAr: string;
  stadiumNameEn: string;
  playerTeamRating: number;
  playerPrimary: string;
  playerSecondary: string;
  playerTeamNameAr: string;
  playerTeamNameEn: string;
  playerTeamShort: string;
  difficulty: MatchDifficultyMeta;
}

export interface MatchRecord {
  id: string;
  matchNumber: number;
  clubId: string;
  clubNameEn: string;
  clubNameAr: string;
  opponentNameEn: string;
  opponentNameAr: string;
  isInternational: boolean;
  teamScore: number;
  oppScore: number;
  goals: number;
  assists: number;
  rating: number; // 4.0 - 10.0
  dribbles: number;
  playedManually: boolean;
  result: 'W' | 'D' | 'L';
}

export interface TransferOffer {
  club: WorldClub;
  league: WorldLeague;
  reasonAr: string;
  reasonEn: string;
  wageK: number; // Weekly wage in thousands EUR
}

export interface TransferRecord {
  matchNumber: number;
  fromClubNameAr: string;
  fromClubNameEn: string;
  toClubNameAr: string;
  toClubNameEn: string;
  leagueNameAr: string;
  leagueNameEn: string;
  tier: LeagueTier;
}

export interface CareerTrophy {
  id: string;
  titleAr: string;
  titleEn: string;
  seasonNumber: number;
  clubOrCountry: string;
}

export interface CareerState {
  playerName: string;
  position: CareerPosition;
  nationalityId: string;
  clubId: string;
  overall: number; // 55 - 99
  xp: number;
  seasonNumber: number;
  matchesPlayed: number;
  matchesInWindow: number; // 0..25 (triggers transfer offers at 25)
  goals: number;
  assists: number;
  wins: number;
  draws: number;
  losses: number;
  internationalCaps: number;
  internationalGoals: number;
  internationalAssists: number;
  dribblesTotal: number;
  ratingSum: number;
  seasonPoints: number;
  seasonMatches: number;
  history: MatchRecord[];
  transfers: TransferRecord[];
  trophies: CareerTrophy[];
  pendingOffers: TransferOffer[] | null;
  lastMatch: MatchRecord | null;
  nextFixture: MatchFixture;
}

export const CAREER_STORAGE_KEY = 'saha_alasila_football_career_v1';

export const POSITION_LIST: Array<{
  id: CareerPosition;
  labelAr: string;
  labelEn: string;
}> = [
  { id: 'ST', labelAr: 'مهاجم صريح', labelEn: 'Striker' },
  { id: 'LW', labelAr: 'جناح أيسر', labelEn: 'Left Winger' },
  { id: 'RW', labelAr: 'جناح أيمن', labelEn: 'Right Winger' },
  { id: 'CAM', labelAr: 'صانع ألعاب', labelEn: 'Attacking Mid' },
  { id: 'CM', labelAr: 'لاعب وسط', labelEn: 'Central Mid' },
  { id: 'CB', labelAr: 'مدافع', labelEn: 'Center Back' },
  { id: 'GK', labelAr: 'حارس مرمى', labelEn: 'Goalkeeper' },
];

export const WORLD_LEAGUES: WorldLeague[] = [
  // Tier 1 - Elite Top 5 Europe
  { id: 'epl', nameAr: 'الدوري الإنجليزي الممتاز', nameEn: 'Premier League', countryAr: 'إنجلترا', countryEn: 'England', region: 'europe', tier: 1, avgRating: 84, flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿' },
  { id: 'laliga', nameAr: 'الدوري الإسباني', nameEn: 'La Liga', countryAr: 'إسبانيا', countryEn: 'Spain', region: 'europe', tier: 1, avgRating: 83, flag: '🇪🇸' },
  { id: 'seriea', nameAr: 'الدوري الإيطالي', nameEn: 'Serie A', countryAr: 'إيطاليا', countryEn: 'Italy', region: 'europe', tier: 1, avgRating: 82, flag: '🇮🇹' },
  { id: 'bundesliga', nameAr: 'الدوري الألماني', nameEn: 'Bundesliga', countryAr: 'ألمانيا', countryEn: 'Germany', region: 'europe', tier: 1, avgRating: 82, flag: '🇩🇪' },
  { id: 'ligue1', nameAr: 'الدوري الفرنسي', nameEn: 'Ligue 1', countryAr: 'فرنسا', countryEn: 'France', region: 'europe', tier: 1, avgRating: 80, flag: '🇫🇷' },

  // Tier 2 - Strong Global Leagues
  { id: 'spl', nameAr: 'دوري روشن السعودي', nameEn: 'Saudi Pro League', countryAr: 'السعودية', countryEn: 'Saudi Arabia', region: 'arab_mena', tier: 2, avgRating: 78, flag: '🇸🇦' },
  { id: 'portugal', nameAr: 'الدوري البرتغالي', nameEn: 'Liga Portugal', countryAr: 'البرتغال', countryEn: 'Portugal', region: 'europe', tier: 2, avgRating: 77, flag: '🇵🇹' },
  { id: 'eredivisie', nameAr: 'الدوري الهولندي', nameEn: 'Eredivisie', countryAr: 'هولندا', countryEn: 'Netherlands', region: 'europe', tier: 2, avgRating: 76, flag: '🇳🇱' },
  { id: 'brazil', nameAr: 'الدوري البرازيلي', nameEn: 'Brasileirão Série A', countryAr: 'البرازيل', countryEn: 'Brazil', region: 'south_america', tier: 2, avgRating: 77, flag: '🇧🇷' },
  { id: 'argentina', nameAr: 'الدوري الأرجنتيني', nameEn: 'Liga Profesional', countryAr: 'الأرجنتين', countryEn: 'Argentina', region: 'south_america', tier: 2, avgRating: 75, flag: '🇦🇷' },
  { id: 'turkey', nameAr: 'الدوري التركي الممتاز', nameEn: 'Süper Lig', countryAr: 'تركيا', countryEn: 'Turkey', region: 'europe', tier: 2, avgRating: 75, flag: '🇹🇷' },
  { id: 'belgium', nameAr: 'الدوري البلجيكي', nameEn: 'Belgian Pro League', countryAr: 'بلجيكا', countryEn: 'Belgium', region: 'europe', tier: 2, avgRating: 74, flag: '🇧🇪' },
  { id: 'mls', nameAr: 'الدوري الأمريكي', nameEn: 'MLS', countryAr: 'أمريكا', countryEn: 'USA', region: 'north_america', tier: 2, avgRating: 73, flag: '🇺🇸' },
  { id: 'ligamx', nameAr: 'الدوري المكسيكي', nameEn: 'Liga MX', countryAr: 'المكسيك', countryEn: 'Mexico', region: 'north_america', tier: 2, avgRating: 73, flag: '🇲🇽' },

  // Tier 3 - Competitive Leagues Worldwide
  { id: 'championship', nameAr: 'تشامبيونشيب الإنجليزي', nameEn: 'EFL Championship', countryAr: 'إنجلترا', countryEn: 'England', region: 'europe', tier: 3, avgRating: 71, flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿' },
  { id: 'scotland', nameAr: 'الدوري الاسكتلندي', nameEn: 'Scottish Premiership', countryAr: 'اسكتلندا', countryEn: 'Scotland', region: 'europe', tier: 3, avgRating: 70, flag: '🏴󠁧󠁢󠁳󠁣󠁴󠁿' },
  { id: 'uae', nameAr: 'دوري أدنوك الإماراتي', nameEn: 'UAE Pro League', countryAr: 'الإمارات', countryEn: 'UAE', region: 'arab_mena', tier: 3, avgRating: 69, flag: '🇦🇪' },
  { id: 'qatar', nameAr: 'دوري نجوم قطر', nameEn: 'Qatar Stars League', countryAr: 'قطر', countryEn: 'Qatar', region: 'arab_mena', tier: 3, avgRating: 69, flag: '🇶🇦' },
  { id: 'egypt', nameAr: 'الدوري المصري الممتاز', nameEn: 'Egyptian Premier League', countryAr: 'مصر', countryEn: 'Egypt', region: 'arab_mena', tier: 3, avgRating: 68, flag: '🇪🇬' },
  { id: 'morocco', nameAr: 'البطولة المغربية', nameEn: 'Botola Pro', countryAr: 'المغرب', countryEn: 'Morocco', region: 'arab_mena', tier: 3, avgRating: 67, flag: '🇲🇦' },
  { id: 'jleague', nameAr: 'الدوري الياباني', nameEn: 'J1 League', countryAr: 'اليابان', countryEn: 'Japan', region: 'asia', tier: 3, avgRating: 70, flag: '🇯🇵' },
  { id: 'kleague', nameAr: 'الدوري الكوري', nameEn: 'K League 1', countryAr: 'كوريا الجنوبية', countryEn: 'South Korea', region: 'asia', tier: 3, avgRating: 69, flag: '🇰🇷' },
  { id: 'greece', nameAr: 'الدوري اليوناني', nameEn: 'Super League Greece', countryAr: 'اليونان', countryEn: 'Greece', region: 'europe', tier: 3, avgRating: 70, flag: '🇬🇷' },
  { id: 'swiss', nameAr: 'الدوري السويسري', nameEn: 'Swiss Super League', countryAr: 'سويسرا', countryEn: 'Switzerland', region: 'europe', tier: 3, avgRating: 69, flag: '🇨🇭' },
  { id: 'austria', nameAr: 'الدوري النمساوي', nameEn: 'Austrian Bundesliga', countryAr: 'النمسا', countryEn: 'Austria', region: 'europe', tier: 3, avgRating: 69, flag: '🇦🇹' },
  { id: 'denmark', nameAr: 'الدوري الدنماركي', nameEn: 'Danish Superliga', countryAr: 'الدنمارك', countryEn: 'Denmark', region: 'europe', tier: 3, avgRating: 69, flag: '🇩🇰' },
  { id: 'colombia', nameAr: 'الدوري الكولومبي', nameEn: 'Categoría Primera A', countryAr: 'كولومبيا', countryEn: 'Colombia', region: 'south_america', tier: 3, avgRating: 68, flag: '🇨🇴' },
  { id: 'aleague', nameAr: 'الدوري الأسترالي', nameEn: 'A-League Men', countryAr: 'أستراليا', countryEn: 'Australia', region: 'asia', tier: 3, avgRating: 66, flag: '🇦🇺' },

  // Tier 4 - Lower & Developing Leagues
  { id: 'tunisia', nameAr: 'الرابطة التونسية', nameEn: 'Tunisian Ligue 1', countryAr: 'تونس', countryEn: 'Tunisia', region: 'africa', tier: 4, avgRating: 62, flag: '🇹🇳' },
  { id: 'algeria', nameAr: 'الرابطة الجزائرية', nameEn: 'Algerian Ligue 1', countryAr: 'الجزائر', countryEn: 'Algeria', region: 'africa', tier: 4, avgRating: 62, flag: '🇩🇿' },
  { id: 'south_africa', nameAr: 'الدوري الجنوب أفريقي', nameEn: 'PSL South Africa', countryAr: 'جنوب أفريقيا', countryEn: 'South Africa', region: 'africa', tier: 4, avgRating: 63, flag: '🇿🇦' },
  { id: 'poland', nameAr: 'الدوري البولندي', nameEn: 'Ekstraklasa', countryAr: 'بولندا', countryEn: 'Poland', region: 'europe', tier: 4, avgRating: 64, flag: '🇵🇱' },
  { id: 'sweden', nameAr: 'الدوري السويدي', nameEn: 'Allsvenskan', countryAr: 'السويد', countryEn: 'Sweden', region: 'europe', tier: 4, avgRating: 63, flag: '🇸🇪' },
  { id: 'norway', nameAr: 'الدوري النرويجي', nameEn: 'Eliteserien', countryAr: 'النرويج', countryEn: 'Norway', region: 'europe', tier: 4, avgRating: 64, flag: '🇳🇴' },
  { id: 'croatia', nameAr: 'الدوري الكرواتي', nameEn: 'HNL Croatia', countryAr: 'كرواتيا', countryEn: 'Croatia', region: 'europe', tier: 4, avgRating: 64, flag: '🇭🇷' },
  { id: 'china', nameAr: 'الدوري الصيني', nameEn: 'Chinese Super League', countryAr: 'الصين', countryEn: 'China', region: 'asia', tier: 4, avgRating: 61, flag: '🇨🇳' },
  { id: 'india', nameAr: 'الدوري الهندي', nameEn: 'Indian Super League', countryAr: 'الهند', countryEn: 'India', region: 'asia', tier: 4, avgRating: 58, flag: '🇮🇳' },
  { id: 'league2', nameAr: 'الدرجة الرابعة الإنجليزية', nameEn: 'EFL League Two', countryAr: 'إنجلترا', countryEn: 'England', region: 'europe', tier: 4, avgRating: 59, flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿' },
  { id: 'jordan', nameAr: 'الدوري الأردني للمحترفين', nameEn: 'Jordan Pro League', countryAr: 'الأردن', countryEn: 'Jordan', region: 'arab_mena', tier: 4, avgRating: 60, flag: '🇯🇴' },
  { id: 'iraq', nameAr: 'دوري نجوم العراق', nameEn: 'Iraq Stars League', countryAr: 'العراق', countryEn: 'Iraq', region: 'arab_mena', tier: 4, avgRating: 60, flag: '🇮🇶' },

  // Tier 5 - Very Weak & Amateur Leagues (when you play terribly!)
  { id: 'malta', nameAr: 'دوري مالطا الممتاز', nameEn: 'Malta Premier League', countryAr: 'مالطا', countryEn: 'Malta', region: 'weak_world', tier: 5, avgRating: 50, flag: '🇲🇹' },
  { id: 'gibraltar', nameAr: 'دوري جبل طارق', nameEn: 'Gibraltar National League', countryAr: 'جبل طارق', countryEn: 'Gibraltar', region: 'weak_world', tier: 5, avgRating: 45, flag: '🇬🇮' },
  { id: 'andorra', nameAr: 'دوري أندورا', nameEn: 'Andorra Primera Divisió', countryAr: 'أندورا', countryEn: 'Andorra', region: 'weak_world', tier: 5, avgRating: 46, flag: '🇦🇩' },
  { id: 'sanmarino', nameAr: 'دوري سان مارينو', nameEn: 'San Marino Campionato', countryAr: 'سان مارينو', countryEn: 'San Marino', region: 'weak_world', tier: 5, avgRating: 42, flag: '🇸🇲' },
  { id: 'faroe', nameAr: 'دوري جزر فارو', nameEn: 'Faroe Islands Premier', countryAr: 'جزر فارو', countryEn: 'Faroe Islands', region: 'weak_world', tier: 5, avgRating: 48, flag: '🇫🇴' },
  { id: 'amateur', nameAr: 'دوري الحواري والهواة', nameEn: 'World Amateur Division', countryAr: 'دوري ضعيف جداً', countryEn: 'Amateur Tier', region: 'weak_world', tier: 5, avgRating: 40, flag: '⚽' },
];

type ClubTuple = [
  id: string,
  nameAr: string,
  nameEn: string,
  shortCode: string,
  leagueId: string,
  rating: number,
  primaryColor: string,
  secondaryColor: string,
  stadiumEn: string,
  stadiumAr: string,
];

const CLUB_ROWS: ClubTuple[] = [
  // Premier League
  ['mci', 'مانشستر سيتي', 'Manchester City', 'MCI', 'epl', 90, '#6CABDD', '#1C2C5B', 'Etihad Stadium', 'ملعب الاتحاد'],
  ['ars', 'آرسنال', 'Arsenal', 'ARS', 'epl', 88, '#EF0107', '#FFFFFF', 'Emirates Stadium', 'ملعب الإمارات'],
  ['liv', 'ليفربول', 'Liverpool', 'LIV', 'epl', 89, '#C8102E', '#F6EB61', 'Anfield', 'أنفيلد'],
  ['che', 'تشيلسي', 'Chelsea', 'CHE', 'epl', 84, '#034694', '#FFFFFF', 'Stamford Bridge', 'ستامفورد بريدج'],
  ['mun', 'مانشستر يونايتد', 'Manchester United', 'MUN', 'epl', 82, '#DA291C', '#000000', 'Old Trafford', 'أولد ترافورد'],
  ['tot', 'توتنهام', 'Tottenham', 'TOT', 'epl', 82, '#FFFFFF', '#132257', 'Tottenham Stadium', 'ملعب توتنهام'],
  ['new', 'نيوكاسل يونايتد', 'Newcastle United', 'NEW', 'epl', 81, '#111827', '#F8FAFC', "St James' Park", 'سانت جيمس بارك'],
  ['avl', 'أستون فيلا', 'Aston Villa', 'AVL', 'epl', 82, '#670E36', '#95BFE5', 'Villa Park', 'فيلا بارك'],
  // La Liga
  ['rma', 'ريال مدريد', 'Real Madrid', 'RMA', 'laliga', 92, '#FFFFFF', '#FEBE10', 'Santiago Bernabéu', 'سانتياغو برنابيو'],
  ['bar', 'برشلونة', 'Barcelona', 'BAR', 'laliga', 90, '#A50044', '#004D98', 'Spotify Camp Nou', 'كامب نو'],
  ['atm', 'أتلتيكو مدريد', 'Atlético Madrid', 'ATM', 'laliga', 85, '#CB3524', '#FFFFFF', 'Metropolitano', 'ميتروبوليتانو'],
  ['ath', 'أتلتيك بيلباو', 'Athletic Club', 'ATH', 'laliga', 81, '#EE2523', '#FFFFFF', 'San Mamés', 'سان ماميس'],
  ['sev', 'إشبيلية', 'Sevilla', 'SEV', 'laliga', 78, '#FFFFFF', '#D41729', 'Ramón Sánchez', 'رامون سانشيز'],
  ['rso', 'ريال سوسيداد', 'Real Sociedad', 'RSO', 'laliga', 80, '#0067B1', '#FFFFFF', 'Reale Arena', 'ريالي أرينا'],
  // Serie A
  ['int', 'إنتر ميلان', 'Inter Milan', 'INT', 'seriea', 88, '#010E80', '#000000', 'San Siro', 'سان سيرو'],
  ['acm', 'إيه سي ميلان', 'AC Milan', 'ACM', 'seriea', 84, '#FB090B', '#000000', 'San Siro', 'سان سيرو'],
  ['juv', 'يوفنتوس', 'Juventus', 'JUV', 'seriea', 84, '#111111', '#FFFFFF', 'Allianz Stadium', 'أليانز ستاديوم'],
  ['nap', 'نابولي', 'Napoli', 'NAP', 'seriea', 84, '#12A0D7', '#FFFFFF', 'Maradona Stadium', 'ملعب مارادونا'],
  ['rom', 'روما', 'AS Roma', 'ROM', 'seriea', 80, '#8E1F2F', '#F0BC42', 'Stadio Olimpico', 'الأولمبيكو'],
  ['ata', 'أتالانتا', 'Atalanta', 'ATA', 'seriea', 82, '#1E71B8', '#000000', 'Gewiss Stadium', 'جيويس ستاديوم'],
  // Bundesliga
  ['bay', 'بايرن ميونخ', 'Bayern Munich', 'BAY', 'bundesliga', 90, '#DC052D', '#FFFFFF', 'Allianz Arena', 'أليانز أرينا'],
  ['b04', 'باير ليفركوزن', 'Bayer Leverkusen', 'B04', 'bundesliga', 86, '#E32221', '#000000', 'BayArena', 'باي أرينا'],
  ['bvb', 'بوروسيا دورتموند', 'Borussia Dortmund', 'BVB', 'bundesliga', 84, '#FDE100', '#000000', 'Signal Iduna Park', 'سيغنال إيدونا بارك'],
  ['rbl', 'لايبزيغ', 'RB Leipzig', 'RBL', 'bundesliga', 82, '#FFFFFF', '#DD0741', 'Red Bull Arena', 'ريد بول أرينا'],
  ['sge', 'آينتراخت فرانكفورت', 'Eintracht Frankfurt', 'SGE', 'bundesliga', 79, '#111111', '#E1000F', 'Deutsche Bank Park', 'دويتشه بنك بارك'],
  // Ligue 1
  ['psg', 'باريس سان جيرمان', 'Paris SG', 'PSG', 'ligue1', 89, '#004170', '#DA291C', 'Parc des Princes', 'حديقة الأمراء'],
  ['mon', 'موناكو', 'AS Monaco', 'MON', 'ligue1', 80, '#E30613', '#FFFFFF', 'Stade Louis II', 'لويس الثاني'],
  ['mar', 'أولمبيك مارسيليا', 'Marseille', 'OM', 'ligue1', 79, '#2FAEE0', '#FFFFFF', 'Vélodrome', 'فيلودروم'],
  ['lyo', 'أولمبيك ليون', 'Lyon', 'OL', 'ligue1', 78, '#FFFFFF', '#14387F', 'Groupama Stadium', 'غروباما'],
  // Saudi Pro League
  ['hil', 'الهلال', 'Al-Hilal', 'HIL', 'spl', 83, '#004B9B', '#FFFFFF', 'Kingdom Arena', 'المملكة أرينا'],
  ['nas', 'النصر', 'Al-Nassr', 'NAS', 'spl', 82, '#FFDB00', '#0038A8', 'Al-Awwal Park', 'الأول بارك'],
  ['itt', 'الاتحاد', 'Al-Ittihad', 'ITT', 'spl', 80, '#F5C400', '#000000', 'King Abdullah City', 'الجوهرة المشعة'],
  ['ahl', 'الأهلي السعودي', 'Al-Ahli Saudi', 'AHL', 'spl', 79, '#006B3F', '#FFFFFF', 'Alinma Stadium', 'ملعب الإنماء'],
  ['qad', 'القادسية', 'Al-Qadsiah', 'QAD', 'spl', 75, '#E31B23', '#FFD100', 'Prince Mohamed', 'الأمير محمد'],
  ['shb', 'الشباب', 'Al-Shabab', 'SHB', 'spl', 74, '#111111', '#FFFFFF', 'Al-Shabab Arena', 'ملعب الشباب'],
  // Portugal
  ['slb', 'بنفيكا', 'Benfica', 'SLB', 'portugal', 81, '#E0001B', '#FFFFFF', 'Estádio da Luz', 'النور'],
  ['fcp', 'بورتو', 'FC Porto', 'FCP', 'portugal', 80, '#003893', '#FFFFFF', 'Estádio do Dragão', 'الدراغاو'],
  ['scp', 'سبورتينغ لشبونة', 'Sporting CP', 'SCP', 'portugal', 82, '#008057', '#FFFFFF', 'José Alvalade', 'ألفالادي'],
  ['bra', 'براغا', 'SC Braga', 'SCB', 'portugal', 75, '#C8102E', '#FFFFFF', 'Municipal de Braga', 'براغا'],
  // Netherlands
  ['psv', 'آيندهوفن', 'PSV Eindhoven', 'PSV', 'eredivisie', 80, '#EE1C25', '#FFFFFF', 'Philips Stadion', 'فيليبس'],
  ['aja', 'أياكس', 'Ajax', 'AJA', 'eredivisie', 79, '#FFFFFF', '#D2122E', 'Johan Cruyff Arena', 'يوهان كرويف'],
  ['fey', 'فينورد', 'Feyenoord', 'FEY', 'eredivisie', 78, '#EE1C25', '#FFFFFF', 'De Kuip', 'دي كويب'],
  // Brazil
  ['fla', 'فلامنغو', 'Flamengo', 'FLA', 'brazil', 80, '#C52613', '#000000', 'Maracanã', 'ماراكانا'],
  ['pal', 'بالميراس', 'Palmeiras', 'PAL', 'brazil', 79, '#006437', '#FFFFFF', 'Allianz Parque', 'أليانز باركي'],
  ['san', 'سانتوس', 'Santos', 'SAN', 'brazil', 75, '#FFFFFF', '#111111', 'Vila Belmiro', 'فيلا بيلميرو'],
  ['cor', 'كورينثيانز', 'Corinthians', 'COR', 'brazil', 76, '#111111', '#FFFFFF', 'Neo Química', 'نيو كيميكا'],
  // Argentina
  ['riv', 'ريفر بليت', 'River Plate', 'RIV', 'argentina', 78, '#FFFFFF', '#D71920', 'Monumental', 'المونومنتال'],
  ['boc', 'بوكا جونيورز', 'Boca Juniors', 'BOC', 'argentina', 77, '#003B7B', '#F3B200', 'La Bombonera', 'لا بومبونيرا'],
  ['rac', 'راسينغ كلوب', 'Racing Club', 'RAC', 'argentina', 74, '#6CABDD', '#FFFFFF', 'El Cilindro', 'إل سيليندرو'],
  // Turkey
  ['gal', 'غلطة سراي', 'Galatasaray', 'GAL', 'turkey', 79, '#A90432', '#FDB912', 'RAMS Park', 'رامز بارك'],
  ['fen', 'فنربخشة', 'Fenerbahçe', 'FEN', 'turkey', 78, '#002D72', '#FFED00', 'Şükrü Saracoğlu', 'شوكرو ساراج أوغلو'],
  ['bjk', 'بشكتاش', 'Beşiktaş', 'BJK', 'turkey', 75, '#111111', '#FFFFFF', 'Tüpraş Stadium', 'توبراش'],
  // Belgium
  ['clb', 'كلوب بروج', 'Club Brugge', 'CLB', 'belgium', 76, '#00519E', '#000000', 'Jan Breydel', 'يان برايدل'],
  ['rsc', 'أندرلخت', 'Anderlecht', 'AND', 'belgium', 73, '#4B2882', '#FFFFFF', 'Lotto Park', 'لوتو بارك'],
  // MLS
  ['mia', 'إنتر ميامي', 'Inter Miami', 'MIA', 'mls', 76, '#F7B5CD', '#111111', 'Chase Stadium', 'تشيس ستاديوم'],
  ['lafc', 'لوس أنجلوس إف سي', 'LAFC', 'LAF', 'mls', 74, '#111111', '#C39E6D', 'BMO Stadium', 'بي إم أو'],
  ['lag', 'لوس أنجلوس غالاكسي', 'LA Galaxy', 'LAG', 'mls', 73, '#FFFFFF', '#00245D', 'Dignity Health', 'ديغنيتي هيلث'],
  // Liga MX
  ['ame', 'كلوب أمريكا', 'Club América', 'AME', 'ligamx', 75, '#FFE600', '#002B7F', 'Estadio Azteca', 'أزتيكا'],
  ['tig', 'تيغريس', 'Tigres UANL', 'TIG', 'ligamx', 73, '#F9C900', '#004A98', 'El Volcán', 'إل فولكان'],
  // Championship
  ['lee', 'ليدز يونايتد', 'Leeds United', 'LEE', 'championship', 74, '#FFFFFF', '#1D428A', 'Elland Road', 'إيلاند رود'],
  ['bur', 'بيرنلي', 'Burnley', 'BUR', 'championship', 73, '#6C1D45', '#99D6EA', 'Turf Moor', 'تيرف مور'],
  ['sun', 'سندرلاند', 'Sunderland', 'SUN', 'championship', 71, '#EB172B', '#FFFFFF', 'Stadium of Light', 'ملعب النور'],
  ['nor', 'نورويتش', 'Norwich City', 'NOR', 'championship', 70, '#FFF200', '#00A650', 'Carrow Road', 'كارو رود'],
  // Scotland
  ['cel', 'سيلتيك', 'Celtic', 'CEL', 'scotland', 74, '#008B45', '#FFFFFF', 'Celtic Park', 'سيلتيك بارك'],
  ['ran', 'رينجرز', 'Rangers', 'RAN', 'scotland', 73, '#0055A4', '#FFFFFF', 'Ibrox Stadium', 'أيبروكس'],
  // UAE
  ['ain', 'العين', 'Al-Ain', 'AIN', 'uae', 73, '#4B2882', '#FFFFFF', 'Hazza bin Zayed', 'هزاع بن زايد'],
  ['shj', 'شباب الأهلي', 'Shabab Al-Ahli', 'SAH', 'uae', 70, '#C8102E', '#000000', 'Rashid Stadium', 'ملعب راشد'],
  // Qatar
  ['sad', 'السد', 'Al-Sadd', 'SAD', 'qatar', 73, '#FFFFFF', '#111111', 'Jassim bin Hamad', 'جاسم بن حمد'],
  ['duh', 'الدحيل', 'Al-Duhail', 'DUH', 'qatar', 71, '#8A1538', '#FFFFFF', 'Abdullah bin Khalifa', 'عبد الله بن خليفة'],
  // Egypt
  ['ahy', 'الأهلي المصري', 'Al Ahly SC', 'ASC', 'egypt', 74, '#D91921', '#FFFFFF', 'Cairo Stadium', 'ستاد القاهرة'],
  ['zam', 'الزمالك', 'Zamalek SC', 'ZAM', 'egypt', 70, '#FFFFFF', '#D91921', 'Cairo Stadium', 'ستاد القاهرة'],
  ['pyr', 'بيراميدز', 'Pyramids FC', 'PYR', 'egypt', 70, '#0055A4', '#FFFFFF', '30 June Stadium', '30 يونيو'],
  // Morocco
  ['wyd', 'الوداد الرياضي', 'Wydad AC', 'WAC', 'morocco', 70, '#D71920', '#FFFFFF', 'Mohammed V', 'مركب محمد الخامس'],
  ['raj', 'الرجاء الرياضي', 'Raja CA', 'RCA', 'morocco', 70, '#007A3D', '#FFFFFF', 'Mohammed V', 'مركب محمد الخامس'],
  // Japan
  ['vis', 'فيسيل كوبي', 'Vissel Kobe', 'VKO', 'jleague', 71, '#9E0B0F', '#FFFFFF', 'Noevir Stadium', 'نوفير'],
  ['kaw', 'كاواساكي فرونتال', 'Kawasaki Frontale', 'KAW', 'jleague', 70, '#009FE3', '#000000', 'Todoroki', 'تودوروكي'],
  // Korea
  ['uls', 'أولسان هيونداي', 'Ulsan HD', 'ULS', 'kleague', 70, '#0047AB', '#FFD100', 'Munsu Stadium', 'مونسو'],
  ['jeon', 'جونبوك موتورز', 'Jeonbuk Motors', 'JBM', 'kleague', 69, '#007A33', '#FFFFFF', 'Jeonju Castle', 'جيونجو'],
  // Greece
  ['oly', 'أولمبياكوس', 'Olympiacos', 'OLY', 'greece', 73, '#E30613', '#FFFFFF', 'Karaiskakis', 'كارايسكاكيس'],
  ['pao', 'باناثينايكوس', 'Panathinaikos', 'PAO', 'greece', 70, '#007A3D', '#FFFFFF', 'OAKA Athens', 'أوكا أثينا'],
  // Swiss / Austria / Denmark
  ['ybb', 'يانغ بويز', 'Young Boys', 'YB', 'swiss', 71, '#FFD100', '#000000', 'Wankdorf', 'وانكدورف'],
  ['sal', 'ريد بول سالزبورغ', 'RB Salzburg', 'SAL', 'austria', 73, '#FFFFFF', '#DD0741', 'Red Bull Arena', 'ريد بول أرينا'],
  ['cph', 'كوبنهاغن', 'FC Copenhagen', 'FCK', 'denmark', 72, '#FFFFFF', '#002D72', 'Parken Stadium', 'باركن'],
  // Colombia / Australia
  ['anl', 'أتلتيكو ناسيونال', 'Atlético Nacional', 'NAL', 'colombia', 70, '#00843D', '#FFFFFF', 'Atanasio Girardot', 'أتاناسيو'],
  ['syd', 'سيدني إف سي', 'Sydney FC', 'SYD', 'aleague', 67, '#6CABDD', '#002B5C', 'Allianz Sydney', 'أليانز سيدني'],
  // Tier 4 Lower & Developing
  ['esp', 'الترجي التونسي', 'Espérance Tunis', 'EST', 'tunisia', 66, '#FFD100', '#D91921', 'Radès Stadium', 'ملعب رادس'],
  ['mca', 'مولودية الجزائر', 'MC Alger', 'MCA', 'algeria', 64, '#00843D', '#D91921', '5 July Stadium', '5 جويلية'],
  ['msd', 'ماميلودي صن داونز', 'Mamelodi Sundowns', 'MSF', 'south_africa', 68, '#FFD100', '#007A3D', 'Loftus Versfeld', 'لوفتوس'],
  ['leg', 'ليغيا وارسو', 'Legia Warsaw', 'LEG', 'poland', 66, '#FFFFFF', '#007A33', 'Polish Army', 'وارسو'],
  ['mff', 'مالمو', 'Malmö FF', 'MFF', 'sweden', 66, '#6CABDD', '#FFFFFF', 'Eleda Stadium', 'إليدا'],
  ['bod', 'بودو غليمت', 'Bodø/Glimt', 'BOD', 'norway', 68, '#FFD100', '#000000', 'Aspmyra', 'أسبميرا'],
  ['dzg', 'دينامو زغرب', 'Dinamo Zagreb', 'DZG', 'croatia', 69, '#0055A4', '#FFFFFF', 'Maksimir', 'ماكسيمير'],
  ['shp', 'شنغهاي بورت', 'Shanghai Port', 'SHP', 'china', 64, '#C8102E', '#000000', 'Pudong Stadium', 'بودونغ'],
  ['mbg', 'موهون باغان', 'Mohun Bagan', 'MBG', 'india', 59, '#7A1C2B', '#006837', 'Salt Lake', 'سولت ليك'],
  ['wrm', 'برادفورد سيتي', 'Bradford City', 'BRA', 'league2', 60, '#7A263A', '#F3B200', 'Valley Parade', 'فالي باريد'],
  ['afc', 'إيه إف سي ويمبلدون', 'AFC Wimbledon', 'WIM', 'league2', 59, '#002D72', '#FFD100', 'Plough Lane', 'بلاو لين'],
  ['fai', 'الفيصلي الأردني', 'Al-Faisaly', 'FAI', 'jordan', 61, '#6CABDD', '#FFFFFF', 'Amman Stadium', 'ستاد عمّان'],
  ['weh', 'الوحدات', 'Al-Wehdat', 'WEH', 'jordan', 61, '#007A3D', '#FFFFFF', 'King Abdullah II', 'الملك عبد الله'],
  ['sho', 'الشرطة العراقي', 'Al-Shorta', 'SHO', 'iraq', 62, '#007A3D', '#FFFFFF', 'Al-Shaab', 'ملعب الشعب'],
  // Tier 5 - Very Weak & Amateur Leagues!
  ['val', 'فاليتا المالطي', 'Valletta FC', 'VAL', 'malta', 52, '#FFFFFF', '#D91921', 'Centenary Stadium', 'سنتيناري'],
  ['hib', 'هيبرنيانز المالطي', 'Hibernians Malta', 'HIB', 'malta', 50, '#111111', '#FFFFFF', 'Tony Bezzina', 'توني بيزينا'],
  ['lin', 'لينكولن ريد إمبس', 'Lincoln Red Imps', 'LRI', 'gibraltar', 47, '#D91921', '#111111', 'Victoria Stadium', 'فيكتوريا'],
  ['bru', 'برونو ماغبايز', "Bruno's Magpies", 'BMG', 'gibraltar', 43, '#111111', '#FFFFFF', 'Victoria Stadium', 'فيكتوريا'],
  ['int_a', 'إنتر إسكالديس', 'Inter Escaldes', 'INT', 'andorra', 47, '#0055A4', '#000000', 'Estadi Comunal', 'إستادي كومونال'],
  ['sju', 'سانت جوليا', 'UE Sant Julià', 'SJU', 'andorra', 44, '#D91921', '#FFFFFF', 'Estadi Comunal', 'إستادي كومونال'],
  ['tfi', 'تري فيوري', 'Tre Fiori', 'TRF', 'sanmarino', 43, '#FFD100', '#0055A4', 'Serravalle', 'سيرافالي'],
  ['mur', 'موراتا سان مارينو', 'SS Murata', 'MUR', 'sanmarino', 40, '#111111', '#FFFFFF', 'Serravalle', 'سيرافالي'],
  ['klk', 'كلاكسيفيك', 'KÍ Klaksvík', 'KIK', 'faroe', 49, '#0055A4', '#FFFFFF', 'Við Djúpumýrar', 'كلاكسيفيك'],
  ['hbt', 'هافنار تورشافن', 'HB Tórshavn', 'HBT', 'faroe', 47, '#D91921', '#111111', 'Gundadalur', 'غوندادالور'],
  ['sun_a', 'فريق الحي الشعبي', 'Dusty Alley FC', 'DAL', 'amateur', 39, '#64748B', '#F59E0B', 'School Dirt Field', 'ملعب المدرسة الترابي'],
  ['sun_b', 'شباب الكراج', 'Sunday Garage FC', 'SGX', 'amateur', 37, '#0F766E', '#FFFFFF', 'City Park Patch', 'حديقة الحي'],
  ['sun_c', 'نجوم الحارة', 'Corner Shop XI', 'CSX', 'amateur', 41, '#B45309', '#111111', 'Gravel Pitch', 'ملعب الحصى'],
];

export const WORLD_CLUBS: WorldClub[] = CLUB_ROWS.map(
  ([id, nameAr, nameEn, shortCode, leagueId, rating, primaryColor, secondaryColor, stadiumEn, stadiumAr]) => ({
    id,
    nameAr,
    nameEn,
    shortCode,
    leagueId,
    rating,
    primaryColor,
    secondaryColor,
    stadiumEn,
    stadiumAr,
  })
);

export const NATIONAL_TEAMS: NationalTeam[] = [
  { id: 'ksa', nameAr: 'السعودية', nameEn: 'Saudi Arabia', flag: '🇸🇦', rating: 75, primaryColor: '#006C35', secondaryColor: '#FFFFFF', shortCode: 'KSA' },
  { id: 'mar', nameAr: 'المغرب', nameEn: 'Morocco', flag: '🇲🇦', rating: 81, primaryColor: '#C1272D', secondaryColor: '#006233', shortCode: 'MAR' },
  { id: 'egy', nameAr: 'مصر', nameEn: 'Egypt', flag: '🇪🇬', rating: 76, primaryColor: '#CE1126', secondaryColor: '#FFFFFF', shortCode: 'EGY' },
  { id: 'alg', nameAr: 'الجزائر', nameEn: 'Algeria', flag: '🇩🇿', rating: 75, primaryColor: '#FFFFFF', secondaryColor: '#006233', shortCode: 'ALG' },
  { id: 'tun', nameAr: 'تونس', nameEn: 'Tunisia', flag: '🇹🇳', rating: 73, primaryColor: '#E70013', secondaryColor: '#FFFFFF', shortCode: 'TUN' },
  { id: 'qat', nameAr: 'قطر', nameEn: 'Qatar', flag: '🇶🇦', rating: 72, primaryColor: '#8A1538', secondaryColor: '#FFFFFF', shortCode: 'QAT' },
  { id: 'uae', nameAr: 'الإمارات', nameEn: 'UAE', flag: '🇦🇪', rating: 71, primaryColor: '#FFFFFF', secondaryColor: '#FF0000', shortCode: 'UAE' },
  { id: 'jor', nameAr: 'الأردن', nameEn: 'Jordan', flag: '🇯🇴', rating: 71, primaryColor: '#FFFFFF', secondaryColor: '#CE1126', shortCode: 'JOR' },
  { id: 'irq', nameAr: 'العراق', nameEn: 'Iraq', flag: '🇮🇶', rating: 72, primaryColor: '#FFFFFF', secondaryColor: '#007A3D', shortCode: 'IRQ' },
  { id: 'ple', nameAr: 'فلسطين', nameEn: 'Palestine', flag: '🇵🇸', rating: 67, primaryColor: '#CE1126', secondaryColor: '#007A3D', shortCode: 'PLE' },
  { id: 'syr', nameAr: 'سوريا', nameEn: 'Syria', flag: '🇸🇾', rating: 66, primaryColor: '#CE1126', secondaryColor: '#FFFFFF', shortCode: 'SYR' },
  { id: 'arg', nameAr: 'الأرجنتين', nameEn: 'Argentina', flag: '🇦🇷', rating: 90, primaryColor: '#74ACDF', secondaryColor: '#FFFFFF', shortCode: 'ARG' },
  { id: 'bra', nameAr: 'البرازيل', nameEn: 'Brazil', flag: '🇧🇷', rating: 87, primaryColor: '#FFDF00', secondaryColor: '#009C3B', shortCode: 'BRA' },
  { id: 'fra', nameAr: 'فرنسا', nameEn: 'France', flag: '🇫🇷', rating: 89, primaryColor: '#002654', secondaryColor: '#FFFFFF', shortCode: 'FRA' },
  { id: 'esp', nameAr: 'إسبانيا', nameEn: 'Spain', flag: '🇪🇸', rating: 89, primaryColor: '#AA151B', secondaryColor: '#F1BF00', shortCode: 'ESP' },
  { id: 'eng', nameAr: 'إنجلترا', nameEn: 'England', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', rating: 87, primaryColor: '#FFFFFF', secondaryColor: '#CE1124', shortCode: 'ENG' },
  { id: 'ger', nameAr: 'ألمانيا', nameEn: 'Germany', flag: '🇩🇪', rating: 85, primaryColor: '#FFFFFF', secondaryColor: '#000000', shortCode: 'GER' },
  { id: 'por', nameAr: 'البرتغال', nameEn: 'Portugal', flag: '🇵🇹', rating: 86, primaryColor: '#E42518', secondaryColor: '#006600', shortCode: 'POR' },
  { id: 'ned', nameAr: 'هولندا', nameEn: 'Netherlands', flag: '🇳🇱', rating: 84, primaryColor: '#F36C21', secondaryColor: '#FFFFFF', shortCode: 'NED' },
  { id: 'ita', nameAr: 'إيطاليا', nameEn: 'Italy', flag: '🇮🇹', rating: 83, primaryColor: '#0066B2', secondaryColor: '#FFFFFF', shortCode: 'ITA' },
  { id: 'bel', nameAr: 'بلجيكا', nameEn: 'Belgium', flag: '🇧🇪', rating: 82, primaryColor: '#E30613', secondaryColor: '#FFD100', shortCode: 'BEL' },
  { id: 'cro', nameAr: 'كرواتيا', nameEn: 'Croatia', flag: '🇭🇷', rating: 81, primaryColor: '#FF0000', secondaryColor: '#FFFFFF', shortCode: 'CRO' },
  { id: 'uru', nameAr: 'أوروغواي', nameEn: 'Uruguay', flag: '🇺🇾', rating: 82, primaryColor: '#55B5E5', secondaryColor: '#111111', shortCode: 'URU' },
  { id: 'col', nameAr: 'كولومبيا', nameEn: 'Colombia', flag: '🇨🇴', rating: 81, primaryColor: '#FCD116', secondaryColor: '#003893', shortCode: 'COL' },
  { id: 'mex', nameAr: 'المكسيك', nameEn: 'Mexico', flag: '🇲🇽', rating: 76, primaryColor: '#006847', secondaryColor: '#FFFFFF', shortCode: 'MEX' },
  { id: 'usa', nameAr: 'أمريكا', nameEn: 'USA', flag: '🇺🇸', rating: 77, primaryColor: '#FFFFFF', secondaryColor: '#002868', shortCode: 'USA' },
  { id: 'jpn', nameAr: 'اليابان', nameEn: 'Japan', flag: '🇯🇵', rating: 80, primaryColor: '#00008B', secondaryColor: '#FFFFFF', shortCode: 'JPN' },
  { id: 'kor', nameAr: 'كوريا الجنوبية', nameEn: 'South Korea', flag: '🇰🇷', rating: 78, primaryColor: '#CD2E3A', secondaryColor: '#0047A0', shortCode: 'KOR' },
  { id: 'sen', nameAr: 'السنغال', nameEn: 'Senegal', flag: '🇸🇳', rating: 79, primaryColor: '#FFFFFF', secondaryColor: '#00853F', shortCode: 'SEN' },
  { id: 'nga', nameAr: 'نيجيريا', nameEn: 'Nigeria', flag: '🇳🇬', rating: 78, primaryColor: '#008751', secondaryColor: '#FFFFFF', shortCode: 'NGA' },
  { id: 'tur', nameAr: 'تركيا', nameEn: 'Turkey', flag: '🇹🇷', rating: 78, primaryColor: '#E30A17', secondaryColor: '#FFFFFF', shortCode: 'TUR' },
  { id: 'aus', nameAr: 'أستراليا', nameEn: 'Australia', flag: '🇦🇺', rating: 75, primaryColor: '#FFD100', secondaryColor: '#00843D', shortCode: 'AUS' },
];

export function getClubById(id: string): WorldClub {
  return WORLD_CLUBS.find((c) => c.id === id) ?? WORLD_CLUBS[WORLD_CLUBS.length - 1];
}

export function getLeagueById(id: string): WorldLeague {
  return WORLD_LEAGUES.find((l) => l.id === id) ?? WORLD_LEAGUES[WORLD_LEAGUES.length - 1];
}

export function getNationalTeamById(id: string): NationalTeam {
  return NATIONAL_TEAMS.find((n) => n.id === id) ?? NATIONAL_TEAMS[0];
}

const NAME_POOLS: Record<WorldLeague['region'], string[]> = {
  europe: ['Lucas', 'Mateo', 'Hugo', 'Leo', 'Marco', 'Noah', 'Felix', 'Jonas', 'David', 'Daniel', 'Andre', 'Stefan', 'Ruben', 'Viktor', 'Pablo', 'Tomás', 'Enzo', 'Julian', 'Nico', 'Rafael', 'Kieran', 'Alex'],
  south_america: ['Gabriel', 'Thiago', 'Matheus', 'Felipe', 'Bruno', 'Diego', 'Lautaro', 'Julián', 'Enzo', 'Nicolás', 'Lucas', 'Pedro', 'Rafael', 'Vini', 'Gustavo', 'Rodrigo', 'Camilo', 'Santiago'],
  arab_mena: ['Salem', 'Faisal', 'Omar', 'Khalid', 'Yasser', 'Tariq', 'Hassan', 'Ziad', 'Fares', 'Nasser', 'Majed', 'Sami', 'Hamza', 'Karim', 'Rami', 'Bader', 'Nawaf', 'Yousef', 'Amr', 'Tarek'],
  asia: ['Kenji', 'Haruto', 'Takumi', 'Sora', 'Min-jun', 'Ji-hoon', 'Hyun', 'Daiki', 'Yuki', 'Riku', 'Sunil', 'Wei', 'Jun', 'Kaito', 'Liam', 'Jack'],
  north_america: ['Mateo', 'Tyler', 'Diego', 'Jordan', 'Christian', 'Carlos', 'Luis', 'Alex', 'Noah', 'Gavin', 'Raúl', 'Marco', 'David', 'Julian'],
  africa: ['Youssef', 'Achraf', 'Sadio', 'Victor', 'Kalidou', 'Amine', 'Riyad', 'Sofiane', 'Ismael', 'Boulaye', 'Mohamed', 'Tariq', 'Koffi', 'Samuel'],
  weak_world: ['Bob', 'Sam', 'Tony', 'Marco', 'Joe', 'Ben', 'Dan', 'Tim', 'Pat', 'Max', 'Ray', 'Leo', 'Ali', 'Gus', 'Ken', 'Ed'],
};

const SLOT_POSITIONS: Array<SquadPlayer['position']> = ['GK', 'LB', 'CB', 'CB', 'RB', 'CM', 'CM', 'CAM', 'LW', 'ST', 'RW'];
const SLOT_NUMBERS = [1, 3, 4, 5, 2, 8, 6, 10, 11, 9, 7];

function seededHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function generateClubSquad(
  club: WorldClub,
  user?: { name: string; position: CareerPosition; overall: number }
): SquadPlayer[] {
  const league = getLeagueById(club.leagueId);
  const pool = NAME_POOLS[league.region];
  const baseSeed = seededHash(club.id);
  let userPlaced = false;

  return SLOT_POSITIONS.map((pos, idx) => {
    const h = seededHash(`${club.id}_${idx}`);
    const variance = (h % 9) - 4;
    const isUserSlot = Boolean(user && !userPlaced && pos === user.position);
    if (isUserSlot) userPlaced = true;

    return {
      id: `${club.id}-p-${idx}`,
      name: isUserSlot && user ? user.name : `${pool[(baseSeed + idx * 7 + (h % 5)) % pool.length]}`,
      position: pos,
      number: isUserSlot ? 10 : SLOT_NUMBERS[idx],
      rating: isUserSlot && user ? user.overall : Math.max(35, Math.min(96, club.rating + variance)),
      isUser: isUserSlot,
    };
  });
}

export function computeDifficulty(playerTeamRating: number, oppRating: number): MatchDifficultyMeta {
  const diff = oppRating - playerTeamRating;
  if (diff <= -8) {
    return { key: 'easy', labelAr: 'سهلة', labelEn: 'Easy', colorClass: 'text-emerald-600 dark:text-emerald-400' };
  }
  if (diff <= 3) {
    return { key: 'balanced', labelAr: 'متوازنة', labelEn: 'Balanced', colorClass: 'text-sky-600 dark:text-sky-400' };
  }
  if (diff <= 11) {
    return { key: 'hard', labelAr: 'صعبة', labelEn: 'Hard', colorClass: 'text-amber-600 dark:text-amber-400' };
  }
  return { key: 'extreme', labelAr: 'نارية', labelEn: 'Extreme', colorClass: 'text-rose-600 dark:text-rose-400' };
}

export function buildNextFixture(
  clubId: string,
  natId: string,
  nextMatchNumber: number,
  userOverall: number
): MatchFixture {
  const club = getClubById(clubId);
  const league = getLeagueById(club.leagueId);
  const nat = getNationalTeamById(natId);
  const isHome = nextMatchNumber % 2 === 1;
  const isInternational = nextMatchNumber % 6 === 0;

  if (isInternational) {
    const rivals = NATIONAL_TEAMS.filter((n) => n.id !== nat.id);
    const rival = rivals[Math.floor(Math.random() * rivals.length)];
    const teamRating = Math.round((nat.rating * 3 + userOverall) / 4);
    return {
      id: `fix-${nextMatchNumber}-${rival.id}`,
      matchNumber: nextMatchNumber,
      isInternational: true,
      isHome,
      opponentId: rival.id,
      opponentNameAr: rival.nameAr,
      opponentNameEn: rival.nameEn,
      opponentShort: rival.shortCode,
      opponentRating: rival.rating,
      opponentPrimary: rival.primaryColor,
      opponentSecondary: rival.secondaryColor,
      opponentFlag: rival.flag,
      leagueNameAr: 'تصفيات دولية (المنتخب)',
      leagueNameEn: 'International Match',
      stadiumNameAr: isHome ? 'الملعب الوطني' : `ملعب ${rival.nameAr}`,
      stadiumNameEn: isHome ? 'National Stadium' : `${rival.nameEn} Arena`,
      playerTeamRating: teamRating,
      playerPrimary: nat.primaryColor,
      playerSecondary: nat.secondaryColor,
      playerTeamNameAr: nat.nameAr,
      playerTeamNameEn: nat.nameEn,
      playerTeamShort: nat.shortCode,
      difficulty: computeDifficulty(teamRating, rival.rating),
    };
  }

  // Mix of same-league opponents, easier games, and tough cup ties!
  const sameLeague = WORLD_CLUBS.filter((c) => c.leagueId === club.leagueId && c.id !== club.id);
  const nearRating = WORLD_CLUBS.filter((c) => c.id !== club.id && Math.abs(c.rating - club.rating) <= 10);
  const harderPool = WORLD_CLUBS.filter((c) => c.id !== club.id && c.rating >= club.rating + 4 && c.rating <= club.rating + 18);
  const easierPool = WORLD_CLUBS.filter((c) => c.id !== club.id && c.rating <= club.rating - 4 && c.rating >= club.rating - 18);

  const roll = Math.random();
  let oppPool: WorldClub[];
  let compAr = league.nameAr;
  let compEn = league.nameEn;

  if (roll < 0.45 && sameLeague.length > 0) {
    oppPool = sameLeague;
  } else if (roll < 0.68 && harderPool.length > 0) {
    oppPool = harderPool;
    compAr = 'مواجهة كأس / بطولة قارية';
    compEn = 'Cup / Continental Clash';
  } else if (roll < 0.88 && easierPool.length > 0) {
    oppPool = easierPool;
    compAr = 'كأس محلي';
    compEn = 'Domestic Cup';
  } else {
    oppPool = nearRating.length > 0 ? nearRating : WORLD_CLUBS.filter((c) => c.id !== club.id);
  }

  const opp = oppPool[Math.floor(Math.random() * oppPool.length)];
  const playerTeamRating = Math.round((club.rating * 3 + userOverall) / 4);

  return {
    id: `fix-${nextMatchNumber}-${opp.id}`,
    matchNumber: nextMatchNumber,
    isInternational: false,
    isHome,
    opponentId: opp.id,
    opponentNameAr: opp.nameAr,
    opponentNameEn: opp.nameEn,
    opponentShort: opp.shortCode,
    opponentRating: opp.rating,
    opponentPrimary: opp.primaryColor,
    opponentSecondary: opp.secondaryColor,
    leagueNameAr: compAr,
    leagueNameEn: compEn,
    stadiumNameAr: isHome ? club.stadiumAr : opp.stadiumAr,
    stadiumNameEn: isHome ? club.stadiumEn : opp.stadiumEn,
    playerTeamRating,
    playerPrimary: club.primaryColor,
    playerSecondary: club.secondaryColor,
    playerTeamNameAr: club.nameAr,
    playerTeamNameEn: club.nameEn,
    playerTeamShort: club.shortCode,
    difficulty: computeDifficulty(playerTeamRating, opp.rating),
  };
}

export function createNewCareer(
  playerName: string,
  position: CareerPosition,
  nationalityId: string,
  startingClubId: string
): CareerState {
  const club = getClubById(startingClubId);
  const startOverall = Math.max(58, Math.min(76, Math.round(club.rating - 3)));
  return {
    playerName: playerName.trim() || 'Striker',
    position,
    nationalityId,
    clubId: club.id,
    overall: startOverall,
    xp: 0,
    seasonNumber: 1,
    matchesPlayed: 0,
    matchesInWindow: 0,
    goals: 0,
    assists: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    internationalCaps: 0,
    internationalGoals: 0,
    internationalAssists: 0,
    dribblesTotal: 0,
    ratingSum: 0,
    seasonPoints: 0,
    seasonMatches: 0,
    history: [],
    transfers: [],
    trophies: [],
    pendingOffers: null,
    lastMatch: null,
    nextFixture: buildNextFixture(club.id, nationalityId, 1, startOverall),
  };
}

export function simulateMatch(state: CareerState): {
  goals: number;
  assists: number;
  teamScore: number;
  oppScore: number;
  rating: number;
  dribbles: number;
} {
  const fix = state.nextFixture;
  const edge = (fix.playerTeamRating - fix.opponentRating) / 14;
  const homeBonus = fix.isHome ? 0.25 : -0.1;

  const expectedFor = Math.max(0.4, 1.55 + edge * 1.15 + homeBonus + (state.overall - 70) * 0.025);
  const expectedAgainst = Math.max(0.35, 1.35 - edge * 1.05 - homeBonus * 0.5);

  const poisson = (lambda: number) => {
    let L = Math.exp(-Math.min(5, lambda));
    let k = 0;
    let p = 1;
    do {
      k++;
      p *= Math.random();
    } while (p > L && k < 8);
    return k - 1;
  };

  const teamScore = poisson(expectedFor);
  const oppScore = poisson(expectedAgainst);

  // Player's share of goals/assists depends on position + overall
  const posGoalShare: Record<CareerPosition, number> = {
    ST: 0.48,
    LW: 0.36,
    RW: 0.36,
    CAM: 0.28,
    CM: 0.16,
    CB: 0.06,
    GK: 0.03,
  };
  const posAssistShare: Record<CareerPosition, number> = {
    ST: 0.18,
    LW: 0.3,
    RW: 0.3,
    CAM: 0.42,
    CM: 0.28,
    CB: 0.07,
    GK: 0.06,
  };

  let goals = 0;
  let assists = 0;
  for (let i = 0; i < teamScore; i++) {
    const r = Math.random();
    if (r < posGoalShare[state.position] * (0.75 + (state.overall - 60) * 0.015)) {
      goals++;
    } else if (r > 1 - posAssistShare[state.position] * (0.8 + (state.overall - 60) * 0.01)) {
      assists++;
    }
  }

  const dribbles = Math.max(0, Math.round(Math.random() * (state.position === 'CB' ? 2 : 5)));
  const outcomeBonus = teamScore > oppScore ? 0.7 : teamScore === oppScore ? 0.1 : -0.65;
  const rating = Number(
    Math.max(4.5, Math.min(10, 6.2 + goals * 1.15 + assists * 0.75 + outcomeBonus + (Math.random() - 0.5) * 0.9)).toFixed(1)
  );

  return { goals, assists, teamScore, oppScore, rating, dribbles };
}

export function generateTransferOffers(state: CareerState): TransferOffer[] {
  const club = getClubById(state.clubId);
  const recent = state.history.slice(0, 25);
  const count = Math.max(1, recent.length);
  const goals25 = recent.reduce((s, m) => s + m.goals, 0);
  const assists25 = recent.reduce((s, m) => s + m.assists, 0);
  const avgRating = recent.reduce((s, m) => s + m.rating, 0) / count;
  const gaPerGame = (goals25 + assists25) / count;

  let minR = club.rating - 4;
  let maxR = club.rating + 4;
  let reasonAr = 'أداء متوازن يجذب أندية بمستوى قريب من ناديك.';
  let reasonEn = 'Steady performances earned lateral-tier interest.';

  if (gaPerGame >= 1.25 || avgRating >= 8.35) {
    minR = Math.min(88, Math.max(82, club.rating + 8));
    maxR = 93;
    reasonAr = 'أداء خارق! عمالقة العالم يتنافسون للتوقيع معك.';
    reasonEn = 'World-class form! Global giants want your signature.';
  } else if (gaPerGame >= 0.85 || avgRating >= 7.7) {
    minR = Math.min(84, club.rating + 4);
    maxR = Math.min(91, club.rating + 13);
    reasonAr = 'موسم رائع بأرقام مميزة يفتح لك أبواب أندية أقوى.';
    reasonEn = 'Strong output earned offers from bigger clubs.';
  } else if (gaPerGame >= 0.45 || avgRating >= 6.9) {
    minR = Math.max(45, club.rating - 2);
    maxR = Math.min(86, club.rating + 6);
    reasonAr = 'مستوى جيد يبقيك مطلوباً لدى أندية منافسة.';
    reasonEn = 'Solid form keeps competitive clubs interested.';
  } else if (gaPerGame < 0.14 || avgRating < 5.95) {
    // Terrible performance -> VERY weak leagues!
    minR = 35;
    maxR = 52;
    reasonAr = 'أداء ضعيف جداً! العروض فقط من أضعف الدوريات في العالم.';
    reasonEn = 'Struggling form — only weak lower-tier leagues came calling.';
  } else {
    minR = Math.max(38, club.rating - 14);
    maxR = Math.max(50, club.rating - 3);
    reasonAr = 'انخفاض في الأداء تسبب بعروض من أندية أضعف.';
    reasonEn = 'A dip in form brought offers from weaker divisions.';
  }

  let pool = WORLD_CLUBS.filter((c) => c.id !== club.id && c.rating >= minR && c.rating <= maxR);
  if (pool.length < 3) {
    pool = [...WORLD_CLUBS]
      .filter((c) => c.id !== club.id)
      .sort((a, b) => Math.abs(a.rating - (minR + maxR) / 2) - Math.abs(b.rating - (minR + maxR) / 2))
      .slice(0, 6);
  }

  const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, 3);
  return shuffled.map((offerClub) => {
    const lg = getLeagueById(offerClub.leagueId);
    const wageK = Math.max(1, Math.round(Math.pow(Math.max(1, offerClub.rating - 34), 1.65) * 0.42));
    return { club: offerClub, league: lg, reasonAr, reasonEn, wageK };
  });
}

export function applyMatchOutcome(
  state: CareerState,
  outcome: {
    goals: number;
    assists: number;
    teamScore: number;
    oppScore: number;
    rating: number;
    dribbles: number;
    playedManually: boolean;
  }
): CareerState {
  const fix = state.nextFixture;
  const result: 'W' | 'D' | 'L' =
    outcome.teamScore > outcome.oppScore ? 'W' : outcome.teamScore === outcome.oppScore ? 'D' : 'L';
  const nextNumber = state.matchesPlayed + 1;

  const rec: MatchRecord = {
    id: `m-${nextNumber}-${Date.now()}`,
    matchNumber: nextNumber,
    clubId: state.clubId,
    clubNameAr: fix.playerTeamNameAr,
    clubNameEn: fix.playerTeamNameEn,
    opponentNameAr: fix.opponentNameAr,
    opponentNameEn: fix.opponentNameEn,
    isInternational: fix.isInternational,
    teamScore: outcome.teamScore,
    oppScore: outcome.oppScore,
    goals: outcome.goals,
    assists: outcome.assists,
    rating: outcome.rating,
    dribbles: outcome.dribbles,
    playedManually: outcome.playedManually,
    result,
  };

  // Player progression from match rating + G/A
  const gainedXp = Math.max(
    4,
    Math.round(outcome.goals * 26 + outcome.assists * 18 + outcome.dribbles * 5 + (outcome.rating - 5.5) * 14 + (outcome.playedManually ? 18 : 0))
  );
  let newXp = state.xp + gainedXp;
  let newOverall = state.overall;
  while (newXp >= 100 && newOverall < 99) {
    newXp -= 100;
    newOverall += 1;
  }

  const nextWindow = state.matchesInWindow + 1;
  const seasonPts = state.seasonPoints + (fix.isInternational ? 0 : result === 'W' ? 3 : result === 'D' ? 1 : 0);
  const seasonMs = state.seasonMatches + (fix.isInternational ? 0 : 1);

  const newTrophies = [...state.trophies];
  const club = getClubById(state.clubId);
  let seasonNumber = state.seasonNumber;
  let finalPts = seasonPts;
  let finalMs = seasonMs;
  let pendingOffers = state.pendingOffers;

  const updatedState: CareerState = {
    ...state,
    overall: newOverall,
    xp: newXp,
    matchesPlayed: nextNumber,
    matchesInWindow: nextWindow,
    goals: state.goals + outcome.goals,
    assists: state.assists + outcome.assists,
    wins: state.wins + (result === 'W' ? 1 : 0),
    draws: state.draws + (result === 'D' ? 1 : 0),
    losses: state.losses + (result === 'L' ? 1 : 0),
    internationalCaps: state.internationalCaps + (fix.isInternational ? 1 : 0),
    internationalGoals: state.internationalGoals + (fix.isInternational ? outcome.goals : 0),
    internationalAssists: state.internationalAssists + (fix.isInternational ? outcome.assists : 0),
    dribblesTotal: state.dribblesTotal + outcome.dribbles,
    ratingSum: Number((state.ratingSum + outcome.rating).toFixed(2)),
    seasonPoints: finalPts,
    seasonMatches: finalMs,
    history: [rec, ...state.history].slice(0, 120),
    lastMatch: rec,
    trophies: newTrophies,
    pendingOffers,
    nextFixture: buildNextFixture(state.clubId, state.nationalityId, nextNumber + 1, newOverall),
  };

  if (nextWindow >= 25) {
    const recent25 = updatedState.history.slice(0, 25);
    const recentGoals = recent25.reduce((s, m) => s + m.goals, 0);
    if (seasonPts >= 42) {
      const lg = getLeagueById(club.leagueId);
      newTrophies.push({
        id: `tr-lg-${seasonNumber}-${Date.now()}`,
        titleAr: `بطل ${lg.nameAr}`,
        titleEn: `${lg.nameEn} Champion`,
        seasonNumber,
        clubOrCountry: club.nameEn,
      });
    }
    if (recentGoals >= 18) {
      newTrophies.push({
        id: `tr-gb-${seasonNumber}-${Date.now()}`,
        titleAr: 'الحذاء الذهبي (هدّاف الموسم)',
        titleEn: 'Golden Boot',
        seasonNumber,
        clubOrCountry: `${recentGoals} G`,
      });
    }
    updatedState.seasonNumber = seasonNumber + 1;
    updatedState.seasonPoints = 0;
    updatedState.seasonMatches = 0;
    updatedState.trophies = newTrophies;
    updatedState.pendingOffers = generateTransferOffers(updatedState);
  }

  return updatedState;
}

export function acceptTransferOffer(state: CareerState, offer: TransferOffer): CareerState {
  const fromClub = getClubById(state.clubId);
  const transfer: TransferRecord = {
    matchNumber: state.matchesPlayed,
    fromClubNameAr: fromClub.nameAr,
    fromClubNameEn: fromClub.nameEn,
    toClubNameAr: offer.club.nameAr,
    toClubNameEn: offer.club.nameEn,
    leagueNameAr: offer.league.nameAr,
    leagueNameEn: offer.league.nameEn,
    tier: offer.league.tier,
  };
  return {
    ...state,
    clubId: offer.club.id,
    matchesInWindow: 0,
    pendingOffers: null,
    transfers: [transfer, ...state.transfers],
    nextFixture: buildNextFixture(offer.club.id, state.nationalityId, state.matchesPlayed + 1, state.overall),
  };
}

export function declineAllOffers(state: CareerState): CareerState {
  return {
    ...state,
    matchesInWindow: 0,
    pendingOffers: null,
  };
}

export function loadCareerState(): CareerState | null {
  try {
    const raw = localStorage.getItem(CAREER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CareerState;
    if (!parsed || !parsed.playerName || !parsed.clubId || !parsed.nextFixture) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveCareerState(state: CareerState | null): void {
  try {
    if (!state) localStorage.removeItem(CAREER_STORAGE_KEY);
    else localStorage.setItem(CAREER_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function getTierLabel(tier: LeagueTier, lang: Language): string {
  if (lang === 'ar') {
    if (tier === 1) return 'المستوى 1 — النخبة';
    if (tier === 2) return 'المستوى 2 — قوي';
    if (tier === 3) return 'المستوى 3 — تنافسي';
    if (tier === 4) return 'المستوى 4 — متوسط/أدنى';
    return 'المستوى 5 — ضعيف جداً';
  }
  if (tier === 1) return 'Tier 1 — Elite';
  if (tier === 2) return 'Tier 2 — Strong';
  if (tier === 3) return 'Tier 3 — Competitive';
  if (tier === 4) return 'Tier 4 — Lower';
  return 'Tier 5 — Amateur/Weak';
}
