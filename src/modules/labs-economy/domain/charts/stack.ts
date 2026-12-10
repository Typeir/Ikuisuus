/**
 * @fileoverview Geometry of the stacked horizontal bars, each row split into named parts.
 *
 * @module modules/labs-economy/domain/charts/stack
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { formatOr } from '../lib/format';
import { paint } from '../lib/palette';
import { linX } from '../lib/scale';
import { el, root, styled, txt, type SvgNode } from './svgTree';

/**
 * One part of a stacked row.
 *
 * @property {number} value - Part size.
 * @property {string} colour - Atlas colour name.
 * @property {string} label - Tooltip line.
 */
export interface StackPart {
  value: number;
  colour: string;
  label: string;
}

/**
 * One stacked row.
 *
 * @property {string} label - Row label.
 * @property {StackPart[]} parts - Parts in order.
 * @property {string} [total] - Text after the bar.
 * @property {string} [sub] - Second label line.
 */
export interface StackRowInput {
  label: string;
  parts: StackPart[];
  total?: string;
  sub?: string;
}

/**
 * A reference line.
 *
 * @property {number} value - Line value.
 * @property {string} label - Line label.
 */
export interface StackRefInput {
  value: number;
  label: string;
}

/**
 * Stacked bar input.
 *
 * @property {StackRowInput[]} rows - Rows in order.
 * @property {number} [width] - Width in px.
 * @property {number} [labelWidth] - Label column width.
 * @property {number} [barH] - Bar height.
 * @property {number} [domainMax] - Fixed top of the axis.
 * @property {string} [format] - Tick format name.
 * @property {Record<string, string>} [tickNames] - Fixed tick labels by value.
 * @property {string} [ariaLabel] - Accessible name.
 * @property {StackRefInput[]} [refs] - Reference lines.
 */
export interface StackInput {
  rows: StackRowInput[];
  width?: number;
  labelWidth?: number;
  barH?: number;
  domainMax?: number;
  format?: string;
  tickNames?: Record<string, string>;
  ariaLabel?: string;
  refs?: StackRefInput[];
}

/**
 * Builds the stacked bar svg.
 *
 * @param {StackInput} input - Chart input.
 * @returns {SvgNode} Root svg.
 */
export function stackChart(input: StackInput): SvgNode {
  const {
    rows,
    width = 760,
    labelWidth: L = 150,
    barH = 22,
    domainMax,
    ariaLabel = 'stacked bars',
    refs = [],
  } = input;
  const tickFormat = formatOr(input.format, input.tickNames);
  const R = 96;
  const TOP = refs.length ? 22 : 12;
  const gap = 10;
  const sums = rows.map((r) =>
    r.parts.reduce((a, p) => a + Math.max(0, p.value), 0),
  );
  const max =
    domainMax || Math.max(...sums, ...refs.map((r) => r.value)) * 1.04;
  const x = linX([0, max], [L, width - R]);
  const H = TOP + rows.length * (barH + gap) + 24;
  const grid = x
    .ticks(5)
    .map((v) =>
      el('g', {}, [
        el('line', {
          class: 'grid',
          x1: x(v),
          x2: x(v),
          y1: TOP - 4,
          y2: H - 20,
        }),
        txt({ x: x(v), y: H - 6, 'text-anchor': 'middle' }, tickFormat(v)),
      ]),
    );
  const body = rows.map((r, i) => {
    const y = TOP + i * (barH + gap);
    let acc = 0;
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
    for (const p of r.parts) {
      const v = Math.max(0, p.value);
      const x0 = x(acc);
      acc += v;
      parts.push(
        styled(
          el('rect', {
            x: x0,
            y,
            width: Math.max(0, x(acc) - x0),
            height: barH,
            'data-tip': `${r.label}\n${p.label}`,
          }),
          { fill: paint(p.colour) },
        ),
      );
    }
    parts.push(
      txt({ x: x(acc) + 6, y: y + barH / 2 + 4, class: 'val' }, r.total ?? ''),
    );
    return el('g', {}, parts);
  });
  const lines = refs.map((rf) =>
    el('g', {}, [
      el('line', {
        class: 'mark',
        x1: x(rf.value),
        x2: x(rf.value),
        y1: TOP - 10,
        y2: H - 20,
      }),
      txt({ class: 'mark-label', x: x(rf.value) + 4, y: TOP - 12 }, rf.label),
    ]),
  );
  return root(width, H, ariaLabel, [...grid, ...body, ...lines]);
}
