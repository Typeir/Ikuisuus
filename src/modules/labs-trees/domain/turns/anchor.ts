/**
 * @fileoverview Spell damage anchored to the Assault of a reference build, beside the old curve.
 *
 * @module modules/labs-trees/domain/turns/anchor
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-14
 */

import type { Build } from './build';
import { BUILDS } from './catalogue';
import { tierLevel } from '../spells/health';
import { average, nearest, parsePool, poolText } from './dice';
import { median, turnAt, type Fight } from './turn';

/**
 * Spell worked as an example.
 *
 * @interface Worked
 * @property {string} name - Spell name.
 * @property {number} rank - Spell level as written.
 * @property {string} pool - Written damage.
 * @property {number} size - Die size the spell keeps.
 * @property {number} tier - Spell level after the port.
 * @property {string} ported - Damage after the port.
 * @property {boolean} ruled - Whether the ported damage is ruled.
 * @property {number} targets - Targets the port read the spell at.
 * @property {number} [dulls] - Points a failed save takes off the attack rolls of a target.
 */
export interface Worked {
  name: string;
  rank: number;
  pool: string;
  size: number;
  tier: number;
  ported: string;
  ruled: boolean;
  targets: number;
  dulls?: number;
}

/**
 * Old compression curve of the port, by level.
 *
 * @constant OLD_K
 * @type {ReadonlyArray<readonly [number, number]>}
 */
export const OLD_K: ReadonlyArray<readonly [number, number]> = [
  [1, 1.2],
  [2, 0.71],
  [4, 0.57],
  [6, 0.39],
  [8, 0.37],
  [10, 0.34],
  [12, 0.27],
  [15, 0.25],
  [18, 0.23],
  [20, 0.22],
];

/**
 * Worked spells, each a save that halves, with the level and dice of the rated-tier port.
 *
 * @constant WORKED
 * @type {readonly Worked[]}
 */
export const WORKED: readonly Worked[] = [
  {
    name: 'Pyroblast',
    rank: 3,
    pool: '8d6',
    size: 6,
    tier: 2,
    ported: '6d6',
    ruled: true,
    targets: 3,
  },
  {
    name: 'Cone of Cold',
    rank: 5,
    pool: '8d8',
    size: 8,
    tier: 3,
    ported: '5d8',
    ruled: true,
    targets: 4,
  },
  {
    name: 'Mind Blast',
    rank: 5,
    pool: '6d8',
    size: 8,
    tier: 3,
    ported: '5d8',
    ruled: false,
    targets: 3,
    dulls: 3.5,
  },
  {
    name: 'Hellfire Orb',
    rank: 7,
    pool: '10d6 + 10d6',
    size: 6,
    tier: 5,
    ported: '14d6',
    ruled: false,
    targets: 3,
  },
  {
    name: 'Sunburst',
    rank: 8,
    pool: '12d6',
    size: 6,
    tier: 5,
    ported: '12d6',
    ruled: false,
    targets: 4,
  },
];

/**
 * Returns the old curve at a level.
 *
 * @function oldK
 * @param {number} level - Level.
 * @returns {number} Value of the last listed level at or below it.
 */
export function oldK(level: number): number {
  return OLD_K.findLast(([l]) => l <= level)?.[1] ?? OLD_K[0][1];
}

/**
 * Returns the share of its damage a save spell lands.
 *
 * @function landing
 * @param {number} p - Chance the save fails.
 * @param {boolean} half - Whether a passed save halves.
 * @returns {number} Share.
 */
export function landing(p: number, half: boolean): number {
  return half ? p + (1 - p) / 2 : p;
}

/**
 * Returns the level the port read a spell level at.
 *
 * @function portLevel
 * @param {number} rank - Spell level.
 * @returns {number} Level.
 */
export function portLevel(rank: number): number {
  return 2 * rank - 1;
}

/**
 * Returns the named builds the reference is taken over.
 *
 * @function referenceBuilds
 * @returns {Build[]} Named builds with half their points in Constitution.
 */
export function referenceBuilds(): Build[] {
  return BUILDS.filter((b) => b.spread === 'main').map((b) => ({
    ...b,
    spread: 'half',
  }));
}

/**
 * Returns the expected Assault of the reference.
 *
 * @function reference
 * @param {readonly Build[]} builds - Reference builds.
 * @param {number} level - Level.
 * @param {Fight} f - Conditions.
 * @returns {number} Median expected Assault.
 */
export function reference(
  builds: readonly Build[],
  level: number,
  f: Fight,
): number {
  return median(builds.map((b) => turnAt(b, level, f).assault));
}

/**
 * Returns the raw Attack action of a 5e two-hander.
 *
 * @function fiveAttack
 * @param {number} level - Level.
 * @param {boolean} fighter - Whether the character is a fighter.
 * @returns {number} Damage when every attack hits.
 */
export function fiveAttack(level: number, fighter: boolean): number {
  const mod = level >= 8 ? 5 : level >= 4 ? 4 : 3;
  const extra = fighter ? [5, 11, 20] : [5];
  return (1 + extra.filter((l) => l <= level).length) * (7 + mod);
}

/**
 * Returns the hit points of a 5e character at the average of each die.
 *
 * @function fiveHp
 * @param {number} die - Hit die size.
 * @param {number} level - Level.
 * @param {number} con - Constitution modifier.
 * @returns {number} Hit points.
 */
export function fiveHp(die: number, level: number, con: number): number {
  return die + (level - 1) * (die / 2 + 1) + level * con;
}

/**
 * Returns the damage a cast wastes on a target.
 *
 * @function waste
 * @param {number} damage - Damage of the cast.
 * @param {number} hp - Hit points of the target.
 * @returns {number} Damage past the hit points.
 */
export function waste(damage: number, hp: number): number {
  return Math.max(0, damage - hp);
}

/**
 * Returns the members of a Formation one area cast drops.
 *
 * @function formationDrops
 * @param {number} damage - Damage of the cast on one member.
 * @param {number} hp - Hit points of one member.
 * @param {number} members - Members of the Formation.
 * @returns {number} Members dropped, with damage doubled and carried over.
 */
export function formationDrops(
  damage: number,
  hp: number,
  members: number,
): number {
  return Math.min(members, Math.floor((members * 2 * damage) / hp));
}

/**
 * One worked spell read at one level.
 *
 * @interface SpellRow
 * @property {string} name - Spell name.
 * @property {string} read - How the level was read.
 * @property {number} level - Level.
 * @property {string} pool - Dice the row reads.
 * @property {string} state - Whether the dice are written, ruled or a draft.
 * @property {number} written - Expected damage of those dice.
 * @property {number} assault - Reference Assault.
 * @property {number} cut - Expected damage after the old curve.
 * @property {string} dice - Dice nearest to the anchored target.
 */
export interface SpellRow {
  name: string;
  read: string;
  level: number;
  pool: string;
  state: string;
  written: number;
  assault: number;
  cut: number;
  dice: string;
}

/**
 * Works out each worked spell as written at the port level and as ported at the first level of its tier.
 *
 * @function workedRows
 * @param {number} p - Chance the save fails.
 * @param {number} ratio - Assaults the anchored cast is worth.
 * @param {(level: number) => number} assaultAt - Reference Assault by level.
 * @returns {SpellRow[]} Two rows per spell.
 */
export function workedRows(
  p: number,
  ratio: number,
  assaultAt: (level: number) => number,
): SpellRow[] {
  const lands = landing(p, true);
  const row = (
    w: Worked,
    read: string,
    level: number,
    pool: string,
    state: string,
  ): SpellRow => {
    const assault = assaultAt(level);
    return {
      name: w.name,
      read,
      level,
      pool,
      state,
      written: average(parsePool(pool)) * lands,
      assault,
      cut: average(parsePool(w.pool)) * oldK(portLevel(w.rank)) * lands,
      dice: poolText(nearest((ratio * assault) / lands, w.size, 0)),
    };
  };
  return WORKED.flatMap((w) => [
    row(w, 'port', portLevel(w.rank), w.pool, 'written'),
    row(w, 'tier', tierLevel(w.tier, 3), w.ported, w.ruled ? 'ruled' : 'draft'),
  ]);
}
