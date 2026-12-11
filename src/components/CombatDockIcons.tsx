import React from 'react';

interface EnergyOrbProps {
  energy: number;
  maxEnergy: number;
  previewCost: number;
}

export const EnergyOrb: React.FC<EnergyOrbProps> = ({
  energy,
  maxEnergy,
  previewCost,
}) => {
  const totalSlots = Math.max(maxEnergy, energy);
  const hasEnergy = energy > 0;

  return (
    <div
      title={`エナジー ${energy} / ${maxEnergy}`}
      className="relative w-24 h-24 shrink-0 flex items-center justify-center select-none"
    >
      {/* Ornate Arcane Sun/Bezel SVG */}
      <svg className="absolute inset-0 w-full h-full" viewBox="0 0 96 96">
        <defs>
          <radialGradient id="orbCoreGrad" cx="42%" cy="35%" r="60%">
            <stop
              offset="0%"
              stopColor={hasEnergy ? '#fef08a' : '#475569'}
            />
            <stop
              offset="45%"
              stopColor={hasEnergy ? '#f59e0b' : '#1e293b'}
            />
            <stop
              offset="100%"
              stopColor={hasEnergy ? '#9a3412' : '#0f172a'}
            />
          </radialGradient>
        </defs>

        {/* Outer Dark Iron Ring */}
        <circle
          cx="48"
          cy="50"
          r="38"
          fill="#0b0f19"
          stroke="#b45309"
          strokeWidth="2.5"
        />
        {/* Cardinal Brass Studs */}
        <polygon points="48,6 52,14 44,14" fill="#fbbf24" />
        <polygon points="48,94 52,86 44,86" fill="#d97706" />
        <polygon points="4,50 12,46 12,54" fill="#d97706" />
        <polygon points="92,50 84,46 84,54" fill="#d97706" />

        {/* Molten Energy Core */}
        <circle
          cx="48"
          cy="50"
          r="30"
          fill="url(#orbCoreGrad)"
          stroke={hasEnergy ? '#fde047' : '#334155'}
          strokeWidth="1.5"
        />
        {/* Glossy Glass Specular Highlight */}
        <ellipse
          cx="39"
          cy="38"
          rx="12"
          ry="6"
          transform="rotate(-24 39 38)"
          fill="#ffffff"
          opacity={hasEnergy ? '0.35' : '0.1'}
        />
      </svg>

      {/* Embedded Top Energy Crystal Pips */}
      <div className="absolute -top-1 inset-x-0 flex items-center justify-center gap-1.5 z-10">
        {Array.from({ length: totalSlots }).map((_, i) => {
          const active = i < energy;
          const willSpend =
            active &&
            previewCost > 0 &&
            energy >= previewCost &&
            i >= energy - previewCost;
          return (
            <span
              key={i}
              className={`w-3 h-3 rotate-45 border transition-all ${
                willSpend
                  ? 'bg-rose-400 border-rose-100 scale-115 shadow-[0_0_8px_rgba(251,113,133,0.95)]'
                  : active
                    ? 'bg-amber-300 border-amber-100 shadow-[0_0_8px_rgba(253,224,71,0.9)]'
                    : 'bg-slate-900 border-slate-600'
              }`}
            />
          );
        })}
      </div>

      {/* Crisp Centered Fraction */}
      <div className="relative z-10 mt-1 font-mono-num font-bold leading-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
        <span className="text-2xl text-white">{energy}</span>
        <span className="text-sm text-amber-100/90">/{maxEnergy}</span>
      </div>
    </div>
  );
};

interface PileDeckIconProps {
  kind: 'draw' | 'discard';
  count: number;
  onClick: () => void;
}

export const PileDeckIcon: React.FC<PileDeckIconProps> = ({
  kind,
  count,
  onClick,
}) => {
  const isDraw = kind === 'draw';
  const title = isDraw ? `山札 (${count}枚)` : `捨札 (${count}枚)`;

  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title}
      className="group relative w-[72px] h-[88px] shrink-0 flex items-center justify-center cursor-pointer transition-transform hover:-translate-y-1.5 active:scale-95 focus-visible:outline-2 focus-visible:outline-amber-400"
    >
      <svg className="w-full h-full drop-shadow-[0_8px_14px_rgba(0,0,0,0.75)]" viewBox="0 0 72 88">
        {/* Bottom Stacked Cards (3D Depth) */}
        <rect
          x="14"
          y="14"
          width="48"
          height="66"
          rx="6"
          fill={isDraw ? '#0f172a' : '#1c1216'}
          stroke={isDraw ? '#334155' : '#4c1d24'}
          strokeWidth="1.5"
        />
        <rect
          x="10"
          y="10"
          width="48"
          height="66"
          rx="6"
          fill={isDraw ? '#172554' : '#2a161d'}
          stroke={isDraw ? '#38bdf8' : '#9f1239'}
          strokeWidth="1.2"
          opacity="0.75"
        />
        {/* Top Card Back */}
        <rect
          x="6"
          y="6"
          width="48"
          height="66"
          rx="6"
          fill={isDraw ? '#1e293b' : '#27171d'}
          stroke={isDraw ? '#7dd3fc' : '#fb7185'}
          strokeWidth="2"
        />
        {/* Inner Filigree Frame */}
        <rect
          x="11"
          y="11"
          width="38"
          height="56"
          rx="3"
          fill="none"
          stroke={isDraw ? '#38bdf8' : '#f43f5e'}
          strokeWidth="1"
          opacity="0.5"
        />
        {isDraw ? (
          /* Draw Pile: Ascending Arcane Spire Sigil */
          <g>
            <polygon
              points="30,22 40,39 30,56 20,39"
              fill="#0284c7"
              stroke="#bae6fd"
              strokeWidth="1.5"
            />
            <circle cx="30" cy="39" r="4" fill="#e0f2fe" />
          </g>
        ) : (
          /* Discard Pile: Spiral Ash / Crypt Seal */
          <g>
            <circle
              cx="30"
              cy="39"
              r="12"
              fill="none"
              stroke="#fda4af"
              strokeWidth="1.8"
              strokeDasharray="5 3"
            />
            <path
              d="M23 32 L37 46 M37 32 L23 46"
              stroke="#fb7185"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </g>
        )}
      </svg>

      {/* Crisp Corner Count Medallion */}
      <span
        className={`absolute -bottom-0.5 -right-0.5 min-w-[26px] h-[26px] px-1.5 rounded-full border-2 flex items-center justify-center font-mono-num text-xs font-bold shadow-md ${
          isDraw
            ? 'bg-sky-950 border-sky-400 text-sky-100'
            : 'bg-rose-950 border-rose-400 text-rose-100'
        }`}
      >
        {count}
      </span>
    </button>
  );
};
