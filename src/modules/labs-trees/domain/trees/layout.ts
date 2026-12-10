/**
 * @fileoverview Node placement, column heads and edge paths of a labs talent tree.
 *
 * @module modules/labs-trees/domain/trees/layout
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type { Spec, Talent, Vocation } from '../types';

/**
 * Column width in pixels.
 *
 * @constant COL_W
 * @type {number}
 */
export const COL_W = 180;

/**
 * Node width in pixels.
 *
 * @constant NODE_W
 * @type {number}
 */
export const NODE_W = 164;

/**
 * Row height in pixels.
 *
 * @constant ROW_H
 * @type {number}
 */
export const ROW_H = 88;

/**
 * Node height in pixels.
 *
 * @constant NODE_H
 * @type {number}
 */
export const NODE_H = 76;

/**
 * Column head height in pixels.
 *
 * @constant HEAD_H
 * @type {number}
 */
export const HEAD_H = 24;

/**
 * Grid cell and pixel offset of one node.
 *
 * @interface NodePosition
 * @property {string} id - Talent id.
 * @property {number} col - Column index.
 * @property {number} row - Row index.
 * @property {number} x - Left offset in pixels.
 * @property {number} y - Top offset in pixels.
 */
export interface NodePosition {
  id: string;
  col: number;
  row: number;
  x: number;
  y: number;
}

/**
 * Placement of a whole tree.
 *
 * @interface TreeLayout
 * @property {NodePosition[]} positions - Node positions in placement order.
 * @property {number[]} cols - Pick level of each column.
 * @property {number} W - Width in pixels.
 * @property {number} H - Height in pixels.
 */
export interface TreeLayout {
  positions: NodePosition[];
  cols: number[];
  W: number;
  H: number;
}

/**
 * Prerequisite line between two nodes.
 *
 * @interface TreeEdge
 * @property {string} from - Prerequisite talent id.
 * @property {string} to - Dependent talent id.
 * @property {'hard' | 'soft'} kind - Enforced or leaning prerequisite.
 * @property {string} d - SVG path data.
 * @property {string} cls - Class string exactly as the artifact joins it.
 */
export interface TreeEdge {
  from: string;
  to: string;
  kind: 'hard' | 'soft';
  d: string;
  cls: string;
}

/**
 * Column head of a tree.
 *
 * @interface ColumnHead
 * @property {number} left - Left offset in pixels.
 * @property {number} width - Width in pixels.
 * @property {string} label - Head text.
 */
export interface ColumnHead {
  left: number;
  width: number;
  label: string;
}

/**
 * Returns the left offset of a node in a column.
 *
 * @function nodeX
 * @param {number} c - Column index.
 * @returns {number} Offset in pixels.
 */
export function nodeX(c: number): number {
  return c * COL_W + (COL_W - NODE_W) / 2;
}

/**
 * Returns the top offset of a node in a row.
 *
 * @function nodeY
 * @param {number} r - Row index.
 * @returns {number} Offset in pixels.
 */
export function nodeY(r: number): number {
  return HEAD_H + r * ROW_H;
}

/**
 * Groups a tree's talents by connected prerequisites, in first-seen order.
 *
 * @function connectedGroups
 * @param {readonly Talent[]} ts - Talents of the tree.
 * @returns {Talent[][]} Groups, largest first.
 */
function connectedGroups(ts: readonly Talent[]): Talent[][] {
  const parent = new Map(ts.map((t) => [t.id, t.id]));
  const find = (k: string): string =>
    parent.get(k) === k ? k : find(parent.get(k) as string);
  for (const t of ts)
    for (const r of [...t.hard, ...t.soft])
      if (parent.has(r)) parent.set(find(t.id), find(r));
  const groups = new Map<string, Talent[]>();
  for (const t of ts) {
    const k = find(t.id);
    groups.set(k, [...(groups.get(k) ?? []), t]);
  }
  return [...groups.values()].sort((a, b) => b.length - a.length);
}

/**
 * Places a tree's talents on a column grid, chained groups first.
 *
 * @function layoutTree
 * @param {Vocation} v - Vocation.
 * @param {Spec} spec - Tree.
 * @returns {TreeLayout} Node positions and tree size.
 */
export function layoutTree(v: Vocation, spec: Spec): TreeLayout {
  const cols = v.slotLevels;
  const colOf = (lvl: number): number => {
    const i = cols.findIndex((c) => lvl <= c);
    return i < 0 ? cols.length - 1 : i;
  };
  const pos = new Map<string, { col: number; row: number }>();
  const cellUsed = (used: Set<number>[], row: number, c: number): boolean =>
    (used[row] || new Set<number>()).has(c);
  const place = (
    used: Set<number>[],
    t: Talent,
    row: number,
    base: number,
    c: number,
  ): void => {
    (used[row] = used[row] || new Set<number>()).add(c);
    pos.set(t.id, { col: c, row: base + row });
  };
  const gs = connectedGroups(spec.talents);
  let base = 0;
  for (const g of gs.filter((x) => x.length > 1)) {
    const used: Set<number>[] = [];
    for (const t of [...g].sort((a, b) => a.level - b.level)) {
      const c = colOf(t.level);
      const pref = [...t.hard, ...t.soft]
        .map((r) => pos.get(r)?.row)
        .filter((r): r is number => r !== undefined)
        .map((r) => r - base);
      let row = pref.find((r) => !cellUsed(used, r, c));
      if (row === undefined) {
        row = 0;
        while (cellUsed(used, row, c)) row++;
      }
      place(used, t, row, base, c);
    }
    base += used.length;
  }
  const su: Set<number>[] = [];
  const singles = gs.filter((x) => x.length === 1).map((x) => x[0]);
  for (const t of singles.sort((a, b) => a.level - b.level)) {
    const c = colOf(t.level);
    let row = 0;
    while (cellUsed(su, row, c)) row++;
    place(su, t, row, base, c);
  }
  const rows = Math.max(1, ...[...pos.values()].map((p) => p.row + 1));
  const positions = [...pos.entries()].map(([id, p]) => ({
    id,
    col: p.col,
    row: p.row,
    x: nodeX(p.col),
    y: nodeY(p.row),
  }));
  return { positions, cols, W: cols.length * COL_W, H: HEAD_H + rows * ROW_H };
}

/**
 * Returns the column heads of a tree.
 *
 * @function columnHeads
 * @param {Vocation} v - Vocation.
 * @param {TreeLayout} layout - Tree placement.
 * @returns {ColumnHead[]} One head per column.
 */
export function columnHeads(v: Vocation, layout: TreeLayout): ColumnHead[] {
  return layout.cols.map((l, i) => ({
    left: i * COL_W,
    width: COL_W,
    label: `Level ${l}${v.picksPerSlot[l] > 1 ? ' · ' + v.picksPerSlot[l] + ' picks' : ''}`,
  }));
}

/**
 * Returns the SVG path between two placed nodes, routed below rows in the way.
 *
 * @function edgePath
 * @param {Map<string, NodePosition>} pos - Positions by talent id.
 * @param {NodePosition} a - Prerequisite position.
 * @param {NodePosition} b - Dependent position.
 * @returns {string} SVG path data.
 */
function edgePath(
  pos: Map<string, NodePosition>,
  a: NodePosition,
  b: NodePosition,
): string {
  if (a.col === b.col)
    return `M${nodeX(a.col) + NODE_W / 2},${nodeY(a.row) + NODE_H} L${nodeX(b.col) + NODE_W / 2},${nodeY(b.row)}`;
  const x1 = nodeX(a.col) + NODE_W;
  const y1 = nodeY(a.row) + NODE_H / 2;
  const x2 = nodeX(b.col);
  const y2 = nodeY(b.row) + NODE_H / 2;
  const lo = Math.min(a.row, b.row);
  const hi = Math.max(a.row, b.row);
  const blocked = [...pos.entries()].some(
    ([id, q]) =>
      id !== a.id &&
      id !== b.id &&
      q.col > a.col &&
      q.col < b.col &&
      (q.row === a.row || q.row === b.row || (q.row > lo && q.row < hi)),
  );
  if (!blocked) {
    const m = (x1 + x2) / 2;
    return `M${x1},${y1} C${m},${y1} ${m},${y2} ${x2},${y2}`;
  }
  const g = nodeY(hi) + NODE_H + (ROW_H - NODE_H) / 2;
  return `M${x1},${y1} L${x1 + 8},${y1} L${x1 + 8},${g} L${x2 - 8},${g} L${x2 - 8},${y2} L${x2},${y2}`;
}

/**
 * Returns every prerequisite line of a tree in the artifact's drawing order.
 *
 * @function treeEdges
 * @param {Spec} spec - Tree.
 * @param {TreeLayout} layout - Tree placement.
 * @param {ReadonlySet<string>} taken - Taken talent ids, which mark lines live.
 * @returns {TreeEdge[]} Lines between placed nodes.
 */
export function treeEdges(
  spec: Spec,
  layout: TreeLayout,
  taken: ReadonlySet<string>,
): TreeEdge[] {
  const pos = new Map(layout.positions.map((p) => [p.id, p]));
  const edges: TreeEdge[] = [];
  for (const t of spec.talents) {
    const lists: [string[], 'hard' | 'soft'][] = [
      [t.hard, 'hard'],
      [t.soft, 'soft'],
    ];
    for (const [list, kind] of lists)
      for (const r of list) {
        const a = pos.get(r);
        const b = pos.get(t.id);
        if (!a || !b) continue;
        const cls = [
          kind === 'soft' ? 'soft' : '',
          (t.ruled || []).includes(r) ? 'ruled' : '',
          taken.has(r) ? 'live' : '',
        ].join(' ');
        edges.push({ from: r, to: t.id, kind, d: edgePath(pos, a, b), cls });
      }
  }
  return edges;
}

/**
 * True when some talent of the tree needs the given talent, which the artifact marks `root`.
 *
 * @function isRootTalent
 * @param {Spec} spec - Tree.
 * @param {string} id - Talent id.
 * @returns {boolean} True when another talent lists it as a hard prerequisite.
 */
export function isRootTalent(spec: Spec, id: string): boolean {
  return spec.talents.some((o) => o.hard.includes(id));
}
