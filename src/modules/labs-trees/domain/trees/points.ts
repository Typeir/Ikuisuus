/**
 * @fileoverview Talent costs, budgets and point-build counts of the labs talent trees.
 *
 * @module modules/labs-trees/domain/trees/points
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type {
  BudgetMode,
  CostFn,
  CostOverrides,
  DraftCost,
  PointBuildCount,
  PointsState,
  Spec,
  Talent,
  Vocation,
  VocState,
} from '../types';

/**
 * Cost used for a talent that has neither an override nor a draft cost.
 *
 * @constant FALLBACK_COST
 * @type {number}
 */
const FALLBACK_COST = 2;

/**
 * Leaf count at which `countPointBuilds` stops.
 *
 * @constant BUILD_CAP
 * @type {number}
 */
export const BUILD_CAP = 2000000;

/**
 * Fit of one tree's own path against a budget.
 *
 * @interface SpecFit
 * @property {number} total - Cost of every talent of the tree.
 * @property {number} budgetTotal - Sum of the budget.
 * @property {number} short - Largest cumulative shortfall, 0 when none.
 * @property {number | null} at - Pick level of the largest shortfall, or null.
 * @property {number} spare - Budget left after buying the whole tree.
 */
export interface SpecFit {
  total: number;
  budgetTotal: number;
  short: number;
  at: number | null;
  spare: number;
}

/**
 * Returns the draft cost and reason of every talent, keyed by talent id.
 *
 * @function draftCostTable
 * @param {readonly Vocation[]} vocations - Every vocation.
 * @returns {Record<string, DraftCost>} Draft cost per talent id.
 */
export function draftCostTable(
  vocations: readonly Vocation[],
): Record<string, DraftCost> {
  const table: Record<string, DraftCost> = {};
  for (const v of vocations)
    for (const sp of v.specs)
      for (const t of sp.talents)
        table[t.id] = { cost: t.cost, why: t.costWhy };
  return table;
}

/**
 * Builds the cost lookup from user overrides, then draft costs, then 2.
 *
 * @function costLookup
 * @param {Readonly<Record<string, DraftCost>>} draft - Draft cost table.
 * @param {Readonly<CostOverrides>} overrides - Costs the user set.
 * @returns {CostFn} Cost per talent id.
 */
export function costLookup(
  draft: Readonly<Record<string, DraftCost>>,
  overrides: Readonly<CostOverrides>,
): CostFn {
  return (id) => overrides[id] ?? draft[id]?.cost ?? FALLBACK_COST;
}

/**
 * Parses stored cost overrides as the artifact does, with `{}` on any failure.
 *
 * @function parseCostOverrides
 * @param {string | null} raw - Stored JSON text, or null when absent.
 * @returns {CostOverrides} Copy of the parsed overrides.
 * @remarks Values are not validated, as in the artifact.
 */
export function parseCostOverrides(raw: string | null): CostOverrides {
  try {
    return { ...(JSON.parse(raw || '{}') || {}) };
  } catch {
    return {};
  }
}

/**
 * Returns the pick level a talent's level folds into.
 *
 * @function colLevel
 * @param {Vocation} v - Vocation.
 * @param {number} lvl - Talent level.
 * @returns {number} First pick level at or above `lvl`, else the last pick level.
 */
export function colLevel(v: Vocation, lvl: number): number {
  return (
    v.slotLevels.find((c) => lvl <= c) ?? v.slotLevels[v.slotLevels.length - 1]
  );
}

/**
 * Returns the cost of a tree's talents at each pick level.
 *
 * @function specLevelCosts
 * @param {Vocation} v - Vocation.
 * @param {Spec} sp - Tree.
 * @param {CostFn} cost - Cost per talent id.
 * @returns {number[]} Cost per pick level.
 */
export function specLevelCosts(v: Vocation, sp: Spec, cost: CostFn): number[] {
  return v.slotLevels.map((L) =>
    sp.talents
      .filter((t) => colLevel(v, t.level) === L)
      .reduce((a, t) => a + cost(t.id), 0),
  );
}

/**
 * Returns the points gained at each pick level under a budget mode.
 *
 * @function budgetOf
 * @param {Vocation} v - Vocation.
 * @param {BudgetMode} mode - `median` tree cost per level, or `max` cumulative fit.
 * @param {CostFn} cost - Cost per talent id.
 * @returns {number[]} Points per pick level.
 */
export function budgetOf(
  v: Vocation,
  mode: BudgetMode,
  cost: CostFn,
): number[] {
  const per = v.specs.map((sp) => specLevelCosts(v, sp, cost));
  const n = v.slotLevels.length;
  const I = [...Array(n).keys()];
  if (mode === 'median')
    return I.map((i) => {
      const xs = per.map((p) => p[i]).sort((a, b) => a - b);
      const m = xs.length >> 1;
      return xs.length % 2 ? xs[m] : Math.floor((xs[m - 1] + xs[m]) / 2);
    });
  const cum = per.map((p) => {
    let c = 0;
    return p.map((x) => (c += x));
  });
  const cmax = I.map((i) => Math.max(...cum.map((c) => c[i])));
  return cmax.map((c, i) => c - (i ? cmax[i - 1] : 0));
}

/**
 * Returns how a tree's own path fits a budget.
 *
 * @function specFit
 * @param {Vocation} v - Vocation.
 * @param {Spec} sp - Tree.
 * @param {readonly number[]} budget - Points per pick level.
 * @param {CostFn} cost - Cost per talent id.
 * @returns {SpecFit} Totals, largest shortfall and spare points.
 */
export function specFit(
  v: Vocation,
  sp: Spec,
  budget: readonly number[],
  cost: CostFn,
): SpecFit {
  const c = specLevelCosts(v, sp, cost);
  let cc = 0;
  let cb = 0;
  let short = 0;
  let at: number | null = null;
  c.forEach((x, i) => {
    cc += x;
    cb += budget[i];
    if (cc - cb > short) {
      short = cc - cb;
      at = v.slotLevels[i];
    }
  });
  return { total: cc, budgetTotal: cb, short, at, spare: cb - cc };
}

/**
 * Returns the points state of a vocation, or a fresh one when none exists yet.
 *
 * @function ptsOf
 * @param {VocState} vs - Vocation selections.
 * @returns {PointsState} Points state.
 */
export function ptsOf(vs: VocState): PointsState {
  return vs.pts ?? { lvl: 0, buys: [] };
}

/**
 * Returns the unspent points at the current pick level.
 *
 * @function bankAt
 * @param {PointsState} pts - Points state.
 * @param {readonly number[]} budget - Points per pick level.
 * @param {CostFn} cost - Cost per talent id.
 * @returns {number} Points gained so far minus points spent.
 */
export function bankAt(
  pts: PointsState,
  budget: readonly number[],
  cost: CostFn,
): number {
  const got = budget.slice(0, pts.lvl + 1).reduce((a, b) => a + b, 0);
  return got - pts.buys.reduce((a, b) => a + cost(b.id), 0);
}

/**
 * Counts the maximal talent sets that fit a point total and the hard prerequisites.
 *
 * @function countPointBuilds
 * @param {readonly Talent[]} talents - Talents to choose from.
 * @param {number} B - Point total.
 * @param {CostFn} cost - Cost per talent id.
 * @param {Map<string, PointBuildCount>} [cache] - Memo keyed by talents, costs and total.
 * @param {number} [cap=BUILD_CAP] - Count at which to stop.
 * @returns {PointBuildCount} Count, and whether it stopped at the cap.
 */
export function countPointBuilds(
  talents: readonly Talent[],
  B: number,
  cost: CostFn,
  cache: Map<string, PointBuildCount> = new Map(),
  cap: number = BUILD_CAP,
): PointBuildCount {
  const key = talents.map((t) => t.id + ':' + cost(t.id)).join('|') + '#' + B;
  const hit = cache.get(key);
  if (hit) return hit;
  const ids = new Set(talents.map((t) => t.id));
  const depth = new Map<string, number>();
  const dOf = (t: Talent): number => {
    const known = depth.get(t.id);
    if (known !== undefined) return known;
    const d =
      1 +
      Math.max(
        0,
        ...t.hard
          .filter((h) => ids.has(h))
          .map((h) => dOf(talents.find((o) => o.id === h) as Talent)),
      );
    depth.set(t.id, d);
    return d;
  };
  const ts = [...talents].sort((a, b) => dOf(a) - dOf(b) || a.level - b.level);
  const idx = new Map(ts.map((t, i) => [t.id, i]));
  const req = ts.map((t) =>
    t.hard.filter((h) => idx.has(h)).map((h) => idx.get(h) as number),
  );
  const costs = ts.map((t) => cost(t.id));
  const on = new Array<boolean>(ts.length).fill(false);
  let count = 0;
  let capped = false;
  const isMaximal = (spent: number): boolean => {
    const left = B - spent;
    for (let j = 0; j < ts.length; j++)
      if (!on[j] && costs[j] <= left && req[j].every((r) => on[r]))
        return false;
    return true;
  };
  const go = (i: number, spent: number): void => {
    if (capped) return;
    if (i === ts.length) {
      if (isMaximal(spent) && ++count >= cap) capped = true;
      return;
    }
    if (spent + costs[i] <= B && req[i].every((r) => on[r])) {
      on[i] = true;
      go(i + 1, spent + costs[i]);
      on[i] = false;
    }
    go(i + 1, spent);
  };
  go(0, 0);
  const res = { count, capped };
  cache.set(key, res);
  return res;
}
