import React from 'react';
import { FoodVisualKind } from '../../simulation/catalog';

interface FoodIllustrationSvgProps {
  kind: FoodVisualKind;
  className?: string;
}

export const FoodIllustrationSvg: React.FC<FoodIllustrationSvgProps> = ({
  kind,
  className = 'h-14 w-14',
}) => {
  switch (kind) {
    case 'burger':
    case 'cheeseburger': {
      const isCheese = kind === 'cheeseburger';
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="34" r="26" fill="#1d2638" />
          <path d="M14 28c0-10 8-15 18-15s18 5 18 15H14z" fill="#e09f5a" />
          <ellipse cx="24" cy="20" rx="1.5" ry="1" fill="#fde68a" />
          <ellipse cx="34" cy="18" rx="1.5" ry="1" fill="#fde68a" />
          <ellipse cx="40" cy="22" rx="1.5" ry="1" fill="#fde68a" />
          <path d="M13 30c4-2 8 2 12 0s8 2 13 0 8 2 13 0" stroke="#4ade80" strokeWidth="3" fill="none" strokeLinecap="round" />
          {isCheese && (
            <polygon points="15,33 49,33 44,39 32,35 20,39" fill="#fbbf24" />
          )}
          <rect x="13" y="34" width="38" height="7" rx="3.5" fill={isCheese ? '#5c3322' : '#c97a3e'} />
          <rect x="15" y="43" width="34" height="7" rx="3" fill="#d9924c" />
        </svg>
      );
    }

    case 'pizza':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="26" fill="#1d2638" />
          <path d="M32 10L54 48a34 34 0 01-44 0L32 10z" fill="#fcd34d" />
          <path d="M12 45a34 34 0 0040 0l2 4a38 38 0 01-44 0l2-4z" fill="#d97706" />
          <circle cx="32" cy="27" r="3.4" fill="#dc2626" />
          <circle cx="25" cy="38" r="3.2" fill="#dc2626" />
          <circle cx="39" cy="39" r="3.2" fill="#dc2626" />
          <circle cx="32" cy="34" r="1.8" fill="#16a34a" />
        </svg>
      );

    case 'fries':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="26" fill="#1d2638" />
          <rect x="20" y="13" width="4.5" height="22" rx="1.5" fill="#fbbf24" transform="rotate(-8 22 24)" />
          <rect x="26" y="11" width="4.5" height="24" rx="1.5" fill="#f59e0b" />
          <rect x="32" y="10" width="4.5" height="25" rx="1.5" fill="#fcd34d" />
          <rect x="38" y="13" width="4.5" height="22" rx="1.5" fill="#f59e0b" transform="rotate(8 40 24)" />
          <path d="M18 30h28l-4 22H22l-4-22z" fill="#ef4444" />
          <path d="M24 38h16v6H24z" fill="#ffad66" rx="1" />
        </svg>
      );

    case 'sandwich':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="26" fill="#1d2638" />
          <polygon points="12,38 34,16 52,38" fill="#e5b873" />
          <line x1="13" y1="39" x2="51" y2="39" stroke="#4ade80" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="14" y1="42" x2="50" y2="42" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" />
          <rect x="13" y="44" width="38" height="5" rx="2" fill="#d99a54" />
        </svg>
      );

    case 'nachos':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="26" fill="#1d2638" />
          <polygon points="14,44 25,20 34,44" fill="#f59e0b" />
          <polygon points="26,44 38,18 48,44" fill="#fbbf24" />
          <polygon points="20,46 32,26 42,46" fill="#fcd34d" />
          <circle cx="31" cy="35" r="2.2" fill="#ef4444" />
          <circle cx="38" cy="38" r="2" fill="#16a34a" />
          <path d="M14 44h36l-5 7H19l-5-7z" fill="#334155" />
        </svg>
      );

    case 'salad':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="26" fill="#1d2638" />
          <circle cx="24" cy="30" r="8" fill="#22c55e" />
          <circle cx="38" cy="29" r="8" fill="#16a34a" />
          <circle cx="31" cy="25" r="7" fill="#4ade80" />
          <circle cx="26" cy="28" r="2.4" fill="#ef4444" />
          <circle cx="37" cy="26" r="2.2" fill="#ef4444" />
          <rect x="28" y="29" width="11" height="4" rx="2" fill="#d97706" transform="rotate(-12 33 31)" />
          <path d="M13 33h38a19 19 0 01-38 0z" fill="#e2e8f0" />
        </svg>
      );

    case 'meal':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="26" fill="#1d2638" />
          <ellipse cx="32" cy="36" rx="21" ry="15" fill="#e2e8f0" />
          <ellipse cx="26" cy="35" rx="9" ry="6" fill="#b45309" />
          <line x1="21" y1="33" x2="31" y2="33" stroke="#78350f" strokeWidth="1.5" />
          <line x1="22" y1="37" x2="30" y2="37" stroke="#78350f" strokeWidth="1.5" />
          <circle cx="40" cy="33" r="5" fill="#fef3c7" />
          <circle cx="38" cy="41" r="4" fill="#22c55e" />
        </svg>
      );

    case 'hot-coffee':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="26" fill="#1d2638" />
          <path d="M24 18c0-3 3-4 2-7M33 17c0-3 3-4 2-7" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" fill="none" />
          <path d="M18 24h24v16a10 10 0 01-10 10h-4a10 10 0 01-10-10V24z" fill="#f8fafc" />
          <path d="M42 27h4a5 5 0 010 10h-4" stroke="#f8fafc" strokeWidth="3" fill="none" />
          <ellipse cx="30" cy="24" rx="12" ry="3" fill="#78350f" />
        </svg>
      );

    case 'cold-coffee':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="26" fill="#1d2638" />
          <line x1="36" y1="10" x2="31" y2="26" stroke="#39d7e8" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M21 20h22l-3 30H24l-3-30z" fill="#6f4e37" stroke="#cbd5e1" strokeWidth="1.6" />
          <rect x="25" y="24" width="6" height="6" rx="1" fill="#e0f2fe" opacity="0.7" />
          <rect x="33" y="28" width="5" height="5" rx="1" fill="#e0f2fe" opacity="0.65" />
          <ellipse cx="32" cy="20" rx="11" ry="2.5" fill="#fef3c7" />
        </svg>
      );

    case 'juice':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="26" fill="#1d2638" />
          <circle cx="42" cy="21" r="5" fill="#fb923c" stroke="#fed7aa" strokeWidth="1.5" />
          <line x1="34" y1="10" x2="31" y2="25" stroke="#4ade80" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M22 21h20l-2.5 29h-15L22 21z" fill="#ffad66" stroke="#fff7ed" strokeWidth="1.4" />
        </svg>
      );

    case 'milkshake':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="26" fill="#1d2638" />
          <line x1="37" y1="9" x2="32" y2="23" stroke="#ffad66" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M21 24h22l-3.5 26h-15L21 24z" fill="#f9a8d4" />
          <path d="M20 24c0-5 5-8 12-8s12 3 12 8H20z" fill="#fff1f2" />
          <circle cx="31" cy="14" r="3" fill="#ef4444" />
        </svg>
      );

    case 'soda':
    default:
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="26" fill="#1d2638" />
          <rect x="22" y="16" width="20" height="34" rx="4" fill="#0284c7" />
          <rect x="22" y="25" width="20" height="12" fill="#39d7e8" />
          <ellipse cx="32" cy="16" rx="10" ry="2.2" fill="#cbd5e1" />
        </svg>
      );
  }
};
