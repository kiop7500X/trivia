import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  FastForward,
  Gavel,
  Globe2,
  History,
  Play,
  RotateCcw,
  Search,
  Shield,
  Sparkles,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Language } from '../types';
import {
  acceptTransferOffer,
  applyMatchOutcome,
  createNewCareer,
  declineAllOffers,
  generateClubSquad,
  getClubById,
  getLeagueById,
  getNationalTeamById,
  getTierLabel,
  loadCareerState,
  NATIONAL_TEAMS,
  POSITION_LIST,
  saveCareerState,
  simulateMatch,
  WORLD_CLUBS,
  WORLD_LEAGUES,
  type CareerPosition,
  type CareerState,
  type LeagueTier,
  type TransferOffer,
} from './career/careerData';
import { CareerPitch3D, type LiveMatchResult } from './career/CareerPitch3D';
import {
  advanceCareerCup,
  buildCupFixture,
  CareerTournamentTab,
  createCareerCup,
  loadCareerCup,
  saveCareerCup,
  type CareerCupState,
} from './career/CareerTournamentTab';

interface FootballCareerViewProps {
  lang: Language;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onBackHome: () => void;
}

type HubTab = 'squad' | 'cup' | 'leagues' | 'history';

export function FootballCareerView({
  lang,
  soundEnabled,
  onToggleSound,
  onBackHome,
}: FootballCareerViewProps) {
  const [career, setCareer] = useState<CareerState | null>(() => loadCareerState());
  const [playingMatch, setPlayingMatch] = useState(false);
  const [playingCupMatch, setPlayingCupMatch] = useState(false);
  const [cup, setCup] = useState<CareerCupState | null>(() => loadCareerCup());
  const [refereeMode, setRefereeMode] = useState(false);
  const [gkMode, setGkMode] = useState(false);
  const [activeTab, setActiveTab] = useState<HubTab>('squad');
  const [confirmReset, setConfirmReset] = useState(false);

  // Player Creation State
  const [newName, setNewName] = useState('');
  const [newPos, setNewPos] = useState<CareerPosition>('ST');
  const [newNatId, setNewNatId] = useState('ksa');
  const [setupTier, setSetupTier] = useState<LeagueTier | 'all'>('all');
  const [setupSearch, setSetupSearch] = useState('');
  const [startClubId, setStartClubId] = useState('wrm'); // humble default, user can pick any!

  // World Leagues Browser State
  const [browseTier, setBrowseTier] = useState<LeagueTier | 'all'>('all');
  const [browseSearch, setBrowseSearch] = useState('');
  const [expandedLeagueId, setExpandedLeagueId] = useState<string | null>('epl');

  const BackArrow = lang === 'ar' ? ArrowRight : ArrowLeft;

  const persistCareer = (next: CareerState | null) => {
    setCareer(next);
    saveCareerState(next);
  };

  const persistCup = (next: CareerCupState | null) => {
    setCup(next);
    saveCareerCup(next);
  };

  const handleStartCup = () => {
    if (!career) return;
    persistCup(createCareerCup(career.clubId, cup?.trophiesWon ?? 0));
  };

  const handleSkipCupMatch = () => {
    if (!career || !cup || cup.status !== 'active') return;
    const cupFix = buildCupFixture(cup, career);
    if (!cupFix) return;
    const sim = simulateMatch({ ...career, nextFixture: cupFix });
    const nextCup = advanceCareerCup(cup, sim.teamScore, sim.oppScore);
    persistCup(nextCup);
    if (nextCup.status === 'champion') {
      persistCareer({
        ...career,
        trophies: [
          ...career.trophies,
          {
            id: `cup-${Date.now()}`,
            titleAr: 'بطل كأس الأندية (دور 16)',
            titleEn: 'Champions Cup Winner',
            seasonNumber: career.seasonNumber,
            clubOrCountry: lang === 'ar' ? cupFix.playerTeamNameAr : cupFix.playerTeamNameEn,
          },
        ],
      });
    }
  };

  const handleStartCareer = () => {
    const fresh = createNewCareer(newName.trim() || (lang === 'ar' ? 'نجم المستقبل' : 'Rising Star'), newPos, newNatId, startClubId);
    persistCareer(fresh);
    persistCup(null);
    setConfirmReset(false);
  };

  const handleSkipMatch = () => {
    if (!career || career.pendingOffers) return;
    const sim = simulateMatch(career);
    const next = applyMatchOutcome(career, { ...sim, playedManually: false });
    persistCareer(next);
  };

  const handleLiveMatchFinish = (res: LiveMatchResult) => {
    setPlayingMatch(false);
    if (!career) return;
    if (playingCupMatch && cup) {
      setPlayingCupMatch(false);
      const cupFix = buildCupFixture(cup, career);
      const nextCup = advanceCareerCup(cup, res.teamScore, res.oppScore);
      persistCup(nextCup);
      const wonCup = nextCup.status === 'champion' && cupFix;
      persistCareer({
        ...career,
        goals: career.goals + res.goals,
        assists: career.assists + res.assists,
        trophies: wonCup
          ? [
              ...career.trophies,
              {
                id: `cup-${Date.now()}`,
                titleAr: 'بطل كأس الأندية (دور 16)',
                titleEn: 'Champions Cup Winner',
                seasonNumber: career.seasonNumber,
                clubOrCountry: lang === 'ar' ? cupFix.playerTeamNameAr : cupFix.playerTeamNameEn,
              },
            ]
          : career.trophies,
      });
      return;
    }
    const next = applyMatchOutcome(career, { ...res, playedManually: true });
    persistCareer(next);
  };

  const handleAcceptOffer = (offer: TransferOffer) => {
    if (!career) return;
    persistCareer(acceptTransferOffer(career, offer));
  };

  const handleStayClub = () => {
    if (!career) return;
    persistCareer(declineAllOffers(career));
  };

  const filteredSetupClubs = useMemo(() => {
    const q = setupSearch.trim().toLowerCase();
    return WORLD_CLUBS.filter((c) => {
      const lg = getLeagueById(c.leagueId);
      if (setupTier !== 'all' && lg.tier !== setupTier) return false;
      if (!q) return true;
      return (
        c.nameEn.toLowerCase().includes(q) ||
        c.nameAr.includes(q) ||
        lg.nameEn.toLowerCase().includes(q) ||
        lg.nameAr.includes(q)
      );
    }).sort((a, b) => a.rating - b.rating);
  }, [setupSearch, setupTier]);

  const filteredLeagues = useMemo(() => {
    const q = browseSearch.trim().toLowerCase();
    return WORLD_LEAGUES.filter((lg) => {
      if (browseTier !== 'all' && lg.tier !== browseTier) return false;
      if (!q) return true;
      return (
        lg.nameEn.toLowerCase().includes(q) ||
        lg.nameAr.includes(q) ||
        lg.countryEn.toLowerCase().includes(q) ||
        lg.countryAr.includes(q)
      );
    });
  }, [browseSearch, browseTier]);

  // LIVE 3D FIRST-PERSON MATCH MODE (Regular Season or Knockout Cup!)
  if (career && playingMatch) {
    const activeFixture =
      playingCupMatch && cup
        ? buildCupFixture(cup, career) ?? career.nextFixture
        : career.nextFixture;
    return (
      <CareerPitch3D
        lang={lang}
        soundEnabled={soundEnabled}
        onToggleSound={onToggleSound}
        playerName={career.playerName}
        playerPosition={career.position}
        playerOverall={career.overall}
        fixture={activeFixture}
        careerGoalsBefore={career.goals}
        isReferee={refereeMode}
        isGoalkeeper={!refereeMode && (gkMode || career.position === 'GK')}
        onFinish={(res) => {
          if (refereeMode) {
            setPlayingMatch(false);
            setPlayingCupMatch(false);
            setRefereeMode(false);
            setGkMode(false);
            return;
          }
          setGkMode(false);
          handleLiveMatchFinish(res);
        }}
        onAbortToHub={() => {
          setPlayingMatch(false);
          setPlayingCupMatch(false);
          setRefereeMode(false);
          setGkMode(false);
        }}
      />
    );
  }

  // CREATION SCREEN (No active career)
  if (!career) {
    const selectedClub = getClubById(startClubId);
    const selectedLeague = getLeagueById(selectedClub.leagueId);
    const selectedNat = getNationalTeamById(newNatId);

    return (
      <div className="min-h-screen bg-[#F6F7F9] text-slate-900 dark:bg-[#0C0F14] dark:text-[#F1F5F9]">
        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between border-b border-slate-200 pb-5 dark:border-white/10">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
            >
              <BackArrow className="h-4 w-4" />
              <span>{lang === 'ar' ? 'الرئيسية' : 'Home'}</span>
            </button>
            <h1 className="font-display text-xl font-bold sm:text-2xl">
              {lang === 'ar' ? 'مسيرة كرة قدم 3D — اصنع نجمك' : 'Football Career 3D — Create Your Pro'}
            </h1>
            <button
              type="button"
              onClick={onToggleSound}
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-[#151921] dark:text-slate-200 cursor-pointer"
              aria-label="Toggle sound"
            >
              {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Left column: Identity */}
            <div className="space-y-6 lg:col-span-5">
              <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#151921]">
                <label className="block text-sm font-bold text-slate-800 dark:text-slate-100">
                  {lang === 'ar' ? 'اسم اللاعب' : 'Player Name'}
                </label>
                <input
                  type="text"
                  maxLength={24}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder={lang === 'ar' ? 'مثال: سالم / محمد / CR7' : 'e.g. Alex / Karim / Leo'}
                  className="mt-2 w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-white/15 dark:bg-[#0C0F14] dark:text-white"
                />

                <p className="mt-5 text-sm font-bold text-slate-800 dark:text-slate-100">
                  {lang === 'ar' ? 'مركز اللعب' : 'Position'}
                </p>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {POSITION_LIST.map((pos) => (
                    <button
                      key={pos.id}
                      type="button"
                      onClick={() => setNewPos(pos.id)}
                      className={`rounded-lg border px-2 py-2.5 text-center transition-colors cursor-pointer ${
                        newPos === pos.id
                          ? 'border-emerald-500 bg-emerald-500 text-slate-950 font-bold'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-white/10 dark:bg-[#0C0F14] dark:text-slate-300'
                      }`}
                    >
                      <p className="font-mono text-sm font-extrabold">{pos.id}</p>
                      <p className="mt-0.5 text-[11px]">{lang === 'ar' ? pos.labelAr : pos.labelEn}</p>
                    </button>
                  ))}
                </div>

                <label className="mt-5 block text-sm font-bold text-slate-800 dark:text-slate-100">
                  {lang === 'ar' ? 'المنتخب الوطني' : 'National Team'}
                </label>
                <select
                  value={newNatId}
                  onChange={(e) => setNewNatId(e.target.value)}
                  className="mt-2 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-white/15 dark:bg-[#0C0F14] dark:text-white"
                >
                  {NATIONAL_TEAMS.map((nat) => (
                    <option key={nat.id} value={nat.id}>
                      {nat.flag} {lang === 'ar' ? nat.nameAr : nat.nameEn} ({nat.rating})
                    </option>
                  ))}
                </select>
              </div>

              {/* Selected Summary Card */}
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/8 p-5 dark:border-emerald-400/30 dark:bg-emerald-500/10">
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  {lang === 'ar' ? 'ملخص بداية المسيرة' : 'Career Start Summary'}
                </p>
                <p className="font-display mt-1 text-xl font-bold text-slate-900 dark:text-white">
                  {newName.trim() || (lang === 'ar' ? 'نجم المستقبل' : 'Rising Star')} · {newPos}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-700 dark:text-slate-300">
                  <span>{selectedNat.flag} {lang === 'ar' ? selectedNat.nameAr : selectedNat.nameEn}</span>
                  <span>·</span>
                  <span>{lang === 'ar' ? selectedClub.nameAr : selectedClub.nameEn} ({selectedClub.rating})</span>
                  <span>·</span>
                  <span>{selectedLeague.flag} {lang === 'ar' ? selectedLeague.nameAr : selectedLeague.nameEn}</span>
                </div>
                <button
                  type="button"
                  onClick={handleStartCareer}
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-500 cursor-pointer"
                >
                  <Play className="h-4 w-4" />
                  <span>{lang === 'ar' ? 'ابدأ المسيرة الآن' : 'Start Career'}</span>
                </button>
              </div>
            </div>

            {/* Right column: Pick starting club from all world leagues */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#151921] lg:col-span-7">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-display text-lg font-bold">
                    {lang === 'ar' ? 'اختر ناديك الأول' : 'Choose Starting Club'}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {lang === 'ar'
                      ? `${WORLD_LEAGUES.length} دورياً حول العالم · ${WORLD_CLUBS.length} نادياً`
                      : `${WORLD_LEAGUES.length} world leagues · ${WORLD_CLUBS.length} clubs`}
                  </p>
                </div>
                <div className="relative w-full sm:w-56">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={setupSearch}
                    onChange={(e) => setSetupSearch(e.target.value)}
                    placeholder={lang === 'ar' ? 'ابحث عن نادي أو دوري...' : 'Search club or league...'}
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-xs focus:border-emerald-500 focus:outline-none dark:border-white/15 dark:bg-[#0C0F14] dark:text-white"
                  />
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {(['all', 5, 4, 3, 2, 1] as Array<LeagueTier | 'all'>).map((tVal) => (
                  <button
                    key={String(tVal)}
                    type="button"
                    onClick={() => setSetupTier(tVal)}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                      setupTier === tVal
                        ? 'bg-slate-900 text-white dark:bg-amber-400 dark:text-slate-950'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-white/8 dark:text-slate-300'
                    }`}
                  >
                    {tVal === 'all' ? (lang === 'ar' ? 'الكل' : 'All') : `${lang === 'ar' ? 'مستوى' : 'Tier'} ${tVal}`}
                  </button>
                ))}
              </div>

              <div className="mt-4 grid max-h-[420px] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                {filteredSetupClubs.map((club) => {
                  const lg = getLeagueById(club.leagueId);
                  const active = club.id === startClubId;
                  return (
                    <button
                      key={club.id}
                      type="button"
                      onClick={() => setStartClubId(club.id)}
                      className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-start transition-colors cursor-pointer ${
                        active
                          ? 'border-emerald-500 bg-emerald-500/12 dark:border-emerald-400'
                          : 'border-slate-200 hover:border-slate-300 dark:border-white/8 dark:hover:border-white/20'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className="h-6 w-6 shrink-0 rounded-full ring-1 ring-black/15"
                          style={{ background: `linear-gradient(135deg, ${club.primaryColor} 50%, ${club.secondaryColor} 50%)` }}
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-slate-900 dark:text-slate-100">
                            {lang === 'ar' ? club.nameAr : club.nameEn}
                          </p>
                          <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                            {lg.flag} {lang === 'ar' ? lg.nameAr : lg.nameEn}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono text-xs font-extrabold tabular-nums text-slate-800 dark:text-amber-300">
                        {club.rating}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ACTIVE CAREER HUB
  const club = getClubById(career.clubId);
  const league = getLeagueById(club.leagueId);
  const nat = getNationalTeamById(career.nationalityId);
  const squad = generateClubSquad(club, {
    name: career.playerName,
    position: career.position,
    overall: career.overall,
  });
  const avgRating =
    career.matchesPlayed > 0 ? (career.ratingSum / career.matchesPlayed).toFixed(2) : '—';
  const fix = career.nextFixture;
  const offersProgressPct = Math.min(100, Math.round((career.matchesInWindow / 25) * 100));

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-slate-900 dark:bg-[#0C0F14] dark:text-[#F1F5F9]">
      <div className="mx-auto max-w-6xl px-4 pb-20 pt-6 sm:px-6 lg:px-8">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-white/10">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
          >
            <BackArrow className="h-4 w-4" />
            <span>{lang === 'ar' ? 'الرئيسية' : 'Home'}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleSound}
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-[#151921] dark:text-slate-200 cursor-pointer"
              aria-label="Toggle audio"
            >
              {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
            {confirmReset ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    persistCareer(null);
                    setConfirmReset(false);
                  }}
                  className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-500 cursor-pointer"
                >
                  {lang === 'ar' ? 'تأكيد مسح المسيرة' : 'Confirm Reset'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold dark:border-white/15 cursor-pointer"
                >
                  {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:text-rose-600 dark:border-white/10 dark:bg-[#151921] dark:text-slate-300 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{lang === 'ar' ? 'مسيرة جديدة' : 'New Career'}</span>
              </button>
            )}
          </div>
        </div>

        {/* 25-MATCH TRANSFER OFFERS PANEL */}
        {career.pendingOffers && (
          <section className="mt-6 rounded-xl border-2 border-amber-400 bg-white p-6 shadow-md dark:border-amber-400/70 dark:bg-[#151921]">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-xl font-extrabold text-amber-600 dark:text-amber-300">
                  {lang === 'ar' ? 'عروض الانتقال بعد 25 مباراة!' : '25-Match Transfer Offers!'}
                </h2>
                <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">
                  {lang === 'ar' ? career.pendingOffers[0]?.reasonAr : career.pendingOffers[0]?.reasonEn}
                </p>
              </div>
              <button
                type="button"
                onClick={handleStayClub}
                className="self-start rounded-lg border border-slate-300 px-4 py-2 text-xs font-bold hover:bg-slate-50 dark:border-white/20 dark:hover:bg-white/10 sm:self-auto cursor-pointer"
              >
                {lang === 'ar' ? `البقاء في ${club.nameAr}` : `Stay at ${club.nameEn}`}
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
              {career.pendingOffers.map((offer) => (
                <div
                  key={offer.club.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-[#0C0F14]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="h-8 w-8 rounded-full ring-1 ring-black/15"
                        style={{
                          background: `linear-gradient(135deg, ${offer.club.primaryColor} 50%, ${offer.club.secondaryColor} 50%)`,
                        }}
                      />
                      <span className="font-mono text-lg font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
                        {offer.club.rating} OVR
                      </span>
                    </div>
                    <h3 className="font-display mt-3 text-lg font-bold">
                      {lang === 'ar' ? offer.club.nameAr : offer.club.nameEn}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                      {offer.league.flag} {lang === 'ar' ? offer.league.nameAr : offer.league.nameEn}
                    </p>
                    <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                      {getTierLabel(offer.league.tier, lang)} · €{offer.wageK}K / {lang === 'ar' ? 'أسبوع' : 'wk'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAcceptOffer(offer)}
                    className="mt-4 w-full rounded-lg bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-500 cursor-pointer"
                  >
                    {lang === 'ar' ? 'قبول العرض والانتقال' : 'Sign Contract'}
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Career Profile Hero */}
        <section className="mt-6 flex flex-col gap-6 border-b border-slate-200 pb-8 dark:border-white/10 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex items-start gap-4">
            <div
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-lg font-black text-white shadow-sm ring-1 ring-black/15"
              style={{ background: `linear-gradient(135deg, ${club.primaryColor} 55%, ${club.secondaryColor} 100%)` }}
            >
              <span className="rounded bg-black/45 px-1.5 py-0.5 font-mono text-sm">{career.overall}</span>
            </div>
            <div>
              <h1 className="font-display text-2xl font-extrabold sm:text-3xl">
                {career.playerName}
              </h1>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-slate-600 dark:text-slate-400">
                <span className="font-mono font-bold text-slate-900 dark:text-slate-200">{career.position}</span>
                <span>·</span>
                <span>{lang === 'ar' ? club.nameAr : club.nameEn} ({club.rating})</span>
                <span>·</span>
                <span>{league.flag} {lang === 'ar' ? league.nameAr : league.nameEn}</span>
                <span>·</span>
                <span>{nat.flag} {lang === 'ar' ? nat.nameAr : nat.nameEn}</span>
              </p>
              <div className="mt-3 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                <span>
                  {lang === 'ar'
                    ? `عروض الأندية القادمة: ${career.matchesInWindow} / 25 مباراة`
                    : `Next Transfer Window: ${career.matchesInWindow} / 25 matches`}
                </span>
                <div className="h-2 w-36 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                  <div className="h-full bg-amber-500" style={{ width: `${offersProgressPct}%` }} />
                </div>
                <span className="font-mono tabular-nums">XP {career.xp}/100</span>
              </div>
            </div>
          </div>

          {/* 4-column unboxed KPI strip */}
          <div className="grid grid-cols-4 gap-6 sm:gap-8">
            <div>
              <p className="font-mono text-2xl font-extrabold tabular-nums">{career.matchesPlayed}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{lang === 'ar' ? 'المباريات' : 'Matches'}</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">{career.goals}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{lang === 'ar' ? 'الأهداف' : 'Goals'}</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-extrabold tabular-nums text-sky-600 dark:text-sky-400">{career.assists}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{lang === 'ar' ? 'الأسيست' : 'Assists'}</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-extrabold tabular-nums text-amber-600 dark:text-amber-400">{avgRating}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{lang === 'ar' ? 'المعدل' : 'Avg Rtg'}</p>
            </div>
          </div>
        </section>

        {/* Last Match Result Toast Card */}
        {career.lastMatch && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm dark:border-white/10 dark:bg-[#151921]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {lang === 'ar' ? 'آخر مباراة:' : 'Last Match:'}
              </span>
              <span className="font-bold">
                {lang === 'ar' ? career.lastMatch.clubNameAr : career.lastMatch.clubNameEn}{' '}
                <span className="font-mono tabular-nums text-amber-600 dark:text-amber-400">
                  {career.lastMatch.teamScore} - {career.lastMatch.oppScore}
                </span>{' '}
                {lang === 'ar' ? career.lastMatch.opponentNameAr : career.lastMatch.opponentNameEn}
              </span>
            </div>
            <div className="flex items-center gap-3 font-mono text-xs tabular-nums">
              <span>{career.lastMatch.goals} G</span>
              <span>{career.lastMatch.assists} A</span>
              <span>{career.lastMatch.dribbles} DRB</span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400">{career.lastMatch.rating}</span>
            </div>
          </div>
        )}

        {/* Next Match Focal Anchor */}
        <section className="mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#151921]">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>
              {fix.isInternational ? `${nat.flag} ` : `${league.flag} `}
              {lang === 'ar' ? fix.leagueNameAr : fix.leagueNameEn} · {lang === 'ar' ? `المباراة #${fix.matchNumber}` : `Match #${fix.matchNumber}`}
            </span>
            <span className={`font-bold ${fix.difficulty.colorClass}`}>
              {lang === 'ar' ? `الصعوبة: ${fix.difficulty.labelAr}` : `Difficulty: ${fix.difficulty.labelEn}`}
            </span>
          </div>

          <div className="mt-5 flex flex-col items-center justify-between gap-6 md:flex-row">
            <div className="flex items-center gap-5">
              <div className="flex flex-col items-center gap-1.5 text-center">
                <span
                  className="h-12 w-12 rounded-full ring-1 ring-black/15"
                  style={{ background: `linear-gradient(135deg, ${fix.playerPrimary} 50%, ${fix.playerSecondary} 50%)` }}
                />
                <span className="text-sm font-bold">{lang === 'ar' ? fix.playerTeamNameAr : fix.playerTeamNameEn}</span>
                <span className="font-mono text-xs text-slate-500 tabular-nums">{fix.playerTeamRating}</span>
              </div>

              <span className="font-display text-xl font-extrabold text-slate-400">VS</span>

              <div className="flex flex-col items-center gap-1.5 text-center">
                <span
                  className="h-12 w-12 rounded-full ring-1 ring-black/15"
                  style={{ background: `linear-gradient(135deg, ${fix.opponentPrimary} 50%, ${fix.opponentSecondary} 50%)` }}
                />
                <span className="text-sm font-bold">
                  {fix.opponentFlag ? `${fix.opponentFlag} ` : ''}
                  {lang === 'ar' ? fix.opponentNameAr : fix.opponentNameEn}
                </span>
                <span className="font-mono text-xs text-slate-500 tabular-nums">{fix.opponentRating}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                disabled={Boolean(career.pendingOffers)}
                onClick={() => {
                  setRefereeMode(false);
                  setGkMode(false);
                  setPlayingMatch(true);
                }}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-emerald-600 px-6 py-3 text-sm font-bold text-white hover:bg-emerald-500 disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <Play className="h-4 w-4" />
                <span>{lang === 'ar' ? 'العب المباراة (منظور أول 3D)' : 'Play Match (1st-Person 3D)'}</span>
              </button>
              <button
                type="button"
                disabled={Boolean(career.pendingOffers)}
                onClick={() => {
                  setRefereeMode(false);
                  setGkMode(true);
                  setPlayingMatch(true);
                }}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-cyan-600 px-5 py-3 text-sm font-bold text-white hover:bg-cyan-500 disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <Shield className="h-4 w-4" />
                <span>{lang === 'ar' ? 'وضع حارس المرمى 🧤' : 'Goalkeeper Mode 🧤'}</span>
              </button>
              <button
                type="button"
                disabled={Boolean(career.pendingOffers)}
                onClick={() => {
                  setRefereeMode(true);
                  setGkMode(false);
                  setPlayingMatch(true);
                }}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-amber-500 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <Gavel className="h-4 w-4" />
                <span>{lang === 'ar' ? 'وضع الحكم الغشاش' : 'Referee Mode'}</span>
              </button>
              <button
                type="button"
                disabled={Boolean(career.pendingOffers)}
                onClick={handleSkipMatch}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-5 py-3 text-sm font-bold text-slate-800 hover:bg-slate-100 disabled:opacity-50 dark:border-white/15 dark:bg-[#0C0F14] dark:text-slate-100 dark:hover:bg-white/10 cursor-pointer whitespace-nowrap"
              >
                <FastForward className="h-4 w-4" />
                <span>{lang === 'ar' ? 'سكيب (محاكاة)' : 'Skip (Simulate)'}</span>
              </button>
            </div>
          </div>

          <p className="mt-4 text-center text-xs text-slate-500 dark:text-slate-400 md:text-start">
            {lang === 'ar'
              ? `الملعب: ${fix.stadiumNameAr} · تحكّم حقيقي بـ WASD، تمرير (E)، مراوغة (F)، تسديد (Space)، واحتفالية بعد الهدف!`
              : `Venue: ${fix.stadiumNameEn} · Real controls: WASD, Pass (E), Dribble (F), Shoot (Space), plus Goal Celebrations!`}
          </p>
        </section>

        {/* Secondary Career Stats Row */}
        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-600 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <Shield className="h-3.5 w-3.5 text-emerald-500" />
            {lang === 'ar'
              ? `سجل النتائج: ${career.wins} فوز · ${career.draws} تعادل · ${career.losses} خسارة`
              : `Record: ${career.wins}W · ${career.draws}D · ${career.losses}L`}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            {lang === 'ar' ? `المراوغات الناجحة: ${career.dribblesTotal}` : `Successful Dribbles: ${career.dribblesTotal}`}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Award className="h-3.5 w-3.5 text-sky-500" />
            {lang === 'ar'
              ? `دولياً (${nat.flag}): ${career.internationalCaps} مباريات · ${career.internationalGoals} أهداف`
              : `International (${nat.flag}): ${career.internationalCaps} caps · ${career.internationalGoals} goals`}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Trophy className="h-3.5 w-3.5 text-amber-500" />
            {lang === 'ar' ? `البطولات: ${career.trophies.length}` : `Trophies: ${career.trophies.length}`}
          </span>
        </div>

        {/* Navigation Tabs */}
        <div className="mt-8 flex items-center gap-1 overflow-x-auto rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-white/8 dark:bg-[#151921] w-fit">
          {(
            [
              ['squad', Users, lang === 'ar' ? 'تشكيلة الفريق (11)' : 'Squad (11)'],
              ['cup', Trophy, lang === 'ar' ? 'البطولة (دور 16)' : 'Cup (R16)'],
              ['leagues', Globe2, lang === 'ar' ? `كل الدوريات (${WORLD_LEAGUES.length})` : `World Leagues (${WORLD_LEAGUES.length})`],
              ['history', History, lang === 'ar' ? 'السجل والانتقالات' : 'History & Transfers'],
            ] as Array<[HubTab, typeof Users, string]>
          ).map(([id, Icon, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === id
                  ? 'bg-white text-emerald-700 shadow-sm dark:bg-[#232A38] dark:text-amber-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Tab: Squad 11 */}
        {activeTab === 'squad' && (
          <div className="mt-5 overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-white/10 dark:bg-[#151921]">
            <div className="grid grid-cols-1 divide-y divide-slate-100 dark:divide-white/6 sm:grid-cols-2 sm:divide-y-0">
              {squad.map((p) => (
                <div
                  key={p.id}
                  className={`flex items-center justify-between px-4 py-3 text-sm ${
                    p.isUser ? 'bg-emerald-500/10 dark:bg-emerald-500/15' : ''
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-7 font-mono text-xs font-bold tabular-nums text-slate-400">#{p.number}</span>
                    <span className="w-10 font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400">{p.position}</span>
                    <span className={`font-semibold ${p.isUser ? 'text-emerald-700 dark:text-amber-300 font-bold' : ''}`}>
                      {p.name} {p.isUser ? (lang === 'ar' ? '(أنت)' : '(YOU)') : ''}
                    </span>
                  </div>
                  <span className="font-mono text-sm font-extrabold tabular-nums">{p.rating}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab: Knockout Cup Tournament (R16 -> QF -> SF -> Final) */}
        {activeTab === 'cup' && (
          <CareerTournamentTab
            lang={lang}
            career={career}
            cup={cup}
            onStartCup={handleStartCup}
            onPlayCupMatch={() => {
              if (!cup || cup.status !== 'active') return;
              setRefereeMode(false);
              setPlayingCupMatch(true);
              setPlayingMatch(true);
            }}
            onSkipCupMatch={handleSkipCupMatch}
          />
        )}

        {/* Tab: All World Leagues */}
        {activeTab === 'leagues' && (
          <div className="mt-5 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-1.5">
                {(['all', 1, 2, 3, 4, 5] as Array<LeagueTier | 'all'>).map((tVal) => (
                  <button
                    key={String(tVal)}
                    type="button"
                    onClick={() => setBrowseTier(tVal)}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                      browseTier === tVal
                        ? 'bg-slate-900 text-white dark:bg-amber-400 dark:text-slate-950'
                        : 'bg-white text-slate-600 ring-1 ring-slate-200 dark:bg-[#151921] dark:text-slate-300 dark:ring-white/10'
                    }`}
                  >
                    {tVal === 'all' ? (lang === 'ar' ? 'الكل' : 'All Tiers') : getTierLabel(tVal, lang)}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={browseSearch}
                onChange={(e) => setBrowseSearch(e.target.value)}
                placeholder={lang === 'ar' ? 'ابحث عن دوري أو دولة...' : 'Search league or country...'}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none dark:border-white/15 dark:bg-[#151921] dark:text-white sm:w-56"
              />
            </div>

            <div className="space-y-2.5">
              {filteredLeagues.map((lg) => {
                const clubsInLg = WORLD_CLUBS.filter((c) => c.leagueId === lg.id);
                const open = expandedLeagueId === lg.id;
                return (
                  <div
                    key={lg.id}
                    className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-white/10 dark:bg-[#151921]"
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedLeagueId(open ? null : lg.id)}
                      className="flex w-full items-center justify-between px-4 py-3 text-start hover:bg-slate-50 dark:hover:bg-white/4 cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="text-lg">{lg.flag}</span>
                        <div>
                          <p className="text-sm font-bold">{lang === 'ar' ? lg.nameAr : lg.nameEn}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {lang === 'ar' ? lg.countryAr : lg.countryEn} · {getTierLabel(lg.tier, lang)}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono text-xs font-bold tabular-nums text-slate-500">
                        {clubsInLg.length} {lang === 'ar' ? 'أندية' : 'clubs'} · ~{lg.avgRating}
                      </span>
                    </button>
                    {open && (
                      <div className="grid grid-cols-1 gap-2 border-t border-slate-100 p-4 dark:border-white/6 sm:grid-cols-2 lg:grid-cols-3">
                        {clubsInLg.map((c) => (
                          <div
                            key={c.id}
                            className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs dark:bg-[#0C0F14]"
                          >
                            <div className="flex items-center gap-2 truncate">
                              <span
                                className="h-4 w-4 shrink-0 rounded-full ring-1 ring-black/15"
                                style={{ background: `linear-gradient(135deg, ${c.primaryColor} 50%, ${c.secondaryColor} 50%)` }}
                              />
                              <span className="truncate font-semibold">{lang === 'ar' ? c.nameAr : c.nameEn}</span>
                            </div>
                            <span className="font-mono font-bold tabular-nums">{c.rating}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab: History, Transfers & Trophies */}
        {activeTab === 'history' && (
          <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#151921]">
              <h3 className="font-display text-base font-bold">
                {lang === 'ar' ? 'آخر المباريات' : 'Recent Matches'}
              </h3>
              {career.history.length === 0 ? (
                <p className="mt-3 text-xs text-slate-500">{lang === 'ar' ? 'لم تلعب أي مباراة بعد.' : 'No matches played yet.'}</p>
              ) : (
                <div className="mt-3 max-h-96 divide-y divide-slate-100 overflow-y-auto dark:divide-white/6">
                  {career.history.map((m) => (
                    <div key={m.id} className="flex items-center justify-between gap-2 py-2.5 text-xs">
                      <div className="min-w-0">
                        <p className="truncate font-semibold">
                          #{m.matchNumber} · {lang === 'ar' ? m.opponentNameAr : m.opponentNameEn}{' '}
                          <span className="font-mono tabular-nums text-slate-500">
                            ({m.teamScore}-{m.oppScore})
                          </span>
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {m.isInternational ? (lang === 'ar' ? 'منتخب' : 'INT') : (lang === 'ar' ? m.clubNameAr : m.clubNameEn)} ·{' '}
                          {m.playedManually ? (lang === 'ar' ? 'لُعبت يدوياً' : 'Played') : (lang === 'ar' ? 'سكيب' : 'Sim')}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2.5 font-mono tabular-nums">
                        <span>{m.goals}G</span>
                        <span>{m.assists}A</span>
                        <span
                          className={`font-bold ${
                            m.result === 'W'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : m.result === 'L'
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-slate-500'
                          }`}
                        >
                          {m.rating}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-6">
              <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#151921]">
                <h3 className="font-display text-base font-bold">
                  {lang === 'ar' ? 'سجل الانتقالات' : 'Transfer History'}
                </h3>
                {career.transfers.length === 0 ? (
                  <p className="mt-3 text-xs text-slate-500">
                    {lang === 'ar' ? 'أول عرض انتقال يصلك بعد إكمال 25 مباراة.' : 'Your first transfer window opens after 25 matches.'}
                  </p>
                ) : (
                  <div className="mt-3 space-y-2">
                    {career.transfers.map((tr, i) => (
                      <div key={i} className="rounded-lg bg-slate-50 px-3 py-2 text-xs dark:bg-[#0C0F14]">
                        <p className="font-bold">
                          {lang === 'ar' ? `${tr.fromClubNameAr} ← ${tr.toClubNameAr}` : `${tr.fromClubNameEn} → ${tr.toClubNameEn}`}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {lang === 'ar' ? tr.leagueNameAr : tr.leagueNameEn} · #{tr.matchNumber}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#151921]">
                <h3 className="font-display text-base font-bold">
                  {lang === 'ar' ? 'البطولات والجوائز' : 'Trophies & Awards'}
                </h3>
                {career.trophies.length === 0 ? (
                  <p className="mt-3 text-xs text-slate-500">{lang === 'ar' ? 'لا توجد بطولات بعد — واصل التألق!' : 'No trophies yet — keep scoring!'}</p>
                ) : (
                  <div className="mt-3 space-y-2">
                    {career.trophies.map((tr) => (
                      <div key={tr.id} className="flex items-center justify-between rounded-lg bg-amber-500/10 px-3 py-2 text-xs">
                        <span className="font-bold text-amber-800 dark:text-amber-300">
                          🏆 {lang === 'ar' ? tr.titleAr : tr.titleEn}
                        </span>
                        <span className="font-mono text-slate-500">S{tr.seasonNumber}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
