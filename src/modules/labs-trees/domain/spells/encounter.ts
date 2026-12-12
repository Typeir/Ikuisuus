/**
 * @fileoverview Encounter budgets in Experience and the bodies a budget buys at one Lethality.
 *
 * @module modules/labs-trees/domain/spells/encounter
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-11
 */

import { xpFor } from '@/modules/library/domain/derive';

/**
 * Fights of one difficulty in a Recovery.
 *
 * @interface Fight
 * @property {number} multiple - Multiple of the easy budget.
 * @property {number} count - Fights of that difficulty.
 */
export interface Fight {
  multiple: number;
  count: number;
}

/**
 * Party an encounter is built for.
 *
 * @interface Party
 * @property {number} level - Level of the characters.
 * @property {number} worth - Factor on the level the budget is read at.
 * @property {number} size - Characters in the party.
 */
export interface Party {
  level: number;
  worth: number;
  size: number;
}

/**
 * Highest Lethality on the Experience ladder.
 *
 * @constant TOP_LETHALITY
 * @type {number}
 */
export const TOP_LETHALITY: number = 35;

/**
 * Parses `multiple x count` fights joined by commas.
 *
 * @function parseMix
 * @param {string} text - Fights such as `5x3,10x4`.
 * @returns {Fight[]} Fights in order.
 */
export function parseMix(text: string): Fight[] {
  return text.split(',').map((part) => {
    const [multiple, count] = part.split('x').map(Number);
    return { multiple, count };
  });
}

/**
 * Returns the Lethality a party's budget is read at.
 *
 * @function budgetLevel
 * @param {Party} party - Party.
 * @returns {number} Lethality, capped at the top of the ladder.
 */
export function budgetLevel(party: Party): number {
  return Math.min(TOP_LETHALITY, Math.round(party.level * party.worth));
}

/**
 * Returns the Experience budget of one fight.
 *
 * @function fightBudget
 * @param {Party} party - Party.
 * @param {number} multiple - Multiple of the easy budget.
 * @returns {number} Experience.
 */
export function fightBudget(party: Party, multiple: number): number {
  return Number(xpFor(budgetLevel(party))) * multiple;
}

/**
 * Returns how many identical monsters a budget buys.
 *
 * @function bodies
 * @param {number} budget - Experience budget.
 * @param {number} lethality - Lethality of the monster.
 * @param {Party} party - Party.
 * @returns {number} Monsters, each counted once more for every party size of monsters before it.
 */
export function bodies(
  budget: number,
  lethality: number,
  party: Party,
): number {
  const each = xpFor(lethality);
  if (!each) return 0;
  const peer = lethality >= budgetLevel(party);
  let n = 0;
  let units = 0;
  const cost = (count: number, weight: number): number =>
    weight * each * (peer && count > 1 ? 2 : 1);
  while (cost(n + 1, units + Math.ceil((n + 1) / party.size)) <= budget) {
    n++;
    units += Math.ceil(n / party.size);
  }
  return n;
}

/**
 * Returns the monsters of one Lethality a whole Recovery holds.
 *
 * @function recoveryBodies
 * @param {readonly Fight[]} mix - Fights of the Recovery.
 * @param {number} lethality - Lethality of the monster.
 * @param {Party} party - Party.
 * @returns {number} Monsters over every fight.
 */
export function recoveryBodies(
  mix: readonly Fight[],
  lethality: number,
  party: Party,
): number {
  return mix.reduce(
    (sum, f) =>
      sum + f.count * bodies(fightBudget(party, f.multiple), lethality, party),
    0,
  );
}
