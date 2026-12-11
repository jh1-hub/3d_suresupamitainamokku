import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Flame, Hammer, Layers, Sparkles, Trash2, X } from 'lucide-react';
import { CARDS, getCardEffective } from '../game/catalog';
import { CardInstance, CardType } from '../game/types';
import { CardVisual } from './CardVisual';

export type DeckModalMode =
  | 'deck'
  | 'draw'
  | 'discard'
  | 'upgrade'
  | 'remove'
  | 'event_upgrade'
  | 'event_remove';

interface DeckModalProps {
  mode: DeckModalMode;
  title: string;
  subtitle?: string;
  cards: CardInstance[];
  selectableFilter?: (card: CardInstance) => boolean;
  onSelectCard?: (card: CardInstance) => void;
  onClose: () => void;
}

function getUpgradeDeltaText(card: CardInstance): string | undefined {
  if (card.upgraded) return undefined;
  const def = CARDS[card.defId];
  if (!def) return undefined;
  const parts: string[] = [];
  if (def.upgradedCost !== undefined && def.upgradedCost !== def.cost) {
    parts.push(`コスト ${def.cost}→${def.upgradedCost}`);
  }
  const base = def.effect;
  const upg = def.upgradedEffect;
  if (upg.damage !== undefined && upg.damage !== base.damage) {
    parts.push(`威力 ${base.damage ?? 0}→${upg.damage}`);
  }
  if (upg.block !== undefined && upg.block !== base.block) {
    parts.push(`防御 ${base.block ?? 0}→${upg.block}`);
  }
  if (upg.draw !== undefined && upg.draw !== base.draw) {
    parts.push(`ドロー ${base.draw ?? 0}→${upg.draw}`);
  }
  if (upg.applyVulnerable !== undefined && upg.applyVulnerable !== base.applyVulnerable) {
    parts.push(`脆弱 ${base.applyVulnerable ?? 0}→${upg.applyVulnerable}`);
  }
  if (upg.applyWeak !== undefined && upg.applyWeak !== base.applyWeak) {
    parts.push(`弱体 ${base.applyWeak ?? 0}→${upg.applyWeak}`);
  }
  if (upg.applyPoison !== undefined && upg.applyPoison !== base.applyPoison) {
    parts.push(`毒 ${base.applyPoison ?? 0}→${upg.applyPoison}`);
  }
  if (upg.gainStrength !== undefined && upg.gainStrength !== base.gainStrength) {
    parts.push(`筋力 ${base.gainStrength ?? 0}→${upg.gainStrength}`);
  }
  if (upg.gainMetallicize !== undefined && upg.gainMetallicize !== base.gainMetallicize) {
    parts.push(`鋼鉄 ${base.gainMetallicize ?? 0}→${upg.gainMetallicize}`);
  }
  if (upg.energy !== undefined && upg.energy !== base.energy) {
    parts.push(`エナジー +${upg.energy}`);
  }
  return parts.length > 0 ? parts.slice(0, 2).join(' · ') : '効果強化';
}

function ModeEmblem({ mode }: { mode: DeckModalMode }) {
  if (mode === 'draw') {
    return (
      <div className="w-10 h-10 rounded-xl bg-sky-950/90 border border-sky-400/60 flex items-center justify-center shrink-0 shadow-inner">
        <svg className="w-6 h-6" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="7" y="5" width="12" height="15" rx="2" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.5" />
          <rect x="4" y="3" width="12" height="15" rx="2" fill="#172554" stroke="#7dd3fc" strokeWidth="1.6" />
          <polygon points="10,7 13,10.5 10,14 7,10.5" fill="#bae6fd" />
        </svg>
      </div>
    );
  }
  if (mode === 'discard') {
    return (
      <div className="w-10 h-10 rounded-xl bg-rose-950/90 border border-rose-400/60 flex items-center justify-center shrink-0 shadow-inner">
        <svg className="w-6 h-6" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="8" fill="none" stroke="#fda4af" strokeWidth="1.6" strokeDasharray="4 2.5" />
          <path d="M8.5 8.5 L15.5 15.5 M15.5 8.5 L8.5 15.5" stroke="#fb7185" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
    );
  }
  if (mode === 'upgrade' || mode === 'event_upgrade') {
    return (
      <div className="w-10 h-10 rounded-xl bg-amber-950/90 border border-amber-400/70 flex items-center justify-center shrink-0 shadow-inner">
        <Hammer className="w-5 h-5 text-amber-300" />
      </div>
    );
  }
  if (mode === 'remove' || mode === 'event_remove') {
    return (
      <div className="w-10 h-10 rounded-xl bg-rose-950/90 border border-rose-500/70 flex items-center justify-center shrink-0 shadow-inner">
        <Trash2 className="w-5 h-5 text-rose-300" />
      </div>
    );
  }
  return (
    <div className="w-10 h-10 rounded-xl bg-amber-950/80 border border-amber-400/60 flex items-center justify-center shrink-0 shadow-inner">
      <Layers className="w-5 h-5 text-amber-300" />
    </div>
  );
}

export const DeckModal: React.FC<DeckModalProps> = ({
  mode,
  title,
  subtitle,
  cards,
  selectableFilter,
  onSelectCard,
  onClose,
}) => {
  const [typeFilter, setTypeFilter] = useState<'all' | CardType>('all');
  const [sortBy, setSortBy] = useState<'default' | 'cost' | 'type'>(
    mode === 'draw' ? 'type' : 'default',
  );
  const [hoveredUid, setHoveredUid] = useState<string | null>(null);

  const isUpgradeMode = mode === 'upgrade' || mode === 'event_upgrade';

  const counts = useMemo(() => {
    let attack = 0;
    let skill = 0;
    let power = 0;
    let upgraded = 0;
    let costSum = 0;
    cards.forEach((c) => {
      const eff = getCardEffective(c);
      if (eff.def.type === 'attack') attack += 1;
      else if (eff.def.type === 'skill') skill += 1;
      else power += 1;
      if (c.upgraded) upgraded += 1;
      costSum += eff.cost;
    });
    const avgCost = cards.length > 0 ? (costSum / cards.length).toFixed(1) : '0.0';
    return { attack, skill, power, upgraded, avgCost };
  }, [cards]);

  const displayedCards = useMemo(() => {
    const filtered =
      typeFilter === 'all'
        ? [...cards]
        : cards.filter((c) => CARDS[c.defId]?.type === typeFilter);

    if (sortBy === 'cost') {
      filtered.sort((a, b) => getCardEffective(a).cost - getCardEffective(b).cost);
    } else if (sortBy === 'type') {
      const order: Record<CardType, number> = { attack: 0, skill: 1, power: 2 };
      filtered.sort((a, b) => {
        const ea = getCardEffective(a);
        const eb = getCardEffective(b);
        const diff = order[ea.def.type] - order[eb.def.type];
        return diff !== 0 ? diff : ea.cost - eb.cost;
      });
    }
    return filtered;
  }, [cards, typeFilter, sortBy]);

  const hoveredUpgradeCard = useMemo(() => {
    if (!isUpgradeMode || !hoveredUid) return null;
    const found = cards.find((c) => c.uid === hoveredUid);
    if (!found || found.upgraded) return null;
    return found;
  }, [isUpgradeMode, hoveredUid, cards]);

  const accentBorder =
    mode === 'draw'
      ? 'border-sky-500/45'
      : mode === 'discard' || mode === 'remove' || mode === 'event_remove'
        ? 'border-rose-500/45'
        : 'border-amber-500/45';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/82"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`relative w-full max-w-5xl max-h-[90vh] rounded-2xl bg-gradient-to-b from-[#161c2e] via-[#0f1422] to-[#0a0d16] border-2 ${accentBorder} shadow-[0_28px_72px_rgba(0,0,0,0.88)] flex flex-col overflow-hidden`}
      >
        {/* Inner Recessed Brass Hairline */}
        <div className="pointer-events-none absolute inset-[4px] rounded-[13px] border border-amber-400/15" />

        {/* Ornate Header */}
        <div className="relative z-10 px-6 py-4 border-b border-amber-500/20 flex flex-wrap items-center justify-between gap-4 bg-[#0c101b]/70">
          <div className="flex items-center gap-3.5">
            <ModeEmblem mode={mode} />
            <div>
              <h2 className="font-display text-xl font-bold text-amber-100 tracking-wide">
                {title}
              </h2>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mt-0.5 font-mono-num">
                {subtitle ? (
                  <span className="font-sans text-slate-300">{subtitle}</span>
                ) : (
                  <>
                    <span>計 {cards.length} 枚</span>
                    <span aria-hidden="true">·</span>
                    <span>平均コスト {counts.avgCost}</span>
                    {counts.upgraded > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-emerald-300">強化済 {counts.upgraded}</span>
                      </>
                    )}
                    {mode === 'draw' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-sans text-sky-300/90">種類順に表示</span>
                      </>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="閉じる"
            className="w-9 h-9 rounded-lg bg-[#1a2236] hover:bg-[#25304d] border border-amber-500/30 text-slate-200 flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Interactive Filter & Sort Toolbar */}
        {cards.length > 0 && (
          <div className="relative z-10 px-6 py-2.5 border-b border-slate-800/80 bg-[#0d111d] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-950/90 border border-slate-800">
              {(
                [
                  { id: 'all', label: `すべて (${cards.length})` },
                  { id: 'attack', label: `アタック (${counts.attack})` },
                  { id: 'skill', label: `スキル (${counts.skill})` },
                  { id: 'power', label: `パワー (${counts.power})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTypeFilter(tab.id)}
                  className={`px-3 py-1 rounded-md text-xs font-medium font-mono-num transition-colors whitespace-nowrap cursor-pointer ${
                    typeFilter === tab.id
                      ? 'bg-amber-500/20 text-amber-200 border border-amber-400/50'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                setSortBy((prev) =>
                  prev === 'default' ? 'cost' : prev === 'cost' ? 'type' : 'default',
                )
              }
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-slate-200 cursor-pointer transition-colors"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-amber-400" />
              <span>
                並び順：
                {sortBy === 'cost' ? 'コスト順' : sortBy === 'type' ? 'タイプ順' : '取得順'}
              </span>
            </button>
          </div>
        )}

        {/* Main Card Showcase Area */}
        <div className="relative z-10 flex-1 overflow-y-auto px-6 pt-8 pb-10">
          {displayedCards.length === 0 ? (
            <div className="py-16 flex flex-col items-center justify-center text-center">
              <div className="w-16 h-16 rounded-2xl bg-slate-900/90 border border-slate-800 flex items-center justify-center mb-3">
                <Flame className="w-7 h-7 text-slate-600" />
              </div>
              <p className="text-sm font-medium text-slate-300">
                該当するカードがありません。
              </p>
              <p className="text-xs text-slate-500 mt-1">
                条件を変更するか、冒険を進めてカードを集めましょう。
              </p>
            </div>
          ) : (
            <div className="flex flex-wrap gap-5 justify-center">
              {displayedCards.map((card) => {
                const canSelect = selectableFilter ? selectableFilter(card) : false;
                return (
                  <CardVisual
                    key={card.uid}
                    card={card}
                    compact
                    playable={onSelectCard ? canSelect : true}
                    upgradeDeltaText={
                      isUpgradeMode && canSelect ? getUpgradeDeltaText(card) : undefined
                    }
                    onMouseEnter={() => setHoveredUid(card.uid)}
                    onMouseLeave={() =>
                      setHoveredUid((prev) => (prev === card.uid ? null : prev))
                    }
                    onClick={
                      onSelectCard && canSelect ? () => onSelectCard(card) : undefined
                    }
                  />
                );
              })}
            </div>
          )}
        </div>

        {/* Interactive Forge Before -> After Comparison Strip */}
        {isUpgradeMode && (
          <div className="relative z-10 px-6 py-3 border-t border-amber-500/25 bg-[#090c14] flex items-center justify-center gap-4 min-h-[54px]">
            {hoveredUpgradeCard ? (
              <div className="flex flex-wrap items-center justify-center gap-3 text-xs">
                <span className="flex items-center gap-1.5 text-amber-300 font-bold">
                  <Sparkles className="w-4 h-4" />
                  強化後プレビュー:
                </span>
                <span className="font-bold text-emerald-300">
                  {getCardEffective({ ...hoveredUpgradeCard, upgraded: true }).name}
                </span>
                <span className="text-slate-500">·</span>
                <span className="text-slate-200">
                  {getCardEffective({ ...hoveredUpgradeCard, upgraded: true }).description}
                </span>
              </div>
            ) : (
              <span className="text-xs text-slate-400">
                カードにカーソルを合わせると強化後の効果を確認できます
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
