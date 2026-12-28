import {
  Cat,
  Crown,
  Flame,
  FlaskConical,
  Gem,
  Layers,
  Shield,
  Sparkles,
  Star,
  Sword,
  Swords,
  Wand2,
  Zap,
} from 'lucide-react';
import {
  type CardDef,
  ELEMENT_COLORS,
  RARITY_META,
} from './cardWarData';
import type { Language } from '../../types';

function renderArtIcon(artKey: string, color: string) {
  const cls = 'h-full w-full drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]';
  switch (artKey) {
    case 'dragon':
      return (
        <svg viewBox="0 0 64 64" className={cls} fill="none">
          <path d="M12 46C18 28 24 14 40 12L52 18L44 26L50 38L36 42L28 52L12 46Z" fill={color} opacity="0.95" stroke="#fff" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M22 26L10 18L18 34Z" fill="#fde047" stroke="#0f172a" strokeWidth="1.5" />
          <circle cx="38" cy="22" r="3" fill="#0f172a" />
          <path d="M44 20L56 14" stroke="#fde047" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'golem':
      return (
        <svg viewBox="0 0 64 64" className={cls} fill="none">
          <rect x="14" y="18" width="36" height="34" rx="6" fill={color} stroke="#fff" strokeWidth="2.5" />
          <rect x="20" y="10" width="24" height="12" rx="3" fill={color} stroke="#fff" strokeWidth="2" />
          <rect x="22" y="28" width="7" height="5" rx="1.5" fill="#fde047" />
          <rect x="35" y="28" width="7" height="5" rx="1.5" fill="#fde047" />
          <path d="M22 42H42" stroke="#0f172a" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
    case 'wolf':
      return (
        <svg viewBox="0 0 64 64" className={cls} fill="none">
          <path d="M14 26L18 10L30 20H34L46 10L50 26L46 46L32 54L18 46L14 26Z" fill={color} stroke="#fff" strokeWidth="2.5" strokeLinejoin="round" />
          <circle cx="25" cy="30" r="3" fill="#fde047" />
          <circle cx="39" cy="30" r="3" fill="#fde047" />
          <path d="M28 40L32 45L36 40" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'snake':
      return (
        <svg viewBox="0 0 64 64" className={cls} fill="none">
          <path d="M16 48C16 32 46 38 46 22C46 14 34 12 28 18" stroke={color} strokeWidth="9" strokeLinecap="round" />
          <path d="M16 48C16 32 46 38 46 22C46 14 34 12 28 18" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
          <circle cx="28" cy="18" r="7" fill={color} stroke="#fff" strokeWidth="2" />
          <circle cx="26" cy="16" r="1.8" fill="#fde047" />
          <path d="M21 19L12 18L15 22" stroke="#fb7185" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'bird':
      return (
        <svg viewBox="0 0 64 64" className={cls} fill="none">
          <path d="M6 26C16 14 26 20 32 30C38 20 48 14 58 26C48 34 40 36 32 48C24 36 16 34 6 26Z" fill={color} stroke="#fff" strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx="32" cy="24" r="5" fill="#fde047" />
        </svg>
      );
    case 'slime':
      return (
        <svg viewBox="0 0 64 64" className={cls} fill="none">
          <path d="M12 44C12 26 22 14 32 14C42 14 52 26 52 44C52 50 44 52 32 52C20 52 12 50 12 44Z" fill={color} stroke="#fff" strokeWidth="2.5" />
          <circle cx="24" cy="34" r="3.5" fill="#0f172a" />
          <circle cx="40" cy="34" r="3.5" fill="#0f172a" />
          <circle cx="22" cy="24" r="3" fill="#fff" opacity="0.55" />
        </svg>
      );
    case 'knight':
      return <Swords className={cls} style={{ color }} />;
    case 'ninja':
      return <Zap className={cls} style={{ color }} />;
    case 'mage':
      return <Wand2 className={cls} style={{ color }} />;
    case 'shield':
      return <Shield className={cls} style={{ color }} />;
    case 'sword':
      return <Sword className={cls} style={{ color }} />;
    case 'potion':
      return <FlaskConical className={cls} style={{ color }} />;
    case 'bolt':
      return <Flame className={cls} style={{ color }} />;
    case 'cards':
      return <Layers className={cls} style={{ color }} />;
    case 'crown':
      return <Crown className={cls} style={{ color }} />;
    case 'cat':
      return <Cat className={cls} style={{ color }} />;
    case 'bat':
      return <Sparkles className={cls} style={{ color }} />;
    default:
      return <Gem className={cls} style={{ color }} />;
  }
}

interface GameCardViewProps {
  card: CardDef;
  lang: Language;
  atkBonus?: number;
  defBonus?: number;
  position?: 'atk' | 'def';
  compact?: boolean;
  selected?: boolean;
  readyToAttack?: boolean;
  tributeHighlight?: boolean;
  onClick?: () => void;
  disabled?: boolean;
}

export function GameCardView({
  card,
  lang,
  atkBonus = 0,
  defBonus = 0,
  position = 'atk',
  compact = false,
  selected = false,
  readyToAttack = false,
  tributeHighlight = false,
  onClick,
  disabled = false,
}: GameCardViewProps) {
  const isAr = lang === 'ar';
  const rMeta = RARITY_META[card.rarity];
  const el = ELEMENT_COLORS[card.element];
  const shownAtk = card.atk + atkBonus;
  const shownDef = card.def + defBonus;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`group relative flex flex-col justify-between overflow-hidden rounded-xl border-2 bg-gradient-to-b text-start text-white shadow-lg transition-all duration-150 ${
        rMeta.border
      } ${rMeta.frameBg} ${rMeta.glow} ${
        compact ? 'h-32 w-24 p-1.5 sm:h-36 sm:w-28' : 'h-48 w-34 p-2 sm:h-52 sm:w-36'
      } ${selected ? '-translate-y-2 scale-105 ring-2 ring-amber-300' : ''} ${
        readyToAttack ? 'ring-2 ring-emerald-400 shadow-emerald-400/35' : ''
      } ${tributeHighlight ? 'animate-pulse ring-4 ring-orange-400 shadow-orange-500/50' : ''} ${
        onClick && !disabled ? 'cursor-pointer hover:-translate-y-1 hover:brightness-110' : ''
      } ${position === 'def' ? 'rotate-90 sm:rotate-0' : ''} ${disabled ? 'opacity-60' : ''}`}
    >
      {/* Top Name + Element dot */}
      <div className="flex items-start justify-between gap-1">
        <span
          className={`truncate font-bold leading-tight text-white ${
            compact ? 'text-[9px] sm:text-[10px]' : 'text-[11px]'
          }`}
        >
          {isAr ? card.nameAr : card.nameEn}
        </span>
        <span
          className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-white/50"
          style={{ backgroundColor: el.hex }}
          title={isAr ? el.labelAr : el.labelEn}
        />
      </div>

      {/* Stars & Tribute tag */}
      {card.kind === 'monster' ? (
        <div className="flex items-center justify-between gap-0.5">
          <div className="flex items-center">
            {Array.from({ length: Math.min(card.stars, 8) }).map((_, i) => (
              <Star
                key={i}
                className={`${compact ? 'h-2 w-2' : 'h-2.5 w-2.5'} fill-amber-300 text-amber-300`}
              />
            ))}
          </div>
          {card.tributes > 0 && (
            <span className="rounded bg-rose-600/90 px-1 text-[8px] font-black text-white">
              {isAr ? `تضحية ${card.tributes}` : `T${card.tributes}`}
            </span>
          )}
        </div>
      ) : (
        <span className="inline-flex w-fit rounded bg-emerald-500/90 px-1.5 py-0.5 text-[8px] font-black text-slate-950">
          {isAr ? 'سحر' : 'SPELL'}
        </span>
      )}

      {/* Art Emblem Box */}
      <div
        className={`relative mx-auto my-0.5 flex w-full items-center justify-center rounded-lg border border-white/15 bg-black/35 ${
          compact ? 'h-12 p-1.5 sm:h-14' : 'h-20 p-2.5 sm:h-24'
        }`}
      >
        {renderArtIcon(card.artKey, el.hex)}
        {position === 'def' && (
          <span className="absolute bottom-0.5 end-0.5 rounded bg-sky-500 px-1 text-[8px] font-black text-slate-950">
            DEF
          </span>
        )}
      </div>

      {/* Description (full card only) */}
      {!compact && (
        <p className="line-clamp-2 min-h-[24px] text-[9px] leading-snug text-slate-200">
          {isAr ? card.descAr : card.descEn}
        </p>
      )}

      {/* Stats Footer */}
      {card.kind === 'monster' ? (
        <div
          className={`flex items-center justify-between rounded-md bg-black/45 px-1.5 py-0.5 font-mono font-bold ${
            compact ? 'text-[9px]' : 'text-[10px]'
          }`}
        >
          <span className={atkBonus > 0 ? 'text-emerald-300' : 'text-amber-300'}>
            ⚔{shownAtk}
          </span>
          <span className={defBonus > 0 ? 'text-cyan-300' : 'text-sky-200'}>
            🛡{shownDef}
          </span>
        </div>
      ) : (
        <div className="rounded-md bg-emerald-500/20 px-1 py-0.5 text-center text-[8px] font-bold text-emerald-200">
          {isAr ? 'تفعيل فوري' : 'Instant Effect'}
        </div>
      )}

      {/* Rarity strip */}
      <div className={`mt-0.5 rounded px-1 py-px text-center text-[7px] font-black uppercase ${rMeta.badgeBg}`}>
        {isAr ? rMeta.labelAr : rMeta.labelEn}
      </div>
    </button>
  );
}
