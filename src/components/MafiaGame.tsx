import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Eye,
  EyeOff,
  Flame,
  GraduationCap,
  HeartPulse,
  Moon,
  Plus,
  Rocket,
  RotateCcw,
  Search,
  ShieldAlert,
  Skull,
  Sparkles,
  Sun,
  Trash2,
  Trophy,
  UserCheck,
  Users,
  Vote,
  Zap,
} from 'lucide-react';
import type { Language } from '../types';

interface MafiaGameProps {
  lang: Language;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onBack: () => void;
}

type RoleId = 'mafia' | 'doctor' | 'detective' | 'citizen';

interface MafiaTheme {
  id: string;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  gradient: string;
  accent: string;
  roles: Record<RoleId, { ar: string; en: string; descAr: string; descEn: string }>;
  nightLabelAr: string;
  nightLabelEn: string;
  Icon: typeof Building2;
}

interface PlayerEntry {
  id: string;
  name: string;
  role: RoleId;
  alive: boolean;
}

type Phase =
  | 'SETUP'
  | 'REVEAL_HANDOFF'
  | 'REVEAL_CARD'
  | 'NIGHT_MAFIA'
  | 'NIGHT_DOCTOR'
  | 'NIGHT_DETECTIVE'
  | 'DAWN'
  | 'DAY_VOTE'
  | 'VOTE_RESULT'
  | 'GAME_OVER';

const THEMES: MafiaTheme[] = [
  {
    id: 'city',
    titleAr: 'المدينة الكلاسيكية',
    titleEn: 'Classic City',
    descAr: 'عصابات ليلية، طبيب طوارئ ومحقق شرطة.',
    descEn: 'Midnight syndicate, ER doctor, and detective.',
    gradient: 'from-slate-800 via-rose-950 to-slate-950',
    accent: 'text-rose-400',
    nightLabelAr: 'حلّ الليل على المدينة...',
    nightLabelEn: 'Night falls over the city...',
    Icon: Building2,
    roles: {
      mafia: { ar: 'مافيا', en: 'Mafia', descAr: 'اتفق مع فريقك واختر ضحية كل ليلة.', descEn: 'Eliminate one citizen each night.' },
      doctor: { ar: 'طبيب', en: 'Doctor', descAr: 'اختر شخصاً واحداً لحمايته من المافيا.', descEn: 'Save one player from attack each night.' },
      detective: { ar: 'محقق', en: 'Detective', descAr: 'اكشف هوية لاعب واحد كل ليلة.', descEn: 'Inspect one player’s true alignment.' },
      citizen: { ar: 'مواطن', en: 'Citizen', descAr: 'ناقش وراقب واصوّت لإخراج المافيا.', descEn: 'Deduce and vote out the Mafia.' },
    },
  },
  {
    id: 'school',
    titleAr: 'المدرسة الثانوية',
    titleEn: 'High School',
    descAr: 'مشاغبون، مرشد طلابي، وعريف فصل يكتشف الأسرار.',
    descEn: 'Troublemakers, counselor, and hall monitor.',
    gradient: 'from-indigo-900 via-sky-900 to-slate-950',
    accent: 'text-sky-400',
    nightLabelAr: 'رنّ جرس نهاية الدوام...',
    nightLabelEn: 'After-school detention begins...',
    Icon: GraduationCap,
    roles: {
      mafia: { ar: 'مشاغب', en: 'Troublemaker', descAr: 'اختر طالباً لإخراجه من المسابقة سراً.', descEn: 'Prank one student out each night.' },
      doctor: { ar: 'مرشد طلابي', en: 'Counselor', descAr: 'دافع عن طالب واحمه من الإقصاء.', descEn: 'Protect one student each night.' },
      detective: { ar: 'عريف الفصل', en: 'Hall Monitor', descAr: 'فتّش عن المشاغبين كل جولة.', descEn: 'Check if a student is a troublemaker.' },
      citizen: { ar: 'طالب', en: 'Student', descAr: 'شارك بالتصويت لكشف المشاغبين.', descEn: 'Discuss and vote out troublemakers.' },
    },
  },
  {
    id: 'space',
    titleAr: 'محطة الفضاء',
    titleEn: 'Space Station',
    descAr: 'مخترقون فضائيون، مهندس دروع وضابط رادار.',
    descEn: 'Impostors, shield engineer, and scanner officer.',
    gradient: 'from-slate-950 via-cyan-950 to-indigo-950',
    accent: 'text-cyan-400',
    nightLabelAr: 'تفعيل وضع السكون بالمحطة...',
    nightLabelEn: 'Station enters cryo-lockdown...',
    Icon: Rocket,
    roles: {
      mafia: { ar: 'مُخترِق (إمبوستر)', en: 'Impostor', descAr: 'عطّل أنظمة أحد أفراد الطاقم ليلاً.', descEn: 'Sabotage one crew member per cycle.' },
      doctor: { ar: 'مهندس الدروع', en: 'Shield Engineer', descAr: 'فعّل درع الحماية لعضو واحد.', descEn: 'Shield one crew member tonight.' },
      detective: { ar: 'ضابط الرادار', en: 'Scanner', descAr: 'افحص الإشارة الحيوية لأي لاعب.', descEn: 'Scan a player for alien traces.' },
      citizen: { ar: 'رائد فضاء', en: 'Crewmate', descAr: 'راقب التصرفات واصوّت لإبعاد المخترق.', descEn: 'Find and eject the impostors.' },
    },
  },
  {
    id: 'zombie',
    titleAr: 'نهاية العالم (زومبي)',
    titleEn: 'Zombie Outbreak',
    descAr: 'مصابون يختبئون بين الناجين ومختص مصل وقنّاص.',
    descEn: 'Infected among survivors, medic, and scout.',
    gradient: 'from-emerald-950 via-stone-900 to-slate-950',
    accent: 'text-emerald-400',
    nightLabelAr: 'السكون يلفّ المخيم ليلاً...',
    nightLabelEn: 'Darkness covers the survivor camp...',
    Icon: Skull,
    roles: {
      mafia: { ar: 'زومبي متخفّي', en: 'Infected', descAr: 'هاجم أحد الناجين في الظلام.', descEn: 'Infect one survivor each night.' },
      doctor: { ar: 'طبيب المصل', en: 'Medic', descAr: 'عالج ناجياً واحمه من العدوى.', descEn: 'Inject antidote to protect one player.' },
      detective: { ar: 'كشّاف', en: 'Scout', descAr: 'تأكد من سلامة أحد اللاعبين.', descEn: 'Check if someone is infected.' },
      citizen: { ar: 'ناجي', en: 'Survivor', descAr: 'تعاون لكشف المصابين قبل فوات الأوان.', descEn: 'Expose the infected during the day.' },
    },
  },
  {
    id: 'cyber',
    titleAr: 'السرقة الإلكترونية',
    titleEn: 'Cyber Heist',
    descAr: 'هاكرز متسللون، خبير جدار حماية ومتتبع IP.',
    descEn: 'Rogue hackers, firewall expert, and tracer.',
    gradient: 'from-fuchsia-950 via-slate-900 to-violet-950',
    accent: 'text-fuchsia-400',
    nightLabelAr: 'انقطع الاتصال بالسيرفر الرئيسي...',
    nightLabelEn: 'Mainframe firewall cycling offline...',
    Icon: Zap,
    roles: {
      mafia: { ar: 'هاكر', en: 'Hacker', descAr: 'اختَرِق حساب أحد أعضاء الفريق ليلاً.', descEn: 'Knock one node offline tonight.' },
      doctor: { ar: 'خبير حماية', en: 'Firewall', descAr: 'حصّن حساباً واحداً ضد الاختراق.', descEn: 'Patch and guard one account.' },
      detective: { ar: 'متعقّب IP', en: 'Tracer', descAr: 'اكشف إذا كان اللاعب هاكر أم نظيف.', descEn: 'Trace a node for malware.' },
      citizen: { ar: 'مبرمج', en: 'Developer', descAr: 'اكتشف المتسللين في الاجتماع الصباحي.', descEn: 'Vote out rogue hackers.' },
    },
  },
  {
    id: 'desert',
    titleAr: 'مملكة الصحراء',
    titleEn: 'Desert Kingdom',
    descAr: 'جواسيس القافلة، حكيم الواحة وفارس الكشّاف.',
    descEn: 'Caravan spies, oasis healer, and royal scout.',
    gradient: 'from-amber-950 via-orange-950 to-stone-950',
    accent: 'text-amber-400',
    nightLabelAr: 'نجوم الصحراء تضيء القافلة...',
    nightLabelEn: 'Stars rise over the caravan...',
    Icon: Flame,
    roles: {
      mafia: { ar: 'جاسوس', en: 'Spy', descAr: 'أوقع بأحد أفراد القافلة تحت جنح الليل.', descEn: 'Ambush one traveler under cover of night.' },
      doctor: { ar: 'حكيم الواحة', en: 'Healer', descAr: 'داوِ وأمّن مسافراً واحداً الليلة.', descEn: 'Shelter one traveler tonight.' },
      detective: { ar: 'فارس القصر', en: 'Royal Scout', descAr: 'تحقّق من ولاء أحد المسافرين.', descEn: 'Verify a traveler’s loyalty.' },
      citizen: { ar: 'رحّالة', en: 'Traveler', descAr: 'احكم بالحق وصوّت لكشف الجواسيس.', descEn: 'Spot the spies in council.' },
    },
  },
];

function defaultPlayerNames(isAr: boolean): string[] {
  return isAr
    ? ['لاعب 1', 'لاعب 2', 'لاعب 3', 'لاعب 4', 'لاعب 5', 'لاعب 6']
    : ['Player 1', 'Player 2', 'Player 3', 'Player 4', 'Player 5', 'Player 6'];
}

function getMafiaCount(playerCount: number): number {
  if (playerCount >= 9) return 3;
  if (playerCount >= 6) return 2;
  return 1;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function playTone(enabled: boolean, freq: number, dur = 0.12): void {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur + 0.02);
    window.setTimeout(() => ctx.close().catch(() => {}), (dur + 0.1) * 1000);
  } catch {
    // Ignore audio errors
  }
}

export function MafiaGame({ lang, soundEnabled, onBack }: MafiaGameProps) {
  const isAr = lang === 'ar';
  const BackArrow = isAr ? ArrowRight : ArrowLeft;

  const [themeId, setThemeId] = useState<string>('city');
  const [names, setNames] = useState<string[]>(() => defaultPlayerNames(isAr));
  const [newName, setNewName] = useState('');
  const [includeDoctor, setIncludeDoctor] = useState(true);
  const [includeDetective, setIncludeDetective] = useState(true);

  const [phase, setPhase] = useState<Phase>('SETUP');
  const [players, setPlayers] = useState<PlayerEntry[]>([]);
  const [round, setRound] = useState(1);
  const [revealIndex, setRevealIndex] = useState(0);

  const [mafiaTargetId, setMafiaTargetId] = useState<string | null>(null);
  const [doctorTargetId, setDoctorTargetId] = useState<string | null>(null);
  const [detectiveTargetId, setDetectiveTargetId] = useState<string | null>(null);
  const [detectiveChecked, setDetectiveChecked] = useState(false);

  const [dawnSummary, setDawnSummary] = useState<{ killedName: string | null; saved: boolean } | null>(null);
  const [voteResultText, setVoteResultText] = useState<{ name: string; role: RoleId } | null>(null);
  const [winner, setWinner] = useState<'mafia' | 'citizens' | null>(null);

  const theme = useMemo(() => THEMES.find((t) => t.id === themeId) ?? THEMES[0], [themeId]);
  const alivePlayers = useMemo(() => players.filter((p) => p.alive), [players]);
  const aliveMafia = useMemo(() => alivePlayers.filter((p) => p.role === 'mafia'), [alivePlayers]);
  const aliveCitizens = useMemo(() => alivePlayers.filter((p) => p.role !== 'mafia'), [alivePlayers]);
  const doctorAlive = useMemo(() => alivePlayers.some((p) => p.role === 'doctor'), [alivePlayers]);
  const detectiveAlive = useMemo(() => alivePlayers.some((p) => p.role === 'detective'), [alivePlayers]);

  const roleMeta = (role: RoleId) => theme.roles[role];
  const mafiaCountPreview = getMafiaCount(names.length);

  const addPlayer = () => {
    if (names.length >= 10) return;
    const trimmed = newName.trim();
    const label = trimmed || (isAr ? `لاعب ${names.length + 1}` : `Player ${names.length + 1}`);
    setNames((prev) => [...prev, label]);
    setNewName('');
    playTone(soundEnabled, 520, 0.08);
  };

  const removePlayer = (idx: number) => {
    if (names.length <= 4) return;
    setNames((prev) => prev.filter((_, i) => i !== idx));
  };

  const updatePlayerName = (idx: number, val: string) => {
    setNames((prev) => prev.map((n, i) => (i === idx ? val : n)));
  };

  const checkWin = (list: PlayerEntry[]): 'mafia' | 'citizens' | null => {
    const alive = list.filter((p) => p.alive);
    const m = alive.filter((p) => p.role === 'mafia').length;
    const c = alive.length - m;
    if (m === 0) return 'citizens';
    if (m >= c) return 'mafia';
    return null;
  };

  const startGame = () => {
    if (names.length < 4) return;
    const cleanNames = names.map((n, i) => n.trim() || (isAr ? `لاعب ${i + 1}` : `Player ${i + 1}`));
    const mCount = getMafiaCount(cleanNames.length);
    const pool: RoleId[] = [];
    for (let i = 0; i < mCount; i++) pool.push('mafia');
    if (includeDoctor && pool.length < cleanNames.length) pool.push('doctor');
    if (includeDetective && pool.length < cleanNames.length) pool.push('detective');
    while (pool.length < cleanNames.length) pool.push('citizen');

    const shuffledRoles = shuffle(pool);
    const deck: PlayerEntry[] = cleanNames.map((name, i) => ({
      id: `p-${i}-${Date.now()}`,
      name,
      role: shuffledRoles[i],
      alive: true,
    }));

    setPlayers(deck);
    setRound(1);
    setRevealIndex(0);
    setMafiaTargetId(null);
    setDoctorTargetId(null);
    setDetectiveTargetId(null);
    setDetectiveChecked(false);
    setDawnSummary(null);
    setVoteResultText(null);
    setWinner(null);
    setPhase('REVEAL_HANDOFF');
    playTone(soundEnabled, 440, 0.14);
  };

  const proceedFromNightMafia = () => {
    if (!mafiaTargetId) return;
    playTone(soundEnabled, 260, 0.12);
    if (doctorAlive) {
      setDoctorTargetId(null);
      setPhase('NIGHT_DOCTOR');
    } else if (detectiveAlive) {
      setDetectiveTargetId(null);
      setDetectiveChecked(false);
      setPhase('NIGHT_DETECTIVE');
    } else {
      resolveDawn(mafiaTargetId, null);
    }
  };

  const proceedFromNightDoctor = () => {
    if (!doctorTargetId) return;
    playTone(soundEnabled, 520, 0.12);
    if (detectiveAlive) {
      setDetectiveTargetId(null);
      setDetectiveChecked(false);
      setPhase('NIGHT_DETECTIVE');
    } else {
      resolveDawn(mafiaTargetId, doctorTargetId);
    }
  };

  const resolveDawn = (targetId: string | null, savedId: string | null) => {
    if (targetId && targetId !== savedId) {
      const target = players.find((p) => p.id === targetId);
      const updated = players.map((p) => (p.id === targetId ? { ...p, alive: false } : p));
      setPlayers(updated);
      setDawnSummary({ killedName: target?.name ?? null, saved: false });
      playTone(soundEnabled, 180, 0.25);
      const w = checkWin(updated);
      if (w) {
        setWinner(w);
        setPhase('GAME_OVER');
        return;
      }
    } else {
      setDawnSummary({ killedName: null, saved: Boolean(targetId && targetId === savedId) });
      playTone(soundEnabled, 660, 0.2);
    }
    setPhase('DAWN');
  };

  const handleVoteOut = (targetId: string) => {
    const target = players.find((p) => p.id === targetId);
    if (!target) return;
    const updated = players.map((p) => (p.id === targetId ? { ...p, alive: false } : p));
    setPlayers(updated);
    setVoteResultText({ name: target.name, role: target.role });
    playTone(soundEnabled, target.role === 'mafia' ? 740 : 220, 0.22);

    const w = checkWin(updated);
    if (w) {
      setWinner(w);
      setPhase('GAME_OVER');
    } else {
      setPhase('VOTE_RESULT');
    }
  };

  const nextNight = () => {
    setRound((r) => r + 1);
    setMafiaTargetId(null);
    setDoctorTargetId(null);
    setDetectiveTargetId(null);
    setDetectiveChecked(false);
    setPhase('NIGHT_MAFIA');
    playTone(soundEnabled, 300, 0.14);
  };

  const currentRevealPlayer = players[revealIndex];
  const inspectedPlayer = players.find((p) => p.id === detectiveTargetId);

  return (
    <main className="mx-auto max-w-4xl px-4 pb-20 pt-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={phase === 'SETUP' ? onBack : () => setPhase('SETUP')}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-white/6 dark:text-slate-200 cursor-pointer"
        >
          <BackArrow className="h-4 w-4" aria-hidden="true" />
          <span>{phase === 'SETUP' ? (isAr ? 'العودة للألعاب الجماعية' : 'Back to Group Games') : (isAr ? 'إنهاء وإعادة الإعداد' : 'End & Edit Setup')}</span>
        </button>

        {phase !== 'SETUP' && (
          <div className="inline-flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold dark:border-white/10 dark:bg-white/6">
            <span className={theme.accent}>{isAr ? theme.titleAr : theme.titleEn}</span>
            <span className="text-slate-300 dark:text-white/20">|</span>
            <span className="text-slate-700 dark:text-slate-200">
              {isAr ? `الجولة ${round}` : `Round ${round}`}
            </span>
            <span className="text-slate-300 dark:text-white/20">|</span>
            <span className="text-emerald-600 dark:text-emerald-400">
              {alivePlayers.length} {isAr ? 'أحياء' : 'alive'}
            </span>
          </div>
        )}
      </div>

      {/* SETUP PHASE */}
      {phase === 'SETUP' && (
        <div className="space-y-6">
          <div className={`overflow-hidden rounded-3xl bg-gradient-to-br ${theme.gradient} p-7 text-white shadow-lg`}>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className={`inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1 text-xs font-bold ${theme.accent}`}>
                  <theme.Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isAr ? theme.titleAr : theme.titleEn}</span>
                </p>
                <h1 className="font-display mt-3 text-3xl font-bold sm:text-4xl">
                  {isAr ? 'لعبة المافيا' : 'Mafia Party Game'}
                </h1>
                <p className="mt-1.5 max-w-xl text-sm text-white/80">
                  {isAr
                    ? 'أضف حتى 10 لاعبين بأسمائهم، اختر موضوع اللعبة، ثم مرّر الجهاز ليعرف كل لاعب دوره بسرية تامة!'
                    : 'Add up to 10 custom players, pick your theme, and pass the device for secret role reveals.'}
                </p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-black/25 px-4 py-3 text-center">
                <p className="text-[11px] text-white/70">{isAr ? 'عدد اللاعبين' : 'Players'}</p>
                <p className="font-mono text-3xl font-black tabular-nums" dir="ltr">
                  {names.length}<span className="text-base text-white/50">/10</span>
                </p>
              </div>
            </div>
          </div>

          {/* Theme Picker */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#151921]">
            <h2 className="font-display mb-3 flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
              <Sparkles className="h-4 w-4 text-amber-500" aria-hidden="true" />
              <span>{isAr ? 'اختر موضوع اللعبة' : 'Choose Theme / Topic'}</span>
            </h2>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {THEMES.map((t) => {
                const selected = t.id === themeId;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setThemeId(t.id)}
                    className={`rounded-xl border p-3.5 text-start transition-all cursor-pointer ${
                      selected
                        ? 'border-amber-500 bg-amber-500/10 ring-1 ring-amber-500/40'
                        : 'border-slate-200 bg-slate-50 hover:border-slate-300 dark:border-white/8 dark:bg-white/4 dark:hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <t.Icon className={`h-5 w-5 ${t.accent}`} aria-hidden="true" />
                      {selected && <Check className="h-4 w-4 text-amber-500" aria-hidden="true" />}
                    </div>
                    <p className="font-display mt-2 text-sm font-bold text-slate-900 dark:text-white">
                      {isAr ? t.titleAr : t.titleEn}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                      {isAr ? t.descAr : t.descEn}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Players Management (up to 10) */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#151921]">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
                <Users className="h-4 w-4 text-emerald-500" aria-hidden="true" />
                <span>{isAr ? 'أسماء اللاعبين (4 إلى 10 لاعبين)' : 'Players (4 to 10)'}</span>
              </h2>
              <span className="rounded-lg bg-rose-500/12 px-2.5 py-1 text-xs font-bold text-rose-600 dark:text-rose-400">
                {mafiaCountPreview} {isAr ? roleMeta('mafia').ar : roleMeta('mafia').en}
                {includeDoctor ? ` · 1 ${isAr ? roleMeta('doctor').ar : roleMeta('doctor').en}` : ''}
                {includeDetective ? ` · 1 ${isAr ? roleMeta('detective').ar : roleMeta('detective').en}` : ''}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {names.map((n, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 dark:border-white/10 dark:bg-slate-950/60"
                >
                  <span className="font-mono text-xs font-bold text-slate-400">
                    {idx + 1}.
                  </span>
                  <input
                    type="text"
                    value={n}
                    maxLength={22}
                    onChange={(e) => updatePlayerName(idx, e.target.value)}
                    placeholder={isAr ? `اسم اللاعب ${idx + 1}` : `Player ${idx + 1} name`}
                    className="w-full bg-transparent py-1.5 text-sm font-medium text-slate-900 focus:outline-none dark:text-white"
                  />
                  {names.length > 4 && (
                    <button
                      type="button"
                      onClick={() => removePlayer(idx)}
                      aria-label={isAr ? 'حذف' : 'Remove'}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-500/15 hover:text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {names.length < 10 && (
              <div className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={newName}
                  maxLength={22}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') addPlayer();
                  }}
                  placeholder={isAr ? 'اكتب اسم لاعب جديد...' : 'Enter new player name...'}
                  className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-amber-500 focus:outline-none dark:border-white/12 dark:bg-slate-950/70 dark:text-white"
                />
                <button
                  type="button"
                  onClick={addPlayer}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-600 px-5 text-sm font-bold text-white hover:bg-emerald-500 cursor-pointer whitespace-nowrap"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>{isAr ? 'إضافة لاعب' : 'Add'}</span>
                </button>
              </div>
            )}

            {/* Optional Special Roles */}
            <div className="mt-5 flex flex-wrap gap-3 border-t border-slate-200 pt-4 dark:border-white/8">
              <button
                type="button"
                onClick={() => setIncludeDoctor((v) => !v)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                  includeDoctor
                    ? 'border-emerald-500 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                    : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-white/10 dark:bg-white/5'
                }`}
              >
                <HeartPulse className="h-4 w-4" aria-hidden="true" />
                <span>{isAr ? roleMeta('doctor').ar : roleMeta('doctor').en}</span>
              </button>

              <button
                type="button"
                onClick={() => setIncludeDetective((v) => !v)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                  includeDetective
                    ? 'border-sky-500 bg-sky-500/12 text-sky-700 dark:text-sky-300'
                    : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-white/10 dark:bg-white/5'
                }`}
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                <span>{isAr ? roleMeta('detective').ar : roleMeta('detective').en}</span>
              </button>
            </div>
          </section>

          <button
            type="button"
            onClick={startGame}
            className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-rose-600 px-8 py-3.5 text-base font-bold text-white shadow-md transition-colors hover:bg-rose-500 cursor-pointer"
          >
            <Moon className="h-5 w-5" aria-hidden="true" />
            <span>{isAr ? 'ابدأ اللعبة ووزّع الأدوار' : 'Start Game & Deal Roles'}</span>
          </button>
        </div>
      )}

      {/* PASS-THE-DEVICE ROLE REVEAL */}
      {phase === 'REVEAL_HANDOFF' && currentRevealPlayer && (
        <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-white/10 dark:bg-[#151921]">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-900 text-amber-400 dark:bg-white/10">
            <EyeOff className="h-8 w-8" aria-hidden="true" />
          </div>
          <p className="mt-4 text-xs font-bold text-slate-500 dark:text-slate-400">
            {isAr ? `اللاعب ${revealIndex + 1} من ${players.length}` : `Player ${revealIndex + 1} of ${players.length}`}
          </p>
          <h2 className="font-display mt-1 text-3xl font-bold text-slate-900 dark:text-white">
            {isAr ? `مرّر الجهاز إلى: ${currentRevealPlayer.name}` : `Pass Device to: ${currentRevealPlayer.name}`}
          </h2>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            {isAr ? 'تأكد أن لا أحد يرى الشاشة غيرك!' : 'Make sure no one else is looking!'}
          </p>
          <button
            type="button"
            onClick={() => {
              setPhase('REVEAL_CARD');
              playTone(soundEnabled, 580, 0.1);
            }}
            className="mt-6 inline-flex min-h-[50px] items-center gap-2 rounded-xl bg-amber-500 px-8 py-3 text-base font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
          >
            <Eye className="h-5 w-5" aria-hidden="true" />
            <span>{isAr ? 'اكشف دوري السري' : 'Reveal My Role'}</span>
          </button>
        </div>
      )}

      {phase === 'REVEAL_CARD' && currentRevealPlayer && (
        <div
          className={`rounded-3xl bg-gradient-to-br p-8 text-center text-white shadow-xl ${
            currentRevealPlayer.role === 'mafia'
              ? 'from-rose-700 via-red-900 to-slate-950'
              : currentRevealPlayer.role === 'doctor'
                ? 'from-emerald-700 via-teal-900 to-slate-950'
                : currentRevealPlayer.role === 'detective'
                  ? 'from-sky-700 via-indigo-900 to-slate-950'
                  : 'from-slate-700 via-slate-800 to-slate-950'
          }`}
        >
          <p className="text-xs font-bold text-white/75">{currentRevealPlayer.name}</p>
          <h2 className="font-display mt-3 text-4xl font-black">
            {isAr ? roleMeta(currentRevealPlayer.role).ar : roleMeta(currentRevealPlayer.role).en}
          </h2>
          <p className="mx-auto mt-3 max-w-md text-sm text-white/85">
            {isAr ? roleMeta(currentRevealPlayer.role).descAr : roleMeta(currentRevealPlayer.role).descEn}
          </p>

          {currentRevealPlayer.role === 'mafia' && players.filter((p) => p.role === 'mafia').length > 1 && (
            <div className="mx-auto mt-4 max-w-sm rounded-xl bg-black/30 px-4 py-2.5 text-xs">
              <span className="text-white/70">{isAr ? 'شركاؤك: ' : 'Teammates: '}</span>
              <span className="font-bold text-amber-300">
                {players
                  .filter((p) => p.role === 'mafia' && p.id !== currentRevealPlayer.id)
                  .map((p) => p.name)
                  .join(' · ')}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              if (revealIndex + 1 < players.length) {
                setRevealIndex((i) => i + 1);
                setPhase('REVEAL_HANDOFF');
              } else {
                setPhase('NIGHT_MAFIA');
              }
            }}
            className="mt-7 inline-flex min-h-[50px] items-center gap-2 rounded-xl bg-white px-8 py-3 text-base font-bold text-slate-950 hover:bg-slate-100 cursor-pointer"
          >
            <Check className="h-5 w-5" aria-hidden="true" />
            <span>
              {revealIndex + 1 < players.length
                ? isAr
                  ? 'حفظت دوري — اللاعب التالي'
                  : 'Got It — Next Player'
                : isAr
                  ? 'ابدأ الليلة الأولى!'
                  : 'Begin Night 1!'}
            </span>
          </button>
        </div>
      )}

      {/* NIGHT: MAFIA */}
      {phase === 'NIGHT_MAFIA' && (
        <div className="rounded-3xl border border-rose-500/30 bg-slate-950 p-6 text-white shadow-xl sm:p-8">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-500/20 text-rose-400">
              <Moon className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-semibold text-rose-300">
                {isAr ? theme.nightLabelAr : theme.nightLabelEn}
              </p>
              <h2 className="font-display text-2xl font-bold">
                {isAr ? `دور ${roleMeta('mafia').ar} — اختر الضحية` : `${roleMeta('mafia').en} Turn — Pick Target`}
              </h2>
            </div>
          </div>

          <p className="mb-4 text-xs text-slate-400">
            {isAr
              ? `أغلق الجميع أعينهم. يستيقظ (${aliveMafia.map((m) => m.name).join('، ')}) فقط لاختيار هدف الليلة.`
              : `Everyone closes eyes. Only ${roleMeta('mafia').en} wake up to select a target.`}
          </p>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {alivePlayers
              .filter((p) => p.role !== 'mafia')
              .map((p) => {
                const selected = mafiaTargetId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setMafiaTargetId(p.id)}
                    className={`rounded-xl border px-4 py-3 text-sm font-bold transition-all cursor-pointer ${
                      selected
                        ? 'border-rose-500 bg-rose-600 text-white'
                        : 'border-white/12 bg-white/5 text-slate-200 hover:border-rose-400/60'
                    }`}
                  >
                    {p.name}
                  </button>
                );
              })}
          </div>

          <button
            type="button"
            disabled={!mafiaTargetId}
            onClick={proceedFromNightMafia}
            className="mt-6 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-rose-500 disabled:opacity-40 cursor-pointer"
          >
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            <span>{isAr ? 'تأكيد اختيار الليل' : 'Confirm Night Target'}</span>
          </button>
        </div>
      )}

      {/* NIGHT: DOCTOR */}
      {phase === 'NIGHT_DOCTOR' && (
        <div className="rounded-3xl border border-emerald-500/30 bg-slate-950 p-6 text-white shadow-xl sm:p-8">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400">
              <HeartPulse className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-semibold text-emerald-300">
                {isAr ? 'يستيقظ الآن' : 'Waking Up'}
              </p>
              <h2 className="font-display text-2xl font-bold">
                {isAr ? `دور ${roleMeta('doctor').ar} — اختر من تحمي` : `${roleMeta('doctor').en} Turn — Protect Someone`}
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {alivePlayers.map((p) => {
              const selected = doctorTargetId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setDoctorTargetId(p.id)}
                  className={`rounded-xl border px-4 py-3 text-sm font-bold transition-all cursor-pointer ${
                    selected
                      ? 'border-emerald-500 bg-emerald-600 text-white'
                      : 'border-white/12 bg-white/5 text-slate-200 hover:border-emerald-400/60'
                  }`}
                >
                  {p.name}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={!doctorTargetId}
            onClick={proceedFromNightDoctor}
            className="mt-6 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white hover:bg-emerald-500 disabled:opacity-40 cursor-pointer"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            <span>{isAr ? 'تأكيد الحماية' : 'Confirm Save'}</span>
          </button>
        </div>
      )}

      {/* NIGHT: DETECTIVE */}
      {phase === 'NIGHT_DETECTIVE' && (
        <div className="rounded-3xl border border-sky-500/30 bg-slate-950 p-6 text-white shadow-xl sm:p-8">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-500/20 text-sky-400">
              <Search className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-semibold text-sky-300">
                {isAr ? 'التحقيق السري' : 'Secret Inspection'}
              </p>
              <h2 className="font-display text-2xl font-bold">
                {isAr ? `دور ${roleMeta('detective').ar} — افحص لاعباً` : `${roleMeta('detective').en} Turn — Inspect a Player`}
              </h2>
            </div>
          </div>

          {!detectiveChecked ? (
            <>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {alivePlayers
                  .filter((p) => p.role !== 'detective')
                  .map((p) => {
                    const selected = detectiveTargetId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setDetectiveTargetId(p.id)}
                        className={`rounded-xl border px-4 py-3 text-sm font-bold transition-all cursor-pointer ${
                          selected
                            ? 'border-sky-500 bg-sky-600 text-white'
                            : 'border-white/12 bg-white/5 text-slate-200 hover:border-sky-400/60'
                        }`}
                      >
                        {p.name}
                      </button>
                    );
                  })}
              </div>
              <button
                type="button"
                disabled={!detectiveTargetId}
                onClick={() => {
                  setDetectiveChecked(true);
                  playTone(soundEnabled, 620, 0.14);
                }}
                className="mt-6 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-6 py-3 text-sm font-bold text-white hover:bg-sky-500 disabled:opacity-40 cursor-pointer"
              >
                <Eye className="h-4 w-4" aria-hidden="true" />
                <span>{isAr ? 'اكشف نتيجة الفحص' : 'Inspect Now'}</span>
              </button>
            </>
          ) : (
            <div className="rounded-2xl border border-white/15 bg-white/5 p-6 text-center">
              <p className="text-sm text-slate-300">
                {isAr ? `نتيجة فحص ${inspectedPlayer?.name}:` : `Inspection Result for ${inspectedPlayer?.name}:`}
              </p>
              <p
                className={`font-display mt-2 text-3xl font-black ${
                  inspectedPlayer?.role === 'mafia' ? 'text-rose-400' : 'text-emerald-400'
                }`}
              >
                {inspectedPlayer?.role === 'mafia'
                  ? isAr
                    ? `⚠️ ${roleMeta('mafia').ar}!`
                    : `⚠️ ${roleMeta('mafia').en}!`
                  : isAr
                    ? `✅ بريء (${roleMeta('citizen').ar} / صديق)`
                    : '✅ Innocent'}
              </p>
              <button
                type="button"
                onClick={() => resolveDawn(mafiaTargetId, doctorTargetId)}
                className="mt-6 inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-amber-500 px-8 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
              >
                <Sun className="h-4 w-4" aria-hidden="true" />
                <span>{isAr ? 'أشرقت الشمس — إعلان النتيجة' : 'Sunrise — Reveal Morning'}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* DAWN ANNOUNCEMENT */}
      {phase === 'DAWN' && dawnSummary && (
        <div className="rounded-3xl border border-amber-500/35 bg-gradient-to-br from-amber-500/15 via-white to-slate-50 p-8 text-center dark:from-amber-500/15 dark:via-[#151921] dark:to-slate-950">
          <Sun className="mx-auto h-12 w-12 text-amber-500" aria-hidden="true" />
          <h2 className="font-display mt-3 text-3xl font-bold text-slate-900 dark:text-white">
            {isAr ? `أشرق صباح الجولة ${round}` : `Dawn of Round ${round}`}
          </h2>

          {dawnSummary.killedName ? (
            <p className="mt-4 text-lg font-bold text-rose-600 dark:text-rose-400">
              {isAr
                ? `تم إقصاء اللاعب «${dawnSummary.killedName}» خلال الليل!`
                : `${dawnSummary.killedName} was eliminated last night!`}
            </p>
          ) : (
            <p className="mt-4 text-lg font-bold text-emerald-600 dark:text-emerald-400">
              {dawnSummary.saved
                ? isAr
                  ? `ليلة هادئة! نجح ${roleMeta('doctor').ar} في إنقاذ الهدف!`
                  : `Miracle save! The ${roleMeta('doctor').en} saved the target!`
                : isAr
                  ? 'ليلة هادئة — لم يُقصَ أحد!'
                  : 'Quiet night — nobody was eliminated!'}
            </p>
          )}

          <button
            type="button"
            onClick={() => setPhase('DAY_VOTE')}
            className="mt-7 inline-flex min-h-[50px] items-center gap-2 rounded-xl bg-amber-500 px-8 py-3 text-base font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
          >
            <Vote className="h-5 w-5" aria-hidden="true" />
            <span>{isAr ? 'ابدأ النقاش والتصويت' : 'Start Discussion & Vote'}</span>
          </button>
        </div>
      )}

      {/* DAY VOTING */}
      {phase === 'DAY_VOTE' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#151921] sm:p-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                {isAr ? 'التصويت النهاري' : 'Day Council Vote'}
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {isAr
                  ? 'تناقشوا معاً ثم اضغطوا على اسم اللاعب الذي حصل على أغلب الأصوات:'
                  : 'Discuss together, then eliminate the player with the most votes:'}
              </p>
            </div>
            <span className="rounded-lg bg-amber-500/15 px-3 py-1.5 font-mono text-xs font-bold text-amber-700 dark:text-amber-300">
              {aliveMafia.length} {isAr ? roleMeta('mafia').ar : roleMeta('mafia').en} · {aliveCitizens.length}{' '}
              {isAr ? 'آخرين' : 'others'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {alivePlayers.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handleVoteOut(p.id)}
                className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4 font-bold text-slate-900 transition-all hover:border-rose-500 hover:bg-rose-500/10 hover:text-rose-600 dark:border-white/10 dark:bg-white/5 dark:text-white dark:hover:border-rose-400 dark:hover:text-rose-300 cursor-pointer"
              >
                <UserCheck className="mb-1.5 h-5 w-5 opacity-75" aria-hidden="true" />
                <span className="text-sm">{p.name}</span>
                <span className="mt-1 text-[10px] font-medium opacity-70">
                  {isAr ? 'اضغط للتصويت ضده' : 'Vote Out'}
                </span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={nextNight}
            className="mt-5 w-full rounded-xl border border-slate-300 bg-transparent py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-100 dark:border-white/15 dark:text-slate-300 dark:hover:bg-white/5 cursor-pointer"
          >
            {isAr ? 'تخطي التصويت — الانتقال لليل' : 'Skip Vote — Go to Night'}
          </button>
        </div>
      )}

      {/* VOTE RESULT */}
      {phase === 'VOTE_RESULT' && voteResultText && (
        <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-white/10 dark:bg-[#151921]">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            {isAr ? `تم إقصاء: ${voteResultText.name}` : `Eliminated: ${voteResultText.name}`}
          </h2>
          <p
            className={`font-display mt-3 text-3xl font-black ${
              voteResultText.role === 'mafia' ? 'text-rose-500' : 'text-sky-500'
            }`}
          >
            {isAr ? `كان دوره: ${roleMeta(voteResultText.role).ar}` : `Role was: ${roleMeta(voteResultText.role).en}`}
          </p>
          <button
            type="button"
            onClick={nextNight}
            className="mt-6 inline-flex min-h-[50px] items-center gap-2 rounded-xl bg-slate-900 px-8 py-3 text-sm font-bold text-white hover:bg-slate-800 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400 cursor-pointer"
          >
            <Moon className="h-4 w-4" aria-hidden="true" />
            <span>{isAr ? `ابدأ الليلة ${round + 1}` : `Begin Night ${round + 1}`}</span>
          </button>
        </div>
      )}

      {/* GAME OVER */}
      {phase === 'GAME_OVER' && winner && (
        <div
          className={`rounded-3xl bg-gradient-to-br p-8 text-center text-white shadow-xl ${
            winner === 'citizens'
              ? 'from-emerald-700 via-teal-900 to-slate-950'
              : 'from-rose-700 via-red-900 to-slate-950'
          }`}
        >
          <Trophy className="mx-auto h-14 w-14 text-amber-300" aria-hidden="true" />
          <h2 className="font-display mt-3 text-4xl font-black">
            {winner === 'citizens'
              ? isAr
                ? 'فاز المواطنون!'
                : 'Citizens Win!'
              : isAr
                ? `فاز ${roleMeta('mafia').ar}!`
                : `${roleMeta('mafia').en} Win!`}
          </h2>
          <p className="mt-2 text-sm text-white/80">
            {isAr ? 'هذه كانت جميع الأدوار الحقيقية:' : 'Here are all player roles revealed:'}
          </p>

          <div className="mx-auto mt-5 grid max-w-2xl grid-cols-2 gap-2.5 sm:grid-cols-3">
            {players.map((p) => (
              <div
                key={p.id}
                className={`rounded-xl border border-white/15 bg-black/30 p-3 text-center ${
                  !p.alive ? 'opacity-65' : ''
                }`}
              >
                <p className="text-sm font-bold">{p.name}</p>
                <p
                  className={`mt-0.5 text-xs font-bold ${
                    p.role === 'mafia'
                      ? 'text-rose-300'
                      : p.role === 'doctor'
                        ? 'text-emerald-300'
                        : p.role === 'detective'
                          ? 'text-sky-300'
                          : 'text-slate-300'
                  }`}
                >
                  {isAr ? roleMeta(p.role).ar : roleMeta(p.role).en}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={startGame}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-amber-400 px-7 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>{isAr ? 'جولة جديدة بنفس اللاعبين' : 'Rematch Same Players'}</span>
            </button>
            <button
              type="button"
              onClick={() => setPhase('SETUP')}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-2.5 text-sm font-bold text-white hover:bg-white/20 cursor-pointer"
            >
              <span>{isAr ? 'تعديل اللاعبين أو الموضوع' : 'Edit Players / Theme'}</span>
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
