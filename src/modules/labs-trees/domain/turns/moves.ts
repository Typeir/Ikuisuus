/**
 * @fileoverview Number moves of the spell review of 12 to 14 Dec, read against the reference Assault.
 *
 * @module modules/labs-trees/domain/turns/moves
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-14
 */

import { average, parsePool } from './dice';

/**
 * Area spell the review still scored over 2.50 at one cast.
 *
 * @interface Move
 * @property {string} name - Spell name.
 * @property {number} tier - Tier the review scored it in.
 * @property {number} read - Level the spell data reads it at.
 * @property {number} targets - Targets the review counted.
 * @property {number} size - Die size the spell keeps.
 * @property {string} now - Written damage.
 * @property {string} move - Damage of the review's own move.
 * @property {string} cut - Damage after the old curve.
 * @property {number} vs - Score against the tier median as written.
 * @property {number} rest - Peer-turns of the score that are not damage.
 */
export interface Move {
  name: string;
  tier: number;
  read: number;
  targets: number;
  size: number;
  now: string;
  move: string;
  cut: string;
  vs: number;
  rest: number;
}

/**
 * Damage moves of the review, without the two spells that have no dice.
 *
 * @constant MOVES
 * @type {readonly Move[]}
 */
export const MOVES: readonly Move[] = [
  move('Burning Hands', 1, 1, 3, 6, '4d6', '2d6', '4d6', 3.87, 0),
  move('Shatter', 1, 1, 3, 8, '3d8', '2d6', '2d8', 3.73, 0),
  move('Chromatic Bloom', 1, 1, 3, 8, '2d8', '2d6', '2d8', 2.53, 0.07),
  move('Magnify Gravity', 1, 1, 3, 8, '2d8', '2d6', '2d8', 2.71, 0.38),
  move('Gravity Collapse', 2, 5, 3, 10, '5d10', '3d10', '2d10', 3.03, 0.2),
  move('Jaws of Selkara', 3, 7, 3, 4, '12d4', '9d4', '6d4', 2.63, 0),
  move('Mind Blast', 3, 7, 3, 8, '6d8', '5d8', '2d8', 2.59, 0.59),
  move('Cone of Cold', 3, 9, 3, 8, '8d8', '5d8', '3d8', 3.49, 0.9),
  move(
    'Destructive Wave',
    3,
    9,
    3,
    6,
    '5d6 + 5d6',
    '3d6 + 3d6',
    '2d6 + 2d6',
    3.22,
    0.39,
  ),
  move('Sunburst', 5, 15, 4, 6, '12d6', '8d6', '3d6', 2.85, 2.34),
  move(
    'Hellfire Orb',
    5,
    15,
    3,
    6,
    '10d6 + 10d6',
    '8d6 + 8d6',
    '3d6 + 2d6',
    2.61,
    0,
  ),
];

/**
 * Median value of one cast in the review, by tier from 1 to 6.
 *
 * @constant TIER_MEDIANS
 * @type {readonly number[]}
 */
export const TIER_MEDIANS: readonly number[] = [
  1.79, 2.96, 2.69, 3.03, 3.86, 2.73,
];

/**
 * Builds one move.
 *
 * @function move
 * @param {string} name - Spell name.
 * @param {number} tier - Tier.
 * @param {number} read - Level read.
 * @param {number} targets - Targets.
 * @param {number} size - Die size.
 * @param {string} now - Written damage.
 * @param {string} own - Damage of the review's own move.
 * @param {string} cut - Damage after the old curve.
 * @param {number} vs - Score as written.
 * @param {number} rest - Peer-turns that are not damage.
 * @returns {Move} Move.
 */
function move(
  name: string,
  tier: number,
  read: number,
  targets: number,
  size: number,
  now: string,
  own: string,
  cut: string,
  vs: number,
  rest: number,
): Move {
  return { name, tier, read, targets, size, now, move: own, cut, vs, rest };
}

/**
 * Returns the damage of an area cast in the unit of the review.
 *
 * @function peerTurns
 * @param {number} mean - Average damage of the dice.
 * @param {number} targets - Targets hit.
 * @param {number} peer - Hit points of a peer.
 * @param {number} p - Chance the save fails.
 * @returns {number} Peer-turns, a peer being four, with a save that halves and no damage past a peer.
 */
export function peerTurns(
  mean: number,
  targets: number,
  peer: number,
  p: number,
): number {
  const landed = p * Math.min(mean, peer) + (1 - p) * Math.min(mean / 2, peer);
  return (landed * targets) / (peer / 4);
}

/**
 * Returns the score of a move's spell with other dice.
 *
 * @function scored
 * @param {Move} m - Move.
 * @param {number} mean - Average damage of the other dice.
 * @param {number} peer - Hit points of a peer.
 * @param {number} p - Chance the save fails.
 * @returns {number} Score against the unchanged tier median.
 */
export function scored(m: Move, mean: number, peer: number, p: number): number {
  const was = peerTurns(average(parsePool(m.now)), m.targets, peer, p) + m.rest;
  return (m.vs * (peerTurns(mean, m.targets, peer, p) + m.rest)) / was;
}

/**
 * Returns the average damage of the dice that give a move's spell a score.
 *
 * @function meanAt
 * @param {Move} m - Move.
 * @param {number} vs - Score aimed at.
 * @param {number} peer - Hit points of a peer.
 * @param {number} p - Chance the save fails.
 * @returns {number} Average damage, taken under one peer.
 */
export function meanAt(m: Move, vs: number, peer: number, p: number): number {
  const was = peerTurns(average(parsePool(m.now)), m.targets, peer, p) + m.rest;
  const turns = (vs / m.vs) * was - m.rest;
  return (turns * (peer / 4)) / m.targets / (p + (1 - p) / 2);
}

/**
 * Returns the score of a plain damage cast against the tier median of the review.
 *
 * @function plainScore
 * @param {number} landed - Expected damage on one target.
 * @param {number} targets - Targets hit.
 * @param {number} peer - Hit points of a peer.
 * @param {number} tier - Tier from 1 to 6.
 * @returns {number} Score.
 */
export function plainScore(
  landed: number,
  targets: number,
  peer: number,
  tier: number,
): number {
  return (landed * targets) / (peer / 4) / TIER_MEDIANS[tier - 1];
}
