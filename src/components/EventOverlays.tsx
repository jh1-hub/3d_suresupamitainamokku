import React from 'react';
import {
  ArrowRight,
  Coins,
  Crown,
  Flame,
  Gift,
  Hammer,
  Heart,
  HelpCircle,
  RotateCcw,
  Settings,
  ShoppingBag,
  Skull,
  Sparkles,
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

export const TitleOverlay: React.FC<{
  stats: RunStats;
  onStartRun: () => void;
  onOpenOptions: () => void;
}> = ({ stats, onStartRun, onOpenOptions }) => (
  <div className="fixed inset-0 z-30 flex flex-col items-center justify-between py-12 px-6 pointer-events-none">
    <div className="w-full flex justify-end pointer-events-auto">
      <button
        type="button"
        onClick={onOpenOptions}
        className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0f1420]/90 hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 cursor-pointer"
      >
        <Settings className="w-4 h-4 text-amber-400" />
        設定
      </button>
    </div>

    <div className="text-center max-w-2xl pointer-events-auto">
      <p className="text-xs tracking-[0.22em] text-amber-400/90 font-medium mb-2">
        3D デッキ構築ローグライク
      </p>
      <h1 className="font-display text-4xl sm:text-6xl font-bold text-slate-50 tracking-tight drop-shadow-[0_4px_24px_rgba(0,0,0,0.9)]">
        黒曜の尖塔
      </h1>
      <p className="mt-4 text-sm sm:text-base text-slate-300 leading-relaxed max-w-lg mx-auto">
        立体的な古代遺跡のアリーナでカードを操り、強敵を討ち払いながら頂上に潜む炎竜を目指せ。
      </p>
    </div>

    <div className="flex flex-col items-center gap-5 pointer-events-auto mb-4">
      <button
        type="button"
        onClick={onStartRun}
        className="px-9 py-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-base shadow-[0_0_32px_rgba(245,158,11,0.45)] transition-transform active:scale-95 cursor-pointer"
      >
        冒険を始める
      </button>

      <div className="flex items-center gap-4 text-xs text-slate-300 bg-[#0f1420]/90 border border-slate-800 px-5 py-2.5 rounded-xl font-mono-num">
        <span>挑戦回数: {stats.runsPlayed}</span>
        <span className="text-slate-600">·</span>
        <span>踏破記録: 第 {stats.bestFloor} 層</span>
        <span className="text-slate-600">·</span>
        <span className="text-amber-400">制覇: {stats.victories} 回</span>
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
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/75">
      <div className="w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded-2xl bg-[#111624] border border-slate-700 px-6 pt-7 pb-7 shadow-2xl">
        <h2 className="font-display text-2xl font-bold text-amber-200 text-center">
          勝利の戦利品
        </h2>
        <p className="text-xs text-slate-400 text-center mt-1">
          報酬を受け取り、次の階層へ進みましょう
        </p>

        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            disabled={goldClaimed}
            onClick={onClaimGold}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium transition-colors ${
              goldClaimed
                ? 'bg-slate-900/50 border-slate-800 text-slate-500'
                : 'bg-slate-800 hover:bg-slate-700 border-amber-500/60 text-amber-300 cursor-pointer'
            }`}
          >
            <Coins className="w-4 h-4" />
            <span className="font-mono-num">
              {goldClaimed ? '受取済み' : `${goldReward} G を獲得`}
            </span>
          </button>

          {relic && (
            <button
              type="button"
              disabled={relicClaimed}
              onClick={onClaimRelic}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium transition-colors ${
                relicClaimed
                  ? 'bg-slate-900/50 border-slate-800 text-slate-500'
                  : 'bg-slate-800 hover:bg-slate-700 border-purple-500/70 text-purple-200 cursor-pointer'
              }`}
            >
              <Sparkles className="w-4 h-4 text-purple-400" />
              <span>
                {relicClaimed ? '獲得済み' : `レリック：${relic.name}`}
              </span>
            </button>
          )}
        </div>

        {cardChoices.length > 0 ? (
          <div className="mt-6">
            <div className="text-xs text-slate-400 text-center mb-4">
              デッキに加えるカードを1枚選択（スキップ可）
            </div>
            <div className="flex flex-wrap justify-center gap-4 pt-4 pb-2">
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
          <div className="mt-6 py-4 text-center text-sm text-emerald-400">
            カードをデッキに追加しました
          </div>
        )}

        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={onProceed}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm cursor-pointer"
          >
            次へ進む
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
      <div className="pointer-events-auto w-full max-w-xl rounded-2xl bg-[#111624]/95 border border-slate-700 p-6 shadow-2xl text-center">
        <div className="flex items-center justify-center gap-2 text-orange-300 mb-1">
          <Flame className="w-5 h-5" />
          <h2 className="font-display text-xl font-bold">静かな焚き火</h2>
        </div>
        <p className="text-xs text-slate-400 mb-5">
          休息して体力を回復するか、鍛冶でカードを1枚強化できます。
        </p>

        {!actionDone ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onHeal}
              className="flex flex-col items-center gap-1.5 p-4 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-rose-500/50 transition-colors cursor-pointer"
            >
              <Heart className="w-6 h-6 text-rose-400" />
              <span className="font-bold text-sm text-slate-100">休憩する</span>
              <span className="text-xs text-slate-400 font-mono-num">
                HPを {healAmt} 回復
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenUpgrade}
              className="flex flex-col items-center gap-1.5 p-4 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-amber-500/50 transition-colors cursor-pointer"
            >
              <Hammer className="w-6 h-6 text-amber-400" />
              <span className="font-bold text-sm text-slate-100">カードを鍛える</span>
              <span className="text-xs text-slate-400">
                デッキのカードを1枚強化 (+)
              </span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onProceed}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm cursor-pointer"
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
  <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/75">
    <div className="w-full max-w-xl rounded-2xl bg-[#111624] border border-purple-700/60 p-6 shadow-2xl">
      <div className="flex items-center gap-2.5 text-purple-300 mb-2">
        <HelpCircle className="w-5 h-5" />
        <h2 className="font-display text-xl font-bold">{event.title}</h2>
      </div>
      <p className="text-sm text-slate-300 leading-relaxed mb-5">
        {event.description}
      </p>

      {!resultMessage ? (
        <div className="space-y-2.5">
          {event.choices.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => onChoose(c.id)}
              className="w-full p-3.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700 hover:border-purple-400 text-left transition-colors cursor-pointer"
            >
              <div className="text-sm font-bold text-slate-100">{c.label}</div>
              <div className="text-xs text-slate-400 mt-0.5">{c.subLabel}</div>
            </button>
          ))}
        </div>
      ) : (
        <div className="space-y-5">
          <div className="p-4 rounded-xl bg-slate-900/90 border border-purple-500/40 text-sm text-amber-200">
            {resultMessage}
          </div>
          <div className="flex justify-center">
            <button
              type="button"
              onClick={onProceed}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm cursor-pointer"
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
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/75">
      <div className="w-full max-w-md rounded-2xl bg-[#111624] border border-amber-700/60 p-7 text-center shadow-2xl">
        <div className="mx-auto w-14 h-14 rounded-full bg-amber-950/80 border border-amber-500/60 flex items-center justify-center mb-4">
          <Gift className="w-7 h-7 text-amber-400" />
        </div>
        <h2 className="font-display text-2xl font-bold text-amber-200">
          古の宝箱
        </h2>
        <p className="text-xs text-slate-400 mt-1 mb-6">
          中層の祭壇に豪華な宝箱が安置されている。
        </p>

        {!opened ? (
          <button
            type="button"
            onClick={onOpenChest}
            className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm cursor-pointer"
          >
            宝箱を開ける
          </button>
        ) : (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2 text-sm">
              <div className="text-amber-300 font-mono-num font-bold">
                +{goldAmount} ゴールドを獲得！
              </div>
              {relic && (
                <div className="text-purple-300 font-medium">
                  レリック「{relic.name}」を手に入れた！
                  <div className="text-xs text-slate-400 mt-0.5">{relic.description}</div>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={onProceed}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm cursor-pointer"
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
  <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/70">
    <div className="w-full max-w-4xl rounded-2xl bg-[#111624] border border-slate-700 p-6 shadow-2xl max-h-[88vh] overflow-y-auto">
      <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-5">
        <div className="flex items-center gap-2.5">
          <ShoppingBag className="w-5 h-5 text-sky-400" />
          <div>
            <h2 className="font-display text-xl font-bold text-amber-200">
              尖塔の闇商人
            </h2>
            <p className="text-xs text-slate-400">
              所持ゴールド：<span className="font-mono-num text-amber-400 font-bold">{player.gold} G</span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onProceed}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
        >
          立ち去る
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Cards for sale */}
      <div className="flex flex-wrap justify-center gap-4 pt-4 pb-2 mb-6">
        {items
          .filter((it) => it.kind === 'card' && it.card)
          .map((item) => {
            const affordable = player.gold >= item.price && !item.sold;
            return (
              <div key={item.id} className={item.sold ? 'opacity-35 pointer-events-none' : ''}>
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

      {/* Relic + Remove Service */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-slate-800">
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
                className={`flex items-center justify-between p-4 rounded-xl border text-left transition-colors ${
                  item.sold
                    ? 'bg-slate-900/40 border-slate-800 text-slate-500'
                    : affordable
                      ? 'bg-slate-800/90 hover:bg-slate-700 border-purple-500/60 cursor-pointer'
                      : 'bg-slate-900/60 border-slate-800 opacity-60'
                }`}
              >
                <div>
                  <div className="text-sm font-bold text-purple-200">{relic.name}</div>
                  <div className="text-xs text-slate-400 mt-0.5">{relic.description}</div>
                </div>
                <span className="font-mono-num text-sm font-bold text-amber-400 ml-3 shrink-0">
                  {item.sold ? '売切' : `${item.price} G`}
                </span>
              </button>
            );
          })}

        <button
          type="button"
          disabled={removeUsed || player.gold < removeCost || player.deck.length <= 4}
          onClick={onOpenRemove}
          className={`flex items-center justify-between p-4 rounded-xl border text-left transition-colors ${
            removeUsed || player.gold < removeCost || player.deck.length <= 4
              ? 'bg-slate-900/60 border-slate-800 opacity-55'
              : 'bg-slate-800/90 hover:bg-slate-700 border-rose-500/60 cursor-pointer'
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
          <span className="font-mono-num text-sm font-bold text-amber-400 ml-3 shrink-0">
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
}> = ({ victory, abandoned = false, floor, deckCount, onRestart }) => (
  <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/80">
    <div className="w-full max-w-md rounded-2xl bg-[#111624] border border-slate-700 p-8 text-center shadow-2xl">
      <div className="mx-auto w-14 h-14 rounded-full bg-slate-900 border border-slate-700 flex items-center justify-center mb-4">
        {victory ? (
          <Crown className="w-7 h-7 text-amber-400" />
        ) : (
          <Skull className="w-7 h-7 text-rose-400" />
        )}
      </div>
      <h2 className="font-display text-2xl font-bold text-slate-50">
        {victory ? '尖塔制覇！' : abandoned ? '冒険を放棄した' : '力尽きた…'}
      </h2>
      <p className="mt-2 text-sm text-slate-300">
        {victory
          ? '炎竜イグニスを討ち倒し、黒曜の尖塔の頂を踏破した。'
          : `第 ${floor + 1} 層にて冒険を終えた。次の挑戦で雪辱を果たそう。`}
      </p>

      <div className="mt-5 py-3 px-4 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-center gap-4 text-xs font-mono-num text-slate-300">
        <span>到達階層: {floor + 1}F</span>
        <span className="text-slate-600">·</span>
        <span>最終デッキ: {deckCount}枚</span>
      </div>

      <button
        type="button"
        onClick={onRestart}
        className="mt-6 w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm cursor-pointer"
      >
        <RotateCcw className="w-4 h-4" />
        もう一度挑戦
      </button>
    </div>
  </div>
);
