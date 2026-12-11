export type GamePhase =
  | 'TITLE'
  | 'MAP'
  | 'COMBAT'
  | 'REWARD'
  | 'REST'
  | 'MERCHANT'
  | 'EVENT'
  | 'TREASURE'
  | 'VICTORY'
  | 'GAME_OVER';

export type CardType = 'attack' | 'skill' | 'power';
export type CardRarity = 'starter' | 'common' | 'uncommon' | 'rare';
export type CardTarget = 'single' | 'all' | 'self';

export interface StatusEffects {
  strength: number;
  dexterity: number;
  weak: number;
  vulnerable: number;
  poison: number;
  metallicize: number;
  rage: number;
}

export interface CardEffect {
  damage?: number;
  hits?: number;
  block?: number;
  draw?: number;
  energy?: number;
  applyVulnerable?: number;
  applyWeak?: number;
  applyPoison?: number;
  gainStrength?: number;
  gainDexterity?: number;
  gainMetallicize?: number;
  gainRage?: number;
  selfDamage?: number;
  heal?: number;
  exhaust?: boolean;
  damagePerStrike?: boolean;
  useBlockAsDamage?: boolean;
}

export interface CardDef {
  id: string;
  name: string;
  type: CardType;
  rarity: CardRarity;
  cost: number;
  target: CardTarget;
  description: string;
  effect: CardEffect;
  upgradedName: string;
  upgradedCost?: number;
  upgradedDescription: string;
  upgradedEffect: CardEffect;
  motif:
    | 'slash'
    | 'shield'
    | 'flame'
    | 'bash'
    | 'whirl'
    | 'venom'
    | 'forge'
    | 'lightning'
    | 'fortress'
    | 'blood'
    | 'berserk';
}

export interface CardInstance {
  uid: string;
  defId: string;
  upgraded: boolean;
}

export interface RelicDef {
  id: string;
  name: string;
  description: string;
  price: number;
  icon: 'blood' | 'whetstone' | 'lantern' | 'buckler' | 'fang' | 'chalice';
}

export type EnemyArchetype =
  | 'slime_small'
  | 'slime_king'
  | 'cultist'
  | 'automaton'
  | 'sentinel'
  | 'dragon_warden';

export type IntentType = 'attack' | 'defend' | 'buff' | 'debuff' | 'attack_defend';

export interface EnemyIntent {
  type: IntentType;
  label: string;
  damage?: number;
  hits?: number;
  block?: number;
  applyWeak?: number;
  applyVulnerable?: number;
  gainStrength?: number;
}

export interface EnemyInstance {
  uid: string;
  archetype: EnemyArchetype;
  name: string;
  maxHp: number;
  hp: number;
  block: number;
  statuses: StatusEffects;
  intent: EnemyIntent;
  turnCount: number;
  isBoss?: boolean;
  isElite?: boolean;
}

export type MapNodeType =
  | 'combat'
  | 'elite'
  | 'rest'
  | 'merchant'
  | 'event'
  | 'treasure'
  | 'boss';

export interface MapNode {
  id: string;
  floor: number; // 0..10
  lane: number; // 0..3
  xJitter: number; // -1..1 for organic cartography offset
  yJitter: number;
  type: MapNodeType;
  nextIds: string[];
  visited: boolean;
}

export interface FloatingText {
  id: string;
  targetUid: string;
  text: string;
  subText?: string;
  tone: 'damage' | 'heavy' | 'blocked' | 'block' | 'heal' | 'buff' | 'debuff' | 'poison';
}

export interface ShopItem {
  id: string;
  kind: 'card' | 'relic';
  card?: CardInstance;
  relicId?: string;
  price: number;
  sold: boolean;
}

export interface MysteryEvent {
  id: string;
  title: string;
  description: string;
  choices: {
    id: string;
    label: string;
    subLabel: string;
  }[];
}

export interface GameOptions {
  muted: boolean;
  volume: number; // 0..1
  fastMode: boolean;
  screenShake: boolean;
  showShortcuts: boolean;
}

export interface RunStats {
  bestFloor: number;
  victories: number;
  runsPlayed: number;
}

export interface PlayerState {
  maxHp: number;
  hp: number;
  block: number;
  energy: number;
  maxEnergy: number;
  gold: number;
  statuses: StatusEffects;
  relics: string[];
  deck: CardInstance[];
}
