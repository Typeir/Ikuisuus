/**
 * @fileoverview View models of the tree sections on a labs vocation page.
 *
 * @module modules/labs-trees/domain/trees/treeView
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type {
  CostFn,
  NodeState,
  PointBuildCount,
  Spec,
  Talent,
  TreesState,
  TreeTalent,
  Vocation,
} from '../types';
import {
  type ColumnHead,
  columnHeads,
  isRootTalent,
  layoutTree,
  type TreeEdge,
  treeEdges,
} from './layout';
import { fmtCount, nodeState, nodeStatePts, STRATUM } from './model';
import { nextSlotIndex, takenSet } from './picker';
import { budgetOf, countPointBuilds, specFit, type SpecFit } from './points';
import { vocStateOf } from './state';

/**
 * Damage dot on a node.
 *
 * @interface DamageDot
 * @property {string} type - Damage type, the dot's title.
 * @property {string} stratum - Stratum that colours the dot.
 */
export interface DamageDot {
  type: string;
  stratum: string;
}

/**
 * One node of a tree.
 *
 * @interface TreeNodeView
 * @property {string} id - Talent id.
 * @property {string} name - Talent name.
 * @property {number} x - Left offset in pixels.
 * @property {number} y - Top offset in pixels.
 * @property {NodeState} state - State class and label.
 * @property {boolean} root - True when another talent needs this one.
 * @property {DamageDot[]} dots - Up to four damage dots.
 * @property {number | null} cost - Cost badge in the points model, else null.
 */
export interface TreeNodeView {
  id: string;
  name: string;
  x: number;
  y: number;
  state: NodeState;
  root: boolean;
  dots: DamageDot[];
  cost: number | null;
}

/**
 * Meta line of a tree section.
 *
 * @interface TreeMeta
 * @property {string} text - Plain text of the line.
 * @property {boolean} short - True when the fit part is marked as short.
 * @property {SpecFit | null} fit - Own-path fit in the points model, else null.
 * @property {PointBuildCount | null} builds - Point-build count in the points model, else null.
 */
export interface TreeMeta {
  text: string;
  short: boolean;
  fit: SpecFit | null;
  builds: PointBuildCount | null;
}

/**
 * One tree section.
 *
 * @interface TreeSectionView
 * @property {string} slug - Tree slug.
 * @property {string} name - Tree name.
 * @property {string[]} autos - Names of features granted automatically.
 * @property {number} W - Width in pixels.
 * @property {number} H - Height in pixels.
 * @property {ColumnHead[]} heads - Column heads.
 * @property {TreeEdge[]} edges - Prerequisite lines.
 * @property {TreeNodeView[]} nodes - Nodes in tree order.
 * @property {TreeMeta} meta - Meta line.
 */
export interface TreeSectionView {
  slug: string;
  name: string;
  autos: string[];
  W: number;
  H: number;
  heads: ColumnHead[];
  edges: TreeEdge[];
  nodes: TreeNodeView[];
  meta: TreeMeta;
}

/**
 * Returns the damage dots of a talent, at most four.
 *
 * @function damageDots
 * @param {Talent} t - Talent.
 * @returns {DamageDot[]} Dots with the stratum, `true` for unknown types.
 */
export function damageDots(t: Talent): DamageDot[] {
  return Object.keys(t.damage || {})
    .slice(0, 4)
    .map((k) => ({ type: k, stratum: STRATUM[k] || 'true' }));
}

/**
 * Returns the badge title of a cost.
 *
 * @function costTitle
 * @param {number} c - Cost.
 * @returns {string} `ribbon` for 1, `heavy` for 3, else `feature`.
 */
export function costTitle(c: number): string {
  return c === 1 ? 'ribbon' : c === 3 ? 'heavy' : 'feature';
}

/**
 * Returns the own-path fit text of a tree section in the points model.
 *
 * @function fitText
 * @param {SpecFit} f - Own-path fit.
 * @returns {string} Short, spare or exact text.
 */
export function fitText(f: SpecFit): string {
  if (f.short > 0) return `short by ${f.short} at level ${f.at}`;
  return f.spare > 0 ? `fits, ${f.spare} to spare` : 'fits exactly';
}

/**
 * Returns the meta line of a tree section.
 *
 * @function treeMeta
 * @param {Vocation} v - Vocation.
 * @param {Spec} sp - Tree.
 * @param {TreesState} state - Page state.
 * @param {CostFn} cost - Cost per talent id.
 * @param {Map<string, PointBuildCount>} cache - Point-build memo.
 * @returns {TreeMeta} Meta line.
 */
export function treeMeta(
  v: Vocation,
  sp: Spec,
  state: TreesState,
  cost: CostFn,
  cache: Map<string, PointBuildCount>,
): TreeMeta {
  if (state.pricing !== 'points') {
    const b = sp.builds;
    const text = `${sp.talents.length} talents · ${b.own} build${b.own === 1 ? '' : 's'} on its own · ${b.ownFree} with free picks`;
    return { text, short: false, fit: null, builds: null };
  }
  const budget = budgetOf(v, state.budget, cost);
  const B = budget.reduce((a, b) => a + b, 0);
  const f = specFit(v, sp, budget, cost);
  const r = countPointBuilds(sp.talents, B, cost, cache);
  const builds = fmtCount(r) + (r.count === 1 ? ' build' : ' builds');
  const text = `costs ${f.total} of ${B} · own path ${fitText(f)} · ${builds} on its own`;
  return { text, short: f.short > 0, fit: f, builds: r };
}

/**
 * Returns every tree section of a vocation page under the current state.
 *
 * @function treeSections
 * @param {Vocation} v - Vocation with at least one tree.
 * @param {TreesState} state - Page state.
 * @param {CostFn} cost - Cost per talent id.
 * @param {Map<string, PointBuildCount>} cache - Point-build memo.
 * @returns {TreeSectionView[]} One section per tree.
 */
export function treeSections(
  v: Vocation,
  state: TreesState,
  cost: CostFn,
  cache: Map<string, PointBuildCount>,
): TreeSectionView[] {
  const vs = vocStateOf(state, v);
  const points = state.pricing === 'points';
  const taken = takenSet(vs, state.pricing);
  const budget = budgetOf(v, state.budget, cost);
  const nextIdx = nextSlotIndex(v, vs);
  const stateOf = (t: TreeTalent): NodeState =>
    points
      ? nodeStatePts(v, vs, t, taken, budget, state.mode, cost)
      : nodeState(v, vs, t, taken, nextIdx, state.mode);
  return v.specs.map((sp) => {
    const layout = layoutTree(v, sp);
    const pos = new Map(layout.positions.map((p) => [p.id, p]));
    const nodes = sp.talents.map((t0): TreeNodeView => {
      const t = { ...t0, specSlug: sp.slug };
      const p = pos.get(t.id) as { x: number; y: number };
      return {
        id: t.id,
        name: t.name,
        x: p.x,
        y: p.y,
        state: stateOf(t),
        root: isRootTalent(sp, t.id),
        dots: damageDots(t),
        cost: points ? cost(t.id) : null,
      };
    });
    return {
      slug: sp.slug,
      name: sp.name,
      autos: sp.auto.map((a) => a.name),
      W: layout.W,
      H: layout.H,
      heads: columnHeads(v, layout),
      edges: treeEdges(sp, layout, taken),
      nodes,
      meta: treeMeta(v, sp, state, cost, cache),
    };
  });
}
