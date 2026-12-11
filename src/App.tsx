import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { CardVisual } from './components/CardVisual';
import { EndTurnButton, EnergyOrb, PileDeckIcon } from './components/CombatDockIcons';
import { CombatWorldOverlay } from './components/CombatWorldOverlay';
import { CompendiumModal } from './components/CompendiumModal';
import { DeckModal } from './components/DeckModal';
import {
  EndRunOverlay,
  MerchantOverlay,
  MysteryEventOverlay,
  RestOverlay,
  RewardOverlay,
  TitleOverlay,
  TreasureOverlay,
} from './components/EventOverlays';
import { OptionsModal } from './components/OptionsModal';
import { SpireMapOverlay } from './components/SpireMapOverlay';
import { TopHud } from './components/TopHud';
import {
  CARDS,
  EMPTY_STATUSES,
  RELICS,
  createStarterDeck,
  getCardEffective,
  nextUid,
  rollRewardCards,
} from './game/catalog';
import {
  calcAttackDamage,
  calcBlockGain,
  shuffleCards,
  tickEndOfTurnStatuses,
} from './game/combatMath';
import { computeEnemyIntent, generateEncounter } from './game/encounters';
import { MYSTERY_EVENTS, TOTAL_FLOORS, generateSpireMap } from './game/mapGen';
import {
  CardInstance,
  EnemyInstance,
  FloatingText,
  GameOptions,
  GamePhase,
  MapNode,
  MysteryEvent,
  PlayerState,
  RunStats,
  ShopItem,
} from './game/types';
import { SceneAnchorsSnapshot, SpireSceneController } from './three/SpireScene';

const STATS_STORAGE_KEY = 'obsidian_spire_stats_v1';
const OPTIONS_STORAGE_KEY = 'obsidian_spire_options_v1';

const DEFAULT_OPTIONS: GameOptions = {
  muted: false,
  volume: 0.75,
  fastMode: false,
  screenShake: true,
  showShortcuts: true,
};

function loadStats(): RunStats {
  try {
    const raw = localStorage.getItem(STATS_STORAGE_KEY);
    if (raw) return JSON.parse(raw) as RunStats;
  } catch {
    // ignore storage errors
  }
  return { bestFloor: 0, victories: 0, runsPlayed: 0 };
}

function saveStats(stats: RunStats) {
  try {
    localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // ignore storage errors
  }
}

function loadOptions(): GameOptions {
  try {
    const raw = localStorage.getItem(OPTIONS_STORAGE_KEY);
    if (raw) return { ...DEFAULT_OPTIONS, ...(JSON.parse(raw) as Partial<GameOptions>) };
  } catch {
    // ignore
  }
  return DEFAULT_OPTIONS;
}

function saveOptions(opts: GameOptions) {
  try {
    localStorage.setItem(OPTIONS_STORAGE_KEY, JSON.stringify(opts));
  } catch {
    // ignore
  }
}

function createInitialPlayer(): PlayerState {
  return {
    maxHp: 80,
    hp: 80,
    block: 0,
    energy: 3,
    maxEnergy: 3,
    gold: 95,
    statuses: EMPTY_STATUSES(),
    relics: ['burning_blood'],
    deck: createStarterDeck(),
  };
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const sceneCtrlRef = useRef<SpireSceneController | null>(null);

  const [webglLost, setWebglLost] = useState(false);
  const [stats, setStats] = useState<RunStats>(() => loadStats());
  const [options, setOptions] = useState<GameOptions>(() => {
    const loaded = loadOptions();
    soundEngine.muted = loaded.muted;
    soundEngine.volume = loaded.volume;
    return loaded;
  });
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [compendiumOpen, setCompendiumOpen] = useState(false);

  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [abandonedRun, setAbandonedRun] = useState(false);
  const [player, setPlayer] = useState<PlayerState>(createInitialPlayer);

  // Map & Progression
  const [mapNodes, setMapNodes] = useState<MapNode[]>(() => generateSpireMap());
  const [currentNodeId, setCurrentNodeId] = useState<string | null>(null);
  const [currentFloor, setCurrentFloor] = useState(0);
  const [mapPeekOpen, setMapPeekOpen] = useState(false);

  // Combat State
  const [enemies, setEnemies] = useState<EnemyInstance[]>([]);
  const [drawPile, setDrawPile] = useState<CardInstance[]>([]);
  const [hand, setHand] = useState<CardInstance[]>([]);
  const [discardPile, setDiscardPile] = useState<CardInstance[]>([]);
  const [exhaustPile, setExhaustPile] = useState<CardInstance[]>([]);
  const [selectedCardUid, setSelectedCardUid] = useState<string | null>(null);
  const [hoveredCardUid, setHoveredCardUid] = useState<string | null>(null);
  const [hoveredEnemyUid, setHoveredEnemyUid] = useState<string | null>(null);
  const [enemyTurnBusy, setEnemyTurnBusy] = useState(false);
  const [floatingTexts, setFloatingTexts] = useState<FloatingText[]>([]);

  // Rewards / Events
  const [rewardGold, setRewardGold] = useState(0);
  const [rewardGoldClaimed, setRewardGoldClaimed] = useState(false);
  const [rewardCards, setRewardCards] = useState<CardInstance[]>([]);
  const [rewardRelic, setRewardRelic] = useState<string | null>(null);
  const [rewardRelicClaimed, setRewardRelicClaimed] = useState(false);
  const [restDone, setRestDone] = useState(false);
  const [shopItems, setShopItems] = useState<ShopItem[]>([]);
  const [shopRemoveUsed, setShopRemoveUsed] = useState(false);
  const [activeEvent, setActiveEvent] = useState<MysteryEvent>(MYSTERY_EVENTS[0]);
  const [eventResult, setEventResult] = useState<string | null>(null);
  const [treasureOpened, setTreasureOpened] = useState(false);
  const [treasureGold, setTreasureGold] = useState(55);
  const [treasureRelic, setTreasureRelic] = useState<string | null>(null);
  const [currentEncounterKind, setCurrentEncounterKind] = useState<'combat' | 'elite' | 'boss'>('combat');

  // Modals
  const [deckModalMode, setDeckModalMode] = useState<
    null | 'deck' | 'draw' | 'discard' | 'upgrade' | 'remove' | 'event_upgrade' | 'event_remove'
  >(null);

  // Screen-space anchors projected from Three.js
  const [anchors, setAnchors] = useState<SceneAnchorsSnapshot>({
    player: { x: 240, y: 400, headY: 220 },
    enemies: {},
  });

  // Refs for stable event callbacks inside Three.js
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const selectedCardRef = useRef(selectedCardUid);
  selectedCardRef.current = selectedCardUid;
  const playCardHandlerRef = useRef<(cardUid: string, targetUid?: string) => void>(() => {});
  const enemyTurnTimersRef = useRef<number[]>([]);

  const clearTurnTimers = () => {
    enemyTurnTimersRef.current.forEach((id) => window.clearTimeout(id));
    enemyTurnTimersRef.current = [];
  };

  const updateOptions = (next: GameOptions) => {
    soundEngine.muted = next.muted;
    soundEngine.volume = next.volume;
    setOptions(next);
    saveOptions(next);
  };

  const pushFloatText = useCallback(
    (
      targetUid: string,
      text: string,
      tone: FloatingText['tone'],
      subText?: string,
    ) => {
      const id = nextUid('ft');
      setFloatingTexts((prev) => [...prev, { id, targetUid, text, tone, subText }]);
      window.setTimeout(() => {
        setFloatingTexts((prev) => prev.filter((item) => item.id !== id));
      }, 950);
    },
    [],
  );

  // Initialize Three.js Scene once
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const ctrl = new SpireSceneController(container, {
      onHoverEnemy: (uid) => setHoveredEnemyUid(uid),
      onClickEnemy: (uid) => {
        if (phaseRef.current === 'COMBAT' && selectedCardRef.current) {
          playCardHandlerRef.current(selectedCardRef.current, uid);
        }
      },
      onAnchorsUpdate: (snap) => setAnchors(snap),
      onContextLost: (lost) => setWebglLost(lost),
    });

    sceneCtrlRef.current = ctrl;
    return () => {
      clearTurnTimers();
      ctrl.dispose();
      sceneCtrlRef.current = null;
    };
  }, []);

  // Sync Three.js scene whenever combat actors, targeting mode, or options change
  useEffect(() => {
    const ctrl = sceneCtrlRef.current;
    if (!ctrl) return;

    const selectedCard = hand.find((c) => c.uid === selectedCardUid);
    const targetingMode = selectedCard
      ? CARDS[selectedCard.defId].target
      : 'none';

    ctrl.syncState({
      phase,
      enemies,
      playerBlock: player.block,
      targetingMode,
      selectedTargetUid: hoveredEnemyUid,
      screenShake: options.screenShake,
      fastMode: options.fastMode,
    });
  }, [phase, enemies, player.block, hand, selectedCardUid, hoveredEnemyUid, options.screenShake, options.fastMode]);

  const drawCardsFromPiles = useCallback(
    (
      count: number,
      currentDraw: CardInstance[],
      currentDiscard: CardInstance[],
      currentHand: CardInstance[],
    ) => {
      let draw = [...currentDraw];
      let discard = [...currentDiscard];
      const nextHand = [...currentHand];

      for (let i = 0; i < count; i += 1) {
        if (nextHand.length >= 9) break;
        if (draw.length === 0) {
          if (discard.length === 0) break;
          draw = shuffleCards(discard);
          discard = [];
        }
        const top = draw.shift();
        if (top) nextHand.push(top);
      }

      return { draw, discard, hand: nextHand };
    },
    [],
  );

  const startNewRun = () => {
    clearTurnTimers();
    const freshPlayer = createInitialPlayer();
    const freshMap = generateSpireMap();
    setPlayer(freshPlayer);
    setMapNodes(freshMap);
    setCurrentNodeId(null);
    setCurrentFloor(0);
    setEnemies([]);
    setHand([]);
    setDrawPile([]);
    setDiscardPile([]);
    setExhaustPile([]);
    setSelectedCardUid(null);
    setHoveredCardUid(null);
    setEnemyTurnBusy(false);
    setAbandonedRun(false);
    setOptionsOpen(false);
    setMapPeekOpen(false);
    setPhase('MAP');
    soundEngine.playCardDraw();

    const updatedStats: RunStats = {
      ...stats,
      runsPlayed: stats.runsPlayed + 1,
    };
    setStats(updatedStats);
    saveStats(updatedStats);
  };

  const handleAbandonRun = () => {
    clearTurnTimers();
    setEnemyTurnBusy(false);
    setOptionsOpen(false);
    setMapPeekOpen(false);
    setDeckModalMode(null);
    setAbandonedRun(true);
    setPhase('GAME_OVER');
  };

  const handleReturnToTitle = () => {
    clearTurnTimers();
    setEnemyTurnBusy(false);
    setOptionsOpen(false);
    setMapPeekOpen(false);
    setDeckModalMode(null);
    setAbandonedRun(false);
    setEnemies([]);
    setHand([]);
    setDrawPile([]);
    setDiscardPile([]);
    setExhaustPile([]);
    setSelectedCardUid(null);
    setHoveredCardUid(null);
    setPlayer(createInitialPlayer());
    setPhase('TITLE');
  };

  const beginEncounter = (
    kind: 'combat' | 'elite' | 'boss',
    floor: number,
    activePlayer: PlayerState,
  ) => {
    clearTurnTimers();
    setCurrentEncounterKind(kind);
    const spawned = generateEncounter(floor, kind);

    const nextStatuses = EMPTY_STATUSES();
    let startBlock = 0;
    let bonusEnergy = 0;

    if (activePlayer.relics.includes('whetstone')) nextStatuses.strength += 1;
    if (activePlayer.relics.includes('iron_buckler')) startBlock += 7;
    if (activePlayer.relics.includes('sage_lantern')) bonusEnergy += 1;

    const enemiesWithRelics = spawned.map((e) => {
      if (activePlayer.relics.includes('viper_fang')) {
        return { ...e, statuses: { ...e.statuses, poison: e.statuses.poison + 2 } };
      }
      return e;
    });

    const shuffled = shuffleCards(activePlayer.deck);
    const drawn = drawCardsFromPiles(5, shuffled, [], []);

    setPlayer({
      ...activePlayer,
      block: startBlock,
      energy: activePlayer.maxEnergy + bonusEnergy,
      statuses: nextStatuses,
    });
    setEnemies(enemiesWithRelics);
    setDrawPile(drawn.draw);
    setHand(drawn.hand);
    setDiscardPile(drawn.discard);
    setExhaustPile([]);
    setSelectedCardUid(null);
    setHoveredCardUid(null);
    setEnemyTurnBusy(false);
    setPhase('COMBAT');
    soundEngine.playCardDraw();
  };

  const openMerchant = (activePlayer: PlayerState) => {
    const cards = rollRewardCards(5, false);
    const cardItems: ShopItem[] = cards.map((card) => {
      const rarity = CARDS[card.defId].rarity;
      const basePrice = rarity === 'rare' ? 135 : rarity === 'uncommon' ? 80 : 50;
      return {
        id: nextUid('shop'),
        kind: 'card',
        card,
        price: basePrice + Math.floor(Math.random() * 15),
        sold: false,
      };
    });

    const unownedRelics = Object.values(RELICS).filter(
      (r) => !activePlayer.relics.includes(r.id),
    );
    const relicPick =
      unownedRelics.length > 0
        ? unownedRelics[Math.floor(Math.random() * unownedRelics.length)]
        : null;

    const items: ShopItem[] = [...cardItems];
    if (relicPick) {
      items.push({
        id: nextUid('shop_relic'),
        kind: 'relic',
        relicId: relicPick.id,
        price: relicPick.price,
        sold: false,
      });
    }

    setShopItems(items);
    setShopRemoveUsed(false);
    setPhase('MERCHANT');
  };

  const handleSelectMapNode = (node: MapNode) => {
    setMapNodes((prev) =>
      prev.map((n) => (n.id === node.id ? { ...n, visited: true } : n)),
    );
    setCurrentNodeId(node.id);
    setCurrentFloor(node.floor);
    setMapPeekOpen(false);

    if (node.floor + 1 > stats.bestFloor) {
      const updated = { ...stats, bestFloor: node.floor + 1 };
      setStats(updated);
      saveStats(updated);
    }

    if (node.type === 'rest') {
      setRestDone(false);
      setPhase('REST');
      soundEngine.playCampfire();
    } else if (node.type === 'merchant') {
      openMerchant(player);
    } else if (node.type === 'event') {
      const pick = MYSTERY_EVENTS[Math.floor(Math.random() * MYSTERY_EVENTS.length)];
      setActiveEvent(pick);
      setEventResult(null);
      setPhase('EVENT');
      soundEngine.playCardHover();
    } else if (node.type === 'treasure') {
      const unowned = Object.values(RELICS).filter((r) => !player.relics.includes(r.id));
      const relicPick =
        unowned.length > 0
          ? unowned[Math.floor(Math.random() * unowned.length)].id
          : null;
      setTreasureOpened(false);
      setTreasureGold(55 + Math.floor(Math.random() * 25));
      setTreasureRelic(relicPick);
      setPhase('TREASURE');
    } else {
      beginEncounter(node.type, node.floor, player);
    }
  };

  const handleVictoryEncounter = useCallback(
    (survivingPlayer: PlayerState) => {
      clearTurnTimers();
      let healedHp = survivingPlayer.hp;
      if (survivingPlayer.relics.includes('burning_blood')) {
        healedHp = Math.min(survivingPlayer.maxHp, survivingPlayer.hp + 6);
      }
      const nextPlayer: PlayerState = {
        ...survivingPlayer,
        hp: healedHp,
        block: 0,
        statuses: EMPTY_STATUSES(),
      };
      setPlayer(nextPlayer);

      if (currentEncounterKind === 'boss' || currentFloor >= TOTAL_FLOORS - 1) {
        soundEngine.playVictory();
        setPhase('VICTORY');
        const updated: RunStats = {
          ...stats,
          bestFloor: TOTAL_FLOORS,
          victories: stats.victories + 1,
        };
        setStats(updated);
        saveStats(updated);
        return;
      }

      soundEngine.playVictory();
      const isElite = currentEncounterKind === 'elite';
      setRewardGold(isElite ? 45 + Math.floor(Math.random() * 15) : 18 + Math.floor(Math.random() * 14));
      setRewardGoldClaimed(false);
      setRewardCards(rollRewardCards(3, isElite));

      if (isElite) {
        const unowned = Object.values(RELICS).filter(
          (r) => !nextPlayer.relics.includes(r.id),
        );
        const pick =
          unowned.length > 0
            ? unowned[Math.floor(Math.random() * unowned.length)].id
            : null;
        setRewardRelic(pick);
        setRewardRelicClaimed(false);
      } else {
        setRewardRelic(null);
      }

      setPhase('REWARD');
    },
    [currentEncounterKind, currentFloor, stats],
  );

  const playCard = useCallback(
    (cardUid: string, targetUid?: string) => {
      if (phase !== 'COMBAT' || enemyTurnBusy) return;
      const card = hand.find((c) => c.uid === cardUid);
      if (!card) return;

      const { def, cost, effect } = getCardEffective(card);
      if (player.energy < cost) return;

      const aliveEnemies = enemies.filter((e) => e.hp > 0);
      if (aliveEnemies.length === 0) return;

      let resolvedTargetUid = targetUid;
      if (def.target === 'single' && !resolvedTargetUid) {
        if (aliveEnemies.length === 1) {
          resolvedTargetUid = aliveEnemies[0].uid;
        } else {
          setSelectedCardUid((prev) => (prev === cardUid ? null : cardUid));
          soundEngine.playCardHover();
          return;
        }
      }

      setSelectedCardUid(null);
      setHoveredCardUid(null);

      let nextPlayer: PlayerState = {
        ...player,
        energy: player.energy - cost,
        statuses: { ...player.statuses },
      };

      if (effect.selfDamage) {
        nextPlayer.hp = Math.max(1, nextPlayer.hp - effect.selfDamage);
        pushFloatText('player', `-${effect.selfDamage} HP`, 'damage');
      }

      if (effect.energy) {
        nextPlayer.energy += effect.energy;
        pushFloatText('player', `+${effect.energy} エナジー`, 'buff');
      }

      if (def.type === 'attack' && nextPlayer.statuses.rage > 0) {
        nextPlayer.block += nextPlayer.statuses.rage;
        pushFloatText('player', `🛡️ +${nextPlayer.statuses.rage}`, 'block', '闘争ブロック');
      }

      if (effect.block) {
        const blk = calcBlockGain(effect.block, nextPlayer.statuses);
        nextPlayer.block += blk;
        pushFloatText('player', `🛡️ +${blk}`, 'block', 'ブロック獲得');
        soundEngine.playBlock();
      }

      if (effect.heal) {
        nextPlayer.hp = Math.min(nextPlayer.maxHp, nextPlayer.hp + effect.heal);
        pushFloatText('player', `💚 +${effect.heal}`, 'heal', '回復');
      }

      if (effect.gainStrength) {
        nextPlayer.statuses.strength += effect.gainStrength;
        pushFloatText('player', `筋力 +${effect.gainStrength}`, 'buff');
        soundEngine.playPower();
      }
      if (effect.gainDexterity) {
        nextPlayer.statuses.dexterity += effect.gainDexterity;
        soundEngine.playPower();
      }
      if (effect.gainMetallicize) {
        nextPlayer.statuses.metallicize += effect.gainMetallicize;
        pushFloatText('player', `鋼鉄化 +${effect.gainMetallicize}`, 'buff');
        soundEngine.playPower();
      }
      if (effect.gainRage) {
        nextPlayer.statuses.rage += effect.gainRage;
        pushFloatText('player', `闘争本能 +${effect.gainRage}`, 'buff');
        soundEngine.playPower();
      }

      const nextEnemies = enemies.map((e) => ({
        ...e,
        statuses: { ...e.statuses },
      }));

      const targetList =
        def.target === 'all'
          ? nextEnemies.filter((e) => e.hp > 0)
          : def.target === 'single'
            ? nextEnemies.filter((e) => e.uid === resolvedTargetUid && e.hp > 0)
            : [];

      const hasDamage = effect.damage !== undefined || effect.useBlockAsDamage;
      if (hasDamage && targetList.length > 0) {
        const hits = effect.hits ?? 1;
        const baseDmg = effect.useBlockAsDamage ? nextPlayer.block : (effect.damage ?? 0);
        const strMult = effect.damagePerStrike ? (card.upgraded ? 5 : 3) : 1;
        let anyBlockedOnly = false;
        let maxHpLost = 0;

        targetList.forEach((enemy) => {
          let totalBlocked = 0;
          let totalHpLoss = 0;
          for (let h = 0; h < hits; h += 1) {
            const raw = calcAttackDamage(baseDmg, nextPlayer.statuses, enemy.statuses, strMult);
            const blocked = Math.min(enemy.block, raw);
            enemy.block -= blocked;
            const hpLoss = raw - blocked;
            enemy.hp = Math.max(0, enemy.hp - hpLoss);
            totalBlocked += blocked;
            totalHpLoss += hpLoss;
          }

          if (totalBlocked > 0 && totalHpLoss === 0) {
            anyBlockedOnly = true;
            pushFloatText(enemy.uid, `🛡️ 防御 (${totalBlocked})`, 'blocked', '完全ブロック');
          } else if (totalBlocked > 0) {
            pushFloatText(
              enemy.uid,
              `⚔️ -${totalHpLoss}`,
              totalHpLoss >= 12 ? 'heavy' : 'damage',
              `盾で${totalBlocked}軽減`,
            );
          } else {
            pushFloatText(
              enemy.uid,
              totalHpLoss >= 12 ? `💥 -${totalHpLoss}` : `⚔️ -${totalHpLoss}`,
              totalHpLoss >= 12 ? 'heavy' : 'damage',
              hits > 1 ? `${hits}連撃` : totalHpLoss >= 12 ? '痛恨の一撃！' : undefined,
            );
          }
          maxHpLost = Math.max(maxHpLost, totalHpLoss);
        });

        if (anyBlockedOnly && maxHpLost === 0) {
          soundEngine.playBlockedClang();
        } else {
          soundEngine.playSlash(maxHpLost >= 12 || baseDmg >= 14);
        }

        sceneCtrlRef.current?.triggerCombatEffect({
          attackerUid: 'player',
          targetUid: def.target === 'all' ? 'all' : resolvedTargetUid || 'all',
          colorHex: anyBlockedOnly && maxHpLost === 0
            ? 0x38bdf8
            : def.motif === 'flame'
              ? 0xff7b24
              : def.motif === 'venom'
                ? 0x4ade80
                : 0xf43f5e,
          heavy: maxHpLost >= 12 || baseDmg >= 14,
          cardProjectile: true,
          slash: true,
          shockwave: true,
          hits,
        });
      } else if (def.type === 'skill' || def.type === 'power') {
        sceneCtrlRef.current?.triggerCombatEffect({
          attackerUid: 'player',
          targetUid: def.target === 'all' ? 'all' : 'self',
          colorHex: def.type === 'power' ? 0xfbbf24 : 0x38bdf8,
          heavy: false,
          cardProjectile: def.target === 'all',
          slash: false,
          shockwave: true,
          isGuard: def.type === 'skill',
        });
      }

      targetList.forEach((enemy) => {
        if (enemy.hp <= 0) return;
        if (effect.applyVulnerable) {
          enemy.statuses.vulnerable += effect.applyVulnerable;
          pushFloatText(enemy.uid, `脆弱 +${effect.applyVulnerable}`, 'debuff');
        }
        if (effect.applyWeak) {
          enemy.statuses.weak += effect.applyWeak;
          pushFloatText(enemy.uid, `弱体 +${effect.applyWeak}`, 'debuff');
        }
        if (effect.applyPoison) {
          enemy.statuses.poison += effect.applyPoison;
          pushFloatText(enemy.uid, `☠️ 毒 +${effect.applyPoison}`, 'poison');
        }
      });

      let remainingHand = hand.filter((c) => c.uid !== cardUid);
      let nextDraw = [...drawPile];
      let nextDiscard = [...discardPile];
      const nextExhaust = [...exhaustPile];

      if (def.type === 'power' || effect.exhaust) {
        if (effect.exhaust) nextExhaust.push(card);
      } else {
        nextDiscard.push(card);
      }

      if (effect.draw) {
        const res = drawCardsFromPiles(effect.draw, nextDraw, nextDiscard, remainingHand);
        nextDraw = res.draw;
        nextDiscard = res.discard;
        remainingHand = res.hand;
        soundEngine.playCardDraw();
      }

      setPlayer(nextPlayer);
      setEnemies(nextEnemies);
      setHand(remainingHand);
      setDrawPile(nextDraw);
      setDiscardPile(nextDiscard);
      setExhaustPile(nextExhaust);

      if (nextEnemies.every((e) => e.hp <= 0)) {
        const winDelay = options.fastMode ? 280 : 450;
        const tId = window.setTimeout(() => {
          handleVictoryEncounter(nextPlayer);
        }, winDelay);
        enemyTurnTimersRef.current.push(tId);
      }
    },
    [
      phase,
      enemyTurnBusy,
      hand,
      player,
      enemies,
      drawPile,
      discardPile,
      exhaustPile,
      options.fastMode,
      drawCardsFromPiles,
      pushFloatText,
      handleVictoryEncounter,
    ],
  );

  playCardHandlerRef.current = playCard;

  const endPlayerTurn = useCallback(() => {
    if (phase !== 'COMBAT' || enemyTurnBusy) return;
    setSelectedCardUid(null);
    setHoveredCardUid(null);
    setEnemyTurnBusy(true);

    let workingPlayer: PlayerState = { ...player };
    if (workingPlayer.statuses.metallicize > 0) {
      workingPlayer.block += workingPlayer.statuses.metallicize;
      pushFloatText('player', `🛡️ +${workingPlayer.statuses.metallicize}`, 'block', '鋼鉄化');
      soundEngine.playBlock();
    }
    workingPlayer.statuses = tickEndOfTurnStatuses(workingPlayer.statuses);
    setPlayer(workingPlayer);

    const nextDiscard = [...discardPile, ...hand];
    setHand([]);
    setDiscardPile(nextDiscard);

    const workingEnemies = enemies.map((e) => ({
      ...e,
      block: 0,
      statuses: { ...e.statuses },
    }));

    const aliveIndices = workingEnemies
      .map((e, idx) => (e.hp > 0 ? idx : -1))
      .filter((idx) => idx >= 0);

    const stepInterval = options.fastMode ? 310 : 540;
    let stepDelay = options.fastMode ? 240 : 400;

    aliveIndices.forEach((eIdx) => {
      const tId = window.setTimeout(() => {
        const enemy = workingEnemies[eIdx];
        if (!enemy || enemy.hp <= 0 || workingPlayer.hp <= 0) return;

        if (enemy.statuses.poison > 0) {
          const pDmg = enemy.statuses.poison;
          enemy.hp = Math.max(0, enemy.hp - pDmg);
          enemy.statuses.poison = Math.max(0, enemy.statuses.poison - 1);
          pushFloatText(enemy.uid, `☠️ -${pDmg}`, 'poison', '毒ダメージ');
          soundEngine.playEnemyHit();
          if (enemy.hp <= 0) {
            setEnemies([...workingEnemies]);
            if (workingEnemies.every((e) => e.hp <= 0)) {
              const winTimer = window.setTimeout(
                () => handleVictoryEncounter(workingPlayer),
                380,
              );
              enemyTurnTimersRef.current.push(winTimer);
            }
            return;
          }
        }

        const intent = enemy.intent;
        if (intent.block) {
          enemy.block += intent.block;
          pushFloatText(enemy.uid, `🛡️ +${intent.block}`, 'block', '防御');
          soundEngine.playBlock();
          sceneCtrlRef.current?.triggerCombatEffect({
            attackerUid: enemy.uid,
            targetUid: enemy.uid,
            colorHex: 0x38bdf8,
            slash: false,
            shockwave: true,
          });
        }
        if (intent.gainStrength) {
          enemy.statuses.strength += intent.gainStrength;
          pushFloatText(enemy.uid, `筋力 +${intent.gainStrength}`, 'buff');
          soundEngine.playPower();
        }
        if (intent.applyWeak) {
          workingPlayer = {
            ...workingPlayer,
            statuses: {
              ...workingPlayer.statuses,
              weak: workingPlayer.statuses.weak + intent.applyWeak,
            },
          };
          pushFloatText('player', `弱体 +${intent.applyWeak}`, 'debuff');
        }
        if (intent.applyVulnerable) {
          workingPlayer = {
            ...workingPlayer,
            statuses: {
              ...workingPlayer.statuses,
              vulnerable: workingPlayer.statuses.vulnerable + intent.applyVulnerable,
            },
          };
          pushFloatText('player', `脆弱 +${intent.applyVulnerable}`, 'debuff');
        }

        if (intent.damage !== undefined) {
          const hits = intent.hits ?? 1;
          let totalBlocked = 0;
          let totalHpDmg = 0;
          for (let h = 0; h < hits; h += 1) {
            const raw = calcAttackDamage(
              intent.damage,
              enemy.statuses,
              workingPlayer.statuses,
              1,
            );
            const absorbed = Math.min(workingPlayer.block, raw);
            const hpDmg = raw - absorbed;
            workingPlayer = {
              ...workingPlayer,
              block: workingPlayer.block - absorbed,
              hp: Math.max(0, workingPlayer.hp - hpDmg),
            };
            totalBlocked += absorbed;
            totalHpDmg += hpDmg;
          }

          if (totalBlocked > 0 && totalHpDmg === 0) {
            pushFloatText('player', `🛡️ 完全防御!`, 'blocked', `ブロックで ${totalBlocked} 軽減`);
            soundEngine.playBlockedClang();
          } else if (totalBlocked > 0) {
            pushFloatText(
              'player',
              `⚔️ -${totalHpDmg}`,
              totalHpDmg >= 12 ? 'heavy' : 'damage',
              `盾で${totalBlocked}軽減`,
            );
            soundEngine.playEnemyHit();
          } else {
            pushFloatText(
              'player',
              `⚔️ -${totalHpDmg}`,
              totalHpDmg >= 12 ? 'heavy' : 'damage',
            );
            soundEngine.playEnemyHit();
          }

          sceneCtrlRef.current?.triggerCombatEffect({
            attackerUid: enemy.uid,
            targetUid: 'player',
            colorHex: totalBlocked > 0 && totalHpDmg === 0 ? 0x38bdf8 : 0xf43f5e,
            heavy: totalHpDmg >= 12,
            slash: true,
            shockwave: true,
          });
        }

        enemy.statuses = tickEndOfTurnStatuses(enemy.statuses);
        enemy.turnCount += 1;
        enemy.intent = computeEnemyIntent(enemy.archetype, enemy.turnCount, currentFloor);

        setEnemies([...workingEnemies]);
        setPlayer({ ...workingPlayer });

        if (workingPlayer.hp <= 0) {
          clearTurnTimers();
          setEnemyTurnBusy(false);
          setAbandonedRun(false);
          setPhase('GAME_OVER');
        }
      }, stepDelay);

      enemyTurnTimersRef.current.push(tId);
      stepDelay += stepInterval;
    });

    const endTimer = window.setTimeout(() => {
      if (workingPlayer.hp <= 0 || workingEnemies.every((e) => e.hp <= 0)) return;
      const drawn = drawCardsFromPiles(5, drawPile, nextDiscard, []);
      setPlayer({
        ...workingPlayer,
        block: 0,
        energy: workingPlayer.maxEnergy,
      });
      setDrawPile(drawn.draw);
      setHand(drawn.hand);
      setDiscardPile(drawn.discard);
      setEnemyTurnBusy(false);
      soundEngine.playCardDraw();
    }, stepDelay + 160);
    enemyTurnTimersRef.current.push(endTimer);
  }, [
    phase,
    enemyTurnBusy,
    player,
    discardPile,
    hand,
    enemies,
    currentFloor,
    drawPile,
    options.fastMode,
    drawCardsFromPiles,
    pushFloatText,
    handleVictoryEncounter,
  ]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (optionsOpen) setOptionsOpen(false);
        else if (deckModalMode && deckModalMode !== 'event_upgrade' && deckModalMode !== 'event_remove')
          setDeckModalMode(null);
        else setSelectedCardUid(null);
        return;
      }
      if (phase !== 'COMBAT' || deckModalMode || optionsOpen) return;
      if (e.key === 'e' || e.key === 'E' || e.key === ' ') {
        e.preventDefault();
        endPlayerTurn();
      } else {
        const num = Number(e.key);
        if (num >= 1 && num <= 9 && hand[num - 1]) {
          playCard(hand[num - 1].uid);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, deckModalMode, optionsOpen, hand, playCard, endPlayerTurn]);

  const handleBuyShopItem = (item: ShopItem) => {
    if (item.sold || player.gold < item.price) return;
    soundEngine.playPower();
    setShopItems((prev) =>
      prev.map((it) => (it.id === item.id ? { ...it, sold: true } : it)),
    );
    if (item.kind === 'card' && item.card) {
      setPlayer((prev) => ({
        ...prev,
        gold: prev.gold - item.price,
        deck: [...prev.deck, item.card!],
      }));
    } else if (item.kind === 'relic' && item.relicId) {
      const isChalice = item.relicId === 'obsidian_chalice';
      setPlayer((prev) => ({
        ...prev,
        gold: prev.gold - item.price,
        maxHp: isChalice ? prev.maxHp + 12 : prev.maxHp,
        hp: isChalice ? prev.hp + 12 : prev.hp,
        relics: [...prev.relics, item.relicId!],
      }));
    }
  };

  const handleEventChoice = (choiceId: string) => {
    if (choiceId === 'sacrifice_upgrade') {
      setPlayer((prev) => ({ ...prev, hp: Math.max(1, prev.hp - 8) }));
      setDeckModalMode('event_upgrade');
      soundEngine.playEnemyHit();
    } else if (choiceId === 'pray_heal') {
      setPlayer((prev) => ({ ...prev, hp: Math.min(prev.maxHp, prev.hp + 14) }));
      setEventResult('静かな祈りによって傷が癒えた。（HP +14）');
      soundEngine.playPower();
    } else if (choiceId === 'take_gold') {
      setPlayer((prev) => ({
        ...prev,
        gold: prev.gold + 110,
        hp: Math.max(1, prev.hp - 10),
      }));
      setEventResult('罠の刃を受けつつも黄金像を手に入れた！（+110 G / HP -10）');
      soundEngine.playEnemyHit();
    } else if (choiceId === 'smash_idol') {
      setPlayer((prev) => ({ ...prev, maxHp: prev.maxHp + 6, hp: prev.hp + 6 }));
      setEventResult('台座から溢れる魔力を吸収した。（最大HP +6）');
      soundEngine.playPower();
    } else if (choiceId === 'forge_card') {
      if (player.gold < 50) {
        setEventResult('ゴールドが足りなかった。（50 G 必要）');
        return;
      }
      setPlayer((prev) => ({ ...prev, gold: prev.gold - 50 }));
      setDeckModalMode('event_upgrade');
    } else if (choiceId === 'remove_card') {
      if (player.deck.length <= 4) {
        setEventResult('これ以上デッキを減らせなかった。');
        return;
      }
      setDeckModalMode('event_remove');
    } else {
      // leave
      if (activeEvent.id === 'obsidian_altar') {
        setPlayer((prev) => ({ ...prev, gold: prev.gold + 35 }));
        setEventResult('足元に落ちていた金貨を拾って立ち去った。（+35 G）');
      } else if (activeEvent.id === 'wandering_smith') {
        setPlayer((prev) => ({ ...prev, hp: Math.min(prev.maxHp, prev.hp + 8) }));
        setEventResult('蒼い炎に心を落ち着け、体力を少し回復した。（HP +8）');
      } else {
        setEventResult('慎重に罠を避け、無傷で先へ進んだ。');
      }
      soundEngine.playCardHover();
    }
  };

  const selectedCardObj = hand.find((c) => c.uid === selectedCardUid);
  const hoveredCardObj = hand.find((c) => c.uid === hoveredCardUid) || selectedCardObj;
  const previewCost = hoveredCardObj ? getCardEffective(hoveredCardObj).cost : 0;
  const targetingSingle =
    !!selectedCardObj && CARDS[selectedCardObj.defId].target === 'single';
  const hoveredEnemyObj = enemies.find((e) => e.uid === hoveredEnemyUid);
  const currentNodeType = mapNodes.find((n) => n.id === currentNodeId)?.type;
  const combatTurn = (enemies[0]?.turnCount ?? 0) + 1;
  const hasPlayableCard = hand.some((c) => player.energy >= getCardEffective(c).cost);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0a0d14] text-slate-100">
      {/* Isolated Three.js WebGL Mount Container */}
      <div ref={canvasMountRef} className="fixed inset-0 z-0" />

      {webglLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0a0d14]/95 p-6 text-center">
          <div className="max-w-md rounded-2xl border border-slate-700 bg-[#111624] p-6">
            <h2 className="font-display text-xl font-bold text-amber-300">
              3D描画コンテキストが一時停止しました
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              ブラウザのGPUリソースがリセットされました。ページを再読み込みして再開してください。
            </p>
          </div>
        </div>
      )}

      {/* Persistent Top HUD (hidden on Title) */}
      {phase !== 'TITLE' && (
        <TopHud
          player={player}
          floor={currentFloor}
          phase={phase}
          nodeType={currentNodeType}
          combatTurn={combatTurn}
          muted={options.muted}
          onToggleMute={() => updateOptions({ ...options, muted: !options.muted })}
          onOpenDeck={() => setDeckModalMode('deck')}
          onToggleMap={() => setMapPeekOpen((prev) => !prev)}
          onOpenOptions={() => setOptionsOpen(true)}
          canToggleMap={
            phase === 'COMBAT' ||
            phase === 'REST' ||
            phase === 'MERCHANT' ||
            phase === 'EVENT' ||
            phase === 'TREASURE'
          }
        />
      )}

      {/* Title Screen */}
      {phase === 'TITLE' && (
        <TitleOverlay
          stats={stats}
          onStartRun={startNewRun}
          onOpenOptions={() => setOptionsOpen(true)}
          onOpenCompendium={() => setCompendiumOpen(true)}
        />
      )}

      {/* 3D-Anchored Combat HUD + Bottom Card Hand */}
      {phase === 'COMBAT' && (
        <>
          <CombatWorldOverlay
            anchors={anchors}
            player={player}
            enemies={enemies}
            hoveredEnemyUid={hoveredEnemyUid}
            targetingSingle={targetingSingle}
            floatingTexts={floatingTexts}
            onClickEnemy={(uid) => {
              if (selectedCardUid) {
                playCard(selectedCardUid, uid);
              }
            }}
          />

          {targetingSingle && (
            <div className="fixed top-16 left-1/2 -translate-x-1/2 z-20 px-4 py-1.5 rounded-lg bg-[#141a29]/95 border border-amber-400/75 text-amber-200 text-xs font-bold shadow-[0_6px_18px_rgba(0,0,0,0.75)]">
              対象の敵をクリックして発動（Escでキャンセル）
            </div>
          )}

          {/* Bottom Combat Hand Dock */}
          <div className="fixed inset-x-0 bottom-0 z-20 px-4 pb-3 pt-0 flex items-end justify-between gap-4 pointer-events-none">
            {/* Left: Iconic Energy Orb + Stacked Draw Deck */}
            <div className="pointer-events-auto flex items-end gap-3 shrink-0 pb-1">
              <EnergyOrb
                energy={player.energy}
                maxEnergy={player.maxEnergy}
                previewCost={previewCost}
              />
              <PileDeckIcon
                kind="draw"
                count={drawPile.length}
                onClick={() => setDeckModalMode('draw')}
              />
            </div>

            {/* Center: Playable Card Fan (overflow-visible with adaptive overlap so cards never clip) */}
            <div
              className={`pointer-events-auto flex-1 min-w-0 flex items-end justify-center overflow-visible pt-12 pb-3 px-2 ${
                hand.length >= 8
                  ? '-space-x-12'
                  : hand.length >= 6
                    ? '-space-x-5'
                    : hand.length === 5
                      ? '-space-x-1'
                      : 'gap-2.5'
              }`}
            >
              {hand.map((card, idx) => {
                const { cost } = getCardEffective(card);
                const canPlay = !enemyTurnBusy && player.energy >= cost;
                const isSelected = selectedCardUid === card.uid;
                const isHovered = hoveredCardUid === card.uid;
                return (
                  <div
                    key={card.uid}
                    className={`relative transition-[z-index] ${
                      isSelected || isHovered ? 'z-30' : 'z-10'
                    }`}
                    style={{
                      transform: isSelected
                        ? undefined
                        : `rotate(${(idx - (hand.length - 1) / 2) * 1.3}deg)`,
                    }}
                  >
                    <CardVisual
                      card={card}
                      playable={canPlay}
                      selected={isSelected}
                      playerStatuses={player.statuses}
                      playerBlock={player.block}
                      hoveredEnemy={hoveredEnemyObj}
                      shortcutNum={options.showShortcuts && idx < 9 ? idx + 1 : undefined}
                      onMouseEnter={() => {
                        setHoveredCardUid(card.uid);
                        if (canPlay) soundEngine.playCardHover();
                      }}
                      onMouseLeave={() =>
                        setHoveredCardUid((prev) => (prev === card.uid ? null : prev))
                      }
                      onClick={() => playCard(card.uid)}
                    />
                  </div>
                );
              })}
            </div>

            {/* Right: Iconic Discard Pile + Ornate End Turn Signet */}
            <div className="pointer-events-auto flex items-end gap-3 shrink-0 pb-1">
              <PileDeckIcon
                kind="discard"
                count={discardPile.length}
                onClick={() => setDeckModalMode('discard')}
              />

              <EndTurnButton
                disabled={enemyTurnBusy}
                highlightReady={!enemyTurnBusy && !hasPlayableCard}
                showShortcut={options.showShortcuts}
                onClick={endPlayerTurn}
              />
            </div>
          </div>
        </>
      )}

      {/* Map Screen */}
      {(phase === 'MAP' || mapPeekOpen) && (
        <SpireMapOverlay
          nodes={mapNodes}
          currentNodeId={currentNodeId}
          currentFloor={currentFloor}
          readOnly={phase !== 'MAP'}
          onSelectNode={handleSelectMapNode}
          onClose={phase !== 'MAP' ? () => setMapPeekOpen(false) : undefined}
        />
      )}

      {/* Reward Screen */}
      {phase === 'REWARD' && (
        <RewardOverlay
          goldReward={rewardGold}
          goldClaimed={rewardGoldClaimed}
          cardChoices={rewardCards}
          relicReward={rewardRelic}
          relicClaimed={rewardRelicClaimed}
          onClaimGold={() => {
            if (rewardGoldClaimed) return;
            setRewardGoldClaimed(true);
            setPlayer((prev) => ({ ...prev, gold: prev.gold + rewardGold }));
            soundEngine.playPower();
          }}
          onPickCard={(card) => {
            setPlayer((prev) => ({ ...prev, deck: [...prev.deck, card] }));
            setRewardCards([]);
            soundEngine.playCardDraw();
          }}
          onClaimRelic={() => {
            if (!rewardRelic || rewardRelicClaimed) return;
            setRewardRelicClaimed(true);
            const isChalice = rewardRelic === 'obsidian_chalice';
            setPlayer((prev) => ({
              ...prev,
              maxHp: isChalice ? prev.maxHp + 12 : prev.maxHp,
              hp: isChalice ? prev.hp + 12 : prev.hp,
              relics: [...prev.relics, rewardRelic],
            }));
            soundEngine.playPower();
          }}
          onProceed={() => setPhase('MAP')}
        />
      )}

      {/* Rest Site */}
      {phase === 'REST' && (
        <RestOverlay
          player={player}
          actionDone={restDone}
          onHeal={() => {
            const healAmt = Math.max(12, Math.floor(player.maxHp * 0.3));
            setPlayer((prev) => ({
              ...prev,
              hp: Math.min(prev.maxHp, prev.hp + healAmt),
            }));
            setRestDone(true);
            soundEngine.playPower();
          }}
          onOpenUpgrade={() => setDeckModalMode('upgrade')}
          onProceed={() => setPhase('MAP')}
        />
      )}

      {/* Mystery Event */}
      {phase === 'EVENT' && (
        <MysteryEventOverlay
          event={activeEvent}
          resultMessage={eventResult}
          onChoose={handleEventChoice}
          onProceed={() => setPhase('MAP')}
        />
      )}

      {/* Treasure Room */}
      {phase === 'TREASURE' && (
        <TreasureOverlay
          opened={treasureOpened}
          goldAmount={treasureGold}
          relicId={treasureRelic}
          onOpenChest={() => {
            if (treasureOpened) return;
            setTreasureOpened(true);
            setPlayer((prev) => {
              const isChalice = treasureRelic === 'obsidian_chalice';
              return {
                ...prev,
                gold: prev.gold + treasureGold,
                maxHp: isChalice ? prev.maxHp + 12 : prev.maxHp,
                hp: isChalice ? prev.hp + 12 : prev.hp,
                relics: treasureRelic ? [...prev.relics, treasureRelic] : prev.relics,
              };
            });
            soundEngine.playVictory();
          }}
          onProceed={() => setPhase('MAP')}
        />
      )}

      {/* Merchant */}
      {phase === 'MERCHANT' && (
        <MerchantOverlay
          player={player}
          items={shopItems}
          removeUsed={shopRemoveUsed}
          removeCost={75}
          onBuyItem={handleBuyShopItem}
          onOpenRemove={() => setDeckModalMode('remove')}
          onProceed={() => setPhase('MAP')}
        />
      )}

      {/* Victory / Game Over / Abandon */}
      {(phase === 'VICTORY' || phase === 'GAME_OVER') && (
        <EndRunOverlay
          victory={phase === 'VICTORY'}
          abandoned={abandonedRun}
          floor={currentFloor}
          deckCount={player.deck.length}
          onRestart={startNewRun}
          onReturnTitle={handleReturnToTitle}
        />
      )}

      {/* Title Compendium / Encyclopedia Modal */}
      {compendiumOpen && (
        <CompendiumModal onClose={() => setCompendiumOpen(false)} />
      )}

      {/* Settings & Give Up Modal */}
      {optionsOpen && (
        <OptionsModal
          options={options}
          inRun={phase !== 'TITLE' && phase !== 'VICTORY' && phase !== 'GAME_OVER'}
          onUpdateOptions={updateOptions}
          onAbandonRun={handleAbandonRun}
          onRestartRun={startNewRun}
          onClose={() => setOptionsOpen(false)}
        />
      )}

      {/* Deck / Pile / Upgrade / Remove Modal */}
      {deckModalMode && (
        <DeckModal
          mode={deckModalMode}
          title={
            deckModalMode === 'draw'
              ? `山札 (${drawPile.length}枚)`
              : deckModalMode === 'discard'
                ? `捨札 (${discardPile.length}枚)`
                : deckModalMode === 'upgrade' || deckModalMode === 'event_upgrade'
                  ? 'カードを鍛える'
                  : deckModalMode === 'remove' || deckModalMode === 'event_remove'
                    ? 'カード削除'
                    : `所持デッキ (${player.deck.length}枚)`
          }
          subtitle={
            deckModalMode === 'upgrade' || deckModalMode === 'event_upgrade'
              ? '強化したい未強化カードを1枚選んでください'
              : deckModalMode === 'remove' || deckModalMode === 'event_remove'
                ? 'デッキから取り除くカードを1枚選んでください'
                : undefined
          }
          cards={
            deckModalMode === 'draw'
              ? drawPile
              : deckModalMode === 'discard'
                ? discardPile
                : player.deck
          }
          selectableFilter={
            deckModalMode === 'upgrade' || deckModalMode === 'event_upgrade'
              ? (c) => !c.upgraded
              : deckModalMode === 'remove' || deckModalMode === 'event_remove'
                ? () => true
                : undefined
          }
          onSelectCard={
            deckModalMode === 'upgrade'
              ? (card) => {
                  setPlayer((prev) => ({
                    ...prev,
                    deck: prev.deck.map((c) =>
                      c.uid === card.uid ? { ...c, upgraded: true } : c,
                    ),
                  }));
                  setDeckModalMode(null);
                  setRestDone(true);
                  soundEngine.playPower();
                }
              : deckModalMode === 'event_upgrade'
                ? (card) => {
                    const { name } = getCardEffective(card);
                    setPlayer((prev) => ({
                      ...prev,
                      deck: prev.deck.map((c) =>
                        c.uid === card.uid ? { ...c, upgraded: true } : c,
                      ),
                    }));
                    setDeckModalMode(null);
                    setEventResult(`「${name}」が強化され、より鋭い力を宿した！`);
                    soundEngine.playPower();
                  }
                : deckModalMode === 'remove'
                  ? (card) => {
                      setPlayer((prev) => ({
                        ...prev,
                        gold: prev.gold - 75,
                        deck: prev.deck.filter((c) => c.uid !== card.uid),
                      }));
                      setDeckModalMode(null);
                      setShopRemoveUsed(true);
                      soundEngine.playSlash(false);
                    }
                  : deckModalMode === 'event_remove'
                    ? (card) => {
                        const { name } = getCardEffective(card);
                        setPlayer((prev) => ({
                          ...prev,
                          deck: prev.deck.filter((c) => c.uid !== card.uid),
                        }));
                        setDeckModalMode(null);
                        setEventResult(`「${name}」をデッキから取り除いた。`);
                        soundEngine.playSlash(false);
                      }
                    : undefined
          }
          onClose={() => setDeckModalMode(null)}
        />
      )}
    </div>
  );
}
