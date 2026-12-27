import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Timestamp,
} from 'firebase/firestore';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Crown,
  Gamepad2,
  Handshake,
  LogIn,
  LogOut,
  MousePointerClick,
  Play,
  RotateCcw,
  Swords,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { GAMES } from '../data/games';
import { QUESTIONS_EN_MAP } from '../data/questionsEn';
import { OperationType, auth, db, googleProvider, handleFirestoreError } from '../firebase';
import type { Language, TriviaQuestion } from '../types';

interface OnlineDuelViewProps {
  lang: Language;
  onBackHome: () => void;
}

type DuelGameType = 'trivia_vs' | 'trivia_coop' | 'cps';

interface DuelRoomDoc {
  roomCode: string;
  hostUid: string;
  hostName: string;
  guestUid: string | null;
  guestName: string | null;
  gameType: DuelGameType;
  gameId: string;
  questionIds: number[];
  status: 'waiting' | 'playing' | 'finished';
  hostScore: number;
  guestScore: number;
  hostProgress: number;
  guestProgress: number;
  hostReady: boolean;
  guestReady: boolean;
  hostDone: boolean;
  guestDone: boolean;
  hostCps: number;
  guestCps: number;
  winnerUid: string | null;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const QUESTION_COUNT = 7;
const QUESTION_TIME_SEC = 15;
const CPS_DURATION_SEC = 5;

function generateRoomCode(): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

function sanitizeNickname(raw: string, fallback: string): string {
  const cleaned = raw.trim().replace(/\s+/g, ' ').slice(0, 40);
  return cleaned.length > 0 ? cleaned : fallback.slice(0, 40);
}

function pickQuestionIds(gameId: string): { resolvedGameId: string; questionIds: number[] } {
  const pickedGame =
    gameId === 'random'
      ? GAMES[Math.floor(Math.random() * GAMES.length)]
      : GAMES.find((g) => g.id === gameId) ?? GAMES[0];
  const ids = pickedGame.questions.map((q) => Math.trunc(q.id));
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return {
    resolvedGameId: pickedGame.id,
    questionIds: ids.slice(0, Math.min(QUESTION_COUNT, ids.length)),
  };
}

function resolveQuestions(gameId: string, questionIds: number[], lang: Language): TriviaQuestion[] {
  const game = GAMES.find((g) => g.id === gameId) ?? GAMES[0];
  const bank = lang === 'en' ? QUESTIONS_EN_MAP[game.id] ?? game.questions : game.questions;
  const result: TriviaQuestion[] = [];
  for (const id of questionIds) {
    const found = bank.find((q) => q.id === id);
    if (found) result.push(found);
  }
  return result;
}

export function OnlineDuelView({ lang, onBackHome }: OnlineDuelViewProps) {
  const isAr = lang === 'ar';
  const BackArrow = isAr ? ArrowRight : ArrowLeft;

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [nickname, setNickname] = useState('');

  // Hub state
  const [selectedType, setSelectedType] = useState<DuelGameType>('trivia_vs');
  const [selectedGameId, setSelectedGameId] = useState<string>('random');
  const [joinInput, setJoinInput] = useState('');
  const [lobbyError, setLobbyError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Active room state
  const [activeRoomCode, setActiveRoomCode] = useState<string | null>(null);
  const [room, setRoom] = useState<DuelRoomDoc | null>(null);
  const [copied, setCopied] = useState(false);

  // Trivia match local state
  const [qIndex, setQIndex] = useState(0);
  const [qTimeLeft, setQTimeLeft] = useState(QUESTION_TIME_SEC);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [localScore, setLocalScore] = useState(0);
  const [localDone, setLocalDone] = useState(false);

  // CPS duel local state
  const [cpsPhase, setCpsPhase] = useState<'WAIT' | 'COUNTDOWN' | 'RUNNING' | 'DONE'>('WAIT');
  const [cpsCountdown, setCpsCountdown] = useState(3);
  const [cpsClicks, setCpsClicks] = useState(0);
  const [cpsTimeLeft, setCpsTimeLeft] = useState(CPS_DURATION_SEC);
  const [cpsResult, setCpsResult] = useState(0);
  const cpsClicksRef = useRef(0);
  const cpsTimerRef = useRef<number>(0);

  const hasSeededNameRef = useRef(false);
  const roomRef = useRef<DuelRoomDoc | null>(null);
  roomRef.current = room;

  // Listen to auth changes (subscribe once)
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
      if (u?.displayName && !hasSeededNameRef.current) {
        hasSeededNameRef.current = true;
        setNickname(u.displayName.split(' ')[0].slice(0, 24));
      }
      if (!u) {
        hasSeededNameRef.current = false;
      }
    });
    return unsub;
  }, []);

  // Reset local match state whenever room resets to waiting/playing
  const prevStatusRef = useRef<string | null>(null);
  useEffect(() => {
    if (!room) {
      prevStatusRef.current = null;
      return;
    }
    const prev = prevStatusRef.current;
    prevStatusRef.current = room.status;
    if (room.status === 'waiting' && prev === 'finished') {
      setQIndex(0);
      setQTimeLeft(QUESTION_TIME_SEC);
      setSelectedOpt(null);
      setLocalScore(0);
      setLocalDone(false);
      setCpsPhase('WAIT');
      setCpsClicks(0);
      cpsClicksRef.current = 0;
      setCpsTimeLeft(CPS_DURATION_SEC);
      setCpsResult(0);
    }
    if (room.status === 'playing' && prev !== 'playing') {
      setQIndex(0);
      setQTimeLeft(QUESTION_TIME_SEC);
      setSelectedOpt(null);
      setLocalScore(0);
      setLocalDone(false);
      if (room.gameType === 'cps') {
        setCpsPhase('COUNTDOWN');
        setCpsCountdown(3);
        setCpsClicks(0);
        cpsClicksRef.current = 0;
        setCpsTimeLeft(CPS_DURATION_SEC);
        setCpsResult(0);
      }
    }
  }, [room]);

  // Subscribe to active room document
  useEffect(() => {
    if (!authReady || !user || !activeRoomCode) return;
    const roomPath = `duel_rooms/${activeRoomCode}`;
    const roomRef = doc(db, 'duel_rooms', activeRoomCode);
    const unsub = onSnapshot(
      roomRef,
      (snap) => {
        if (!snap.exists()) {
          setRoom(null);
          setActiveRoomCode(null);
          setLobbyError(isAr ? 'تم إغلاق الغرفة من قِبل المضيف.' : 'The host closed this room.');
          return;
        }
        setRoom(snap.data() as DuelRoomDoc);
      },
      (err) => {
        setActiveRoomCode(null);
        setRoom(null);
        handleFirestoreError(err, OperationType.GET, roomPath);
      }
    );
    return unsub;
  }, [activeRoomCode, authReady, isAr, user]);

  const isHost = Boolean(user && room && room.hostUid === user.uid);
  const questions = useMemo(() => {
    if (!room || room.gameType === 'cps') return [];
    return resolveQuestions(room.gameId, room.questionIds, lang);
  }, [lang, room]);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : isAr
            ? 'تعذّر تسجيل الدخول. حاول مجدداً.'
            : 'Sign-in failed. Please try again.'
      );
    }
  };

  const handleSignOut = async () => {
    setActiveRoomCode(null);
    setRoom(null);
    await signOut(auth);
  };

  const handleCreateRoom = async () => {
    if (!user || busy) return;
    setBusy(true);
    setLobbyError(null);
    try {
      const code = generateRoomCode();
      const { resolvedGameId, questionIds } =
        selectedType === 'cps'
          ? { resolvedGameId: 'cps', questionIds: [] }
          : pickQuestionIds(selectedGameId);
      const safeName = sanitizeNickname(nickname, user.displayName || (isAr ? 'لاعب 1' : 'Host'));
      const roomRef = doc(db, 'duel_rooms', code);

      await setDoc(roomRef, {
        roomCode: code,
        hostUid: user.uid,
        hostName: safeName,
        guestUid: null,
        guestName: null,
        gameType: selectedType,
        gameId: resolvedGameId,
        questionIds,
        status: 'waiting',
        hostScore: 0,
        guestScore: 0,
        hostProgress: 0,
        guestProgress: 0,
        hostReady: false,
        guestReady: false,
        hostDone: false,
        guestDone: false,
        hostCps: 0,
        guestCps: 0,
        winnerUid: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setActiveRoomCode(code);
    } catch (err) {
      setLobbyError(isAr ? 'تعذّر إنشاء الغرفة. حاول مرة أخرى.' : 'Failed to create room.');
      handleFirestoreError(err, OperationType.CREATE, 'duel_rooms');
    } finally {
      setBusy(false);
    }
  };

  const handleJoinRoom = async () => {
    if (!user || busy) return;
    const clean = joinInput.trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(clean)) {
      setLobbyError(
        isAr ? 'أدخل كود غرفة صحيح مكون من 6 أحرف/أرقام.' : 'Enter a valid 6-character room code.'
      );
      return;
    }
    setBusy(true);
    setLobbyError(null);
    try {
      const roomRef = doc(db, 'duel_rooms', clean);
      const snap = await getDoc(roomRef);
      if (!snap.exists()) {
        setLobbyError(isAr ? 'لم يتم العثور على غرفة بهذا الكود.' : 'No room found with this code.');
        setBusy(false);
        return;
      }
      const data = snap.data() as DuelRoomDoc;
      if (data.hostUid === user.uid || data.guestUid === user.uid) {
        setActiveRoomCode(clean);
        setBusy(false);
        return;
      }
      if (data.status !== 'waiting' || data.guestUid !== null) {
        setLobbyError(isAr ? 'هذه الغرفة ممتلئة أو بدأت بالفعل.' : 'This room is full or already started.');
        setBusy(false);
        return;
      }
      const safeName = sanitizeNickname(nickname, user.displayName || (isAr ? 'لاعب 2' : 'Guest'));
      await updateDoc(roomRef, {
        guestUid: user.uid,
        guestName: safeName,
        updatedAt: serverTimestamp(),
      });
      setActiveRoomCode(clean);
    } catch (err) {
      setLobbyError(isAr ? 'تعذّر الانضمام للغرفة.' : 'Failed to join room.');
      handleFirestoreError(err, OperationType.UPDATE, `duel_rooms/${clean}`);
    } finally {
      setBusy(false);
    }
  };

  const handleCopyCode = async () => {
    if (!room) return;
    try {
      await navigator.clipboard.writeText(room.roomCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures inside restricted iframes
    }
  };

  const handleStartMatch = async () => {
    if (!room || !isHost || !room.guestUid) return;
    try {
      await updateDoc(doc(db, 'duel_rooms', room.roomCode), {
        status: 'playing',
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `duel_rooms/${room.roomCode}`);
    }
  };

  const handleLeaveRoom = async () => {
    if (room && isHost && room.status === 'waiting') {
      try {
        await deleteDoc(doc(db, 'duel_rooms', room.roomCode));
      } catch {
        // Ignore cleanup failure
      }
    }
    setActiveRoomCode(null);
    setRoom(null);
    setLocalDone(false);
    setCpsPhase('WAIT');
  };

  const computeWinnerUid = useCallback(
    (r: DuelRoomDoc, hScore: number, gScore: number, hCps: number, gCps: number): string => {
      if (r.gameType === 'trivia_coop') {
        const combined = hScore + gScore;
        const maxPossible = r.questionIds.length * 2 * 100;
        return combined >= Math.round(maxPossible * 0.6) ? 'coop_win' : 'coop_fail';
      }
      if (r.gameType === 'cps') {
        if (hCps === gCps) return 'draw';
        return hCps > gCps ? r.hostUid : r.guestUid ?? r.hostUid;
      }
      if (hScore === gScore) return 'draw';
      return hScore > gScore ? r.hostUid : r.guestUid ?? r.hostUid;
    },
    []
  );

  // Submit trivia answer (single write per answered question)
  const submitTriviaAnswer = useCallback(
    async (optIndex: number | null) => {
      if (!room || !user || selectedOpt !== null || localDone) return;
      const q = questions[qIndex];
      if (!q) return;

      const isCorrect = optIndex !== null && optIndex === q.correctIndex;
      const speedBonus = isCorrect ? Math.min(30, qTimeLeft * 2) : 0;
      const nextScore = Math.min(1000, localScore + (isCorrect ? 100 + speedBonus : 0));
      const nextProgress = Math.min(10, qIndex + 1);
      const isFinishedMine = nextProgress >= questions.length;

      setSelectedOpt(optIndex ?? -1);
      setLocalScore(nextScore);

      const otherDone = isHost ? room.guestDone : room.hostDone;
      const updates: Record<string, unknown> = isHost
        ? {
            hostScore: nextScore,
            hostProgress: nextProgress,
            hostDone: isFinishedMine,
            updatedAt: serverTimestamp(),
          }
        : {
            guestScore: nextScore,
            guestProgress: nextProgress,
            guestDone: isFinishedMine,
            updatedAt: serverTimestamp(),
          };

      if (isFinishedMine && otherDone) {
        const hS = isHost ? nextScore : room.hostScore;
        const gS = isHost ? room.guestScore : nextScore;
        updates.status = 'finished';
        updates.winnerUid = computeWinnerUid(room, hS, gS, room.hostCps, room.guestCps);
      }

      try {
        await updateDoc(doc(db, 'duel_rooms', room.roomCode), updates);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `duel_rooms/${room.roomCode}`);
      }

      window.setTimeout(() => {
        if (isFinishedMine) {
          setLocalDone(true);
        } else {
          setQIndex((i) => i + 1);
          setSelectedOpt(null);
          setQTimeLeft(QUESTION_TIME_SEC);
        }
      }, 650);
    },
    [computeWinnerUid, isHost, localDone, localScore, qIndex, qTimeLeft, questions, room, selectedOpt, user]
  );

  // Trivia question countdown
  useEffect(() => {
    if (!room || room.status !== 'playing' || room.gameType === 'cps' || localDone || selectedOpt !== null) {
      return;
    }
    const id = window.setInterval(() => {
      setQTimeLeft((t) => {
        if (t <= 1) {
          void submitTriviaAnswer(null);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [localDone, room, selectedOpt, submitTriviaAnswer]);

  // CPS Duel countdown & sprint timer (read live room via ref so opponent updates never reset timer)
  const roomStatus = room?.status ?? null;
  const roomGameType = room?.gameType ?? null;
  const roomCode = room?.roomCode ?? null;
  useEffect(() => {
    if (roomStatus !== 'playing' || roomGameType !== 'cps' || !roomCode) return;
    if (cpsPhase === 'COUNTDOWN') {
      const id = window.setInterval(() => {
        setCpsCountdown((c) => {
          if (c <= 1) {
            setCpsPhase('RUNNING');
            setCpsTimeLeft(CPS_DURATION_SEC);
            return 0;
          }
          return c - 1;
        });
      }, 1000);
      return () => window.clearInterval(id);
    }
    if (cpsPhase === 'RUNNING') {
      const start = performance.now();
      const endMs = CPS_DURATION_SEC * 1000;
      const tick = () => {
        const elapsed = performance.now() - start;
        const left = Math.max(0, (endMs - elapsed) / 1000);
        setCpsTimeLeft(left);
        if (elapsed >= endMs) {
          const finalCps = Math.min(50, Number((cpsClicksRef.current / CPS_DURATION_SEC).toFixed(2)));
          setCpsResult(finalCps);
          setCpsPhase('DONE');
          const latestRoom = roomRef.current;
          if (user && latestRoom) {
            const amHost = latestRoom.hostUid === user.uid;
            const otherDone = amHost ? latestRoom.guestDone : latestRoom.hostDone;
            const updates: Record<string, unknown> = amHost
              ? {
                  hostCps: finalCps,
                  hostScore: Math.min(1000, cpsClicksRef.current),
                  hostDone: true,
                  updatedAt: serverTimestamp(),
                }
              : {
                  guestCps: finalCps,
                  guestScore: Math.min(1000, cpsClicksRef.current),
                  guestDone: true,
                  updatedAt: serverTimestamp(),
                };
            if (otherDone) {
              const hC = amHost ? finalCps : latestRoom.hostCps;
              const gC = amHost ? latestRoom.guestCps : finalCps;
              updates.status = 'finished';
              updates.winnerUid = computeWinnerUid(latestRoom, latestRoom.hostScore, latestRoom.guestScore, hC, gC);
            }
            updateDoc(doc(db, 'duel_rooms', latestRoom.roomCode), updates).catch((err) => {
              handleFirestoreError(err, OperationType.UPDATE, `duel_rooms/${latestRoom.roomCode}`);
            });
          }
          return;
        }
        cpsTimerRef.current = requestAnimationFrame(tick);
      };
      cpsTimerRef.current = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(cpsTimerRef.current);
    }
  }, [computeWinnerUid, cpsPhase, roomCode, roomGameType, roomStatus, user]);

  const handleRematch = async () => {
    if (!room || !isHost) return;
    const { resolvedGameId, questionIds } =
      room.gameType === 'cps'
        ? { resolvedGameId: 'cps', questionIds: [] }
        : pickQuestionIds(room.gameId);
    try {
      await updateDoc(doc(db, 'duel_rooms', room.roomCode), {
        gameType: room.gameType,
        gameId: resolvedGameId,
        questionIds,
        status: 'waiting',
        hostScore: 0,
        guestScore: 0,
        hostProgress: 0,
        guestProgress: 0,
        hostReady: false,
        guestReady: false,
        hostDone: false,
        guestDone: false,
        hostCps: 0,
        guestCps: 0,
        winnerUid: null,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `duel_rooms/${room.roomCode}`);
    }
  };

  const currentQuestion = questions[qIndex];
  const gameTitle = (id: string) => {
    const g = GAMES.find((x) => x.id === id);
    if (!g) return isAr ? 'عشوائي' : 'Random';
    return isAr ? g.titleAr : g.titleEn;
  };

  const typeLabel = (t: DuelGameType) =>
    t === 'trivia_vs'
      ? isAr ? 'ضد بعض — تحدي الأسئلة (1v1)' : '1v1 Trivia Duel'
      : t === 'trivia_coop'
        ? isAr ? 'مع بعض — تعاون الأسئلة (Co-op)' : 'Co-op Trivia Team'
        : isAr ? 'ضد بعض — سباق سرعة CPS' : '1v1 CPS Speed Race';

  return (
    <main className="mx-auto max-w-4xl px-4 pb-20 pt-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={room ? handleLeaveRoom : onBackHome}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-white/6 dark:text-slate-200 cursor-pointer"
        >
          <BackArrow className="h-4 w-4" aria-hidden="true" />
          <span>{room ? (isAr ? 'مغادرة الغرفة' : 'Leave Room') : isAr ? 'العودة للرئيسية' : 'Back Home'}</span>
        </button>

        {user && (
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-white/10 dark:bg-white/6">
            <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
            <span className="font-bold text-slate-800 dark:text-slate-100">
              {sanitizeNickname(nickname, user.displayName || 'Player')}
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              className="ms-1 inline-flex items-center gap-1 text-slate-500 hover:text-rose-500 cursor-pointer"
              title={isAr ? 'تسجيل خروج' : 'Sign out'}
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {/* Sign-In Gate */}
      {!authReady ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center dark:border-white/10 dark:bg-[#151921]">
          <p className="text-sm text-slate-500">{isAr ? 'جاري التحقق من الاتصال...' : 'Connecting...'}</p>
        </div>
      ) : !user ? (
        <div className="overflow-hidden rounded-3xl border border-violet-500/30 bg-white shadow-sm dark:border-violet-400/25 dark:bg-[#151921]">
          <div className="bg-gradient-to-br from-violet-700 via-indigo-800 to-slate-950 p-8 text-center text-white">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-white/12">
              <Swords className="h-9 w-9 text-amber-300" aria-hidden="true" />
            </div>
            <h1 className="font-display mt-4 text-3xl font-black">
              {isAr ? 'الدويل الأونلاين (تحدي بالكود)' : 'Online Duel (Room Code)'}
            </h1>
            <p className="mx-auto mt-2 max-w-lg text-sm text-white/80">
              {isAr
                ? 'سجّل دخولك بحساب Google لإنشاء غرفة وكود خاص تشاركه مع صديقك وتلعبون ضد بعض أو مع بعض مباشرة أونلاين!'
                : 'Sign in with Google to create a 6-character room code and play live against or with a friend!'}
            </p>
            <button
              type="button"
              onClick={handleSignIn}
              className="mt-6 inline-flex min-h-[50px] items-center gap-2 rounded-xl bg-amber-400 px-8 py-3 text-base font-bold text-slate-950 hover:bg-amber-300 cursor-pointer"
            >
              <LogIn className="h-5 w-5" aria-hidden="true" />
              <span>{isAr ? 'تسجيل الدخول عبر Google' : 'Sign in with Google'}</span>
            </button>
            {authError && (
              <p className="mt-3 text-xs text-rose-300">{authError}</p>
            )}
          </div>
        </div>
      ) : !room ? (
        /* Create / Join Hub */
        <div className="space-y-6">
          <div className="rounded-3xl bg-gradient-to-br from-violet-700 via-indigo-900 to-slate-950 p-7 text-white shadow-lg">
            <h1 className="font-display flex items-center gap-2.5 text-3xl font-black">
              <Swords className="h-8 w-8 text-amber-300" aria-hidden="true" />
              <span>{isAr ? 'الدويل الأونلاين (1v1 / تعاون)' : 'Online Duel (1v1 / Co-op)'}</span>
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-white/80">
              {isAr
                ? 'أنشئ غرفة لتحصل على كود من 6 حروف وأرسله لصديقك، أو أدخل كود صديقك لتبدأوا اللعب فوراً!'
                : 'Create a room to get a 6-character code for your friend, or enter their code to jump straight in!'}
            </p>

            <div className="mt-5 max-w-sm">
              <label className="mb-1 block text-xs font-semibold text-white/75">
                {isAr ? 'اسمك الظاهر في التحدي:' : 'Your Nickname:'}
              </label>
              <input
                type="text"
                maxLength={24}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder={isAr ? 'اكتب لقبك...' : 'Enter nickname...'}
                className="w-full rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-bold text-white placeholder-white/50 focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>

          {lobbyError && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/12 px-4 py-3 text-sm font-semibold text-rose-600 dark:text-rose-300">
              {lobbyError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* CREATE ROOM */}
            <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#151921]">
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                {isAr ? 'إنشاء غرفة جديدة' : 'Create a Room'}
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {isAr ? 'اختر نوع التحدي وسيعطيك الموقع كوداً ترسله لصديقك.' : 'Pick a mode and share the generated code.'}
              </p>

              <div className="mt-4 space-y-2">
                {(
                  [
                    { id: 'trivia_vs', Icon: Swords, labelAr: 'ضد بعض — تحدي الأسئلة (1v1)', labelEn: '1v1 Trivia Duel' },
                    { id: 'trivia_coop', Icon: Handshake, labelAr: 'مع بعض — تعاون الأسئلة (Co-op)', labelEn: 'Co-op Trivia Team' },
                    { id: 'cps', Icon: MousePointerClick, labelAr: 'ضد بعض — سباق سرعة CPS (5ث)', labelEn: '1v1 CPS Race (5s)' },
                  ] as const
                ).map(({ id, Icon, labelAr, labelEn }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSelectedType(id)}
                    className={`flex w-full items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm font-bold transition-colors cursor-pointer ${
                      selectedType === id
                        ? 'border-violet-500 bg-violet-500/12 text-violet-700 dark:text-violet-300'
                        : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-200'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{isAr ? labelAr : labelEn}</span>
                  </button>
                ))}
              </div>

              {selectedType !== 'cps' && (
                <div className="mt-4">
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <Gamepad2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isAr ? 'اختر اللعبة:' : 'Choose Game:'}</span>
                  </label>
                  <select
                    value={selectedGameId}
                    onChange={(e) => setSelectedGameId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-violet-500 focus:outline-none dark:border-white/12 dark:bg-slate-950/70 dark:text-white"
                  >
                    <option value="random">{isAr ? 'عشوائي من كل الألعاب' : 'Random Game'}</option>
                    {GAMES.map((g) => (
                      <option key={g.id} value={g.id}>
                        {isAr ? g.titleAr : g.titleEn}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <button
                type="button"
                disabled={busy}
                onClick={handleCreateRoom}
                className="mt-6 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-violet-500 disabled:opacity-50 cursor-pointer"
              >
                <Zap className="h-4 w-4" aria-hidden="true" />
                <span>{isAr ? 'إنشاء الغرفة والحصول على الكود' : 'Create Room & Get Code'}</span>
              </button>
            </section>

            {/* JOIN ROOM */}
            <section className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#151921]">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  {isAr ? 'انضمام بكود صديقك' : 'Join with Friend’s Code'}
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {isAr ? 'أدخل الكود المكون من 6 أحرف وأرقام للدخول مباشرة.' : 'Enter the 6-character room code to join instantly.'}
                </p>

                <input
                  type="text"
                  maxLength={6}
                  dir="ltr"
                  value={joinInput}
                  onChange={(e) => setJoinInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                  placeholder="ABC123"
                  className="mt-6 w-full rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-center font-mono text-3xl font-black tracking-[0.28em] text-slate-900 focus:border-amber-500 focus:outline-none dark:border-white/20 dark:bg-slate-950/70 dark:text-white"
                />
              </div>

              <button
                type="button"
                disabled={busy || joinInput.length !== 6}
                onClick={handleJoinRoom}
                className="mt-6 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400 disabled:opacity-45 cursor-pointer"
              >
                <Users className="h-4 w-4" aria-hidden="true" />
                <span>{isAr ? 'دخول التحدي الآن' : 'Join Duel Now'}</span>
              </button>
            </section>
          </div>
        </div>
      ) : room.status === 'waiting' ? (
        /* WAITING LOBBY */
        <div className="rounded-3xl border border-violet-500/30 bg-white p-7 text-center shadow-sm dark:border-violet-400/20 dark:bg-[#151921]">
          <p className="text-xs font-bold text-violet-600 dark:text-violet-400">
            {typeLabel(room.gameType)}
            {room.gameType !== 'cps' ? ` · ${gameTitle(room.gameId)}` : ''}
          </p>
          <h2 className="font-display mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {isAr ? 'أرسل هذا الكود لصديقك!' : 'Share this code with your friend!'}
          </h2>

          <div className="mx-auto mt-4 flex max-w-sm items-center justify-center gap-3 rounded-2xl border-2 border-amber-500/50 bg-amber-500/10 px-5 py-4">
            <span className="font-mono text-4xl font-black tracking-[0.22em] text-slate-900 dark:text-white" dir="ltr">
              {room.roomCode}
            </span>
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-slate-950 hover:bg-amber-400 cursor-pointer"
              aria-label={isAr ? 'نسخ الكود' : 'Copy code'}
            >
              {copied ? <Check className="h-5 w-5" aria-hidden="true" /> : <Copy className="h-5 w-5" aria-hidden="true" />}
            </button>
          </div>

          <div className="mx-auto mt-7 grid max-w-xl grid-cols-2 gap-4">
            <div className="rounded-2xl border border-violet-500/30 bg-violet-500/10 p-4">
              <Crown className="mx-auto h-6 w-6 text-amber-500" aria-hidden="true" />
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{isAr ? 'المضيف' : 'Host'}</p>
              <p className="font-display mt-0.5 text-lg font-bold text-slate-900 dark:text-white">{room.hostName}</p>
            </div>
            <div
              className={`rounded-2xl border p-4 ${
                room.guestUid
                  ? 'border-emerald-500/40 bg-emerald-500/10'
                  : 'border-dashed border-slate-300 bg-slate-50 dark:border-white/15 dark:bg-white/4'
              }`}
            >
              <Users className={`mx-auto h-6 w-6 ${room.guestUid ? 'text-emerald-500' : 'text-slate-400'}`} aria-hidden="true" />
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{isAr ? 'الضيف' : 'Challenger'}</p>
              <p className="font-display mt-0.5 text-lg font-bold text-slate-900 dark:text-white">
                {room.guestName || (isAr ? 'بانتظار الدخول...' : 'Waiting...')}
              </p>
            </div>
          </div>

          {isHost ? (
            <button
              type="button"
              disabled={!room.guestUid}
              onClick={handleStartMatch}
              className="mt-7 inline-flex min-h-[52px] items-center gap-2 rounded-xl bg-emerald-600 px-10 py-3 text-base font-bold text-white hover:bg-emerald-500 disabled:opacity-45 cursor-pointer"
            >
              <Play className="h-5 w-5" aria-hidden="true" />
              <span>
                {room.guestUid
                  ? isAr
                    ? 'ابدأ التحدي الآن!'
                    : 'Start Match Now!'
                  : isAr
                    ? 'بانتظار انضمام صديقك...'
                    : 'Waiting for opponent...'}
              </span>
            </button>
          ) : (
            <p className="mt-7 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
              {isAr ? 'تم دخولك! بانتظار المضيف لبدء التحدي...' : 'Joined! Waiting for host to start...'}
            </p>
          )}
        </div>
      ) : room.status === 'playing' ? (
        /* ACTIVE MATCH */
        <div className="space-y-5">
          {/* Live Scoreboard */}
          <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#151921]">
            <div className="rounded-xl bg-violet-500/10 p-3 text-center">
              <p className="text-xs font-bold text-violet-700 dark:text-violet-300">{room.hostName}</p>
              <p className="font-mono text-2xl font-black text-slate-900 dark:text-white" dir="ltr">
                {room.gameType === 'cps' ? (room.hostDone ? `${room.hostCps} CPS` : '...') : room.hostScore}
              </p>
              {room.gameType !== 'cps' && (
                <p className="font-mono text-[11px] text-slate-500" dir="ltr">
                  {room.hostProgress}/{questions.length}
                </p>
              )}
            </div>
            <div className="rounded-xl bg-amber-500/10 p-3 text-center">
              <p className="text-xs font-bold text-amber-700 dark:text-amber-300">{room.guestName || 'Guest'}</p>
              <p className="font-mono text-2xl font-black text-slate-900 dark:text-white" dir="ltr">
                {room.gameType === 'cps' ? (room.guestDone ? `${room.guestCps} CPS` : '...') : room.guestScore}
              </p>
              {room.gameType !== 'cps' && (
                <p className="font-mono text-[11px] text-slate-500" dir="ltr">
                  {room.guestProgress}/{questions.length}
                </p>
              )}
            </div>
          </div>

          {room.gameType === 'cps' ? (
            <div className="rounded-3xl border border-amber-500/35 bg-white p-8 text-center dark:bg-[#151921]">
              {cpsPhase === 'COUNTDOWN' ? (
                <>
                  <p className="text-sm font-bold text-amber-500">{isAr ? 'استعد للسباق!' : 'Get Ready!'}</p>
                  <p className="mt-2 font-mono text-7xl font-black text-slate-900 dark:text-white">{cpsCountdown}</p>
                </>
              ) : cpsPhase === 'RUNNING' ? (
                <button
                  type="button"
                  onPointerDown={() => {
                    cpsClicksRef.current += 1;
                    setCpsClicks(cpsClicksRef.current);
                  }}
                  className="flex h-72 w-full flex-col items-center justify-center rounded-2xl border-2 border-amber-500 bg-amber-500/15 active:scale-[0.99] cursor-pointer select-none touch-manipulation"
                >
                  <MousePointerClick className="h-12 w-12 text-amber-500" aria-hidden="true" />
                  <p className="mt-3 font-mono text-5xl font-black text-slate-900 dark:text-white">{cpsClicks}</p>
                  <p className="mt-2 font-mono text-lg font-bold text-amber-600 dark:text-amber-300" dir="ltr">
                    {cpsTimeLeft.toFixed(1)}s
                  </p>
                </button>
              ) : (
                <>
                  <p className="font-mono text-5xl font-black text-amber-500" dir="ltr">
                    {cpsResult} CPS
                  </p>
                  <p className="mt-3 text-sm font-semibold text-slate-500 dark:text-slate-300">
                    {isAr ? 'بانتظار انتهاء خصمك لحساب الفائز...' : 'Waiting for opponent to finish...'}
                  </p>
                </>
              )}
            </div>
          ) : localDone ? (
            <div className="rounded-3xl border border-emerald-500/30 bg-white p-10 text-center dark:bg-[#151921]">
              <Trophy className="mx-auto h-12 w-12 text-amber-500" aria-hidden="true" />
              <h3 className="font-display mt-3 text-2xl font-bold text-slate-900 dark:text-white">
                {isAr ? 'أحسنت! أنهيت أسئلتك' : 'Nice! You finished all questions'}
              </h3>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                {isAr ? 'بانتظار صديقك لإظهار النتيجة النهائية...' : 'Waiting for your friend to finish...'}
              </p>
            </div>
          ) : currentQuestion ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#151921]">
              <div className="mb-4 flex items-center justify-between text-xs font-bold">
                <span className="text-violet-600 dark:text-violet-400">
                  {isAr ? `السؤال ${qIndex + 1} من ${questions.length}` : `Question ${qIndex + 1} / ${questions.length}`}
                </span>
                <span className={`font-mono text-sm ${qTimeLeft <= 5 ? 'text-rose-500' : 'text-amber-500'}`} dir="ltr">
                  {qTimeLeft}s
                </span>
              </div>

              <h3 className="font-display text-xl font-bold leading-snug text-slate-900 dark:text-white sm:text-2xl">
                {currentQuestion.question}
              </h3>

              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {currentQuestion.options.map((opt, idx) => {
                  const answered = selectedOpt !== null;
                  const isCorrect = idx === currentQuestion.correctIndex;
                  const isPicked = selectedOpt === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={answered}
                      onClick={() => void submitTriviaAnswer(idx)}
                      className={`min-h-[54px] rounded-xl border px-4 py-3 text-start text-sm font-bold transition-all cursor-pointer ${
                        !answered
                          ? 'border-slate-200 bg-slate-50 text-slate-900 hover:border-violet-500 dark:border-white/10 dark:bg-white/5 dark:text-white'
                          : isCorrect
                            ? 'border-emerald-500 bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                            : isPicked
                              ? 'border-rose-500 bg-rose-500/20 text-rose-700 dark:text-rose-300'
                              : 'border-slate-200 bg-slate-50 opacity-50 dark:border-white/10 dark:bg-white/5'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      ) : (
        /* FINISHED RESULTS */
        <div className="rounded-3xl bg-gradient-to-br from-violet-700 via-indigo-900 to-slate-950 p-8 text-center text-white shadow-xl">
          <Trophy className="mx-auto h-14 w-14 text-amber-300" aria-hidden="true" />
          <h2 className="font-display mt-3 text-3xl font-black sm:text-4xl">
            {room.winnerUid === 'coop_win'
              ? isAr ? 'فزتم معاً بالتعاون!' : 'Co-op Victory!'
              : room.winnerUid === 'coop_fail'
                ? isAr ? 'حظاً أوفر في الجولة القادمة!' : 'Close Team Effort!'
                : room.winnerUid === 'draw'
                  ? isAr ? 'تعادل!' : 'It’s a Draw!'
                  : room.winnerUid === user.uid
                    ? isAr ? 'فزت بالتحدي!' : 'You Won!'
                    : isAr ? 'فاز صديقك!' : 'Your Opponent Won!'}
          </h2>

          <div className="mx-auto mt-6 grid max-w-lg grid-cols-2 gap-4">
            <div className={`rounded-2xl border p-4 ${room.winnerUid === room.hostUid ? 'border-amber-400 bg-amber-400/15' : 'border-white/15 bg-black/25'}`}>
              <p className="text-xs text-white/70">{room.hostName}</p>
              <p className="mt-1 font-mono text-3xl font-black" dir="ltr">
                {room.gameType === 'cps' ? `${room.hostCps} CPS` : room.hostScore}
              </p>
            </div>
            <div className={`rounded-2xl border p-4 ${room.winnerUid === room.guestUid ? 'border-amber-400 bg-amber-400/15' : 'border-white/15 bg-black/25'}`}>
              <p className="text-xs text-white/70">{room.guestName}</p>
              <p className="mt-1 font-mono text-3xl font-black" dir="ltr">
                {room.gameType === 'cps' ? `${room.guestCps} CPS` : room.guestScore}
              </p>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            {isHost && (
              <button
                type="button"
                onClick={handleRematch}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-amber-400 px-7 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>{isAr ? 'جولة جديدة بنفس الكود' : 'Rematch Same Room'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleLeaveRoom}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-2.5 text-sm font-bold text-white hover:bg-white/20 cursor-pointer"
            >
              <span>{isAr ? 'العودة لقائمة الغرف' : 'Back to Lobby'}</span>
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
