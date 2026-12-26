import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flame,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from 'lucide-react';
import { UI_COPY } from '../i18n';
import type { AnswerRecord, GameDefinition, Language, QuizSettings, TriviaQuestion } from '../types';
import { playClickSound, playCorrectSound, playWrongSound } from '../utils/sound';

interface QuizPlayViewProps {
  game: GameDefinition;
  lang: Language;
  questions: TriviaQuestion[];
  settings: QuizSettings;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onComplete: (answers: AnswerRecord[], bestStreak: number) => void;
  onExit: () => void;
}

export function QuizPlayView({
  game,
  lang,
  questions,
  settings,
  soundEnabled,
  onToggleSound,
  onComplete,
  onExit,
}: QuizPlayViewProps) {
  const t = UI_COPY[lang];
  const ForwardArrow = lang === 'ar' ? ArrowLeft : ArrowRight;
  const gameTitle = lang === 'en' ? game.titleEn : game.titleAr;

  const diffLabels: Record<TriviaQuestion['difficulty'], string> = {
    easy: t.diffEasy,
    medium: t.diffMedium,
    hard: t.diffHard,
  };

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [answers, setAnswers] = useState<AnswerRecord[]>([]);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState<number>(settings.timerSeconds);
  const [confirmExit, setConfirmExit] = useState(false);

  const questionStartRef = useRef<number>(Date.now());
  const currentQuestion = questions[currentIndex];
  const isLast = currentIndex === questions.length - 1;

  const commitAnswer = useCallback(
    (choice: number | null, wasTimeout = false) => {
      if (answered) return;
      const elapsed = Math.max(0, Math.round((Date.now() - questionStartRef.current) / 1000));
      const isCorrect = choice !== null && choice === currentQuestion.correctIndex;

      setSelectedIndex(choice);
      setTimedOut(wasTimeout);
      setAnswered(true);

      if (isCorrect) {
        if (soundEnabled) playCorrectSound();
        setScore((prev) => prev + 1);
        setStreak((prev) => {
          const next = prev + 1;
          setBestStreak((b) => Math.max(b, next));
          return next;
        });
      } else {
        if (soundEnabled) playWrongSound();
        setStreak(0);
      }

      const record: AnswerRecord = {
        question: currentQuestion,
        selectedIndex: choice,
        isCorrect,
        timeTakenSec: elapsed,
      };
      setAnswers((prev) => [...prev, record]);
    },
    [answered, currentQuestion, soundEnabled]
  );

  const handleNext = useCallback(() => {
    if (!answered) return;
    if (soundEnabled) playClickSound();

    if (isLast) {
      onComplete(answers, bestStreak);
      return;
    }

    setCurrentIndex((prev) => prev + 1);
    setSelectedIndex(null);
    setAnswered(false);
    setTimedOut(false);
    setSecondsLeft(settings.timerSeconds);
    questionStartRef.current = Date.now();
  }, [answered, answers, bestStreak, isLast, onComplete, settings.timerSeconds, soundEnabled]);

  useEffect(() => {
    if (settings.timerSeconds <= 0 || answered || confirmExit) return;

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          commitAnswer(null, true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [answered, commitAnswer, confirmExit, currentIndex, settings.timerSeconds]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (confirmExit) return;
      if (!answered) {
        if (e.key === '1') commitAnswer(0);
        else if (e.key === '2') commitAnswer(1);
        else if (e.key === '3') commitAnswer(2);
        else if (e.key === '4') commitAnswer(3);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleNext();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [answered, commitAnswer, confirmExit, handleNext]);

  const progressPct = ((currentIndex + (answered ? 1 : 0)) / questions.length) * 100;
  const timerPct =
    settings.timerSeconds > 0 ? Math.max(0, (secondsLeft / settings.timerSeconds) * 100) : 0;

  return (
    <main className="mx-auto max-w-3xl px-4 pb-20 pt-6 sm:px-6 lg:pt-10">
      {/* Compact Quiz HUD */}
      <div className="mb-6 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/8 dark:bg-[#151921] dark:shadow-none">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
              {gameTitle}
            </span>
            <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300">
              {t.questionProgress(currentIndex + 1, questions.length)}
            </span>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <span className="font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
              {t.scoreLabel} {score}
            </span>

            {streak >= 2 && (
              <span className="inline-flex items-center gap-1 font-mono tabular-nums font-semibold text-amber-600 dark:text-amber-400">
                <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{streak}</span>
              </span>
            )}

            {settings.timerSeconds > 0 && (
              <span
                className={`inline-flex items-center gap-1 font-mono tabular-nums font-semibold ${
                  secondsLeft <= 5 && !answered
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {secondsLeft}
                  {t.secSuffix}
                </span>
              </span>
            )}

            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? t.muteAudio : t.unmuteAudio}
              className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/6 dark:hover:text-slate-100 cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setConfirmExit(true)}
              aria-label={t.exitQuiz}
              className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-500/15 dark:hover:text-rose-300 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/8">
          <div
            className={`h-full rounded-full bg-amber-500 transition-transform duration-300 ease-out ${
              lang === 'ar' ? 'origin-right' : 'origin-left'
            }`}
            style={{ transform: `scaleX(${progressPct / 100})` }}
          />
        </div>

        {settings.timerSeconds > 0 && (
          <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-white/5">
            <div
              className={`h-full rounded-full transition-transform duration-500 ease-linear ${
                lang === 'ar' ? 'origin-right' : 'origin-left'
              } ${secondsLeft <= 5 ? 'bg-rose-500' : 'bg-sky-500/80'}`}
              style={{ transform: `scaleX(${timerPct / 100})` }}
            />
          </div>
        )}
      </div>

      {/* Inline Exit Confirmation */}
      {confirmExit && (
        <div className="mb-6 flex flex-col gap-3 rounded-xl border border-rose-300 bg-rose-50 p-4 dark:border-rose-500/30 dark:bg-rose-950/35 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-rose-800 dark:text-rose-100">{t.exitPrompt}</p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmExit(false)}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10 cursor-pointer whitespace-nowrap"
            >
              {t.continuePlaying}
            </button>
            <button
              type="button"
              onClick={onExit}
              className="rounded-lg bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-500 cursor-pointer whitespace-nowrap"
            >
              {t.confirmExit}
            </button>
          </div>
        </div>
      )}

      {/* Question Stage */}
      <section
        key={currentQuestion.id}
        className="animate-fade-up rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/8 dark:bg-[#151921] dark:shadow-none sm:p-8"
      >
        <div className="mb-3 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>
            {t.difficultyLabel} {diffLabels[currentQuestion.difficulty]}
          </span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{t.chooseOne}</span>
        </div>

        <h2 className="font-display text-balance text-xl font-bold leading-snug text-slate-900 dark:text-slate-50 sm:text-2xl">
          {currentQuestion.question}
        </h2>

        <div className="mt-7 grid grid-cols-1 gap-3">
          {currentQuestion.options.map((option, idx) => {
            const isCorrect = idx === currentQuestion.correctIndex;
            const isSelected = idx === selectedIndex;

            let stateClasses =
              'border-slate-200 bg-slate-50 text-slate-900 hover:border-amber-500/70 hover:bg-amber-50/40 dark:border-white/10 dark:bg-[#1B212C] dark:text-slate-100 dark:hover:border-amber-400/60 dark:hover:bg-[#212836]';

            if (answered) {
              if (isCorrect) {
                stateClasses =
                  'border-emerald-500 bg-emerald-50 text-emerald-950 dark:bg-emerald-500/14 dark:text-emerald-100';
              } else if (isSelected && !isCorrect) {
                stateClasses =
                  'border-rose-500 bg-rose-50 text-rose-950 dark:bg-rose-500/14 dark:text-rose-100';
              } else {
                stateClasses =
                  'border-slate-200/70 bg-slate-50/60 text-slate-400 opacity-75 dark:border-white/6 dark:bg-[#171C25] dark:text-slate-500';
              }
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={answered}
                onClick={() => commitAnswer(idx)}
                className={`group flex min-h-[56px] w-full items-center justify-between gap-4 rounded-xl border px-4 py-3.5 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                  lang === 'ar' ? 'text-right' : 'text-left'
                } ${stateClasses} ${
                  answered ? 'cursor-default' : 'cursor-pointer active:scale-[0.99]'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-sm font-bold ${
                      answered && isCorrect
                        ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-200'
                        : answered && isSelected && !isCorrect
                        ? 'border-rose-500/50 bg-rose-500/15 text-rose-700 dark:text-rose-200'
                        : 'border-slate-300 bg-white text-slate-700 group-hover:border-amber-500 group-hover:text-amber-600 dark:border-white/12 dark:bg-white/4 dark:text-slate-300 dark:group-hover:border-amber-400/50 dark:group-hover:text-amber-300'
                    }`}
                  >
                    {t.optionLetters[idx]}
                  </span>
                  <span className="text-sm font-medium leading-relaxed sm:text-base">
                    {option}
                  </span>
                </div>

                {answered && isCorrect && (
                  <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span className="hidden sm:inline">{t.correctShort}</span>
                  </span>
                )}
                {answered && isSelected && !isCorrect && (
                  <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-rose-700 dark:text-rose-400">
                    <XCircle className="h-4 w-4" aria-hidden="true" />
                    <span className="hidden sm:inline">{t.wrongShort}</span>
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Immediate Feedback + Explanation */}
        {answered && (
          <div className="animate-fade-up mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-[#10141B] sm:p-5">
            <div className="flex items-center gap-2">
              {selectedIndex === currentQuestion.correctIndex ? (
                <>
                  <CheckCircle2
                    className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400"
                    aria-hidden="true"
                  />
                  <p className="font-display text-sm font-bold text-emerald-700 dark:text-emerald-400">
                    {t.correctBanner}
                  </p>
                </>
              ) : timedOut ? (
                <>
                  <Clock
                    className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400"
                    aria-hidden="true"
                  />
                  <p className="font-display text-sm font-bold text-rose-700 dark:text-rose-400">
                    {t.timeoutBanner}
                  </p>
                </>
              ) : (
                <>
                  <XCircle
                    className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400"
                    aria-hidden="true"
                  />
                  <p className="font-display text-sm font-bold text-rose-700 dark:text-rose-400">
                    {t.wrongBanner}
                  </p>
                </>
              )}
            </div>
            <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {currentQuestion.explanation}
            </p>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-amber-500 px-6 py-2.5 text-sm font-bold text-slate-950 transition-colors duration-150 hover:bg-amber-400 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 cursor-pointer whitespace-nowrap"
              >
                <span>{isLast ? t.showResults : t.nextQuestion}</span>
                <ForwardArrow className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
