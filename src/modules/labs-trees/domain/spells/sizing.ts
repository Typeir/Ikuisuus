/**
 * @fileoverview Ruled attunement limit of one casting and the native cast sized at one peer.
 *
 * @module modules/labs-trees/domain/spells/sizing
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-12
 */

import type { Spell } from '../types';
import { fitGrowth, type Growth } from './castingRules';
import {
  parseLimit,
  topSpellLevel,
  type CasterKnobs,
  type LimitStep,
} from './celerity';
import { hitPoints, parseTargets, tierLevel, type Target } from './health';
import type { SpellKnobs } from './model';
import { rotePrice } from './raise';

/**
 * Caster knobs the ruled limit depends on.
 *
 * @typedef {Pick<CasterKnobs, 'pace' | 'cap' | 'add' | 'placement' | 'levels'>} ZenithCaster
 */
export type ZenithCaster = Pick<
  CasterKnobs,
  'pace' | 'cap' | 'add' | 'placement' | 'levels'
>;

/**
 * Prefix of a limit text that asks for the ruled limit.
 *
 * @constant ZENITH_PREFIX
 * @type {string}
 */
export const ZENITH_PREFIX = 'zenith:';

/**
 * Character levels one tier of a creature spans.
 *
 * @constant TIER_SPAN
 * @type {number}
 */
const TIER_SPAN = 3;

/**
 * Returns the limit steps of a casting held to the price of a rote at the top spell level.
 *
 * @function zenithLimit
 * @param {ZenithCaster} c - Caster and placement.
 * @param {readonly number[]} factors - Multiple of that price by casting features held.
 * @returns {LimitStep[]} One step per level from the first casting feature on, rounded down.
 */
export function zenithLimit(
  c: ZenithCaster,
  factors: readonly number[],
): LimitStep[] {
  return Array.from({ length: c.levels }, (_, i) => i + 1).flatMap((level) => {
    const held = c.placement.casting.filter((x) => x <= level).length;
    if (!held) return [];
    const price = rotePrice(topSpellLevel(level, c.pace, c.cap), c.add);
    const factor = factors[Math.min(held, factors.length) - 1];
    return [{ from: level, limit: Math.floor(price * factor) }];
  });
}

/**
 * Reads a limit text as the ruled limit or as fixed steps.
 *
 * @function limitSteps
 * @param {string} text - `zenith:` and comma-joined factors, or steps in the `parseLimit` format.
 * @param {ZenithCaster} c - Caster and placement.
 * @returns {LimitStep[]} Steps in order of level.
 */
export function limitSteps(text: string, c: ZenithCaster): LimitStep[] {
  return text.startsWith(ZENITH_PREFIX)
    ? zenithLimit(c, text.slice(ZENITH_PREFIX.length).split(',').map(Number))
    : parseLimit(text);
}

/**
 * Returns the native cast of each spell level sized at the hit points of one peer.
 *
 * @function peerCasts
 * @param {Target} peer - Peer of the caster.
 * @param {number} cap - Highest spell level.
 * @returns {Record<number, number>} Damage of one cast by spell level.
 */
export function peerCasts(peer: Target, cap: number): Record<number, number> {
  return Object.fromEntries(
    Array.from({ length: cap }, (_, i) => [
      i + 1,
      hitPoints('tier', peer, tierLevel(i + 1, TIER_SPAN)),
    ]),
  );
}

/**
 * Returns the growth a raised cast is held against, the peer's hit points or the damage fit.
 *
 * @function barGrowth
 * @param {readonly Spell[]} spells - Every spell.
 * @param {SpellKnobs} st - Knobs.
 * @param {number} pace - Character levels per spell level.
 * @param {string} [peer] - Peer in the `parseTargets` format.
 * @returns {Growth} Ratio of the peer's hit points, or the fit's factor when no peer is given.
 */
export function barGrowth(
  spells: readonly Spell[],
  st: SpellKnobs,
  pace: number,
  peer?: string,
): Growth {
  if (!peer) return fitGrowth(spells, st, pace);
  const [target] = parseTargets(peer);
  const hp = (level: number): number =>
    hitPoints('tier', target, tierLevel(level, TIER_SPAN));
  return (from, to) => hp(to) / hp(from);
}
