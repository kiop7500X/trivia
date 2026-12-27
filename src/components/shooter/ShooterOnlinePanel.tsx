import { Check, Copy, Play, Swords, Users } from 'lucide-react';
import { useState } from 'react';
import type { Language } from '../../types';

export type OnlineLobbyStatus = 'idle' | 'connecting' | 'waiting' | 'ready';

interface ShooterOnlinePanelProps {
  lang: Language;
  nickname: string;
  onChangeNickname: (val: string) => void;
  lobbyStatus: OnlineLobbyStatus;
  roomCode: string | null;
  isHost: boolean;
  opponentName: string | null;
  errorMsg: string | null;
  onCreateRoom: () => void;
  onJoinRoom: (code: string) => void;
  onStartMatch: () => void;
  onLeaveRoom: () => void;
}

export function ShooterOnlinePanel({
  lang,
  nickname,
  onChangeNickname,
  lobbyStatus,
  roomCode,
  isHost,
  opponentName,
  errorMsg,
  onCreateRoom,
  onJoinRoom,
  onStartMatch,
  onLeaveRoom,
}: ShooterOnlinePanelProps) {
  const isAr = lang === 'ar';
  const [joinCode, setJoinCode] = useState('');
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!roomCode) return;
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in restricted iframe
    }
  };

  if (roomCode && (lobbyStatus === 'waiting' || lobbyStatus === 'ready')) {
    return (
      <div className="mt-4 rounded-xl border border-violet-400/40 bg-violet-950/45 p-4 text-white">
        <p className="text-xs font-bold text-violet-300">
          {isAr
            ? 'أونلاين 1v1 — بدون بوتات (أول من يصل 5 قتلات يفوز)'
            : 'Online 1v1 — Zero Bots (First to 5 Kills)'}
        </p>

        <div className="mx-auto mt-3 flex max-w-xs items-center justify-center gap-2 rounded-xl border-2 border-amber-400/60 bg-slate-950/75 px-4 py-2.5">
          <span className="font-mono text-3xl font-black tracking-[0.22em] text-amber-300" dir="ltr">
            {roomCode}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer"
            aria-label={isAr ? 'نسخ الكود' : 'Copy code'}
          >
            {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-lg border border-violet-400/30 bg-slate-950/55 px-3 py-2">
            <span className="text-slate-400">{isAr ? 'أنت: ' : 'You: '}</span>
            <span className="font-bold text-white">{nickname || (isAr ? 'لاعب 1' : 'Player 1')}</span>
          </div>
          <div
            className={`rounded-lg border px-3 py-2 ${
              opponentName
                ? 'border-emerald-400/40 bg-emerald-950/45 text-emerald-200'
                : 'border-dashed border-white/20 bg-slate-950/40 text-slate-400'
            }`}
          >
            <span className="font-bold">
              {opponentName || (isAr ? 'بانتظار صديقك...' : 'Waiting for friend...')}
            </span>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {isHost ? (
            <button
              type="button"
              disabled={!opponentName}
              onClick={onStartMatch}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-500 px-6 py-2 text-sm font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-40 cursor-pointer"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>
                {opponentName
                  ? isAr ? 'ابدأ القتال 1v1!' : 'Start 1v1 Match!'
                  : isAr ? 'بانتظار دخول صديقك بالكود...' : 'Waiting for friend to join...'}
              </span>
            </button>
          ) : (
            <p className="text-xs font-semibold text-emerald-300">
              {isAr ? 'تم دخولك! بانتظار المضيف لبدء المباراة...' : 'Joined! Waiting for host to start...'}
            </p>
          )}
          <button
            type="button"
            onClick={onLeaveRoom}
            className="min-h-[44px] rounded-xl border border-white/20 bg-white/5 px-4 py-2 text-xs font-semibold text-white hover:bg-white/15 cursor-pointer"
          >
            {isAr ? 'إلغاء الغرفة' : 'Leave Room'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-4 rounded-xl border border-violet-400/40 bg-violet-950/35 p-4 text-start text-white">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-violet-300">
          <Swords className="h-4 w-4" aria-hidden="true" />
          {isAr ? 'مواجهة 1v1 مباشرة بدون تسجيل دخول أو بوتات!' : 'Direct 1v1 — No Sign-In, No Bots!'}
        </span>
        <input
          type="text"
          maxLength={20}
          value={nickname}
          onChange={(e) => onChangeNickname(e.target.value)}
          placeholder={isAr ? 'اسمك (اختياري)...' : 'Your nickname...'}
          className="w-40 rounded-lg border border-white/20 bg-slate-950/75 px-3 py-1.5 text-xs font-semibold text-white placeholder-slate-400 focus:border-violet-400 focus:outline-none"
        />
      </div>

      {errorMsg && (
        <p className="mb-3 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-200">
          {errorMsg}
        </p>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button
          type="button"
          disabled={lobbyStatus === 'connecting'}
          onClick={onCreateRoom}
          className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-bold text-white hover:bg-violet-500 disabled:opacity-50 cursor-pointer"
        >
          <Users className="h-4 w-4" aria-hidden="true" />
          <span>{isAr ? 'إنشاء غرفة والحصول على كود' : 'Create Room & Get Code'}</span>
        </button>

        <div className="flex gap-2">
          <input
            type="text"
            maxLength={6}
            dir="ltr"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
            placeholder="ABC123"
            className="w-full rounded-xl border border-white/20 bg-slate-950/80 px-3 py-2 text-center font-mono text-base font-black tracking-[0.2em] text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
          />
          <button
            type="button"
            disabled={lobbyStatus === 'connecting' || joinCode.length !== 6}
            onClick={() => onJoinRoom(joinCode)}
            className="shrink-0 rounded-xl bg-amber-500 px-5 py-2 text-sm font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-45 cursor-pointer"
          >
            {isAr ? 'دخول' : 'Join'}
          </button>
        </div>
      </div>
    </div>
  );
}
