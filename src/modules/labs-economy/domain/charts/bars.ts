/**
 * @fileoverview Geometry of the horizontal bar chart, linear or log, with a value label at each bar's end.
 *
 * @module modules/labs-economy/domain/charts/bars
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { decades } from '../lib/chart';
import { formatter } from '../lib/format';
import { paint } from '../lib/palette';
import { linX, logX } from '../lib/scale';
import { el, root, styled, txt, type SvgNode } from './svgTree';

/**
 * One bar.
 *
 * @property {string} label - Row label.
 * @property {number} value - Bar value.
 * @property {string} [colour] - Atlas colour name, board by default.
 * @property {string} [tip] - Tooltip text.
 * @property {string} [valueLabel] - Text at the bar's end, the value by default.
 * @property {string} [sub] - Second label line.
 */
export interface BarRow {
  label: string;
  value: number;
  colour?: string;
  tip?: string;
  valueLabel?: string;
  sub?: string;
}

/**
 * Bar chart input.
 *
 * @property {BarRow[]} rows - Bars in order.
 * @property {boolean} [log] - Log axis.
 * @property {number} [width] - Width in px.
 * @property {[number, number]} [domain] - Fixed domain.
 * @property {number} [labelWidth] - Label column width.
 * @property {number} [barH] - Bar height.
 * @property {number} [refValue] - Reference line value.
 * @property {string} [refLabel] - Reference line label.
 * @property {string} [ariaLabel] - Accessible name.
 * @property {string} [format] - Tick format name.
 */
export interface BarsInput {
  rows: BarRow[];
  log?: boolean;
  width?: number;
  domain?: [number, number];
  labelWidth?: number;
  barH?: number;
  refValue?: number;
  refLabel?: string;
  ariaLabel?: string;
  format?: string;
}

/**
 * Builds the bar chart svg.
 *
 * @param {BarsInput} input - Chart input.
 * @returns {SvgNode} Root svg.
 */
export function barsChart(input: BarsInput): SvgNode {
  const {
    rows,
    log = false,
    width = 760,
    labelWidth: L = 170,
    barH = 18,
    refValue,
    refLabel = '',
    ariaLabel = 'bar chart',
  } = input;
  const R = 150;
  const TOP = 18;
  const gap = 7;
  const fmt = formatter(input.format);
  const hasRef = refValue !== undefined;
  const values = rows.map((r) => r.value);
  const max = Math.max(...values, hasRef ? refValue : 0);
  const min = Math.min(...values.filter((v) => v > 0));
  const dom: [number, number] =
    input.domain ??
    (log
      ? [Math.min(min, hasRef ? refValue : min) / 1.6, max * 1.3]
      : [0, max * 1.05]);
  const x = log ? logX(dom, [L, width - R]) : linX(dom, [L, width - R]);
  const H = TOP + rows.length * (barH + gap) + 24;
  const ticks = log
    ? decades(dom).map((t) => ({ v: t.v, label: fmt ? fmt(t.v) : t.label }))
    : x.ticks(5).map((v) => ({ v, label: fmt ? fmt(v) : String(v) }));
  const x0 = log ? x(dom[0]) : x(0);
  const grid = ticks.map((t) =>
    el('g', {}, [
      el('line', {
        class: 'grid',
        x1: x(t.v),
        x2: x(t.v),
        y1: TOP - 6,
        y2: H - 20,
      }),
      txt({ x: x(t.v), y: H - 6, 'text-anchor': 'middle' }, t.label),
    ]),
  );
  const bars = rows.map((r, i) => {
    const y = TOP + i * (barH + gap);
    const shown = r.valueLabel ?? String(r.value);
    const end = x(Math.max(r.value, dom[0]));
    const parts = [
      txt(
        { x: L - 8, y: y + barH / 2 + 4, 'text-anchor': 'end', class: 'label' },
        r.label,
      ),
    ];
    if (r.sub)
      parts.push(
        txt(
          {
            x: L - 8,
            y: y + barH / 2 + 15,
            'text-anchor': 'end',
            class: 'sub',
          },
          r.sub,
        ),
      );
    parts.push(
      styled(
        el('rect', {
          x: x0,
          y,
          width: Math.max(1, end - x0),
          height: barH,
          rx: '2',
        }),
        { fill: paint(r.colour) },
      ),
    );
    parts.push(txt({ x: end + 6, y: y + barH / 2 + 4, class: 'val' }, shown));
    return el('g', { 'data-tip': r.tip || `${r.label}\n${shown}` }, parts);
  });
  const ref = hasRef
    ? [
        el('g', {}, [
          el('line', {
            class: 'mark',
            x1: x(refValue),
            x2: x(refValue),
            y1: TOP - 10,
            y2: H - 20,
          }),
          txt(
            { class: 'mark-label', x: x(refValue) + 4, y: TOP - 8 },
            refLabel,
          ),
        ]),
      ]
    : [];
  return root(width, H, ariaLabel, [...grid, ...bars, ...ref]);
}
