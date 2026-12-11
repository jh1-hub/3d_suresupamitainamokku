import { getCardEffective } from './catalog';
import { CardInstance, EnemyInstance, StatusEffects } from './types';

export function shuffleCards<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

export function calcAttackDamage(
  baseDamage: number,
  attackerStatuses: StatusEffects,
  defenderStatuses: StatusEffects,
  strengthMultiplier = 1,
): number {
  let dmg = baseDamage + attackerStatuses.strength * strengthMultiplier;
  if (attackerStatuses.weak > 0) {
    dmg = Math.floor(dmg * 0.75);
  }
  if (defenderStatuses.vulnerable > 0) {
    dmg = Math.floor(dmg * 1.5);
  }
  return Math.max(0, dmg);
}

export function calcBlockGain(baseBlock: number, statuses: StatusEffects): number {
  return Math.max(0, baseBlock + statuses.dexterity);
}

export function previewCardDamage(
  card: CardInstance,
  playerStatuses: StatusEffects,
  playerBlock: number,
  targetEnemy?: EnemyInstance,
): number | null {
  const { effect } = getCardEffective(card);
  if (effect.useBlockAsDamage) {
    const dummyDefender = targetEnemy ? targetEnemy.statuses : { ...playerStatuses, vulnerable: 0 };
    return calcAttackDamage(playerBlock, playerStatuses, dummyDefender, 1);
  }
  if (effect.damage === undefined) return null;
  const mult = effect.damagePerStrike ? (card.upgraded ? 5 : 3) : 1;
  const defenderStatuses = targetEnemy
    ? targetEnemy.statuses
    : { strength: 0, dexterity: 0, weak: 0, vulnerable: 0, poison: 0, metallicize: 0, rage: 0 };
  return calcAttackDamage(effect.damage, playerStatuses, defenderStatuses, mult);
}

export function previewEnemyAttackDamage(
  enemy: EnemyInstance,
  playerStatuses: StatusEffects,
): number | null {
  if (enemy.intent.damage === undefined) return null;
  return calcAttackDamage(enemy.intent.damage, enemy.statuses, playerStatuses, 1);
}

export function tickEndOfTurnStatuses(statuses: StatusEffects): StatusEffects {
  return {
    ...statuses,
    weak: Math.max(0, statuses.weak - 1),
    vulnerable: Math.max(0, statuses.vulnerable - 1),
  };
}
