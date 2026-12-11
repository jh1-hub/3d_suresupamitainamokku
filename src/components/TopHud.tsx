import React from 'react';
import {
  Coins,
  CupSoda,
  Flame,
  Heart,
  Layers,
  Map as MapIcon,
  Settings,
  Shield,
  Skull,
  Sparkles,
  Sword,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { RELICS } from '../game/catalog';
import { TOTAL_FLOORS } from '../game/mapGen';
import { GamePhase, PlayerState } from '../game/types';

interface TopHudProps {
  player: PlayerState;
  floor: number;
  phase: GamePhase;
  muted: boolean;
  onToggleMute: () => void;
  onOpenDeck: () => void;
  onToggleMap: () => void;
  onOpenOptions: () => void;
  canToggleMap: boolean;
}

function RelicIcon({ icon }: { icon: string }) {
  switch (icon) {
    case 'blood':
      return <Heart className="w-3.5 h-3.5 text-rose-400" />;
    case 'whetstone':
      return <Sword className="w-3.5 h-3.5 text-amber-400" />;
    case 'buckler':
      return <Shield className="w-3.5 h-3.5 text-sky-400" />;
    case 'lantern':
      return <Flame className="w-3.5 h-3.5 text-amber-300" />;
    case 'fang':
      return <Skull className="w-3.5 h-3.5 text-emerald-400" />;
    default:
      return <CupSoda className="w-3.5 h-3.5 text-purple-400" />;
  }
}

export const TopHud: React.FC<TopHudProps> = ({
  player,
  floor,
  phase,
  muted,
  onToggleMute,
  onOpenDeck,
  onToggleMap,
  onOpenOptions,
  canToggleMap,
}) => {
  const phaseLabel =
    phase === 'COMBAT'
      ? '戦闘中'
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
    <header className="relative z-20 w-full px-5 py-2.5 bg-[#0f131f]/95 border-b border-slate-800 flex items-center justify-between gap-4">
      {/* Zone 1: Hero Identity & Vital Stats */}
      <div className="flex items-center gap-4 min-w-0">
        <span className="font-display text-base font-bold text-amber-200 whitespace-nowrap shrink-0">
          紅蓮の騎士
        </span>
        <div className="flex items-center gap-3 text-sm font-mono-num whitespace-nowrap">
          <span className="flex items-center gap-1.5 text-rose-400 font-bold">
            <Heart className="w-4 h-4 fill-rose-500/30" />
            {player.hp}/{player.maxHp}
          </span>
          <span className="text-slate-600" aria-hidden="true">
            ·
          </span>
          <span className="flex items-center gap-1.5 text-amber-400 font-bold">
            <Coins className="w-4 h-4" />
            {player.gold} G
          </span>
        </div>

        {/* Relics Strip */}
        <div className="hidden lg:flex items-center gap-2 pl-3 border-l border-slate-800">
          {player.relics.map((rid) => {
            const relic = RELICS[rid];
            if (!relic) return null;
            return (
              <div
                key={rid}
                title={`${relic.name}：${relic.description}`}
                className="flex items-center gap-1.5 px-2 py-1 rounded bg-slate-900/90 border border-slate-700/70 text-xs text-slate-200 cursor-help"
              >
                <RelicIcon icon={relic.icon} />
                <span className="whitespace-nowrap">{relic.name}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Zone 2: Floor & Current Activity */}
      <div className="flex items-center gap-2.5 text-sm text-slate-300 whitespace-nowrap shrink-0">
        <Sparkles className="w-4 h-4 text-amber-400 hidden sm:block" />
        <span className="font-mono-num font-bold text-slate-100">
          第 {Math.min(floor + 1, TOTAL_FLOORS)} 層 / {TOTAL_FLOORS}
        </span>
        <span className="text-slate-600" aria-hidden="true">
          ·
        </span>
        <span className="text-slate-300">{phaseLabel}</span>
      </div>

      {/* Zone 3: Utilities + Settings/Give-Up */}
      <div className="flex items-center gap-2 shrink-0">
        {canToggleMap && (
          <button
            type="button"
            onClick={onToggleMap}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <MapIcon className="w-3.5 h-3.5 text-amber-400" />
            マップ
          </button>
        )}
        <button
          type="button"
          onClick={onOpenDeck}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Layers className="w-3.5 h-3.5 text-sky-400" />
          <span className="font-mono-num">デッキ ({player.deck.length})</span>
        </button>
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? '音声をオンにする' : '音声をミュートにする'}
          className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 transition-colors shrink-0 cursor-pointer"
        >
          {muted ? (
            <VolumeX className="w-4 h-4 text-slate-400" />
          ) : (
            <Volume2 className="w-4 h-4 text-amber-400" />
          )}
        </button>
        <button
          type="button"
          onClick={onOpenOptions}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Settings className="w-3.5 h-3.5 text-amber-300" />
          設定・ギブアップ
        </button>
      </div>
    </header>
  );
};
