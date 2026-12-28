import type { ProductId } from './supermarketData';

interface ProductIconProps {
  productId: ProductId;
  className?: string;
}

export function ProductIcon({ productId, className = 'h-7 w-7' }: ProductIconProps) {
  switch (productId) {
    case 'bread':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="4" y="16" width="32" height="16" rx="8" fill="#d97706" stroke="#78350f" strokeWidth="1.8" />
          <path d="M10 18c0-6 20-6 20 0" fill="#f59e0b" />
          <path d="M13 18l3 6M20 17l2 7M27 18l-2 6" stroke="#fef3c7" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="6" y="27" width="28" height="4" rx="2" fill="#92400e" opacity="0.45" />
        </svg>
      );

    case 'milk':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M11 14L15 7H25L29 14V34C29 35.1 28.1 36 27 36H13C11.9 36 11 35.1 11 34V14Z" fill="#f8fafc" stroke="#0369a1" strokeWidth="1.8" />
          <path d="M11 14H29L25 7H15L11 14Z" fill="#38bdf8" stroke="#0369a1" strokeWidth="1.6" />
          <rect x="12" y="20" width="16" height="11" rx="2" fill="#0ea5e9" />
          <path d="M20 22C20 22 17 25.5 17 27.2C17 28.8 18.3 30 20 30C21.7 30 23 28.8 23 27.2C23 25.5 20 22 20 22Z" fill="#ffffff" />
          <rect x="17" y="5" width="6" height="3" rx="1" fill="#0284c7" />
        </svg>
      );

    case 'cereal':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="8" y="5" width="24" height="31" rx="3" fill="#f59e0b" stroke="#9a3412" strokeWidth="1.8" />
          <rect x="10" y="7" width="20" height="7" rx="1.5" fill="#ef4444" />
          <path d="M12 22C12 27.5 15.6 31 20 31C24.4 31 28 27.5 28 22H12Z" fill="#ffffff" stroke="#9a3412" strokeWidth="1.2" />
          <circle cx="16" cy="21" r="2.2" fill="#fde047" />
          <circle cx="20.5" cy="20" r="2.2" fill="#fb923c" />
          <circle cx="24.5" cy="21" r="2.2" fill="#fde047" />
        </svg>
      );

    case 'juice':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="16" y="4" width="8" height="4" rx="1.2" fill="#ea580c" />
          <path d="M16 8H24L27 15V33C27 34.7 25.7 36 24 36H16C14.3 36 13 34.7 13 33V15L16 8Z" fill="#fb923c" stroke="#9a3412" strokeWidth="1.8" />
          <rect x="13.5" y="19" width="13" height="10" fill="#fef08a" />
          <circle cx="20" cy="24" r="3.8" fill="#f97316" />
          <path d="M20 20.2C20 19 21.5 18 22.8 18.6" stroke="#16a34a" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case 'pasta':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="8" y="6" width="24" height="29" rx="3" fill="#1d4ed8" stroke="#1e3a8a" strokeWidth="1.8" />
          <rect x="11" y="14" width="18" height="14" rx="2" fill="#1e293b" />
          <path d="M14 15V27M17.5 15V27M21 15V27M24.5 15V27" stroke="#facc15" strokeWidth="2.1" strokeLinecap="round" />
          <rect x="12" y="8.5" width="16" height="3.5" rx="1" fill="#facc15" />
        </svg>
      );

    case 'water':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="16" y="4" width="8" height="4" rx="1" fill="#0284c7" />
          <path d="M16 8H24L26 14V33C26 34.7 24.7 36 23 36H17C15.3 36 14 34.7 14 33V14L16 8Z" fill="#bae6fd" stroke="#0369a1" strokeWidth="1.8" />
          <rect x="14.2" y="19" width="11.6" height="8" fill="#0ea5e9" />
          <path d="M16 23Q18 21 20 23T24 23" fill="none" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M17.5 14V31" stroke="#ffffff" strokeWidth="1.6" opacity="0.6" strokeLinecap="round" />
        </svg>
      );

    case 'eggs':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="4" y="18" width="32" height="15" rx="4" fill="#d6d3d1" stroke="#78716c" strokeWidth="1.8" />
          <ellipse cx="12" cy="18" rx="4.5" ry="6" fill="#fef3c7" stroke="#a8a29e" strokeWidth="1.3" />
          <ellipse cx="20" cy="16.5" rx="4.8" ry="6.4" fill="#fffbeb" stroke="#a8a29e" strokeWidth="1.3" />
          <ellipse cx="28" cy="18" rx="4.5" ry="6" fill="#fef3c7" stroke="#a8a29e" strokeWidth="1.3" />
          <rect x="6" y="25" width="28" height="4" rx="2" fill="#a8a29e" opacity="0.55" />
        </svg>
      );

    case 'cookies':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <circle cx="20" cy="20" r="13.5" fill="#d97706" stroke="#78350f" strokeWidth="1.8" />
          <circle cx="15" cy="15" r="2.2" fill="#451a03" />
          <circle cx="25" cy="16" r="2" fill="#451a03" />
          <circle cx="20" cy="21" r="2.3" fill="#451a03" />
          <circle cx="14.5" cy="25" r="1.9" fill="#451a03" />
          <circle cx="26" cy="25.5" r="2.1" fill="#451a03" />
          <circle cx="20.5" cy="12" r="1.5" fill="#451a03" />
        </svg>
      );

    case 'cheese':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M5 27L22 10L35 19V30H5V27Z" fill="#facc15" stroke="#a16207" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M5 27L22 10L35 19L5 27Z" fill="#fef08a" stroke="#a16207" strokeWidth="1.2" strokeLinejoin="round" />
          <circle cx="14" cy="25.5" r="2.4" fill="#d97706" opacity="0.7" />
          <circle cx="24" cy="25" r="3" fill="#d97706" opacity="0.7" />
          <circle cx="30" cy="23.5" r="1.9" fill="#d97706" opacity="0.7" />
        </svg>
      );

    case 'coffee':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="12" y="6" width="16" height="5" rx="2" fill="#d6a46c" stroke="#451a03" strokeWidth="1.6" />
          <rect x="9" y="11" width="22" height="24" rx="4" fill="#5c2d16" stroke="#290f02" strokeWidth="1.8" />
          <rect x="11" y="17" width="18" height="11" rx="2" fill="#fef3c7" />
          <ellipse cx="20" cy="22.5" rx="4.2" ry="3" fill="#451a03" />
          <path d="M16 22.5C18.5 21.5 21.5 23.5 24 22.5" stroke="#d6a46c" strokeWidth="1.2" fill="none" />
        </svg>
      );

    case 'chocolate':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="9" y="6" width="22" height="28" rx="2.5" fill="#6b21a8" stroke="#3b0764" strokeWidth="1.8" />
          <rect x="10" y="7" width="20" height="11" fill="#7c3aed" />
          <rect x="11" y="16" width="18" height="16" fill="#451a03" />
          <path d="M11 21.5H29M11 27H29M17 16V32M23 16V32" stroke="#78350f" strokeWidth="1.4" />
          <rect x="12" y="10" width="16" height="3.5" rx="1" fill="#fde047" />
        </svg>
      );

    case 'olive_oil':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="16.5" y="3" width="7" height="5" rx="1" fill="#92400e" />
          <path d="M17 8H23L26.5 16V33C26.5 34.7 25.2 36 23.5 36H16.5C14.8 36 13.5 34.7 13.5 33V16L17 8Z" fill="#4d7c0f" stroke="#1a2e05" strokeWidth="1.8" />
          <rect x="14" y="20" width="12" height="10" fill="#fef9c3" />
          <ellipse cx="20" cy="25" rx="3" ry="3.8" fill="#65a30d" />
          <circle cx="19" cy="23.8" r="0.9" fill="#bef264" />
        </svg>
      );
  }
}
