/**
 * @fileoverview Filtering, sorting and summary counts of the labs spell-tier table.
 *
 * @module modules/labs-trees/domain/spells/table
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type { Spell } from '../types';
import type { DamageFit, SpellKnobs, SpellRow, SpellSort } from './model';

/**
 * Migration tag to its label.
 *
 * @constant TAGS
 * @type {Readonly<Record<string, string>>}
 */
export const TAGS: Readonly<Record<string, string>> = {
  'slot-wording': 'mentions spell slots',
  'spell-attack': 'spell attack',
  'priced-component': 'priced component',
  nonmagical: 'nonmagical',
  'resistance-clause': 'ignores resistance',
  'long-teleport': 'long teleport',
  'upkeep-trivialiser': 'trivialises upkeep',
  'overcast-missing': 'no Overcast',
  '5e-leftover': '5e leftover',
  'title-mismatch': 'title mismatch',
  'no-list': 'no list',
  'broken-text': 'unclear text',
};

/**
 * One bar of the spells-per-tier card.
 *
 * @interface TierBar
 * @property {number} tier - Tier number.
 * @property {string} levels - Character levels of the tier, as `a–b`.
 * @property {number} n - Spells placed on the tier.
 * @property {number} width - Bar width in percent.
 */
export interface TierBar {
  tier: number;
  levels: string;
  n: number;
  width: number;
}

/**
 * Summary numbers of the spell-tier screen.
 *
 * @interface SpellSummary
 * @property {number} spells - Rows, spells of level 1 or more.
 * @property {number} cantrips - Spells of level 0.
 * @property {string} fitLine - Damage fit line, empty without rows.
 * @property {number} sideChanged - Spells whose side check changes casts.
 * @property {number} sideFewer - Spells whose side check removes casts.
 * @property {number} sideMore - Spells whose side check adds casts.
 * @property {number} dropped - Rows that dropped a tier.
 * @property {number} capped - Rows whose casts hit a limit.
 * @property {number} up - Rows read above their anchor.
 * @property {number} down - Rows read below their anchor.
 * @property {number} big - Rows moved two levels or more.
 * @property {string} highPlaced - Read levels of rows without an anchor, ascending.
 * @property {number} listDoubts - Spells with list doubts.
 * @property {TierBar[]} perTier - Bars for tiers 1 to 10.
 * @property {[string, number][]} tagCount - Tags with their spell counts, most first.
 * @property {string[]} lists - Every list, sorted.
 * @property {string[]} roles - Every role, sorted.
 */
export interface SpellSummary {
  spells: number;
  cantrips: number;
  fitLine: string;
  sideChanged: number;
  sideFewer: number;
  sideMore: number;
  dropped: number;
  capped: number;
  up: number;
  down: number;
  big: number;
  highPlaced: string;
  listDoubts: number;
  perTier: TierBar[];
  tagCount: [string, number][];
  lists: string[];
  roles: string[];
}

/**
 * Sort key of a row per sort order.
 *
 * @constant SORT_KEYS
 * @type {Readonly<Record<SpellSort, (x: SpellRow) => [number, string | number]>>}
 */
const SORT_KEYS: Readonly<
  Record<SpellSort, (x: SpellRow) => [number, string | number]>
> = {
  level: (x) => [x.spell.level, x.spell.name],
  tier: (x) => [x.placedT, x.spell.name],
  move: (x) => [-Math.abs(x.delta || 0), x.spell.level],
  casts: (x) => [x.casts, x.spell.name],
  ratio: (x) => [-(x.ratio || 0), x.spell.name],
};

/**
 * Returns the rows that pass the list, role, tag, search and show filters.
 *
 * @function filterRows
 * @param {readonly SpellRow[]} rows - Spell rows.
 * @param {SpellKnobs} st - Knobs.
 * @returns {SpellRow[]} Rows in their given order.
 */
export function filterRows(
  rows: readonly SpellRow[],
  st: SpellKnobs,
): SpellRow[] {
  const shown = rows.filter(
    (x) =>
      (!st.list || x.spell.lists.includes(st.list)) &&
      (!st.role || x.spell.role === st.role) &&
      (!st.tag || x.spell.migration.includes(st.tag)) &&
      (!st.q || x.spell.name.toLowerCase().includes(st.q.toLowerCase())),
  );
  const show: Record<string, (x: SpellRow) => unknown> = {
    moved: (x) => x.delta,
    big: (x) => x.big,
    high: (x) => x.today == null,
    lists: (x) => x.spell.list_fit.length,
    capped: (x) => x.capped,
    dropped: (x) => x.dropped,
    side: (x) => x.spell.side && x.spell.side.change,
  };
  const keep = show[st.show];
  return keep ? shown.filter(keep) : shown;
}

/**
 * Sorts rows in place by a sort order, ties broken by `localeCompare` of the second key.
 *
 * @function sortRows
 * @param {SpellRow[]} rows - Rows, sorted in place.
 * @param {SpellSort} sort - Sort order.
 * @returns {SpellRow[]} The same array.
 */
export function sortRows(rows: SpellRow[], sort: SpellSort): SpellRow[] {
  const key = SORT_KEYS[sort];
  return rows.sort((p, q) => {
    const a = key(p);
    const b = key(q);
    return a[0] < b[0]
      ? -1
      : a[0] > b[0]
        ? 1
        : String(a[1]).localeCompare(String(b[1]));
  });
}

/**
 * Returns the filtered and sorted rows the table shows.
 *
 * @function shownRows
 * @param {readonly SpellRow[]} rows - Spell rows.
 * @param {SpellKnobs} st - Knobs.
 * @returns {SpellRow[]} Rows to show.
 */
export function shownRows(
  rows: readonly SpellRow[],
  st: SpellKnobs,
): SpellRow[] {
  return sortRows(filterRows(rows, st), st.sort);
}

/**
 * Returns the summary numbers of the spell-tier screen.
 *
 * @function spellSummary
 * @param {readonly SpellRow[]} rows - Spell rows.
 * @param {readonly Spell[]} spells - Every spell.
 * @param {DamageFit} fit - Damage fit.
 * @returns {SpellSummary} Summary numbers.
 */
export function spellSummary(
  rows: readonly SpellRow[],
  spells: readonly Spell[],
  fit: DamageFit,
): SpellSummary {
  const anch = rows.filter((x) => x.delta != null);
  const counts = Array.from(
    { length: 10 },
    (_, i) => rows.filter((x) => x.placedT === i + 1).length,
  );
  const maxT = Math.max(...counts);
  return {
    spells: rows.length,
    cantrips: spells.filter((s) => s.level === 0).length,
    fitLine: rows[0]
      ? `${fit.n} damage spells, ×${Math.exp(fit.b).toFixed(2)} per character level; a typical spell sits ${fit.spread.toFixed(1)} levels off the line`
      : '',
    sideChanged: spells.filter((s) => s.side && s.side.change).length,
    sideFewer: spells.filter((s) => s.side && s.side.change < 0).length,
    sideMore: spells.filter((s) => s.side && s.side.change > 0).length,
    dropped: rows.filter((x) => x.dropped).length,
    capped: rows.filter((x) => x.capped).length,
    up: anch.filter((x) => (x.delta as number) > 0).length,
    down: anch.filter((x) => (x.delta as number) < 0).length,
    big: anch.filter((x) => x.big).length,
    highPlaced: rows
      .filter((x) => x.today == null)
      .map((x) => x.read)
      .sort((a, b) => a - b)
      .join(', '),
    listDoubts: spells.filter((s) => s.list_fit.length).length,
    perTier: counts.map((n, i) => ({
      tier: i + 1,
      levels: `${3 * i + 1}–${3 * i + 3}`,
      n,
      width: maxT ? (n / maxT) * 100 : 0,
    })),
    tagCount: Object.keys(TAGS)
      .map((t): [string, number] => [
        t,
        spells.filter((s) => s.migration.includes(t)).length,
      ])
      .filter(([, n]) => n)
      .sort((a, b) => b[1] - a[1]),
    lists: [...new Set(spells.flatMap((s) => s.lists))].sort(),
    roles: [...new Set(spells.map((s) => s.role))].sort(),
  };
}
