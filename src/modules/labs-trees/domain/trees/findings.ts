/**
 * @fileoverview View models of the labs Findings screen and its points table.
 *
 * @module modules/labs-trees/domain/trees/findings
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type { BudgetMode, CostFn, PointBuildCount, Vocation } from '../types';
import { fmtCount, range, vocationsBySlug } from './model';
import { budgetOf, countPointBuilds, specFit } from './points';

/**
 * Link to a vocation with a label.
 *
 * @interface VocationLink
 * @property {string} slug - Vocation slug.
 * @property {string} name - Vocation name.
 * @property {string} label - Text after the link, empty when none.
 */
export interface VocationLink {
  slug: string;
  name: string;
  label: string;
}

/**
 * Numbers and lists of the Findings screen.
 *
 * @interface FindingsView
 * @property {string[]} one - Trees with exactly one own build.
 * @property {string[]} many - Trees with three or more own builds, as `name (n)`.
 * @property {VocationLink[]} stuck - Trees that cannot fill their own picks, labelled with the tree name.
 * @property {Record<string, string>} cross - Any-tree build counts of the vocations the text names.
 * @property {number} capsFree - Loose capstones.
 * @property {number} capsTotal - Trees across vocations with trees.
 * @property {VocationLink[]} chained - Vocations with at most one loose capstone.
 * @property {VocationLink[]} extendedAssault - Vocations with Extended Assault, labelled with their trees.
 * @property {string[]} excluded - Features above the last pick level, as `name (vocation, level n)`.
 */
export interface FindingsView {
  one: string[];
  many: string[];
  stuck: VocationLink[];
  cross: Record<string, string>;
  capsFree: number;
  capsTotal: number;
  chained: VocationLink[];
  extendedAssault: VocationLink[];
  excluded: string[];
}

/**
 * One row of the points table.
 *
 * @interface PointsTableRow
 * @property {string} slug - Vocation slug.
 * @property {string} name - Vocation name.
 * @property {number[]} budget - Points per pick level.
 * @property {string} budgetLabel - Budget as `a + b = total`.
 * @property {{name: string, short: number, at: number | null}[]} short - Trees short of their own path.
 * @property {number} heavy - Talents costing 3.
 * @property {string} own - Range of one-tree point-build counts.
 * @property {string} anyTree - Any-tree point-build count label.
 */
export interface PointsTableRow {
  slug: string;
  name: string;
  budget: number[];
  budgetLabel: string;
  short: { name: string; short: number; at: number | null }[];
  heavy: number;
  own: string;
  anyTree: string;
}

/**
 * Vocations whose any-tree count the Findings text names.
 *
 * @constant NAMED_CROSS
 * @type {readonly string[]}
 */
const NAMED_CROSS: readonly string[] = [
  'warrior',
  'revenant',
  'wizard',
  'strider',
];

/**
 * Returns the numbers and lists of the Findings screen.
 *
 * @function findingsView
 * @param {readonly Vocation[]} vocations - Vocations in page order.
 * @returns {FindingsView} Findings numbers.
 * @throws {TypeError} When a vocation the text names is missing, as the artifact does.
 */
export function findingsView(vocations: readonly Vocation[]): FindingsView {
  const withSpecs = vocations.filter((v) => v.specs.length);
  const link = (v: Vocation, label: string): VocationLink => ({
    slug: v.slug,
    name: v.name,
    label,
  });
  const voc = vocationsBySlug(vocations);
  return {
    one: withSpecs.flatMap((v) =>
      v.specs.filter((s) => s.builds.own === 1).map((s) => s.name),
    ),
    many: withSpecs.flatMap((v) =>
      v.specs
        .filter((s) => s.builds.own >= 3)
        .map((s) => `${s.name} (${s.builds.own})`),
    ),
    stuck: withSpecs.flatMap((v) =>
      v.specs.filter((s) => s.builds.own === 0).map((s) => link(v, s.name)),
    ),
    cross: Object.fromEntries(
      NAMED_CROSS.map((slug) => [
        slug,
        voc[slug].stats.cross.toLocaleString('en'),
      ]),
    ),
    capsFree: withSpecs.reduce((a, v) => a + v.standaloneCaps.length, 0),
    capsTotal: withSpecs.reduce((a, v) => a + v.specs.length, 0),
    chained: withSpecs
      .filter((v) => v.standaloneCaps.length <= 1)
      .map((v) => link(v, '')),
    extendedAssault: withSpecs
      .filter((v) => v.extendedAssault.length)
      .map((v) => link(v, v.extendedAssault.join(', '))),
    excluded: withSpecs.flatMap((v) =>
      v.excluded.map((e) => `${e.name} (${v.name}, level ${e.level})`),
    ),
  };
}

/**
 * Returns the points table rows for vocations with trees.
 *
 * @function pointsTableRows
 * @param {readonly Vocation[]} vocations - Vocations in page order.
 * @param {BudgetMode} mode - Budget mode.
 * @param {CostFn} cost - Cost per talent id.
 * @param {Map<string, PointBuildCount>} cache - Point-build memo.
 * @returns {PointsTableRow[]} One row per vocation with trees.
 */
export function pointsTableRows(
  vocations: readonly Vocation[],
  mode: BudgetMode,
  cost: CostFn,
  cache: Map<string, PointBuildCount>,
): PointsTableRow[] {
  return vocations
    .filter((v) => v.specs.length)
    .map((v) => {
      const budget = budgetOf(v, mode, cost);
      const B = budget.reduce((x, y) => x + y, 0);
      const short = v.specs
        .map((sp) => ({ sp, f: specFit(v, sp, budget, cost) }))
        .filter((x) => x.f.short > 0)
        .map((x) => ({ name: x.sp.name, short: x.f.short, at: x.f.at }));
      const all = v.specs.flatMap((sp) => sp.talents);
      return {
        slug: v.slug,
        name: v.name,
        budget,
        budgetLabel: `${budget.join(' + ')} = ${B}`,
        short,
        heavy: all.filter((t) => cost(t.id) === 3).length,
        own: range(
          v.specs.map(
            (sp) => countPointBuilds(sp.talents, B, cost, cache).count,
          ),
        ),
        anyTree: fmtCount(countPointBuilds(all, B, cost, cache)),
      };
    });
}
