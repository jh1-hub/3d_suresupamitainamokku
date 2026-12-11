import { CardDef, CardInstance, RelicDef, StatusEffects } from './types';

export const EMPTY_STATUSES = (): StatusEffects => ({
  strength: 0,
  dexterity: 0,
  weak: 0,
  vulnerable: 0,
  poison: 0,
  metallicize: 0,
  rage: 0,
});

export const CARDS: Record<string, CardDef> = {
  strike: {
    id: 'strike',
    name: '斬撃',
    type: 'attack',
    rarity: 'starter',
    cost: 1,
    target: 'single',
    description: '敵1体に6ダメージを与える。',
    effect: { damage: 6 },
    upgradedName: '斬撃+',
    upgradedDescription: '敵1体に9ダメージを与える。',
    upgradedEffect: { damage: 9 },
    motif: 'slash',
  },
  defend: {
    id: 'defend',
    name: '防御',
    type: 'skill',
    rarity: 'starter',
    cost: 1,
    target: 'self',
    description: 'ブロックを5得る。',
    effect: { block: 5 },
    upgradedName: '防御+',
    upgradedDescription: 'ブロックを8得る。',
    upgradedEffect: { block: 8 },
    motif: 'shield',
  },
  bash: {
    id: 'bash',
    name: '強打',
    type: 'attack',
    rarity: 'starter',
    cost: 2,
    target: 'single',
    description: '8ダメージを与え、脆弱を2付与する。',
    effect: { damage: 8, applyVulnerable: 2 },
    upgradedName: '強打+',
    upgradedDescription: '11ダメージを与え、脆弱を3付与する。',
    upgradedEffect: { damage: 11, applyVulnerable: 3 },
    motif: 'bash',
  },
  cleave: {
    id: 'cleave',
    name: '薙ぎ払い',
    type: 'attack',
    rarity: 'common',
    cost: 1,
    target: 'all',
    description: '敵全体に8ダメージを与える。',
    effect: { damage: 8 },
    upgradedName: '薙ぎ払い+',
    upgradedDescription: '敵全体に11ダメージを与える。',
    upgradedEffect: { damage: 11 },
    motif: 'whirl',
  },
  iron_wave: {
    id: 'iron_wave',
    name: '鉄の波動',
    type: 'attack',
    rarity: 'common',
    cost: 1,
    target: 'single',
    description: '5ダメージを与え、ブロックを5得る。',
    effect: { damage: 5, block: 5 },
    upgradedName: '鉄の波動+',
    upgradedDescription: '7ダメージを与え、ブロックを7得る。',
    upgradedEffect: { damage: 7, block: 7 },
    motif: 'shield',
  },
  pommel_strike: {
    id: 'pommel_strike',
    name: '柄打ち',
    type: 'attack',
    rarity: 'common',
    cost: 1,
    target: 'single',
    description: '9ダメージを与え、カードを1枚引く。',
    effect: { damage: 9, draw: 1 },
    upgradedName: '柄打ち+',
    upgradedDescription: '11ダメージを与え、カードを2枚引く。',
    upgradedEffect: { damage: 11, draw: 2 },
    motif: 'slash',
  },
  twin_strike: {
    id: 'twin_strike',
    name: '二連斬',
    type: 'attack',
    rarity: 'common',
    cost: 1,
    target: 'single',
    description: '5ダメージを2回与える。',
    effect: { damage: 5, hits: 2 },
    upgradedName: '二連斬+',
    upgradedDescription: '7ダメージを2回与える。',
    upgradedEffect: { damage: 7, hits: 2 },
    motif: 'lightning',
  },
  shrug_it_off: {
    id: 'shrug_it_off',
    name: '受け流し',
    type: 'skill',
    rarity: 'common',
    cost: 1,
    target: 'self',
    description: 'ブロックを8得て、カードを1枚引く。',
    effect: { block: 8, draw: 1 },
    upgradedName: '受け流し+',
    upgradedDescription: 'ブロックを11得て、カードを1枚引く。',
    upgradedEffect: { block: 11, draw: 1 },
    motif: 'shield',
  },
  venom_edge: {
    id: 'venom_edge',
    name: '毒刃の一撃',
    type: 'attack',
    rarity: 'common',
    cost: 1,
    target: 'single',
    description: '6ダメージを与え、毒を3付与する。',
    effect: { damage: 6, applyPoison: 3 },
    upgradedName: '毒刃の一撃+',
    upgradedDescription: '8ダメージを与え、毒を5付与する。',
    upgradedEffect: { damage: 8, applyPoison: 5 },
    motif: 'venom',
  },
  intimidate: {
    id: 'intimidate',
    name: '威圧の咆哮',
    type: 'skill',
    rarity: 'uncommon',
    cost: 0,
    target: 'all',
    description: '敵全体に弱体を2付与する。（廃棄）',
    effect: { applyWeak: 2, exhaust: true },
    upgradedName: '威圧の咆哮+',
    upgradedDescription: '敵全体に弱体を3付与する。（廃棄）',
    upgradedEffect: { applyWeak: 3, exhaust: true },
    motif: 'berserk',
  },
  blood_letting: {
    id: 'blood_letting',
    name: '血の代償',
    type: 'skill',
    rarity: 'uncommon',
    cost: 0,
    target: 'self',
    description: 'HPを3失い、エナジーを2得る。',
    effect: { selfDamage: 3, energy: 2 },
    upgradedName: '血の代償+',
    upgradedDescription: 'HPを3失い、エナジーを3得る。',
    upgradedEffect: { selfDamage: 3, energy: 3 },
    motif: 'blood',
  },
  body_slam: {
    id: 'body_slam',
    name: 'シールドバッシュ',
    type: 'attack',
    rarity: 'uncommon',
    cost: 1,
    target: 'single',
    description: '現在のブロック値に等しいダメージを与える。',
    effect: { useBlockAsDamage: true },
    upgradedName: 'シールドバッシュ+',
    upgradedCost: 0,
    upgradedDescription: '現在のブロック値に等しいダメージを与える。',
    upgradedEffect: { useBlockAsDamage: true },
    motif: 'fortress',
  },
  inflame: {
    id: 'inflame',
    name: '戦意高揚',
    type: 'power',
    rarity: 'uncommon',
    cost: 1,
    target: 'self',
    description: '筋力を2得る。',
    effect: { gainStrength: 2 },
    upgradedName: '戦意高揚+',
    upgradedDescription: '筋力を3得る。',
    upgradedEffect: { gainStrength: 3 },
    motif: 'flame',
  },
  metallicize: {
    id: 'metallicize',
    name: '鋼鉄化',
    type: 'power',
    rarity: 'uncommon',
    cost: 1,
    target: 'self',
    description: '毎ターン終了時、ブロックを3得る。',
    effect: { gainMetallicize: 3 },
    upgradedName: '鋼鉄化+',
    upgradedDescription: '毎ターン終了時、ブロックを4得る。',
    upgradedEffect: { gainMetallicize: 4 },
    motif: 'forge',
  },
  flame_barrier: {
    id: 'flame_barrier',
    name: '炎の障壁',
    type: 'skill',
    rarity: 'uncommon',
    cost: 2,
    target: 'self',
    description: 'ブロックを12得て、筋力を1得る。',
    effect: { block: 12, gainStrength: 1 },
    upgradedName: '炎の障壁+',
    upgradedDescription: 'ブロックを16得て、筋力を2得る。',
    upgradedEffect: { block: 16, gainStrength: 2 },
    motif: 'flame',
  },
  heavy_blade: {
    id: 'heavy_blade',
    name: '重剛剣',
    type: 'attack',
    rarity: 'uncommon',
    cost: 2,
    target: 'single',
    description: '14ダメージを与える。筋力の効果が3倍乗る。',
    effect: { damage: 14, damagePerStrike: true },
    upgradedName: '重剛剣+',
    upgradedDescription: '14ダメージを与える。筋力の効果が5倍乗る。',
    upgradedEffect: { damage: 14, damagePerStrike: true },
    motif: 'bash',
  },
  bludgeon: {
    id: 'bludgeon',
    name: '脳天砕き',
    type: 'attack',
    rarity: 'rare',
    cost: 3,
    target: 'single',
    description: '敵1体に32ダメージを与える。',
    effect: { damage: 32 },
    upgradedName: '脳天砕き+',
    upgradedDescription: '敵1体に42ダメージを与える。',
    upgradedEffect: { damage: 42 },
    motif: 'bash',
  },
  impervious: {
    id: 'impervious',
    name: '絶対防御',
    type: 'skill',
    rarity: 'rare',
    cost: 2,
    target: 'self',
    description: 'ブロックを30得る。（廃棄）',
    effect: { block: 30, exhaust: true },
    upgradedName: '絶対防御+',
    upgradedDescription: 'ブロックを40得る。（廃棄）',
    upgradedEffect: { block: 40, exhaust: true },
    motif: 'fortress',
  },
  battle_rage: {
    id: 'battle_rage',
    name: '闘争本能',
    type: 'power',
    rarity: 'rare',
    cost: 1,
    target: 'self',
    description: 'アタックを使うたびブロックを3得る。',
    effect: { gainRage: 3 },
    upgradedName: '闘争本能+',
    upgradedCost: 0,
    upgradedDescription: 'アタックを使うたびブロックを4得る。',
    upgradedEffect: { gainRage: 4 },
    motif: 'berserk',
  },
  reaper: {
    id: 'reaper',
    name: '死神の鎌',
    type: 'attack',
    rarity: 'rare',
    cost: 2,
    target: 'all',
    description: '敵全体に5ダメージを与え、HPを5回復する。（廃棄）',
    effect: { damage: 5, heal: 5, exhaust: true },
    upgradedName: '死神の鎌+',
    upgradedDescription: '敵全体に7ダメージを与え、HPを8回復する。（廃棄）',
    upgradedEffect: { damage: 7, heal: 8, exhaust: true },
    motif: 'blood',
  },
};

export const RELICS: Record<string, RelicDef> = {
  burning_blood: {
    id: 'burning_blood',
    name: '燃える血潮',
    description: '戦闘終了時、HPを6回復する。',
    price: 0,
    icon: 'blood',
  },
  whetstone: {
    id: 'whetstone',
    name: '古代の砥石',
    description: '戦闘開始時、筋力を1得る。',
    price: 150,
    icon: 'whetstone',
  },
  iron_buckler: {
    id: 'iron_buckler',
    name: '黒曜のバックラー',
    description: '戦闘開始時、ブロックを7得る。',
    price: 140,
    icon: 'buckler',
  },
  sage_lantern: {
    id: 'sage_lantern',
    name: '賢者のランタン',
    description: '1ターン目の開始時、エナジーを1追加で得る。',
    price: 180,
    icon: 'lantern',
  },
  viper_fang: {
    id: 'viper_fang',
    name: '毒蛇の牙',
    description: '戦闘開始時、敵全体に毒を2付与する。',
    price: 160,
    icon: 'fang',
  },
  obsidian_chalice: {
    id: 'obsidian_chalice',
    name: '聖杯の残滓',
    description: '最大HPが12増加する。',
    price: 170,
    icon: 'chalice',
  },
};

let uidCounter = 1;
export function nextUid(prefix = 'id'): string {
  uidCounter += 1;
  return `${prefix}_${uidCounter}_${Math.random().toString(36).slice(2, 6)}`;
}

export function createStarterDeck(): CardInstance[] {
  const list: string[] = [
    'strike',
    'strike',
    'strike',
    'strike',
    'strike',
    'defend',
    'defend',
    'defend',
    'defend',
    'bash',
  ];
  return list.map((defId) => ({
    uid: nextUid('card'),
    defId,
    upgraded: false,
  }));
}

export function getCardEffective(card: CardInstance) {
  const def = CARDS[card.defId];
  return {
    def,
    name: card.upgraded ? def.upgradedName : def.name,
    cost: card.upgraded && def.upgradedCost !== undefined ? def.upgradedCost : def.cost,
    description: card.upgraded ? def.upgradedDescription : def.description,
    effect: card.upgraded ? def.upgradedEffect : def.effect,
  };
}

export function rollRewardCards(count: number, eliteBonus = false): CardInstance[] {
  const pool = Object.values(CARDS).filter((c) => c.rarity !== 'starter');
  const chosen: CardInstance[] = [];
  const usedIds = new Set<string>();

  for (let i = 0; i < count; i += 1) {
    const roll = Math.random();
    let targetRarity: 'common' | 'uncommon' | 'rare' = 'common';
    if (eliteBonus) {
      targetRarity = roll < 0.3 ? 'rare' : roll < 0.75 ? 'uncommon' : 'common';
    } else {
      targetRarity = roll < 0.14 ? 'rare' : roll < 0.52 ? 'uncommon' : 'common';
    }

    let candidates = pool.filter((c) => c.rarity === targetRarity && !usedIds.has(c.id));
    if (candidates.length === 0) {
      candidates = pool.filter((c) => !usedIds.has(c.id));
    }
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    usedIds.add(pick.id);
    chosen.push({
      uid: nextUid('card'),
      defId: pick.id,
      upgraded: false,
    });
  }
  return chosen;
}
