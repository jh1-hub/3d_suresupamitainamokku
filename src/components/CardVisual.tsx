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
}

function CardIllustration({
  motif,
  type,
  upgraded,
}: {
  motif: string;
  type: CardType;
  upgraded: boolean;
}) {
  const primary =
    type === 'attack'
      ? '#f87171'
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
      ? 'radial-gradient(circle at 50% 48%, rgba(185, 28, 28, 0.45), rgba(24, 16, 28, 0.96) 78%)'
      : type === 'skill'
        ? 'radial-gradient(circle at 50% 48%, rgba(14, 116, 144, 0.45), rgba(14, 20, 34, 0.96) 78%)'
        : 'radial-gradient(circle at 50% 48%, rgba(180, 83, 9, 0.48), rgba(24, 18, 16, 0.96) 78%)';

  const renderArt = () => {
    switch (motif) {
      case 'slash':
        return (
          <g>
            <path
              d="M22 66 Q62 24 106 14"
              fill="none"
              stroke="#fecaca"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <path
              d="M18 70 Q64 34 108 20"
              fill="none"
              stroke={primary}
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.85"
            />
            <path
              d="M34 58 L76 16 L84 22 L42 64 Z"
              fill="#e2e8f0"
              stroke="#475569"
              strokeWidth="1.2"
            />
            <path d="M26 52 L48 70" stroke="#fbbf24" strokeWidth="3.5" strokeLinecap="round" />
          </g>
        );
      case 'bash':
        return (
          <g>
            <circle cx="64" cy="40" r="24" fill="none" stroke={secondary} strokeWidth="1.5" strokeDasharray="4 3" />
            <path d="M28 66 L54 40" stroke="#94a3b8" strokeWidth="5" strokeLinecap="round" />
            <path d="M48 22 L84 14 L96 40 L68 54 Z" fill="#cbd5e1" stroke="#334155" strokeWidth="1.5" />
            <path d="M84 14 L98 10 L96 40" fill={primary} opacity="0.7" />
            <path d="M74 52 L92 66 M84 44 L104 50 M62 58 L68 72" stroke="#fbbf24" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        );
      case 'whirl':
        return (
          <g>
            <path d="M18 48 C40 16, 92 16, 110 40" fill="none" stroke="#fca5a5" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M16 56 C44 26, 86 28, 106 50" fill="none" stroke={primary} strokeWidth="2" strokeLinecap="round" />
            <path d="M32 64 C56 44, 84 46, 96 62" fill="none" stroke={secondary} strokeWidth="2" strokeLinecap="round" />
            <polygon points="104,34 116,42 100,45" fill="#fef2f2" />
          </g>
        );
      case 'shield':
      case 'fortress':
        return (
          <g>
            <path
              d="M64 10 L94 22 V44 C94 59 78 69 64 74 C50 69 34 59 34 44 V22 Z"
              fill="#1e293b"
              stroke={primary}
              strokeWidth="2.5"
            />
            <path
              d="M64 17 L86 26 V43 C86 54 74 62 64 66 C54 62 42 54 42 43 V26 Z"
              fill="#0f172a"
              stroke={secondary}
              strokeWidth="1.2"
            />
            <polygon points="64,27 72,41 64,55 56,41" fill={primary} opacity="0.85" />
          </g>
        );
      case 'flame':
        return (
          <g>
            <path
              d="M64 8 C74 24 88 30 86 50 C85 63 75 72 64 72 C53 72 43 63 42 50 C40 34 52 26 56 16 C59 22 61 24 64 8 Z"
              fill="#ea580c"
              stroke="#fde047"
              strokeWidth="1.6"
            />
            <path
              d="M64 26 C70 36 76 42 75 54 C74 62 69 68 64 68 C59 68 54 62 53 54 C52 44 58 38 64 26 Z"
              fill="#fbbf24"
            />
            <circle cx="40" cy="24" r="2" fill="#fde047" />
            <circle cx="90" cy="28" r="2.2" fill="#fb923c" />
            <circle cx="84" cy="14" r="1.5" fill="#fef08a" />
          </g>
        );
      case 'lightning':
        return (
          <g>
            <polygon
              points="72,8 44,42 60,42 52,72 86,34 68,34"
              fill="#fef08a"
              stroke={primary}
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <path d="M24 28 L42 36 M88 46 L106 54" stroke="#fca5a5" strokeWidth="2" strokeLinecap="round" />
          </g>
        );
      case 'venom':
        return (
          <g>
            <path
              d="M64 12 C76 30 84 44 84 54 C84 65 75 72 64 72 C53 72 44 65 44 54 C44 44 52 30 64 12 Z"
              fill="#15803d"
              stroke="#4ade80"
              strokeWidth="2"
            />
            <circle cx="58" cy="52" r="4" fill="#bbf7d0" opacity="0.65" />
            <path d="M28 62 Q48 36 98 18" fill="none" stroke="#86efac" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        );
      case 'forge':
        return (
          <g>
            <path d="M30 56 H98 L90 70 H38 Z" fill="#475569" stroke="#cbd5e1" strokeWidth="1.5" />
            <path d="M46 42 L74 14 L86 26 L58 54 Z" fill="#94a3b8" stroke="#f8fafc" strokeWidth="1.5" />
            <path d="M36 62 L52 46" stroke="#b45309" strokeWidth="4.5" strokeLinecap="round" />
            <circle cx="82" cy="42" r="2.2" fill="#fbbf24" />
            <circle cx="94" cy="30" r="1.8" fill="#fde047" />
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
            <path d="M24 24 C44 48 84 22 104 54" fill="none" stroke="#fda4af" strokeWidth="2.2" />
          </g>
        );
      default:
        // berserk / default rune crest
        return (
          <g>
            <polygon
              points="64,10 86,28 78,66 50,66 42,28"
              fill="none"
              stroke={primary}
              strokeWidth="2"
            />
            <circle cx="64" cy="40" r="16" fill="none" stroke={secondary} strokeWidth="1.6" />
            <polygon points="64,18 72,40 64,62 56,40" fill={primary} opacity="0.85" />
          </g>
        );
    }
  };

  return (
    <div
      className="relative w-full h-[74px] rounded-md overflow-hidden border border-white/15 shadow-inner shrink-0"
      style={{ background: bgStyle }}
    >
      <svg
        className="w-full h-full"
        viewBox="0 0 128 80"
        preserveAspectRatio="xMidYMid meet"
      >
        {/* Background arcane filigree */}
        <circle cx="64" cy="40" r="34" fill="none" stroke={primary} strokeWidth="0.6" opacity="0.28" />
        <line x1="12" y1="40" x2="116" y2="40" stroke={primary} strokeWidth="0.5" opacity="0.22" />
        <line x1="64" y1="6" x2="64" y2="74" stroke={primary} strokeWidth="0.5" opacity="0.22" />
        {renderArt()}
      </svg>

      {upgraded && (
        <span className="absolute top-1 right-1.5 text-[10px] font-mono-num font-bold text-emerald-300">
          +強化
        </span>
      )}
    </div>
  );
}

function HighlightedText({ text }: { text: string }) {
  // Highlight numbers and key status words cleanly without pill clutter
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
}) => {
  const { def, name, cost, description, effect } = getCardEffective(card);

  // Dynamic text preview for damage & block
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
      ? 'from-[#2a151b] via-[#171923] to-[#111520]'
      : def.type === 'skill'
        ? 'from-[#132336] via-[#161b26] to-[#101520]'
        : 'from-[#2b2012] via-[#191922] to-[#11141e]';

  const borderClass = selected
    ? 'border-amber-400 shadow-[0_0_28px_rgba(251,191,36,0.5)] -translate-y-4'
    : playable
      ? def.type === 'attack'
        ? 'border-rose-500/75 hover:border-rose-400 hover:-translate-y-3 hover:shadow-[0_12px_24px_rgba(244,63,94,0.28)]'
        : def.type === 'skill'
          ? 'border-sky-500/75 hover:border-sky-400 hover:-translate-y-3 hover:shadow-[0_12px_24px_rgba(56,189,248,0.28)]'
          : 'border-amber-500/75 hover:border-amber-400 hover:-translate-y-3 hover:shadow-[0_12px_24px_rgba(245,158,11,0.28)]'
      : 'border-slate-700/70 opacity-60 cursor-not-allowed';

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

  return (
    <button
      type="button"
      onClick={playable ? onClick : undefined}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className={`group relative flex flex-col justify-between text-left rounded-xl border-2 bg-gradient-to-b ${frameGradient} transition-all duration-150 select-none focus-visible:outline-2 focus-visible:outline-amber-400 shrink-0 ${
        compact ? 'w-[150px] h-[206px] p-2.5' : 'w-[164px] h-[228px] p-3'
      } ${borderClass}`}
    >
      {/* Inner recessed hairline border */}
      <div className="pointer-events-none absolute inset-[3px] rounded-[9px] border border-white/10" />

      {/* Top Ribbon: Energy Gem + Title */}
      <div className="relative z-10 flex items-center gap-2 pb-1.5 border-b border-white/10">
        <span
          className={`font-mono-num shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold border shadow-md ${
            playable
              ? 'bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 border-amber-200'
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
          <div className="text-[10px] text-slate-400 leading-tight mt-0.5">
            {typeLabel}
          </div>
        </div>
      </div>

      {/* Custom SVG Artwork */}
      <div className="relative z-10 my-1.5">
        <CardIllustration motif={def.motif} type={def.type} upgraded={card.upgraded} />
      </div>

      {/* Engraved Card Description */}
      <div className="relative z-10 flex-1 flex items-center justify-center px-1 rounded bg-black/25 border border-white/5">
        <p className="text-[11px] leading-relaxed text-slate-200 text-center">
          <HighlightedText text={computedDescription} />
        </p>
      </div>

      {/* Bottom Metadata Line */}
      <div className="relative z-10 pt-1.5 mt-1 flex items-center justify-between text-[10px] text-slate-400">
        <span className={def.rarity === 'rare' ? 'text-amber-300 font-medium' : ''}>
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
              <span className="font-mono-num text-slate-500">[{shortcutNum}]</span>
            )}
          </span>
        )}
      </div>
    </button>
  );
};
