import React, { useState } from 'react';
import {
  Compass,
  Crown,
  Flame,
  Gift,
  Heart,
  HelpCircle,
  Settings,
  ShoppingBag,
  Skull,
  Swords,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { RELICS } from '../game/catalog';
import { TOTAL_FLOORS } from '../game/mapGen';
import { GamePhase, MapNodeType, PlayerState } from '../game/types';
import { getRelicCategoryLabel, RelicMedallion } from './RelicArtwork';

interface TopHudProps {
  player: PlayerState;
  floor: number;
  phase: GamePhase;
  nodeType?: MapNodeType;
  combatTurn?: number;
  muted: boolean;
  onToggleMute: () => void;
  onOpenDeck: () => void;
  onToggleMap: () => void;
  onOpenOptions: () => void;
  canToggleMap: boolean;
}

function StageIcon({
  phase,
  nodeType,
}: {
  phase: GamePhase;
  nodeType?: MapNodeType;
}) {
  if (phase === 'COMBAT') {
    if (nodeType === 'boss') {
      return <Crown className="w-4 h-4 text-rose-400" />;
    }
    if (nodeType === 'elite') {
      return <Skull className="w-4 h-4 text-amber-300" />;
    }
    return <Swords className="w-4 h-4 text-rose-300" />;
  }
  if (phase === 'MAP') return <Compass className="w-4 h-4 text-amber-300" />;
  if (phase === 'REST') return <Flame className="w-4 h-4 text-orange-400" />;
  if (phase === 'MERCHANT') return <ShoppingBag className="w-4 h-4 text-sky-400" />;
  if (phase === 'EVENT') return <HelpCircle className="w-4 h-4 text-purple-400" />;
  if (phase === 'TREASURE') return <Gift className="w-4 h-4 text-amber-300" />;
  if (phase === 'REWARD') return <Crown className="w-4 h-4 text-amber-300" />;
  return <Swords className="w-4 h-4 text-slate-300" />;
}

export const TopHud: React.FC<TopHudProps> = ({
  player,
  floor,
  phase,
  nodeType,
  combatTurn,
  muted,
  onToggleMute,
  onOpenDeck,
  onToggleMap,
  onOpenOptions,
  canToggleMap,
}) => {
  const [pinnedRelicId, setPinnedRelicId] = useState<string | null>(null);
  const hpPct = Math.max(0, Math.min(100, (player.hp / Math.max(1, player.maxHp)) * 100));
  const currentFloorNum = Math.min(floor + 1, TOTAL_FLOORS);

  const stageTitle =
    phase === 'COMBAT'
      ? nodeType === 'boss'
        ? 'ボス戦'
        : nodeType === 'elite'
          ? '強敵戦'
          : '戦闘'
      : phase === 'MAP'
        ? '進路選択'
        : phase === 'REST'
          ? '焚き火'
          : phase === 'MERCHANT'
            ? '闇商人'
            : phase === 'EVENT'
              ? '未知の遭遇'
              : phase === 'TREASURE'
                ? '財宝の間'
                : phase === 'REWARD'
                  ? '戦利品'
                  : '黒曜の尖塔';

  return (
    <div className="relative z-20 w-full pointer-events-none">
      <header className="pointer-events-auto w-full px-4 sm:px-6 py-2 bg-gradient-to-b from-[#141a29] via-[#0e1320] to-[#0a0d16] border-b border-amber-500/35 shadow-[0_6px_22px_rgba(0,0,0,0.65)] flex items-center justify-between gap-4">
        {/* Zone 1: Knight Crest, Vital HP Gauge & Gold */}
        <div className="flex items-center gap-3.5 min-w-0">
          <div
            className="w-7 h-7 shrink-0 flex items-center justify-center"
            title="紅蓮の騎士"
          >
            <svg className="w-7 h-7" viewBox="0 0 28 28" aria-hidden="true">
              <polygon
                points="14,2 25,8 23,20 14,26 5,20 3,8"
                fill="#1e1b2e"
                stroke="#d97706"
                strokeWidth="1.6"
              />
              <path
                d="M14 6 L18 14 L14 21 L10 14 Z"
                fill="#e11d48"
                stroke="#fda4af"
                strokeWidth="1"
              />
            </svg>
          </div>

          <div className="flex items-center gap-3 text-sm font-mono-num whitespace-nowrap">
            <div
              className="flex items-center gap-2"
              title={`HP ${player.hp} / ${player.maxHp}`}
            >
              <Heart className="w-4 h-4 text-rose-400 fill-rose-500/40 shrink-0" />
              <div className="hidden sm:block w-24 h-2.5 rounded-sm bg-slate-950 border border-rose-900/80 overflow-hidden p-[1px]">
                <div
                  className="h-full rounded-[1px] bg-gradient-to-r from-rose-600 via-rose-500 to-rose-400 transition-[width] duration-300"
                  style={{ width: `${hpPct}%` }}
                />
              </div>
              <span className="text-rose-300 font-bold">
                {player.hp}
                <span className="text-rose-400/65 text-xs">/{player.maxHp}</span>
              </span>
            </div>

            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>

            <div
              className="flex items-center gap-1.5 text-amber-300 font-bold"
              title={`所持ゴールド: ${player.gold}`}
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 20 20" aria-hidden="true">
                <circle cx="10" cy="10" r="8" fill="#f59e0b" stroke="#fef08a" strokeWidth="1.4" />
                <circle cx="10" cy="10" r="4.8" fill="none" stroke="#92400e" strokeWidth="1.2" />
              </svg>
              <span>{player.gold}</span>
            </div>
          </div>
        </div>

        {/* Zone 2: Iconic Floor Progress & Stage Emblem */}
        <div
          className="flex items-center gap-3 whitespace-nowrap shrink-0"
          title={`第 ${currentFloorNum} 層 / ${TOTAL_FLOORS} · ${stageTitle}`}
        >
          <div className="flex items-center gap-1.5">
            <svg className="w-4 h-4 text-amber-400" viewBox="0 0 20 20" aria-hidden="true">
              <polygon
                points="10,1 14,7 12,7 15,14 13,14 16,19 4,19 7,14 5,14 8,7 6,7"
                fill="currentColor"
                opacity="0.9"
              />
            </svg>
            <span className="font-mono-num text-sm font-bold text-amber-100">
              {currentFloorNum}
              <span className="text-slate-400 font-normal text-xs">/{TOTAL_FLOORS}F</span>
            </span>
          </div>

          <div className="hidden lg:flex items-center gap-1" aria-hidden="true">
            {Array.from({ length: TOTAL_FLOORS }).map((_, i) => {
              const isBoss = i === TOTAL_FLOORS - 1;
              const isCurrent = i === floor;
              const isCleared = i < floor;
              return (
                <span
                  key={i}
                  className={`rounded-[1px] transition-all ${
                    isBoss ? 'w-2 h-4' : 'w-1.5 h-3'
                  } ${
                    isCurrent
                      ? isBoss
                        ? 'bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.9)]'
                        : 'bg-amber-300 shadow-[0_0_8px_rgba(252,211,77,0.85)]'
                      : isCleared
                        ? 'bg-amber-700/80'
                        : isBoss
                          ? 'bg-rose-950 border border-rose-700/60'
                          : 'bg-slate-800'
                  }`}
                />
              );
            })}
          </div>

          <span className="text-slate-600" aria-hidden="true">
            ·
          </span>

          <div className="flex items-center gap-1.5" title={stageTitle}>
            <StageIcon phase={phase} nodeType={nodeType} />
            {phase === 'COMBAT' && combatTurn ? (
              <span className="font-mono-num text-xs font-bold text-slate-300">
                T{combatTurn}
              </span>
            ) : null}
          </div>
        </div>

        {/* Zone 3: Iconic Action Controls (Settings houses Audio/Gameplay/Give Up) */}
        <div className="flex items-center gap-2 shrink-0">
          {canToggleMap && (
            <button
              type="button"
              onClick={onToggleMap}
              title="マップを開く"
              aria-label="マップを開く"
              className="w-9 h-9 rounded-lg bg-[#182034] hover:bg-[#232f4d] border border-amber-500/35 hover:border-amber-300/80 flex items-center justify-center transition-all hover:-translate-y-0.5 active:scale-95 cursor-pointer"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M4 6 L9.5 4 L14.5 6.5 L20 4.5 V18 L14.5 20 L9.5 17.5 L4 19.5 Z"
                  fill="#e9d8b4"
                  stroke="#92400e"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
                <path
                  d="M9.5 4 V17.5 M14.5 6.5 V20"
                  stroke="#b45309"
                  strokeWidth="1.1"
                  opacity="0.65"
                />
                <path
                  d="M6.5 14 Q10 10 13 13 T17 9"
                  fill="none"
                  stroke="#b91c1c"
                  strokeWidth="1.4"
                  strokeDasharray="2 1.8"
                />
                <path
                  d="M15.8 7.5 L18.2 9.9 M18.2 7.5 L15.8 9.9"
                  stroke="#dc2626"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenDeck}
            title={`所持デッキ (${player.deck.length}枚)`}
            aria-label={`所持デッキ (${player.deck.length}枚)`}
            className="relative w-10 h-9 rounded-lg bg-[#182034] hover:bg-[#232f4d] border border-amber-500/35 hover:border-sky-400/80 flex items-center justify-center transition-all hover:-translate-y-0.5 active:scale-95 cursor-pointer"
          >
            <svg className="w-6 h-6" viewBox="0 0 26 24" aria-hidden="true">
              <rect
                x="4"
                y="6"
                width="10"
                height="14"
                rx="2"
                transform="rotate(-14 9 13)"
                fill="#1e293b"
                stroke="#64748b"
                strokeWidth="1.3"
              />
              <rect
                x="8"
                y="4"
                width="10"
                height="14"
                rx="2"
                fill="#172554"
                stroke="#38bdf8"
                strokeWidth="1.4"
              />
              <rect
                x="12"
                y="6"
                width="10"
                height="14"
                rx="2"
                transform="rotate(12 17 13)"
                fill="#1e293b"
                stroke="#fbbf24"
                strokeWidth="1.4"
              />
            </svg>
            <span className="absolute -bottom-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-sky-950 border border-sky-400 text-[10px] font-mono-num font-bold text-sky-100 flex items-center justify-center shadow">
              {player.deck.length}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            title={muted ? '音声をオンにする' : '音声をミュートにする'}
            aria-label={muted ? '音声をオンにする' : '音声をミュートにする'}
            className="w-9 h-9 rounded-lg bg-[#182034] hover:bg-[#232f4d] border border-amber-500/25 hover:border-amber-300/75 flex items-center justify-center transition-all hover:-translate-y-0.5 active:scale-95 cursor-pointer"
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-slate-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-amber-300" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenOptions}
            title="設定・ギブアップ"
            aria-label="設定・ギブアップ"
            className="w-9 h-9 rounded-lg bg-[#182034] hover:bg-[#232f4d] border border-amber-500/35 hover:border-amber-300/80 flex items-center justify-center transition-all hover:-translate-y-0.5 active:scale-95 cursor-pointer"
          >
            <Settings className="w-4 h-4 text-amber-200" />
          </button>
        </div>
      </header>

      {/* Relic Shelf beneath Top Bar */}
      {player.relics.length > 0 && (
        <div className="px-4 sm:px-6 pt-1.5 flex items-start">
          <div className="pointer-events-auto inline-flex items-center gap-1.5 flex-wrap px-2 py-1.5 rounded-xl bg-gradient-to-b from-[#171d2f]/92 to-[#0b0f1b]/92 border border-amber-500/35 shadow-[0_8px_22px_rgba(0,0,0,0.65)]">
            {player.relics.map((rid) => {
              const relic = RELICS[rid];
              if (!relic) return null;
              const isPinned = pinnedRelicId === rid;
              return (
                <div key={rid} className="relative group">
                  <button
                    type="button"
                    onClick={() =>
                      setPinnedRelicId((prev) => (prev === rid ? null : rid))
                    }
                    onBlur={() =>
                      setPinnedRelicId((prev) => (prev === rid ? null : prev))
                    }
                    aria-label={`${relic.name} — ${relic.description}`}
                    className="block rounded-lg transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 cursor-pointer"
                  >
                    <RelicMedallion icon={relic.icon} size="sm" />
                  </button>

                  {/* Instant Rich Relic Tooltip */}
                  <div
                    className={`pointer-events-none absolute left-0 top-full mt-2 w-60 rounded-xl bg-gradient-to-b from-[#192033] to-[#0c101b] border border-amber-400/65 p-3 shadow-[0_14px_34px_rgba(0,0,0,0.9)] z-40 transition-all duration-150 ${
                      isPinned
                        ? 'opacity-100 translate-y-0'
                        : 'opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:translate-y-0'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 mb-1.5">
                      <RelicMedallion icon={relic.icon} size="sm" />
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold tracking-wider text-amber-300/90">
                          {getRelicCategoryLabel(relic.icon)}
                        </div>
                        <div className="text-xs font-bold text-slate-100 truncate">
                          {relic.name}
                        </div>
                      </div>
                    </div>
                    <p className="text-[11px] leading-relaxed text-slate-300 border-t border-amber-500/20 pt-1.5">
                      {relic.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
