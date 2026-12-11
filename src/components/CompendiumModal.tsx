import React, { useMemo, useState } from 'react';
import { BookOpen, Crown, Gem, Shield, Skull, Sparkles, Swords, X } from 'lucide-react';
import { CARDS, RELICS } from '../game/catalog';
import { computeEnemyIntent } from '../game/encounters';
import { CardInstance, CardRarity, CardType, EnemyArchetype } from '../game/types';
import { CardVisual } from './CardVisual';
import { getRelicCategoryLabel, RelicMedallion } from './RelicArtwork';

interface CompendiumModalProps {
  onClose: () => void;
}

type CompendiumTab = 'cards' | 'relics' | 'enemies';

interface EnemyDirectoryEntry {
  archetype: EnemyArchetype;
  name: string;
  tier: 'normal' | 'elite' | 'boss';
  tierLabel: string;
  baseHpText: string;
  encounterNote: string;
  cycleLength: number;
}

const ENEMY_DIRECTORY: EnemyDirectoryEntry[] = [
  {
    archetype: 'slime_small',
    name: '酸スライム / 亜種',
    tier: 'normal',
    tierLabel: '通常',
    baseHpText: 'HP 20〜24（階層補正あり）',
    encounterNote: '序盤・中盤の通常戦闘で2体または狂信者と共に出現',
    cycleLength: 2,
  },
  {
    archetype: 'cultist',
    name: '深淵の狂信者',
    tier: 'normal',
    tierLabel: '通常',
    baseHpText: 'HP 34〜36（階層補正あり）',
    encounterNote: '通常戦闘および王冠スライム戦（強敵）に出現',
    cycleLength: 2,
  },
  {
    archetype: 'automaton',
    name: '古代の番人',
    tier: 'normal',
    tierLabel: '通常',
    baseHpText: 'HP 48（階層補正あり）',
    encounterNote: '3層以降の通常戦闘で単体出現',
    cycleLength: 3,
  },
  {
    archetype: 'slime_king',
    name: '腐食スライム / 王冠スライム',
    tier: 'elite',
    tierLabel: '通常 / 強敵',
    baseHpText: 'HP 52（通常）/ 54（強敵）',
    encounterNote: '中層通常戦闘、または強敵マスで狂信者と共に出現',
    cycleLength: 3,
  },
  {
    archetype: 'sentinel',
    name: '黒曜の巨神兵',
    tier: 'elite',
    tierLabel: '強敵',
    baseHpText: 'HP 78（階層補正あり）',
    encounterNote: '強敵マスで単体出現する重装甲ゴーレム',
    cycleLength: 3,
  },
  {
    archetype: 'dragon_warden',
    name: '尖塔の炎竜・イグニス',
    tier: 'boss',
    tierLabel: 'ボス',
    baseHpText: 'HP 135（固定）',
    encounterNote: '最上階（11F）に出現する尖塔の主',
    cycleLength: 4,
  },
];

const RARITY_LABELS: Record<CardRarity, string> = {
  starter: '基本',
  common: 'コモン',
  uncommon: 'アンコモン',
  rare: 'レア',
};

const RARITY_ORDER: Record<CardRarity, number> = {
  starter: 0,
  common: 1,
  uncommon: 2,
  rare: 3,
};

export const CompendiumModal: React.FC<CompendiumModalProps> = ({ onClose }) => {
  const [tab, setTab] = useState<CompendiumTab>('cards');
  const [cardTypeFilter, setCardTypeFilter] = useState<'all' | CardType>('all');
  const [showUpgraded, setShowUpgraded] = useState(false);
  const [enemyTierFilter, setEnemyTierFilter] = useState<'all' | 'normal' | 'elite' | 'boss'>('all');

  const allCards = useMemo(() => {
    return Object.values(CARDS)
      .filter((c) => cardTypeFilter === 'all' || c.type === cardTypeFilter)
      .sort((a, b) => RARITY_ORDER[a.rarity] - RARITY_ORDER[b.rarity]);
  }, [cardTypeFilter]);

  const allRelics = useMemo(() => Object.values(RELICS), []);

  const filteredEnemies = useMemo(
    () =>
      ENEMY_DIRECTORY.filter(
        (e) => enemyTierFilter === 'all' || e.tier === enemyTierFilter,
      ),
    [enemyTierFilter],
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/82">
      <div className="w-full max-w-5xl max-h-[90vh] rounded-2xl bg-gradient-to-b from-[#171d2f] via-[#101524] to-[#0a0d16] border-2 border-amber-500/45 shadow-[0_28px_72px_rgba(0,0,0,0.92)] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-amber-500/20 bg-[#121828] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-950/70 border border-amber-400/55 flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-amber-100">
                尖塔データ図鑑
              </h2>
              <p className="text-xs text-slate-400">
                全カード・レリック・敵データの一覧確認
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="図鑑を閉じる"
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Category Tabs & Sub-controls */}
        <div className="px-6 py-3 border-b border-slate-800/90 bg-[#0d1220] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#070a12] border border-slate-800">
            <button
              type="button"
              onClick={() => setTab('cards')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'cards'
                  ? 'bg-amber-500/20 text-amber-200 border border-amber-400/45'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Swords className="w-3.5 h-3.5" />
              カード ({Object.keys(CARDS).length})
            </button>
            <button
              type="button"
              onClick={() => setTab('relics')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'relics'
                  ? 'bg-amber-500/20 text-amber-200 border border-amber-400/45'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Gem className="w-3.5 h-3.5" />
              レリック ({allRelics.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('enemies')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'enemies'
                  ? 'bg-amber-500/20 text-amber-200 border border-amber-400/45'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Skull className="w-3.5 h-3.5" />
              敵 ({ENEMY_DIRECTORY.length})
            </button>
          </div>

          {tab === 'cards' && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 p-1 rounded-lg bg-[#070a12] border border-slate-800">
                {(
                  [
                    { id: 'all', label: 'すべて' },
                    { id: 'attack', label: 'アタック' },
                    { id: 'skill', label: 'スキル' },
                    { id: 'power', label: 'パワー' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCardTypeFilter(item.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      cardTypeFilter === item.id
                        ? 'bg-amber-500/20 text-amber-200 border border-amber-400/45'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setShowUpgraded((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  showUpgraded
                    ? 'bg-emerald-950/60 border-emerald-400/70 text-emerald-200'
                    : 'bg-[#141a2b] border-slate-700 text-slate-300 hover:border-amber-400/50'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                {showUpgraded ? '強化後 (+) 表示中' : '通常表示（クリックで+比較）'}
              </button>
            </div>
          )}

          {tab === 'enemies' && (
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#070a12] border border-slate-800">
              {(
                [
                  { id: 'all', label: 'すべて' },
                  { id: 'normal', label: '通常' },
                  { id: 'elite', label: '強敵' },
                  { id: 'boss', label: 'ボス' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setEnemyTierFilter(item.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    enemyTierFilter === item.id
                      ? 'bg-amber-500/20 text-amber-200 border border-amber-400/45'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Scrollable Content Stage */}
        <div className="flex-1 overflow-y-auto px-6 pt-6 pb-8">
          {tab === 'cards' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 justify-items-center">
              {allCards.map((def) => {
                const instance: CardInstance = {
                  uid: `compendium_${def.id}`,
                  defId: def.id,
                  upgraded: showUpgraded,
                };
                return (
                  <div key={def.id} className="flex flex-col items-center gap-2">
                    <CardVisual card={instance} playable />
                    <div className="text-[11px] font-mono-num text-slate-400 text-center">
                      <span>{def.id}</span>
                      <span className="mx-1.5 text-slate-600">·</span>
                      <span className="text-amber-300/85">{RARITY_LABELS[def.rarity]}</span>
                      <span className="mx-1.5 text-slate-600">·</span>
                      <span>
                        {def.target === 'single'
                          ? '単体'
                          : def.target === 'all'
                            ? '全体'
                            : '自分'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'relics' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {allRelics.map((relic) => (
                <div
                  key={relic.id}
                  className="p-4 rounded-xl bg-[#0e1322] border border-amber-500/30 flex items-start gap-4"
                >
                  <RelicMedallion icon={relic.icon} size="lg" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base font-bold text-amber-100">{relic.name}</h3>
                      <span className="font-mono-num text-xs font-bold text-amber-300">
                        {relic.price > 0 ? `${relic.price} G` : '初期所持'}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono-num text-slate-400 mt-0.5">
                      <span>{relic.id}</span>
                      <span className="mx-1.5 text-slate-600">·</span>
                      <span>{getRelicCategoryLabel(relic.icon)}</span>
                    </div>
                    <p className="mt-2 text-xs text-slate-200 leading-relaxed">
                      {relic.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'enemies' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredEnemies.map((enemy) => {
                const cycleTurns = Array.from({ length: enemy.cycleLength }).map((_, idx) =>
                  computeEnemyIntent(enemy.archetype, idx, 0),
                );
                return (
                  <div
                    key={enemy.archetype}
                    className="p-4 rounded-xl bg-[#0e1322] border border-slate-700/90 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-9 h-9 rounded-lg flex items-center justify-center border ${
                            enemy.tier === 'boss'
                              ? 'bg-rose-950/75 border-rose-500/60 text-rose-300'
                              : enemy.tier === 'elite'
                                ? 'bg-amber-950/75 border-amber-500/60 text-amber-300'
                                : 'bg-slate-900 border-slate-700 text-slate-300'
                          }`}
                        >
                          {enemy.tier === 'boss' ? (
                            <Crown className="w-4 h-4" />
                          ) : enemy.tier === 'elite' ? (
                            <Skull className="w-4 h-4" />
                          ) : (
                            <Shield className="w-4 h-4" />
                          )}
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-slate-100">{enemy.name}</h3>
                          <div className="text-[11px] font-mono-num text-slate-400">
                            <span>{enemy.archetype}</span>
                            <span className="mx-1.5 text-slate-600">·</span>
                            <span className="text-amber-300/90">{enemy.tierLabel}</span>
                          </div>
                        </div>
                      </div>
                      <span className="font-mono-num text-xs font-bold text-rose-300 whitespace-nowrap">
                        {enemy.baseHpText}
                      </span>
                    </div>

                    <p className="text-xs text-slate-400">{enemy.encounterNote}</p>

                    <div className="pt-2 border-t border-slate-800 space-y-1.5">
                      <div className="text-[11px] font-bold text-slate-300">
                        基本行動サイクル（1F基準値）
                      </div>
                      {cycleTurns.map((intent, idx) => {
                        const parts: string[] = [];
                        if (intent.damage !== undefined) {
                          parts.push(
                            intent.hits && intent.hits > 1
                              ? `${intent.damage}×${intent.hits}ダメージ`
                              : `${intent.damage}ダメージ`,
                          );
                        }
                        if (intent.block) parts.push(`ブロック+${intent.block}`);
                        if (intent.gainStrength) parts.push(`筋力+${intent.gainStrength}`);
                        if (intent.applyWeak) parts.push(`弱体${intent.applyWeak}`);
                        if (intent.applyVulnerable) parts.push(`脆弱${intent.applyVulnerable}`);

                        return (
                          <div
                            key={`${enemy.archetype}_${idx}`}
                            className="flex items-center justify-between text-xs bg-[#080b14] px-2.5 py-1.5 rounded border border-slate-800/80"
                          >
                            <span className="text-slate-200 font-medium">
                              <span className="font-mono-num text-slate-500 mr-2">
                                T{idx + 1}
                              </span>
                              {intent.label}
                            </span>
                            <span className="font-mono-num text-amber-200/90">
                              {parts.join(' / ')}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
