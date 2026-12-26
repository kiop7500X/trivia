import type { KrillionRarity } from '../data/krillion';

interface KrillionCharacterDrillProps {
  gameId: string;
  isDrilling: boolean;
  isTimeout: boolean;
  lastEarned: number;
  lastRarity: KrillionRarity | null;
  size?: 'sm' | 'md' | 'lg';
}

const SPARK_COLORS: Record<KrillionRarity, string> = {
  common: '#cbd5e1',
  uncommon: '#34d399',
  rare: '#38bdf8',
  epic: '#c084fc',
  legendary: '#facc15',
};

function MascotHead({ gameId }: { gameId: string }) {
  switch (gameId) {
    case 'geometry-dash':
      return (
        <g>
          {/* Neon Cube Icon */}
          <rect x="20" y="14" width="40" height="40" rx="5" fill="#22d3ee" stroke="#083344" strokeWidth="3" />
          <rect x="25" y="19" width="30" height="30" rx="3" fill="#06b6d4" stroke="#a5f3fc" strokeWidth="1.5" />
          <rect x="28" y="25" width="9" height="9" rx="1.5" fill="#facc15" stroke="#083344" strokeWidth="2" />
          <rect x="43" y="25" width="9" height="9" rx="1.5" fill="#facc15" stroke="#083344" strokeWidth="2" />
          <rect x="29" y="39" width="22" height="6" rx="2" fill="#facc15" stroke="#083344" strokeWidth="2" />
        </g>
      );

    case 'minecraft':
      return (
        <g>
          {/* Blocky Steve Head */}
          <rect x="20" y="14" width="40" height="40" rx="2" fill="#d99a6c" stroke="#451a03" strokeWidth="2.5" />
          <path d="M20 14 H60 V27 H54 V22 H26 V27 H20 Z" fill="#4b2e19" />
          <rect x="26" y="30" width="9" height="5" fill="#ffffff" />
          <rect x="30" y="30" width="5" height="5" fill="#312e81" />
          <rect x="45" y="30" width="9" height="5" fill="#ffffff" />
          <rect x="45" y="30" width="5" height="5" fill="#312e81" />
          <rect x="36" y="36" width="8" height="4" fill="#9a6441" />
          <path d="M32 45 H48 V48 H32 Z" fill="#5c3317" />
        </g>
      );

    case 'super-bear':
      return (
        <g>
          {/* Cute Baaren Bear Face */}
          <circle cx="23" cy="18" r="9" fill="#92400e" stroke="#451a03" strokeWidth="2.5" />
          <circle cx="23" cy="18" r="4.5" fill="#f5c69c" />
          <circle cx="57" cy="18" r="9" fill="#92400e" stroke="#451a03" strokeWidth="2.5" />
          <circle cx="57" cy="18" r="4.5" fill="#f5c69c" />
          <circle cx="40" cy="34" r="21" fill="#b45309" stroke="#451a03" strokeWidth="2.5" />
          <ellipse cx="40" cy="41" rx="10" ry="7.5" fill="#fde6c4" />
          <circle cx="32" cy="30" r="3.2" fill="#1c1917" />
          <circle cx="31" cy="29" r="1" fill="#ffffff" />
          <circle cx="48" cy="30" r="3.2" fill="#1c1917" />
          <circle cx="47" cy="29" r="1" fill="#ffffff" />
          <ellipse cx="40" cy="38.5" rx="4" ry="2.8" fill="#1c1917" />
          <path d="M35 43 Q40 47 45 43" fill="none" stroke="#451a03" strokeWidth="2" strokeLinecap="round" />
        </g>
      );

    case 'fortnite':
      return (
        <g>
          {/* Peely Banana Mascot */}
          <path d="M33 9 Q40 5 46 10 Q56 26 54 52 H26 Q24 26 33 9 Z" fill="#facc15" stroke="#713f12" strokeWidth="2.5" />
          <rect x="35" y="7" width="8" height="5" rx="1.5" fill="#78350f" />
          <circle cx="34" cy="30" r="3.5" fill="#1c1917" />
          <circle cx="33" cy="29" r="1.2" fill="#ffffff" />
          <circle cx="46" cy="30" r="3.5" fill="#1c1917" />
          <circle cx="45" cy="29" r="1.2" fill="#ffffff" />
          <path d="M33 38 Q40 46 47 38" fill="#1c1917" />
          <path d="M35 39.5 H45" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
        </g>
      );

    case 'rocket-league':
      return (
        <g>
          {/* Stylized Octane Car */}
          <path d="M16 44 L23 28 L35 20 H49 L62 31 L65 44 Z" fill="#2563eb" stroke="#0f172a" strokeWidth="2.5" />
          <path d="M27 28 L36 22 H47 L55 29 Z" fill="#38bdf8" stroke="#0f172a" strokeWidth="1.5" />
          <path d="M15 26 L23 22 L23 29 Z" fill="#f97316" stroke="#0f172a" strokeWidth="1.5" />
          <circle cx="26" cy="46" r="7" fill="#1e293b" stroke="#cbd5e1" strokeWidth="2" />
          <circle cx="55" cy="46" r="7" fill="#1e293b" stroke="#cbd5e1" strokeWidth="2" />
          <rect x="57" y="34" width="6" height="4" rx="1" fill="#fef08a" />
        </g>
      );

    case 'terraria':
      return (
        <g>
          {/* Hero with Gold Crown */}
          <path d="M24 20 L29 10 L35 17 L40 8 L45 17 L51 10 L56 20 Z" fill="#facc15" stroke="#78350f" strokeWidth="2" />
          <rect x="22" y="20" width="36" height="32" rx="4" fill="#fcd39f" stroke="#451a03" strokeWidth="2.5" />
          <rect x="28" y="31" width="6" height="8" rx="1" fill="#1c1917" />
          <rect x="46" y="31" width="6" height="8" rx="1" fill="#1c1917" />
          <rect x="22" y="45" width="36" height="8" fill="#16a34a" stroke="#14532d" strokeWidth="2" />
        </g>
      );

    case 'stardew-valley':
      return (
        <g>
          {/* Cozy Farmer with Straw Hat */}
          <ellipse cx="40" cy="21" rx="26" ry="7" fill="#eab308" stroke="#713f12" strokeWidth="2.5" />
          <path d="M25 20 Q40 6 55 20 Z" fill="#facc15" stroke="#713f12" strokeWidth="2.5" />
          <rect x="26" y="17" width="28" height="3.5" fill="#dc2626" />
          <circle cx="40" cy="37" r="16" fill="#fde6c4" stroke="#78350f" strokeWidth="2.5" />
          <circle cx="34" cy="35" r="2.6" fill="#1c1917" />
          <circle cx="46" cy="35" r="2.6" fill="#1c1917" />
          <circle cx="29" cy="40" r="3" fill="#fda4af" opacity="0.7" />
          <circle cx="51" cy="40" r="3" fill="#fda4af" opacity="0.7" />
          <path d="M35 42 Q40 46 45 42" fill="none" stroke="#78350f" strokeWidth="2" strokeLinecap="round" />
        </g>
      );

    case 'granny':
      return (
        <g>
          {/* Granny with Hair Bun & Glasses */}
          <circle cx="40" cy="14" r="9" fill="#cbd5e1" stroke="#334155" strokeWidth="2" />
          <ellipse cx="40" cy="35" rx="18" ry="20" fill="#e2e8f0" stroke="#334155" strokeWidth="2.5" />
          <path d="M22 28 Q40 16 58 28" fill="#cbd5e1" stroke="#334155" strokeWidth="2" />
          <circle cx="33" cy="34" r="6" fill="#ffffff" stroke="#1e293b" strokeWidth="2" />
          <circle cx="47" cy="34" r="6" fill="#ffffff" stroke="#1e293b" strokeWidth="2" />
          <line x1="39" y1="34" x2="41" y2="34" stroke="#1e293b" strokeWidth="2" />
          <circle cx="33" cy="34" r="2.2" fill="#dc2626" />
          <circle cx="47" cy="34" r="2.2" fill="#dc2626" />
          <path d="M31 45 Q40 42 49 45" fill="none" stroke="#334155" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );

    case 'roblox':
      return (
        <g>
          {/* Classic Yellow Noob */}
          <rect x="20" y="13" width="40" height="36" rx="8" fill="#facc15" stroke="#854d0e" strokeWidth="2.5" />
          <circle cx="32" cy="29" r="3" fill="#1c1917" />
          <circle cx="48" cy="29" r="3" fill="#1c1917" />
          <path d="M30 37 Q40 46 50 37" fill="none" stroke="#1c1917" strokeWidth="2.8" strokeLinecap="round" />
          <rect x="18" y="47" width="44" height="7" rx="2" fill="#2563eb" stroke="#1e3a8a" strokeWidth="2" />
        </g>
      );

    case 'clash-of-clans':
      return (
        <g>
          {/* Fierce Barbarian */}
          <path d="M20 26 L26 10 L36 19 L44 9 L51 19 L60 12 L58 28 Z" fill="#facc15" stroke="#854d0e" strokeWidth="2" />
          <circle cx="40" cy="35" r="18" fill="#f5c69c" stroke="#78350f" strokeWidth="2.5" />
          <path d="M28 28 L37 31 M52 28 L43 31" stroke="#78350f" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="33" cy="33" r="2.6" fill="#0f172a" />
          <circle cx="47" cy="33" r="2.6" fill="#0f172a" />
          <path d="M25 40 Q33 48 40 40 Q47 48 55 40 L52 46 Q40 50 28 46 Z" fill="#eab308" stroke="#713f12" strokeWidth="2" />
        </g>
      );

    case 'among-us':
      return (
        <g>
          {/* Red Crewmate Helmet */}
          <rect x="16" y="24" width="9" height="22" rx="4" fill="#b91c1c" stroke="#450a0a" strokeWidth="2.5" />
          <path d="M24 52 V28 Q24 11 42 11 Q60 11 60 28 V52 Z" fill="#ef4444" stroke="#450a0a" strokeWidth="2.5" />
          <rect x="36" y="21" width="24" height="14" rx="7" fill="#38bdf8" stroke="#0c4a6e" strokeWidth="2.5" />
          <path d="M40 24 H54" stroke="#e0f2fe" strokeWidth="3" strokeLinecap="round" />
        </g>
      );

    case 'shadow-fight-2':
      return (
        <g>
          {/* Black Ninja Head with Red Band */}
          <circle cx="40" cy="33" r="20" fill="#0f172a" stroke="#334155" strokeWidth="2.5" />
          <rect x="20" y="21" width="40" height="7" rx="2" fill="#dc2626" />
          <path d="M60 24 Q68 20 71 29 Q66 30 60 27 Z" fill="#dc2626" />
          <polygon points="27,33 37,35 30,38" fill="#ffffff" />
          <polygon points="53,33 43,35 50,38" fill="#ffffff" />
        </g>
      );

    case 'fnaf':
      return (
        <g>
          {/* Freddy Fazbear */}
          <circle cx="22" cy="21" r="7.5" fill="#92400e" stroke="#451a03" strokeWidth="2" />
          <circle cx="58" cy="21" r="7.5" fill="#92400e" stroke="#451a03" strokeWidth="2" />
          <rect x="30" y="5" width="20" height="14" rx="2" fill="#18181b" stroke="#000000" strokeWidth="2" />
          <rect x="24" y="16" width="32" height="4.5" rx="2" fill="#18181b" />
          <rect x="21" y="20" width="38" height="32" rx="14" fill="#a16207" stroke="#451a03" strokeWidth="2.5" />
          <ellipse cx="40" cy="40" rx="12" ry="8" fill="#d6b48a" />
          <circle cx="32" cy="31" r="4" fill="#0f172a" />
          <circle cx="32" cy="31" r="1.6" fill="#38bdf8" />
          <circle cx="48" cy="31" r="4" fill="#0f172a" />
          <circle cx="48" cy="31" r="1.6" fill="#38bdf8" />
          <ellipse cx="40" cy="37" rx="4.5" ry="3" fill="#0f172a" />
          <rect x="31" y="44" width="18" height="4" rx="1" fill="#ffffff" />
        </g>
      );

    case 'pixel-gun-3d':
      return (
        <g>
          {/* Blocky Tactical Soldier */}
          <rect x="20" y="14" width="40" height="38" rx="2" fill="#334155" stroke="#0f172a" strokeWidth="2.5" />
          <rect x="20" y="14" width="40" height="11" fill="#475569" />
          <rect x="24" y="27" width="32" height="11" fill="#06b6d4" stroke="#083344" strokeWidth="2" />
          <rect x="27" y="29" width="10" height="4" fill="#a5f3fc" />
          <rect x="30" y="43" width="20" height="5" fill="#0f172a" />
        </g>
      );

    case 'fc':
      return (
        <g>
          {/* Classic Golden-Ring Soccer Ball */}
          <circle cx="40" cy="33" r="21" fill="#ffffff" stroke="#0f172a" strokeWidth="3" />
          <polygon points="40,22 48,28 45,38 35,38 32,28" fill="#0f172a" />
          <circle cx="40" cy="33" r="21" fill="none" stroke="#10b981" strokeWidth="2" strokeDasharray="6 4" />
          <line x1="40" y1="22" x2="40" y2="12" stroke="#0f172a" strokeWidth="2.5" />
          <line x1="48" y1="28" x2="58" y2="25" stroke="#0f172a" strokeWidth="2.5" />
          <line x1="32" y1="28" x2="22" y2="25" stroke="#0f172a" strokeWidth="2.5" />
          <line x1="45" y1="38" x2="52" y2="49" stroke="#0f172a" strokeWidth="2.5" />
          <line x1="35" y1="38" x2="28" y2="49" stroke="#0f172a" strokeWidth="2.5" />
        </g>
      );

    case 'gta':
      return (
        <g>
          {/* Shades Street Legend */}
          <circle cx="40" cy="34" r="19" fill="#d99a6c" stroke="#451a03" strokeWidth="2.5" />
          <path d="M22 29 Q40 12 58 29 V24 Q40 9 22 24 Z" fill="#18181b" />
          <rect x="24" y="29" width="14" height="9" rx="2" fill="#09090b" stroke="#facc15" strokeWidth="1.5" />
          <rect x="42" y="29" width="14" height="9" rx="2" fill="#09090b" stroke="#facc15" strokeWidth="1.5" />
          <line x1="38" y1="32" x2="42" y2="32" stroke="#facc15" strokeWidth="2" />
          <path d="M33 44 Q40 48 47 44" fill="none" stroke="#451a03" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );

    case 'pes':
      return (
        <g>
          {/* Navy & Gold Football Emblem */}
          <circle cx="40" cy="33" r="21" fill="#1e3a8a" stroke="#facc15" strokeWidth="3" />
          <polygon points="40,21 49,28 45,40 35,40 31,28" fill="#facc15" />
          <circle cx="40" cy="32" r="5" fill="#1e3a8a" />
          <path d="M20 35 Q40 48 60 35" fill="none" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );

    case 'uncharted':
      return (
        <g>
          {/* Treasure Hunter Drake */}
          <circle cx="40" cy="35" r="18" fill="#f5c69c" stroke="#451a03" strokeWidth="2.5" />
          <path d="M21 29 Q35 9 59 27 Q48 19 21 29 Z" fill="#451a03" />
          <circle cx="33" cy="34" r="2.7" fill="#1c1917" />
          <circle cx="47" cy="34" r="2.7" fill="#1c1917" />
          <path d="M33 43 Q40 47 47 42" fill="none" stroke="#78350f" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M24 47 Q40 55 56 47" stroke="#0d9488" strokeWidth="6" fill="none" strokeLinecap="round" />
        </g>
      );

    case 'resident-evil':
      return (
        <g>
          {/* Tactical Bio-Badge Hero */}
          <circle cx="40" cy="34" r="20" fill="#1f2937" stroke="#ef4444" strokeWidth="2.5" />
          <path d="M40 14 L40 34 L57 44 A20 20 0 0 0 40 14 Z" fill="#dc2626" opacity="0.85" />
          <path d="M40 34 L23 44 A20 20 0 0 0 57 44 Z" fill="#ffffff" opacity="0.9" />
          <circle cx="40" cy="34" r="6" fill="#0f172a" stroke="#facc15" strokeWidth="2" />
          <circle cx="40" cy="34" r="2.5" fill="#22c55e" />
        </g>
      );

    case 'yugioh-duel-links':
      return (
        <g>
          {/* Spiky Pharaoh Hair + Millennium Eye */}
          <polygon points="40,5 48,20 64,14 55,32 62,42 48,40 40,48 32,40 18,42 25,32 16,14 32,20" fill="#312e81" stroke="#facc15" strokeWidth="2" />
          <circle cx="40" cy="35" r="14" fill="#fde6c4" stroke="#451a03" strokeWidth="2" />
          <circle cx="34" cy="34" r="2.6" fill="#7c3aed" />
          <circle cx="46" cy="34" r="2.6" fill="#7c3aed" />
          <polygon points="40,21 44,27 36,27" fill="#facc15" stroke="#854d0e" strokeWidth="1" />
          <path d="M35 42 H45" stroke="#78350f" strokeWidth="2" strokeLinecap="round" />
        </g>
      );

    default:
      return (
        <g>
          <circle cx="40" cy="33" r="19" fill="#f59e0b" stroke="#78350f" strokeWidth="2.5" />
          <circle cx="33" cy="31" r="3" fill="#1c1917" />
          <circle cx="47" cy="31" r="3" fill="#1c1917" />
          <path d="M33 40 Q40 45 47 40" fill="none" stroke="#1c1917" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );
  }
}

export function KrillionCharacterDrill({
  gameId,
  isDrilling,
  isTimeout,
  lastEarned,
  lastRarity,
  size = 'md',
}: KrillionCharacterDrillProps) {
  const sparkColor = lastRarity ? SPARK_COLORS[lastRarity] : '#facc15';
  const dimClass = size === 'sm' ? 'h-16 w-16' : size === 'lg' ? 'h-28 w-24' : 'h-24 w-20';

  return (
    <div className={`relative flex flex-col items-center justify-center select-none ${dimClass}`}>
      {/* Floating +Points popup when actively drilling */}
      {isDrilling && lastEarned > 0 && (
        <div
          className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-amber-400 px-2.5 py-0.5 font-mono text-xs font-extrabold text-slate-950 shadow-lg shadow-amber-500/50 animate-bounce z-20"
          dir="ltr"
        >
          +{lastEarned}
        </div>
      )}

      {/* Timeout red cross badge */}
      {isTimeout && (
        <div className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white shadow animate-pulse z-20">
          0m
        </div>
      )}

      {/* Character + Drill rig */}
      <svg
        viewBox="0 0 80 96"
        className={`h-full w-full overflow-visible drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)] transition-transform duration-300 ${
          isDrilling ? 'animate-bounce scale-110' : isTimeout ? 'rotate-6 opacity-80' : ''
        }`}
        aria-hidden="true"
      >
        {/* Flying sparks / gems while drilling */}
        {isDrilling && (
          <g className="animate-ping" style={{ transformOrigin: '40px 82px' }}>
            <circle cx="16" cy="74" r="4" fill={sparkColor} />
            <circle cx="64" cy="74" r="4" fill={sparkColor} />
            <circle cx="24" cy="64" r="3" fill="#fef08a" />
            <circle cx="56" cy="64" r="3" fill="#fef08a" />
          </g>
        )}

        {/* Drill grip crossbar held beneath the mascot */}
        <rect x="22" y="51" width="36" height="8" rx="3" fill="#334155" stroke="#0f172a" strokeWidth="2" />
        <rect x="18" y="52.5" width="7" height="5" rx="2" fill="#f59e0b" />
        <rect x="55" y="52.5" width="7" height="5" rx="2" fill="#f59e0b" />

        {/* Drill body */}
        <rect x="30" y="58" width="20" height="9" rx="2" fill="#f59e0b" stroke="#78350f" strokeWidth="2" />

        {/* Spinning spiral drill bit pointing straight down */}
        <g className={isDrilling ? 'animate-pulse' : ''}>
          <polygon points="31,67 49,67 40,94" fill={isDrilling ? sparkColor : '#cbd5e1'} stroke="#1e293b" strokeWidth="2" />
          <line x1="33" y1="73" x2="47" y2="71" stroke="#0f172a" strokeWidth="2" />
          <line x1="35" y1="80" x2="45" y2="78" stroke="#0f172a" strokeWidth="2" />
          <line x1="37" y1="86" x2="43" y2="85" stroke="#0f172a" strokeWidth="1.8" />
        </g>

        {/* Game-specific mascot head sitting right on top of the drill! */}
        <MascotHead gameId={gameId} />
      </svg>
    </div>
  );
}
