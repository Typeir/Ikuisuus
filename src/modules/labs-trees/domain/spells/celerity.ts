/**
 * @fileoverview Casts a turn from Celeritous Casting and what an attunement budget buys.
 *
 * @module modules/labs-trees/domain/spells/celerity
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-11
 */

import { rotePrice } from './raise';

/**
 * Levels a vocation gains Celerity and Celeritous Casting at.
 *
 * @interface Placement
 * @property {string} name - Placement name.
 * @property {number[]} celerity - Level of each Celerity.
 * @property {number[]} casting - Level of Celeritous Casting and of the greater one.
 */
export interface Placement {
  name: string;
  celerity: number[];
  casting: number[];
}

/**
 * Size of the placement grid and the outcomes it collapses to.
 *
 * @interface PlacementGrid
 * @property {number} placements - Placements of the four features.
 * @property {number} outcomes - Distinct casts a turn.
 */
export interface PlacementGrid {
  placements: number;
  outcomes: number;
}

/**
 * Rotes and casts an attunement budget buys.
 *
 * @interface Loadout
 * @property {number} rotes - Rotes bought.
 * @property {number} casts - Casts of every rote.
 */
export interface Loadout {
  rotes: number;
  casts: number;
}

/**
 * Parses `name:celerity levels/casting levels` entries joined by `;`.
 *
 * @function parsePlacements
 * @param {string} text - Entries with comma-joined levels, an empty list for never.
 * @returns {Placement[]} Placements in order.
 */
export function parsePlacements(text: string): Placement[] {
  const levels = (part: string): number[] =>
    part.split(',').filter(Boolean).map(Number);
  return text.split(';').map((entry) => {
    const [name, rest] = entry.split(':');
    const [celerity, casting] = rest.split('/');
    return {
      name: name.trim(),
      celerity: levels(celerity),
      casting: levels(casting),
    };
  });
}

/**
 * Returns the casts of one spell a caster makes in a turn.
 *
 * @function castsPerTurn
 * @param {Placement} p - Placement.
 * @param {number} level - Vocation level.
 * @param {number} perUse - Extra casts one use burns.
 * @returns {number} Casts a turn.
 */
export function castsPerTurn(
  p: Placement,
  level: number,
  perUse: number,
): number {
  const held = (xs: readonly number[]): number =>
    xs.filter((x) => x <= level).length;
  const minors = 1 + held(p.celerity);
  return 1 + perUse * Math.min(minors, held(p.casting));
}

/**
 * Counts every placement of one Celerity before Celeritous Casting, a second Celerity and the greater casting.
 *
 * @function placementGrid
 * @param {number} maxLevel - Last level.
 * @returns {PlacementGrid} Placement count, never included, and the casts a turn they collapse to.
 */
export function placementGrid(maxLevel: number): PlacementGrid {
  const after = (x: number): number => (x > maxLevel ? 1 : maxLevel - x + 1);
  let placements = 0;
  for (let x = 1; x <= maxLevel + 1; x++)
    for (let y = Math.min(x + 1, maxLevel + 1); y <= maxLevel + 1; y++)
      placements += after(x) * after(y);
  return { placements, outcomes: 3 };
}

/**
 * Returns the highest spell level a caster holds.
 *
 * @function topSpellLevel
 * @param {number} level - Vocation level.
 * @param {number} pace - Vocation levels per spell level.
 * @param {number} cap - Highest spell level.
 * @returns {number} Spell level.
 */
export function topSpellLevel(
  level: number,
  pace: number,
  cap: number,
): number {
  return Math.min(cap, Math.ceil(level / pace));
}

/**
 * Returns what a budget buys of one rote.
 *
 * @function loadout
 * @param {number} budget - Attunement budget.
 * @param {number} price - Attunement of one rote.
 * @param {number} casts - Casts of one rote.
 * @returns {Loadout} Rotes and casts.
 */
export function loadout(budget: number, price: number, casts: number): Loadout {
  const rotes = Math.floor(budget / price);
  return { rotes, casts: rotes * casts };
}

/**
 * Returns the damage of a stretch of turns with a cantrip on every turn the rotes leave.
 *
 * @function stretchDamage
 * @param {number} casts - Rote casts held.
 * @param {number} perCast - Damage of one rote cast.
 * @param {number} perTurn - Casts a turn.
 * @param {number} turns - Turns in the stretch.
 * @param {number} cantrip - Damage of one cantrip.
 * @returns {number} Damage.
 */
export function stretchDamage(
  casts: number,
  perCast: number,
  perTurn: number,
  turns: number,
  cantrip: number,
): number {
  const spent = Math.min(casts, perTurn * turns);
  return spent * perCast + (turns - Math.ceil(spent / perTurn)) * cantrip;
}

/**
 * Caster and placement the per-level rows are worked out for.
 *
 * @interface CasterKnobs
 * @property {number} pace - Vocation levels per spell level.
 * @property {number} cap - Highest spell level.
 * @property {number} score - Casting score.
 * @property {Placement} placement - Placement.
 * @property {number} perUse - Extra casts one use burns.
 * @property {number} add - Attunement a rote costs above its level.
 * @property {number} levels - Last vocation level.
 * @property {number} topCasts - Casts of a top-level rote.
 * @property {number} wideCasts - Casts of the 1st-level rote.
 */
export interface CasterKnobs {
  pace: number;
  cap: number;
  score: number;
  placement: Placement;
  perUse: number;
  add: number;
  levels: number;
  topCasts: number;
  wideCasts: number;
}

/**
 * What a caster holds at one level.
 *
 * @interface LevelRow
 * @property {number} level - Vocation level.
 * @property {number} budget - Attunement budget.
 * @property {number} top - Top spell level.
 * @property {number} perTurn - Casts a turn.
 * @property {Loadout} tall - Whole budget in top-level rotes.
 * @property {Loadout} wide - Whole budget in 1st-level rotes.
 */
export interface LevelRow {
  level: number;
  budget: number;
  top: number;
  perTurn: number;
  tall: Loadout;
  wide: Loadout;
}

/**
 * Returns what a caster holds at every level.
 *
 * @function levelRows
 * @param {CasterKnobs} c - Caster and placement.
 * @returns {LevelRow[]} One row per level.
 */
export function levelRows(c: CasterKnobs): LevelRow[] {
  return Array.from({ length: c.levels }, (_, i) => {
    const level = i + 1;
    const budget = level + c.score;
    const top = topSpellLevel(level, c.pace, c.cap);
    return {
      level,
      budget,
      top,
      perTurn: castsPerTurn(c.placement, level, c.perUse),
      tall: loadout(budget, rotePrice(top, c.add), c.topCasts),
      wide: loadout(budget, rotePrice(1, c.add), c.wideCasts),
    };
  });
}
