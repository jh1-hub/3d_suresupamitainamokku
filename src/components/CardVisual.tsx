import React from 'react';
import { getCardEffective } from '../game/catalog';
import { calcBlockGain, previewCardDamage } from '../game/combatMath';
import { CardInstance, CardType, EnemyInstance, StatusEffects } from '../game/types';

interface CardVisualProps {
  card: CardInstance;
  playable?: boolean;
  selected?: boolean;
  playerStatuses?: StatusEffects;
  playerBlock?: number;
  hoveredEnemy?: EnemyInstance;
  compact?: boolean;
  shortcutNum?: number;
  onClick?: () => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  footerLabel?: string;
  upgradeDeltaText?: string;
}

function CardIllustration({
  motif,
  type,
  upgraded,
  rarity,
}: {
  motif: string;
  type: CardType;
  upgraded: boolean;
  rarity: string;
}) {
  const primary =
    type === 'attack'
      ? '#fb7185'
      : type === 'skill'
        ? '#38bdf8'
        : '#fbbf24';
  const secondary =
    type === 'attack'
      ? '#fb923c'
      : type === 'skill'
        ? '#818cf8'
        : '#f59e0b';
  const bgStyle =
    type === 'attack'
      ? 'radial-gradient(circle at 50% 45%, rgba(190, 24, 54, 0.52), rgba(20, 14, 24, 0.98) 78%)'
      : type === 'skill'
        ? 'radial-gradient(circle at 50% 45%, rgba(14, 116, 164, 0.52), rgba(12, 18, 32, 0.98) 78%)'
        : 'radial-gradient(circle at 50% 45%, rgba(202, 108, 14, 0.54), rgba(22, 16, 14, 0.98) 78%)';

  const renderArt = () => {
    switch (motif) {
      case 'slash':
        return (
          <g>
            <path
              d="M20 68 Q62 22 108 12"
              fill="none"
              stroke="#fecaca"
              strokeWidth="5"
              strokeLinecap="round"
            />
            <path
              d="M16 72 Q64 34 110 20"
              fill="none"
              stroke={primary}
              strokeWidth="2.2"
              strokeLinecap="round"
              opacity="0.85"
            />
            <path
              d="M34 58 L78 14 L86 21 L42 65 Z"
              fill="#f1f5f9"
              stroke="#475569"
              strokeWidth="1.2"
            />
            <path d="M26 52 L48 70" stroke="#fbbf24" strokeWidth="3.8" strokeLinecap="round" />
          </g>
        );
      case 'bash':
        return (
          <g>
            <circle cx="64" cy="40" r="25" fill="none" stroke={secondary} strokeWidth="1.6" strokeDasharray="4 3" />
            <path d="M26 67 L54 40" stroke="#94a3b8" strokeWidth="5.5" strokeLinecap="round" />
            <path d="M48 22 L84 14 L96 40 L68 54 Z" fill="#cbd5e1" stroke="#334155" strokeWidth="1.5" />
            <path d="M84 14 L98 10 L96 40" fill={primary} opacity="0.75" />
            <path d="M74 52 L92 66 M84 44 L104 50 M62 58 L68 72" stroke="#fbbf24" strokeWidth="2.6" strokeLinecap="round" />
          </g>
        );
      case 'whirl':
        return (
          <g>
            <path d="M16 48 C40 14, 92 14, 112 40" fill="none" stroke="#fecdd3" strokeWidth="4" strokeLinecap="round" />
            <path d="M14 56 C44 26, 86 28, 108 50" fill="none" stroke={primary} strokeWidth="2.2" strokeLinecap="round" />
            <path d="M30 64 C56 44, 84 46, 98 62" fill="none" stroke={secondary} strokeWidth="2" strokeLinecap="round" />
            <polygon points="104,33 118,41 100,45" fill="#fff1f2" />
          </g>
        );
      case 'shield':
      case 'fortress':
        return (
          <g>
            <path
              d="M64 9 L96 22 V44 C96 60 79 70 64 75 C49 70 32 60 32 44 V22 Z"
              fill="#1e293b"
              stroke={primary}
              strokeWidth="2.6"
            />
            <path
              d="M64 16 L88 26 V43 C88 55 75 63 64 67 C53 63 40 55 40 43 V26 Z"
              fill="#0f172a"
              stroke={secondary}
              strokeWidth="1.3"
            />
            <polygon points="64,26 73,41 64,56 55,41" fill={primary} opacity="0.88" />
          </g>
        );
      case 'flame':
        return (
          <g>
            <path
              d="M64 7 C75 24 90 30 87 50 C86 64 76 73 64 73 C52 73 42 64 41 50 C39 34 51 25 56 15 C59 22 61 23 64 7 Z"
              fill="#ea580c"
              stroke="#fde047"
              strokeWidth="1.7"
            />
            <path
              d="M64 25 C71 36 77 42 76 54 C75 62 69 68 64 68 C59 68 53 62 52 54 C51 44 58 38 64 25 Z"
              fill="#fbbf24"
            />
            <circle cx="38" cy="24" r="2.2" fill="#fde047" />
            <circle cx="91" cy="28" r="2.4" fill="#fb923c" />
            <circle cx="85" cy="13" r="1.6" fill="#fef08a" />
          </g>
        );
      case 'lightning':
        return (
          <g>
            <polygon
              points="72,7 43,42 60,42 52,73 88,33 68,33"
              fill="#fef08a"
              stroke={primary}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path d="M22 28 L41 36 M88 46 L108 54" stroke="#fca5a5" strokeWidth="2.2" strokeLinecap="round" />
          </g>
        );
      case 'venom':
        return (
          <g>
            <path
              d="M64 11 C77 30 85 44 85 54 C85 66 76 73 64 73 C52 73 43 66 43 54 C43 44 51 30 64 11 Z"
              fill="#15803d"
              stroke="#4ade80"
              strokeWidth="2"
            />
            <circle cx="58" cy="52" r="4.2" fill="#bbf7d0" opacity="0.7" />
            <path d="M26 62 Q48 35 100 17" fill="none" stroke="#86efac" strokeWidth="2.6" strokeLinecap="round" />
          </g>
        );
      case 'forge':
        return (
          <g>
            <path d="M28 56 H100 L91 71 H37 Z" fill="#475569" stroke="#cbd5e1" strokeWidth="1.5" />
            <path d="M46 42 L75 13 L87 25 L58 54 Z" fill="#94a3b8" stroke="#f8fafc" strokeWidth="1.5" />
            <path d="M35 62 L52 45" stroke="#b45309" strokeWidth="4.8" strokeLinecap="round" />
            <circle cx="83" cy="42" r="2.4" fill="#fbbf24" />
            <circle cx="95" cy="29" r="2" fill="#fde047" />
          </g>
        );
      case 'blood':
        return (
          <g>
            <path
              d="M64 10 C78 30 88 44 88 54 C88 66 77 73 64 73 C51 73 40 66 40 54 C40 44 50 30 64 10 Z"
              fill="#9f1239"
              stroke="#fb7185"
              strokeWidth="2"
            />
            <path d="M22 24 C44 48 84 22 106 54" fill="none" stroke="#fda4af" strokeWidth="2.4" />
          </g>
        );
      default:
        return (
          <g>
            <polygon
              points="64,9 87,28 79,67 49,67 41,28"
              fill="none"
              stroke={primary}
              strokeWidth="2"
            />
            <circle cx="64" cy="40" r="16" fill="none" stroke={secondary} strokeWidth="1.7" />
            <polygon points="64,17 73,40 64,63 55,40" fill={primary} opacity="0.88" />
          </g>
        );
    }
  };

  return (
    <div
      className={`relative w-full h-[70px] rounded-md overflow-hidden border shadow-inner shrink-0 ${
        rarity === 'rare'
          ? 'border-amber-400/45'
          : upgraded
            ? 'border-emerald-400/45'
            : 'border-white/15'
      }`}
      style={{ background: bgStyle }}
    >
      <svg
        className="w-full h-full"
        viewBox="0 0 128 80"
        preserveAspectRatio="xMidYMid meet"
      >
        {/* Background arcane filigree */}
        <circle cx="64" cy="40" r="35" fill="none" stroke={primary} strokeWidth="0.7" opacity="0.3" />
        <circle cx="64" cy="40" r="24" fill="none" stroke={secondary} strokeWidth="0.5" opacity="0.22" />
        <line x1="10" y1="40" x2="118" y2="40" stroke={primary} strokeWidth="0.5" opacity="0.22" />
        <line x1="64" y1="5" x2="64" y2="75" stroke={primary} strokeWidth="0.5" opacity="0.22" />
        {/* Engraved Corner Filigree */}
        <path d="M6 12 V6 H12 M116 6 H122 V12 M6 68 V74 H12 M116 74 H122 V68" fill="none" stroke={primary} strokeWidth="1.2" opacity="0.45" />
        {renderArt()}
      </svg>

      {upgraded && (
        <span className="absolute top-1 right-1.5 px-1 rounded bg-emerald-950/90 border border-emerald-400/50 text-[10px] font-mono-num font-bold text-emerald-300">
          +強化
        </span>
      )}
    </div>
  );
}

function HighlightedText({ text }: { text: string }) {
  const tokens = text.split(/(\d+|脆弱|弱体|毒|筋力|ブロック|エナジー|廃棄)/g);
  return (
    <>
      {tokens.map((tok, i) => {
        if (/^\d+$/.test(tok)) {
          return (
            <span key={i} className="font-mono-num font-bold text-amber-300">
              {tok}
            </span>
          );
        }
        if (tok === '脆弱' || tok === '弱体') {
          return (
            <span key={i} className="font-bold text-rose-300">
              {tok}
            </span>
          );
        }
        if (tok === '毒') {
          return (
            <span key={i} className="font-bold text-emerald-300">
              {tok}
            </span>
          );
        }
        if (tok === 'ブロック') {
          return (
            <span key={i} className="font-bold text-sky-300">
              {tok}
            </span>
          );
        }
        if (tok === '筋力' || tok === 'エナジー') {
          return (
            <span key={i} className="font-bold text-amber-200">
              {tok}
            </span>
          );
        }
        if (tok === '廃棄') {
          return (
            <span key={i} className="text-slate-400">
              {tok}
            </span>
          );
        }
        return <React.Fragment key={i}>{tok}</React.Fragment>;
      })}
    </>
  );
}

export const CardVisual: React.FC<CardVisualProps> = ({
  card,
  playable = true,
  selected = false,
  playerStatuses,
  playerBlock = 0,
  hoveredEnemy,
  compact = false,
  shortcutNum,
  onClick,
  onMouseEnter,
  onMouseLeave,
  footerLabel,
  upgradeDeltaText,
}) => {
  const { def, name, cost, description, effect } = getCardEffective(card);

  let computedDescription = description;
  if (playerStatuses) {
    const dynDmg = previewCardDamage(card, playerStatuses, playerBlock, hoveredEnemy);
    if (dynDmg !== null && effect.damage !== undefined && dynDmg !== effect.damage) {
      computedDescription = computedDescription.replace(
        `${effect.damage}ダメージ`,
        `${dynDmg}ダメージ`,
      );
    } else if (effect.useBlockAsDamage && dynDmg !== null) {
      computedDescription = `現在のブロック値(${dynDmg})ダメージを与える。`;
    }
    if (effect.block !== undefined) {
      const dynBlk = calcBlockGain(effect.block, playerStatuses);
      if (dynBlk !== effect.block) {
        computedDescription = computedDescription.replace(
          `ブロックを${effect.block}`,
          `ブロックを${dynBlk}`,
        );
      }
    }
  }

  const frameGradient =
    def.type === 'attack'
      ? 'from-[#2e161d] via-[#171925] to-[#0f131d]'
      : def.type === 'skill'
        ? 'from-[#132539] via-[#151c29] to-[#0f131d]'
        : 'from-[#2f2213] via-[#1a1923] to-[#10131c]';

  const borderClass = selected
    ? 'border-amber-300 shadow-[0_0_30px_rgba(251,191,36,0.58)] -translate-y-4'
    : playable
      ? def.type === 'attack'
        ? 'border-rose-500/80 hover:border-rose-300 hover:-translate-y-3 hover:shadow-[0_14px_26px_rgba(244,63,94,0.32)]'
        : def.type === 'skill'
          ? 'border-sky-500/80 hover:border-sky-300 hover:-translate-y-3 hover:shadow-[0_14px_26px_rgba(56,189,248,0.32)]'
          : 'border-amber-500/85 hover:border-amber-300 hover:-translate-y-3 hover:shadow-[0_14px_26px_rgba(245,158,11,0.34)]'
      : 'border-slate-700/75 opacity-55 cursor-not-allowed';

  const typeLabel =
    def.type === 'attack' ? 'アタック' : def.type === 'skill' ? 'スキル' : 'パワー';

  const rarityText =
    def.rarity === 'rare'
      ? 'レア'
      : def.rarity === 'uncommon'
        ? 'アンコモン'
        : def.rarity === 'common'
          ? 'コモン'
          : '基本';

  const rarityGemColor =
    def.rarity === 'rare'
      ? 'bg-amber-400 border-amber-100 shadow-[0_0_8px_rgba(251,191,36,0.85)]'
      : def.rarity === 'uncommon'
        ? 'bg-sky-400 border-sky-100'
        : 'bg-slate-500 border-slate-300';

  return (
    <button
      type="button"
      onClick={playable ? onClick : undefined}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className={`group relative flex flex-col justify-between text-left rounded-xl border-2 bg-gradient-to-b ${frameGradient} transition-all duration-150 select-none focus-visible:outline-2 focus-visible:outline-amber-400 shrink-0 shadow-[0_10px_24px_rgba(0,0,0,0.6)] ${
        compact ? 'w-[154px] h-[222px] p-2.5' : 'w-[164px] h-[238px] p-3'
      } ${borderClass} ${onClick && playable ? 'cursor-pointer' : ''}`}
    >
      {/* Inner recessed metallic filigree border */}
      <div
        className={`pointer-events-none absolute inset-[3px] rounded-[9px] border ${
          def.rarity === 'rare'
            ? 'border-amber-400/35'
            : card.upgraded
              ? 'border-emerald-400/30'
              : 'border-white/10'
        }`}
      />

      {/* Sculpted Corner Rivets */}
      <span className="pointer-events-none absolute top-1.5 left-1.5 w-1 h-1 rounded-full bg-amber-300/40" />
      <span className="pointer-events-none absolute top-1.5 right-1.5 w-1 h-1 rounded-full bg-amber-300/40" />
      <span className="pointer-events-none absolute bottom-1.5 left-1.5 w-1 h-1 rounded-full bg-amber-300/40" />
      <span className="pointer-events-none absolute bottom-1.5 right-1.5 w-1 h-1 rounded-full bg-amber-300/40" />

      {/* Top Ribbon: Faceted Molten Energy Gem + Title */}
      <div className="relative z-10 flex items-center gap-2 pb-1.5 border-b border-white/10">
        <span
          className={`font-mono-num shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold border-2 shadow-md ${
            playable
              ? 'bg-gradient-to-b from-amber-200 via-amber-400 to-amber-600 text-slate-950 border-amber-100'
              : 'bg-slate-800 text-slate-400 border-slate-600'
          }`}
        >
          {cost}
        </span>
        <div className="min-w-0 flex-1">
          <div
            className={`text-[13px] font-bold truncate leading-tight ${
              card.upgraded ? 'text-emerald-300' : 'text-slate-50'
            }`}
          >
            {name}
          </div>
          <div className="flex items-center gap-1.5 text-[10px] text-slate-400 leading-tight mt-0.5">
            <span className={`w-1.5 h-1.5 rotate-45 border ${rarityGemColor}`} />
            <span>{typeLabel}</span>
          </div>
        </div>
      </div>

      {/* Custom SVG Artwork */}
      <div className="relative z-10 my-1.5">
        <CardIllustration
          motif={def.motif}
          type={def.type}
          upgraded={card.upgraded}
          rarity={def.rarity}
        />
      </div>

      {/* Engraved Card Description */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-1.5 rounded bg-[#080b12]/65 border border-white/8 shadow-inner">
        <p className="text-[11px] leading-relaxed text-slate-100 text-center">
          <HighlightedText text={computedDescription} />
        </p>
        {upgradeDeltaText && (
          <div className="mt-0.5 text-[10px] font-mono-num font-bold text-emerald-300 text-center">
            {upgradeDeltaText}
          </div>
        )}
      </div>

      {/* Bottom Metadata Line */}
      <div className="relative z-10 pt-1.5 mt-1 flex items-center justify-between text-[10px] text-slate-400">
        <span className={def.rarity === 'rare' ? 'text-amber-300 font-semibold' : ''}>
          {rarityText}
        </span>
        {footerLabel ? (
          <span className="font-mono-num font-bold text-amber-300">{footerLabel}</span>
        ) : (
          <span className="flex items-center gap-1.5">
            <span>
              {def.target === 'all' ? '全体' : def.target === 'single' ? '単体' : '自身'}
            </span>
            {shortcutNum !== undefined && (
              <span className="font-mono-num text-slate-400">[{shortcutNum}]</span>
            )}
          </span>
        )}
      </div>
    </button>
  );
};
