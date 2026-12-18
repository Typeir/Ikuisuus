/**
 * @fileoverview Scores, weapon dice and hit points of a character build by level.
 *
 * @module modules/labs-trees/domain/turns/build
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-14
 */

import { tierOf } from '../spells/model';
import { LADDER, rung, type Dice } from './dice';

/**
 * Feature line of a vocation.
 *
 * @typedef {'fighter' | 'martial' | 'half'} Track
 */
export type Track = 'fighter' | 'martial' | 'half';

/**
 * Where the point of each level goes.
 *
 * @typedef {'main' | 'half' | 'con'} Spread
 */
export type Spread = 'main' | 'half' | 'con';

/**
 * Whether a build holds Grand Blows on its heavy swings.
 *
 * @typedef {'none' | 'heavy'} Grand
 */
export type Grand = 'none' | 'heavy';

/**
 * Character build.
 *
 * @interface Build
 * @property {string} name - Build name.
 * @property {Track} track - Feature line.
 * @property {number} rank - Tier bonuses of the highest main stat rank the build takes.
 * @property {Spread} spread - Where the level points go.
 * @property {number} die - Hit die size.
 * @property {number} tough - Stacks of Tough.
 * @property {number} conRank - Tier bonuses of the highest Constitution rank the build takes.
 * @property {number} weapon - Ladder rung of the weapon at Mundane.
 * @property {number | null} minor - Rung of the Minor swing weapon, null for no swing.
 * @property {number} flat - Flat damage a style adds to a heavy swing.
 * @property {Grand} grand - Grand Blows held.
 * @property {boolean} pour - Whether Reckless Abandon is up.
 * @property {boolean} offMod - Whether the Minor swing adds the modifier.
 * @property {number | null} flatCap - Most heavy swings in an Assault.
 * @property {number} aim - Shift of the chance to hit.
 */
export interface Build {
  name: string;
  track: Track;
  rank: number;
  spread: Spread;
  die: number;
  tough: number;
  conRank: number;
  weapon: number;
  minor: number | null;
  flat: number;
  grand: Grand;
  pour: boolean;
  offMod: boolean;
  flatCap: number | null;
  aim: number;
}

/**
 * Levels that give Celerity and Resilience.
 *
 * @constant CELERITY
 * @type {readonly number[]}
 */
export const CELERITY: readonly number[] = [4, 12, 20];

/**
 * Levels that give Extended Assault.
 *
 * @constant EXTENDED
 * @type {readonly number[]}
 */
export const EXTENDED: readonly number[] = [8, 16, 24];

/**
 * Standard array slots of the main stat and of Constitution.
 *
 * @constant SLOTS
 * @type {Readonly<{main: number, con: number}>}
 */
export const SLOTS: Readonly<{ main: number; con: number }> = {
  main: 5,
  con: 4,
};

/**
 * Score a stat needs before the feat of each rank, indexed by the tier bonuses the rank adds.
 *
 * @constant RANK_GATES
 * @type {readonly number[]}
 */
export const RANK_GATES: readonly number[] = [0, 0, 20, 45];

/**
 * Quality names by rungs above Mundane.
 *
 * @constant QUALITIES
 * @type {readonly string[]}
 */
export const QUALITIES: readonly string[] = [
  'Mundane',
  'Enhanced',
  'Superior',
  'Supreme',
  'Perfected',
  'True',
];

/**
 * Counts the breakpoints a level has reached.
 *
 * @function reached
 * @param {readonly number[]} levels - Breakpoints.
 * @param {number} level - Level.
 * @returns {number} Breakpoints at or below the level.
 */
export function reached(levels: readonly number[], level: number): number {
  return levels.filter((l) => l <= level).length;
}

/**
 * Returns the level points in the main stat and in Constitution.
 *
 * @function points
 * @param {Spread} spread - Spread.
 * @param {number} level - Level.
 * @returns {{main: number, con: number}} Points.
 */
export function points(
  spread: Spread,
  level: number,
): { main: number; con: number } {
  const main =
    spread === 'main' ? level : spread === 'half' ? Math.ceil(level / 2) : 0;
  return { main, con: level - main };
}

/**
 * Returns a score from its slot, rank and level points.
 *
 * @function score
 * @param {number} slot - Array slot.
 * @param {number} rank - Tier bonuses the rank adds.
 * @param {number} level - Level.
 * @param {number} spent - Level points in the score.
 * @returns {number} Score.
 */
export function score(
  slot: number,
  rank: number,
  level: number,
  spent: number,
): number {
  return slot + Math.floor(rank * tierOf(level)) + spent;
}

/**
 * Returns the rank a stat holds at a level, with each rank past Proficient gated by the score.
 *
 * @function heldRank
 * @param {number} slot - Array slot.
 * @param {number} rank - Tier bonuses of the highest rank the build takes.
 * @param {number} level - Level.
 * @param {number} spent - Level points in the score.
 * @returns {number} Tier bonuses the held rank adds.
 */
export function heldRank(
  slot: number,
  rank: number,
  level: number,
  spent: number,
): number {
  let held = Math.min(rank, 1);
  while (held < rank && score(slot, held, level, spent) >= RANK_GATES[held + 1])
    held++;
  return held;
}

/**
 * Returns the modifier of the main stat.
 *
 * @function modifier
 * @param {Build} b - Build.
 * @param {number} level - Level.
 * @returns {number} Half the score, rounded down.
 */
export function modifier(b: Build, level: number): number {
  const spent = points(b.spread, level).main;
  const rank = heldRank(SLOTS.main, b.rank, level, spent);
  return Math.floor(score(SLOTS.main, rank, level, spent) / 2);
}

/**
 * Quality rungs above Mundane by tier, from tier 1.
 *
 * @constant QUALITY_BY_TIER
 * @type {readonly number[]}
 */
export const QUALITY_BY_TIER: readonly number[] = [
  0, 0, 1, 1, 2, 2, 3, 3, 4, 5,
];

/**
 * Returns the quality rungs a party holds at a level.
 *
 * @function quality
 * @param {number} level - Level.
 * @returns {number} Rungs above Mundane.
 */
export function quality(level: number): number {
  return QUALITY_BY_TIER[Math.min(10, tierOf(level)) - 1];
}

/**
 * Returns the dice of a weapon at the quality held.
 *
 * @function weaponDice
 * @param {number} mundane - Ladder rung at Mundane.
 * @param {number} level - Level.
 * @returns {Dice} Dice.
 */
export function weaponDice(mundane: number, level: number): Dice {
  return rung(mundane + quality(level));
}

/**
 * Returns the maxed hit die after the steps of Tough.
 *
 * @function maxedDie
 * @param {number} die - Hit die size.
 * @param {number} tough - Stacks of Tough.
 * @returns {number} Highest roll of the stepped die.
 */
export function maxedDie(die: number, tough: number): number {
  const at = LADDER.findIndex((d) => d.count === 1 && d.size === die);
  const stepped = rung(at + tough);
  return stepped.count * stepped.size;
}

/**
 * Returns the hit points of a build.
 *
 * @function buildHp
 * @param {Build} b - Build.
 * @param {number} level - Level.
 * @returns {number} Maxed dice plus level plus Constitution score.
 */
export function buildHp(b: Build, level: number): number {
  const spent = points(b.spread, level).con;
  const rank = heldRank(SLOTS.con, b.conRank, level, spent);
  const con = score(SLOTS.con, rank, level, spent);
  const dice = maxedDie(b.die, b.tough) * (1 + reached(CELERITY, level));
  return dice + level + con;
}

/**
 * Returns the Extended Assaults a track holds.
 *
 * @function extended
 * @param {Track} track - Feature line.
 * @param {number} level - Level.
 * @returns {number} Extended Assaults.
 */
export function extended(track: Track, level: number): number {
  const held = reached(EXTENDED, level);
  return track === 'fighter' ? held : Math.min(1, held);
}
