import { FastForward, Play, RotateCcw, Trophy } from 'lucide-react';
import type { Language } from '../../types';
import {
  computeDifficulty,
  getClubById,
  WORLD_CLUBS,
  type CareerState,
  type MatchFixture,
  type WorldClub,
} from './careerData';

export type CareerCupRound = 0 | 1 | 2 | 3; // 0=R16, 1=QF, 2=SF, 3=Final

export interface CareerCupMatch {
  id: string;
  clubA: WorldClub | null;
  clubB: WorldClub | null;
  scoreA: number | null;
  scoreB: number | null;
  penA?: number;
  penB?: number;
  winnerId: string | null;
}

export interface CareerCupState {
  playerClubId: string;
  rounds: [CareerCupMatch[], CareerCupMatch[], CareerCupMatch[], CareerCupMatch[]];
  currentRound: CareerCupRound;
  status: 'active' | 'champion' | 'eliminated';
  trophiesWon: number;
}

const CUP_STORAGE_KEY = 'saha_alasila_career_cup_v1';

export function getCareerCupRoundLabel(round: CareerCupRound, lang: Language): string {
  const map: Record<CareerCupRound, { ar: string; en: string }> = {
    0: { ar: 'دور الـ 16', en: 'Round of 16' },
    1: { ar: 'ربع النهائي', en: 'Quarterfinal' },
    2: { ar: 'نصف النهائي', en: 'Semifinal' },
    3: { ar: 'النهائي', en: 'Final' },
  };
  return map[round][lang];
}

export function loadCareerCup(): CareerCupState | null {
  try {
    const raw = localStorage.getItem(CUP_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as CareerCupState;
  } catch {
    return null;
  }
}

export function saveCareerCup(cup: CareerCupState | null) {
  try {
    if (!cup) localStorage.removeItem(CUP_STORAGE_KEY);
    else localStorage.setItem(CUP_STORAGE_KEY, JSON.stringify(cup));
  } catch {
    // ignore storage errors
  }
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createCareerCup(playerClubId: string, prevTrophies = 0): CareerCupState {
  const playerClub = getClubById(playerClubId);
  const candidates = WORLD_CLUBS.filter((c) => c.id !== playerClub.id);
  // Blend nearby rated clubs + strong famous clubs for a thrilling Cup bracket
  const nearby = shuffle(
    candidates.filter((c) => Math.abs(c.rating - playerClub.rating) <= 14)
  ).slice(0, 10);
  const elite = shuffle(
    candidates.filter((c) => c.rating >= Math.max(76, playerClub.rating) && !nearby.some((n) => n.id === c.id))
  ).slice(0, 15 - nearby.length);
  const fallback = shuffle(
    candidates.filter((c) => !nearby.some((n) => n.id === c.id) && !elite.some((e) => e.id === c.id))
  );
  const others = shuffle([...nearby, ...elite, ...fallback]).slice(0, 15);
  const pool = [playerClub, ...others];

  const r16: CareerCupMatch[] = Array.from({ length: 8 }, (_, i) => ({
    id: `cup-r0-m${i}`,
    clubA: pool[i * 2],
    clubB: pool[i * 2 + 1],
    scoreA: null,
    scoreB: null,
    winnerId: null,
  }));
  const qf: CareerCupMatch[] = Array.from({ length: 4 }, (_, i) => ({
    id: `cup-r1-m${i}`,
    clubA: null,
    clubB: null,
    scoreA: null,
    scoreB: null,
    winnerId: null,
  }));
  const sf: CareerCupMatch[] = Array.from({ length: 2 }, (_, i) => ({
    id: `cup-r2-m${i}`,
    clubA: null,
    clubB: null,
    scoreA: null,
    scoreB: null,
    winnerId: null,
  }));
  const fin: CareerCupMatch[] = [
    { id: 'cup-r3-m0', clubA: null, clubB: null, scoreA: null, scoreB: null, winnerId: null },
  ];

  return {
    playerClubId: playerClub.id,
    rounds: [r16, qf, sf, fin],
    currentRound: 0,
    status: 'active',
    trophiesWon: prevTrophies,
  };
}

export function getPlayerCupMatch(cup: CareerCupState): { match: CareerCupMatch; index: number } | null {
  const r = cup.rounds[cup.currentRound];
  const idx = r.findIndex(
    (m) => m.clubA?.id === cup.playerClubId || m.clubB?.id === cup.playerClubId
  );
  if (idx === -1) return null;
  return { match: r[idx], index: idx };
}

export function buildCupFixture(cup: CareerCupState, career: CareerState): MatchFixture | null {
  const found = getPlayerCupMatch(cup);
  if (!found || !found.match.clubA || !found.match.clubB) return null;
  const playerClub = getClubById(cup.playerClubId);
  const opp = found.match.clubA.id === playerClub.id ? found.match.clubB : found.match.clubA;
  const stageLabelAr = `كأس الأندية — ${getCareerCupRoundLabel(cup.currentRound, 'ar')}`;
  const stageLabelEn = `Champions Cup — ${getCareerCupRoundLabel(cup.currentRound, 'en')}`;
  const diff = computeDifficulty(playerClub.rating, opp.rating);

  return {
    id: `cup-fix-${cup.currentRound}-${Date.now()}`,
    matchNumber: cup.currentRound + 1,
    isInternational: false,
    isHome: true,
    opponentId: opp.id,
    opponentNameAr: opp.nameAr,
    opponentNameEn: opp.nameEn,
    opponentShort: opp.shortCode,
    opponentRating: opp.rating,
    opponentPrimary: opp.primaryColor,
    opponentSecondary: opp.secondaryColor,
    leagueNameAr: stageLabelAr,
    leagueNameEn: stageLabelEn,
    stadiumNameAr: playerClub.stadiumAr,
    stadiumNameEn: playerClub.stadiumEn,
    playerTeamRating: Math.round((playerClub.rating * 0.8 + career.overall * 0.2)),
    playerPrimary: playerClub.primaryColor,
    playerSecondary: playerClub.secondaryColor,
    playerTeamNameAr: playerClub.nameAr,
    playerTeamNameEn: playerClub.nameEn,
    playerTeamShort: playerClub.shortCode,
    difficulty: diff,
  };
}

function simScore(a: WorldClub, b: WorldClub): { sa: number; sb: number; penA?: number; penB?: number; winnerId: string } {
  const edge = (a.rating - b.rating) * 0.04;
  const sa = Math.max(0, Math.min(6, Math.floor(Math.random() * 3.4 + Math.max(0, edge))));
  const sb = Math.max(0, Math.min(6, Math.floor(Math.random() * 3.4 + Math.max(0, -edge))));
  if (sa !== sb) return { sa, sb, winnerId: sa > sb ? a.id : b.id };
  const pA = 4 + Math.floor(Math.random() * 2);
  const pB = pA === 5 ? 4 : 5;
  const aWins = Math.random() < 0.5 + edge * 0.2;
  return {
    sa,
    sb,
    penA: aWins ? pA : pB - 1,
    penB: aWins ? pB - 1 : pA,
    winnerId: aWins ? a.id : b.id,
  };
}

export function advanceCareerCup(
  prev: CareerCupState,
  playerScore: number,
  oppScore: number
): CareerCupState {
  const nextRounds = prev.rounds.map((arr) => arr.map((m) => ({ ...m }))) as CareerCupState['rounds'];
  const rIdx = prev.currentRound;
  const matches = nextRounds[rIdx];

  let playerWon = false;
  for (let i = 0; i < matches.length; i++) {
    const m = matches[i];
    if (!m.clubA || !m.clubB) continue;
    const isPlayer = m.clubA.id === prev.playerClubId || m.clubB.id === prev.playerClubId;

    if (isPlayer) {
      let penPlayer: number | undefined;
      let penOpp: number | undefined;
      let pWon = playerScore > oppScore;
      if (playerScore === oppScore) {
        pWon = Math.random() < 0.58;
        penPlayer = pWon ? 5 : 4;
        penOpp = pWon ? 4 : 5;
      }
      if (m.clubA.id === prev.playerClubId) {
        m.scoreA = playerScore;
        m.scoreB = oppScore;
        m.penA = penPlayer;
        m.penB = penOpp;
        m.winnerId = pWon ? m.clubA.id : m.clubB.id;
      } else {
        m.scoreA = oppScore;
        m.scoreB = playerScore;
        m.penA = penOpp;
        m.penB = penPlayer;
        m.winnerId = pWon ? m.clubB.id : m.clubA.id;
      }
      playerWon = pWon;
    } else {
      const res = simScore(m.clubA, m.clubB);
      m.scoreA = res.sa;
      m.scoreB = res.sb;
      m.penA = res.penA;
      m.penB = res.penB;
      m.winnerId = res.winnerId;
    }

    if (rIdx < 3) {
      const target = nextRounds[rIdx + 1][Math.floor(i / 2)];
      const winClub = m.winnerId === m.clubA.id ? m.clubA : m.clubB;
      if (i % 2 === 0) target.clubA = winClub;
      else target.clubB = winClub;
    }
  }

  if (!playerWon) {
    return { ...prev, rounds: nextRounds, status: 'eliminated' };
  }
  if (rIdx === 3) {
    return {
      ...prev,
      rounds: nextRounds,
      status: 'champion',
      trophiesWon: prev.trophiesWon + 1,
    };
  }
  return {
    ...prev,
    rounds: nextRounds,
    currentRound: (rIdx + 1) as CareerCupRound,
    status: 'active',
  };
}

interface CareerTournamentTabProps {
  lang: Language;
  career: CareerState;
  cup: CareerCupState | null;
  onStartCup: () => void;
  onPlayCupMatch: () => void;
  onSkipCupMatch: () => void;
}

export function CareerTournamentTab({
  lang,
  cup,
  onStartCup,
  onPlayCupMatch,
  onSkipCupMatch,
}: CareerTournamentTabProps) {
  const isAr = lang === 'ar';

  if (!cup) {
    return (
      <section className="mt-6 rounded-xl border border-amber-500/35 bg-white p-8 text-center dark:border-amber-400/25 dark:bg-[#151921]">
        <Trophy className="mx-auto h-12 w-12 text-amber-500" aria-hidden="true" />
        <h2 className="font-display mt-4 text-2xl font-bold text-slate-900 dark:text-white">
          {isAr ? 'بطولة الكأس — 16 نادياً' : 'Knockout Cup — 16 Clubs'}
        </h2>
        <p className="mx-auto mt-2 max-w-lg text-sm text-slate-600 dark:text-slate-400">
          {isAr
            ? 'ابدأ مسابقة إقصائية بناديك الحالي: فز وانتقل من دور الـ 16 إلى ربع النهائي، ثم نصف النهائي، حتى النهائي وتتويج البطولة!'
            : 'Enter a knockout cup with your current club: advance from Round of 16 to Quarterfinal, Semifinal, and the Final!'}
        </p>
        <button
          type="button"
          onClick={onStartCup}
          className="mt-6 inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-amber-500 px-7 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
        >
          <Trophy className="h-4 w-4" aria-hidden="true" />
          <span>{isAr ? 'ابدأ بطولة جديدة (دور 16)' : 'Start New Cup (Round of 16)'}</span>
        </button>
      </section>
    );
  }

  const nextMatch = cup.status === 'active' ? getPlayerCupMatch(cup) : null;
  const opp =
    nextMatch && nextMatch.match.clubA && nextMatch.match.clubB
      ? nextMatch.match.clubA.id === cup.playerClubId
        ? nextMatch.match.clubB
        : nextMatch.match.clubA
      : null;
  const myClub = getClubById(cup.playerClubId);

  return (
    <section className="mt-6 space-y-6">
      {/* Status Banner + Play/Skip Controls */}
      <div className="rounded-xl border border-amber-500/35 bg-white p-6 dark:border-amber-400/25 dark:bg-[#151921]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
              {isAr ? `الكؤوس المحققة: ${cup.trophiesWon}` : `Trophies Won: ${cup.trophiesWon}`}
            </p>
            <h2 className="font-display mt-1 text-2xl font-bold text-slate-900 dark:text-white">
              {cup.status === 'champion'
                ? isAr ? '🏆 بطل المسابقة!' : '🏆 Tournament Champion!'
                : cup.status === 'eliminated'
                  ? isAr ? `خرجت من ${getCareerCupRoundLabel(cup.currentRound, 'ar')}` : `Eliminated in ${getCareerCupRoundLabel(cup.currentRound, 'en')}`
                  : isAr ? `المرحلة الحالية: ${getCareerCupRoundLabel(cup.currentRound, 'ar')}` : `Current Stage: ${getCareerCupRoundLabel(cup.currentRound, 'en')}`}
            </h2>
            {cup.status === 'active' && opp && (
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                <span className="font-bold">{isAr ? myClub.nameAr : myClub.nameEn}</span>{' '}
                <span className="font-mono text-slate-400">({myClub.rating})</span>{' '}
                <span className="mx-1.5 font-bold text-amber-500">VS</span>{' '}
                <span className="font-bold">{isAr ? opp.nameAr : opp.nameEn}</span>{' '}
                <span className="font-mono text-slate-400">({opp.rating})</span>
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {cup.status === 'active' && opp ? (
              <>
                <button
                  type="button"
                  onClick={onPlayCupMatch}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-500 cursor-pointer"
                >
                  <Play className="h-4 w-4" aria-hidden="true" />
                  <span>{isAr ? 'العب مباراة الكأس 3D' : 'Play Cup Match 3D'}</span>
                </button>
                <button
                  type="button"
                  onClick={onSkipCupMatch}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-5 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-100 dark:border-white/15 dark:bg-[#0C0F14] dark:text-slate-100 dark:hover:bg-white/10 cursor-pointer"
                >
                  <FastForward className="h-4 w-4" aria-hidden="true" />
                  <span>{isAr ? 'تخطي / محاكاة' : 'Skip / Simulate'}</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onStartCup}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-amber-500 px-6 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>{isAr ? 'بطولة جديدة' : 'New Tournament'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 4-Column Visual Knockout Bracket */}
      <div className="overflow-x-auto pb-2">
        <div className="grid min-w-[760px] grid-cols-4 gap-4">
          {([0, 1, 2, 3] as CareerCupRound[]).map((roundIdx) => (
            <div key={roundIdx} className="space-y-3">
              <p className="border-b border-slate-200 pb-2 text-center text-xs font-bold text-slate-700 dark:border-white/10 dark:text-slate-300">
                {getCareerCupRoundLabel(roundIdx, lang)}
              </p>
              <div className="flex flex-col justify-around gap-3">
                {cup.rounds[roundIdx].map((m) => {
                  const isMine =
                    m.clubA?.id === cup.playerClubId || m.clubB?.id === cup.playerClubId;
                  return (
                    <div
                      key={m.id}
                      className={`rounded-xl border p-3 text-xs ${
                        isMine
                          ? 'border-amber-500 bg-amber-500/8 dark:border-amber-400/70 dark:bg-amber-400/10'
                          : 'border-slate-200 bg-white dark:border-white/8 dark:bg-[#151921]'
                      }`}
                    >
                      {[
                        { club: m.clubA, score: m.scoreA, pen: m.penA },
                        { club: m.clubB, score: m.scoreB, pen: m.penB },
                      ].map((row, idx) => {
                        const won = row.club && m.winnerId === row.club.id;
                        return (
                          <div
                            key={idx}
                            className={`flex items-center justify-between gap-2 py-1 ${
                              idx === 1 ? 'border-t border-slate-100 dark:border-white/6' : ''
                            } ${won ? 'font-bold text-emerald-700 dark:text-emerald-400' : 'text-slate-700 dark:text-slate-300'}`}
                          >
                            <span className="truncate">
                              {row.club
                                ? `${isAr ? row.club.nameAr : row.club.nameEn}`
                                : isAr ? 'يتحدد لاحقاً' : 'TBD'}
                            </span>
                            <span className="font-mono tabular-nums shrink-0">
                              {row.score !== null ? row.score : '–'}
                              {row.pen !== undefined ? `(${row.pen})` : ''}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
