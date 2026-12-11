import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Heart,
  Shield,
  Skull,
  Swords,
  TrendingUp,
} from 'lucide-react';
import { previewEnemyAttackDamage } from '../game/combatMath';
import { EnemyInstance, FloatingText, PlayerState, StatusEffects } from '../game/types';
import { SceneAnchorsSnapshot } from '../three/SpireScene';

interface CombatWorldOverlayProps {
  anchors: SceneAnchorsSnapshot;
  player: PlayerState;
  enemies: EnemyInstance[];
  hoveredEnemyUid: string | null;
  targetingSingle: boolean;
  floatingTexts: FloatingText[];
  onClickEnemy: (uid: string) => void;
}

function StatusRow({ statuses }: { statuses: StatusEffects }) {
  const items: { label: string; color: string }[] = [];
  if (statuses.strength !== 0)
    items.push({
      label: `筋力 ${statuses.strength > 0 ? `+${statuses.strength}` : statuses.strength}`,
      color: 'text-amber-300',
    });
  if (statuses.dexterity !== 0)
    items.push({ label: `敏捷 +${statuses.dexterity}`, color: 'text-sky-300' });
  if (statuses.metallicize > 0)
    items.push({ label: `鋼鉄 +${statuses.metallicize}`, color: 'text-slate-200' });
  if (statuses.rage > 0)
    items.push({ label: `闘争 +${statuses.rage}`, color: 'text-orange-300' });
  if (statuses.vulnerable > 0)
    items.push({ label: `脆弱 ${statuses.vulnerable}`, color: 'text-rose-300' });
  if (statuses.weak > 0)
    items.push({ label: `弱体 ${statuses.weak}`, color: 'text-purple-300' });
  if (statuses.poison > 0)
    items.push({ label: `毒 ${statuses.poison}`, color: 'text-emerald-300' });

  if (items.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 mt-1 text-[11px] font-mono-num bg-[#0c101b]/90 px-2.5 py-0.5 rounded border border-slate-800">
      {items.map((item, idx) => (
        <span key={item.label} className={`${item.color} font-medium`}>
          {idx > 0 && <span className="text-slate-600 mr-2">·</span>}
          {item.label}
        </span>
      ))}
    </div>
  );
}

export const CombatWorldOverlay: React.FC<CombatWorldOverlayProps> = ({
  anchors,
  player,
  enemies,
  hoveredEnemyUid,
  targetingSingle,
  floatingTexts,
  onClickEnemy,
}) => {
  const [viewportH, setViewportH] = useState(() =>
    typeof window !== 'undefined' ? window.innerHeight : 800,
  );

  useEffect(() => {
    const onResize = () => setViewportH(window.innerHeight);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const maxPlateTop = Math.max(220, viewportH - 320);
  const playerAnchor = anchors.player;
  const playerHpPct = Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100));

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
      {/* Hero HP & Unmistakable Block Armor Plate */}
      {playerAnchor && (
        <div
          style={{
            left: `${playerAnchor.x}px`,
            top: `${Math.min(playerAnchor.y + 8, maxPlateTop)}px`,
          }}
          className="absolute -translate-x-1/2 flex flex-col items-center"
        >
          <div className="relative flex items-center gap-2">
            {/* Prominent Shield Crest when blocking */}
            {player.block > 0 && (
              <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-950 border-2 border-sky-400 shadow-[0_0_16px_rgba(56,189,248,0.45)] text-sky-200">
                <Shield className="w-4 h-4 text-sky-300 fill-sky-400/30" />
                <span className="font-mono-num text-sm font-bold">{player.block}</span>
              </div>
            )}

            <div
              className={`px-3 py-1.5 rounded-lg bg-[#0f1420]/95 border-2 min-w-[144px] shadow-xl ${
                player.block > 0 ? 'border-sky-400' : 'border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] mb-1">
                <span className="font-bold text-amber-200">紅蓮の騎士</span>
                <span className="font-mono-num text-rose-300 font-bold flex items-center gap-1">
                  <Heart className="w-3 h-3 fill-rose-500/40 text-rose-400" />
                  {player.hp}/{player.maxHp}
                </span>
              </div>
              <div
                className={`relative w-full h-2.5 rounded overflow-hidden ${
                  player.block > 0 ? 'bg-sky-950 ring-1 ring-sky-400/70' : 'bg-slate-800'
                }`}
              >
                <div
                  className={`h-full transition-all duration-200 ${
                    player.block > 0 ? 'bg-sky-500' : 'bg-rose-600'
                  }`}
                  style={{ width: `${playerHpPct}%` }}
                />
              </div>
              {player.block > 0 && (
                <div className="mt-0.5 text-[10px] font-bold text-sky-300 text-center">
                  防御態勢 · ブロック {player.block}
                </div>
              )}
            </div>
          </div>
          <StatusRow statuses={player.statuses} />
        </div>
      )}

      {/* Enemies Intent & HP/Block Plates */}
      {enemies
        .filter((e) => e.hp > 0)
        .map((enemy) => {
          const anchor = anchors.enemies[enemy.uid];
          if (!anchor) return null;

          const previewDmg = previewEnemyAttackDamage(enemy, player.statuses);
          const isHovered = hoveredEnemyUid === enemy.uid;
          const hpPct = Math.max(0, Math.min(100, (enemy.hp / enemy.maxHp) * 100));
          const plateTop = Math.min(anchor.y + 8, maxPlateTop);

          return (
            <React.Fragment key={enemy.uid}>
              {/* Intent Badge above head */}
              <div
                style={{
                  left: `${anchor.x}px`,
                  top: `${Math.max(82, anchor.headY - 10)}px`,
                }}
                className="absolute -translate-x-1/2 -translate-y-full flex flex-col items-center"
              >
                <div className="px-3 py-1.5 rounded-lg bg-[#121826]/95 border border-slate-600 flex items-center gap-2 text-xs shadow-xl">
                  {enemy.intent.type === 'attack' || enemy.intent.type === 'attack_defend' ? (
                    <Swords className="w-4 h-4 text-rose-400" />
                  ) : enemy.intent.type === 'defend' ? (
                    <Shield className="w-4 h-4 text-sky-400" />
                  ) : enemy.intent.type === 'buff' ? (
                    <TrendingUp className="w-4 h-4 text-amber-400" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-purple-400" />
                  )}

                  {previewDmg !== null && (
                    <span className="font-mono-num text-sm font-bold text-rose-300">
                      {previewDmg}
                      {enemy.intent.hits && enemy.intent.hits > 1
                        ? `×${enemy.intent.hits}`
                        : ''}
                    </span>
                  )}
                  {enemy.intent.block && (
                    <span className="font-mono-num text-sm font-bold text-sky-300">
                      +{enemy.intent.block}盾
                    </span>
                  )}
                  <span className="text-[11px] text-slate-300 whitespace-nowrap">
                    {enemy.intent.label}
                  </span>
                </div>
              </div>

              {/* Enemy Nameplate, HP & Block Armor */}
              <div
                style={{ left: `${anchor.x}px`, top: `${plateTop}px` }}
                className="absolute -translate-x-1/2 flex flex-col items-center"
              >
                <div className="flex items-center gap-1.5">
                  {enemy.block > 0 && (
                    <div className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-sky-950 border-2 border-sky-400 shadow-[0_0_14px_rgba(56,189,248,0.4)] text-sky-200">
                      <Shield className="w-3.5 h-3.5 text-sky-300 fill-sky-400/30" />
                      <span className="font-mono-num text-xs font-bold">{enemy.block}</span>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => onClickEnemy(enemy.uid)}
                    className={`pointer-events-auto px-3 py-1.5 rounded-lg bg-[#0f1420]/95 border-2 transition-colors min-w-[158px] shadow-xl ${
                      targetingSingle && isHovered
                        ? 'border-amber-400 ring-2 ring-amber-400/60'
                        : enemy.block > 0
                          ? 'border-sky-400'
                          : isHovered
                            ? 'border-rose-400'
                            : 'border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] mb-1">
                      <span className="font-bold text-slate-100 flex items-center gap-1 truncate">
                        {(enemy.isElite || enemy.isBoss) && (
                          <Skull className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        )}
                        {enemy.name}
                      </span>
                      <span className="font-mono-num text-[11px] text-slate-200 font-bold shrink-0">
                        {enemy.hp}/{enemy.maxHp}
                      </span>
                    </div>
                    <div
                      className={`relative w-full h-2.5 rounded overflow-hidden ${
                        enemy.block > 0 ? 'bg-sky-950 ring-1 ring-sky-400/70' : 'bg-slate-800'
                      }`}
                    >
                      <div
                        className={`h-full transition-all duration-200 ${
                          enemy.block > 0 ? 'bg-sky-500' : 'bg-rose-600'
                        }`}
                        style={{ width: `${hpPct}%` }}
                      />
                    </div>
                  </button>
                </div>
                <StatusRow statuses={enemy.statuses} />
              </div>
            </React.Fragment>
          );
        })}

      {/* Flashy Floating Combat Numbers & Impact Tags */}
      {floatingTexts.map((ft) => {
        const anchor =
          ft.targetUid === 'player' ? playerAnchor : anchors.enemies[ft.targetUid];
        if (!anchor) return null;

        let styleClass = 'text-xl text-amber-200';
        if (ft.tone === 'heavy') {
          styleClass = 'text-3xl text-amber-300';
        } else if (ft.tone === 'damage') {
          styleClass = 'text-2xl text-rose-400';
        } else if (ft.tone === 'blocked') {
          styleClass = 'text-xl text-sky-300';
        } else if (ft.tone === 'block') {
          styleClass = 'text-xl text-sky-300';
        } else if (ft.tone === 'heal') {
          styleClass = 'text-xl text-emerald-400';
        } else if (ft.tone === 'poison') {
          styleClass = 'text-xl text-lime-400';
        }

        return (
          <div
            key={ft.id}
            style={{ left: `${anchor.x}px`, top: `${anchor.headY + 14}px` }}
            className={`absolute flex flex-col items-center font-mono-num font-bold animate-float-damage ${styleClass}`}
          >
            <span
              className="px-2.5 py-0.5 rounded-md bg-[#090d16]/85 border border-white/15 shadow-[0_4px_16px_rgba(0,0,0,0.9)] whitespace-nowrap"
            >
              {ft.text}
            </span>
            {ft.subText && (
              <span className="mt-0.5 text-[10px] font-sans font-bold text-slate-100 bg-black/75 px-1.5 rounded">
                {ft.subText}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
};
