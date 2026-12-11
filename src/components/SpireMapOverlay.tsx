import React, { useEffect, useRef } from 'react';
import {
  Crown,
  Flame,
  Gift,
  HelpCircle,
  ShoppingBag,
  Skull,
  Swords,
  X,
} from 'lucide-react';
import { TOTAL_FLOORS } from '../game/mapGen';
import { MapNode } from '../game/types';

interface SpireMapOverlayProps {
  nodes: MapNode[];
  currentNodeId: string | null;
  currentFloor: number;
  readOnly?: boolean;
  onSelectNode: (node: MapNode) => void;
  onClose?: () => void;
}

function getNodeMeta(type: MapNode['type']) {
  switch (type) {
    case 'boss':
      return { label: '尖塔の主', icon: Crown, ink: '#7f1d1d' };
    case 'elite':
      return { label: '強敵', icon: Skull, ink: '#991b1b' };
    case 'rest':
      return { label: '焚き火', icon: Flame, ink: '#9a3412' };
    case 'merchant':
      return { label: '商人', icon: ShoppingBag, ink: '#1e3a8a' };
    case 'treasure':
      return { label: '財宝', icon: Gift, ink: '#854d0e' };
    case 'event':
      return { label: '未知', icon: HelpCircle, ink: '#4c1d95' };
    default:
      return { label: '戦闘', icon: Swords, ink: '#1c1917' };
  }
}

export const SpireMapOverlay: React.FC<SpireMapOverlayProps> = ({
  nodes,
  currentNodeId,
  currentFloor,
  readOnly = false,
  onSelectNode,
  onClose,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const currentNode = nodes.find((n) => n.id === currentNodeId) || null;
  const availableIds = new Set<string>(
    currentNode
      ? currentNode.nextIds
      : nodes.filter((n) => n.floor === 0).map((n) => n.id),
  );

  const MAP_W = 680;
  const MAP_H = 1040;

  const getCoords = (node: MapNode) => {
    const baseLanePct = node.type === 'boss' ? 50 : 16 + node.lane * 17;
    const xPct = baseLanePct + node.xJitter * 4.2;
    const baseFloorPct = 93 - (node.floor / (TOTAL_FLOORS - 1)) * 84;
    const yPct = baseFloorPct + node.yJitter * 2.1;
    return {
      xPct,
      yPct,
      x: (xPct / 100) * MAP_W,
      y: (yPct / 100) * MAP_H,
    };
  };

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const targetFloor = currentNode ? Math.min(TOTAL_FLOORS - 1, currentNode.floor + 1) : 0;
    const yRatio = 1 - targetFloor / (TOTAL_FLOORS - 1);
    const targetTop = Math.max(0, yRatio * MAP_H - el.clientHeight * 0.55);
    el.scrollTo({ top: targetTop, behavior: 'auto' });
  }, [currentNode]);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/80">
      <div className="relative w-full max-w-2xl h-[86vh] rounded-2xl bg-[#1a1510] border-2 border-[#785e3a] shadow-2xl flex flex-col overflow-hidden">
        {/* Scroll Header */}
        <div className="px-6 py-3.5 border-b border-[#534028] bg-[#14100c] flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-[#fae8c4] tracking-wide">
              黒曜の尖塔 — 古地図
            </h2>
            <p className="text-xs text-[#d6c29d] mt-0.5">
              {readOnly
                ? `現在 第 ${currentFloor + 1} 層（全 ${TOTAL_FLOORS} 層）`
                : '赤く縁取られた次の地点を選んで尖塔を登ろう'}
            </p>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg bg-[#292017] hover:bg-[#3a2d20] border border-[#6e5638] text-[#f3dfb6] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Scrollable Aged Parchment Map */}
        <div
          ref={scrollRef}
          className="relative flex-1 overflow-y-auto overflow-x-hidden"
          style={{
            background:
              'radial-gradient(ellipse at 50% 50%, #e0cca4 0%, #cdb383 68%, #a6895b 100%)',
          }}
        >
          <div className="relative mx-auto" style={{ width: '100%', maxWidth: `${MAP_W}px`, height: `${MAP_H}px` }}>
            {/* Subtle cartographic contour rings */}
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none opacity-25"
              viewBox={`0 0 ${MAP_W} ${MAP_H}`}
              preserveAspectRatio="none"
            >
              <circle cx={MAP_W * 0.5} cy={100} r={145} fill="none" stroke="#4a3723" strokeWidth="1.2" strokeDasharray="6 6" />
              <circle cx={MAP_W * 0.5} cy={100} r={215} fill="none" stroke="#4a3723" strokeWidth="0.9" />
              <path d="M40 280 Q180 240 280 310" fill="none" stroke="#5c462e" strokeWidth="1" />
              <path d="M420 560 Q540 510 640 580" fill="none" stroke="#5c462e" strokeWidth="1" />
              <path d="M60 820 Q190 780 310 830" fill="none" stroke="#5c462e" strokeWidth="1" />
            </svg>

            {/* High-Contrast Floor Elevation Markers */}
            {Array.from({ length: TOTAL_FLOORS }).map((_, f) => {
              const yPct = 93 - (f / (TOTAL_FLOORS - 1)) * 84;
              return (
                <div
                  key={f}
                  style={{ top: `${yPct}%` }}
                  className="absolute inset-x-3 -translate-y-1/2 flex items-center pointer-events-none"
                >
                  <span className="font-mono-num text-xs font-bold px-2 py-0.5 rounded bg-[#f4e4c1]/95 border border-[#8a6a42]/60 text-[#291b0e] shadow-sm">
                    {f + 1}F
                  </span>
                  <div className="flex-1 border-b border-dashed border-[#5c452b]/25 ml-2" />
                </div>
              );
            })}

            {/* Hand-Drawn Ink Paths */}
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none"
              viewBox={`0 0 ${MAP_W} ${MAP_H}`}
              preserveAspectRatio="none"
            >
              {nodes.map((node) => {
                const from = getCoords(node);
                return node.nextIds.map((nextId) => {
                  const target = nodes.find((n) => n.id === nextId);
                  if (!target) return null;
                  const to = getCoords(target);
                  const midX = (from.x + to.x) * 0.5 + (from.x < to.x ? 14 : -14);
                  const midY = (from.y + to.y) * 0.5;
                  const d = `M ${from.x} ${from.y} Q ${midX} ${midY}, ${to.x} ${to.y}`;

                  const activeEdge =
                    !readOnly &&
                    node.id === currentNodeId &&
                    availableIds.has(target.id);
                  const traversedEdge = node.visited && target.visited;

                  return (
                    <path
                      key={`${node.id}-${nextId}`}
                      d={d}
                      fill="none"
                      stroke={
                        activeEdge
                          ? '#991b1b'
                          : traversedEdge
                            ? '#14532d'
                            : '#3d2e1e'
                      }
                      strokeWidth={activeEdge ? 3.5 : traversedEdge ? 3 : 2.2}
                      strokeDasharray={activeEdge || traversedEdge ? undefined : '5 7'}
                      strokeLinecap="round"
                      opacity={activeEdge ? 0.95 : traversedEdge ? 0.85 : 0.65}
                    />
                  );
                });
              })}
            </svg>

            {/* Ink-Stamped Nodes with High-Contrast Readable Plaques */}
            {nodes.map((node) => {
              const { xPct, yPct } = getCoords(node);
              const meta = getNodeMeta(node.type);
              const Icon = meta.icon;
              const isReachable = !readOnly && availableIds.has(node.id);
              const isCurrent = node.id === currentNodeId;
              const isBoss = node.type === 'boss';

              return (
                <button
                  key={node.id}
                  type="button"
                  disabled={!isReachable}
                  onClick={() => isReachable && onSelectNode(node)}
                  style={{ left: `${xPct}%`, top: `${yPct}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group transition-transform ${
                    isReachable ? 'hover:scale-110 cursor-pointer z-20' : 'z-10'
                  }`}
                >
                  <div
                    className={`relative flex items-center justify-center rounded-full transition-all ${
                      isBoss ? 'w-16 h-16' : 'w-11 h-11'
                    } ${
                      isReachable
                        ? 'bg-[#f8ebd0] border-[3px] border-[#b91c1c] shadow-[0_0_0_4px_rgba(185,28,28,0.28)]'
                        : isCurrent
                          ? 'bg-[#e8d5ae] border-[3px] border-[#15803d] shadow-[0_0_0_4px_rgba(21,128,61,0.28)]'
                          : node.visited
                            ? 'bg-[#cbb68d]/80 border-2 border-[#166534]/60 opacity-75'
                            : isBoss
                              ? 'bg-[#efe0be] border-2 border-[#7f1d1d]'
                              : 'bg-[#ead8b4]/75 border border-[#785c3a]/60'
                    }`}
                  >
                    <Icon
                      className={isBoss ? 'w-9 h-9' : 'w-5 h-5'}
                      style={{ color: meta.ink }}
                    />
                  </div>
                  <span
                    className={`mt-1 px-2 py-0.5 rounded text-[11px] font-bold whitespace-nowrap shadow-sm ${
                      isReachable
                        ? 'bg-[#991b1b] text-[#fffbeb] border border-[#fca5a5]/50'
                        : isCurrent
                          ? 'bg-[#14532d] text-[#ecfdf5] border border-[#86efac]/50'
                          : 'bg-[#f6ead0]/95 text-[#26190c] border border-[#8a6a42]/60'
                    }`}
                  >
                    {isCurrent ? '現在地' : meta.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Cartography Legend */}
        <div className="px-4 py-3 border-t border-[#534028] bg-[#14100c] flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs text-[#e5d2ab]">
          <span className="flex items-center gap-1">
            <Swords className="w-3.5 h-3.5 text-slate-200" />
            戦闘
          </span>
          <span className="flex items-center gap-1">
            <Skull className="w-3.5 h-3.5 text-rose-400" />
            強敵
          </span>
          <span className="flex items-center gap-1">
            <HelpCircle className="w-3.5 h-3.5 text-purple-300" />
            未知
          </span>
          <span className="flex items-center gap-1">
            <Gift className="w-3.5 h-3.5 text-amber-300" />
            財宝
          </span>
          <span className="flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-orange-400" />
            焚き火
          </span>
          <span className="flex items-center gap-1">
            <ShoppingBag className="w-3.5 h-3.5 text-sky-400" />
            商人
          </span>
          <span className="flex items-center gap-1">
            <Crown className="w-3.5 h-3.5 text-rose-400" />
            尖塔の主
          </span>
        </div>
      </div>
    </div>
  );
};
