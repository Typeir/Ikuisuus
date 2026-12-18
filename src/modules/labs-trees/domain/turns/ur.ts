/**
 * @fileoverview The Ur, one point of expected damage a turn, and the transformations a worth is built from.
 *
 * @module modules/labs-trees/domain/turns/ur
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-18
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
 * @property {number} extra - Least weight of a target after the first.
 * @property {number} power - Power the hit share is raised to before it lifts that weight.
 * @property {number} later - Weight of each cast against the cast before it.
 * @property {number} output - Raw output of a tier, in Ur for each tier.
 * @property {number} port - Reference Assaults the line of the port was worth.
 * @property {number} cap - Share of a peer the line may not pass on one target.
 * @property {number} lasts - Turns a rider is read to last.
 */
export interface UrKnobs {
  extra: number;
  power: number;
  later: number;
  output: number;
  port: number;
  cap: number;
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
 * @property {number} port - Score on the line of the port.
 * @property {number} rider - Ur its rider keeps off, over its targets.
 * @property {number} whole - Score with the rider.
 * @property {number} fuzz - Share of its worth that is approximate Ur.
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
  port: number;
  rider: number;
  whole: number;
  fuzz: number;
}

/**
 * Knobs of the spell port.
 *
 * @constant UR_KNOBS
 * @type {Readonly<UrKnobs>}
 */
export const UR_KNOBS: Readonly<UrKnobs> = {
  extra: 0.3,
  power: 6,
  later: 0.5,
  output: 12,
  port: 2.3,
  cap: 0.8,
  lasts: 2,
};

/**
 * Returns the factor of hitting several targets.
 *
 * @function targetFactor
 * @param {number} hit - Damage of one hit before the save.
 * @param {number} peer - Hit points of a peer.
 * @param {number} targets - Targets.
 * @param {UrKnobs} k - Knobs.
 * @returns {number} One for the first target plus a weight for each other.
 */
export function targetFactor(
  hit: number,
  peer: number,
  targets: number,
  k: UrKnobs,
): number {
  const share = Math.min(1, hit / peer);
  const weight = k.extra + (1 - k.extra) * share ** k.power;
  return 1 + weight * (targets - 1);
}

/**
 * Returns the factor of holding several casts.
 *
 * @function castFactor
 * @param {number} casts - Casts.
 * @param {UrKnobs} k - Knobs.
 * @returns {number} One for the first cast plus a falling weight for each other.
 */
export function castFactor(casts: number, k: UrKnobs): number {
  return Array.from({ length: casts }, (_, i) => k.later ** i).reduce(
    (total, w) => total + w,
    0,
  );
}

/**
 * Returns the Ur of a cast on the line.
 *
 * @function yardOf
 * @param {number} raw - Ur of the line before the cap.
 * @param {number} peer - Hit points of a peer.
 * @param {number} spread - Factor of the targets.
 * @param {UrKnobs} k - Knobs.
 * @returns {number} The line, held under its share of a peer.
 */
export function yardOf(
  raw: number,
  peer: number,
  spread: number,
  k: UrKnobs,
): number {
  return Math.min(raw, k.cap * peer * spread);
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
 * @param {number} p - Chance the save fails.
 * @param {(level: number) => number} assaultAt - Reference Assault by level.
 * @param {(level: number) => number} pointAt - Ur of a point of accuracy by level.
 * @param {UrKnobs} k - Knobs.
 * @returns {UrSpell[]} One row per spell.
 */
export function urSpells(
  p: number,
  assaultAt: (level: number) => number,
  pointAt: (level: number) => number,
  k: UrKnobs,
): UrSpell[] {
  return WORKED.map((w) => {
    const level = tierLevel(w.tier, 3);
    const hit = average(parsePool(w.ported));
    const ur = hit * landing(p, true);
    const spread = targetFactor(hit, peerHp(level), w.targets, k);
    const yard = yardOf(k.output * w.tier, peerHp(level), spread, k);
    const old = yardOf(k.port * assaultAt(level), peerHp(level), spread, k);
    const rider = (w.dulls ?? 0) * pointAt(level) * p * k.lasts * spread;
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
      port: (ur * spread) / old,
      rider,
      whole: (ur * spread + rider) / yard,
      fuzz: rider / (ur * spread + rider),
    };
  });
}
