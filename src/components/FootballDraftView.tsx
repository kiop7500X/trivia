import { useCallback, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  BarChart3,
  Check,
  Play,
  RefreshCw,
  Search,
  Shuffle,
  Sparkles,
  Swords,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import {
  loadDraftMatchRecord,
  pickRandomClub,
  saveDraftMatchResult,
  simulateDraftMatch,
  simulatePvpDraftMatch,
  type DraftMatchRecord,
  type LeagueId,
  type SimulatedMatch,
} from '../data/draftClubs';
import {
  DRAFT_PLAYERS,
  FORMATIONS,
  formatShowPercent,
  getCardTier,
  getPoolWithOdds,
  isAttackPos,
  isDefPos,
  isMidPos,
  loadDraftBestOvr,
  matchesSlotPosition,
  pickDraftCandidates,
  saveDraftBestOvr,
  TIER_STYLES,
  VARIETY_MODES,
  type DraftPosition,
  type DraftVarietyMode,
  type FormationSlot,
  type PlayerWithOdds,
} from '../data/footballDraft';
import type { Language } from '../types';
import { DraftMatchSimModal } from './DraftMatchSimModal';
import { FeaturelessFace } from './FeaturelessFace';

interface FootballDraftViewProps {
  lang: Language;
  onBackHome: () => void;
}

const ALL_POSITIONS: Array<'ALL' | DraftPosition> = [
  'ALL',
  'GK',
  'CB',
  'LB',
  'RB',
  'CM',
  'CAM',
  'LW',
  'RW',
  'ST',
];

const BENCH_SIZE = 8;

type PickerTarget =
  | { kind: 'starter'; slot: FormationSlot }
  | { kind: 'bench'; index: number };

type DraftMode = 'solo' | 'pvp';

function computeSquadStats(slots: FormationSlot[], targetLineup: Record<string, PlayerWithOdds>) {
  const filledEntries = slots
    .map((slot) => ({ slot, player: targetLineup[slot.id] }))
    .filter((e): e is { slot: FormationSlot; player: PlayerWithOdds } => Boolean(e.player));

  const filledCount = filledEntries.length;
  const sumOvr = filledEntries.reduce((s, e) => s + e.player.rating, 0);
  const teamOvr = filledCount > 0 ? Math.round(sumOvr / filledCount) : 0;
  const exactOvr = filledCount > 0 ? (sumOvr / filledCount).toFixed(1) : '0.0';

  const exactMatches = filledEntries.filter((e) => matchesSlotPosition(e.player.position, e.slot.label)).length;
  const chemPercent = filledCount > 0 ? Math.round((exactMatches / filledCount) * 100) : 0;

  const avgOf = (pred: (p: DraftPosition) => boolean) => {
    const list = filledEntries.filter((e) => pred(e.slot.label));
    if (list.length === 0) return null;
    return Math.round(list.reduce((s, e) => s + e.player.rating, 0) / list.length);
  };

  const tierCounts = {
    mythic: 0,
    blue: 0,
    legend: 0,
    special: 0,
    gold: 0,
    silver: 0,
    bronze: 0,
  };
  for (const e of filledEntries) {
    tierCounts[getCardTier(e.player.rating)] += 1;
  }

  return {
    filledCount,
    teamOvr,
    exactOvr,
    exactMatches,
    chemPercent,
    atk: avgOf(isAttackPos),
    mid: avgOf(isMidPos),
    def: avgOf(isDefPos),
    gk: avgOf((p) => p === 'GK'),
    tierCounts,
  };
}

export function FootballDraftView({ lang, onBackHome }: FootballDraftViewProps) {
  const isAr = lang === 'ar';
  const BackArrow = isAr ? ArrowRight : ArrowLeft;

  const [draftMode, setDraftMode] = useState<DraftMode>('solo');
  const [activeTurn, setActiveTurn] = useState<1 | 2>(1);
  const [p1Name, setP1Name] = useState(() => (isAr ? 'اللاعب 1' : 'Player 1'));
  const [p2Name, setP2Name] = useState(() => (isAr ? 'اللاعب 2' : 'Player 2'));
  const [pvpRecord, setPvpRecord] = useState({ p1Wins: 0, draws: 0, p2Wins: 0 });

  // Player 1 (also Solo) squad state
  const [formationId, setFormationId] = useState<string>(FORMATIONS[0].id);
  const [varietyMode, setVarietyMode] = useState<DraftVarietyMode>('standard');
  const [lineup, setLineup] = useState<Record<string, PlayerWithOdds>>({});
  const [bench, setBench] = useState<Array<PlayerWithOdds | null>>(() =>
    Array.from({ length: BENCH_SIZE }, () => null)
  );

  // Player 2 independent squad state (for 2-Player Same-Device mode)
  const [p2FormationId, setP2FormationId] = useState<string>(FORMATIONS[0].id);
  const [p2Lineup, setP2Lineup] = useState<Record<string, PlayerWithOdds>>({});
  const [p2Bench, setP2Bench] = useState<Array<PlayerWithOdds | null>>(() =>
    Array.from({ length: BENCH_SIZE }, () => null)
  );

  const [swapBenchIdx, setSwapBenchIdx] = useState<number | null>(null);
  const [bestOvr, setBestOvr] = useState<number>(() => loadDraftBestOvr());
  const [justBeatBest, setJustBeatBest] = useState(false);

  // Match simulator state
  const [matchRecord, setMatchRecord] = useState<DraftMatchRecord>(() => loadDraftMatchRecord());
  const [leagueFilter, setLeagueFilter] = useState<'ALL' | LeagueId>('ALL');
  const [activeMatch, setActiveMatch] = useState<SimulatedMatch | null>(null);

  // Active picker modal state (starter OR bench)
  const [pickerTarget, setPickerTarget] = useState<PickerTarget | null>(null);
  const [candidates, setCandidates] = useState<PlayerWithOdds[]>([]);

  // Full player odds inspector modal
  const [showOddsModal, setShowOddsModal] = useState(false);
  const [oddsSearch, setOddsSearch] = useState('');
  const [oddsPos, setOddsPos] = useState<'ALL' | DraftPosition>('ALL');
  const [oddsGroup, setOddsGroup] = useState<'ALL' | 'custom' | 'real' | 'english' | 'weird'>('ALL');
  const [oddsSort, setOddsSort] = useState<'rating-desc' | 'rating-asc' | 'pct-asc' | 'pct-desc'>(
    'rating-desc'
  );

  const isPvpMode = draftMode === 'pvp';
  const isEditingP2 = isPvpMode && activeTurn === 2;

  const p1Formation = useMemo(
    () => FORMATIONS.find((f) => f.id === formationId) ?? FORMATIONS[0],
    [formationId]
  );
  const p2Formation = useMemo(
    () => FORMATIONS.find((f) => f.id === p2FormationId) ?? FORMATIONS[0],
    [p2FormationId]
  );

  const formation = isEditingP2 ? p2Formation : p1Formation;
  const activeFormationId = isEditingP2 ? p2FormationId : formationId;
  const activeLineup = isEditingP2 ? p2Lineup : lineup;
  const activeBench = isEditingP2 ? p2Bench : bench;
  const setActiveLineup = isEditingP2 ? setP2Lineup : setLineup;
  const setActiveBench = isEditingP2 ? setP2Bench : setBench;
  const setActiveFormationId = isEditingP2 ? setP2FormationId : setFormationId;

  const poolWithOdds = useMemo(() => getPoolWithOdds(varietyMode), [varietyMode]);
  const oddsById = useMemo(
    () => Object.fromEntries(poolWithOdds.map((p) => [p.id, p])),
    [poolWithOdds]
  );

  const p1Stats = useMemo(
    () => computeSquadStats(p1Formation.slots, lineup),
    [p1Formation.slots, lineup]
  );
  const p2Stats = useMemo(
    () => computeSquadStats(p2Formation.slots, p2Lineup),
    [p2Formation.slots, p2Lineup]
  );
  const squadStats = isEditingP2 ? p2Stats : p1Stats;

  const safeP1Name = p1Name.trim() || (isAr ? 'اللاعب 1' : 'Player 1');
  const safeP2Name = p2Name.trim() || (isAr ? 'اللاعب 2' : 'Player 2');
  const activePlayerName = isEditingP2 ? safeP2Name : safeP1Name;

  const checkAndRecordBest = useCallback(
    (nextLineup: Record<string, PlayerWithOdds>) => {
      if (isEditingP2) return;
      const filled = p1Formation.slots
        .map((s) => nextLineup[s.id])
        .filter((p): p is PlayerWithOdds => Boolean(p));
      if (filled.length === 11) {
        const avg = Math.round(filled.reduce((sum, p) => sum + p.rating, 0) / 11);
        const saved = saveDraftBestOvr(avg);
        setBestOvr(saved.best);
        setJustBeatBest(saved.isNewBest);
      }
    },
    [isEditingP2, p1Formation.slots]
  );

  const collectUsedIds = useCallback(
    (excludeSlotId?: string, excludeBenchIdx?: number) => {
      const used = new Set<string>();
      for (const [slotId, p] of Object.entries(activeLineup)) {
        if (slotId !== excludeSlotId) used.add(p.id);
      }
      activeBench.forEach((p, idx) => {
        if (p && idx !== excludeBenchIdx) used.add(p.id);
      });
      return used;
    },
    [activeBench, activeLineup]
  );

  const switchTurn = useCallback((turn: 1 | 2) => {
    setActiveTurn(turn);
    setSwapBenchIdx(null);
    setPickerTarget(null);
    setCandidates([]);
  }, []);

  const switchMode = useCallback((mode: DraftMode) => {
    setDraftMode(mode);
    setSwapBenchIdx(null);
    setPickerTarget(null);
    setCandidates([]);
    setActiveMatch(null);
  }, []);

  const openSlotPicker = useCallback(
    (slot: FormationSlot) => {
      // If a bench player is selected for swap, perform the swap directly!
      if (swapBenchIdx !== null && activeBench[swapBenchIdx]) {
        const subPlayer = activeBench[swapBenchIdx]!;
        const oldStarter = activeLineup[slot.id] ?? null;
        const nextLineup = { ...activeLineup, [slot.id]: subPlayer };
        const nextBench = [...activeBench];
        nextBench[swapBenchIdx] = oldStarter;
        setActiveLineup(nextLineup);
        setActiveBench(nextBench);
        setSwapBenchIdx(null);
        checkAndRecordBest(nextLineup);
        return;
      }

      const used = collectUsedIds(slot.id, undefined);
      const picks = pickDraftCandidates(slot.label, varietyMode, used, 5);
      setPickerTarget({ kind: 'starter', slot });
      setCandidates(picks);
    },
    [
      activeBench,
      activeLineup,
      checkAndRecordBest,
      collectUsedIds,
      setActiveBench,
      setActiveLineup,
      swapBenchIdx,
      varietyMode,
    ]
  );

  const openBenchPicker = useCallback(
    (index: number) => {
      const used = collectUsedIds(undefined, index);
      const randomPos = ALL_POSITIONS.slice(1)[
        Math.floor(Math.random() * (ALL_POSITIONS.length - 1))
      ] as DraftPosition;
      const picks = pickDraftCandidates(randomPos, varietyMode, used, 5);
      setSwapBenchIdx(null);
      setPickerTarget({ kind: 'bench', index });
      setCandidates(picks);
    },
    [collectUsedIds, varietyMode]
  );

  const rerollCandidates = useCallback(() => {
    if (!pickerTarget) return;
    if (pickerTarget.kind === 'starter') {
      const used = collectUsedIds(pickerTarget.slot.id, undefined);
      setCandidates(pickDraftCandidates(pickerTarget.slot.label, varietyMode, used, 5));
    } else {
      const used = collectUsedIds(undefined, pickerTarget.index);
      const randomPos = ALL_POSITIONS.slice(1)[
        Math.floor(Math.random() * (ALL_POSITIONS.length - 1))
      ] as DraftPosition;
      setCandidates(pickDraftCandidates(randomPos, varietyMode, used, 5));
    }
  }, [collectUsedIds, pickerTarget, varietyMode]);

  const selectPlayerForTarget = useCallback(
    (player: PlayerWithOdds) => {
      if (!pickerTarget) return;
      if (pickerTarget.kind === 'starter') {
        const next = { ...activeLineup, [pickerTarget.slot.id]: player };
        setActiveLineup(next);
        checkAndRecordBest(next);
      } else {
        const nextBench = [...activeBench];
        nextBench[pickerTarget.index] = player;
        setActiveBench(nextBench);
      }
      setPickerTarget(null);
      setCandidates([]);
    },
    [activeBench, activeLineup, checkAndRecordBest, pickerTarget, setActiveBench, setActiveLineup]
  );

  const handleAutoDraftRemaining = useCallback(() => {
    const nextLineup = { ...activeLineup };
    const nextBench = [...activeBench];
    const used = collectUsedIds();

    for (const slot of formation.slots) {
      if (!nextLineup[slot.id]) {
        const picks = pickDraftCandidates(slot.label, varietyMode, used, 1);
        if (picks[0]) {
          nextLineup[slot.id] = picks[0];
          used.add(picks[0].id);
        }
      }
    }
    for (let i = 0; i < BENCH_SIZE; i++) {
      if (!nextBench[i]) {
        const randomPos = ALL_POSITIONS.slice(1)[
          Math.floor(Math.random() * (ALL_POSITIONS.length - 1))
        ] as DraftPosition;
        const picks = pickDraftCandidates(randomPos, varietyMode, used, 1);
        if (picks[0]) {
          nextBench[i] = picks[0];
          used.add(picks[0].id);
        }
      }
    }

    setActiveLineup(nextLineup);
    setActiveBench(nextBench);
    setSwapBenchIdx(null);
    checkAndRecordBest(nextLineup);
  }, [
    activeBench,
    activeLineup,
    checkAndRecordBest,
    collectUsedIds,
    formation.slots,
    setActiveBench,
    setActiveLineup,
    varietyMode,
  ]);

  const handleResetDraft = useCallback(() => {
    setActiveLineup({});
    setActiveBench(Array.from({ length: BENCH_SIZE }, () => null));
    setSwapBenchIdx(null);
    if (!isEditingP2) setJustBeatBest(false);
    setPickerTarget(null);
    setCandidates([]);
  }, [isEditingP2, setActiveBench, setActiveLineup]);

  const handleChangeFormation = useCallback(
    (nextId: string) => {
      setActiveFormationId(nextId);
      setActiveLineup({});
      setSwapBenchIdx(null);
      if (!isEditingP2) setJustBeatBest(false);
      setPickerTarget(null);
    },
    [isEditingP2, setActiveFormationId, setActiveLineup]
  );

  const handleChangeVariety = useCallback((nextMode: DraftVarietyMode) => {
    setVarietyMode(nextMode);
    const nextPool = getPoolWithOdds(nextMode);
    const nextMap = Object.fromEntries(nextPool.map((p) => [p.id, p]));
    const remapLineup = (prev: Record<string, PlayerWithOdds>) => {
      const updated: Record<string, PlayerWithOdds> = {};
      for (const [slotId, player] of Object.entries(prev)) {
        if (nextMap[player.id]) updated[slotId] = nextMap[player.id];
      }
      return updated;
    };
    const remapBench = (prev: Array<PlayerWithOdds | null>) =>
      prev.map((p) => (p && nextMap[p.id] ? nextMap[p.id] : null));
    setLineup(remapLineup);
    setBench(remapBench);
    setP2Lineup(remapLineup);
    setP2Bench(remapBench);
  }, []);

  const launchMatch = useCallback(
    (forcedLeague?: 'ALL' | LeagueId, specificOpponent?: SimulatedMatch['opponent']) => {
      // Auto-fill any empty starter slots so Play Match always feels seamless & instant
      const filledLineup = { ...lineup };
      const used = new Set<string>();
      Object.values(filledLineup).forEach((p) => used.add(p.id));
      bench.forEach((p) => { if (p) used.add(p.id); });
      let changed = false;
      for (const slot of p1Formation.slots) {
        if (!filledLineup[slot.id]) {
          const [pick] = pickDraftCandidates(slot.label, varietyMode, used, 1);
          if (pick) {
            filledLineup[slot.id] = pick;
            used.add(pick.id);
            changed = true;
          }
        }
      }
      if (changed) {
        setLineup(filledLineup);
        const avg = Math.round(
          p1Formation.slots.reduce((sum, s) => sum + (filledLineup[s.id]?.rating ?? 0), 0) /
            p1Formation.slots.length
        );
        const saved = saveDraftBestOvr(avg);
        setBestOvr(saved.best);
        setJustBeatBest(saved.isNewBest);
      }

      const starters = p1Formation.slots
        .map((s) => filledLineup[s.id])
        .filter((p): p is PlayerWithOdds => Boolean(p));
      if (starters.length === 0) return;

      const avgOvr = Math.round(starters.reduce((sum, p) => sum + p.rating, 0) / starters.length);
      const exactMatches = p1Formation.slots.filter(
        (s) => filledLineup[s.id] && matchesSlotPosition(filledLineup[s.id]!.position, s.label)
      ).length;
      const chem = Math.round((exactMatches / Math.max(1, starters.length)) * 100);

      const opponent = specificOpponent ?? pickRandomClub(forcedLeague ?? leagueFilter);
      setActiveMatch(simulateDraftMatch(starters, avgOvr, chem, opponent));
    },
    [bench, leagueFilter, lineup, p1Formation.slots, varietyMode]
  );

  const launchPvpMatch = useCallback(() => {
    const autoFillSquad = (
      slots: FormationSlot[],
      currLineup: Record<string, PlayerWithOdds>,
      currBench: Array<PlayerWithOdds | null>
    ) => {
      const next = { ...currLineup };
      const used = new Set<string>();
      Object.values(next).forEach((p) => used.add(p.id));
      currBench.forEach((p) => { if (p) used.add(p.id); });
      let changed = false;
      for (const slot of slots) {
        if (!next[slot.id]) {
          const [pick] = pickDraftCandidates(slot.label, varietyMode, used, 1);
          if (pick) {
            next[slot.id] = pick;
            used.add(pick.id);
            changed = true;
          }
        }
      }
      const starters = slots.map((s) => next[s.id]).filter((p): p is PlayerWithOdds => Boolean(p));
      const ovr = starters.length
        ? Math.round(starters.reduce((sum, p) => sum + p.rating, 0) / starters.length)
        : 0;
      const exact = slots.filter((s) => next[s.id] && matchesSlotPosition(next[s.id]!.position, s.label)).length;
      const chem = starters.length ? Math.round((exact / starters.length) * 100) : 0;
      return { next, changed, starters, ovr, chem };
    };

    const f1 = autoFillSquad(p1Formation.slots, lineup, bench);
    const f2 = autoFillSquad(p2Formation.slots, p2Lineup, p2Bench);
    if (f1.changed) setLineup(f1.next);
    if (f2.changed) setP2Lineup(f2.next);
    if (f1.starters.length === 0 || f2.starters.length === 0) return;

    setActiveMatch(
      simulatePvpDraftMatch(
        { name: safeP1Name, starters: f1.starters, ovr: f1.ovr, chem: f1.chem },
        { name: safeP2Name, starters: f2.starters, ovr: f2.ovr, chem: f2.chem }
      )
    );
  }, [bench, lineup, p1Formation.slots, p2Bench, p2Formation.slots, p2Lineup, safeP1Name, safeP2Name, varietyMode]);

  const handleMatchFinished = useCallback(
    (userGoals: number, oppGoals: number) => {
      if (activeMatch?.pvp) {
        setPvpRecord((prev) => ({
          p1Wins: prev.p1Wins + (userGoals > oppGoals ? 1 : 0),
          draws: prev.draws + (userGoals === oppGoals ? 1 : 0),
          p2Wins: prev.p2Wins + (userGoals < oppGoals ? 1 : 0),
        }));
      } else {
        setMatchRecord(saveDraftMatchResult(userGoals, oppGoals));
      }
    },
    [activeMatch]
  );

  const benchFilledCount = activeBench.filter(Boolean).length;

  const filteredOddsList = useMemo(() => {
    const q = oddsSearch.trim().toLowerCase();
    const list = poolWithOdds.filter((p) => {
      if (oddsPos !== 'ALL' && !matchesSlotPosition(p.position, oddsPos)) return false;
      if (oddsGroup !== 'ALL' && (p.group ?? 'english') !== oddsGroup) return false;
      if (q && !p.name.toLowerCase().includes(q) && !p.position.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    list.sort((a, b) => {
      switch (oddsSort) {
        case 'rating-asc':
          return a.rating - b.rating;
        case 'pct-asc':
          return a.showPercent - b.showPercent;
        case 'pct-desc':
          return b.showPercent - a.showPercent;
        default:
          return b.rating - a.rating;
      }
    });
    return list;
  }, [oddsGroup, oddsPos, oddsSearch, oddsSort, poolWithOdds]);

  const teamOvrColor =
    squadStats.teamOvr >= 92
      ? 'from-amber-400 via-yellow-300 to-amber-500 text-neutral-950'
      : squadStats.teamOvr >= 86
        ? 'from-emerald-500 to-teal-500 text-white'
        : squadStats.teamOvr >= 78
          ? 'from-sky-500 to-indigo-500 text-white'
          : 'from-slate-600 to-slate-800 text-white';

  return (
    <main className="mx-auto max-w-7xl px-4 pb-20 pt-6 sm:px-6 lg:px-8">
      {/* Top Header Strip: dir="ltr" pins "All Players & All Odds" button to the PHYSICAL TOP-RIGHT! */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3" dir="ltr">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 cursor-pointer"
          >
            <BackArrow className="h-4 w-4" aria-hidden="true" />
            <span>{isAr ? 'العودة للرئيسية' : 'Back to Home'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => (isPvpMode ? launchPvpMatch() : launchMatch())}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-extrabold text-neutral-950 shadow-sm transition-colors hover:bg-amber-400 active:scale-[0.98] cursor-pointer"
          >
            {isPvpMode ? (
              <Swords className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            )}
            <span>
              {isPvpMode
                ? isAr
                  ? 'محاكاة 1 ضد 1!'
                  : 'Simulate 1v1!'
                : isAr
                  ? 'العب مباراة!'
                  : 'Play Match!'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleAutoDraftRemaining}
            disabled={squadStats.filledCount === 11 && benchFilledCount === BENCH_SIZE}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
          >
            <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {isPvpMode
                ? isAr
                  ? `تعبئة ${activePlayerName}`
                  : `Auto-Fill ${activePlayerName}`
                : isAr
                  ? 'تعبئة تلقائية'
                  : 'Auto-Draft'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleResetDraft}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2 text-xs font-bold text-rose-600 hover:bg-rose-500/20 dark:text-rose-400 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {isPvpMode
                ? isAr
                  ? `تصفير ${activePlayerName}`
                  : `Reset ${activePlayerName}`
                : isAr
                  ? 'درافت جديد'
                  : 'New Draft'}
            </span>
          </button>

          {/* Pinned Physical Top-Right Button: ALL PLAYERS & ALL ODDS */}
          <button
            type="button"
            onClick={() => setShowOddsModal(true)}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border-2 border-amber-500 bg-slate-900 px-4 py-2 text-xs font-extrabold text-amber-300 shadow-md transition-colors hover:bg-slate-800 dark:bg-amber-500/15 dark:text-amber-300 dark:hover:bg-amber-500/25 cursor-pointer"
          >
            <BarChart3 className="h-4 w-4" aria-hidden="true" />
            <span>
              {isAr
                ? `كل اللاعبين وكل النسب (${poolWithOdds.length})`
                : `All Players & All Odds (${poolWithOdds.length})`}
            </span>
          </button>
        </div>
      </div>

      {/* Title Banner + Solo vs 2-Player Mode Switcher */}
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4 dark:border-white/8">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {isAr
                ? `فوتبول درافت · ${DRAFT_PLAYERS.length} لاعباً بوجوه صمّاء بدون ملامح`
                : `Football Draft · ${DRAFT_PLAYERS.length} Players · Featureless Silhouettes`}
            </span>
          </p>
          <h1 className="font-display mt-1 text-2xl font-bold text-slate-900 dark:text-slate-50 sm:text-3xl">
            {isPvpMode
              ? isAr
                ? 'تحدي الدرافت — لاعبين ضد بعض على نفس الجهاز!'
                : 'Head-to-Head Draft — 2 Players Same Device!'
              : isAr
                ? 'ابنِ تشكيلتك — الأعلى تقييماً أقل نسبة ظهور!'
                : 'Build Your Squad — Higher Rating, Lower % Chance!'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-white/10 dark:bg-white/5">
            <button
              type="button"
              onClick={() => switchMode('solo')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-extrabold transition-colors cursor-pointer ${
                !isPvpMode
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isAr ? 'ضد الأندية' : 'Solo vs Clubs'}</span>
            </button>
            <button
              type="button"
              onClick={() => switchMode('pvp')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-extrabold transition-colors cursor-pointer ${
                isPvpMode
                  ? 'bg-gradient-to-r from-emerald-600 to-sky-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <Swords className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isAr ? 'لاعبين ضد بعض' : '2 Players (1v1)'}</span>
            </button>
          </div>

          {!isPvpMode && justBeatBest && squadStats.filledCount === 11 && (
            <div className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-neutral-950 shadow-sm">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>{isAr ? `رقم قياسي جديد: ${squadStats.teamOvr} OVR!` : `New Best Draft: ${squadStats.teamOvr} OVR!`}</span>
            </div>
          )}
        </div>
      </div>

      {/* 2-Player Head-to-Head Turn Bar */}
      {isPvpMode && (
        <div className="mb-5 grid grid-cols-1 items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm md:grid-cols-11 dark:border-white/10 dark:bg-[#151921]">
          {/* Player 1 Card */}
          <div
            onClick={() => switchTurn(1)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') switchTurn(1); }}
            className={`flex items-center justify-between gap-3 rounded-xl border-2 p-3 transition-all md:col-span-4 cursor-pointer ${
              activeTurn === 1
                ? 'border-emerald-500 bg-emerald-500/10 ring-2 ring-emerald-400/35'
                : 'border-slate-200 bg-slate-50 hover:border-emerald-400/60 dark:border-white/10 dark:bg-white/4'
            }`}
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-600 font-mono text-base font-black text-white shadow">
                {p1Stats.teamOvr || '—'}
              </div>
              <div className="min-w-0">
                <input
                  type="text"
                  value={p1Name}
                  maxLength={18}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => setP1Name(e.target.value)}
                  placeholder={isAr ? 'اللاعب 1' : 'Player 1'}
                  className="w-full rounded-lg border border-transparent bg-transparent px-1 py-0.5 text-sm font-black text-slate-900 hover:border-emerald-400/50 focus:border-emerald-500 focus:bg-white focus:outline-none dark:text-white dark:focus:bg-slate-900"
                />
                <p className="px-1 font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400" dir="ltr">
                  {p1Stats.filledCount}/11 · {p1Stats.chemPercent}% CHEM
                </p>
              </div>
            </div>
            {activeTurn === 1 && (
              <span className="shrink-0 rounded-lg bg-emerald-600 px-2.5 py-1 text-[10px] font-black text-white">
                {isAr ? 'يعدّل الآن' : 'EDITING'}
              </span>
            )}
          </div>

          {/* Center VS & Simulate CTA */}
          <div className="flex flex-col items-center justify-center gap-1.5 md:col-span-3">
            <button
              type="button"
              onClick={launchPvpMatch}
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 px-4 py-2 text-xs font-black text-neutral-950 shadow-md transition-transform hover:scale-[1.02] active:scale-[0.98] cursor-pointer sm:text-sm"
            >
              <Swords className="h-4 w-4" aria-hidden="true" />
              <span>{isAr ? 'ابدأ المحاكاة! (VS)' : 'Simulate Match! (VS)'}</span>
            </button>
            <div className="flex items-center gap-2 font-mono text-[11px] font-extrabold text-slate-500 dark:text-slate-400" dir="ltr">
              <span className="text-emerald-600 dark:text-emerald-400">{pvpRecord.p1Wins}</span>
              <span>·</span>
              <span className="text-amber-600 dark:text-amber-400">{pvpRecord.draws}</span>
              <span>·</span>
              <span className="text-sky-600 dark:text-sky-400">{pvpRecord.p2Wins}</span>
            </div>
          </div>

          {/* Player 2 Card */}
          <div
            onClick={() => switchTurn(2)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') switchTurn(2); }}
            className={`flex items-center justify-between gap-3 rounded-xl border-2 p-3 transition-all md:col-span-4 cursor-pointer ${
              activeTurn === 2
                ? 'border-sky-500 bg-sky-500/10 ring-2 ring-sky-400/35'
                : 'border-slate-200 bg-slate-50 hover:border-sky-400/60 dark:border-white/10 dark:bg-white/4'
            }`}
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-600 font-mono text-base font-black text-white shadow">
                {p2Stats.teamOvr || '—'}
              </div>
              <div className="min-w-0">
                <input
                  type="text"
                  value={p2Name}
                  maxLength={18}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => setP2Name(e.target.value)}
                  placeholder={isAr ? 'اللاعب 2' : 'Player 2'}
                  className="w-full rounded-lg border border-transparent bg-transparent px-1 py-0.5 text-sm font-black text-slate-900 hover:border-sky-400/50 focus:border-sky-500 focus:bg-white focus:outline-none dark:text-white dark:focus:bg-slate-900"
                />
                <p className="px-1 font-mono text-[11px] font-bold text-sky-600 dark:text-sky-400" dir="ltr">
                  {p2Stats.filledCount}/11 · {p2Stats.chemPercent}% CHEM
                </p>
              </div>
            </div>
            {activeTurn === 2 && (
              <span className="shrink-0 rounded-lg bg-sky-600 px-2.5 py-1 text-[10px] font-black text-white">
                {isAr ? 'يعدّل الآن' : 'EDITING'}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Main Split Layout: dir="ltr" forces TEAM OVERALL PANEL to ALWAYS sit on the PHYSICAL RIGHT */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12" dir="ltr">
        {/* LEFT: Interactive Stadium Pitch (8 columns) */}
        <section className="lg:col-span-8">
          <div
            className={`relative mx-auto aspect-[4/4.35] w-full overflow-hidden rounded-3xl border-4 bg-emerald-800 shadow-xl sm:aspect-[4/3.85] ${
              isPvpMode
                ? isEditingP2
                  ? 'border-sky-500/90 shadow-sky-500/20'
                  : 'border-emerald-400/90 shadow-emerald-500/20'
                : 'border-emerald-900/70 dark:border-emerald-500/30'
            }`}
          >
            {isPvpMode && (
              <div
                className={`pointer-events-none absolute start-4 top-3 z-10 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-black text-white shadow ${
                  isEditingP2 ? 'bg-sky-600/90' : 'bg-emerald-600/90'
                }`}
              >
                <span>{isAr ? `تشكيلة: ${activePlayerName}` : `Squad: ${activePlayerName}`}</span>
              </div>
            )}
            {/* Alternating Turf Stripes */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'repeating-linear-gradient(180deg, #166534 0%, #166534 10%, #15803d 10%, #15803d 20%)',
              }}
            />
            {/* Ambient Stadium Spotlight */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse at 50% 45%, rgba(167,243,208,0.16) 0%, rgba(0,0,0,0.28) 100%)',
              }}
            />

            {/* Painted Pitch Markings */}
            <div className="pointer-events-none absolute inset-3 rounded-xl border-2 border-white/40 sm:inset-5">
              {/* Halfway Line */}
              <div className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-white/40" />
              {/* Center Circle */}
              <div className="absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/40 sm:h-32 sm:w-32" />
              <div className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/60" />

              {/* Top Penalty Box */}
              <div className="absolute left-1/2 top-0 h-[17%] w-[46%] -translate-x-1/2 border-x-2 border-b-2 border-white/40" />
              <div className="absolute left-1/2 top-0 h-[7%] w-[22%] -translate-x-1/2 border-x-2 border-b-2 border-white/40" />

              {/* Bottom Penalty Box */}
              <div className="absolute bottom-0 left-1/2 h-[17%] w-[46%] -translate-x-1/2 border-x-2 border-t-2 border-white/40" />
              <div className="absolute bottom-0 left-1/2 h-[7%] w-[22%] -translate-x-1/2 border-x-2 border-t-2 border-white/40" />
            </div>

            {/* 11 Interactive Formation Slots */}
            {formation.slots.map((slot) => {
              const rawPlayer = activeLineup[slot.id];
              const player = rawPlayer ? oddsById[rawPlayer.id] ?? rawPlayer : null;
              const tier = player ? getCardTier(player.rating) : null;
              const style = tier ? TIER_STYLES[tier] : null;
              const isMatch = player ? matchesSlotPosition(player.position, slot.label) : false;
              const isSwapTarget = swapBenchIdx !== null;

              return (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => openSlotPicker(slot)}
                  style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
                  className={`group absolute -translate-x-1/2 -translate-y-1/2 transition-transform duration-150 hover:z-20 hover:scale-110 active:scale-95 focus-visible:outline-none cursor-pointer ${
                    isSwapTarget ? 'animate-pulse rounded-xl ring-4 ring-amber-400/90' : ''
                  }`}
                >
                  {player && style ? (
                    <div
                      className={`relative flex w-[76px] flex-col items-center rounded-xl border-2 px-1 pb-1.5 pt-1 sm:w-[96px] ${style.cardBg} ${style.border} ${style.glow}`}
                    >
                      {/* OVR & Position Corner */}
                      <div className="flex w-full items-center justify-between px-0.5 text-[10px] font-extrabold leading-none sm:text-xs">
                        <span className={style.text}>{player.rating}</span>
                        <span className={`rounded px-1 py-0.5 text-[9px] font-bold ${style.badgeBg}`}>
                          {player.position}
                        </span>
                      </div>

                      {/* Featureless Blank Face Silhouette */}
                      <FeaturelessFace rating={player.rating} size="sm" className="-my-1 sm:h-14 sm:w-14" />

                      {/* Exact Name */}
                      <p
                        className={`mt-0.5 w-full truncate text-center text-[9px] font-extrabold leading-tight sm:text-[11px] ${style.text}`}
                      >
                        {player.name}
                      </p>

                      {/* Show % + Chem Dot */}
                      <div className="mt-0.5 flex w-full items-center justify-center gap-1 text-[8px] font-bold sm:text-[9px]">
                        <span className={`font-mono ${style.subText}`}>
                          {formatShowPercent(player.showPercent)}
                        </span>
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${isMatch ? 'bg-emerald-400' : 'bg-amber-400'}`}
                          title={isMatch ? 'Exact position match' : 'Out of position'}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="flex h-[74px] w-[62px] flex-col items-center justify-center rounded-xl border-2 border-dashed border-white/75 bg-black/35 backdrop-blur-sm transition-colors group-hover:border-amber-300 group-hover:bg-black/55 sm:h-[94px] sm:w-[78px]">
                      <span className="text-lg font-bold text-white/90 group-hover:text-amber-300">+</span>
                      <span className="font-mono text-[10px] font-bold text-white sm:text-xs">
                        {slot.label}
                      </span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {swapBenchIdx !== null && activeBench[swapBenchIdx] && (
            <div
              className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-amber-400 bg-amber-500/15 px-4 py-2.5 text-xs font-bold text-amber-800 dark:text-amber-200"
              dir={isAr ? 'rtl' : 'ltr'}
            >
              <span className="inline-flex items-center gap-2">
                <ArrowLeftRight className="h-4 w-4 text-amber-500" aria-hidden="true" />
                <span>
                  {isAr
                    ? `اختر أي لاعب أساسي في الملعب لتبديله مع ${activeBench[swapBenchIdx]!.name} (${activeBench[swapBenchIdx]!.rating})`
                    : `Click any starter on the pitch to swap with ${activeBench[swapBenchIdx]!.name} (${activeBench[swapBenchIdx]!.rating})`}
                </span>
              </span>
              <button
                type="button"
                onClick={() => setSwapBenchIdx(null)}
                className="rounded-lg bg-amber-500 px-3 py-1 text-[11px] font-extrabold text-neutral-950 hover:bg-amber-400 cursor-pointer"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
            </div>
          )}

          {/* 8-SLOT SUBSTITUTES BENCH underneath the pitch */}
          <div
            className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#151921]"
            dir={isAr ? 'rtl' : 'ltr'}
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
                  {isAr ? `دكة البدلاء (${benchFilledCount} / ${BENCH_SIZE})` : `Substitutes Bench (${benchFilledCount} / ${BENCH_SIZE})`}
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isAr
                    ? 'اضغط على أي مكان فارغ لإضافة بديل، واضغط على زر التبديل لنقله إلى التشكيلة الأساسية'
                    : 'Click an empty slot to draft a sub, then click Swap to trade them with any starter on the pitch'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4" dir="ltr">
              {activeBench.map((rawPlayer, idx) => {
                const player = rawPlayer ? oddsById[rawPlayer.id] ?? rawPlayer : null;
                const tier = player ? getCardTier(player.rating) : null;
                const style = tier ? TIER_STYLES[tier] : null;
                const isSelected = swapBenchIdx === idx;

                if (!player || !style) {
                  return (
                    <button
                      key={`bench-${idx}`}
                      type="button"
                      onClick={() => openBenchPicker(idx)}
                      className="flex h-[126px] flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 text-slate-500 transition-colors hover:border-amber-500 hover:bg-amber-500/5 hover:text-amber-600 dark:border-white/15 dark:bg-white/4 dark:text-slate-400 dark:hover:border-amber-400 cursor-pointer"
                    >
                      <span className="text-xl font-bold">+</span>
                      <span className="mt-0.5 text-[11px] font-bold">
                        {isAr ? `بديل ${idx + 1}` : `SUB ${idx + 1}`}
                      </span>
                    </button>
                  );
                }

                return (
                  <div
                    key={`bench-${idx}`}
                    className={`flex flex-col items-center rounded-xl border-2 p-2 transition-all ${style.cardBg} ${style.border} ${
                      isSelected ? 'ring-4 ring-amber-400 scale-[1.03]' : ''
                    }`}
                  >
                    <div className="flex w-full items-center justify-between text-[11px] font-black leading-none">
                      <span className={style.text}>{player.rating}</span>
                      <span className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${style.badgeBg}`}>
                        {player.position}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => openBenchPicker(idx)}
                      className="my-0.5 flex flex-col items-center cursor-pointer"
                      title={isAr ? 'تغيير هذا البديل' : 'Re-pick substitute'}
                    >
                      <FeaturelessFace rating={player.rating} size="sm" />
                      <p className={`mt-0.5 max-w-[110px] truncate text-[11px] font-extrabold ${style.text}`}>
                        {player.name}
                      </p>
                      <span className={`font-mono text-[9px] font-bold ${style.subText}`}>
                        {formatShowPercent(player.showPercent)}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSwapBenchIdx(isSelected ? null : idx)}
                      className={`mt-1.5 inline-flex w-full items-center justify-center gap-1 rounded-lg px-2 py-1 text-[10px] font-extrabold transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-amber-400 text-neutral-950'
                          : 'bg-black/45 text-white hover:bg-amber-400 hover:text-neutral-950'
                      }`}
                    >
                      <ArrowLeftRight className="h-3 w-3" aria-hidden="true" />
                      <span>{isSelected ? (isAr ? 'اختر أساسياً...' : 'Pick starter...') : isAr ? 'تبديل' : 'Swap'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* RIGHT: TEAM OVERALL (OVR) & VARIETY PANEL (4 columns — physically on the RIGHT!) */}
        <aside className="space-y-4 lg:col-span-4" dir={isAr ? 'rtl' : 'ltr'}>
          {/* Team Overall Hero Card */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-white/10 dark:bg-[#151921]">
            <div
              className={`bg-gradient-to-br p-5 text-center ${
                isPvpMode
                  ? isEditingP2
                    ? 'from-sky-500 to-indigo-600 text-white'
                    : 'from-emerald-500 to-teal-600 text-white'
                  : teamOvrColor
              }`}
            >
              <p className="text-xs font-bold uppercase tracking-wider opacity-90">
                {isPvpMode
                  ? isAr
                    ? `تقييم ${activePlayerName}`
                    : `${activePlayerName} OVERALL`
                  : isAr
                    ? 'تقييم الفريق الإجمالي'
                    : 'TEAM OVERALL'}
              </p>
              <div className="mt-1 flex items-baseline justify-center gap-2" dir="ltr">
                <span className="font-mono text-6xl font-black tabular-nums leading-none">
                  {squadStats.teamOvr}
                </span>
                <span className="font-mono text-lg font-bold opacity-75">OVR</span>
              </div>
              <p className="mt-1.5 font-mono text-xs font-semibold opacity-90" dir="ltr">
                {squadStats.filledCount > 0 ? `AVG ${squadStats.exactOvr}` : 'EMPTY SQUAD'} ·{' '}
                {squadStats.filledCount} / 11
              </p>
            </div>

            <div className="space-y-4 p-4">
              {/* Squad Stats Row */}
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-white/5">
                  <p className="font-mono text-base font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400" dir="ltr">
                    {squadStats.chemPercent}%
                  </p>
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {isAr ? 'التناغم' : 'Chem'}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-white/5">
                  <p className="font-mono text-base font-extrabold tabular-nums text-slate-900 dark:text-white" dir="ltr">
                    {squadStats.exactMatches}/11
                  </p>
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {isAr ? 'نفس المركز' : 'Matched'}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-white/5">
                  <p className="flex items-center justify-center gap-1 font-mono text-base font-extrabold tabular-nums text-amber-600 dark:text-amber-400" dir="ltr">
                    <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                    {bestOvr > 0 ? bestOvr : '—'}
                  </p>
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {isAr ? 'أفضل درافت' : 'Best OVR'}
                  </p>
                </div>
              </div>

              {/* Line Ratings Breakdown */}
              <div className="grid grid-cols-4 gap-2 text-center text-xs">
                {[
                  { label: isAr ? 'هجوم' : 'ATK', val: squadStats.atk, tone: 'text-rose-600 dark:text-rose-400' },
                  { label: isAr ? 'وسط' : 'MID', val: squadStats.mid, tone: 'text-emerald-600 dark:text-emerald-400' },
                  { label: isAr ? 'دفاع' : 'DEF', val: squadStats.def, tone: 'text-sky-600 dark:text-sky-400' },
                  { label: isAr ? 'حارس' : 'GK', val: squadStats.gk, tone: 'text-amber-600 dark:text-amber-400' },
                ].map((line) => (
                  <div
                    key={line.label}
                    className="rounded-lg border border-slate-200 py-2 dark:border-white/8"
                  >
                    <p className={`font-mono text-sm font-black tabular-nums ${line.tone}`} dir="ltr">
                      {line.val ?? '—'}
                    </p>
                    <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                      {line.label}
                    </p>
                  </div>
                ))}
              </div>
              {/* Play Match CTA + Record / PvP Head-to-Head Comparison */}
              {isPvpMode ? (
                <>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-white/10 dark:bg-white/5">
                    <p className="mb-2 text-center font-bold text-slate-600 dark:text-slate-300">
                      {isAr ? 'مقارنة الفريقين وجهاً لوجه' : 'Head-to-Head Comparison'}
                    </p>
                    <div className="space-y-1.5 font-mono text-[11px] font-bold">
                      {[
                        { label: 'OVR', a: p1Stats.teamOvr, b: p2Stats.teamOvr },
                        { label: isAr ? 'التناغم' : 'CHEM', a: p1Stats.chemPercent, b: p2Stats.chemPercent, suffix: '%' },
                        { label: isAr ? 'هجوم' : 'ATK', a: p1Stats.atk ?? 0, b: p2Stats.atk ?? 0 },
                        { label: isAr ? 'وسط' : 'MID', a: p1Stats.mid ?? 0, b: p2Stats.mid ?? 0 },
                        { label: isAr ? 'دفاع' : 'DEF', a: p1Stats.def ?? 0, b: p2Stats.def ?? 0 },
                        { label: isAr ? 'حارس' : 'GK', a: p1Stats.gk ?? 0, b: p2Stats.gk ?? 0 },
                      ].map((row) => (
                        <div key={row.label} className="grid grid-cols-3 items-center text-center" dir="ltr">
                          <span className={row.a > row.b ? 'text-emerald-600 dark:text-emerald-400 font-black' : 'text-slate-500 dark:text-slate-400'}>
                            {row.a || '—'}{row.a && row.suffix ? row.suffix : ''}
                          </span>
                          <span className="font-sans text-[10px] text-slate-500 dark:text-slate-400">{row.label}</span>
                          <span className={row.b > row.a ? 'text-sky-600 dark:text-sky-400 font-black' : 'text-slate-500 dark:text-slate-400'}>
                            {row.b || '—'}{row.b && row.suffix ? row.suffix : ''}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={launchPvpMatch}
                    className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 px-4 py-2.5 text-sm font-black text-neutral-950 shadow-md transition-transform hover:scale-[1.01] active:scale-[0.98] cursor-pointer"
                  >
                    <Swords className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {isAr ? `محاكاة ${safeP1Name} ضد ${safeP2Name}!` : `Simulate ${safeP1Name} vs ${safeP2Name}!`}
                    </span>
                  </button>
                  <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-[11px] font-bold dark:bg-white/5">
                    <span className="text-slate-500 dark:text-slate-400">
                      {isAr ? 'سجل التحدي:' : 'Rivalry:'}
                    </span>
                    <span className="font-mono tabular-nums" dir="ltr">
                      <span className="text-emerald-600 dark:text-emerald-400">{pvpRecord.p1Wins}</span>
                      {' · '}
                      <span className="text-amber-600 dark:text-amber-400">{pvpRecord.draws}</span>
                      {' · '}
                      <span className="text-sky-600 dark:text-sky-400">{pvpRecord.p2Wins}</span>
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => launchMatch()}
                    className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 px-4 py-2.5 text-sm font-black text-neutral-950 shadow-md transition-transform hover:scale-[1.01] active:scale-[0.98] cursor-pointer"
                  >
                    <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                    <span>
                      {isAr ? 'العب مباراة ضد فريق حقيقي!' : 'Play Match vs Real Club!'}
                    </span>
                  </button>

                  <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-[11px] font-bold dark:bg-white/5">
                    <span className="text-slate-500 dark:text-slate-400">
                      {isAr ? 'سجل المباريات:' : 'Match Record:'}
                    </span>
                    <span className="font-mono tabular-nums" dir="ltr">
                      <span className="text-emerald-600 dark:text-emerald-400">{matchRecord.wins}W</span>
                      {' · '}
                      <span className="text-amber-600 dark:text-amber-400">{matchRecord.draws}D</span>
                      {' · '}
                      <span className="text-rose-600 dark:text-rose-400">{matchRecord.losses}L</span>
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Variety / Odds Mode Selector */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#151921]">
            <h2 className="font-display mb-2.5 text-sm font-bold text-slate-900 dark:text-slate-50">
              {isAr ? 'تغيير التنوع ونسب الظهور' : 'Change Variety & Odds'}
            </h2>
            <div className="grid grid-cols-2 gap-2">
              {VARIETY_MODES.map((m) => {
                const active = varietyMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleChangeVariety(m.id)}
                    className={`rounded-xl border p-2.5 text-start transition-all cursor-pointer ${
                      active
                        ? 'border-amber-500 bg-amber-500/12 ring-1 ring-amber-500/40 dark:bg-amber-400/15'
                        : 'border-slate-200 bg-slate-50 hover:border-slate-300 dark:border-white/8 dark:bg-white/4 dark:hover:border-white/20'
                    }`}
                  >
                    <p
                      className={`text-xs font-bold ${
                        active ? 'text-amber-700 dark:text-amber-300' : 'text-slate-800 dark:text-slate-100'
                      }`}
                    >
                      {isAr ? m.labelAr : m.labelEn}
                    </p>
                    <p className="mt-0.5 text-[10px] leading-snug text-slate-500 dark:text-slate-400">
                      {isAr ? m.descAr : m.descEn}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Formation Selector */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#151921]">
            <h2 className="font-display mb-2.5 text-sm font-bold text-slate-900 dark:text-slate-50">
              {isAr ? 'تغيير الخطة (Formation)' : 'Formation'}
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {FORMATIONS.map((f) => {
                const active = f.id === activeFormationId;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => handleChangeFormation(f.id)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                      active
                        ? 'border-emerald-500 bg-emerald-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-500/60 dark:border-white/10 dark:bg-white/5 dark:text-slate-200'
                    }`}
                  >
                    {isAr ? f.nameAr : f.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick Rarity Tier Breakdown */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#151921]">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-50">
                {isAr ? 'بطاقات تشكيلتك' : 'Your Squad Tiers'}
              </h2>
              <button
                type="button"
                onClick={() => setShowOddsModal(true)}
                className="text-[11px] font-bold text-amber-600 hover:underline dark:text-amber-400 cursor-pointer"
              >
                {isAr ? `كل الـ${DRAFT_PLAYERS.length} لاعباً` : `All ${DRAFT_PLAYERS.length} Players`}
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
              {(['mythic', 'blue', 'legend', 'special', 'gold', 'silver', 'bronze'] as const).map((tier) => (
                <span
                  key={tier}
                  className={`rounded-md px-2 py-1 ${TIER_STYLES[tier].badgeBg}`}
                >
                  {isAr ? TIER_STYLES[tier].labelAr : TIER_STYLES[tier].labelEn}:{' '}
                  <span className="font-mono tabular-nums">{squadStats.tierCounts[tier]}</span>
                </span>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* 5-Candidate Weighted Draft Picker Modal (Starter OR Bench) */}
      {pickerTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setPickerTarget(null)}
        >
          <div
            className="w-full max-w-4xl rounded-3xl border border-white/15 bg-slate-950 p-5 text-white shadow-2xl sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-amber-400">
                  {pickerTarget.kind === 'starter'
                    ? isAr
                      ? `اختر لاعباً أساسياً لمركز ${pickerTarget.slot.label} (النسبة الأقل = الأندر والأقوى)`
                      : `Pick a starter for ${pickerTarget.slot.label} (Lower % = rarer & higher OVR)`
                    : isAr
                      ? `اختر بديلاً للدكة — مقعد ${pickerTarget.index + 1}`
                      : `Pick a substitute for Bench Seat #${pickerTarget.index + 1}`}
                </p>
                <h3 className="font-display text-2xl font-bold">
                  {isAr ? '5 خيارات عشوائية موزونة' : '5 Weighted Draft Picks'}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={rerollCandidates}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-neutral-950 hover:bg-amber-400 cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isAr ? 'تبديل الخيارات' : 'Re-roll'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPickerTarget(null)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20 cursor-pointer"
                  aria-label="Close picker"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {candidates.map((player) => {
                const tier = getCardTier(player.rating);
                const style = TIER_STYLES[tier];
                const isExact =
                  pickerTarget.kind === 'starter' && matchesSlotPosition(player.position, pickerTarget.slot.label);

                return (
                  <button
                    key={player.id}
                    type="button"
                    onClick={() => selectPlayerForTarget(player)}
                    className={`group flex flex-col items-center rounded-2xl border-2 p-3 transition-all duration-150 hover:-translate-y-1 hover:scale-[1.03] active:scale-[0.98] cursor-pointer ${style.cardBg} ${style.border} ${style.glow}`}
                  >
                    <div className="flex w-full items-center justify-between text-sm font-black">
                      <span className={style.text}>{player.rating}</span>
                      <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${style.badgeBg}`}>
                        {player.position}
                      </span>
                    </div>

                    <div className="my-2">
                      <FeaturelessFace rating={player.rating} size="lg" className="h-24 w-24" />
                    </div>

                    <p
                      className={`w-full truncate text-center text-sm font-extrabold ${style.text}`}
                      dir="ltr"
                    >
                      {player.name}
                    </p>

                    <div className="mt-2 flex w-full flex-col items-center gap-1 border-t border-current/15 pt-2">
                      <span className={`font-mono text-xs font-extrabold ${style.subText}`} dir="ltr">
                        {formatShowPercent(player.showPercent)} {isAr ? 'نسبة الظهور' : 'odds'}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          isExact
                            ? 'bg-emerald-500/25 text-emerald-200 ring-1 ring-emerald-400/40'
                            : 'bg-white/15 text-white/85'
                        }`}
                      >
                        {isExact && <Check className="h-3 w-3" aria-hidden="true" />}
                        <span>
                          {pickerTarget.kind === 'bench'
                            ? isAr
                              ? 'بديل دكة'
                              : 'Bench Sub'
                            : isExact
                              ? isAr
                                ? 'نفس المركز'
                                : 'Exact Pos'
                              : isAr
                                ? 'بديل حر'
                                : 'Wildcard'}
                        </span>
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Full 70-Player Pool & Exact Show % Odds Table Modal */}
      {showOddsModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setShowOddsModal(false)}
        >
          <div
            className="flex max-h-[86vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-white/12 dark:bg-[#11161F]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-5 dark:border-white/10">
              <div>
                <h3 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
                  {isAr
                    ? `جدول اللاعبين ونسب الظهور (${filteredOddsList.length} لاعب)`
                    : `Player Pool & Exact Odds (${filteredOddsList.length} Players)`}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {isAr
                    ? 'الأعلى تقييماً = أقل نسبة % للظهور بالدرافت. كل الوجوه بدون ملامح.'
                    : 'Higher OVR = strictly lower % chance to appear in Draft picks.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowOddsModal(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-white/12 dark:text-slate-200 dark:hover:bg-white/10 cursor-pointer"
                aria-label="Close odds table"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Search, Position & Sort Controls */}
            <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 p-4 dark:border-white/10">
              <div className="relative min-w-[180px] flex-1">
                <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={oddsSearch}
                  onChange={(e) => setOddsSearch(e.target.value)}
                  placeholder={isAr ? 'ابحث باسم اللاعب...' : 'Search player name...'}
                  className="w-full rounded-xl border border-slate-300 bg-white py-2 ps-9 pe-3 text-sm text-black placeholder:text-slate-500 focus:border-amber-500 focus:outline-none dark:border-white/15 dark:bg-black dark:text-white dark:placeholder:text-slate-400"
                />
              </div>
              <select
                value={oddsPos}
                onChange={(e) => setOddsPos(e.target.value as 'ALL' | DraftPosition)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 dark:border-white/15 dark:bg-[#1A202B] dark:text-slate-100"
              >
                {ALL_POSITIONS.map((p) => (
                  <option key={p} value={p}>
                    {p === 'ALL' ? (isAr ? 'كل المراكز' : 'All Pos') : p}
                  </option>
                ))}
              </select>
              <select
                value={oddsGroup}
                onChange={(e) =>
                  setOddsGroup(e.target.value as 'ALL' | 'custom' | 'real' | 'english' | 'weird')
                }
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 dark:border-white/15 dark:bg-[#1A202B] dark:text-slate-100"
              >
                <option value="ALL">
                  {isAr ? `كل الفئات (${DRAFT_PLAYERS.length})` : `All Groups (${DRAFT_PLAYERS.length})`}
                </option>
                <option value="custom">
                  {isAr
                    ? `لاعبيك (${DRAFT_PLAYERS.filter((p) => p.group === 'custom').length})`
                    : `Your Players (${DRAFT_PLAYERS.filter((p) => p.group === 'custom').length})`}
                </option>
                <option value="real">
                  {isAr
                    ? `لاعبون حقيقيون (${DRAFT_PLAYERS.filter((p) => p.group === 'real').length})`
                    : `Real Stars (${DRAFT_PLAYERS.filter((p) => p.group === 'real').length})`}
                </option>
                <option value="english">
                  {isAr
                    ? `أسماء إنجليزية (${DRAFT_PLAYERS.filter((p) => p.group === 'english').length})`
                    : `English Pool (${DRAFT_PLAYERS.filter((p) => p.group === 'english').length})`}
                </option>
                <option value="weird">
                  {isAr
                    ? `أسماء غريبة (${DRAFT_PLAYERS.filter((p) => p.group === 'weird').length})`
                    : `Weird Names (${DRAFT_PLAYERS.filter((p) => p.group === 'weird').length})`}
                </option>
              </select>
              <select
                value={oddsSort}
                onChange={(e) =>
                  setOddsSort(e.target.value as 'rating-desc' | 'rating-asc' | 'pct-asc' | 'pct-desc')
                }
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 dark:border-white/15 dark:bg-[#1A202B] dark:text-slate-100"
              >
                <option value="rating-desc">{isAr ? 'الأعلى تقييماً' : 'OVR High → Low'}</option>
                <option value="rating-asc">{isAr ? 'الأقل تقييماً' : 'OVR Low → High'}</option>
                <option value="pct-asc">{isAr ? 'الأندر ظهورًا %' : 'Rarest % First'}</option>
                <option value="pct-desc">{isAr ? 'الأكثر ظهورًا %' : 'Most Common %'}</option>
              </select>
            </div>

            {/* Scrollable Odds List */}
            <div className="flex-1 overflow-y-auto p-4">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {filteredOddsList.map((player) => {
                  const tier = getCardTier(player.rating);
                  const style = TIER_STYLES[tier];
                  return (
                    <div
                      key={player.id}
                      className={`flex items-center justify-between gap-2.5 rounded-xl border p-2.5 ${style.cardBg} ${style.border}`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <FeaturelessFace rating={player.rating} size="xs" />
                        <div className="min-w-0">
                          <p className={`truncate text-sm font-extrabold ${style.text}`} dir="ltr">
                            {player.name}
                          </p>
                          <div className="flex items-center gap-1.5 text-[10px] font-bold">
                            <span className={`rounded px-1.5 py-0.5 ${style.badgeBg}`}>
                              {player.position}
                            </span>
                            {player.isCustom && (
                              <span className={`opacity-80 ${style.subText}`}>★</span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="shrink-0 text-end" dir="ltr">
                        <p className={`font-mono text-lg font-black leading-none ${style.text}`}>
                          {player.rating}
                        </p>
                        <p className={`mt-1 font-mono text-[11px] font-bold ${style.subText}`}>
                          {formatShowPercent(player.showPercent)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Animated Live Match Simulation Modal */}
      {activeMatch && (
        <DraftMatchSimModal
          lang={lang}
          teamOvr={activeMatch.pvp ? activeMatch.pvp.p1Ovr : p1Stats.teamOvr}
          match={activeMatch}
          leagueFilter={leagueFilter}
          onChangeLeagueFilter={setLeagueFilter}
          onNewOpponent={(league) => launchMatch(league)}
          onRematch={() =>
            activeMatch.pvp
              ? launchPvpMatch()
              : launchMatch(leagueFilter, activeMatch.opponent)
          }
          onMatchFinished={handleMatchFinished}
          onClose={() => setActiveMatch(null)}
        />
      )}
    </main>
  );
}
