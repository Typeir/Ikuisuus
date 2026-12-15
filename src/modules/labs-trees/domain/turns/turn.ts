/**
 * @fileoverview Damage of one Assault and one turn of a build against a target.
 *
 * @module modules/labs-trees/domain/turns/turn
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-14
 */

import { hitPoints, type Target } from '../spells/health';
import { tierOf } from '../spells/model';
import {
  CELERITY,
  extended,
  modifier,
  reached,
  weaponDice,
  type Build,
} from './build';
import { average, through, type Dice, type DrRule, type Pool } from './dice';

/**
 * Conditions a swing is measured under.
 *
 * @interface Fight
 * @property {number} p - Chance to hit.
 * @property {number} dr - Damage reduction of the target.
 * @property {DrRule} rule - Reading of damage reduction.
 */
export interface Fight {
  p: number;
  dr: number;
  rule: DrRule;
}

/**
 * One turn of a build at one level.
 *
 * @interface Turn
 * @property {number} level - Level.
 * @property {Dice} dice - Dice of one Assault swing.
 * @property {number} swings - Swings of the Assault.
 * @property {number} flats - Heavy swings of the Assault.
 * @property {number} mod - Modifier of the main stat.
 * @property {number} flat - Flat damage of a heavy swing.
 * @property {number} rawAssault - Assault damage when every swing hits.
 * @property {number} rawTurn - Turn damage when every swing hits.
 * @property {number} assault - Expected Assault damage.
 * @property {number} turn - Expected turn damage.
 */
export interface Turn {
  level: number;
  dice: Dice;
  swings: number;
  flats: number;
  mod: number;
  flat: number;
  rawAssault: number;
  rawTurn: number;
  assault: number;
  turn: number;
}

/**
 * Peer monster stand-in, 20 hit points at level 1 and 11 more a tier.
 *
 * @constant PEER
 * @type {Target}
 */
export const PEER: Target = { name: 'peer', die: 20, con: 0, factor: 1 };

/**
 * Highest chance to hit a swing can hold.
 *
 * @constant SURE
 * @type {number}
 */
export const SURE = 0.95;

/**
 * Returns the hit points of a peer.
 *
 * @function peerHp
 * @param {number} level - Level.
 * @returns {number} Hit points.
 */
export function peerHp(level: number): number {
  return hitPoints('tier', PEER, level);
}

/**
 * Returns the Pour a Reckless Abandon stand-in holds.
 *
 * @function pour
 * @param {number} level - Level.
 * @returns {number} Two tier bonuses.
 */
export function pour(level: number): number {
  return 2 * tierOf(level);
}

/**
 * Returns the damage pools of the swings of one turn.
 *
 * @function swingPools
 * @param {Build} b - Build.
 * @param {number} level - Level.
 * @returns {{assault: Pool[], minor: Pool | null, flats: number}} Pools and heavy swings.
 */
export function swingPools(
  b: Build,
  level: number,
): { assault: Pool[]; minor: Pool | null; flats: number } {
  const tb = tierOf(level);
  const mod = modifier(b, level);
  const swings = 1 + reached(CELERITY, level);
  const flats = Math.min(
    swings,
    1 + extended(b.track, level),
    b.flatCap ?? swings,
  );
  const each =
    mod + b.flat + (b.pour ? pour(level) : 0) + (b.grand === 'heavy' ? tb : 0);
  const dice = [weaponDice(b.weapon, level)];
  const assault = Array.from({ length: swings }, (_, i) => ({
    dice,
    flat: i < flats ? each : 0,
  }));
  const minor =
    b.minor === null
      ? null
      : { dice: [weaponDice(b.minor, level)], flat: b.offMod ? mod : 0 };
  return { assault, minor, flats };
}

/**
 * Returns one turn of a build.
 *
 * @function turnAt
 * @param {Build} b - Build.
 * @param {number} level - Level.
 * @param {Fight} f - Conditions.
 * @returns {Turn} Turn.
 */
export function turnAt(b: Build, level: number, f: Fight): Turn {
  const pools = swingPools(b, level);
  const p = Math.max(0, Math.min(SURE, f.p + b.aim));
  const sum = (ps: readonly Pool[], of: (pool: Pool) => number): number =>
    ps.reduce((total, pool) => total + of(pool), 0);
  const land = (pool: Pool): number => p * through(pool, f.dr, f.rule);
  const minor = pools.minor ? [pools.minor] : [];
  return {
    level,
    dice: pools.assault[0].dice[0],
    swings: pools.assault.length,
    flats: pools.flats,
    mod: modifier(b, level),
    flat: pools.assault[0].flat,
    rawAssault: sum(pools.assault, average),
    rawTurn: sum([...pools.assault, ...minor], average),
    assault: sum(pools.assault, land),
    turn: sum([...pools.assault, ...minor], land),
  };
}

/**
 * Returns the median of numbers.
 *
 * @function median
 * @param {readonly number[]} xs - Numbers.
 * @returns {number} Median, 0 for none.
 */
export function median(xs: readonly number[]): number {
  if (!xs.length) return 0;
  const sorted = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}
