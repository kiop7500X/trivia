import type { MiniGameId } from '../types';

export type ArtVariant = MiniGameId | 'huroof';

interface MiniGameArtProps {
  variant: ArtVariant;
  className?: string;
}

/**
 * Bespoke illustrated vector + gradient cover art for each mini-game and Huroof
 * so every card in the 2-column visual showcase has vibrant, crisp neal.fun-style artwork.
 */
export function MiniGameArt({ variant, className = '' }: MiniGameArtProps) {
  switch (variant) {
    case 'reaction':
      return (
        <div
          className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-emerald-500 via-teal-600 to-slate-900 ${className}`}
        >
          <div className="pointer-events-none absolute -top-10 -end-10 h-44 w-44 rounded-full bg-emerald-300/25 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-12 -start-8 h-40 w-40 rounded-full bg-lime-300/20 blur-2xl" />
          <svg viewBox="0 0 320 200" className="h-full w-full" aria-hidden="true">
            <circle cx="160" cy="100" r="76" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="2" />
            <circle cx="160" cy="100" r="56" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.28)" strokeWidth="2" />
            <circle cx="160" cy="100" r="38" fill="#10b981" stroke="#ecfdf5" strokeWidth="3" />
            <path d="M167 74 L145 104 H161 L153 128 L178 96 H161 Z" fill="#fef08a" stroke="#064e3b" strokeWidth="2" strokeLinejoin="round" />
            <rect x="34" y="34" width="54" height="10" rx="5" fill="rgba(255,255,255,0.18)" />
            <rect x="232" y="156" width="56" height="10" rx="5" fill="rgba(255,255,255,0.18)" />
          </svg>
        </div>
      );

    case 'memory':
      return (
        <div
          className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-sky-500 via-blue-700 to-indigo-950 ${className}`}
        >
          <div className="pointer-events-none absolute -top-10 end-10 h-44 w-44 rounded-full bg-sky-300/25 blur-2xl" />
          <svg viewBox="0 0 320 200" className="h-full w-full" aria-hidden="true">
            <g transform="translate(52,32) rotate(-8)">
              <rect width="74" height="104" rx="12" fill="#e0f2fe" stroke="#ffffff" strokeWidth="3" />
              <circle cx="37" cy="52" r="18" fill="#0284c7" />
              <circle cx="37" cy="52" r="8" fill="#e0f2fe" />
            </g>
            <g transform="translate(126,48)">
              <rect width="74" height="104" rx="12" fill="#1e3a8a" stroke="#93c5fd" strokeWidth="3" />
              <path d="M22 40 L52 40 L37 70 Z" fill="#38bdf8" />
            </g>
            <g transform="translate(194,26) rotate(10)">
              <rect width="74" height="104" rx="12" fill="#fef3c7" stroke="#ffffff" strokeWidth="3" />
              <polygon points="37,30 45,48 64,50 50,62 54,80 37,70 20,80 24,62 10,50 29,48" fill="#f59e0b" />
            </g>
          </svg>
        </div>
      );

    case 'aim':
      return (
        <div
          className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-rose-600 via-red-700 to-slate-950 ${className}`}
        >
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.12),transparent_62%)]" />
          <svg viewBox="0 0 320 200" className="h-full w-full" aria-hidden="true">
            <circle cx="160" cy="100" r="68" fill="#fff1f2" stroke="#9f1239" strokeWidth="4" />
            <circle cx="160" cy="100" r="50" fill="#e11d48" />
            <circle cx="160" cy="100" r="32" fill="#fff1f2" />
            <circle cx="160" cy="100" r="14" fill="#be123c" />
            <line x1="160" y1="14" x2="160" y2="54" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
            <line x1="160" y1="146" x2="160" y2="186" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
            <line x1="74" y1="100" x2="114" y2="100" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
            <line x1="206" y1="100" x2="246" y2="100" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
            <circle cx="160" cy="100" r="4" fill="#fef08a" />
            <circle cx="248" cy="48" r="12" fill="rgba(255,255,255,0.22)" stroke="#fff" strokeWidth="2" />
            <circle cx="72" cy="152" r="9" fill="rgba(255,255,255,0.18)" />
          </svg>
        </div>
      );

    case 'math':
      return (
        <div
          className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-amber-500 via-orange-600 to-stone-900 ${className}`}
        >
          <svg viewBox="0 0 320 200" className="h-full w-full" aria-hidden="true">
            <g transform="translate(52,32)">
              <rect width="92" height="60" rx="14" fill="rgba(255,255,255,0.92)" />
              <line x1="30" y1="30" x2="62" y2="30" stroke="#ea580c" strokeWidth="8" strokeLinecap="round" />
              <line x1="46" y1="14" x2="46" y2="46" stroke="#ea580c" strokeWidth="8" strokeLinecap="round" />
            </g>
            <g transform="translate(176,32)">
              <rect width="92" height="60" rx="14" fill="rgba(15,23,42,0.55)" stroke="rgba(255,255,255,0.35)" strokeWidth="2" />
              <line x1="30" y1="30" x2="62" y2="30" stroke="#fde68a" strokeWidth="8" strokeLinecap="round" />
            </g>
            <g transform="translate(52,108)">
              <rect width="92" height="60" rx="14" fill="rgba(15,23,42,0.55)" stroke="rgba(255,255,255,0.35)" strokeWidth="2" />
              <line x1="34" y1="18" x2="58" y2="42" stroke="#fde68a" strokeWidth="8" strokeLinecap="round" />
              <line x1="58" y1="18" x2="34" y2="42" stroke="#fde68a" strokeWidth="8" strokeLinecap="round" />
            </g>
            <g transform="translate(176,108)">
              <rect width="92" height="60" rx="14" fill="#fef3c7" />
              <line x1="30" y1="22" x2="62" y2="22" stroke="#b45309" strokeWidth="7" strokeLinecap="round" />
              <line x1="30" y1="38" x2="62" y2="38" stroke="#b45309" strokeWidth="7" strokeLinecap="round" />
            </g>
          </svg>
        </div>
      );

    case 'pattern':
      return (
        <div
          className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-violet-600 via-purple-700 to-slate-950 ${className}`}
        >
          <svg viewBox="0 0 320 200" className="h-full w-full" aria-hidden="true">
            {[0, 1, 2].map((row) =>
              [0, 1, 2].map((col) => {
                const lit =
                  (row === 0 && col === 1) ||
                  (row === 1 && col === 0) ||
                  (row === 1 && col === 2) ||
                  (row === 2 && col === 1);
                return (
                  <rect
                    key={`${row}-${col}`}
                    x={92 + col * 48}
                    y={32 + row * 48}
                    width="40"
                    height="40"
                    rx="10"
                    fill={lit ? '#e9d5ff' : 'rgba(255,255,255,0.12)'}
                    stroke={lit ? '#ffffff' : 'rgba(255,255,255,0.22)'}
                    strokeWidth="2"
                  />
                );
              })
            )}
          </svg>
        </div>
      );

    case 'football':
      return (
        <div
          className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-emerald-600 via-green-700 to-slate-950 ${className}`}
        >
          <svg viewBox="0 0 320 200" className="h-full w-full" aria-hidden="true">
            <rect x="44" y="34" width="232" height="106" rx="4" fill="none" stroke="rgba(255,255,255,0.8)" strokeWidth="5" />
            <line x1="88" y1="34" x2="88" y2="140" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
            <line x1="136" y1="34" x2="136" y2="140" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
            <line x1="184" y1="34" x2="184" y2="140" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
            <line x1="232" y1="34" x2="232" y2="140" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
            <line x1="44" y1="70" x2="276" y2="70" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
            <line x1="44" y1="106" x2="276" y2="106" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
            <circle cx="224" cy="64" r="18" fill="rgba(250,204,21,0.28)" stroke="#facc15" strokeWidth="3" strokeDasharray="5 4" />
            <g transform="translate(160,152)">
              <circle r="24" fill="#f8fafc" stroke="#0f172a" strokeWidth="3" />
              <polygon points="0,-10 9,-3 6,8 -6,8 -9,-3" fill="#0f172a" />
            </g>
          </svg>
        </div>
      );

    case 'fps':
      return (
        <div
          className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-cyan-600 via-sky-800 to-slate-950 ${className}`}
        >
          <svg viewBox="0 0 320 200" className="h-full w-full" aria-hidden="true">
            <path d="M74 148 A88 88 0 1 1 246 148" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="14" strokeLinecap="round" />
            <path d="M74 148 A88 88 0 0 1 226 68" fill="none" stroke="#22d3ee" strokeWidth="14" strokeLinecap="round" />
            <line x1="160" y1="126" x2="216" y2="74" stroke="#fef08a" strokeWidth="6" strokeLinecap="round" />
            <circle cx="160" cy="126" r="12" fill="#f8fafc" />
            <rect x="116" y="152" width="88" height="22" rx="11" fill="rgba(255,255,255,0.16)" />
          </svg>
        </div>
      );

    case 'merge':
      return (
        <div
          className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-orange-500 via-amber-600 to-stone-900 ${className}`}
        >
          <svg viewBox="0 0 320 200" className="h-full w-full" aria-hidden="true">
            <rect x="64" y="54" width="68" height="68" rx="16" fill="#ffedd5" transform="rotate(-10 98 88)" />
            <rect x="188" y="54" width="68" height="68" rx="16" fill="#fde047" transform="rotate(10 222 88)" />
            <rect x="120" y="76" width="80" height="80" rx="20" fill="#ffffff" stroke="#fb923c" strokeWidth="4" />
            <circle cx="160" cy="116" r="22" fill="#f97316" />
            <polygon points="160,96 168,112 184,116 168,122 160,138 152,122 136,116 152,112" fill="#fef08a" />
          </svg>
        </div>
      );

    case 'cps':
      return (
        <div
          className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-amber-500 via-yellow-600 to-slate-900 ${className}`}
        >
          <svg viewBox="0 0 320 200" className="h-full w-full" aria-hidden="true">
            <circle cx="160" cy="100" r="74" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="3" />
            <circle cx="160" cy="100" r="52" fill="none" stroke="rgba(255,255,255,0.36)" strokeWidth="3" />
            <circle cx="160" cy="100" r="30" fill="#fef08a" />
            <path d="M168 102 L198 122 L182 128 L190 152 L176 156 L168 132 L156 144 Z" fill="#0f172a" stroke="#ffffff" strokeWidth="3" strokeLinejoin="round" />
          </svg>
        </div>
      );

    case 'typing':
      return (
        <div
          className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-blue-600 via-indigo-700 to-slate-950 ${className}`}
        >
          <svg viewBox="0 0 320 200" className="h-full w-full" aria-hidden="true">
            <rect x="44" y="54" width="232" height="94" rx="16" fill="rgba(15,23,42,0.75)" stroke="rgba(255,255,255,0.25)" strokeWidth="3" />
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <rect key={`r1-${i}`} x={60 + i * 34} y={70} width="26" height="22" rx="5" fill={i === 2 ? '#38bdf8' : 'rgba(255,255,255,0.88)'} />
            ))}
            {[0, 1, 2, 3, 4].map((i) => (
              <rect key={`r2-${i}`} x={76 + i * 34} y={98} width="26" height="20" rx="5" fill={i === 3 ? '#facc15' : 'rgba(255,255,255,0.76)'} />
            ))}
            <rect x="98" y="124" width="124" height="14" rx="5" fill="rgba(255,255,255,0.88)" />
          </svg>
        </div>
      );

    case 'stroop':
      return (
        <div
          className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-fuchsia-600 via-purple-700 to-indigo-950 ${className}`}
        >
          <svg viewBox="0 0 320 200" className="h-full w-full" aria-hidden="true">
            <circle cx="116" cy="96" r="52" fill="#f43f5e" fillOpacity="0.88" />
            <circle cx="204" cy="96" r="52" fill="#38bdf8" fillOpacity="0.88" />
            <circle cx="160" cy="128" r="46" fill="#facc15" fillOpacity="0.88" />
            <circle cx="160" cy="100" r="18" fill="#ffffff" />
          </svg>
        </div>
      );

    case 'chimp':
      return (
        <div
          className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-teal-600 via-cyan-700 to-slate-950 ${className}`}
        >
          <svg viewBox="0 0 320 200" className="h-full w-full" aria-hidden="true">
            {[
              { x: 64, y: 34, n: '1', bg: '#ffffff', fg: '#0f172a' },
              { x: 184, y: 48, n: '2', bg: '#67e8f9', fg: '#083344' },
              { x: 122, y: 112, n: '3', bg: '#ffffff', fg: '#0f172a' },
              { x: 214, y: 122, n: '4', bg: 'rgba(255,255,255,0.2)', fg: '#ffffff' },
            ].map((cell) => (
              <g key={cell.n} transform={`translate(${cell.x},${cell.y})`}>
                <rect width="50" height="50" rx="12" fill={cell.bg} stroke="rgba(255,255,255,0.65)" strokeWidth="2" />
                <text
                  x="25"
                  y="33"
                  textAnchor="middle"
                  fill={cell.fg}
                  fontSize="24"
                  fontWeight="800"
                  fontFamily="ui-monospace, monospace"
                >
                  {cell.n}
                </text>
              </g>
            ))}
          </svg>
        </div>
      );

    case 'huroof':
      return (
        <div
          className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-emerald-600 via-teal-700 to-slate-900 ${className}`}
        >
          <div className="pointer-events-none absolute -top-8 end-8 h-40 w-40 rounded-full bg-amber-300/20 blur-2xl" />
          <div className="grid grid-cols-3 gap-2.5">
            {['ح', 'ر', 'و', 'ف', 'ع', 'ز', 'ي', 'ز', '★'].map((ch, idx) => (
              <div
                key={idx}
                className={`flex h-14 w-14 items-center justify-center text-2xl font-black shadow-md transition-transform duration-200 group-hover:scale-105 sm:h-16 sm:w-16 ${
                  idx === 4
                    ? 'bg-amber-400 text-slate-950'
                    : idx % 2 === 0
                      ? 'bg-emerald-300 text-slate-950'
                      : 'bg-orange-500 text-white'
                }`}
                style={{
                  clipPath: 'polygon(50% 0%, 95% 25%, 95% 75%, 50% 100%, 5% 75%, 5% 25%)',
                }}
              >
                {ch}
              </div>
            ))}
          </div>
        </div>
      );
  }
}
