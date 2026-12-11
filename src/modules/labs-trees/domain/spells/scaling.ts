/**
 * @fileoverview Cantrip steps by level and the growth a raised rote needs to reach a native cast.
 *
 * @module modules/labs-trees/domain/spells/scaling
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-11
 */

/**
 * What a raised cast needs to reach a native cast of one spell level.
 *
 * @interface Reach
 * @property {number} level - Stored spell level.
 * @property {number} target - Damage of the native cast.
 * @property {number} step - Casts' worth each level raised must add.
 * @property {number} factor - Factor each level raised must multiply by.
 */
export interface Reach {
  level: number;
  target: number;
  step: number;
  factor: number;
}

/**
 * Returns the damage of a cantrip at a level.
 *
 * @function cantripAt
 * @param {number} base - Damage before any step.
 * @param {readonly number[]} steps - Levels the cantrip steps at.
 * @param {number} gain - Share of the base one step adds.
 * @param {number} level - Vocation level.
 * @returns {number} Damage.
 */
export function cantripAt(
  base: number,
  steps: readonly number[],
  gain: number,
  level: number,
): number {
  return base * (1 + gain * steps.filter((s) => s <= level).length);
}

/**
 * Returns the damage fit by spell level from the damage of the first level.
 *
 * @function fitLine
 * @param {number} first - Damage at spell level 1.
 * @param {number} growth - Growth factor per spell level.
 * @param {number} top - Highest spell level.
 * @returns {number[]} Damage by spell level, with index 0 unused.
 */
export function fitLine(first: number, growth: number, top: number): number[] {
  return Array.from({ length: top + 1 }, (_, level) =>
    level ? first * growth ** (level - 1) : 0,
  );
}

/**
 * Returns the damage of one cast raised by a fixed amount per level.
 *
 * @function addedCast
 * @param {number} perCast - Damage of one cast at spell level 1.
 * @param {number} step - Casts' worth one level adds.
 * @param {number} level - Stored spell level.
 * @returns {number} Damage.
 */
export function addedCast(
  perCast: number,
  step: number,
  level: number,
): number {
  return perCast * (1 + step * (level - 1));
}

/**
 * Returns what a spell level 1 cast needs per level raised to reach each target.
 *
 * @function reach
 * @param {number} perCast - Damage of one cast at spell level 1.
 * @param {readonly number[]} targets - Native damage by spell level, with index 0 unused.
 * @returns {Reach[]} One entry per spell level from 2.
 */
export function reach(perCast: number, targets: readonly number[]): Reach[] {
  return targets.slice(2).map((target, i) => {
    const raised = i + 1;
    return {
      level: raised + 1,
      target,
      step: (target / perCast - 1) / raised,
      factor: (target / perCast) ** (1 / raised),
    };
  });
}
