import type { Color, PieceSymbol } from 'chess.js';

interface ChessPieceSvgProps {
  type: PieceSymbol;
  color: Color;
  className?: string;
}

/**
 * Custom sculpted Staunton-inspired vector chess figures.
 * Distinct silhouettes, warm ivory vs deep obsidian shading, and clean rim strokes
 * so every piece pops crisply on light, wood, emerald, and slate boards.
 */
export function ChessPieceSvg({ type, color, className = 'h-full w-full' }: ChessPieceSvgProps) {
  const isWhite = color === 'w';
  const fill = isWhite ? '#fffdf7' : '#1b2029';
  const shade = isWhite ? '#e2d7be' : '#0f131a';
  const highlight = isWhite ? '#ffffff' : '#4a5568';
  const stroke = isWhite ? '#2c221a' : '#06080b';
  const accent = isWhite ? '#d6c39c' : '#64748b';
  const gradId = `cp-${type}-${color}`;

  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      role="img"
      aria-label={`${isWhite ? 'White' : 'Black'} ${type}`}
      style={{ filter: 'drop-shadow(0 3px 3px rgba(0,0,0,0.34))' }}
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={highlight} />
          <stop offset="48%" stopColor={fill} />
          <stop offset="100%" stopColor={shade} />
        </linearGradient>
      </defs>

      {type === 'p' && (
        <g stroke={stroke} strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round">
          <path d="M18 55 H46 L43 49 H21 Z" fill={`url(#${gradId})`} />
          <path d="M22 49 C22 41 26 37 26 31 H38 C38 37 42 41 42 49 Z" fill={`url(#${gradId})`} />
          <path d="M23 31 H41 C41 28.5 39 27 36.5 27 H27.5 C25 27 23 28.5 23 31 Z" fill={accent} />
          <circle cx="32" cy="19.5" r="8.2" fill={`url(#${gradId})`} />
          <path d="M28 16.5 A4.5 4.5 0 0 1 33 14.2" fill="none" stroke={highlight} strokeWidth="1.8" opacity="0.7" />
        </g>
      )}

      {type === 'r' && (
        <g stroke={stroke} strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round">
          <path d="M14 55 H50 L47 48 H17 Z" fill={`url(#${gradId})`} />
          <path d="M19 48 L21 25 H43 L45 48 Z" fill={`url(#${gradId})`} />
          <path d="M16 25 H48 L46 20 H18 Z" fill={accent} />
          <path d="M16 20 V11 H23 V15 H28.5 V11 H35.5 V15 H41 V11 H48 V20 Z" fill={`url(#${gradId})`} />
          <line x1="21" y1="30" x2="43" y2="30" stroke={accent} strokeWidth="2" />
          <line x1="20" y1="43" x2="44" y2="43" stroke={accent} strokeWidth="2" />
        </g>
      )}

      {type === 'n' && (
        <g stroke={stroke} strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round">
          <path d="M15 55 H49 L46 48 H18 Z" fill={`url(#${gradId})`} />
          <path
            d="M21 48 C19 41 20 33 25 27 C23 25 18 28 16 28 C12.5 28 12.5 24 15.5 20.5 C18.5 17 22 14.5 25.5 13.5 L26 8 L32.5 12 C41 12.5 47 20 46 31 C45.2 38 43 43 43 48 Z"
            fill={`url(#${gradId})`}
          />
          <path d="M35 16 C40 20 41.5 28 39 38" fill="none" stroke={accent} strokeWidth="2.5" />
          <circle cx="24" cy="19.5" r="1.8" fill={stroke} stroke="none" />
          <path d="M15.5 25 L19 23.5" stroke={stroke} strokeWidth="1.8" />
        </g>
      )}

      {type === 'b' && (
        <g stroke={stroke} strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round">
          <path d="M16 55 H48 L45 48 H19 Z" fill={`url(#${gradId})`} />
          <path d="M22 48 C22 41 25 36 25 31 H39 C39 36 42 41 42 48 Z" fill={`url(#${gradId})`} />
          <path d="M21 31 H43 C43 28.5 40 27 32 27 C24 27 21 28.5 21 31 Z" fill={accent} />
          <path d="M32 10 C40 16 42 22 39 27 H25 C22 22 24 16 32 10 Z" fill={`url(#${gradId})`} />
          <circle cx="32" cy="8.2" r="3" fill={`url(#${gradId})`} />
          <path d="M30 15.5 L36.5 21.5" stroke={stroke} strokeWidth="2.2" />
          <path d="M28 22 H36" stroke={accent} strokeWidth="2" />
        </g>
      )}

      {type === 'q' && (
        <g stroke={stroke} strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round">
          <path d="M14 55 H50 L47 48 H17 Z" fill={`url(#${gradId})`} />
          <path d="M19 48 C20 40 22 35 20 29 H44 C42 35 44 40 45 48 Z" fill={`url(#${gradId})`} />
          <path d="M15 29 L11 16 L23 24 L32 12 L41 24 L53 16 L49 29 Z" fill={`url(#${gradId})`} />
          <circle cx="10.5" cy="14" r="2.7" fill={accent} />
          <circle cx="21" cy="14" r="2.4" fill={accent} />
          <circle cx="32" cy="9.5" r="3" fill={accent} />
          <circle cx="43" cy="14" r="2.4" fill={accent} />
          <circle cx="53.5" cy="14" r="2.7" fill={accent} />
          <path d="M19 32.5 H45" stroke={accent} strokeWidth="2.2" />
          <path d="M20 43.5 H44" stroke={accent} strokeWidth="2" />
        </g>
      )}

      {type === 'k' && (
        <g stroke={stroke} strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round">
          {/* Crown Cross */}
          <path d="M32 6 V16 M27 10.5 H37" stroke={stroke} strokeWidth="3.2" />
          <path d="M32 6 V16 M27 10.5 H37" stroke={accent} strokeWidth="1.4" />
          {/* Base */}
          <path d="M14 55 H50 L47 48 H17 Z" fill={`url(#${gradId})`} />
          {/* Torso */}
          <path d="M19 48 C20 40 21 35 19 30 H45 C43 35 44 40 45 48 Z" fill={`url(#${gradId})`} />
          {/* Crown Lobes */}
          <path
            d="M19 30 C12 24 14 14 23 14 C27 14 30 16.5 32 19.5 C34 16.5 37 14 41 14 C50 14 52 24 45 30 Z"
            fill={`url(#${gradId})`}
          />
          <path d="M32 19.5 V29.5" stroke={stroke} strokeWidth="1.8" opacity="0.55" />
          <path d="M18.5 32.5 H45.5" stroke={accent} strokeWidth="2.4" />
          <path d="M20 43.5 H44" stroke={accent} strokeWidth="2" />
        </g>
      )}
    </svg>
  );
}
