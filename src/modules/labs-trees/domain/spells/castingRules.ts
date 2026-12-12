/**
 * @fileoverview Counterexample search of the raise variants over every damage spell.
 *
 * @module modules/labs-trees/domain/spells/castingRules
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-11
 */

import type { Spell } from '../types';
import {
  evFit,
  evOf,
  medianOf,
  spellRows,
  tierOf,
  type SpellKnobs,
} from './model';
import {
  budgetCeiling,
  raisedPerCast,
  raisedTotal,
  rotePrice,
  type RaiseVariant,
  type Rote,
} from './raise';

/**
 * Rote of a named spell.
 *
 * @interface NamedRote
 * @property {string} name - Spell name.
 */
export interface NamedRote extends Rote {
  name: string;
}

/**
 * One raised rote measured against a bar.
 *
 * @interface Build
 * @property {string} name - Spell name.
 * @property {number} level - Spell level.
 * @property {number} to - Stored level.
 * @property {number} value - Measured output.
 * @property {number} bar - Output it is held against.
 */
export interface Build {
  name: string;
  level: number;
  to: number;
  value: number;
  bar: number;
}

/**
 * Result of one rule over every raised rote.
 *
 * @interface RuleResult
 * @property {number} checked - Builds checked.
 * @property {number} failed - Builds over the bar.
 * @property {Build | null} worst - Build furthest over the bar, or null.
 */
export interface RuleResult {
  checked: number;
  failed: number;
  worst: Build | null;
}

/**
 * Measure of a raised rote and the bar it is held against.
 *
 * @typedef {Function} Measure
 */
type Measure = (rote: NamedRote, to: number) => [number, number];

/**
 * Growth of a native cast between two spell levels, a fixed factor per level or a ratio.
 *
 * @typedef {number | Function} Growth
 */
export type Growth = number | ((from: number, to: number) => number);

/**
 * Returns how much a native cast grows between two spell levels.
 *
 * @function grown
 * @param {Growth} growth - Growth of the bar.
 * @param {number} from - Spell level of the cast.
 * @param {number} to - Spell level it is grown to.
 * @returns {number} Factor on the cast.
 */
export function grown(growth: Growth, from: number, to: number): number {
  return typeof growth === 'number'
    ? Math.pow(growth, to - from)
    : growth(from, to);
}

/**
 * Returns the typical damage per cast of each spell tier of the read.
 *
 * @function nativeByLevel
 * @param {readonly Spell[]} spells - Every spell.
 * @param {SpellKnobs} st - Knobs.
 * @param {ReadonlyArray<{tier: number, perCast: number}>} [modes] - Named modes to count as spells of their tier.
 * @returns {Record<number, number>} Median damage per cast by tier, cantrips under 0.
 */
export function nativeByLevel(
  spells: readonly Spell[],
  st: SpellKnobs,
  modes: ReadonlyArray<{ tier: number; perCast: number }> = [],
): Record<number, number> {
  const byLevel: Record<number, number[]> = {};
  for (const s of spells) {
    const ev = evOf(s, st);
    if (ev > 0) (byLevel[s.level ? tierOf(s.read) : 0] ??= []).push(ev);
  }
  for (const m of modes) (byLevel[m.tier] ??= []).push(m.perCast);
  return Object.fromEntries(
    Object.entries(byLevel).map(([level, xs]) => [level, medianOf(xs)]),
  );
}

/**
 * Returns the rote of every damage spell at its read tier with the casts the read gives it.
 *
 * @function damageRotes
 * @param {readonly Spell[]} spells - Every spell.
 * @param {SpellKnobs} st - Knobs.
 * @param {number} gain - Output an Overcast step adds as a fraction of one cast.
 * @returns {NamedRote[]} Rotes in data order.
 */
export function damageRotes(
  spells: readonly Spell[],
  st: SpellKnobs,
  gain: number,
): NamedRote[] {
  return spellRows(spells, st)
    .filter((r) => r.ev > 0)
    .map((r) => ({
      name: r.spell.name,
      level: r.readT,
      casts: r.casts,
      perCast: r.ev,
      step: r.ev * gain,
    }));
}

/**
 * Checks a measure of every rote at every level above its own.
 *
 * @function sweep
 * @param {readonly NamedRote[]} rotes - Rotes.
 * @param {number} maxLevel - Highest stored level.
 * @param {Measure} measure - Measure and bar of one build.
 * @returns {RuleResult} Counts and the worst build.
 */
function sweep(
  rotes: readonly NamedRote[],
  maxLevel: number,
  measure: Measure,
): RuleResult {
  const out: RuleResult = { checked: 0, failed: 0, worst: null };
  let over = 1 + 1e-9;
  for (const rote of rotes)
    for (let to = rote.level + 1; to <= maxLevel; to++) {
      const [value, bar] = measure(rote, to);
      out.checked++;
      if (value / bar > 1 + 1e-9) out.failed++;
      if (value / bar > over) {
        over = value / bar;
        out.worst = { name: rote.name, level: rote.level, to, value, bar };
      }
    }
  return out;
}

/**
 * Finds raised rotes whose cast outgrows a native cast, named modes left out.
 *
 * @function overNative
 * @param {readonly NamedRote[]} rotes - Rotes.
 * @param {Growth} growth - Growth of the bar.
 * @param {RaiseVariant} v - Raise variant.
 * @param {number} maxLevel - Highest stored level.
 * @returns {RuleResult} Counts and the worst build.
 */
export function overNative(
  rotes: readonly NamedRote[],
  growth: Growth,
  v: RaiseVariant,
  maxLevel: number,
): RuleResult {
  return sweep(rotes, maxLevel, (rote, to) => [
    raisedPerCast({ ...rote, modes: [] }, to, v),
    rote.perCast * grown(growth, rote.level, to),
  ]);
}

/**
 * Returns the damage growth of the fit per spell level.
 *
 * @function fitGrowth
 * @param {readonly Spell[]} spells - Every spell.
 * @param {SpellKnobs} st - Knobs.
 * @param {number} pace - Character levels per spell level.
 * @returns {number} Growth factor.
 */
export function fitGrowth(
  spells: readonly Spell[],
  st: SpellKnobs,
  pace: number,
): number {
  return Math.exp(evFit(spells, st).b * pace);
}

/**
 * Finds raised rotes that hold more than the same attunement in base rotes.
 *
 * @function overBudget
 * @param {readonly NamedRote[]} rotes - Rotes.
 * @param {RaiseVariant} v - Raise variant.
 * @param {number} maxLevel - Highest stored level.
 * @returns {RuleResult} Counts and the worst build.
 */
export function overBudget(
  rotes: readonly NamedRote[],
  v: RaiseVariant,
  maxLevel: number,
): RuleResult {
  return sweep(rotes, maxLevel, (rote, to) => [
    raisedTotal(rote, to, v),
    budgetCeiling(rote, to, v.add),
  ]);
}

/**
 * Returns the rote with the most output per attunement point at each top spell level.
 *
 * @function bestBuys
 * @param {readonly NamedRote[]} rotes - Rotes.
 * @param {RaiseVariant} v - Raise variant.
 * @param {number} maxLevel - Highest top spell level.
 * @returns {Build[]} One build per top spell level, `bar` holding that level.
 */
export function bestBuys(
  rotes: readonly NamedRote[],
  v: RaiseVariant,
  maxLevel: number,
): Build[] {
  const out: Build[] = [];
  for (let top = 1; top <= maxLevel; top++) {
    let best: Build = { name: '', level: 0, to: 0, value: 0, bar: top };
    for (const rote of rotes)
      for (let to = rote.level; to <= top; to++) {
        const value = raisedTotal(rote, to, v) / rotePrice(to, v.add);
        if (value > best.value)
          best = { name: rote.name, level: rote.level, to, value, bar: top };
      }
    out.push(best);
  }
  return out;
}
