/**
 * @fileoverview Hit points of a target by level and what a cast is worth against them.
 *
 * @module modules/labs-trees/domain/spells/health
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-11
 */

import { tierOf } from './model';
import { addedCast, cantripAt } from './scaling';

/**
 * Hit point rule, a die per tier or a die and the level.
 *
 * @typedef {'tier' | 'flat'} HpRule
 */
export type HpRule = 'tier' | 'flat';

/**
 * Creature a cast is measured against.
 *
 * @interface Target
 * @property {string} name - Target name.
 * @property {number} die - Hit die size.
 * @property {number} con - Constitution score.
 * @property {number} factor - Size factor on the dice.
 */
export interface Target {
  name: string;
  die: number;
  con: number;
  factor: number;
}

/**
 * Cast that grows with the level it is stored at and with the level of its caster.
 *
 * @interface GridCast
 * @property {number} perCast - Damage of one cast at spell level 1.
 * @property {number} storeStep - Casts' worth one stored level adds.
 * @property {readonly number[]} levelSteps - Vocation levels the cast steps at.
 * @property {number} levelGain - Share of the cast one such step adds.
 */
export interface GridCast {
  perCast: number;
  storeStep: number;
  levelSteps: readonly number[];
  levelGain: number;
}

/**
 * Fixed average of each hit die after the first.
 *
 * @constant DIE_AVERAGE
 * @type {Readonly<Record<number, number>>}
 */
export const DIE_AVERAGE: Readonly<Record<number, number>> = {
  4: 3,
  6: 4,
  8: 5,
  10: 6,
  12: 7,
  20: 11,
};

/**
 * Parses `name:die:con:factor` entries joined by `;`.
 *
 * @function parseTargets
 * @param {string} text - Entries.
 * @returns {Target[]} Targets in order.
 */
export function parseTargets(text: string): Target[] {
  return text.split(';').map((entry) => {
    const [name, die, con, factor] = entry.split(':');
    return {
      name: name.trim(),
      die: Number(die),
      con: Number(con),
      factor: Number(factor),
    };
  });
}

/**
 * Returns the hit points of a target at a level.
 *
 * @function hitPoints
 * @param {HpRule} rule - Hit point rule.
 * @param {Target} t - Target.
 * @param {number} level - Level.
 * @returns {number} Hit points.
 */
export function hitPoints(rule: HpRule, t: Target, level: number): number {
  const dice =
    rule === 'tier'
      ? t.die + (tierOf(level) - 1) * DIE_AVERAGE[t.die]
      : t.die + level;
  return dice * t.factor + t.con;
}

/**
 * Returns the first level a full caster holds a spell level at.
 *
 * @function tierLevel
 * @param {number} tier - Spell level.
 * @param {number} pace - Levels per spell level.
 * @returns {number} Level.
 */
export function tierLevel(tier: number, pace: number): number {
  return pace * (tier - 1) + 1;
}

/**
 * Returns the casts' worth each level raised must add for one cast to equal the hit points.
 *
 * @function stepToKill
 * @param {number} hp - Hit points.
 * @param {number} perCast - Damage of one cast at spell level 1.
 * @param {number} raised - Levels raised.
 * @returns {number} Step, 0 when nothing is raised.
 */
export function stepToKill(
  hp: number,
  perCast: number,
  raised: number,
): number {
  return raised ? (hp / perCast - 1) / raised : 0;
}

/**
 * Returns the damage of a cast stored at one level and cast at another.
 *
 * @function gridDamage
 * @param {GridCast} c - Cast.
 * @param {number} stored - Stored spell level.
 * @param {number} level - Level of the caster.
 * @returns {number} Damage.
 */
export function gridDamage(c: GridCast, stored: number, level: number): number {
  return cantripAt(
    addedCast(c.perCast, c.storeStep, stored),
    c.levelSteps,
    c.levelGain,
    level,
  );
}

/**
 * Returns the damage of a cast sized so that a set number of casts drops the target.
 *
 * @function weightCast
 * @param {number} hp - Hit points of the target.
 * @param {number} kill - Casts to drop it.
 * @returns {number} Damage.
 */
export function weightCast(hp: number, kill: number): number {
  return hp / kill;
}

/**
 * Returns the damage of a cast sized so that the casts held cover a share of a Recovery.
 *
 * @function shareCast
 * @param {number} hp - Hit points of the target.
 * @param {number} share - Share of the Recovery the casts cover.
 * @param {number} fights - Targets a caster owes in a Recovery.
 * @param {number} casts - Casts held.
 * @returns {number} Damage.
 */
export function shareCast(
  hp: number,
  share: number,
  fights: number,
  casts: number,
): number {
  return (share * fights * hp) / casts;
}

/**
 * Returns the share of a Recovery the casts held cover.
 *
 * @function recoveryShare
 * @param {number} damage - Damage of one cast.
 * @param {number} casts - Casts held.
 * @param {number} hp - Hit points of the target.
 * @param {number} fights - Targets a caster owes in a Recovery.
 * @returns {number} Share.
 */
export function recoveryShare(
  damage: number,
  casts: number,
  hp: number,
  fights: number,
): number {
  return (damage * casts) / (fights * hp);
}
