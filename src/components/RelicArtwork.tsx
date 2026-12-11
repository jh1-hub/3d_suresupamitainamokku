import React, { useId } from 'react';

interface RelicArtworkProps {
  icon: string;
  size?: 'sm' | 'md' | 'lg';
  dimmed?: boolean;
}

const RELIC_PALETTE: Record<
  string,
  { frame: string; bg: string; glow: string; tag: string }
> = {
  blood: {
    frame: 'border-rose-400/65',
    bg: 'from-[#2e121b] via-[#1c0b12] to-[#11070b]',
    glow: 'shadow-[0_0_12px_rgba(244,63,94,0.28)]',
    tag: '血晶',
  },
  whetstone: {
    frame: 'border-amber-400/65',
    bg: 'from-[#2b2012] via-[#1a140c] to-[#100c07]',
    glow: 'shadow-[0_0_12px_rgba(245,158,11,0.28)]',
    tag: '武具',
  },
  buckler: {
    frame: 'border-sky-400/65',
    bg: 'from-[#132236] via-[#0d1624] to-[#080e17]',
    glow: 'shadow-[0_0_12px_rgba(56,189,248,0.26)]',
    tag: '護盾',
  },
  lantern: {
    frame: 'border-teal-300/65',
    bg: 'from-[#122a2c] via-[#0c1a1c] to-[#071012]',
    glow: 'shadow-[0_0_12px_rgba(45,212,191,0.28)]',
    tag: '秘宝',
  },
  fang: {
    frame: 'border-emerald-400/65',
    bg: 'from-[#11291d] via-[#0b1a13] to-[#07100b]',
    glow: 'shadow-[0_0_12px_rgba(16,185,129,0.28)]',
    tag: '毒牙',
  },
  chalice: {
    frame: 'border-purple-400/65',
    bg: 'from-[#261638] via-[#170e23] to-[#0d0815]',
    glow: 'shadow-[0_0_12px_rgba(192,132,252,0.28)]',
    tag: '聖杯',
  },
};

export const RelicGlyph: React.FC<{ icon: string; className?: string }> = ({
  icon,
  className = 'w-6 h-6',
}) => {
  const uid = useId().replace(/:/g, '');

  switch (icon) {
    case 'blood':
      return (
        <svg className={className} viewBox="0 0 36 36" aria-hidden="true">
          <defs>
            <radialGradient id={`${uid}_rb`} cx="40%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#fda4af" />
              <stop offset="42%" stopColor="#e11d48" />
              <stop offset="100%" stopColor="#4c0519" />
            </radialGradient>
            <linearGradient id={`${uid}_gold`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fde68a" />
              <stop offset="55%" stopColor="#d97706" />
              <stop offset="100%" stopColor="#78350f" />
            </linearGradient>
          </defs>
          {/* Rising flame wisps behind ampoule */}
          <path
            d="M18 3 C21 7 24 9 22 13 C25 11 27 14 25 18 C22 15 14 15 11 18 C9 14 11 11 14 13 C12 9 15 7 18 3 Z"
            fill="#fb923c"
            opacity="0.72"
          />
          {/* Bronze Vial Collar */}
          <rect
            x="14"
            y="8"
            width="8"
            height="4"
            rx="1"
            fill={`url(#${uid}_gold)`}
            stroke="#fef3c7"
            strokeWidth="0.7"
          />
          <rect x="13" y="6.5" width="10" height="2.2" rx="1" fill={`url(#${uid}_gold)`} />
          {/* Crimson Faceted Blood Drop Ampoule */}
          <path
            d="M18 11.5 C23 15.5 27.5 19.5 27.5 24.5 C27.5 29.8 23.2 33 18 33 C12.8 33 8.5 29.8 8.5 24.5 C8.5 19.5 13 15.5 18 11.5 Z"
            fill={`url(#${uid}_rb)`}
            stroke="#fb7185"
            strokeWidth="1.2"
          />
          {/* Inner Flame Core */}
          <path
            d="M18 17.5 C20.5 20.5 21.5 23.2 21 26 C20.5 28 19.2 29.2 18 29.2 C16.8 29.2 15.5 28 15 26 C14.5 23.2 15.5 20.5 18 17.5 Z"
            fill="#fef08a"
            opacity="0.88"
          />
          {/* Specular Facet Glint */}
          <path
            d="M13 20.5 Q11.5 23.5 12.6 26.5"
            fill="none"
            stroke="#ffe4e6"
            strokeWidth="1.3"
            strokeLinecap="round"
            opacity="0.85"
          />
        </svg>
      );

    case 'whetstone':
      return (
        <svg className={className} viewBox="0 0 36 36" aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}_st`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#64748b" />
              <stop offset="50%" stopColor="#334155" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
            <linearGradient id={`${uid}_bl`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f8fafc" />
              <stop offset="65%" stopColor="#94a3b8" />
              <stop offset="100%" stopColor="#475569" />
            </linearGradient>
          </defs>
          {/* Angled Beveled Whetstone Block */}
          <polygon
            points="6,21 21,9 30,15 15,27"
            fill={`url(#${uid}_st)`}
            stroke="#cbd5e1"
            strokeWidth="1.1"
            strokeLinejoin="round"
          />
          <polygon
            points="6,21 15,27 15,31.5 6,25.5"
            fill="#1e293b"
            stroke="#64748b"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          <polygon
            points="15,27 30,15 30,19.5 15,31.5"
            fill="#0f172a"
            stroke="#475569"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          {/* Glowing Etched Runes on Stone Face */}
          <path
            d="M14 19 L17 16 M18 21 L22 17 M20 14 L23 16"
            stroke="#fbbf24"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          {/* Blade Glint Across Edge & Sparks */}
          <path
            d="M10 10 L26 24"
            stroke={`url(#${uid}_bl)`}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path d="M25 7 L26.5 11 L30 9.5 L26.5 12.5 L25 16 L23.5 12.5 L20 11 L23.5 9.5 Z" fill="#fef08a" />
        </svg>
      );

    case 'buckler':
      return (
        <svg className={className} viewBox="0 0 36 36" aria-hidden="true">
          <defs>
            <radialGradient id={`${uid}_sh`} cx="38%" cy="32%" r="70%">
              <stop offset="0%" stopColor="#475569" />
              <stop offset="55%" stopColor="#1e293b" />
              <stop offset="100%" stopColor="#090d16" />
            </radialGradient>
            <linearGradient id={`${uid}_br`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fde68a" />
              <stop offset="50%" stopColor="#d97706" />
              <stop offset="100%" stopColor="#78350f" />
            </linearGradient>
          </defs>
          {/* Outer Steel & Brass Rim */}
          <circle
            cx="18"
            cy="18"
            r="13.5"
            fill={`url(#${uid}_sh)`}
            stroke={`url(#${uid}_br)`}
            strokeWidth="2.4"
          />
          {/* Inner Studded Groove */}
          <circle
            cx="18"
            cy="18"
            r="9.8"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="1"
            opacity="0.7"
          />
          {/* 4 Brass Cardinal Rivets */}
          <circle cx="18" cy="7.5" r="1.2" fill="#fcd34d" />
          <circle cx="18" cy="28.5" r="1.2" fill="#fcd34d" />
          <circle cx="7.5" cy="18" r="1.2" fill="#fcd34d" />
          <circle cx="28.5" cy="18" r="1.2" fill="#fcd34d" />
          {/* Central Raised Umbo Boss */}
          <circle
            cx="18"
            cy="18"
            r="5.2"
            fill={`url(#${uid}_br)`}
            stroke="#fef3c7"
            strokeWidth="1"
          />
          <circle cx="16.6" cy="16.5" r="1.7" fill="#fef9c3" opacity="0.85" />
        </svg>
      );

    case 'lantern':
      return (
        <svg className={className} viewBox="0 0 36 36" aria-hidden="true">
          <defs>
            <radialGradient id={`${uid}_lt`} cx="50%" cy="55%" r="55%">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="45%" stopColor="#5eead4" />
              <stop offset="100%" stopColor="#0f766e" stopOpacity="0.15" />
            </radialGradient>
            <linearGradient id={`${uid}_lg`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fde68a" />
              <stop offset="60%" stopColor="#b45309" />
              <stop offset="100%" stopColor="#78350f" />
            </linearGradient>
          </defs>
          {/* Ambient Glow Halo */}
          <circle cx="18" cy="20" r="12" fill={`url(#${uid}_lt)`} />
          {/* Handle Ring */}
          <circle cx="18" cy="6" r="2.8" fill="none" stroke={`url(#${uid}_lg)`} strokeWidth="1.8" />
          {/* Hood Cap */}
          <path
            d="M11 12.5 L18 8.2 L25 12.5 Z"
            fill={`url(#${uid}_lg)`}
            stroke="#fef3c7"
            strokeWidth="0.9"
          />
          {/* Glass Chamber */}
          <rect
            x="11.5"
            y="12.5"
            width="13"
            height="14"
            rx="2"
            fill="#042f2e"
            fillOpacity="0.72"
            stroke={`url(#${uid}_lg)`}
            strokeWidth="1.6"
          />
          {/* Cage Bars */}
          <line x1="15.5" y1="12.5" x2="15.5" y2="26.5" stroke="#d97706" strokeWidth="1.1" />
          <line x1="20.5" y1="12.5" x2="20.5" y2="26.5" stroke="#d97706" strokeWidth="1.1" />
          {/* Astral Flame Core */}
          <path
            d="M18 15 C20.4 18 21.2 21 19.8 23.5 C19 24.8 17 24.8 16.2 23.5 C14.8 21 15.6 18 18 15 Z"
            fill="#fef08a"
          />
          <path
            d="M18 17.5 C19.3 19.5 19.6 21.5 18.8 23 C18.2 23.8 17.8 23.8 17.2 23 C16.4 21.5 16.7 19.5 18 17.5 Z"
            fill="#ffffff"
          />
          {/* Brass Base */}
          <rect
            x="10"
            y="26.5"
            width="16"
            height="3.5"
            rx="1.2"
            fill={`url(#${uid}_lg)`}
            stroke="#fde68a"
            strokeWidth="0.8"
          />
        </svg>
      );

    case 'fang':
      return (
        <svg className={className} viewBox="0 0 36 36" aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}_fg`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f8fafc" />
              <stop offset="55%" stopColor="#cbd5e1" />
              <stop offset="100%" stopColor="#64748b" />
            </linearGradient>
            <radialGradient id={`${uid}_vn`} cx="45%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#a7f3d0" />
              <stop offset="55%" stopColor="#10b981" />
              <stop offset="100%" stopColor="#065f46" />
            </radialGradient>
          </defs>
          {/* Silver Socket Collar */}
          <path
            d="M8 7 L17 4.5 L20.5 11.5 L11.5 14.5 Z"
            fill="#334155"
            stroke="#94a3b8"
            strokeWidth="1.2"
          />
          <circle cx="14.5" cy="9.5" r="1.7" fill="#34d399" />
          {/* Curved Ivory Serpent Fang */}
          <path
            d="M11.5 13.5 C13.5 21 19.5 26 27 28 C22.5 22.5 19.5 17 19.2 11 Z"
            fill={`url(#${uid}_fg)`}
            stroke="#e2e8f0"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          {/* Venom Coat Edge */}
          <path
            d="M21 24 C23.5 26 25.5 27.2 27 28 C25 25.5 23.2 23 22 20.5"
            fill="none"
            stroke="#34d399"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          {/* Dripping Emerald Venom Bead */}
          <path
            d="M27.5 28.5 C29.5 30.8 30 32.8 27.5 34 C25 32.8 25.5 30.8 27.5 28.5 Z"
            fill={`url(#${uid}_vn)`}
            stroke="#a7f3d0"
            strokeWidth="0.7"
          />
        </svg>
      );

    case 'chalice':
    default:
      return (
        <svg className={className} viewBox="0 0 36 36" aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}_cg`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fde68a" />
              <stop offset="50%" stopColor="#d97706" />
              <stop offset="100%" stopColor="#78350f" />
            </linearGradient>
            <linearGradient id={`${uid}_el`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#e879f9" />
              <stop offset="100%" stopColor="#6b21a8" />
            </linearGradient>
          </defs>
          {/* Glowing Elixir Rim */}
          <ellipse cx="18" cy="9.5" rx="9" ry="2.6" fill={`url(#${uid}_el)`} stroke="#f5d0fe" strokeWidth="0.9" />
          {/* Engraved Cup Bowl */}
          <path
            d="M9 9.5 C9 18 12.5 21.5 18 22 C23.5 21.5 27 18 27 9.5 C23.5 11.2 12.5 11.2 9 9.5 Z"
            fill={`url(#${uid}_cg)`}
            stroke="#fef3c7"
            strokeWidth="1"
          />
          {/* Central Amethyst Gem */}
          <polygon
            points="18,13.5 20.6,16.5 18,19.5 15.4,16.5"
            fill="#d946ef"
            stroke="#fae8ff"
            strokeWidth="0.8"
          />
          {/* Stem & Pedestal */}
          <rect x="16.2" y="21.5" width="3.6" height="6.5" fill={`url(#${uid}_cg)`} />
          <path
            d="M11 31.5 L14 28 H22 L25 31.5 Z"
            fill={`url(#${uid}_cg)`}
            stroke="#fef3c7"
            strokeWidth="0.9"
          />
        </svg>
      );
  }
};

export const RelicMedallion: React.FC<RelicArtworkProps> = ({
  icon,
  size = 'md',
  dimmed = false,
}) => {
  const pal = RELIC_PALETTE[icon] || RELIC_PALETTE.chalice;
  const boxSize =
    size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-12 h-12' : 'w-10 h-10';
  const svgSize =
    size === 'sm' ? 'w-5 h-5' : size === 'lg' ? 'w-8 h-8' : 'w-7 h-7';

  return (
    <div
      className={`relative ${boxSize} rounded-lg bg-gradient-to-b ${pal.bg} border-2 ${
        dimmed ? 'border-slate-700 grayscale opacity-55' : `${pal.frame} ${pal.glow}`
      } flex items-center justify-center shrink-0 shadow-inner`}
    >
      {/* Corner Brass Rivet Accents */}
      <span className="pointer-events-none absolute top-0.5 left-0.5 w-1 h-1 rounded-[1px] bg-amber-300/60" />
      <span className="pointer-events-none absolute top-0.5 right-0.5 w-1 h-1 rounded-[1px] bg-amber-300/60" />
      <span className="pointer-events-none absolute bottom-0.5 left-0.5 w-1 h-1 rounded-[1px] bg-amber-300/60" />
      <span className="pointer-events-none absolute bottom-0.5 right-0.5 w-1 h-1 rounded-[1px] bg-amber-300/60" />

      <RelicGlyph icon={icon} className={svgSize} />
    </div>
  );
};

export function getRelicCategoryLabel(icon: string): string {
  return RELIC_PALETTE[icon]?.tag || '遺物';
}
