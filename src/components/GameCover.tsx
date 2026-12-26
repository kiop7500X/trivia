import { useState } from 'react';
import { Gamepad2 } from 'lucide-react';
import type { GameDefinition } from '../types';

interface GameCoverProps {
  game: GameDefinition;
  className?: string;
  children?: React.ReactNode;
}

export function GameCover({ game, className = '', children }: GameCoverProps) {
  const [failed, setFailed] = useState(false);

  return (
    <div className={`relative overflow-hidden bg-gradient-to-br ${game.fallbackGradient} ${className}`}>
      {!failed ? (
        <img
          src={game.coverImage}
          alt={`غلاف لعبة ${game.titleAr}`}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
          loading="lazy"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-4 text-center text-slate-300">
          <Gamepad2 className="h-10 w-10 opacity-75" style={{ color: game.accentColor }} />
          <span className="font-display text-sm font-semibold">{game.titleEn}</span>
        </div>
      )}
      {children}
    </div>
  );
}
