import { EMPTY_STATUSES, nextUid } from './catalog';
import { EnemyArchetype, EnemyInstance, EnemyIntent } from './types';

export function computeEnemyIntent(
  archetype: EnemyArchetype,
  turn: number,
  floor: number,
): EnemyIntent {
  const scale = 1 + Math.floor(floor / 3) * 0.15;

  switch (archetype) {
    case 'slime_small': {
      if (turn % 2 === 0) {
        const dmg = Math.round(7 * scale);
        return { type: 'attack', label: `体当たり`, damage: dmg, hits: 1 };
      }
      return { type: 'debuff', label: '粘液噴射', applyWeak: 1 };
    }

    case 'slime_king': {
      const cycle = turn % 3;
      if (cycle === 0) {
        return {
          type: 'debuff',
          label: '腐食の粘液',
          applyVulnerable: 2,
          block: 6,
        };
      }
      if (cycle === 1) {
        const dmg = Math.round(13 * scale);
        return { type: 'attack', label: '強酸プレス', damage: dmg, hits: 1 };
      }
      const dmg = Math.round(5 * scale);
      return {
        type: 'attack_defend',
        label: '分裂連撃',
        damage: dmg,
        hits: 2,
        block: 8,
      };
    }

    case 'cultist': {
      if (turn === 0) {
        return { type: 'buff', label: '黒曜の詠唱', gainStrength: 3 };
      }
      const dmg = Math.round(7 * scale);
      return { type: 'attack', label: '儀式斬り', damage: dmg, hits: 1 };
    }

    case 'automaton': {
      const cycle = turn % 3;
      if (cycle === 0) {
        const dmg = Math.round(6 * scale);
        return {
          type: 'attack_defend',
          label: '鉄壁砲撃',
          damage: dmg,
          hits: 1,
          block: 10,
        };
      }
      if (cycle === 1) {
        const dmg = Math.round(12 * scale);
        return { type: 'attack', label: '重装レーザー', damage: dmg, hits: 1 };
      }
      return { type: 'buff', label: '過充電', gainStrength: 2, block: 8 };
    }

    case 'sentinel': {
      const cycle = turn % 3;
      if (cycle === 0) {
        const dmg = Math.round(8 * scale);
        return { type: 'attack', label: '双連光線', damage: dmg, hits: 2 };
      }
      if (cycle === 1) {
        return {
          type: 'defend',
          label: '古代障壁',
          block: 16,
          gainStrength: 2,
        };
      }
      const dmg = Math.round(18 * scale);
      return { type: 'attack', label: '破砕の衝撃', damage: dmg, hits: 1 };
    }

    case 'dragon_warden': {
      const cycle = turn % 4;
      if (cycle === 0) {
        return {
          type: 'attack_defend',
          label: '竜鱗の威圧',
          damage: 11,
          hits: 1,
          block: 14,
          applyWeak: 1,
        };
      }
      if (cycle === 1) {
        return {
          type: 'attack',
          label: '黒炎の連撃',
          damage: 7,
          hits: 3,
        };
      }
      if (cycle === 2) {
        return {
          type: 'buff',
          label: '深紅の覚醒',
          gainStrength: 3,
          block: 16,
        };
      }
      return {
        type: 'attack',
        label: '煉獄ブレス',
        damage: 26,
        hits: 1,
      };
    }
  }
}

function makeEnemy(
  archetype: EnemyArchetype,
  name: string,
  baseHp: number,
  floor: number,
  opts?: { isBoss?: boolean; isElite?: boolean },
): EnemyInstance {
  const hp = Math.round(baseHp * (1 + floor * 0.04));
  return {
    uid: nextUid('enemy'),
    archetype,
    name,
    maxHp: hp,
    hp,
    block: 0,
    statuses: EMPTY_STATUSES(),
    intent: computeEnemyIntent(archetype, 0, floor),
    turnCount: 0,
    isBoss: opts?.isBoss,
    isElite: opts?.isElite,
  };
}

export function generateEncounter(
  floor: number,
  kind: 'combat' | 'elite' | 'boss',
): EnemyInstance[] {
  if (kind === 'boss') {
    return [makeEnemy('dragon_warden', '尖塔の炎竜・イグニス', 135, 0, { isBoss: true })];
  }

  if (kind === 'elite') {
    if (Math.random() < 0.5) {
      return [
        makeEnemy('sentinel', '黒曜の巨神兵', 78, floor, { isElite: true }),
      ];
    }
    return [
      makeEnemy('slime_king', '王冠スライム', 54, floor, { isElite: true }),
      makeEnemy('cultist', '深淵の狂信者', 34, floor, { isElite: true }),
    ];
  }

  // Normal combat
  if (floor <= 1) {
    return Math.random() < 0.5
      ? [makeEnemy('cultist', '深淵の狂信者', 36, floor)]
      : [
          makeEnemy('slime_small', '酸スライム', 22, floor),
          makeEnemy('slime_small', '酸スライム(亜種)', 20, floor),
        ];
  }

  const roll = Math.random();
  if (roll < 0.34) {
    return [makeEnemy('automaton', '古代の番人', 48, floor)];
  }
  if (roll < 0.67) {
    return [
      makeEnemy('cultist', '深淵の狂信者', 34, floor),
      makeEnemy('slime_small', '酸スライム', 24, floor),
    ];
  }
  return [makeEnemy('slime_king', '腐食スライム', 52, floor)];
}
