/**
 * @fileoverview Geometry of the dumbbell chart, two joined values per row on a shared log axis.
 *
 * @module modules/labs-economy/domain/charts/dumbbell
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { decades } from '../lib/chart';
import { formatOr } from '../lib/format';
import { paint } from '../lib/palette';
import { logX } from '../lib/scale';
import type { GpMark } from './strip';
import { el, root, styled, txt, type SvgNode } from './svgTree';

/**
 * One dumbbell row.
 *
 * @property {string} label - Row label.
 * @property {number | null} a - First value.
 * @property {number | null} b - Second value.
 * @property {string} [tip] - Tooltip text.
 */
export interface DumbbellPair {
  label: string;
  a: number | null;
  b: number | null;
  tip?: string;
}

/**
 * Dumbbell input.
 *
 * @property {DumbbellPair[]} rows - Rows in order.
 * @property {number} [width] - Width in px.
 * @property {number} [labelWidth] - Label column width.
 * @property {string} aLabel - First value name.
 * @property {string} bLabel - Second value name.
 * @property {string} [aColour] - First value atlas colour.
 * @property {string} [bColour] - Second value atlas colour.
 * @property {string} [format] - Value format name.
 * @property {string} [ariaLabel] - Accessible name.
 * @property {[number, number]} [domain] - Fixed domain.
 * @property {GpMark[]} [marks] - Vertical marks.
 */
export interface DumbbellInput {
  rows: DumbbellPair[];
  width?: number;
  labelWidth?: number;
  aLabel: string;
  bLabel: string;
  aColour?: string;
  bColour?: string;
  format?: string;
  ariaLabel?: string;
  domain?: [number, number];
  marks?: GpMark[];
}

/**
 * Builds the dumbbell svg.
 *
 * @param {DumbbellInput} input - Chart input.
 * @returns {SvgNode} Root svg.
 */
export function dumbbellChart(input: DumbbellInput): SvgNode {
  const {
    rows,
    width = 760,
    labelWidth: L = 190,
    aLabel,
    bLabel,
    aColour = 'ink-3',
    bColour = 'copper',
    ariaLabel = 'dumbbell chart',
    marks = [],
  } = input;
  const fmt = formatOr(input.format);
  const R = 24;
  const T = marks.length ? 30 : 14;
  const rowH = 22;
  const vals = rows
    .flatMap((r) => [r.a, r.b])
    .filter((v): v is number => v !== null && v > 0);
  const dom = input.domain ?? [
    Math.min(...vals) / 1.5,
    Math.max(...vals) * 1.5,
  ];
  const x = logX(dom, [L, width - R]);
  const H = T + rows.length * rowH + 30;
  const nodes: SvgNode[] = [
    ...decades(dom).map((t) =>
      el('g', {}, [
        el('line', {
          class: 'grid',
          x1: x(t.v),
          x2: x(t.v),
          y1: T - 4,
          y2: H - 24,
        }),
        txt({ x: x(t.v), y: H - 8, 'text-anchor': 'middle' }, fmt(t.v)),
      ]),
    ),
    ...marks.map((m) =>
      el('g', {}, [
        el('line', {
          class: 'mark',
          x1: x(m.gp),
          x2: x(m.gp),
          y1: T - 10,
          y2: H - 24,
        }),
        txt({ class: 'mark-label', x: x(m.gp) + 4, y: T - 14 }, m.label),
      ]),
    ),
  ];
  rows.forEach((r, i) => {
    const y = T + i * rowH + rowH / 2;
    const a = r.a !== null && r.a > 0 ? r.a : 0;
    const b = r.b !== null && r.b > 0 ? r.b : 0;
    const kids: SvgNode[] = [
      txt(
        { x: L - 8, y: y + 4, 'text-anchor': 'end', class: 'label' },
        r.label,
      ),
    ];
    if (a && b)
      kids.push(
        el('line', { x1: x(a), x2: x(b), y1: y, y2: y, class: 'join' }),
      );
    if (a)
      kids.push(
        styled(el('circle', { cx: x(a), cy: y, r: '4' }), {
          fill: paint(aColour),
        }),
      );
    if (b)
      kids.push(
        styled(el('circle', { cx: x(b), cy: y, r: '4.4' }), {
          fill: paint(bColour),
        }),
      );
    const tip =
      r.tip ||
      `${r.label}\n${aLabel}: ${r.a ? fmt(r.a) : '-'}\n${bLabel}: ${r.b ? fmt(r.b) : '-'}`;
    nodes.push(el('g', { 'data-tip': tip }, kids));
  });
  return root(width, H, ariaLabel, nodes);
}
