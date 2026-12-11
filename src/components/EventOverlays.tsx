import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Crown,
  Flame,
  Gift,
  Hammer,
  Heart,
  HelpCircle,
  Home,
  RotateCcw,
  Settings,
  ShoppingBag,
  Skull,
  Trash2,
} from 'lucide-react';
import { RELICS } from '../game/catalog';
import {
  CardInstance,
  MysteryEvent,
  PlayerState,
  RunStats,
  ShopItem,
} from '../game/types';
import { CardVisual } from './CardVisual';
import { getRelicCategoryLabel, RelicMedallion } from './RelicArtwork';

export const TitleOverlay: React.FC<{
  stats: RunStats;
  onStartRun: () => void;
  onOpenOptions: () => void;
  onOpenCompendium: () => void;
}> = ({ stats, onStartRun, onOpenOptions, onOpenCompendium }) => (
  <div className="fixed inset-0 z-30 flex flex-col items-center justify-between py-7 sm:py-9 px-6 pointer-events-none">
    {/* Cinematic Vignette & Top/Bottom Scrims (no backdrop-filter over WebGL) */}
    <div
      className="pointer-events-none absolute inset-0"
      style={{
        background:
          'radial-gradient(ellipse at 50% 45%, rgba(7,10,18,0.06) 18%, rgba(6,8,15,0.52) 66%, rgba(4,6,11,0.9) 100%)',
      }}
    />
    <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#05070d]/85 to-transparent" />
    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#05070d]/92 via-[#05070d]/55 to-transparent" />

    {/* Gold Filigree Corner Brackets */}
    <div className="pointer-events-none absolute inset-4 sm:inset-6">
      <span className="absolute top-0 left-0 w-7 h-7 border-t-2 border-l-2 border-amber-400/40" />
      <span className="absolute top-0 right-0 w-7 h-7 border-t-2 border-r-2 border-amber-400/40" />
      <span className="absolute bottom-0 left-0 w-7 h-7 border-b-2 border-l-2 border-amber-400/40" />
      <span className="absolute bottom-0 right-0 w-7 h-7 border-b-2 border-r-2 border-amber-400/40" />
    </div>

    {/* Top Utility Bar */}
    <div className="relative z-10 w-full flex items-center justify-end pointer-events-auto">
      <button
        type="button"
        onClick={onOpenOptions}
        title="設定・オプション"
        aria-label="設定・オプション"
        className="w-10 h-10 rounded-xl bg-[#101524]/90 hover:bg-[#1a2238] border border-amber-500/35 hover:border-amber-300 flex items-center justify-center text-amber-200 cursor-pointer shadow-lg transition-colors"
      >
        <Settings className="w-4 h-4" />
      </button>
    </div>

    {/* Hero Title Crest & Gilded Lockup */}
    <div className="relative z-10 text-center max-w-2xl pointer-events-auto animate-title-emerge -mt-4">
      {/* Bespoke Obsidian Spire & Crossed Blades Emblem */}
      <div className="mx-auto mb-3 w-16 h-16 flex items-center justify-center drop-shadow-[0_0_22px_rgba(245,158,11,0.45)]">
        <svg className="w-16 h-16" viewBox="0 0 64 64" aria-hidden="true">
          <defs>
            <linearGradient id="spireMonolith" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#334155" />
              <stop offset="50%" stopColor="#0f172a" />
              <stop offset="100%" stopColor="#020617" />
            </linearGradient>
            <linearGradient id="spireGold" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fef3c7" />
              <stop offset="50%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#92400e" />
            </linearGradient>
          </defs>
          {/* Outer Arcane Ring */}
          <circle
            cx="32"
            cy="34"
            r="22"
            fill="none"
            stroke="url(#spireGold)"
            strokeWidth="1.2"
            strokeDasharray="3 3"
            opacity="0.7"
          />
          {/* Crossed Twin Blades */}
          <path
            d="M15 47 L46 16 M49 17 L18 48"
            stroke="#cbd5e1"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M49 47 L18 16 M15 17 L46 48"
            stroke="#94a3b8"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          {/* Central Obsidian Spire */}
          <polygon
            points="32,6 41,28 38,54 26,54 23,28"
            fill="url(#spireMonolith)"
            stroke="url(#spireGold)"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Glowing Ember Core */}
          <polygon
            points="32,20 35.5,29 32,38 28.5,29"
            fill="#fb7185"
            stroke="#fef08a"
            strokeWidth="0.9"
          />
          <line
            x1="32"
            y1="10"
            x2="32"
            y2="18"
            stroke="#fde68a"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {/* Kicker flanked by fine brass lines */}
      <div className="flex items-center justify-center gap-3 mb-2">
        <span className="w-10 sm:w-14 h-[1px] bg-gradient-to-r from-transparent to-amber-400/75" />
        <p className="text-[11px] sm:text-xs tracking-[0.28em] text-amber-300/95 font-semibold drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
          3D デッキ構築ローグライク
        </p>
        <span className="w-10 sm:w-14 h-[1px] bg-gradient-to-l from-transparent to-amber-400/75" />
      </div>

      {/* Gilded Main Title */}
      <h1
        className="font-display text-5xl sm:text-7xl font-bold tracking-[0.06em] bg-gradient-to-b from-[#fffaf0] via-[#f7d996] to-[#cf8824] bg-clip-text text-transparent pb-1"
        style={{
          filter: 'drop-shadow(0 8px 24px rgba(0,0,0,0.95))',
        }}
      >
        黒曜の尖塔
      </h1>

      {/* Engraved Diamond Divider */}
      <div className="mx-auto mt-2.5 flex items-center justify-center gap-2 max-w-xs">
        <span className="flex-1 h-[1px] bg-gradient-to-r from-transparent via-amber-400/70 to-amber-300" />
        <span className="w-2 h-2 rotate-45 bg-amber-300 shadow-[0_0_10px_rgba(252,211,77,0.9)]" />
        <span className="flex-1 h-[1px] bg-gradient-to-l from-transparent via-amber-400/70 to-amber-300" />
      </div>

      <p className="mt-3.5 text-sm sm:text-base text-slate-200/95 leading-relaxed max-w-lg mx-auto drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]">
        古代の魔導陣が灯る尖塔を踏破し、頂に棲む炎竜を討ち倒せ。
      </p>
    </div>

    {/* Bottom Command Deck & Chronicle Bar */}
    <div className="relative z-10 flex flex-col items-center gap-4 pointer-events-auto mb-2 animate-title-emerge">
      <div className="flex flex-col sm:flex-row items-center gap-3">
        {/* Dominant Engraved Primary CTA */}
        <button
          type="button"
          onClick={onStartRun}
          className="group relative overflow-hidden inline-flex items-center justify-center gap-3 px-10 py-4 rounded-xl bg-gradient-to-b from-[#fce09b] via-[#eab308] to-[#b45309] hover:brightness-110 border-2 border-[#fef3c7] text-slate-950 font-display font-bold text-base sm:text-lg tracking-wider shadow-[0_12px_36px_rgba(245,158,11,0.42),0_4px_16px_rgba(0,0,0,0.85)] transition-all hover:-translate-y-0.5 active:scale-95 cursor-pointer whitespace-nowrap"
        >
          {/* Inner brass border */}
          <span className="pointer-events-none absolute inset-[3px] rounded-[8px] border border-amber-950/25" />
          {/* Subtle hover glint */}
          <span className="pointer-events-none absolute inset-y-0 -left-full w-1/2 bg-gradient-to-r from-transparent via-white/35 to-transparent skew-x-[-20deg] transition-transform duration-500 group-hover:translate-x-[320%]" />
          <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M5 19 L17 7 M14 6 L18 6 L18 10 M4 14 L10 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span>冒険を始める</span>
        </button>

        {/* Secondary Compendium Button */}
        <button
          type="button"
          onClick={onOpenCompendium}
          className="inline-flex items-center justify-center gap-2 px-6 py-4 rounded-xl bg-gradient-to-b from-[#1b2236] to-[#0f1422] hover:from-[#232d47] hover:to-[#151c2e] border border-amber-500/45 hover:border-amber-300/80 text-amber-100 font-medium text-sm shadow-[0_10px_28px_rgba(0,0,0,0.75)] transition-all hover:-translate-y-0.5 active:scale-95 cursor-pointer whitespace-nowrap"
        >
          <BookOpen className="w-4 h-4 text-amber-300" />
          <span>データ図鑑</span>
        </button>
      </div>

      {/* Unboxed Hairline-Ruled Chronicle Strip */}
      <div className="flex items-center gap-5 text-xs text-slate-300 border-y border-amber-500/25 bg-[#070a12]/70 px-6 py-2 font-mono-num">
        <span>
          挑戦回数 <strong className="text-slate-100 ml-1">{stats.runsPlayed}</strong>
        </span>
        <span className="text-amber-500/45" aria-hidden="true">·</span>
        <span>
          最高到達 <strong className="text-slate-100 ml-1">{stats.bestFloor}F</strong>
        </span>
        <span className="text-amber-500/45" aria-hidden="true">·</span>
        <span className="text-amber-300">
          制覇 <strong className="font-bold ml-1">{stats.victories}</strong>
        </span>
      </div>
    </div>
  </div>
);

export const RewardOverlay: React.FC<{
  goldReward: number;
  goldClaimed: boolean;
  cardChoices: CardInstance[];
  relicReward: string | null;
  relicClaimed: boolean;
  onClaimGold: () => void;
  onPickCard: (card: CardInstance) => void;
  onClaimRelic: () => void;
  onProceed: () => void;
}> = ({
  goldReward,
  goldClaimed,
  cardChoices,
  relicReward,
  relicClaimed,
  onClaimGold,
  onPickCard,
  onClaimRelic,
  onProceed,
}) => {
  const relic = relicReward ? RELICS[relicReward] : null;
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/78">
      <div className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-2xl bg-gradient-to-b from-[#171d2f] via-[#101524] to-[#0a0d16] border-2 border-amber-500/50 px-6 sm:px-8 pt-5 pb-6 shadow-[0_28px_72px_rgba(0,0,0,0.88)]">
        {/* Inner Recessed Brass Border */}
        <div className="pointer-events-none absolute inset-[4px] rounded-[13px] border border-amber-400/15" />

        {/* Crest & Compact Title */}
        <div className="relative z-10 flex items-center justify-center gap-2.5">
          <Crown className="w-5 h-5 text-amber-300" />
          <h2 className="font-display text-xl font-bold text-amber-100 tracking-wide">
            戦利品
          </h2>
        </div>

        {/* Loot Pedestals: Gold & Relic */}
        <div className="relative z-10 mt-4 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            disabled={goldClaimed}
            onClick={onClaimGold}
            className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl border-2 text-sm font-medium transition-all ${
              goldClaimed
                ? 'bg-slate-950/60 border-slate-800 text-slate-500'
                : 'bg-gradient-to-b from-[#251f16] to-[#14110e] hover:brightness-115 border-amber-400/75 text-amber-200 shadow-[0_6px_18px_rgba(0,0,0,0.5)] cursor-pointer active:scale-95'
            }`}
          >
            <svg className="w-5 h-5 shrink-0" viewBox="0 0 20 20" aria-hidden="true">
              <circle cx="10" cy="10" r="8" fill={goldClaimed ? '#475569' : '#f59e0b'} stroke="#fef08a" strokeWidth="1.2" />
              <circle cx="10" cy="10" r="4.5" fill="none" stroke="#92400e" strokeWidth="1.2" />
            </svg>
            <span className="font-mono-num font-bold">
              {goldClaimed ? '受取済' : `+${goldReward} G`}
            </span>
          </button>

          {relic && (
            <button
              type="button"
              disabled={relicClaimed}
              onClick={onClaimRelic}
              title={relic.description}
              className={`flex items-center gap-3 px-4 py-2 rounded-xl border-2 text-left transition-all ${
                relicClaimed
                  ? 'bg-slate-950/60 border-slate-800 text-slate-500'
                  : 'bg-gradient-to-b from-[#231934] to-[#130e1e] hover:brightness-115 border-amber-400/70 text-amber-50 shadow-[0_6px_18px_rgba(0,0,0,0.5)] cursor-pointer active:scale-95'
              }`}
            >
              <RelicMedallion icon={relic.icon} size="md" dimmed={relicClaimed} />
              <div className="min-w-0">
                <div className="text-[10px] font-bold tracking-wider text-amber-300/90">
                  レリック · {getRelicCategoryLabel(relic.icon)}
                </div>
                <div className="text-sm font-bold leading-tight">
                  {relicClaimed ? `${relic.name} (獲得済)` : relic.name}
                </div>
                {!relicClaimed && (
                  <div className="text-[11px] text-slate-300 mt-0.5">
                    {relic.description}
                  </div>
                )}
              </div>
            </button>
          )}
        </div>

        {/* Card Acquisition Spotlight Stage */}
        {cardChoices.length > 0 ? (
          <div className="relative z-10 mt-4 rounded-xl bg-[#070a12]/90 border border-amber-500/25 px-4 sm:px-6 pt-4 pb-5 shadow-inner">
            <div className="text-center text-xs font-medium text-amber-200/85 mb-2">
              カード獲得（1枚選択）
            </div>

            <div className="flex flex-wrap justify-center gap-5 pt-6 pb-4">
              {cardChoices.map((card) => (
                <CardVisual
                  key={card.uid}
                  card={card}
                  playable
                  onClick={() => onPickCard(card)}
                />
              ))}
            </div>
          </div>
        ) : (
          <div className="relative z-10 mt-4 py-4 rounded-xl bg-emerald-950/25 border border-emerald-500/35 text-center text-sm font-medium text-emerald-300">
            獲得済
          </div>
        )}

        <div className="relative z-10 mt-5 flex justify-center">
          <button
            type="button"
            onClick={onProceed}
            className="inline-flex items-center gap-2 px-7 py-2.5 rounded-xl bg-gradient-to-b from-amber-300 via-amber-500 to-amber-600 hover:brightness-110 border-2 border-amber-100 text-slate-950 font-display font-bold text-sm tracking-wide shadow-[0_0_24px_rgba(245,158,11,0.35)] cursor-pointer active:scale-95"
          >
            {cardChoices.length > 0 ? 'スキップ' : '次へ'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export const RestOverlay: React.FC<{
  player: PlayerState;
  actionDone: boolean;
  onHeal: () => void;
  onOpenUpgrade: () => void;
  onProceed: () => void;
}> = ({ player, actionDone, onHeal, onOpenUpgrade, onProceed }) => {
  const healAmt = Math.max(12, Math.floor(player.maxHp * 0.3));
  return (
    <div className="fixed inset-x-0 bottom-8 z-30 flex justify-center px-4 pointer-events-none">
      <div className="relative pointer-events-auto w-full max-w-xl rounded-2xl bg-gradient-to-b from-[#171c2d]/95 to-[#0b0e17]/95 border-2 border-amber-500/45 p-6 shadow-2xl text-center">
        <div className="pointer-events-none absolute inset-[3px] rounded-[13px] border border-amber-400/15" />
        <div className="relative z-10 flex items-center justify-center gap-2 text-orange-300 mb-1">
          <Flame className="w-5 h-5" />
          <h2 className="font-display text-xl font-bold">静かな焚き火</h2>
        </div>
        <p className="relative z-10 text-xs text-slate-400 mb-5">
          休息して体力を回復するか、鍛冶でカードを1枚強化できます。
        </p>

        {!actionDone ? (
          <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <button
              type="button"
              onClick={onHeal}
              className="flex flex-col items-center gap-1.5 p-4 rounded-xl bg-gradient-to-b from-[#251721] to-[#130d12] hover:brightness-115 border border-rose-500/60 transition-all cursor-pointer active:scale-95"
            >
              <Heart className="w-6 h-6 text-rose-400" />
              <span className="font-bold text-sm text-slate-100">休憩する</span>
              <span className="text-xs text-rose-300 font-mono-num">
                HPを {healAmt} 回復
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenUpgrade}
              className="flex flex-col items-center gap-1.5 p-4 rounded-xl bg-gradient-to-b from-[#241e14] to-[#13100b] hover:brightness-115 border border-amber-500/60 transition-all cursor-pointer active:scale-95"
            >
              <Hammer className="w-6 h-6 text-amber-400" />
              <span className="font-bold text-sm text-slate-100">カードを鍛える</span>
              <span className="text-xs text-amber-300">
                デッキのカードを1枚強化 (+)
              </span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onProceed}
            className="relative z-10 inline-flex items-center gap-2 px-7 py-2.5 rounded-xl bg-gradient-to-b from-amber-300 via-amber-500 to-amber-600 border-2 border-amber-100 text-slate-950 font-display font-bold text-sm cursor-pointer active:scale-95"
          >
            先へ進む
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};

export const MysteryEventOverlay: React.FC<{
  event: MysteryEvent;
  resultMessage: string | null;
  onChoose: (choiceId: string) => void;
  onProceed: () => void;
}> = ({ event, resultMessage, onChoose, onProceed }) => (
  <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/78">
    <div className="relative w-full max-w-xl rounded-2xl bg-gradient-to-b from-[#17192d] via-[#101322] to-[#0a0d16] border-2 border-purple-500/55 p-6 shadow-2xl">
      <div className="pointer-events-none absolute inset-[4px] rounded-[13px] border border-purple-400/15" />
      <div className="relative z-10 flex items-center gap-2.5 text-purple-300 mb-2">
        <HelpCircle className="w-5 h-5" />
        <h2 className="font-display text-xl font-bold">{event.title}</h2>
      </div>
      <p className="relative z-10 text-sm text-slate-300 leading-relaxed mb-5">
        {event.description}
      </p>

      {!resultMessage ? (
        <div className="relative z-10 space-y-2.5">
          {event.choices.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => onChoose(c.id)}
              className="w-full p-3.5 rounded-xl bg-[#161b2d] hover:bg-[#1f2740] border border-slate-700 hover:border-purple-400 text-left transition-colors cursor-pointer"
            >
              <div className="text-sm font-bold text-slate-100">{c.label}</div>
              <div className="text-xs text-slate-400 mt-0.5">{c.subLabel}</div>
            </button>
          ))}
        </div>
      ) : (
        <div className="relative z-10 space-y-5">
          <div className="p-4 rounded-xl bg-[#090c14] border border-purple-500/40 text-sm text-amber-200">
            {resultMessage}
          </div>
          <div className="flex justify-center">
            <button
              type="button"
              onClick={onProceed}
              className="inline-flex items-center gap-2 px-7 py-2.5 rounded-xl bg-gradient-to-b from-amber-300 via-amber-500 to-amber-600 border-2 border-amber-100 text-slate-950 font-display font-bold text-sm cursor-pointer"
            >
              先へ進む
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  </div>
);

export const TreasureOverlay: React.FC<{
  opened: boolean;
  goldAmount: number;
  relicId: string | null;
  onOpenChest: () => void;
  onProceed: () => void;
}> = ({ opened, goldAmount, relicId, onOpenChest, onProceed }) => {
  const relic = relicId ? RELICS[relicId] : null;
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/78">
      <div className="relative w-full max-w-md rounded-2xl bg-gradient-to-b from-[#1a1d2d] via-[#101422] to-[#0a0d16] border-2 border-amber-500/55 p-7 text-center shadow-2xl">
        <div className="pointer-events-none absolute inset-[4px] rounded-[13px] border border-amber-400/15" />
        <div className="relative z-10 mx-auto w-14 h-14 rounded-full bg-amber-950/80 border border-amber-400/70 flex items-center justify-center mb-4">
          <Gift className="w-7 h-7 text-amber-300" />
        </div>
        <h2 className="relative z-10 font-display text-2xl font-bold text-amber-100">
          古の宝箱
        </h2>
        <p className="relative z-10 text-xs text-slate-400 mt-1 mb-6">
          中層の祭壇に豪華な宝箱が安置されている。
        </p>

        {!opened ? (
          <button
            type="button"
            onClick={onOpenChest}
            className="relative z-10 w-full py-3 rounded-xl bg-gradient-to-b from-amber-300 via-amber-500 to-amber-600 border-2 border-amber-100 text-slate-950 font-display font-bold text-sm cursor-pointer"
          >
            宝箱を開ける
          </button>
        ) : (
          <div className="relative z-10 space-y-4">
            <div className="p-4 rounded-xl bg-[#090c14] border border-amber-500/30 space-y-2 text-sm">
              <div className="text-amber-300 font-mono-num font-bold">
                +{goldAmount} ゴールドを獲得！
              </div>
              {relic && (
                <div className="flex items-center gap-3 text-left pt-2 border-t border-amber-500/20">
                  <RelicMedallion icon={relic.icon} size="md" />
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold tracking-wider text-amber-300">
                      レリック獲得 · {getRelicCategoryLabel(relic.icon)}
                    </div>
                    <div className="text-sm text-amber-100 font-bold">{relic.name}</div>
                    <div className="text-xs text-slate-300 mt-0.5">{relic.description}</div>
                  </div>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={onProceed}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-b from-amber-300 via-amber-500 to-amber-600 border-2 border-amber-100 text-slate-950 font-display font-bold text-sm cursor-pointer"
            >
              先へ進む
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export const MerchantOverlay: React.FC<{
  player: PlayerState;
  items: ShopItem[];
  removeUsed: boolean;
  removeCost: number;
  onBuyItem: (item: ShopItem) => void;
  onOpenRemove: () => void;
  onProceed: () => void;
}> = ({
  player,
  items,
  removeUsed,
  removeCost,
  onBuyItem,
  onOpenRemove,
  onProceed,
}) => (
  <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/75">
    <div className="relative w-full max-w-4xl rounded-2xl bg-gradient-to-b from-[#161c2e] via-[#0f1422] to-[#0a0d16] border-2 border-amber-500/45 p-6 shadow-2xl max-h-[88vh] overflow-y-auto">
      <div className="pointer-events-none absolute inset-[4px] rounded-[13px] border border-amber-400/15" />

      <div className="relative z-10 flex items-center justify-between border-b border-amber-500/20 pb-4 mb-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-950/90 border border-sky-400/50 flex items-center justify-center">
            <ShoppingBag className="w-5 h-5 text-sky-300" />
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-amber-100">
              尖塔の闇商人
            </h2>
            <p className="text-xs text-slate-400">
              所持ゴールド：<span className="font-mono-num text-amber-300 font-bold">{player.gold} G</span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onProceed}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-b from-amber-300 via-amber-500 to-amber-600 border-2 border-amber-100 text-slate-950 font-display font-bold text-xs cursor-pointer"
        >
          立ち去る
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Cards for sale */}
      <div className="relative z-10 rounded-xl bg-[#070a12]/85 border border-slate-800/90 px-4 pt-6 pb-5 mb-5">
        <div className="flex flex-wrap justify-center gap-4">
          {items
            .filter((it) => it.kind === 'card' && it.card)
            .map((item) => {
              const affordable = player.gold >= item.price && !item.sold;
              return (
                <div key={item.id} className={item.sold ? 'opacity-30 pointer-events-none' : ''}>
                  <CardVisual
                    card={item.card!}
                    compact
                    playable={affordable}
                    onClick={() => affordable && onBuyItem(item)}
                    footerLabel={item.sold ? '売切' : `${item.price} G`}
                  />
                </div>
              );
            })}
        </div>
      </div>

      {/* Relic + Remove Service */}
      <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
        {items
          .filter((it) => it.kind === 'relic' && it.relicId)
          .map((item) => {
            const relic = RELICS[item.relicId!];
            const affordable = player.gold >= item.price && !item.sold;
            return (
              <button
                key={item.id}
                type="button"
                disabled={!affordable}
                onClick={() => onBuyItem(item)}
                className={`flex items-center justify-between p-3.5 rounded-xl border-2 text-left transition-colors ${
                  item.sold
                    ? 'bg-slate-950/40 border-slate-800 text-slate-500'
                    : affordable
                      ? 'bg-[#1a152a] hover:bg-[#231c38] border-amber-400/60 cursor-pointer'
                      : 'bg-slate-900/60 border-slate-800 opacity-55'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <RelicMedallion icon={relic.icon} size="md" dimmed={item.sold} />
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold tracking-wider text-amber-300/90">
                      レリック · {getRelicCategoryLabel(relic.icon)}
                    </div>
                    <div className="text-sm font-bold text-amber-50 truncate">{relic.name}</div>
                    <div className="text-xs text-slate-400 mt-0.5">{relic.description}</div>
                  </div>
                </div>
                <span className="font-mono-num text-sm font-bold text-amber-300 ml-3 shrink-0">
                  {item.sold ? '売切' : `${item.price} G`}
                </span>
              </button>
            );
          })}

        <button
          type="button"
          disabled={removeUsed || player.gold < removeCost || player.deck.length <= 4}
          onClick={onOpenRemove}
          className={`flex items-center justify-between p-4 rounded-xl border-2 text-left transition-colors ${
            removeUsed || player.gold < removeCost || player.deck.length <= 4
              ? 'bg-slate-900/60 border-slate-800 opacity-55'
              : 'bg-[#22141a] hover:bg-[#311b24] border-rose-400/65 cursor-pointer'
          }`}
        >
          <div className="flex items-center gap-3">
            <Trash2 className="w-5 h-5 text-rose-400 shrink-0" />
            <div>
              <div className="text-sm font-bold text-slate-100">カード削除</div>
              <div className="text-xs text-slate-400 mt-0.5">
                不要なカードをデッキから1枚取り除く
              </div>
            </div>
          </div>
          <span className="font-mono-num text-sm font-bold text-amber-300 ml-3 shrink-0">
            {removeUsed ? '利用済' : `${removeCost} G`}
          </span>
        </button>
      </div>
    </div>
  </div>
);

export const EndRunOverlay: React.FC<{
  victory: boolean;
  abandoned?: boolean;
  floor: number;
  deckCount: number;
  onRestart: () => void;
  onReturnTitle: () => void;
}> = ({ victory, abandoned = false, floor, deckCount, onRestart, onReturnTitle }) => (
  <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/82">
    <div className="relative w-full max-w-md rounded-2xl bg-gradient-to-b from-[#171c2d] via-[#101422] to-[#0a0d16] border-2 border-amber-500/45 p-8 text-center shadow-2xl">
      <div className="pointer-events-none absolute inset-[4px] rounded-[13px] border border-amber-400/15" />
      <div className="relative z-10 mx-auto w-14 h-14 rounded-full bg-slate-950 border border-amber-500/50 flex items-center justify-center mb-4">
        {victory ? (
          <Crown className="w-7 h-7 text-amber-300" />
        ) : (
          <Skull className="w-7 h-7 text-rose-400" />
        )}
      </div>
      <h2 className="relative z-10 font-display text-2xl font-bold text-amber-50">
        {victory ? '尖塔制覇！' : abandoned ? '冒険を放棄した' : '力尽きた…'}
      </h2>
      <p className="relative z-10 mt-2 text-sm text-slate-300">
        {victory
          ? '炎竜イグニスを討ち倒し、黒曜の尖塔の頂を踏破した。'
          : `第 ${floor + 1} 層にて冒険を終えた。次の挑戦で雪辱を果たそう。`}
      </p>

      <div className="relative z-10 mt-5 py-3 px-4 rounded-xl bg-[#090c14] border border-slate-800 flex items-center justify-center gap-4 text-xs font-mono-num text-slate-300">
        <span>到達階層 {floor + 1}F</span>
        <span className="text-slate-600" aria-hidden="true">·</span>
        <span>最終デッキ {deckCount}枚</span>
      </div>

      <div className="relative z-10 mt-6 space-y-2.5">
        <button
          type="button"
          onClick={onRestart}
          className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-b from-amber-300 via-amber-500 to-amber-600 hover:brightness-110 border-2 border-amber-100 text-slate-950 font-display font-bold text-sm cursor-pointer active:scale-95 transition-all"
        >
          <RotateCcw className="w-4 h-4" />
          もう一度挑戦
        </button>

        <button
          type="button"
          onClick={onReturnTitle}
          className="w-full inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#161c2e] hover:bg-[#202942] border border-slate-700 hover:border-amber-400/50 text-slate-200 font-medium text-sm cursor-pointer active:scale-95 transition-all"
        >
          <Home className="w-4 h-4 text-amber-300" />
          トップ画面へ戻る
        </button>
      </div>
    </div>
  </div>
);
