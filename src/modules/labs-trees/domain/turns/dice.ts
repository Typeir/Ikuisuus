/**
 * @fileoverview Dice pools on the damage ladder and what damage reduction lets through.
 *
 * @module modules/labs-trees/domain/turns/dice
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-14
 */

/**
 * Dice of one size.
 *
 * @interface Dice
 * @property {number} count - Dice rolled.
 * @property {number} size - Faces of a die, 1 for a die that deals a flat 1.
 */
export interface Dice {
  count: number;
  size: number;
}

/**
 * Damage expression of one hit or one cast.
 *
 * @interface Pool
 * @property {readonly Dice[]} dice - Dice groups.
 * @property {number} flat - Flat damage.
 */
export interface Pool {
  dice: readonly Dice[];
  flat: number;
}

/**
 * Reading of damage reduction.
 *
 * @typedef {'steps' | 'flat'} DrRule
 */
export type DrRule = 'steps' | 'flat';

/**
 * Damage ladder from a flat 1 upwards.
 *
 * @constant LADDER
 * @type {readonly Dice[]}
 */
export const LADDER: readonly Dice[] = [
  { count: 1, size: 1 },
  { count: 1, size: 4 },
  { count: 1, size: 6 },
  { count: 1, size: 8 },
  { count: 1, size: 10 },
  { count: 1, size: 12 },
  { count: 2, size: 8 },
  { count: 2, size: 10 },
  { count: 2, size: 12 },
  { count: 4, size: 8 },
  { count: 4, size: 10 },
  { count: 4, size: 12 },
  { count: 8, size: 8 },
];

/**
 * Die sizes a die shrinks through, smallest first.
 *
 * @constant SIZES
 * @type {readonly number[]}
 */
export const SIZES: readonly number[] = [1, 4, 6, 8, 10, 12];

/**
 * Returns the dice of a ladder rung, held inside the ladder.
 *
 * @function rung
 * @param {number} index - Rung, 0 for the flat 1.
 * @returns {Dice} Dice of the rung.
 */
export function rung(index: number): Dice {
  return LADDER[Math.max(0, Math.min(LADDER.length - 1, index))];
}

/**
 * Parses an expression such as `3d12 + 10` or `10d6 + 10d6`.
 *
 * @function parsePool
 * @param {string} text - Expression.
 * @returns {Pool} Pool.
 */
export function parsePool(text: string): Pool {
  const dice: Dice[] = [];
  let flat = 0;
  for (const part of text.split('+').map((p) => p.trim())) {
    const [count, size] = part.split('d').map(Number);
    if (part.includes('d')) dice.push({ count, size });
    else flat += count;
  }
  return { dice, flat };
}

/**
 * Writes a pool as an expression.
 *
 * @function poolText
 * @param {Pool} pool - Pool.
 * @returns {string} Expression.
 */
export function poolText(pool: Pool): string {
  const parts = pool.dice.map((d) =>
    d.size === 1 ? String(d.count) : `${d.count}d${d.size}`,
  );
  if (pool.flat || !parts.length) parts.push(String(pool.flat));
  return parts.join(' + ');
}

/**
 * Returns the average of a pool.
 *
 * @function average
 * @param {Pool} pool - Pool.
 * @returns {number} Average.
 */
export function average(pool: Pool): number {
  return pool.dice.reduce(
    (sum, d) => sum + (d.count * (d.size + 1)) / 2,
    pool.flat,
  );
}

/**
 * Returns a pool with every die at its highest face, as a Fold stratagem deals it.
 *
 * @function maximum
 * @param {Pool} pool - Pool.
 * @returns {number} Maximum.
 */
export function maximum(pool: Pool): number {
  return pool.dice.reduce((sum, d) => sum + d.count * d.size, pool.flat);
}

/**
 * Shrinks dice by a number of sizes and keeps their count.
 *
 * @function shrink
 * @param {Dice} dice - Dice.
 * @param {number} steps - Sizes to drop.
 * @returns {Dice} Shrunk dice, a flat 1 each at the floor.
 */
export function shrink(dice: Dice, steps: number): Dice {
  const at = SIZES.findLastIndex((s) => s <= dice.size);
  return { count: dice.count, size: SIZES[Math.max(0, at - steps)] };
}

/**
 * Returns the sizes the largest die of a pool can still drop.
 *
 * @function room
 * @param {Pool} pool - Pool.
 * @returns {number} Sizes above the floor.
 */
export function room(pool: Pool): number {
  return Math.max(
    0,
    ...pool.dice.map((d) => SIZES.findLastIndex((s) => s <= d.size)),
  );
}

/**
 * Applies damage reduction to a pool under one reading.
 *
 * @function reduced
 * @param {Pool} pool - Pool.
 * @param {number} dr - Damage reduction.
 * @param {DrRule} rule - Reading.
 * @returns {{pool: Pool, off: number}} Shrunk pool and the flat loss left.
 */
export function reduced(
  pool: Pool,
  dr: number,
  rule: DrRule,
): { pool: Pool; off: number } {
  if (rule === 'flat') return { pool, off: dr };
  const steps = Math.min(dr, room(pool));
  return {
    pool: { dice: pool.dice.map((d) => shrink(d, steps)), flat: pool.flat },
    off: dr - steps,
  };
}

/**
 * Returns the chance of each dice total, flat left out.
 *
 * @function distribution
 * @param {Pool} pool - Pool.
 * @returns {number[]} Chances by total, from 0.
 */
export function distribution(pool: Pool): number[] {
  let chances = [1];
  for (const d of pool.dice)
    for (let n = 0; n < d.count; n++) {
      const next: number[] = new Array(chances.length + d.size).fill(0);
      chances.forEach((c, total) => {
        for (let face = 1; face <= d.size; face++)
          next[total + face] += c / d.size;
      });
      chances = next;
    }
  return chances;
}

/**
 * Returns the expected damage of a pool after damage reduction, never below 0.
 *
 * @function through
 * @param {Pool} pool - Pool.
 * @param {number} dr - Damage reduction.
 * @param {DrRule} rule - Reading.
 * @returns {number} Expected damage.
 */
export function through(pool: Pool, dr: number, rule: DrRule): number {
  const r = reduced(pool, dr, rule);
  const lowest = r.pool.dice.reduce((sum, d) => sum + d.count, r.pool.flat);
  if (lowest >= r.off) return average(r.pool) - r.off;
  return distribution(r.pool).reduce(
    (sum, c, total) => sum + c * Math.max(0, total + r.pool.flat - r.off),
    0,
  );
}

/**
 * Finds the pool of one die size nearest to a target average.
 *
 * @function nearest
 * @param {number} target - Target average.
 * @param {number} size - Die size.
 * @param {number} flat - Flat damage of the pool.
 * @returns {Pool} Pool of at least one die.
 */
export function nearest(target: number, size: number, flat: number): Pool {
  const each = (size + 1) / 2;
  const low = Math.max(1, Math.floor((target - flat) / each));
  const miss = (n: number): number => Math.abs(n * each + flat - target);
  const count = miss(low + 1) < miss(low) ? low + 1 : low;
  return { dice: [{ count, size }], flat };
}

/**
 * Finds the pool of one die size whose damage after reduction is nearest to a target.
 *
 * @function fitted
 * @param {number} target - Target damage after reduction.
 * @param {number} size - Die size.
 * @param {number} flat - Flat damage of the pool.
 * @param {number} dr - Damage reduction.
 * @param {DrRule} rule - Reading.
 * @returns {Pool} Pool of at least one die.
 */
export function fitted(
  target: number,
  size: number,
  flat: number,
  dr: number,
  rule: DrRule,
): Pool {
  const at = (count: number): Pool => ({ dice: [{ count, size }], flat });
  const miss = (count: number): number =>
    Math.abs(through(at(count), dr, rule) - target);
  let count = 1;
  while (count < 99 && through(at(count), dr, rule) < target) count++;
  return at(count > 1 && miss(count - 1) <= miss(count) ? count - 1 : count);
}
