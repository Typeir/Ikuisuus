/**
 * @fileoverview Pure state transitions of the labs talent-tree pages.
 *
 * @module modules/labs-trees/domain/trees/state
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type {
  BudgetMode,
  CostFn,
  CostOverrides,
  DraftCost,
  PointsState,
  Pricing,
  TreeMode,
  TreesState,
  Vocation,
  VocState,
} from '../types';
import { byId, nodeState, nodeStatePts, type TalentOwner } from './model';
import { budgetOf, ptsOf } from './points';

/**
 * Returns a points state at the first level with nothing bought.
 *
 * @function freshPts
 * @returns {PointsState} Empty points state.
 */
function freshPts(): PointsState {
  return { lvl: 0, buys: [] };
}

/**
 * Returns the state the page starts with.
 *
 * @function initialTreesState
 * @param {CostOverrides} [costs={}] - Stored cost overrides.
 * @returns {TreesState} Any-tree mode, one pick per level, `max` budget.
 */
export function initialTreesState(costs: CostOverrides = {}): TreesState {
  return { mode: 'any', pricing: 'picks', budget: 'max', voc: {}, costs };
}

/**
 * Returns a vocation's selections, or its defaults when it has none yet.
 *
 * @function vocStateOf
 * @param {TreesState} state - Page state.
 * @param {Vocation} v - Vocation.
 * @returns {VocState} Selections with the first tree selected by default.
 */
export function vocStateOf(state: TreesState, v: Vocation): VocState {
  return state.voc[v.slug] ?? { spec: v.specs[0]?.slug, picks: [] };
}

/**
 * Returns the state with one vocation's selections replaced.
 *
 * @function withVoc
 * @param {TreesState} state - Page state.
 * @param {Vocation} v - Vocation.
 * @param {Partial<VocState>} patch - Fields to replace.
 * @returns {TreesState} New state.
 */
function withVoc(
  state: TreesState,
  v: Vocation,
  patch: Partial<VocState>,
): TreesState {
  return {
    ...state,
    voc: { ...state.voc, [v.slug]: { ...vocStateOf(state, v), ...patch } },
  };
}

/**
 * Switches where talents come from and clears every vocation's picks and buys.
 *
 * @function setMode
 * @param {TreesState} state - Page state.
 * @param {TreeMode} mode - New mode.
 * @returns {TreesState} Same state when the mode is unchanged.
 */
export function setMode(state: TreesState, mode: TreeMode): TreesState {
  if (state.mode === mode) return state;
  const voc = Object.fromEntries(
    Object.entries(state.voc).map(([k, s]) => [
      k,
      { ...s, picks: [], pts: freshPts() },
    ]),
  );
  return { ...state, mode, voc };
}

/**
 * Switches between picks and points, keeping all selections.
 *
 * @function setPricing
 * @param {TreesState} state - Page state.
 * @param {Pricing} pricing - New pricing.
 * @returns {TreesState} New state.
 */
export function setPricing(state: TreesState, pricing: Pricing): TreesState {
  return { ...state, pricing };
}

/**
 * Switches the budget mode, resetting existing points states on a vocation page only.
 *
 * @function setBudget
 * @param {TreesState} state - Page state.
 * @param {BudgetMode} budget - New budget mode.
 * @param {boolean} onVocationPage - True when the switch sits on a vocation page.
 * @returns {TreesState} New state.
 */
export function setBudget(
  state: TreesState,
  budget: BudgetMode,
  onVocationPage: boolean,
): TreesState {
  if (!onVocationPage) return { ...state, budget };
  const voc = Object.fromEntries(
    Object.entries(state.voc).map(([k, s]) => [
      k,
      s.pts ? { ...s, pts: freshPts() } : s,
    ]),
  );
  return { ...state, budget, voc };
}

/**
 * Selects a tree and clears that vocation's picks and buys.
 *
 * @function selectSpec
 * @param {TreesState} state - Page state.
 * @param {Vocation} v - Vocation.
 * @param {string} spec - Tree slug.
 * @returns {TreesState} New state.
 */
export function selectSpec(
  state: TreesState,
  v: Vocation,
  spec: string,
): TreesState {
  return withVoc(state, v, { spec, picks: [], pts: freshPts() });
}

/**
 * Takes or buys a talent when its node is open, as a node click does.
 *
 * @function clickTalent
 * @param {TreesState} state - Page state.
 * @param {Vocation} v - Vocation.
 * @param {string} id - Talent id.
 * @param {CostFn} cost - Current cost per talent id.
 * @returns {TreesState} Same state when the node is not open.
 */
export function clickTalent(
  state: TreesState,
  v: Vocation,
  id: string,
  cost: CostFn,
): TreesState {
  const t = byId(v, id);
  if (!t) return state;
  const vs = vocStateOf(state, v);
  const spec = state.mode === 'own' ? t.specSlug : vs.spec;
  if (state.pricing === 'points') {
    const pts = ptsOf(vs);
    const taken = new Set(pts.buys.map((b) => b.id));
    const budget = budgetOf(v, state.budget, cost);
    if (nodeStatePts(v, vs, t, taken, budget, state.mode, cost).cls !== 'open')
      return state;
    return withVoc(state, v, {
      spec,
      pts: { ...pts, buys: [...pts.buys, { id, at: pts.lvl }] },
    });
  }
  const taken = new Set(vs.picks.filter((p) => p !== 'free'));
  const nextIdx = vs.picks.length < v.slots.length ? vs.picks.length : -1;
  if (nodeState(v, vs, t, taken, nextIdx, state.mode).cls !== 'open')
    return state;
  return withVoc(state, v, { spec, picks: [...vs.picks, id] });
}

/**
 * Drops the pick in a slot and every later pick, in the picks model.
 *
 * @function undoFrom
 * @param {TreesState} state - Page state.
 * @param {Vocation} v - Vocation.
 * @param {number} slot - Slot index.
 * @returns {TreesState} Same state in the points model.
 */
export function undoFrom(
  state: TreesState,
  v: Vocation,
  slot: number,
): TreesState {
  if (state.pricing === 'points') return state;
  return withVoc(state, v, {
    picks: vocStateOf(state, v).picks.slice(0, slot),
  });
}

/**
 * Fills the next empty slot with a free pick in the picks model.
 *
 * @function freePick
 * @param {TreesState} state - Page state.
 * @param {Vocation} v - Vocation.
 * @returns {TreesState} Same state when every slot is filled or in the points model.
 */
export function freePick(state: TreesState, v: Vocation): TreesState {
  const picks = vocStateOf(state, v).picks;
  if (state.pricing === 'points' || picks.length >= v.slots.length)
    return state;
  return withVoc(state, v, { picks: [...picks, 'free'] });
}

/**
 * Clears the picks, or the points state in the points model, of one vocation.
 *
 * @function resetVocation
 * @param {TreesState} state - Page state.
 * @param {Vocation} v - Vocation.
 * @returns {TreesState} New state.
 */
export function resetVocation(state: TreesState, v: Vocation): TreesState {
  return withVoc(
    state,
    v,
    state.pricing === 'points' ? { pts: freshPts() } : { picks: [] },
  );
}

/**
 * Returns to a pick level at or below the current one and drops buys from it on.
 *
 * @function goToLevel
 * @param {TreesState} state - Page state.
 * @param {Vocation} v - Vocation.
 * @param {number} i - Pick level index.
 * @returns {TreesState} Same state for a later level or in the picks model.
 */
export function goToLevel(
  state: TreesState,
  v: Vocation,
  i: number,
): TreesState {
  const pts = ptsOf(vocStateOf(state, v));
  if (state.pricing !== 'points' || i > pts.lvl) return state;
  return withVoc(state, v, {
    pts: { lvl: i, buys: pts.buys.filter((b) => b.at < i) },
  });
}

/**
 * Moves to the next pick level while one is left, in the points model.
 *
 * @function nextLevel
 * @param {TreesState} state - Page state.
 * @param {Vocation} v - Vocation.
 * @returns {TreesState} New state, with the points state created when absent.
 */
export function nextLevel(state: TreesState, v: Vocation): TreesState {
  if (state.pricing !== 'points') return state;
  const pts = ptsOf(vocStateOf(state, v));
  const lvl = pts.lvl < v.slotLevels.length - 1 ? pts.lvl + 1 : pts.lvl;
  return withVoc(state, v, { pts: { ...pts, lvl } });
}

/**
 * Sets a talent's cost, drops an override equal to the draft and resets the vocation's points.
 *
 * @function setCost
 * @param {TreesState} state - Page state.
 * @param {Vocation} v - Vocation whose page holds the price list.
 * @param {string} id - Talent id.
 * @param {number} n - New cost.
 * @param {Readonly<Record<string, DraftCost>>} draft - Draft cost table.
 * @returns {TreesState} New state.
 */
export function setCost(
  state: TreesState,
  v: Vocation,
  id: string,
  n: number,
  draft: Readonly<Record<string, DraftCost>>,
): TreesState {
  const costs = { ...state.costs };
  if (n === draft[id].cost) delete costs[id];
  else costs[id] = n;
  return withVoc({ ...state, costs }, v, { pts: freshPts() });
}

/**
 * Drops every cost override.
 *
 * @function resetCosts
 * @param {TreesState} state - Page state.
 * @returns {TreesState} New state.
 */
export function resetCosts(state: TreesState): TreesState {
  return { ...state, costs: {} };
}

/**
 * Returns the ids whose override differs from the draft cost, in insertion order.
 *
 * @function changedCostIds
 * @param {Readonly<CostOverrides>} costs - Cost overrides.
 * @param {Readonly<Record<string, DraftCost>>} draft - Draft cost table.
 * @returns {string[]} Changed talent ids.
 */
export function changedCostIds(
  costs: Readonly<CostOverrides>,
  draft: Readonly<Record<string, DraftCost>>,
): string[] {
  return Object.keys(costs).filter((id) => costs[id] !== draft[id]?.cost);
}

/**
 * Returns the text the copy button writes, one changed cost per line.
 *
 * @function copyChangesText
 * @param {Readonly<CostOverrides>} costs - Cost overrides.
 * @param {Readonly<Record<string, DraftCost>>} draft - Draft cost table.
 * @param {Readonly<Record<string, TalentOwner>>} owners - Owner names per talent id.
 * @returns {string} Lines joined with a newline.
 */
export function copyChangesText(
  costs: Readonly<CostOverrides>,
  draft: Readonly<Record<string, DraftCost>>,
  owners: Readonly<Record<string, TalentOwner>>,
): string {
  return changedCostIds(costs, draft)
    .map((id) => {
      const t = owners[id] ?? { voc: '?', spec: '?', name: id };
      return `${t.voc} / ${t.spec} / ${t.name}: ${costs[id]} (draft ${draft[id].cost})`;
    })
    .join('\n');
}
