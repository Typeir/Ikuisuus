/**
 * @fileoverview View models of the summary parts of a labs vocation page.
 *
 * @module modules/labs-trees/domain/trees/vocation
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
  Pricing,
  Vocation,
} from '../types';
import { byId, fmtCount, pickLevelsLabel, STRATUM } from './model';
import { countPointBuilds, specFit, type SpecFit } from './points';

/**
 * Numbers of the vocation page lede.
 *
 * @interface VocationHeader
 * @property {string} name - Vocation name.
 * @property {number} trees - Tree count.
 * @property {string} treeWord - `tree` or `trees`.
 * @property {number} talents - Talent count.
 * @property {number} picks - Slot count.
 * @property {string} pickLevels - Pick levels label.
 * @property {string} cross - Any-tree build count with English grouping.
 */
export interface VocationHeader {
  name: string;
  trees: number;
  treeWord: string;
  talents: number;
  picks: number;
  pickLevels: string;
  cross: string;
}

/**
 * One bar of a bar card.
 *
 * @interface Bar
 * @property {string} key - Damage type or spell form.
 * @property {string | undefined} stratum - Stratum of a damage type, else undefined.
 * @property {number} width - Bar width in percent.
 * @property {number} n - Count.
 */
export interface Bar {
  key: string;
  stratum: string | undefined;
  width: number;
  n: number;
}

/**
 * Flag lists of a vocation page.
 *
 * @interface VocationFlags
 * @property {string[]} stuck - Trees that cannot fill their own picks.
 * @property {string[]} extendedAssault - Trees that hold Extended Assault.
 * @property {string[]} excluded - Features above the last pick level, as `name (level n)`.
 * @property {string[]} standaloneCaps - Last-level talents with no prerequisite.
 */
export interface VocationFlags {
  stuck: string[];
  extendedAssault: string[];
  excluded: string[];
  standaloneCaps: string[];
}

/**
 * Points box of a vocation page in the points model.
 *
 * @interface PointsBoxView
 * @property {BudgetMode} budgetMode - Budget mode the text names.
 * @property {{level: number, gain: number}[]} levels - Points per pick level.
 * @property {number} total - Budget total.
 * @property {{name: string, fit: SpecFit, label: string}[]} fits - Own-path fit per tree.
 * @property {string} anyTree - Any-tree point-build count label.
 * @property {number[]} tiers - Talents costing 1, 2 and 3.
 * @property {string[]} nerfed - Trees short of their own path.
 */
export interface PointsBoxView {
  budgetMode: BudgetMode;
  levels: { level: number; gain: number }[];
  total: number;
  fits: { name: string; fit: SpecFit; label: string }[];
  anyTree: string;
  tiers: number[];
  nerfed: string[];
}

/**
 * One row of the price list.
 *
 * @interface PriceRow
 * @property {string} id - Talent id.
 * @property {string} spec - Tree name.
 * @property {number} level - Talent level.
 * @property {string} name - Talent name.
 * @property {number} cost - Current cost.
 * @property {boolean} changed - True when an override differs from the draft.
 * @property {number} draftCost - Draft cost.
 * @property {string} why - Reason for the draft cost.
 */
export interface PriceRow {
  id: string;
  spec: string;
  level: number;
  name: string;
  cost: number;
  changed: boolean;
  draftCost: number;
  why: string;
}

/**
 * Tooltip of a node.
 *
 * @interface TooltipView
 * @property {string} name - Talent name.
 * @property {string} detail - Tree, level and damage types.
 * @property {string | null} costLine - Cost line in the points model, else null.
 * @property {string | null} quote - First sentence, cut at 180 characters, or null.
 */
export interface TooltipView {
  name: string;
  detail: string;
  costLine: string | null;
  quote: string | null;
}

/**
 * Options of the price select, value and label.
 *
 * @constant COST_OPTIONS
 * @type {ReadonlyArray<{value: number, label: string}>}
 */
export const COST_OPTIONS: ReadonlyArray<{ value: number; label: string }> = [
  1, 2, 3,
].map((n) => ({
  value: n,
  label: `${n} ${n === 1 ? 'ribbon' : n === 2 ? 'feature' : 'heavy'}`,
}));

/**
 * Returns the numbers of a vocation page lede.
 *
 * @function vocationHeader
 * @param {Vocation} v - Vocation.
 * @returns {VocationHeader} Lede numbers.
 */
export function vocationHeader(v: Vocation): VocationHeader {
  return {
    name: v.name,
    trees: v.specs.length,
    treeWord: v.specs.length === 1 ? 'tree' : 'trees',
    talents: v.specs.reduce((a, s) => a + s.talents.length, 0),
    picks: v.slots.length,
    pickLevels: pickLevelsLabel(v),
    cross: v.stats.cross.toLocaleString('en'),
  };
}

/**
 * Returns the damage bars of a vocation, empty when it deals no typed damage.
 *
 * @function damageBars
 * @param {Vocation} v - Vocation.
 * @returns {Bar[]} One bar per damage type.
 */
export function damageBars(v: Vocation): Bar[] {
  const total = Object.values(v.damage).reduce((a, b) => a + b, 0) || 1;
  return Object.entries(v.damage).map(([k, n]) => ({
    key: k,
    stratum: STRATUM[k],
    width: Math.max(4, (n / total) * 100),
    n,
  }));
}

/**
 * Returns the spell form bars, or null when the vocation has no spell list.
 *
 * @function formBars
 * @param {Vocation} v - Vocation.
 * @returns {Bar[] | null} One bar per form, or null.
 */
export function formBars(v: Vocation): Bar[] | null {
  if (!v.spellCount) return null;
  const total = Object.values(v.spellForms).reduce((a, b) => a + b, 0) || 1;
  return Object.entries(v.spellForms).map(([k, n]) => ({
    key: k,
    stratum: undefined,
    width: Math.max(4, (n / total) * 100),
    n,
  }));
}

/**
 * Returns the flag lists of a vocation page.
 *
 * @function vocationFlags
 * @param {Vocation} v - Vocation.
 * @returns {VocationFlags} Lists, each empty when its flag is hidden.
 */
export function vocationFlags(v: Vocation): VocationFlags {
  return {
    stuck: v.specs.filter((s) => s.builds.own === 0).map((s) => s.name),
    extendedAssault: v.extendedAssault,
    excluded: v.excluded.map((e) => e.name + ' (level ' + e.level + ')'),
    standaloneCaps: v.standaloneCaps,
  };
}

/**
 * Returns the points box of a vocation page.
 *
 * @function pointsBox
 * @param {Vocation} v - Vocation.
 * @param {readonly number[]} budget - Points per pick level.
 * @param {BudgetMode} budgetMode - Budget mode.
 * @param {CostFn} cost - Cost per talent id.
 * @param {Map<string, PointBuildCount>} cache - Point-build memo.
 * @returns {PointsBoxView} Box numbers.
 */
export function pointsBox(
  v: Vocation,
  budget: readonly number[],
  budgetMode: BudgetMode,
  cost: CostFn,
  cache: Map<string, PointBuildCount>,
): PointsBoxView {
  const B = budget.reduce((a, b) => a + b, 0);
  const all = v.specs.flatMap((sp) => sp.talents);
  const fits = v.specs.map((sp) => {
    const f = specFit(v, sp, budget, cost);
    const label =
      f.short > 0
        ? `short by ${f.short} at ${f.at}`
        : f.spare > 0
          ? `${f.spare} spare`
          : 'exact';
    return { name: sp.name, fit: f, label };
  });
  return {
    budgetMode,
    levels: v.slotLevels.map((L, i) => ({ level: L, gain: budget[i] })),
    total: B,
    fits,
    anyTree: fmtCount(countPointBuilds(all, B, cost, cache)),
    tiers: [1, 2, 3].map((c) => all.filter((t) => cost(t.id) === c).length),
    nerfed: fits.filter((x) => x.fit.short > 0).map((x) => x.name),
  };
}

/**
 * Returns the price list rows of a vocation.
 *
 * @function priceRows
 * @param {Vocation} v - Vocation.
 * @param {Readonly<Record<string, DraftCost>>} draft - Draft cost table.
 * @param {Readonly<CostOverrides>} costs - Cost overrides.
 * @param {CostFn} cost - Cost per talent id.
 * @returns {PriceRow[]} Rows in tree order.
 */
export function priceRows(
  v: Vocation,
  draft: Readonly<Record<string, DraftCost>>,
  costs: Readonly<CostOverrides>,
  cost: CostFn,
): PriceRow[] {
  return v.specs.flatMap((sp) =>
    sp.talents.map((t) => {
      const d = draft[t.id];
      return {
        id: t.id,
        spec: sp.name,
        level: t.level,
        name: t.name,
        cost: cost(t.id),
        changed: costs[t.id] !== undefined && costs[t.id] !== d.cost,
        draftCost: d.cost,
        why: d.why,
      };
    }),
  );
}

/**
 * Returns the tooltip of a node, or null when the vocation lacks the talent.
 *
 * @function tooltipView
 * @param {Vocation} v - Vocation.
 * @param {string} id - Talent id.
 * @param {Pricing} pricing - Picks or points.
 * @param {Readonly<Record<string, DraftCost>>} draft - Draft cost table.
 * @param {Readonly<CostOverrides>} costs - Cost overrides.
 * @param {CostFn} cost - Cost per talent id.
 * @returns {TooltipView | null} Tooltip parts.
 */
export function tooltipView(
  v: Vocation,
  id: string,
  pricing: Pricing,
  draft: Readonly<Record<string, DraftCost>>,
  costs: Readonly<CostOverrides>,
  cost: CostFn,
): TooltipView | null {
  const t = byId(v, id);
  if (!t) return null;
  const dmg = Object.keys(t.damage);
  const mine = (): boolean =>
    costs[t.id] !== undefined && costs[t.id] !== draft[t.id].cost;
  const costLine =
    pricing === 'points'
      ? `Costs ${cost(t.id)}: ${mine() ? 'your price' : 'Claude, ' + draft[t.id].why}`
      : null;
  const quote = t.first
    ? t.first.length > 180
      ? t.first.slice(0, 177) + '…'
      : t.first
    : null;
  return {
    name: t.name,
    detail: `${t.spec}, level ${t.level}${dmg.length ? ', deals ' + dmg.join(', ') : ''}`,
    costLine,
    quote,
  };
}
