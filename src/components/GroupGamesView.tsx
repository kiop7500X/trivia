import { useState } from 'react';
import { ArrowLeft, ArrowRight, Bot, Grid3x3, Moon, ShieldAlert, Sparkles, Trophy, Users } from 'lucide-react';
import { HUROOF_TOTAL_COUNT } from '../data/huroof';
import type { Language } from '../types';
import { HuroofAzizGame } from './HuroofAzizGame';
import { MafiaGame } from './MafiaGame';

interface GroupGamesViewProps {
  lang: Language;
  initialGame?: null | 'huroof' | 'mafia';
  soundEnabled: boolean;
  onToggleSound: () => void;
  onBackHome: () => void;
}

export function GroupGamesView({
  lang,
  initialGame = null,
  soundEnabled,
  onToggleSound,
  onBackHome,
}: GroupGamesViewProps) {
  const isAr = lang === 'ar';
  const [activeGroupGame, setActiveGroupGame] = useState<null | 'huroof' | 'mafia'>(initialGame);

  const handleBackFromGame = () => {
    if (initialGame) {
      onBackHome();
    } else {
      setActiveGroupGame(null);
    }
  };

  if (activeGroupGame === 'huroof') {
    return (
      <HuroofAzizGame
        lang={lang}
        soundEnabled={soundEnabled}
        onToggleSound={onToggleSound}
        onBack={handleBackFromGame}
      />
    );
  }

  if (activeGroupGame === 'mafia') {
    return (
      <MafiaGame
        lang={lang}
        soundEnabled={soundEnabled}
        onToggleSound={onToggleSound}
        onBack={handleBackFromGame}
      />
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={onBackHome}
        className="mb-6 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-white/10 dark:bg-white/6 dark:text-slate-200 dark:hover:bg-white/12 cursor-pointer"
      >
        {isAr ? <ArrowRight className="h-4 w-4" aria-hidden="true" /> : <ArrowLeft className="h-4 w-4" aria-hidden="true" />}
        <span>{isAr ? 'العودة للرئيسية' : 'Back Home'}</span>
      </button>

      <div className="mb-8">
        <div className="mb-2 inline-flex items-center gap-2 rounded-lg bg-emerald-500/12 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
          <Users className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isAr ? 'قسم الألعاب الجماعية' : 'Group Games Hub'}</span>
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
          {isAr ? 'ألعاب جماعية على نفس الجهاز' : 'Group Party Games on One Device'}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-400 sm:text-base">
          {isAr
            ? 'العب مع أصدقائك أو عائلتك على جهاز واحد: «حروف مع عزيز» أو «لعبة المافيا» حتى 10 لاعبين بمواضيع متنوعة!'
            : 'Play together on one device: Huroof with Aziz or Mafia Party Game for up to 10 players with custom themes!'}
        </p>
      </div>

      <div className="space-y-6">
        {/* Featured game 1: Mafia Party Game */}
        <section className="overflow-hidden rounded-3xl border border-rose-500/25 bg-white shadow-sm dark:border-rose-400/20 dark:bg-[#121720]">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="relative flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-rose-700 via-slate-900 to-indigo-950 p-8 text-white lg:col-span-5">
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-rose-400/40 bg-rose-500/20 shadow-lg">
                <Moon className="h-10 w-10 text-rose-300" aria-hidden="true" />
              </div>
              <p className="font-display mt-4 text-2xl font-black tracking-wide">
                {isAr ? 'لعبة المافيا' : 'MAFIA'}
              </p>
              <p className="mt-1.5 font-mono text-xs font-bold text-rose-200">
                {isAr ? '4 إلى 10 لاعبين · 6 مواضيع مختلفة' : '4–10 PLAYERS · 6 THEMES'}
              </p>
            </div>

            <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
              <div>
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500/15 px-2.5 py-1 text-xs font-bold text-rose-700 dark:text-rose-300">
                    <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                    {isAr ? 'حتى 10 لاعبين بأسماء مخصصة' : 'Up to 10 Custom Players'}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-500/15 px-2.5 py-1 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    {isAr ? 'مدينة · مدرسة · فضاء · زومبي · هاكرز · صحراء' : 'City · School · Space · Zombie · Cyber · Desert'}
                  </span>
                </div>

                <h2 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
                  {isAr ? 'لعبة المافيا' : 'Mafia Party Game'}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
                  {isAr
                    ? 'اكتب أسماء أصدقائك (حتى 10 لاعبين)، اختر موضوع القصة الذي يعجبكم، ومرّر الجهاز ليعرف كل لاعب دوره سراً (مافيا، طبيب، محقق، مواطن). يعقبها طور الليل ثم الفجر ثم التصويت النهاري حتى يفوز فريق!'
                    : 'Enter up to 10 player names, choose your story theme, and pass the device for secret role reveals (Mafia, Doctor, Detective, Citizen). Features full Night, Dawn, and Day council voting until one side wins!'}
                </p>
              </div>

              <div className="mt-7">
                <button
                  type="button"
                  onClick={() => setActiveGroupGame('mafia')}
                  className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-xl bg-rose-600 px-8 py-3 text-base font-bold text-white shadow-sm transition-colors hover:bg-rose-500 active:scale-[0.98] cursor-pointer"
                >
                  <Moon className="h-5 w-5" aria-hidden="true" />
                  <span>{isAr ? 'ابدأ لعبة المافيا' : 'Play Mafia Game'}</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Featured game 2: Huroof with Aziz */}
        <section className="overflow-hidden rounded-3xl border border-emerald-500/25 bg-white shadow-sm dark:border-emerald-400/20 dark:bg-[#121720]">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Decorative Honeycomb Preview */}
            <div className="relative flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-emerald-600 via-teal-700 to-slate-900 p-8 text-white lg:col-span-5">
              <div className="grid grid-cols-3 gap-2">
                {['ح', 'ر', 'و', 'ف', 'ع', 'ز', 'ي', 'ز', '★'].map((ch, idx) => (
                  <div
                    key={idx}
                    className={`flex h-16 w-16 items-center justify-center text-2xl font-black shadow-md transition-transform hover:scale-105 ${
                      idx === 4
                        ? 'bg-amber-400 text-slate-950'
                        : idx % 2 === 0
                          ? 'bg-emerald-400/95 text-slate-950'
                          : 'bg-orange-500/95 text-white'
                    }`}
                    style={{
                      clipPath: 'polygon(50% 0%, 95% 25%, 95% 75%, 50% 100%, 5% 75%, 5% 25%)',
                    }}
                  >
                    {ch}
                  </div>
                ))}
              </div>
              <p className="mt-5 font-mono text-xs font-bold tracking-wide text-emerald-100">
                {HUROOF_TOTAL_COUNT.toLocaleString()} {isAr ? 'سؤال عبر 28 حرفاً عربياً' : 'QUESTIONS · 28 LETTERS'}
              </p>
            </div>

            {/* Info & Play CTA */}
            <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
              <div>
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-700 dark:text-amber-300">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    {isAr ? `${HUROOF_TOTAL_COUNT}+ سؤال عربي` : `${HUROOF_TOTAL_COUNT}+ Arabic Questions`}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500/15 px-2.5 py-1 text-xs font-bold text-sky-700 dark:text-sky-300">
                    <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                    {isAr ? 'ذكاء اصطناعي (5 ثوانٍ)' : 'AI Opponent (5s Timer)'}
                  </span>
                </div>

                <h2 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
                  {isAr ? 'حروف مع عزيز' : 'Huroof with Aziz'}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
                  {isAr
                    ? 'لوحة سداسية حقيقية 5×5! الفريق الأول يوصل من اليمين إلى اليسار، والفريق الثاني يوصل من الأعلى إلى الأسفل. خصص أسماء الفرق وألوانها وعدد الجولات، وتظهر الأسئلة مباشرة بدون خيارات مع زر «إظهار الإجابة» بعد ما يجاوب الفريقان!'
                    : 'True 5×5 honeycomb hex grid! Team 1 connects side-to-side while Team 2 connects top-to-bottom. Customize team names, colors, and rounds — questions appear directly without choices and include a Reveal Answer button.'}
                </p>

                <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-white/8 dark:bg-white/4">
                    <Grid3x3 className="mb-1.5 h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      {isAr ? 'شبكة سداسية 5×5' : '5×5 Hex Grid'}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      {isAr ? 'تحديد الفائز تلقائياً' : 'Auto BFS win detection'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-white/8 dark:bg-white/4">
                    <Users className="mb-1.5 h-4 w-4 text-orange-600 dark:text-orange-400" aria-hidden="true" />
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      {isAr ? 'فريقان أو ضد AI' : '2 Teams or vs AI'}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      {isAr ? 'على نفس الجهاز بسهولة' : 'Built for one device'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-white/8 dark:bg-white/4">
                    <Trophy className="mb-1.5 h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      {isAr ? 'جولات مخصصة' : 'Custom Rounds'}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      {isAr ? 'من جولة واحدة إلى 7' : '1 to 7 rounds match'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setActiveGroupGame('huroof')}
                  className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-8 py-3 text-base font-bold text-white shadow-sm transition-colors hover:bg-emerald-500 active:scale-[0.98] cursor-pointer"
                >
                  <Sparkles className="h-5 w-5" aria-hidden="true" />
                  <span>{isAr ? 'ابدأ حروف مع عزيز' : 'Play Huroof with Aziz'}</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

