import { getCardTier, TIER_STYLES } from '../data/footballDraft';

interface FeaturelessFaceProps {
  rating: number;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<FeaturelessFaceProps['size']>, string> = {
  xs: 'h-9 w-9',
  sm: 'h-12 w-12',
  md: 'h-20 w-20',
  lg: 'h-28 w-28',
};

/**
 * Intentionally BLANK / FEATURELESS mannequin-style player silhouette avatar:
 * Smooth sculpted head, neck, shoulders & colored team kit — zero eyes, nose, mouth, or facial lines.
 */
export function FeaturelessFace({ rating, size = 'md', className = '' }: FeaturelessFaceProps) {
  const tier = getCardTier(rating);
  const style = TIER_STYLES[tier];
  const isDarkCard = tier === 'mythic' || tier === 'legend' || tier === 'special';

  const headFill = isDarkCard ? '#e2e8f0' : '#f8fafc';
  const headShadow = isDarkCard ? '#94a3b8' : '#cbd5e1';
  const neckFill = isDarkCard ? '#cbd5e1' : '#cbd5e1';

  const gradId = `ff-head-${tier}-${size}`;
  const kitId = `ff-kit-${tier}-${size}`;

  return (
    <svg
      viewBox="0 0 100 100"
      className={`select-none ${SIZE_CLASSES[size]} ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="25%" y1="10%" x2="80%" y2="95%">
          <stop offset="0%" stopColor={headFill} />
          <stop offset="70%" stopColor={headShadow} />
          <stop offset="100%" stopColor={isDarkCard ? '#64748b' : '#94a3b8'} />
        </linearGradient>
        <linearGradient id={kitId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={style.kitPrimary} />
          <stop offset="100%" stopColor={isDarkCard ? '#0f172a' : '#1e293b'} />
        </linearGradient>
      </defs>

      {/* Soft aura ring behind blank head for mythic/legend cards */}
      {(tier === 'mythic' || tier === 'legend') && (
        <circle cx="50" cy="39" r="27" fill={style.kitAccent} opacity="0.16" />
      )}

      {/* Shoulders & Jersey Kit */}
      <path
        d="M12 100 C14 78, 28 69, 41 67 L50 75 L59 67 C72 69, 86 78, 88 100 Z"
        fill={`url(#${kitId})`}
      />
      {/* Clean V-collar trim */}
      <path
        d="M39 67 L50 79 L61 67 L57 65 L50 73 L43 65 Z"
        fill={style.kitAccent}
        opacity="0.9"
      />
      {/* Subtle jersey shoulder stripes */}
      <path d="M22 77 L28 99" stroke={style.kitAccent} strokeWidth="2.2" opacity="0.35" />
      <path d="M78 77 L72 99" stroke={style.kitAccent} strokeWidth="2.2" opacity="0.35" />

      {/* Neck */}
      <rect x="42.5" y="57" width="15" height="14" rx="4" fill={neckFill} />

      {/* Blank Featureless Oval Head (NO eyes, NO nose, NO mouth, NO brows) */}
      <ellipse cx="50" cy="38" rx="18.5" ry="23" fill={`url(#${gradId})`} />

      {/* Smooth side ears silhouette only */}
      <ellipse cx="31.5" cy="39" rx="2.6" ry="5.2" fill={headShadow} />
      <ellipse cx="68.5" cy="39" rx="2.6" ry="5.2" fill={headShadow} />

      {/* Subtle studio rim highlight on crown so blank face still reads 3D */}
      <ellipse cx="44" cy="24" rx="8" ry="4.5" fill="#ffffff" opacity="0.38" />
    </svg>
  );
}
