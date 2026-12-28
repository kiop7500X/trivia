interface LowHealthBloodOverlayProps {
  hp: number;
  active: boolean;
}

/**
 * Corner crimson blood vignette that intensifies as player HP drops below 40.
 * Pure pointer-events-none SVG/CSS overlay so aiming and clicks pass right through.
 */
export function LowHealthBloodOverlay({ hp, active }: LowHealthBloodOverlayProps) {
  if (!active || hp > 40 || hp <= 0) return null;

  // 0 at HP=40 -> 1.0 at HP=10
  const severity = Math.max(0, Math.min(1, (40 - hp) / 30));
  const critical = hp <= 22;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-10 overflow-hidden transition-opacity duration-200 ${
        critical ? 'animate-pulse' : ''
      }`}
      style={{ opacity: 0.35 + severity * 0.62 }}
    >
      {/* Perimeter crimson bleed */}
      <div
        className="absolute inset-0"
        style={{
          boxShadow: `inset 0 0 ${Math.round(70 + severity * 95)}px ${Math.round(16 + severity * 28)}px rgba(153, 27, 27, ${0.42 + severity * 0.4})`,
        }}
      />

      {/* Corner blood smears — Top Left */}
      <svg
        viewBox="0 0 260 220"
        className="absolute left-0 top-0 h-44 w-52 sm:h-56 sm:w-64"
        style={{ opacity: 0.55 + severity * 0.45 }}
      >
        <path
          d="M0,0 L210,0 C175,18 162,48 124,42 C96,38 82,78 52,82 C30,85 26,138 14,168 C8,186 2,202 0,220 Z"
          fill="#7f1d1d"
          opacity="0.72"
        />
        <circle cx="152" cy="54" r="11" fill="#991b1b" opacity="0.75" />
        <circle cx="96" cy="94" r="7.5" fill="#b91c1c" opacity="0.7" />
        <circle cx="48" cy="148" r="5.5" fill="#991b1b" opacity="0.65" />
        <ellipse cx="182" cy="24" rx="18" ry="8" fill="#b91c1c" opacity="0.55" />
      </svg>

      {/* Top Right */}
      <svg
        viewBox="0 0 260 220"
        className="absolute right-0 top-0 h-44 w-52 -scale-x-100 sm:h-56 sm:w-64"
        style={{ opacity: 0.55 + severity * 0.45 }}
      >
        <path
          d="M0,0 L200,0 C168,20 148,54 114,48 C84,42 74,88 44,96 C22,102 18,152 8,184 L0,210 Z"
          fill="#7f1d1d"
          opacity="0.72"
        />
        <circle cx="138" cy="60" r="10" fill="#b91c1c" opacity="0.7" />
        <circle cx="80" cy="110" r="6.5" fill="#991b1b" opacity="0.68" />
        <circle cx="176" cy="28" r="8" fill="#dc2626" opacity="0.5" />
      </svg>

      {/* Bottom Left */}
      <svg
        viewBox="0 0 260 220"
        className="absolute bottom-0 left-0 h-44 w-52 -scale-y-100 sm:h-56 sm:w-64"
        style={{ opacity: 0.58 + severity * 0.42 }}
      >
        <path
          d="M0,0 L225,0 C188,24 166,46 130,44 C94,42 78,86 48,96 C22,104 20,148 0,195 Z"
          fill="#7f1d1d"
          opacity="0.74"
        />
        <circle cx="164" cy="48" r="12" fill="#991b1b" opacity="0.72" />
        <circle cx="102" cy="88" r="8" fill="#dc2626" opacity="0.55" />
        <circle cx="56" cy="136" r="5.5" fill="#991b1b" opacity="0.7" />
      </svg>

      {/* Bottom Right */}
      <svg
        viewBox="0 0 260 220"
        className="absolute bottom-0 right-0 h-44 w-52 -scale-x-100 -scale-y-100 sm:h-56 sm:w-64"
        style={{ opacity: 0.58 + severity * 0.42 }}
      >
        <path
          d="M0,0 L212,0 C176,22 152,58 118,52 C88,46 72,92 42,102 C18,110 14,158 0,208 Z"
          fill="#7f1d1d"
          opacity="0.74"
        />
        <circle cx="144" cy="56" r="11" fill="#b91c1c" opacity="0.72" />
        <circle cx="84" cy="108" r="7" fill="#991b1b" opacity="0.68" />
        <circle cx="188" cy="22" r="9" fill="#dc2626" opacity="0.5" />
      </svg>
    </div>
  );
}
