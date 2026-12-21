/**
 * @fileoverview The Ur, one point of expected damage a turn, and the transformations a worth is built from.
 *
 * @module modules/labs-trees/domain/turns/ur
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-19
 */

import { tierLevel } from '../spells/health';
import { landing, WORKED } from './anchor';
import type { Build } from './build';
import { average, parsePool } from './dice';
import { peerHp, SURE, swingPools, turnAt, type Fight } from './turn';

/**
 * Knobs of the transformations.
 *
 * @interface UrKnobs
 * @property {number} extra - Weight of each target after the first.
 * @property {number} output - Raw output of a tier, in Ur for each tier.
 * @property {number} lasts - Rounds a lasting effect is read to last.
 */
export interface UrKnobs {
  extra: number;
  output: number;
  lasts: number;
}

/**
 * One priced thing.
 *
 * @interface UrPrice
 * @property {string} name - What is priced.
 * @property {boolean} approx - Whether it is a transformation, priced as an approximate Ur.
 * @property {number[]} at - Ur by level.
 */
export interface UrPrice {
  name: string;
  approx: boolean;
  at: number[];
}

/**
 * One worked spell taken from its Ur to its score.
 *
 * @interface UrSpell
 * @property {string} name - Spell name.
 * @property {number} level - First level of its tier.
 * @property {string} pool - Dice after the port.
 * @property {number} ur - Expected damage on one target.
 * @property {number} targets - Targets the spell is read at.
 * @property {number} spread - Factor of the targets.
 * @property {number} cast - Ur of the cast over its targets.
 * @property {number} yard - Raw output of its tier.
 * @property {number} score - Cast over the raw output.
 * @property {number} rider - Ur its rider keeps off, over its targets.
 * @property {number} whole - Score with the rider.
 * @property {number} fuzz - Share of its worth that is approximate Ur.
 * @property {number} fail - Share of a peer one target loses on a failed save.
 * @property {string} cost - Actions the cast costs at its tier.
 * @property {number} spent - Ur the floor build makes with those actions.
 * @property {number} back - Total Ur over the Ur given up.
 */
export interface UrSpell {
  name: string;
  level: number;
  pool: string;
  ur: number;
  targets: number;
  spread: number;
  cast: number;
  yard: number;
  score: number;
  rider: number;
  whole: number;
  fuzz: number;
  fail: number;
  cost: string;
  spent: number;
  back: number;
}

/**
 * Knobs of the spell port.
 *
 * @constant UR_KNOBS
 * @type {Readonly<UrKnobs>}
 */
export const UR_KNOBS: Readonly<UrKnobs> = {
  extra: 0.3,
  output: 12,
  lasts: 3,
};

/**
 * Returns the factor of hitting several targets.
 *
 * @function targetFactor
 * @param {number} targets - Targets.
 * @param {UrKnobs} k - Knobs.
 * @returns {number} One for the first target plus a weight for each other.
 */
export function targetFactor(targets: number, k: UrKnobs): number {
  return 1 + k.extra * (targets - 1);
}

/**
 * Returns the factor of holding several casts.
 *
 * @function castFactor
 * @param {number} casts - Casts.
 * @returns {number} One for the first cast plus its share of the rote for each other.
 */
export function castFactor(casts: number): number {
  return casts > 0 ? 2 - 1 / casts : 0;
}

/**
 * Prices one point of accuracy on a build, which is one point of Defence against its mirror.
 *
 * @function accuracyUr
 * @param {Build} b - Build.
 * @param {number} level - Level.
 * @param {Fight} f - Conditions.
 * @returns {number} Ur a turn.
 */
export function accuracyUr(b: Build, level: number, f: Fight): number {
  return (
    turnAt(b, level, { ...f, p: f.p + 0.05 }).turn - turnAt(b, level, f).turn
  );
}

/**
 * Returns the actions a cast costs past its Major action.
 *
 * @function castExtra
 * @param {number} tier - Spell level.
 * @returns {number} Further actions, infinite from tier 9.
 */
export function castExtra(tier: number): number {
  return tier > 8 ? Infinity : Math.ceil(tier / 2) - 1;
}

/**
 * Prices the actions of a turn by what a build swings with them.
 *
 * @function actionUr
 * @param {Build} b - Build.
 * @param {number} level - Level.
 * @param {Fight} f - Conditions.
 * @returns {{major: number, other: number, turn: number}} Ur of the heavy swings, of one light swing and of the turn.
 */
export function actionUr(
  b: Build,
  level: number,
  f: Fight,
): { major: number; other: number; turn: number } {
  const pools = swingPools(b, level);
  const p = Math.max(0, Math.min(SURE, f.p + b.aim));
  const other = p * average({ dice: pools.assault[0].dice, flat: 0 });
  const swings = pools.assault.length + (b.minor === null ? 0 : 1);
  const turn = turnAt(b, level, f).turn;
  return { major: turn - other * (swings - pools.flats), other, turn };
}

/**
 * Prices plain bonuses in Ur on one build.
 *
 * @function urPrices
 * @param {Build} b - Build that holds the bonus, and the mirror that attacks it.
 * @param {readonly number[]} levels - Levels.
 * @param {Fight} f - Conditions.
 * @returns {UrPrice[]} One row per thing.
 */
export function urPrices(
  b: Build,
  levels: readonly number[],
  f: Fight,
): UrPrice[] {
  const p = Math.max(0, Math.min(SURE, f.p + b.aim));
  const turn = (level: number, over: Partial<Fight> = {}, of: Build = b) =>
    turnAt(of, level, { ...f, ...over }).turn;
  const stepped: Build = {
    ...b,
    weapon: b.weapon + 1,
    minor: b.minor === null ? null : b.minor + 1,
  };
  const count = (level: number): number =>
    swingPools(b, level).assault.length + (b.minor === null ? 0 : 1);
  const rows: ReadonlyArray<[string, boolean, (level: number) => number]> = [
    ['+1 damage on one swing', false, () => p],
    ['+1 hit point, or 1 healed', false, () => 1],
    ['A barrier of 1', false, () => 1.2],
    ['+1 damage on each heavy swing', false, (l) => p * swingPools(b, l).flats],
    ['+1 damage on every swing', false, (l) => p * count(l)],
    ['+1 accuracy, or +1 Defence', true, (l) => accuracyUr(b, l, f)],
    ['A die step on the weapon', true, (l) => turn(l, {}, stepped) - turn(l)],
    ['Resistance 1', true, (l) => turn(l) - turn(l, { dr: f.dr + 1 })],
    [
      'One light swing',
      false,
      (l) => p * average({ dice: swingPools(b, l).assault[0].dice, flat: 0 }),
    ],
    ['A whole turn', false, (l) => turn(l)],
    ['A peer', false, (l) => peerHp(l)],
  ];
  return rows.map(([name, approx, of]) => ({
    name,
    approx,
    at: levels.map(of),
  }));
}

/**
 * Takes each worked spell from its Ur to its score.
 *
 * @function urSpells
 * @param {Build} b - Build a rider and the actions are priced on.
 * @param {Fight} f - Conditions, with the chance the save fails.
 * @param {UrKnobs} k - Knobs.
 * @returns {UrSpell[]} One row per spell.
 */
export function urSpells(b: Build, f: Fight, k: UrKnobs): UrSpell[] {
  return WORKED.map((w) => {
    const level = tierLevel(w.tier, 3);
    const hit = average(parsePool(w.ported));
    const ur = hit * landing(f.p, true);
    const spread = targetFactor(w.targets, k);
    const yard = k.output * w.tier;
    const rider =
      (w.dulls ?? 0) * accuracyUr(b, level, f) * f.p * k.lasts * spread;
    const act = actionUr(b, level, f);
    const extra = castExtra(w.tier);
    const spent = Math.min(act.turn, act.major + extra * act.other);
    return {
      name: w.name,
      level,
      pool: w.ported,
      ur,
      targets: w.targets,
      spread,
      cast: ur * spread,
      yard,
      score: (ur * spread) / yard,
      rider,
      whole: (ur * spread + rider) / yard,
      fuzz: rider / (ur * spread + rider),
      fail: hit / peerHp(level),
      cost: Number.isFinite(extra)
        ? `Major${extra ? ` + ${extra}` : ''}`
        : 'All',
      spent,
      back: (ur * spread + rider) / spent,
    };
  });
}
