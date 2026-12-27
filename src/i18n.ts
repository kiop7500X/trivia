import type { GameCategory, Language } from './types';

export interface GameLocaleMeta {
  title: string;
  secondaryTitle: string;
  categoryLabel: string;
  description: string;
}

export const GAME_EN_META: Record<string, { description: string; categoryLabel: string }> = {
  'geometry-dash': {
    categoryLabel: 'Platformer & Rhythm',
    description: 'Official levels, secret coins, vehicle modes, and Demon challenges.',
  },
  minecraft: {
    categoryLabel: 'Survival & Sandbox',
    description: 'Blocks, Nether and End portals, mobs, and crafting secrets.',
  },
  'super-bear': {
    categoryLabel: 'Platformer & Rhythm',
    description: 'Baaren’s journey, rescuing bears, hidden kingdoms, and purple honey.',
  },
  fortnite: {
    categoryLabel: 'Competitive & Action',
    description: 'Classic maps, weapons, chapters, and Battle Royale mechanics.',
  },
  'rocket-league': {
    categoryLabel: 'Competitive & Action',
    description: 'Iconic cars, aerials, flip resets, ranks, and RLCS history.',
  },
  terraria: {
    categoryLabel: 'Survival & Sandbox',
    description: 'Bosses, Hardmode progression, legendary weapons, and deep caverns.',
  },
  'stardew-valley': {
    categoryLabel: 'Survival & Sandbox',
    description: 'Seasons, crops, Pelican Town villagers, mines, and Community Center.',
  },
  granny: {
    categoryLabel: 'Horror & Mystery',
    description: 'Haunted house puzzles, escape routes, hidden tools, and 5-day survival.',
  },
  roblox: {
    categoryLabel: 'Survival & Sandbox',
    description: 'Top experiences, Luau scripting, Robux, and platform history.',
  },
  'clash-of-clans': {
    categoryLabel: 'Strategy',
    description: 'Town Halls, heroes, armies, spells, and classic Clan Wars.',
  },
  'among-us': {
    categoryLabel: 'Strategy',
    description: 'Maps, crewmate and impostor roles, sabotages, and deduction.',
  },
  'shadow-fight-2': {
    categoryLabel: 'Competitive & Action',
    description: 'Six Demon bosses, Titan, legendary weapons, and shadow enchantments.',
  },
  fnaf: {
    categoryLabel: 'Horror & Mystery',
    description: 'Haunted pizzeria lore, animatronics, the Afton family, and night shifts.',
  },
  'pixel-gun-3d': {
    categoryLabel: 'Competitive & Action',
    description: 'Weapon categories, 3CatSpam, classic maps, and loadout secrets.',
  },
  fc: {
    categoryLabel: 'Competitive & Action',
    description: 'Tough questions on HyperMotionV, FC IQ, Rush, Chemistry, and licensing.',
  },
  gta: {
    categoryLabel: 'Competitive & Action',
    description: 'Hardcore trivia on release dates, heist totals, real names, and cheat codes.',
  },
  pes: {
    categoryLabel: 'Competitive & Action',
    description: 'Veteran trivia on Master League, FOX Engine, PES 6 Adriano, and eFootball updates.',
  },
  uncharted: {
    categoryLabel: 'Platformer & Rhythm',
    description: 'Deep lore on Drake’s surname, lost cities, ring inscriptions, and Libertalia.',
  },
  'resident-evil': {
    categoryLabel: 'Horror & Mystery',
    description: 'Expert test on outbreak dates, viruses, Tyrant models, and safe codes.',
  },
  'yugioh-duel-links': {
    categoryLabel: 'Strategy',
    description: 'Speed Duel rules, Banlist tiers, first BOXes, Skills, and meta bosses.',
  },
};

export function getCategoryLabel(category: GameCategory | 'all', lang: Language, count?: number): string {
  if (lang === 'ar') {
    const map: Record<string, string> = {
      all: `الكل (${count ?? 0})`,
      survival: 'بقاء وبناء',
      platformer: 'مغامرات وإيقاع',
      competitive: 'تنافس وأكشن',
      strategy: 'استراتيجية',
      horror: 'رعب وغموض',
    };
    return map[category];
  }
  const map: Record<string, string> = {
    all: `All (${count ?? 0})`,
    survival: 'Survival',
    platformer: 'Platformer',
    competitive: 'Action',
    strategy: 'Strategy',
    horror: 'Horror',
  };
  return map[category];
}

export function getRankByLanguage(percentage: number, lang: Language): {
  title: string;
  subtitle: string;
  tone: 'gold' | 'emerald' | 'sky' | 'slate';
} {
  if (lang === 'en') {
    if (percentage >= 90) {
      return {
        title: 'Game Legend',
        subtitle: 'Extraordinary mastery of even the trickiest details.',
        tone: 'gold',
      };
    }
    if (percentage >= 75) {
      return {
        title: 'Seasoned Pro',
        subtitle: 'Impressive performance — just steps away from perfection.',
        tone: 'emerald',
      };
    }
    if (percentage >= 50) {
      return {
        title: 'Rising Player',
        subtitle: 'Solid foundation. One more run will raise your score.',
        tone: 'sky',
      };
    }
    return {
      title: 'New Explorer',
      subtitle: 'Good start! Review the correct answers to sharpen your knowledge.',
      tone: 'slate',
    };
  }

  if (percentage >= 90) {
    return {
      title: 'أسطورة اللعبة',
      subtitle: 'معرفة استثنائية بأدق التفاصيل والأسرار.',
      tone: 'gold',
    };
  }
  if (percentage >= 75) {
    return {
      title: 'خبير متمرّس',
      subtitle: 'أداء قوي جداً، تفصل بينك وبين القمة خطوات قليلة.',
      tone: 'emerald',
    };
  }
  if (percentage >= 50) {
    return {
      title: 'لاعب واعد',
      subtitle: 'أساس جيد ومعلومات واضحة، جولة أخرى سترفع رصيدك.',
      tone: 'sky',
    };
  }
  return {
    title: 'مستكشف جديد',
    subtitle: 'بداية طيبة! راجع الإجابات الصحيحة لتتقن تفاصيل اللعبة.',
    tone: 'slate',
  };
}

export const UI_COPY = {
  ar: {
    brand: 'ساحة الأسئلة',
    navGames: 'الألعاب',
    navMiniGames: 'ألعاب مصغرة',
    navRecords: 'سجل نتائجي',
    navHow: 'طريقة اللعب',
    randomChallenge: 'تحدٍ عشوائي',
    switchToLight: 'التبديل إلى الوضع الفاتح',
    switchToDark: 'التبديل إلى الوضع الداكن',
    langSwitchLabel: 'EN',
    langSwitchAria: 'تبديل اللغة إلى الإنجليزية',
    shooterBtn: 'لعبة شوتر',
    groupGamesBtn: 'ألعاب جماعية',
    heroKicker: 'تحديات معرفية بالعربية والإنجليزية · 12 لعبة مصغرة · باركور 50 مرحلة · بيت الفانوس (رعب) · شوتر 3D',
    heroTitle: 'اختر لعبتك المفضلة واكتشف مدى إتقانك لتفاصيلها',
    heroSubtitle:
      'عشرون عالم ألعاب محبوب مع تصحيح فوري، بالإضافة إلى 12 لعبة مصغرة، وباركور من 50 مرحلة مع وحوش والزعيم AZZOUZ، ولعبة رعب منظور أول بيت الفانوس، ولعبة شوتر ثلاثية الأبعاد.',
    browseGames: 'تصفّح الألعاب',
    miniGamesBtn: '12 لعبة مصغرة',
    myRecords: 'سجل نتائجي',
    statGames: 'ألعاب متاحة حالياً',
    statQuestions: 'سؤالاً متنوعاً ومراجعاً',
    statPlayed: 'ألعاب خضت اختبارها',
    statAvg: 'متوسط أفضل نتائجك',
    catalogTitle: 'مكتبة الألعاب',
    catalogSubtitle: 'اضغط على أي لعبة لاختيار عدد الأسئلة وبدء التحدي فوراً.',
    questionsUnit: (n: number) => `${n} سؤالاً`,
    bestLabel: 'أفضل نتيجة:',
    notPlayed: 'لم تلعبها بعد',
    startShort: 'ابدأ',
    howTitle: 'كيف تعمل المسابقة؟',
    howSubtitle: 'ثلاث خطوات سريعة لتقييم معرفتك بألعابك المفضلة.',
    step1Title: 'اختر اللعبة وعدد الأسئلة',
    step1Body:
      'حدد لعبتك المفضلة ثم اختر التحدي السريع (10 أسئلة)، المتوسط (20)، أو الكامل (30 سؤالاً) مع إمكانية تفعيل مؤقت زمني لكل سؤال.',
    step2Title: 'أجب وتعلّم فوراً',
    step2Body:
      'بعد كل إجابة تعرف النتيجة فوراً مع شرح مختصر للمعلومة، وتدعم الأسئلة أيضاً أزرار لوحة المفاتيح (1 إلى 4) للتنقل السريع.',
    step3Title: 'شاهد نتيجتك وراجع أخطاءك',
    step3Body:
      'في نهاية التحدي تظهر نتيجتك الدقيقة، النسبة المئوية، واللقب الذي استحققته، مع حفظ أفضل أرقامك تلقائياً لمحاولة تحطيمها لاحقاً.',
    backToGames: 'العودة إلى الألعاب',
    attemptsCount: (n: number) => `عدد المحاولات: ${n}`,
    questionCountTitle: 'عدد الأسئلة',
    q10: '10 أسئلة',
    q10Hint: 'جولة سريعة',
    q20: '20 سؤالاً',
    q20Hint: 'تحدٍ متوسط',
    q30: '30 سؤالاً',
    q30Hint: 'التحدي الكامل',
    timerTitle: 'المؤقت لكل سؤال',
    noTimer: 'بدون مؤقت',
    sec20: '20 ثانية',
    orderTitle: 'ترتيب الأسئلة',
    shuffled: 'عشوائي',
    ordered: 'بالترتيب',
    keyboardHint: 'يمكنك أيضاً استخدام أزرار الأرقام (1–4) لاختيار الإجابة وزر Enter للانتقال للسؤال التالي.',
    startChallenge: 'ابدأ التحدي الآن',
    questionProgress: (cur: number, total: number) => `سؤال ${cur} / ${total}`,
    scoreLabel: 'النتيجة:',
    secSuffix: 'ث',
    muteAudio: 'كتم الصوت',
    unmuteAudio: 'تفعيل الصوت',
    exitQuiz: 'إنهاء الاختبار',
    exitPrompt: 'هل تريد مغادرة التحدي؟ لن تُحفظ نتيجتك الحالية.',
    continuePlaying: 'متابعة اللعب',
    confirmExit: 'خروج',
    difficultyLabel: 'مستوى الصعوبة:',
    chooseOne: 'اختر إجابة واحدة',
    diffEasy: 'سهل',
    diffMedium: 'متوسط',
    diffHard: 'متقدم',
    correctShort: 'صحيحة',
    wrongShort: 'خاطئة',
    correctBanner: 'إجابة صحيحة! أحسنت',
    timeoutBanner: 'انتهى الوقت المخصص لهذا السؤال',
    wrongBanner: 'إجابة غير صحيحة — الإجابة الصحيحة موضّحة بالأخضر',
    nextQuestion: 'السؤال التالي',
    showResults: 'عرض النتيجة النهائية',
    optionLetters: ['أ', 'ب', 'ج', 'د'],
    resultFor: (name: string) => `نتيجة اختبار ${name}`,
    newBest: 'رقم قياسي جديد!',
    correctAnswers: 'إجابات صحيحة',
    wrongAnswers: 'إجابات خاطئة',
    bestStreak: 'أطول سلسلة صحيحة',
    avgTime: 'متوسط وقت السؤال',
    savedBest: (name: string) => `أفضل نتيجة مسجّلة لك في ${name}:`,
    retry: 'إعادة الاختبار',
    reviewAnswers: 'مراجعة الإجابات',
    chooseAnother: 'اختيار لعبة أخرى',
    backToResults: 'العودة إلى النتيجة',
    retryShort: 'إعادة المحاولة',
    reviewTitle: (name: string) => `مراجعة إجابات ${name}`,
    reviewSummary: (c: number, t: number) => `أجبت بشكل صحيح على ${c} من أصل ${t} سؤالاً.`,
    filterAll: (n: number) => `الكل (${n})`,
    filterCorrect: (n: number) => `الصحيحة (${n})`,
    filterWrong: (n: number) => `الخاطئة (${n})`,
    emptyReview: 'لا توجد أسئلة ضمن هذا التصنيف.',
    yourAnswer: 'إجابتك',
    rightAnswer: 'الإجابة الصحيحة',
    timedOutText: 'انتهى الوقت دون إجابة',
    recordsTitle: 'سجل نتائجي',
    recordsSubtitle: 'تُحفظ جميع نتائجك محلياً في متصفحك لمتابعة تقدمك في كل لعبة.',
    clearRecords: 'مسح السجل',
    confirmClearText: 'هل أنت متأكد من مسح جميع نتائجك وسجل محاولاتك المحفوظة؟',
    cancel: 'إلغاء',
    confirmClear: 'تأكيد المسح',
    playedGames: 'ألعاب مجرّبة',
    totalRounds: 'إجمالي الجولات',
    bestPerGame: 'أفضل نتيجة لكل لعبة',
    attemptsWord: 'محاولة',
    play: 'العب',
    noResultsYet: 'لا توجد نتائج بعد',
    startNow: 'ابدأ الآن',
    recentAttempts: 'آخر المحاولات',
    emptyHistory: 'لم تكمل أي اختبار بعد. اختر لعبة من القائمة الرئيسية وابدأ أول تحدٍ!',
    colGame: 'اللعبة',
    colScore: 'النتيجة',
    colPct: 'النسبة',
    colStreak: 'أطول سلسلة',
    colDate: 'التاريخ',
    footerTagline: 'ساحة الأسئلة · تحديات معرفية لأشهر ألعاب الفيديو',
    designerLabel: 'تصميم:',
    documentTitle: 'ساحة الأسئلة — اختبارات ألعاب الفيديو',
  },
  en: {
    brand: 'Quiz Arena',
    navGames: 'Games',
    navMiniGames: 'Mini-Games',
    navRecords: 'My Scores',
    navHow: 'How It Works',
    randomChallenge: 'Random Quiz',
    switchToLight: 'Switch to light mode',
    switchToDark: 'Switch to dark mode',
    langSwitchLabel: 'عربي',
    langSwitchAria: 'Switch language to Arabic',
    shooterBtn: 'Shooter Game',
    groupGamesBtn: 'Group Games',
    heroKicker: 'Arabic & English Trivia · 12 Mini-Games · 50-Stage Parkour · Lantern Manor Horror · 3D Shooter',
    heroTitle: 'Pick your favorite game and test how well you know it',
    heroSubtitle:
      'Twenty iconic games packed with tough trivia questions and instant feedback, plus 12 mini-games, a 50-stage Parkour adventure with final boss AZZOUZ, first-person horror escape Lantern Manor, and a 3D FPS shooter.',
    browseGames: 'Browse Games',
    miniGamesBtn: '12 Mini-Games',
    myRecords: 'My Scores',
    statGames: 'Games available',
    statQuestions: 'Unique trivia questions',
    statPlayed: 'Games tried',
    statAvg: 'Avg. best score',
    catalogTitle: 'Game Library',
    catalogSubtitle: 'Select any game to pick your question count and jump right in.',
    questionsUnit: (n: number) => `${n} questions`,
    bestLabel: 'Best:',
    notPlayed: 'Not played yet',
    startShort: 'Play',
    howTitle: 'How It Works',
    howSubtitle: 'Three quick steps to put your gaming knowledge to the test.',
    step1Title: 'Pick a game & length',
    step1Body:
      'Choose your game, then play a quick 10-question round, 20 questions, or the full 30-question challenge with an optional timer.',
    step2Title: 'Answer & learn instantly',
    step2Body:
      'See instant feedback with a brief explanation after every question. Keyboard shortcuts (1–4 and Enter) are supported too.',
    step3Title: 'See your rank & review',
    step3Body:
      'Finish with your exact score, percentage, and earned title — then review missed questions and beat your personal best.',
    backToGames: 'Back to Games',
    attemptsCount: (n: number) => `Attempts: ${n}`,
    questionCountTitle: 'Question Count',
    q10: '10 Questions',
    q10Hint: 'Quick round',
    q20: '20 Questions',
    q20Hint: 'Standard run',
    q30: '30 Questions',
    q30Hint: 'Full challenge',
    timerTitle: 'Timer Per Question',
    noTimer: 'No timer',
    sec20: '20 seconds',
    orderTitle: 'Question Order',
    shuffled: 'Shuffled',
    ordered: 'In order',
    keyboardHint: 'Tip: Use number keys (1–4) to answer and Enter for the next question.',
    startChallenge: 'Start Challenge',
    questionProgress: (cur: number, total: number) => `Question ${cur} / ${total}`,
    scoreLabel: 'Score:',
    secSuffix: 's',
    muteAudio: 'Mute sound',
    unmuteAudio: 'Enable sound',
    exitQuiz: 'Exit quiz',
    exitPrompt: 'Leave this quiz? Your current progress will not be saved.',
    continuePlaying: 'Keep Playing',
    confirmExit: 'Exit',
    difficultyLabel: 'Difficulty:',
    chooseOne: 'Pick one answer',
    diffEasy: 'Easy',
    diffMedium: 'Medium',
    diffHard: 'Hard',
    correctShort: 'Correct',
    wrongShort: 'Wrong',
    correctBanner: 'Correct! Nice one',
    timeoutBanner: 'Time ran out for this question',
    wrongBanner: 'Not quite — the correct answer is highlighted in green',
    nextQuestion: 'Next Question',
    showResults: 'View Final Score',
    optionLetters: ['A', 'B', 'C', 'D'],
    resultFor: (name: string) => `${name} Results`,
    newBest: 'New Personal Best!',
    correctAnswers: 'Correct',
    wrongAnswers: 'Incorrect',
    bestStreak: 'Best Streak',
    avgTime: 'Avg. Time',
    savedBest: (name: string) => `Your best recorded score in ${name}:`,
    retry: 'Play Again',
    reviewAnswers: 'Review Answers',
    chooseAnother: 'Choose Another Game',
    backToResults: 'Back to Results',
    retryShort: 'Try Again',
    reviewTitle: (name: string) => `Answer Review — ${name}`,
    reviewSummary: (c: number, t: number) => `You answered ${c} out of ${t} questions correctly.`,
    filterAll: (n: number) => `All (${n})`,
    filterCorrect: (n: number) => `Correct (${n})`,
    filterWrong: (n: number) => `Wrong (${n})`,
    emptyReview: 'No questions match this filter.',
    yourAnswer: 'Your answer',
    rightAnswer: 'Correct answer',
    timedOutText: 'Time expired — no answer selected',
    recordsTitle: 'My Scores',
    recordsSubtitle: 'All scores are saved locally in your browser so you can track every game.',
    clearRecords: 'Clear History',
    confirmClearText: 'Are you sure you want to delete all saved scores and attempt history?',
    cancel: 'Cancel',
    confirmClear: 'Confirm Delete',
    playedGames: 'Games tried',
    totalRounds: 'Total rounds',
    bestPerGame: 'Best Score Per Game',
    attemptsWord: 'runs',
    play: 'Play',
    noResultsYet: 'No scores yet',
    startNow: 'Play now',
    recentAttempts: 'Recent Attempts',
    emptyHistory: 'No quizzes completed yet. Pick a game from the library to start!',
    colGame: 'Game',
    colScore: 'Score',
    colPct: 'Accuracy',
    colStreak: 'Best Streak',
    colDate: 'Date',
    footerTagline: 'Quiz Arena · Trivia Challenges for Iconic Video Games',
    designerLabel: 'Designed by:',
    documentTitle: 'Quiz Arena — Video Game Trivia',
  },
} as const;

export const MINIGAMES_COPY = {
  ar: {
    sectionTitle: 'ألعاب مصغرة سريعة (12 لعبة)',
    sectionSubtitle: 'اختر أي لعبة مصغرة: رد الفعل، الذاكرة، التصويب، الحساب، التسلسل، كرة قدم، FPS، دمج، CPS، سرعة الكتابة، خدعة الألوان، وذاكرة الأرقام.',
    openAll: 'فتح قسم الألعاب المصغرة',
    backToHub: 'العودة إلى الألعاب المصغرة',
    playAgain: 'العب مجدداً',
    start: 'ابدأ الآن',
    best: 'أفضل رقم:',
    noRecord: 'لا يوجد رقم بعد',
    newBest: 'رقم قياسي جديد!',
    games: {
      reaction: {
        title: 'سرعة رد الفعل',
        short: 'اضغط فور تغيّر اللون إلى الأخضر.',
        unit: 'مللي ثانية',
      },
      memory: {
        title: 'ذاكرة البطاقات',
        short: 'اعثر على الأزواج الـ 8 المتطابقة بأقل عدد من المحاولات.',
        unit: 'محاولة',
      },
      aim: {
        title: 'تدريب التصويب',
        short: 'أصب أكبر عدد من الأهداف خلال 25 ثانية.',
        unit: 'نقطة',
      },
      math: {
        title: 'الحساب السريع',
        short: 'حل أكبر عدد من المعادلات المتدرجة في 45 ثانية.',
        unit: 'نقطة',
      },
      pattern: {
        title: 'تذكّر التسلسل',
        short: 'كرّر تسلسل الأضواء والأصوات المتزايد كل جولة.',
        unit: 'مستوى',
      },
      football: {
        title: 'كرة قدم',
        short: 'سجّل أهدافاً وتفوّق على حارس المرمى في ركلات الترجيح.',
        unit: 'هدف',
      },
      fps: {
        title: 'اختبار FPS',
        short: 'اعرف كم فريم (FPS) يعطيك جهازك مع عداد مباشر وضغط رسومي.',
        unit: 'FPS',
      },
      merge: {
        title: 'دمج العناصر',
        short: 'ادمج عنصراً مع آخر لاكتشاف أشياء جديدة (ماء + ماء = بحيرة).',
        unit: 'عنصر',
      },
      cps: {
        title: 'اختبار سرعة الضغط (CPS)',
        short: 'قِس كم ضغطة في الثانية خلال 3 أو 5 أو 7 أو 10 ثوانٍ.',
        unit: 'CPS',
      },
      typing: {
        title: 'سرعة الكتابة',
        short: 'اكتب كلمات الألعاب بسرعة ودقة لقياس سرعتك (WPM) في 30 ثانية.',
        unit: 'WPM',
      },
      stroop: {
        title: 'خدعة الألوان',
        short: 'اختر لون الخط المكتوب به الكلمة وليس معناها في 30 ثانية.',
        unit: 'نقطة',
      },
      chimp: {
        title: 'ذاكرة الأرقام',
        short: 'اضغط على الأرقام بالترتيب بعد اختفائها عند أول ضغطة.',
        unit: 'أرقام',
      },
    },
  },
  en: {
    sectionTitle: 'Quick Mini-Games (12 Games)',
    sectionSubtitle: 'Pick any mini-game: reflexes, memory, aim, math, pattern, football, FPS, merge, CPS, typing speed, color stroop, or number memory.',
    openAll: 'Open Mini-Games Hub',
    backToHub: 'Back to Mini-Games',
    playAgain: 'Play Again',
    start: 'Start Game',
    best: 'Best:',
    noRecord: 'No record yet',
    newBest: 'New Personal Best!',
    games: {
      reaction: {
        title: 'Reaction Test',
        short: 'Tap the instant the screen turns emerald green.',
        unit: 'ms',
      },
      memory: {
        title: 'Memory Flip',
        short: 'Match all 8 gaming icon pairs in the fewest moves.',
        unit: 'moves',
      },
      aim: {
        title: 'Aim Trainer',
        short: 'Hit as many moving targets as you can in 25 seconds.',
        unit: 'pts',
      },
      math: {
        title: 'Speed Math',
        short: 'Solve rapid arithmetic sprints in 45 seconds.',
        unit: 'pts',
      },
      pattern: {
        title: 'Pattern Repeat',
        short: 'Repeat the growing sequence of lit pads and tones.',
        unit: 'lvl',
      },
      football: {
        title: 'Football',
        short: 'Aim your shots and beat the keeper in a penalty shootout.',
        unit: 'goals',
      },
      fps: {
        title: 'FPS Test',
        short: 'Measure your live FPS and frame time under stress.',
        unit: 'FPS',
      },
      merge: {
        title: 'Element Merge',
        short: 'Combine two items to discover new ones (Water + Water = Lake).',
        unit: 'items',
      },
      cps: {
        title: 'CPS Test',
        short: 'Measure your clicks per second across 3s, 5s, 7s, or 10s.',
        unit: 'CPS',
      },
      typing: {
        title: 'Typing Speed',
        short: 'Type gaming words fast and accurately to measure WPM in 30s.',
        unit: 'WPM',
      },
      stroop: {
        title: 'Color Stroop',
        short: 'Pick the ink color, not the written word, in 30 seconds.',
        unit: 'pts',
      },
      chimp: {
        title: 'Number Memory',
        short: 'Tap numbers in ascending order after they hide on the first tap.',
        unit: 'nums',
      },
    },
  },
} as const;
