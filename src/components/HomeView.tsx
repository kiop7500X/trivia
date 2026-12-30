import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Gamepad2, Pickaxe, Shuffle, Trophy } from 'lucide-react';
import { GAMES } from '../data/games';
import { HUROOF_TOTAL_COUNT } from '../data/huroof';
import { GAME_EN_META, getCategoryLabel, MINIGAMES_COPY, UI_COPY } from '../i18n';
import type {
  GameCategory,
  GameDefinition,
  Language,
  MiniGameBestMap,
  MiniGameId,
  StatsMap,
} from '../types';
import { GameCover } from './GameCover';
import { MiniGameArt } from './MiniGameArt';
import type { HomeTab } from './TopBar';

interface HomeViewProps {
  activeTab: HomeTab;
  stats: StatsMap;
  miniGameBests: MiniGameBestMap;
  krillionBests: Record<string, number>;
  lang: Language;
  onSelectTab: (tab: HomeTab) => void;
  onSelectGame: (game: GameDefinition) => void;
  onOpenMiniGame: (id?: MiniGameId) => void;
  onOpenGroupGame: (id: 'mafia' | 'huroof') => void;
  onOpenKrillion: (gameId?: string) => void;
  onOpenFootballDraft: () => void;
  onOpenFootballCareer: () => void;
  onOpenShooter: () => void;
  onOpenParkour: () => void;
  onOpenHorror: () => void;
  onOpenChess: () => void;
  onOpenSupermarket: () => void;
  onOpenCity: () => void;
  onOpenCardWar: () => void;
  onOpenFighter: () => void;
  onOpenHeadSoccer: () => void;
  onQuickRandom: () => void;
  onOpenRecords: () => void;
}

interface VisualCardImageProps {
  src: string;
  alt: string;
  fallbackGradient: string;
  titleFallback: string;
}

function VisualCardImage({ src, alt, fallbackGradient, titleFallback }: VisualCardImageProps) {
  const [failed, setFailed] = useState(false);

  return (
    <div className={`relative aspect-[16/10] w-full overflow-hidden bg-gradient-to-br ${fallbackGradient}`}>
      {!failed ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-6 text-center text-white/85">
          <Gamepad2 className="h-10 w-10 opacity-80" aria-hidden="true" />
          <span className="font-display text-lg font-bold">{titleFallback}</span>
        </div>
      )}
    </div>
  );
}

const FILTER_IDS: Array<'all' | GameCategory> = [
  'all',
  'survival',
  'platformer',
  'competitive',
  'strategy',
  'horror',
];

const MINI_GAME_IDS: MiniGameId[] = [
  'reaction',
  'memory',
  'aim',
  'math',
  'pattern',
  'football',
  'fps',
  'merge',
  'cps',
  'typing',
  'stroop',
  'chimp',
];

interface MainGameItem {
  id: string;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  metaAr: string;
  metaEn: string;
  image: string;
  fallbackGradient: string;
  onOpen: () => void;
}

export function HomeView({
  activeTab,
  stats,
  miniGameBests,
  krillionBests,
  lang,
  onSelectTab,
  onSelectGame,
  onOpenMiniGame,
  onOpenGroupGame,
  onOpenKrillion,
  onOpenFootballDraft,
  onOpenFootballCareer,
  onOpenShooter,
  onOpenParkour,
  onOpenHorror,
  onOpenChess,
  onOpenSupermarket,
  onOpenCity,
  onOpenCardWar,
  onOpenFighter,
  onOpenHeadSoccer,
  onQuickRandom,
  onOpenRecords,
}: HomeViewProps) {
  const [activeCategory, setActiveCategory] = useState<'all' | GameCategory>('all');
  const isAr = lang === 'ar';
  const t = UI_COPY[lang];
  const mt = MINIGAMES_COPY[lang];
  const ForwardArrow = isAr ? ArrowLeft : ArrowRight;

  const mainGames: MainGameItem[] = useMemo(
    () => [
      {
        id: 'shooter',
        titleAr: 'لعبة الشوتر 3D',
        titleEn: 'Tactical Shooter 3D',
        descAr: 'قتال منظور أول سريع مع أسلحة ومواجهات متتالية في ساحة ثلاثية الأبعاد.',
        descEn: 'Fast-paced first-person arena action with weapons and enemy waves.',
        metaAr: 'أكشن · ثلاثي الأبعاد',
        metaEn: 'Action · 3D FPS',
        image: '/src/assets/images/main_shooter_arena_1798627824774.jpg',
        fallbackGradient: 'from-rose-700 via-slate-900 to-slate-950',
        onOpen: onOpenShooter,
      },
      {
        id: 'football-career',
        titleAr: 'محاكي كرة القدم 3D',
        titleEn: 'Football Career 3D',
        descAr: 'العب مسيرتك الكروية أو ادخل وضع الحكم الغشاش في ملعب ضخم مع جمهور وأضواء.',
        descEn: 'Live your football career or play Crooked Referee mode in a packed stadium.',
        metaAr: 'رياضة · منظور أول ووضع حكم',
        metaEn: 'Sports · 1st Person & Ref Mode',
        image: '/src/assets/images/main_football_career_1798627824637.jpg',
        fallbackGradient: 'from-emerald-700 via-teal-900 to-slate-950',
        onOpen: onOpenFootballCareer,
      },
      {
        id: 'head-soccer',
        titleAr: 'كرة الرأس 1v1 + البطولة',
        titleEn: 'Head Soccer 1v1 + Cup',
        descAr: 'اثنين ضد بعض يشوتون الكرة برأسهم! باور شوت، زحلقة تدويخ، وبطولة من دور 16 للنهائي.',
        descEn: '1v1 big-head football with power shots, stun slide tackles, and a 16-team knockout cup.',
        metaAr: 'رياضة · لاعبان وبطولة',
        metaEn: 'Sports · 2P & Tournament',
        image: '/src/assets/images/main_head_soccer_1798641405904.jpg',
        fallbackGradient: 'from-sky-600 via-emerald-800 to-slate-950',
        onOpen: onOpenHeadSoccer,
      },
      {
        id: 'fighter-2d',
        titleAr: 'قتال 2D — 20 مقاتل',
        titleEn: '2D Fighter — 20 Heroes',
        descAr: 'اختر مقاتلك وخصمك من 20 شخصية بأزياء وقفازات وحركات خاصة مدهشة.',
        descEn: 'Pick from 20 stylized fighters with unique outfits, gloves, and special moves.',
        metaAr: 'قتال · 20 شخصية',
        metaEn: 'Fighting · 20 Characters',
        image: '/src/assets/images/main_fighter_2d_1798627824990.jpg',
        fallbackGradient: 'from-fuchsia-700 via-indigo-900 to-slate-950',
        onOpen: onOpenFighter,
      },
      {
        id: 'supermarket',
        titleAr: 'محاكي السوبر ماركت 3D',
        titleEn: 'Supermarket Sim 3D',
        descAr: 'رتّب الرفوف، احسب المشتريات على الكاشير، وطوّر متجرك خطوة بخطوة.',
        descEn: 'Stock shelves, run the checkout scanner, and expand your own grocery store.',
        metaAr: 'محاكاة · ثلاثي الأبعاد',
        metaEn: 'Simulation · 3D',
        image: '/src/assets/images/main_supermarket_sim_1798627825315.jpg',
        fallbackGradient: 'from-teal-600 via-cyan-800 to-slate-950',
        onOpen: onOpenSupermarket,
      },
      {
        id: 'city-builder',
        titleAr: 'ابنِ مدينتك 3D',
        titleEn: 'Build a City 3D',
        descAr: 'خطط الطرق، ابنِ الأبراج والحدائق، وشاهد مدينتك تنمو وتزدهر أمامك.',
        descEn: 'Design roads, construct towers and parks, and watch your 3D city come alive.',
        metaAr: 'بناء · استراتيجية',
        metaEn: 'Builder · Strategy',
        image: '/src/assets/images/main_city_builder_1798627826039.jpg',
        fallbackGradient: 'from-sky-600 via-emerald-800 to-slate-950',
        onOpen: onOpenCity,
      },
      {
        id: 'chess',
        titleAr: 'الشطرنج (500–3000)',
        titleEn: 'Chess (500–3000 Elo)',
        descAr: 'واجه روبوتات ذكية حتى 3000 إيلو مع مراجعة كاملة لكل نقلة بعد المباراة.',
        descEn: 'Challenge calibrated bots up to 3000 Elo with full post-game move review.',
        metaAr: 'استراتيجية · مراجعة نقلات',
        metaEn: 'Strategy · Move Review',
        image: '/src/assets/images/main_chess_grandmaster_1798627825597.jpg',
        fallbackGradient: 'from-amber-800 via-stone-900 to-slate-950',
        onOpen: onOpenChess,
      },
      {
        id: 'horror',
        titleAr: 'بيت الفانوس — رعب',
        titleEn: 'Lantern Manor — Horror',
        descAr: 'استكشف المنزل المظلم بنور الفانوس وحاول النجاة والهروب قبل فوات الأوان.',
        descEn: 'Explore a haunted manor by lantern light and escape before darkness catches you.',
        metaAr: 'رعب وبقاء · ثلاثي الأبعاد',
        metaEn: 'Horror Survival · 3D',
        image: '/src/assets/images/cover_resident_evil_manor_1798300495157.jpg',
        fallbackGradient: 'from-zinc-800 via-stone-900 to-black',
        onOpen: onOpenHorror,
      },
      {
        id: 'parkour',
        titleAr: 'باركور — 50 مرحلة',
        titleEn: 'Parkour — 50 Stages',
        descAr: 'اقفز فوق المنصات والعوائق عبر 50 مرحلة متصاعدة الصعوبة بإتقان وسرعة.',
        descEn: 'Jump across platforms and traps through 50 increasingly challenging stages.',
        metaAr: 'مغامرات · 50 مرحلة',
        metaEn: 'Platformer · 50 Stages',
        image: '/src/assets/images/cover_geometry_dash_1798285498356.jpg',
        fallbackGradient: 'from-sky-700 via-indigo-900 to-slate-950',
        onOpen: onOpenParkour,
      },
      {
        id: 'football-draft',
        titleAr: 'فوتبول درافت',
        titleEn: 'Football Draft',
        descAr: 'ابنِ أقوى تشكيلة من نجوم الكرة وخض بطولات ومحاكاة مباريات مثيرة.',
        descEn: 'Draft your dream squad of football stars and simulate knockout tournaments.',
        metaAr: 'رياضة · بناء تشكيلة',
        metaEn: 'Sports · Squad Builder',
        image: '/src/assets/images/cover_ea_fc_pitch_1798300493797.jpg',
        fallbackGradient: 'from-emerald-700 via-slate-900 to-slate-950',
        onOpen: onOpenFootballDraft,
      },
      {
        id: 'card-war',
        titleAr: 'حرب البطاقات',
        titleEn: 'Card War',
        descAr: 'مبارزات أوراق تكتيكية بالهجوم والدفاع وتفوق العناصر في كل جولة.',
        descEn: 'Tactical deck battles with attack, defense, and elemental synergies.',
        metaAr: 'بطاقات · مبارزات',
        metaEn: 'Cards · Duels',
        image: '/src/assets/images/cover_yugioh_duel_links_1798300494438.jpg',
        fallbackGradient: 'from-indigo-700 via-purple-900 to-slate-950',
        onOpen: onOpenCardWar,
      },
      {
        id: 'krillion',
        titleAr: 'كريليون — الحفّار',
        titleEn: 'Krillion Miner',
        descAr: 'احفر أعمق كلما كانت إجابتك أندر في أسئلة تتجدد يومياً عبر 20 لعبة.',
        descEn: 'Dig deeper with rarer answers in daily-rotating trivia across 20 games.',
        metaAr: 'تحدي يومي · 300 سؤال',
        metaEn: 'Daily Challenge · 300 Prompts',
        image: '/src/assets/images/cover_terraria_world_1798285502105.jpg',
        fallbackGradient: 'from-amber-700 via-stone-900 to-slate-950',
        onOpen: () => onOpenKrillion(),
      },
    ],
    [
      onOpenCardWar,
      onOpenChess,
      onOpenCity,
      onOpenFighter,
      onOpenFootballCareer,
      onOpenFootballDraft,
      onOpenHeadSoccer,
      onOpenHorror,
      onOpenKrillion,
      onOpenParkour,
      onOpenShooter,
      onOpenSupermarket,
    ]
  );

  const filteredQuizzes = useMemo(() => {
    if (activeCategory === 'all') return GAMES;
    return GAMES.filter((game) => game.category === activeCategory);
  }, [activeCategory]);

  const totalQuestions = useMemo(
    () => GAMES.reduce((sum, g) => sum + g.questions.length, 0),
    []
  );

  const summary = useMemo(() => {
    const entries = Object.values(stats);
    const gamesPlayed = entries.length;
    const avgBest =
      gamesPlayed > 0
        ? Math.round(entries.reduce((sum, s) => sum + s.bestPercentage, 0) / gamesPlayed)
        : null;
    return { gamesPlayed, avgBest };
  }, [stats]);

  const headerMeta: Record<HomeTab, { title: string; subtitle: string; count: string }> = {
    main: {
      title: isAr ? 'الألعاب الرئيسية' : 'Main Games',
      subtitle: isAr
        ? 'اختر لعبتك وابدأ اللعب فوراً — شوتر، كرة قدم، قتال، محاكاة، شطرنج، رعب والمزيد.'
        : 'Pick any flagship game and jump straight in — shooter, football, fighting, sims, chess, horror & more.',
      count: isAr ? `${mainGames.length} لعبة` : `${mainGames.length} games`,
    },
    mini: {
      title: isAr ? 'الميني جيمز' : 'Mini Games',
      subtitle: isAr
        ? 'تحديات سريعة وممتعة تختبر سرعة رد فعلك، ذاكرتك، ودقة تصويبك.'
        : 'Quick, addictive challenges that test your reflexes, memory, speed, and aim.',
      count: isAr ? `${MINI_GAME_IDS.length} لعبة` : `${MINI_GAME_IDS.length} games`,
    },
    group: {
      title: isAr ? 'الألعاب الجماعية' : 'Group Games',
      subtitle: isAr
        ? 'اجمع أصدقاءك أو عائلتك والعبوا معاً على جهاز واحد في تحديات مشوّقة.'
        : 'Gather friends or family and play together on a single device.',
      count: isAr ? 'لعبتان' : '2 games',
    },
    quizzes: {
      title: isAr ? 'الأسئلة والتحديات' : 'Quizzes',
      subtitle: isAr
        ? 'اختبر معلوماتك في 20 لعبة مشهورة مع تتبع أفضل نتائجك وسلسلة إجاباتك.'
        : 'Test your knowledge across 20 popular games and track your personal records.',
      count: isAr
        ? `${GAMES.length} لعبة · ${totalQuestions} سؤال`
        : `${GAMES.length} games · ${totalQuestions} questions`,
    },
  };

  const currentHeader = headerMeta[activeTab];

  return (
    <main className="mx-auto max-w-6xl px-4 pb-24 pt-10 sm:px-6 lg:px-8 lg:pt-12">
      {/* Clean, playful neal.fun-inspired section intro */}
      <section className="animate-fade-up mb-10 flex flex-col gap-5 border-b border-slate-200 pb-8 sm:flex-row sm:items-end sm:justify-between dark:border-white/8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
            {currentHeader.count}
          </p>
          <h1 className="font-display mt-1.5 text-balance text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-5xl">
            {currentHeader.title}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-400">
            {currentHeader.subtitle}
          </p>
        </div>

        {/* Context action for active tab */}
        {activeTab === 'quizzes' && (
          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onQuickRandom}
              className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400 active:scale-[0.98] cursor-pointer"
            >
              <Shuffle className="h-4 w-4" aria-hidden="true" />
              <span>{t.randomChallenge}</span>
            </button>
            <button
              type="button"
              onClick={onOpenRecords}
              className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 dark:border-white/10 dark:bg-white/6 dark:text-slate-200 dark:hover:bg-white/10 cursor-pointer"
            >
              <Trophy className="h-4 w-4 text-amber-500" aria-hidden="true" />
              <span>{t.myRecords}</span>
            </button>
          </div>
        )}
      </section>

      {/* TAB 1: MAIN GAMES — 2-column alternating visual image grid */}
      {activeTab === 'main' && (
        <section className="animate-fade-up grid grid-cols-1 gap-7 sm:grid-cols-2 lg:gap-8">
          {mainGames.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={item.onOpen}
              className={`group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-amber-500/60 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:border-white/8 dark:bg-[#141821] dark:hover:border-amber-400/50 dark:hover:bg-[#191F2B] cursor-pointer ${
                isAr ? 'text-right' : 'text-left'
              }`}
            >
              <VisualCardImage
                src={item.image}
                alt={isAr ? item.titleAr : item.titleEn}
                fallbackGradient={item.fallbackGradient}
                titleFallback={isAr ? item.titleAr : item.titleEn}
              />

              <div className="flex flex-1 flex-col p-5 sm:p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {isAr ? item.metaAr : item.metaEn}
                    </p>
                    <h2 className="font-display mt-1 text-xl font-bold text-slate-900 transition-colors group-hover:text-amber-600 dark:text-slate-50 dark:group-hover:text-amber-300 sm:text-2xl">
                      {isAr ? item.titleAr : item.titleEn}
                    </h2>
                  </div>
                  <span
                    className={`mt-1 inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-800 transition-colors group-hover:bg-amber-500 group-hover:text-slate-950 dark:bg-white/8 dark:text-slate-100 dark:group-hover:bg-amber-400 dark:group-hover:text-slate-950`}
                  >
                    <span>{isAr ? 'العب' : 'Play'}</span>
                    <ForwardArrow className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {isAr ? item.descAr : item.descEn}
                </p>
              </div>
            </button>
          ))}
        </section>
      )}

      {/* TAB 2: MINI GAMES — Same crisp 2-column visual art grid */}
      {activeTab === 'mini' && (
        <section className="animate-fade-up grid grid-cols-1 gap-7 sm:grid-cols-2 lg:gap-8">
          {MINI_GAME_IDS.map((id) => {
            const meta = mt.games[id];
            const bestVal = miniGameBests[id];
            return (
              <button
                key={id}
                type="button"
                onClick={() => onOpenMiniGame(id)}
                className={`group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-amber-500/60 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:border-white/8 dark:bg-[#141821] dark:hover:border-amber-400/50 dark:hover:bg-[#191F2B] cursor-pointer ${
                  isAr ? 'text-right' : 'text-left'
                }`}
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden">
                  <MiniGameArt
                    variant={id}
                    className="h-full w-full transition-transform duration-300 ease-out group-hover:scale-[1.04]"
                  />
                </div>

                <div className="flex flex-1 flex-col p-5 sm:p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                        {bestVal !== undefined
                          ? `${mt.best} ${bestVal} ${meta.unit}`
                          : mt.noRecord}
                      </p>
                      <h2 className="font-display mt-1 text-xl font-bold text-slate-900 transition-colors group-hover:text-amber-600 dark:text-slate-50 dark:group-hover:text-amber-300 sm:text-2xl">
                        {meta.title}
                      </h2>
                    </div>
                    <span className="mt-1 inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-800 transition-colors group-hover:bg-amber-500 group-hover:text-slate-950 dark:bg-white/8 dark:text-slate-100 dark:group-hover:bg-amber-400 dark:group-hover:text-slate-950">
                      <span>{isAr ? 'العب' : 'Play'}</span>
                      <ForwardArrow className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {meta.short}
                  </p>
                </div>
              </button>
            );
          })}
        </section>
      )}

      {/* TAB 3: GROUP GAMES — Side-by-side right & left showcase */}
      {activeTab === 'group' && (
        <section className="animate-fade-up grid grid-cols-1 gap-7 sm:grid-cols-2 lg:gap-8">
          <button
            type="button"
            onClick={() => onOpenGroupGame('mafia')}
            className={`group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-rose-500/60 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:border-white/8 dark:bg-[#141821] dark:hover:border-rose-400/50 dark:hover:bg-[#191F2B] cursor-pointer ${
              isAr ? 'text-right' : 'text-left'
            }`}
          >
            <VisualCardImage
              src="/src/assets/images/cover_among_us_1798286033193.jpg"
              alt={isAr ? 'لعبة المافيا' : 'Mafia Party Game'}
              fallbackGradient="from-rose-700 via-slate-900 to-indigo-950"
              titleFallback={isAr ? 'لعبة المافيا' : 'Mafia'}
            />
            <div className="flex flex-1 flex-col p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {isAr ? '4 إلى 10 لاعبين · 6 مواضيع مختلفة' : '4–10 Players · 6 Themes'}
                  </p>
                  <h2 className="font-display mt-1 text-2xl font-bold text-slate-900 transition-colors group-hover:text-rose-600 dark:text-slate-50 dark:group-hover:text-rose-400">
                    {isAr ? 'لعبة المافيا' : 'Mafia Party Game'}
                  </h2>
                </div>
                <span className="mt-1 inline-flex shrink-0 items-center gap-1 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-bold text-white transition-colors group-hover:bg-rose-500">
                  <span>{isAr ? 'العب' : 'Play'}</span>
                  <ForwardArrow className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {isAr
                  ? 'اكتب أسماء أصدقائك ومرّر الجهاز ليعرف كل لاعب دوره سراً (مافيا، طبيب، محقق، مواطن)، ثم عيشوا جولات الليل والتصويت النهاري.'
                  : 'Enter your friends’ names, pass the device for secret roles (Mafia, Doctor, Detective, Citizen), and vote through Night and Day rounds.'}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onOpenGroupGame('huroof')}
            className={`group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-emerald-500/60 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-white/8 dark:bg-[#141821] dark:hover:border-emerald-400/50 dark:hover:bg-[#191F2B] cursor-pointer ${
              isAr ? 'text-right' : 'text-left'
            }`}
          >
            <div className="relative aspect-[16/10] w-full overflow-hidden">
              <MiniGameArt
                variant="huroof"
                className="h-full w-full transition-transform duration-300 ease-out group-hover:scale-[1.04]"
              />
            </div>
            <div className="flex flex-1 flex-col p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {isAr
                      ? `فريقان أو ضد AI · ${HUROOF_TOTAL_COUNT.toLocaleString()} سؤال`
                      : `2 Teams or vs AI · ${HUROOF_TOTAL_COUNT.toLocaleString()} Questions`}
                  </p>
                  <h2 className="font-display mt-1 text-2xl font-bold text-slate-900 transition-colors group-hover:text-emerald-600 dark:text-slate-50 dark:group-hover:text-emerald-400">
                    {isAr ? 'حروف مع عزيز' : 'Huroof with Aziz'}
                  </h2>
                </div>
                <span className="mt-1 inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white transition-colors group-hover:bg-emerald-500">
                  <span>{isAr ? 'العب' : 'Play'}</span>
                  <ForwardArrow className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {isAr
                  ? 'لوحة سداسية 5×5 حقيقية! خصص أسماء الفرق وألوانها، وأجب عن أسئلة الحروف الـ 28 لتوصيل طريق فريقك للفوز.'
                  : 'Authentic 5×5 honeycomb grid! Customize team names and colors, answer questions across 28 Arabic letters, and connect your path to win.'}
              </p>
            </div>
          </button>
        </section>
      )}

      {/* TAB 4: QUIZZES — Dedicated tab with category filter + 2-column visual image grid */}
      {activeTab === 'quizzes' && (
        <section className="animate-fade-up">
          {/* Quiet stats + category filter bar */}
          <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-6 text-sm">
              <div>
                <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-slate-50">
                  {summary.gamesPlayed}/{GAMES.length}
                </span>{' '}
                <span className="text-slate-500 dark:text-slate-400">{t.statPlayed}</span>
              </div>
              <div>
                <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-slate-50">
                  {summary.avgBest !== null ? `${summary.avgBest}%` : '—'}
                </span>{' '}
                <span className="text-slate-500 dark:text-slate-400">{t.statAvg}</span>
              </div>
            </div>

            <div
              role="tablist"
              aria-label={t.catalogTitle}
              className="flex items-center gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-white/6 dark:bg-[#151921]"
            >
              {FILTER_IDS.map((catId) => {
                const isActive = activeCategory === catId;
                return (
                  <button
                    key={catId}
                    role="tab"
                    aria-selected={isActive}
                    type="button"
                    onClick={() => setActiveCategory(catId)}
                    className={`whitespace-nowrap shrink-0 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-white text-slate-900 shadow-sm dark:bg-[#232A38] dark:text-amber-300 dark:shadow-none'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                    }`}
                  >
                    {getCategoryLabel(catId, lang, GAMES.length)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2-column alternating visual quiz cards */}
          <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:gap-8">
            {filteredQuizzes.map((game) => {
              const gameStats = stats[game.id];
              const enMeta = GAME_EN_META[game.id];
              const displayTitle = lang === 'en' ? game.titleEn : game.titleAr;
              const displayCategory =
                lang === 'en' ? (enMeta?.categoryLabel ?? game.categoryLabel) : game.categoryLabel;
              const displayDesc =
                lang === 'en' ? (enMeta?.description ?? game.description) : game.description;

              return (
                <button
                  key={game.id}
                  type="button"
                  onClick={() => onSelectGame(game)}
                  className={`group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-amber-500/60 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:border-white/8 dark:bg-[#141821] dark:hover:border-amber-400/50 dark:hover:bg-[#191F2B] cursor-pointer ${
                    isAr ? 'text-right' : 'text-left'
                  }`}
                >
                  <GameCover game={game} className="aspect-[16/10] w-full" />

                  <div className="flex flex-1 flex-col p-5 sm:p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {displayCategory} ·{' '}
                          <span className="tabular-nums">{t.questionsUnit(game.questions.length)}</span>
                        </p>
                        <h2 className="font-display mt-1 text-xl font-bold text-slate-900 transition-colors group-hover:text-amber-600 dark:text-slate-50 dark:group-hover:text-amber-300 sm:text-2xl">
                          {displayTitle}
                        </h2>
                      </div>
                      <span className="mt-1 inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-800 transition-colors group-hover:bg-amber-500 group-hover:text-slate-950 dark:bg-white/8 dark:text-slate-100 dark:group-hover:bg-amber-400 dark:group-hover:text-slate-950">
                        <span>{t.startShort}</span>
                        <ForwardArrow className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </div>

                    <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                      {displayDesc}
                    </p>

                    <div className="mt-auto pt-4 text-xs">
                      {gameStats ? (
                        <span className="tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
                          {t.bestLabel} {gameStats.bestScore}/{gameStats.bestTotal} ({gameStats.bestPercentage}%)
                        </span>
                      ) : (
                        <span className="text-slate-400 dark:text-slate-500">{t.notPlayed}</span>
                      )}
                      {krillionBests[game.id] > 0 && (
                        <>
                          <span className="mx-2 text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums text-amber-600 dark:text-amber-400">
                            {isAr ? `كريليون ${krillionBests[game.id]}m` : `Krillion ${krillionBests[game.id]}m`}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Quick Krillion daily trivia shortcut */}
          <div className="mt-12 flex flex-col items-start justify-between gap-4 rounded-2xl border border-amber-500/30 bg-amber-500/8 p-6 sm:flex-row sm:items-center dark:border-amber-400/25 dark:bg-amber-400/6">
            <div>
              <h3 className="font-display flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-slate-50">
                <Pickaxe className="h-5 w-5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                <span>
                  {isAr ? 'تحدي كريليون اليومي — 300 سؤال' : 'Daily Krillion Challenge — 300 Prompts'}
                </span>
              </h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {isAr
                  ? 'كل ما كانت إجابتك أندر تحفر أعمق وتكسب نقاطاً أكثر عبر جميع الألعاب الـ 20.'
                  : 'Rarer answers dig deeper and score higher across all 20 games.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenKrillion()}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400 cursor-pointer"
            >
              <span>{isAr ? 'افتح كريليون' : 'Open Krillion'}</span>
              <ForwardArrow className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* Subtle cross-section switcher footer for smooth discovery */}
      <section className="mt-16 flex flex-wrap items-center justify-center gap-2 border-t border-slate-200 pt-8 dark:border-white/8">
        {(['main', 'mini', 'group', 'quizzes'] as HomeTab[])
          .filter((tab) => tab !== activeTab)
          .map((tab) => (
            <button
              key={`jump-${tab}`}
              type="button"
              onClick={() => onSelectTab(tab)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:border-amber-500/60 hover:text-amber-600 dark:border-white/10 dark:bg-white/4 dark:text-slate-300 dark:hover:border-amber-400/50 dark:hover:text-amber-300 cursor-pointer"
            >
              <span>
                {tab === 'main'
                  ? isAr ? 'الألعاب الرئيسية' : 'Main Games'
                  : tab === 'mini'
                    ? isAr ? 'الميني جيمز' : 'Mini Games'
                    : tab === 'group'
                      ? isAr ? 'الألعاب الجماعية' : 'Group Games'
                      : isAr ? 'الأسئلة' : 'Quizzes'}
              </span>
              <ForwardArrow className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ))}
      </section>
    </main>
  );
}
