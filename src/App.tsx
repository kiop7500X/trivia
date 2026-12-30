import { useCallback, useEffect, useState } from 'react';
import { CardWarView } from './components/CardWarView';
import { ChessGameView } from './components/ChessGameView';
import { CityBuilderView } from './components/CityBuilderView';
import { FighterGameView } from './components/FighterGameView';
import { FootballCareerView } from './components/FootballCareerView';
import { FootballDraftView } from './components/FootballDraftView';
import { GroupGamesView } from './components/GroupGamesView';
import { HeadSoccerView } from './components/HeadSoccerView';
import { HomeView } from './components/HomeView';
import { HorrorGameView } from './components/HorrorGameView';
import { KrillionGameView } from './components/KrillionGameView';
import { MiniGamesView } from './components/MiniGamesView';
import { ParkourGameView } from './components/ParkourGameView';
import { QuizPlayView } from './components/QuizPlayView';
import { QuizSetupView } from './components/QuizSetupView';
import { RecordsView } from './components/RecordsView';
import { ResultsView } from './components/ResultsView';
import { ReviewView } from './components/ReviewView';
import { ShooterGameView } from './components/ShooterGameView';
import { SupermarketGameView } from './components/SupermarketGameView';
import { TopBar, type HomeTab } from './components/TopBar';
import { GAMES } from './data/games';
import { loadKrillionBests, saveKrillionBest } from './data/krillion';
import { QUESTIONS_EN_MAP } from './data/questionsEn';
import { UI_COPY } from './i18n';
import type {
  AnswerRecord,
  AppView,
  GameDefinition,
  Language,
  MiniGameBestMap,
  MiniGameId,
  QuizSettings,
  RecentAttempt,
  StatsMap,
  ThemeMode,
  TriviaQuestion,
} from './types';
import { playClickSound, playFinishSound } from './utils/sound';
import {
  clearAllRecords,
  loadHistory,
  loadLanguage,
  loadMiniGameBests,
  loadSoundEnabled,
  loadStats,
  loadTheme,
  saveGameResult,
  saveLanguage,
  saveMiniGameBest,
  saveSoundEnabled,
  saveTheme,
} from './utils/storage';

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getQuestionsForLanguage(game: GameDefinition, lang: Language): TriviaQuestion[] {
  if (lang === 'en') {
    const enList = QUESTIONS_EN_MAP[game.id];
    if (enList && enList.length > 0) return enList;
  }
  return game.questions;
}

function buildSessionQuestions(
  game: GameDefinition,
  settings: QuizSettings,
  lang: Language
): TriviaQuestion[] {
  const source = getQuestionsForLanguage(game, lang);
  const baseList = settings.shuffle ? shuffleArray(source) : [...source];
  const sliced = baseList.slice(0, Math.min(settings.questionCount, baseList.length));

  return sliced.map((q) => {
    const tagged = q.options.map((text, idx) => ({
      text,
      isCorrect: idx === q.correctIndex,
    }));
    const shuffledOptions = shuffleArray(tagged);
    const newCorrectIndex = shuffledOptions.findIndex((o) => o.isCorrect) as 0 | 1 | 2 | 3;

    return {
      ...q,
      options: [
        shuffledOptions[0].text,
        shuffledOptions[1].text,
        shuffledOptions[2].text,
        shuffledOptions[3].text,
      ],
      correctIndex: newCorrectIndex,
    };
  });
}

export default function App() {
  const [view, setView] = useState<AppView>('HOME');
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [lang, setLang] = useState<Language>(() => loadLanguage());

  const [selectedGame, setSelectedGame] = useState<GameDefinition | null>(null);
  const [settings, setSettings] = useState<QuizSettings>({
    questionCount: 30,
    timerSeconds: 0,
    shuffle: true,
  });
  const [sessionQuestions, setSessionQuestions] = useState<TriviaQuestion[]>([]);
  const [sessionKey, setSessionKey] = useState(0);
  const [lastAnswers, setLastAnswers] = useState<AnswerRecord[]>([]);
  const [lastBestStreak, setLastBestStreak] = useState(0);
  const [isNewBest, setIsNewBest] = useState(false);

  const [stats, setStats] = useState<StatsMap>(() => loadStats());
  const [miniGameBests, setMiniGameBests] = useState<MiniGameBestMap>(() => loadMiniGameBests());
  const [krillionBests, setKrillionBests] = useState<Record<string, number>>(() => loadKrillionBests());
  const [krillionGameId, setKrillionGameId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<HomeTab>('main');
  const [initialGroupGame, setInitialGroupGame] = useState<null | 'huroof' | 'mafia'>(null);
  const [activeMiniGame, setActiveMiniGame] = useState<MiniGameId | null>(null);
  const [history, setHistory] = useState<RecentAttempt[]>(() => loadHistory());
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => loadSoundEnabled());

  const t = UI_COPY[lang];

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    saveTheme(theme);
  }, [theme]);

  // Sync lang, dir, and document title on <html>
  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title = UI_COPY[lang].documentTitle;
    saveLanguage(lang);
  }, [lang]);

  // Warn before closing tab / leaving site (including Ctrl+W)
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
      return '';
    };
    const handleCtrlW = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'w') {
        e.preventDefault();
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('keydown', handleCtrlW, { capture: true });
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('keydown', handleCtrlW, { capture: true });
    };
  }, []);

  const handleToggleTheme = useCallback(() => {
    if (soundEnabled) playClickSound();
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, [soundEnabled]);

  const handleToggleLang = useCallback(() => {
    if (soundEnabled) playClickSound();
    const prev = lang;
    const next: Language = prev === 'ar' ? 'en' : 'ar';

    if (selectedGame) {
      const prevBank = getQuestionsForLanguage(selectedGame, prev);
      const nextBank = getQuestionsForLanguage(selectedGame, next);

      const translateQuestion = (q: TriviaQuestion): TriviaQuestion => {
        const origPrev = prevBank.find((item) => item.id === q.id);
        const origNext = nextBank.find((item) => item.id === q.id);
        if (!origPrev || !origNext) return q;

        // Preserve the exact shuffled slot order of the 4 choices
        const mappedOptions = q.options.map((text, fallbackIdx) => {
          const origIdx = origPrev.options.indexOf(text);
          return origNext.options[origIdx !== -1 ? origIdx : fallbackIdx];
        }) as [string, string, string, string];

        return {
          ...origNext,
          options: mappedOptions,
          correctIndex: q.correctIndex,
        };
      };

      if (view === 'PLAYING' && sessionQuestions.length > 0) {
        setSessionQuestions((curr) => curr.map(translateQuestion));
      }
      if ((view === 'RESULTS' || view === 'REVIEW') && lastAnswers.length > 0) {
        setLastAnswers((curr) =>
          curr.map((rec) => ({
            ...rec,
            question: translateQuestion(rec.question),
          }))
        );
      }
    }

    setLang(next);
  }, [lang, lastAnswers.length, selectedGame, sessionQuestions.length, soundEnabled, view]);

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      saveSoundEnabled(next);
      return next;
    });
  }, []);

  const navigateHome = useCallback(() => {
    if (soundEnabled) playClickSound();
    setInitialGroupGame(null);
    setView('HOME');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [soundEnabled]);

  const handleSelectTab = useCallback(
    (tab: HomeTab) => {
      if (soundEnabled) playClickSound();
      setActiveTab(tab);
      setInitialGroupGame(null);
      setView('HOME');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [soundEnabled]
  );

  const navigateRecords = useCallback(() => {
    if (soundEnabled) playClickSound();
    setView('RECORDS');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [soundEnabled]);

  const handleOpenMiniGames = useCallback(
    (id?: MiniGameId) => {
      if (soundEnabled) playClickSound();
      setActiveTab('mini');
      setActiveMiniGame(id ?? null);
      setView('MINIGAMES');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [soundEnabled]
  );

  const handleOpenGroupGame = useCallback(
    (id: 'huroof' | 'mafia') => {
      if (soundEnabled) playClickSound();
      setActiveTab('group');
      setInitialGroupGame(id);
      setView('GROUP_GAMES');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [soundEnabled]
  );

  const handleOpenShooter = useCallback(() => {
    if (soundEnabled) playClickSound();
    setView('SHOOTER');
    window.scrollTo({ top: 0 });
  }, [soundEnabled]);

  const handleOpenKrillion = useCallback(
    (gameId?: string) => {
      if (soundEnabled) playClickSound();
      setKrillionGameId(gameId ?? null);
      setView('KRILLION');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [soundEnabled]
  );

  const handleOpenFootballDraft = useCallback(() => {
    if (soundEnabled) playClickSound();
    setView('FOOTBALL_DRAFT');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [soundEnabled]);

  const handleOpenFootballCareer = useCallback(() => {
    if (soundEnabled) playClickSound();
    setView('FOOTBALL_CAREER');
    window.scrollTo({ top: 0 });
  }, [soundEnabled]);

  const handleOpenParkour = useCallback(() => {
    if (soundEnabled) playClickSound();
    setView('PARKOUR');
    window.scrollTo({ top: 0 });
  }, [soundEnabled]);

  const handleOpenHorror = useCallback(() => {
    if (soundEnabled) playClickSound();
    setView('HORROR');
    window.scrollTo({ top: 0 });
  }, [soundEnabled]);

  const handleOpenChess = useCallback(() => {
    if (soundEnabled) playClickSound();
    setView('CHESS');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [soundEnabled]);

  const handleOpenSupermarket = useCallback(() => {
    if (soundEnabled) playClickSound();
    setView('SUPERMARKET');
    window.scrollTo({ top: 0 });
  }, [soundEnabled]);

  const handleOpenCity = useCallback(() => {
    if (soundEnabled) playClickSound();
    setView('CITY');
    window.scrollTo({ top: 0 });
  }, [soundEnabled]);

  const handleOpenCardWar = useCallback(() => {
    if (soundEnabled) playClickSound();
    setView('CARD_WAR');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [soundEnabled]);

  const handleOpenFighter = useCallback(() => {
    if (soundEnabled) playClickSound();
    setView('FIGHTER');
    window.scrollTo({ top: 0 });
  }, [soundEnabled]);

  const handleOpenHeadSoccer = useCallback(() => {
    if (soundEnabled) playClickSound();
    setView('HEAD_SOCCER');
    window.scrollTo({ top: 0 });
  }, [soundEnabled]);

  const handleRecordKrillionBest = useCallback((gameId: string, depth: number) => {
    const saved = saveKrillionBest(gameId, depth);
    setKrillionBests(saved.bests);
    return { isNewBest: saved.isNewBest };
  }, []);

  const handleRecordMiniGame = useCallback(
    (id: MiniGameId, value: number, lowerIsBetter: boolean) => {
      const saved = saveMiniGameBest(id, value, lowerIsBetter);
      setMiniGameBests(saved.bests);
      return { isNewBest: saved.isNewBest };
    },
    []
  );

  const handleSelectGame = useCallback(
    (game: GameDefinition) => {
      if (soundEnabled) playClickSound();
      setActiveTab('quizzes');
      setSelectedGame(game);
      setView('SETUP');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [soundEnabled]
  );

  const handleStartQuiz = useCallback(
    (targetGame?: GameDefinition) => {
      const active = targetGame ?? selectedGame;
      if (!active) return;
      if (soundEnabled) playClickSound();
      const prepared = buildSessionQuestions(active, settings, lang);
      setSelectedGame(active);
      setSessionQuestions(prepared);
      setSessionKey((k) => k + 1);
      setLastAnswers([]);
      setLastBestStreak(0);
      setIsNewBest(false);
      setView('PLAYING');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [lang, selectedGame, settings, soundEnabled]
  );

  const handleQuickRandom = useCallback(() => {
    const randomGame = GAMES[Math.floor(Math.random() * GAMES.length)];
    handleSelectGame(randomGame);
  }, [handleSelectGame]);

  const handleQuizComplete = useCallback(
    (answers: AnswerRecord[], bestStreak: number) => {
      if (!selectedGame) return;
      const score = answers.filter((a) => a.isCorrect).length;
      const saved = saveGameResult(
        selectedGame.id,
        selectedGame.titleAr,
        score,
        answers.length,
        bestStreak
      );

      if (soundEnabled) {
        playFinishSound(saved.isNewBest);
      }

      setStats(saved.stats);
      setHistory(saved.history);
      setIsNewBest(saved.isNewBest);
      setLastAnswers(answers);
      setLastBestStreak(bestStreak);
      setView('RESULTS');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [selectedGame, soundEnabled]
  );

  const handleClearAll = useCallback(() => {
    clearAllRecords();
    setStats({});
    setHistory([]);
  }, []);

  if (view === 'SHOOTER') {
    return (
      <ShooterGameView
        lang={lang}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        onExit={navigateHome}
      />
    );
  }

  if (view === 'HORROR') {
    return (
      <HorrorGameView
        lang={lang}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        onExit={navigateHome}
      />
    );
  }

  if (view === 'SUPERMARKET') {
    return (
      <SupermarketGameView
        lang={lang}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        onExit={navigateHome}
      />
    );
  }

  if (view === 'CITY') {
    return (
      <CityBuilderView
        lang={lang}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        onExit={navigateHome}
      />
    );
  }

  if (view === 'CARD_WAR') {
    return (
      <CardWarView
        lang={lang}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        onBackHome={navigateHome}
      />
    );
  }

  if (view === 'FIGHTER') {
    return (
      <FighterGameView
        lang={lang}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        onExit={navigateHome}
      />
    );
  }

  if (view === 'FOOTBALL_CAREER') {
    return (
      <FootballCareerView
        lang={lang}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        onBackHome={navigateHome}
      />
    );
  }

  if (view === 'HEAD_SOCCER') {
    return (
      <HeadSoccerView
        lang={lang}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        onBackHome={navigateHome}
      />
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F7F9] text-slate-900 transition-colors duration-200 dark:bg-[#0C0F14] dark:text-[#F1F5F9]">
      <TopBar
        currentView={view}
        activeTab={activeTab}
        lang={lang}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onToggleLang={handleToggleLang}
        onSelectTab={handleSelectTab}
        onNavigateRecords={navigateRecords}
      />

      <div className="flex-1">
        {view === 'HOME' && (
          <HomeView
            activeTab={activeTab}
            stats={stats}
            miniGameBests={miniGameBests}
            krillionBests={krillionBests}
            lang={lang}
            onSelectTab={handleSelectTab}
            onSelectGame={handleSelectGame}
            onOpenMiniGame={handleOpenMiniGames}
            onOpenGroupGame={handleOpenGroupGame}
            onOpenKrillion={handleOpenKrillion}
            onOpenFootballDraft={handleOpenFootballDraft}
            onOpenFootballCareer={handleOpenFootballCareer}
            onOpenShooter={handleOpenShooter}
            onOpenParkour={handleOpenParkour}
            onOpenHorror={handleOpenHorror}
            onOpenChess={handleOpenChess}
            onOpenSupermarket={handleOpenSupermarket}
            onOpenCity={handleOpenCity}
            onOpenCardWar={handleOpenCardWar}
            onOpenFighter={handleOpenFighter}
            onOpenHeadSoccer={handleOpenHeadSoccer}
            onQuickRandom={handleQuickRandom}
            onOpenRecords={navigateRecords}
          />
        )}

        {view === 'CHESS' && (
          <ChessGameView
            lang={lang}
            soundEnabled={soundEnabled}
            onToggleSound={handleToggleSound}
            onBackHome={navigateHome}
          />
        )}

        {view === 'PARKOUR' && (
          <ParkourGameView
            lang={lang}
            soundEnabled={soundEnabled}
            onToggleSound={handleToggleSound}
            onBackHome={navigateHome}
          />
        )}

        {view === 'FOOTBALL_DRAFT' && (
          <FootballDraftView lang={lang} onBackHome={navigateHome} />
        )}

        {view === 'KRILLION' && (
          <KrillionGameView
            key={krillionGameId ?? 'hub'}
            lang={lang}
            initialGameId={krillionGameId}
            bests={krillionBests}
            soundEnabled={soundEnabled}
            onToggleSound={handleToggleSound}
            onRecordBest={handleRecordKrillionBest}
            onBackHome={navigateHome}
          />
        )}

        {view === 'MINIGAMES' && (
          <MiniGamesView
            lang={lang}
            activeGame={activeMiniGame}
            bests={miniGameBests}
            soundEnabled={soundEnabled}
            onToggleSound={handleToggleSound}
            onSelectMiniGame={setActiveMiniGame}
            onRecordScore={handleRecordMiniGame}
            onBackHome={() => handleSelectTab('mini')}
          />
        )}

        {view === 'GROUP_GAMES' && (
          <GroupGamesView
            key={initialGroupGame ?? 'hub'}
            lang={lang}
            initialGame={initialGroupGame}
            soundEnabled={soundEnabled}
            onToggleSound={handleToggleSound}
            onBackHome={() => handleSelectTab('group')}
          />
        )}

        {view === 'SETUP' && selectedGame && (
          <QuizSetupView
            game={selectedGame}
            lang={lang}
            gameStats={stats[selectedGame.id]}
            settings={settings}
            onChangeSettings={setSettings}
            onStart={() => handleStartQuiz()}
            onPlayKrillion={() => handleOpenKrillion(selectedGame.id)}
            onBack={() => handleSelectTab('quizzes')}
          />
        )}

        {view === 'PLAYING' && selectedGame && sessionQuestions.length > 0 && (
          <QuizPlayView
            key={sessionKey}
            game={selectedGame}
            lang={lang}
            questions={sessionQuestions}
            settings={settings}
            soundEnabled={soundEnabled}
            onToggleSound={handleToggleSound}
            onComplete={handleQuizComplete}
            onExit={() => setView('SETUP')}
          />
        )}

        {view === 'RESULTS' && selectedGame && (
          <ResultsView
            game={selectedGame}
            lang={lang}
            answers={lastAnswers}
            bestStreak={lastBestStreak}
            isNewBest={isNewBest}
            gameStats={stats[selectedGame.id]}
            onReview={() => setView('REVIEW')}
            onRetry={() => handleStartQuiz(selectedGame)}
            onChooseAnother={navigateHome}
          />
        )}

        {view === 'REVIEW' && selectedGame && (
          <ReviewView
            game={selectedGame}
            lang={lang}
            answers={lastAnswers}
            onBackToResults={() => setView('RESULTS')}
            onRetry={() => handleStartQuiz(selectedGame)}
          />
        )}

        {view === 'RECORDS' && (
          <RecordsView
            stats={stats}
            lang={lang}
            history={history}
            onPlayGame={handleSelectGame}
            onClearAll={handleClearAll}
            onBackHome={navigateHome}
          />
        )}
      </div>

      {/* Quiet, clean footer with designer credit kiop7500X */}
      <footer className="border-t border-slate-200 bg-white py-6 transition-colors duration-200 dark:border-white/6 dark:bg-[#0A0D12]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 text-xs text-slate-600 dark:text-slate-400 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 sm:justify-start">
            <span>{t.footerTagline}</span>
            <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
            <span>
              {t.designerLabel}{' '}
              <span className="font-mono font-semibold text-amber-600 dark:text-amber-400" dir="ltr">
                kiop7500X (Mohammad Al-Azzah)
              </span>
            </span>
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={navigateHome}
              className="transition-colors hover:text-slate-900 dark:hover:text-slate-200 cursor-pointer"
            >
              {t.navGames}
            </button>
            <button
              type="button"
              onClick={navigateRecords}
              className="transition-colors hover:text-slate-900 dark:hover:text-slate-200 cursor-pointer"
            >
              {t.navRecords}
            </button>
          </div>
        </div>
        <div className="mx-auto mt-3 max-w-6xl px-4 text-center text-xs font-medium text-slate-500 dark:text-slate-400 sm:px-6 lg:px-8">
          <span dir="ltr">bassel is a larper</span>
        </div>
      </footer>
    </div>
  );
}
