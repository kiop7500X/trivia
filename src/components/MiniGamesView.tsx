import {
  ArrowLeft,
  ArrowRight,
  Calculator,
  Crosshair,
  Gauge,
  Grid2X2,
  Hash,
  Keyboard,
  Layers,
  MousePointerClick,
  Palette,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { MINIGAMES_COPY, UI_COPY } from '../i18n';
import type { Language, MiniGameBestMap, MiniGameId } from '../types';
import { AimTrainerGame } from './minigames/AimTrainerGame';
import { AlchemyMergeGame } from './minigames/AlchemyMergeGame';
import { ChimpTestGame } from './minigames/ChimpTestGame';
import { ColorStroopGame } from './minigames/ColorStroopGame';
import { CpsTestGame } from './minigames/CpsTestGame';
import { FootballGame } from './minigames/FootballGame';
import { FpsBenchmarkGame } from './minigames/FpsBenchmarkGame';
import { MemoryMatchGame } from './minigames/MemoryMatchGame';
import { PatternMemoryGame } from './minigames/PatternMemoryGame';
import { ReactionGame } from './minigames/ReactionGame';
import { SpeedMathGame } from './minigames/SpeedMathGame';
import { TypingSpeedGame } from './minigames/TypingSpeedGame';

interface MiniGamesViewProps {
  lang: Language;
  activeGame: MiniGameId | null;
  bests: MiniGameBestMap;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onSelectMiniGame: (id: MiniGameId | null) => void;
  onRecordScore: (id: MiniGameId, value: number, lowerIsBetter: boolean) => { isNewBest: boolean };
  onBackHome: () => void;
}

const MINI_GAME_ORDER: Array<{
  id: MiniGameId;
  Icon: typeof Zap;
  lowerIsBetter: boolean;
  tone: string;
}> = [
  { id: 'reaction', Icon: Zap, lowerIsBetter: true, tone: 'text-emerald-600 dark:text-emerald-400' },
  { id: 'memory', Icon: Layers, lowerIsBetter: true, tone: 'text-sky-600 dark:text-sky-400' },
  { id: 'aim', Icon: Crosshair, lowerIsBetter: false, tone: 'text-rose-600 dark:text-rose-400' },
  { id: 'math', Icon: Calculator, lowerIsBetter: false, tone: 'text-amber-600 dark:text-amber-400' },
  { id: 'pattern', Icon: Grid2X2, lowerIsBetter: false, tone: 'text-purple-600 dark:text-purple-400' },
  { id: 'football', Icon: Trophy, lowerIsBetter: false, tone: 'text-emerald-600 dark:text-emerald-400' },
  { id: 'fps', Icon: Gauge, lowerIsBetter: false, tone: 'text-cyan-600 dark:text-cyan-400' },
  { id: 'merge', Icon: Sparkles, lowerIsBetter: false, tone: 'text-orange-600 dark:text-orange-400' },
  { id: 'cps', Icon: MousePointerClick, lowerIsBetter: false, tone: 'text-amber-600 dark:text-amber-400' },
  { id: 'typing', Icon: Keyboard, lowerIsBetter: false, tone: 'text-sky-600 dark:text-sky-400' },
  { id: 'stroop', Icon: Palette, lowerIsBetter: false, tone: 'text-purple-600 dark:text-purple-400' },
  { id: 'chimp', Icon: Hash, lowerIsBetter: false, tone: 'text-cyan-600 dark:text-cyan-400' },
];

export function MiniGamesView({
  lang,
  activeGame,
  bests,
  soundEnabled,
  onToggleSound,
  onSelectMiniGame,
  onRecordScore,
  onBackHome,
}: MiniGamesViewProps) {
  const t = UI_COPY[lang];
  const mt = MINIGAMES_COPY[lang];
  const BackArrow = lang === 'ar' ? ArrowRight : ArrowLeft;

  return (
    <main className="mx-auto max-w-5xl px-4 pb-20 pt-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6 dark:border-white/8">
        <div>
          <button
            type="button"
            onClick={activeGame ? () => onSelectMiniGame(null) : onBackHome}
            className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 cursor-pointer"
          >
            <BackArrow className="h-4 w-4" aria-hidden="true" />
            <span>{activeGame ? mt.backToHub : t.backToGames}</span>
          </button>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50 sm:text-3xl">
            {activeGame ? mt.games[activeGame].title : mt.sectionTitle}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {activeGame ? mt.games[activeGame].short : mt.sectionSubtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={onToggleSound}
          aria-label={soundEnabled ? t.muteAudio : t.unmuteAudio}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50 dark:border-white/10 dark:bg-white/6 dark:text-slate-200 dark:hover:bg-white/12 cursor-pointer"
        >
          {soundEnabled ? <Volume2 className="h-4 w-4" aria-hidden="true" /> : <VolumeX className="h-4 w-4" aria-hidden="true" />}
        </button>
      </div>

      {/* 12 quick-switch mini-game buttons bar */}
      <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {MINI_GAME_ORDER.map(({ id, Icon, tone }) => {
          const isSelected = activeGame === id;
          const meta = mt.games[id];
          const bestVal = bests[id];
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectMiniGame(id)}
              className={`flex min-h-[44px] flex-col items-start rounded-xl border p-3.5 text-start transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 cursor-pointer ${
                isSelected
                  ? 'border-amber-500 bg-amber-500/10 text-slate-900 dark:border-amber-400 dark:bg-amber-400/10 dark:text-slate-50'
                  : 'border-slate-200 bg-white text-slate-900 hover:border-amber-500/50 hover:bg-slate-50 dark:border-white/8 dark:bg-[#151921] dark:text-slate-100 dark:hover:border-amber-400/45 dark:hover:bg-[#1A202B]'
              }`}
            >
              <Icon className={`h-5 w-5 ${tone}`} aria-hidden="true" />
              <span className="font-display mt-2.5 text-sm font-bold leading-snug">
                {meta.title}
              </span>
              <span className="mt-1 font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
                {bestVal !== undefined ? `${mt.best} ${bestVal} ${meta.unit}` : mt.noRecord}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Mini-Game Arena */}
      {activeGame && (
        <div className="mt-8">
          {activeGame === 'reaction' && (
            <ReactionGame
              lang={lang}
              soundEnabled={soundEnabled}
              onFinish={(avgMs) => onRecordScore('reaction', avgMs, true)}
            />
          )}
          {activeGame === 'memory' && (
            <MemoryMatchGame
              lang={lang}
              soundEnabled={soundEnabled}
              onFinish={(moves) => onRecordScore('memory', moves, true)}
            />
          )}
          {activeGame === 'aim' && (
            <AimTrainerGame
              lang={lang}
              soundEnabled={soundEnabled}
              onFinish={(score) => onRecordScore('aim', score, false)}
            />
          )}
          {activeGame === 'math' && (
            <SpeedMathGame
              lang={lang}
              soundEnabled={soundEnabled}
              onFinish={(score) => onRecordScore('math', score, false)}
            />
          )}
          {activeGame === 'pattern' && (
            <PatternMemoryGame
              lang={lang}
              soundEnabled={soundEnabled}
              onFinish={(lvl) => onRecordScore('pattern', lvl, false)}
            />
          )}
          {activeGame === 'football' && (
            <FootballGame
              lang={lang}
              soundEnabled={soundEnabled}
              onFinish={(goals) => onRecordScore('football', goals, false)}
            />
          )}
          {activeGame === 'fps' && (
            <FpsBenchmarkGame
              lang={lang}
              soundEnabled={soundEnabled}
              onFinish={(avgFps) => onRecordScore('fps', avgFps, false)}
            />
          )}
          {activeGame === 'merge' && (
            <AlchemyMergeGame
              lang={lang}
              soundEnabled={soundEnabled}
              onFinish={(count) => onRecordScore('merge', count, false)}
            />
          )}
          {activeGame === 'cps' && (
            <CpsTestGame
              lang={lang}
              soundEnabled={soundEnabled}
              onFinish={(cps) => onRecordScore('cps', cps, false)}
            />
          )}
          {activeGame === 'typing' && (
            <TypingSpeedGame
              lang={lang}
              soundEnabled={soundEnabled}
              onFinish={(wpm) => onRecordScore('typing', wpm, false)}
            />
          )}
          {activeGame === 'stroop' && (
            <ColorStroopGame
              lang={lang}
              soundEnabled={soundEnabled}
              onFinish={(score) => onRecordScore('stroop', score, false)}
            />
          )}
          {activeGame === 'chimp' && (
            <ChimpTestGame
              lang={lang}
              soundEnabled={soundEnabled}
              onFinish={(maxCount) => onRecordScore('chimp', maxCount, false)}
            />
          )}
        </div>
      )}

      {!activeGame && (
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {MINI_GAME_ORDER.map(({ id, Icon, tone }) => {
            const meta = mt.games[id];
            const bestVal = bests[id];
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectMiniGame(id)}
                className="flex flex-col items-start rounded-xl border border-slate-200 bg-white p-5 text-start transition-all duration-150 hover:-translate-y-0.5 hover:border-amber-500/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:border-white/8 dark:bg-[#151921] dark:hover:border-amber-400/45 cursor-pointer"
              >
                <Icon className={`h-6 w-6 ${tone}`} aria-hidden="true" />
                <h2 className="font-display mt-3 text-lg font-bold text-slate-900 dark:text-slate-50">
                  {meta.title}
                </h2>
                <p className="mt-1.5 flex-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {meta.short}
                </p>
                <div className="mt-4 flex w-full items-center justify-between border-t border-slate-100 pt-3 text-xs dark:border-white/6">
                  <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {bestVal !== undefined ? `${mt.best} ${bestVal} ${meta.unit}` : mt.noRecord}
                  </span>
                  <span className="font-semibold text-amber-600 dark:text-amber-400">
                    {mt.start}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </main>
  );
}
