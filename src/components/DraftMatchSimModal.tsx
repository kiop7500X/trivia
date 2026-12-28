import { useEffect, useMemo, useRef, useState } from 'react';
import { FastForward, Play, RefreshCw, Shield, Trophy, X } from 'lucide-react';
import {
  DRAFT_LEAGUES,
  type LeagueId,
  type SimulatedMatch,
} from '../data/draftClubs';
import type { Language } from '../types';

interface DraftMatchSimModalProps {
  lang: Language;
  teamOvr: number;
  match: SimulatedMatch;
  leagueFilter: 'ALL' | LeagueId;
  onChangeLeagueFilter: (id: 'ALL' | LeagueId) => void;
  onNewOpponent: (league?: 'ALL' | LeagueId) => void;
  onRematch: () => void;
  onMatchFinished: (userGoals: number, oppGoals: number) => void;
  onClose: () => void;
}

const SIM_DURATION_MS = 6500; // brisk thrilling ~6.5s animated 0' -> 90' match!

export function DraftMatchSimModal({
  lang,
  teamOvr,
  match,
  leagueFilter,
  onChangeLeagueFilter,
  onNewOpponent,
  onRematch,
  onMatchFinished,
  onClose,
}: DraftMatchSimModalProps) {
  const isAr = lang === 'ar';
  const pvp = match.pvp;
  const isPvp = Boolean(pvp);
  const [minute, setMinute] = useState(0);
  const [isDone, setIsDone] = useState(false);
  const [flashGoal, setFlashGoal] = useState<{ text: string; isUser: boolean } | null>(null);
  const reportedRef = useRef(false);
  const lastFlashedMinRef = useRef<number>(-1);
  const timerRef = useRef<number | null>(null);
  const flashTimerRef = useRef<number | null>(null);

  // Reset & run smooth animated 0' -> 90' simulation whenever `match` object changes
  useEffect(() => {
    setMinute(0);
    setIsDone(false);
    setFlashGoal(null);
    reportedRef.current = false;
    lastFlashedMinRef.current = -1;

    const start = performance.now();
    const tick = (now: number) => {
      const elapsed = now - start;
      const pct = Math.min(1, elapsed / SIM_DURATION_MS);
      const currMin = Math.floor(pct * 90);
      setMinute(currMin);

      if (pct >= 1) {
        setMinute(90);
        setIsDone(true);
        if (!reportedRef.current) {
          reportedRef.current = true;
          onMatchFinished(match.userGoals, match.oppGoals);
        }
        return;
      }
      timerRef.current = requestAnimationFrame(tick);
    };

    timerRef.current = requestAnimationFrame(tick);
    return () => {
      if (timerRef.current) cancelAnimationFrame(timerRef.current);
      if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    };
  }, [match, onMatchFinished]);

  const skipToFullTime = () => {
    if (timerRef.current) cancelAnimationFrame(timerRef.current);
    setMinute(90);
    setIsDone(true);
    setFlashGoal(null);
    if (!reportedRef.current) {
      reportedRef.current = true;
      onMatchFinished(match.userGoals, match.oppGoals);
    }
  };

  // Trigger dramatic GOAL flash overlay as soon as live clock crosses a goal minute
  const visibleEvents = useMemo(
    () => match.events.filter((e) => e.minute <= minute),
    [match.events, minute]
  );

  useEffect(() => {
    if (isDone) return;
    const latestGoal = [...visibleEvents]
      .reverse()
      .find((e) => e.type === 'goal_user' || e.type === 'goal_opp');
    if (latestGoal && latestGoal.minute > lastFlashedMinRef.current) {
      lastFlashedMinRef.current = latestGoal.minute;
      const isUser = latestGoal.type === 'goal_user';
      setFlashGoal({
        isUser,
        text: isAr ? latestGoal.textAr : latestGoal.textEn,
      });
      if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
      flashTimerRef.current = window.setTimeout(() => setFlashGoal(null), 1300);
    }
  }, [isAr, isDone, visibleEvents]);

  const liveUserScore = visibleEvents.reduce((s, e) => (e.type === 'goal_user' ? s + 1 : s), 0);
  const liveOppScore = visibleEvents.reduce((s, e) => (e.type === 'goal_opp' ? s + 1 : s), 0);

  const finalOutcome =
    match.userGoals > match.oppGoals
      ? 'win'
      : match.userGoals === match.oppGoals
        ? 'draw'
        : 'loss';

  const outcomeBanner =
    finalOutcome === 'win'
      ? {
          bg: 'from-emerald-600 via-teal-600 to-emerald-700',
          label: isPvp
            ? isAr
              ? `فوز ${pvp!.p1Name}!`
              : `${pvp!.p1Name} WINS!`
            : isAr
              ? 'فوز مستحق!'
              : 'VICTORY!',
        }
      : finalOutcome === 'draw'
        ? {
            bg: 'from-amber-500 via-yellow-500 to-amber-600 text-neutral-950',
            label: isAr ? 'تعادل مثير!' : 'DRAW!',
          }
        : {
            bg: isPvp
              ? 'from-sky-600 via-blue-600 to-indigo-700'
              : 'from-rose-600 via-red-600 to-rose-700',
            label: isPvp
              ? isAr
                ? `فوز ${pvp!.p2Name}!`
                : `${pvp!.p2Name} WINS!`
              : isAr
                ? 'خسارة قاسية'
                : 'DEFEAT',
          };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-5"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#0B1018] text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Dramatic Goal Flash Banner */}
        {flashGoal && (
          <div
            className={`pointer-events-none absolute inset-x-4 top-24 z-30 animate-bounce rounded-2xl px-4 py-3 text-center shadow-2xl ${
              flashGoal.isUser
                ? 'bg-emerald-500 text-slate-950 ring-4 ring-emerald-300/60'
                : isPvp
                  ? 'bg-sky-500 text-slate-950 ring-4 ring-sky-300/60'
                  : 'bg-rose-600 text-white ring-4 ring-rose-300/60'
            }`}
          >
            <p className="font-display text-xl font-black tracking-wide">
              {flashGoal.isUser
                ? isPvp
                  ? isAr
                    ? `هدف لـ ${pvp!.p1Name}!! ⚽`
                    : `${pvp!.p1Name} GOAL!! ⚽`
                  : isAr
                    ? 'هدف!! ⚽'
                    : 'GOAL!! ⚽'
                : isPvp
                  ? isAr
                    ? `هدف لـ ${pvp!.p2Name}!! ⚽`
                    : `${pvp!.p2Name} GOAL!! ⚽`
                  : isAr
                    ? 'هدف للخصم! ⚽'
                    : 'OPPONENT GOAL! ⚽'}
            </p>
            <p className="text-xs font-bold opacity-95">{flashGoal.text}</p>
          </div>
        )}

        {/* Header: League Selector & Close */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-black/35 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: match.league.color }}
            />
            <span>{isAr ? match.league.nameAr : match.league.nameEn}</span>
          </div>

          <div className="flex items-center gap-2">
            {!isPvp && (
              <select
                value={leagueFilter}
                onChange={(e) => {
                  const next = e.target.value as 'ALL' | LeagueId;
                  onChangeLeagueFilter(next);
                  onNewOpponent(next);
                }}
                className="rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1.5 text-[11px] font-bold text-white focus:border-amber-400 focus:outline-none"
              >
                <option value="ALL">{isAr ? 'كل الدوريات الـ6' : 'All 6 Leagues'}</option>
                {DRAFT_LEAGUES.map((l) => (
                  <option key={l.id} value={l.id}>
                    {isAr ? l.nameAr : l.nameEn}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20 cursor-pointer"
              aria-label="Close simulation"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Live Animated Stadium Scoreboard */}
        <div
          className="relative overflow-hidden px-4 py-6 sm:px-8"
          style={{
            background:
              'radial-gradient(ellipse at 50% 0%, rgba(16,185,129,0.28) 0%, rgba(11,16,24,1) 75%)',
          }}
        >
          <div className="grid grid-cols-3 items-center gap-3" dir="ltr">
            {/* User / Player 1 Team */}
            <div className="flex flex-col items-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-emerald-300 bg-gradient-to-br from-emerald-600 to-teal-900 font-mono text-lg font-black text-emerald-100 shadow-lg sm:h-16 sm:w-16">
                {isPvp ? pvp!.p1Ovr : teamOvr}
              </div>
              <p className="font-display mt-2 text-xs font-extrabold text-white sm:text-sm">
                {isPvp ? pvp!.p1Name : isAr ? 'فريقك (الدرافت)' : 'Your Draft XI'}
              </p>
              <span className="font-mono text-[10px] font-bold text-emerald-300">
                OVR {isPvp ? pvp!.p1Ovr : teamOvr}
                {isPvp ? ` · ${pvp!.p1Chem}%` : ''}
              </span>
            </div>

            {/* Score & Live Minute Clock */}
            <div className="flex flex-col items-center">
              <span
                className={`mb-1.5 inline-flex items-center gap-1 rounded-full px-3 py-0.5 font-mono text-xs font-black ${
                  isDone
                    ? 'bg-amber-400 text-neutral-950'
                    : 'animate-pulse bg-rose-600 text-white'
                }`}
              >
                {isDone ? (isAr ? 'نهاية 90′' : 'FT 90′') : `${minute}′`}
              </span>
              <div className="flex items-center gap-3 font-mono text-5xl font-black tabular-nums leading-none sm:text-6xl">
                <span className={liveUserScore > liveOppScore ? 'text-emerald-400' : 'text-white'}>
                  {isDone ? match.userGoals : liveUserScore}
                </span>
                <span className="text-2xl text-white/40">-</span>
                <span
                  className={
                    liveOppScore > liveUserScore
                      ? isPvp
                        ? 'text-sky-400'
                        : 'text-rose-400'
                      : 'text-white'
                  }
                >
                  {isDone ? match.oppGoals : liveOppScore}
                </span>
              </div>
              {!isDone && (
                <button
                  type="button"
                  onClick={skipToFullTime}
                  className="mt-2.5 inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-[10px] font-bold text-white/85 hover:bg-white/20 cursor-pointer"
                >
                  <FastForward className="h-3 w-3" />
                  <span>{isAr ? 'تخطي للنتيجة' : 'Skip to FT'}</span>
                </button>
              )}
            </div>

            {/* Opponent Real Club / Player 2 Team */}
            <div className="flex flex-col items-center text-center">
              {isPvp ? (
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-sky-300 bg-gradient-to-br from-sky-600 to-indigo-900 font-mono text-lg font-black text-sky-100 shadow-lg sm:h-16 sm:w-16">
                  {pvp!.p2Ovr}
                </div>
              ) : (
                <div
                  className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 font-mono text-base font-black shadow-lg sm:h-16 sm:w-16"
                  style={{
                    backgroundColor: match.opponent.primaryColor,
                    borderColor: match.opponent.secondaryColor,
                    color:
                      match.opponent.primaryColor.toLowerCase() === '#ffffff' ||
                      match.opponent.primaryColor.toLowerCase() === '#ffd400' ||
                      match.opponent.primaryColor.toLowerCase() === '#fde100' ||
                      match.opponent.primaryColor.toLowerCase() === '#facc15'
                        ? '#0f172a'
                        : '#ffffff',
                  }}
                >
                  {match.opponent.shortCode}
                </div>
              )}
              <p className="font-display mt-2 text-xs font-extrabold text-white sm:text-sm">
                {isPvp ? pvp!.p2Name : isAr ? match.opponent.nameAr : match.opponent.nameEn}
              </p>
              <span className={`font-mono text-[10px] font-bold ${isPvp ? 'text-sky-300' : 'text-white/70'}`}>
                OVR {isPvp ? pvp!.p2Ovr : match.opponent.rating}
                {isPvp ? ` · ${pvp!.p2Chem}%` : ''}
              </span>
            </div>
          </div>

          {/* Animated 90-Minute Match Pitch Progress Bar */}
          <div className="mt-5">
            <div className="relative h-3 w-full overflow-hidden rounded-full bg-emerald-950 ring-1 ring-white/15">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-amber-400 to-emerald-400 transition-all duration-100"
                style={{ width: `${(minute / 90) * 100}%` }}
              />
              {/* Event Markers on Timeline */}
              {match.events
                .filter((e) => e.type === 'goal_user' || e.type === 'goal_opp')
                .map((ev, idx) => (
                  <span
                    key={`${ev.minute}-${idx}`}
                    title={`${ev.minute}' ${ev.actor}`}
                    style={{ left: `${(ev.minute / 90) * 100}%` }}
                    className={`absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-black ${
                      ev.minute <= minute
                        ? ev.type === 'goal_user'
                          ? 'bg-emerald-300'
                          : isPvp
                            ? 'bg-sky-300'
                            : 'bg-rose-400'
                        : 'bg-white/25'
                    }`}
                  />
                ))}
            </div>
            <div className="mt-1 flex justify-between font-mono text-[10px] text-white/45" dir="ltr">
              <span>0′</span>
              <span>HT 45′</span>
              <span>90′ FT</span>
            </div>
          </div>

          {/* Full-Time Outcome Banner */}
          {isDone && (
            <div
              className={`mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gradient-to-r px-5 py-3 shadow-lg ${outcomeBanner.bg}`}
            >
              <div className="flex items-center gap-2 font-display text-lg font-black">
                <Trophy className="h-5 w-5" aria-hidden="true" />
                <span>{outcomeBanner.label}</span>
              </div>
              <div className="text-xs font-extrabold">
                {isAr ? `رجل المباراة: ${match.motm}` : `MOTM: ${match.motm}`}
              </div>
            </div>
          )}
        </div>

        {/* Scrollable Event Feed + Match Stats */}
        <div className="grid flex-1 grid-cols-1 gap-4 overflow-y-auto border-t border-white/10 p-4 sm:grid-cols-12 sm:p-5">
          {/* Event Timeline */}
          <div className="sm:col-span-7">
            <h4 className="mb-2.5 text-xs font-bold text-amber-300">
              {isAr ? 'أحداث المباراة لحظة بلحظة' : 'Live Match Events'}
            </h4>
            {visibleEvents.length === 0 ? (
              <div className="rounded-xl border border-white/10 bg-white/5 p-5 text-center text-xs text-white/55">
                {isAr ? 'انطلقت صافرة البداية... بانتظار أول هجمة خطيرة!' : 'Kickoff! Waiting for the first big chance...'}
              </div>
            ) : (
              <div className="space-y-2">
                {[...visibleEvents].reverse().map((ev, idx) => {
                  const tone =
                    ev.type === 'goal_user'
                      ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-100'
                      : ev.type === 'goal_opp'
                        ? isPvp
                          ? 'border-sky-400/50 bg-sky-500/15 text-sky-100'
                          : 'border-rose-400/50 bg-rose-500/15 text-rose-100'
                        : ev.type === 'yellow'
                          ? 'border-amber-400/40 bg-amber-500/12 text-amber-100'
                          : 'border-white/10 bg-white/5 text-white/85';
                  const icon =
                    ev.type === 'goal_user' || ev.type === 'goal_opp'
                      ? '⚽'
                      : ev.type === 'yellow'
                        ? '🟨'
                        : ev.type === 'save'
                          ? '🧤'
                          : '🔥';
                  return (
                    <div
                      key={`${ev.minute}-${idx}`}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${tone}`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-black text-amber-300" dir="ltr">
                          {ev.minute}′
                        </span>
                        <span aria-hidden="true">{icon}</span>
                        <span className="font-semibold">
                          {isAr ? ev.textAr : ev.textEn}
                        </span>
                      </div>
                      {(ev.type === 'goal_user' || ev.type === 'goal_opp') && (
                        <span className="shrink-0 font-mono text-[11px] font-black" dir="ltr">
                          {ev.userScoreAt}-{ev.oppScoreAt}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Match Stats Column */}
          <div className="space-y-3 sm:col-span-5">
            <h4 className="text-xs font-bold text-emerald-300">
              {isAr ? 'إحصائيات المباراة' : 'Match Stats'}
            </h4>
            <div className="space-y-3 rounded-2xl border border-white/10 bg-white/5 p-3.5 text-xs">
              {[
                {
                  label: isAr ? 'الاستحواذ' : 'Possession',
                  left: `${match.userPossession}%`,
                  right: `${100 - match.userPossession}%`,
                  pct: match.userPossession,
                },
                {
                  label: isAr ? 'التسديدات' : 'Shots',
                  left: String(match.userShots),
                  right: String(match.oppShots),
                  pct: Math.round((match.userShots / Math.max(1, match.userShots + match.oppShots)) * 100),
                },
                {
                  label: isAr ? 'الأهداف المتوقعة xG' : 'Expected Goals',
                  left: match.userXg,
                  right: match.oppXg,
                  pct: Math.round(
                    (Number(match.userXg) /
                      Math.max(0.1, Number(match.userXg) + Number(match.oppXg))) *
                      100
                  ),
                },
              ].map((stat) => (
                <div key={stat.label}>
                  <div className="mb-1 flex items-center justify-between font-mono font-bold" dir="ltr">
                    <span className="text-emerald-300">{stat.left}</span>
                    <span className="font-sans text-[11px] text-white/70">{stat.label}</span>
                    <span className={isPvp ? 'text-sky-300' : 'text-rose-300'}>{stat.right}</span>
                  </div>
                  <div className="flex h-2 overflow-hidden rounded-full bg-white/10" dir="ltr">
                    <div className="h-full bg-emerald-400" style={{ width: `${stat.pct}%` }} />
                    <div
                      className={`h-full ${isPvp ? 'bg-sky-400' : 'bg-rose-400'}`}
                      style={{ width: `${100 - stat.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-2 pt-1">
              {!isPvp && (
                <button
                  type="button"
                  onClick={() => onNewOpponent(leagueFilter)}
                  className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-xs font-extrabold text-neutral-950 hover:bg-amber-400 cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isAr ? 'مباراة ضد خصم عشوائي جديد' : 'Play New Random Opponent'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onRematch}
                className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold cursor-pointer ${
                  isPvp
                    ? 'min-h-[42px] bg-amber-500 text-neutral-950 hover:bg-amber-400'
                    : 'min-h-[38px] border border-white/15 bg-white/8 text-white hover:bg-white/15'
                }`}
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {isPvp
                    ? isAr
                      ? 'إعادة المباراة بين اللاعبين'
                      : 'Rematch (P1 vs P2)'
                    : isAr
                      ? 'إعادة نفس المباراة'
                      : 'Rematch'}
                </span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl text-xs font-semibold text-white/70 hover:text-white cursor-pointer"
              >
                <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {isPvp
                    ? isAr
                      ? 'العودة لتعديل التشكيلتين'
                      : 'Back to Both Squads'
                    : isAr
                      ? 'العودة لتعديل التشكيلة والدكة'
                      : 'Back to Squad & Bench'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
