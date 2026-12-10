/**
 * @fileoverview Geometry of the log-log scatter with connected series and y = kx reference lines.
 *
 * @module modules/labs-economy/domain/charts/scatter
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { decades } from '../lib/chart';
import { formatOr } from '../lib/format';
import { paint } from '../lib/palette';
import { logX } from '../lib/scale';
import { el, root, styled, txt, type SvgNode } from './svgTree';

/**
 * One scatter point.
 *
 * @property {number} x - X value.
 * @property {number} y - Y value.
 * @property {string} [label] - Tooltip line.
 * @property {string} [tip] - Tooltip text.
 * @property {number} [r] - Radius.
 */
export interface ScatterPoint {
  x: number;
  y: number;
  label?: string;
  tip?: string;
  r?: number;
}

/**
 * One series.
 *
 * @property {string} name - Series name.
 * @property {string} colour - Atlas colour name.
 * @property {ScatterPoint[]} points - Points in order.
 * @property {boolean} [connect] - Join the points with a line.
 */
export interface ScatterSeries {
  name: string;
  colour: string;
  points: ScatterPoint[];
  connect?: boolean;
}

/**
 * Scatter input.
 *
 * @property {ScatterSeries[]} series - Series in order.
 * @property {number} [width] - Width in px.
 * @property {number} [height] - Height in px.
 * @property {string} xLabel - X axis title.
 * @property {string} yLabel - Y axis title.
 * @property {string} [xFormat] - X tick format name.
 * @property {string} [yFormat] - Y tick format name.
 * @property {{ k: number; label: string }[]} [refs] - Reference lines y = kx.
 * @property {boolean} [labelEnds] - Name each series at its last point.
 * @property {string} [ariaLabel] - Accessible name.
 * @property {[number, number]} [xDomain] - Fixed x domain.
 * @property {[number, number]} [yDomain] - Fixed y domain.
 */
export interface ScatterInput {
  series: ScatterSeries[];
  width?: number;
  height?: number;
  xLabel: string;
  yLabel: string;
  xFormat?: string;
  yFormat?: string;
  refs?: { k: number; label: string }[];
  labelEnds?: boolean;
  ariaLabel?: string;
  xDomain?: [number, number];
  yDomain?: [number, number];
}

/**
 * Builds the scatter svg.
 *
 * @param {ScatterInput} input - Chart input.
 * @returns {SvgNode} Root svg.
 */
export function scatterChart(input: ScatterInput): SvgNode {
  const {
    series,
    width = 760,
    height = 460,
    xLabel,
    yLabel,
    refs = [],
    labelEnds = true,
    ariaLabel = 'scatter',
  } = input;
  const xFmt = formatOr(input.xFormat);
  const yFmt = formatOr(input.yFormat);
  const L = 64;
  const R = labelEnds ? 120 : 18;
  const T = 16;
  const B = 44;
  const pts = series.flatMap((s) => s.points);
  const xd = input.xDomain ?? [
    Math.min(...pts.map((p) => p.x)) / 1.4,
    Math.max(...pts.map((p) => p.x)) * 1.4,
  ];
  const yd = input.yDomain ?? [
    Math.min(...pts.map((p) => p.y)) / 1.4,
    Math.max(...pts.map((p) => p.y)) * 1.4,
  ];
  const x = logX(xd, [L, width - R]);
  const y = logX(yd, [height - B, T]);
  const xt = decades(xd).length >= 2 ? decades(xd).map((t) => t.v) : x.ticks(4);
  const yt = decades(yd).length >= 2 ? decades(yd).map((t) => t.v) : y.ticks(4);
  const ends = series
    .filter((s) => s.points.length > 0)
    .map((s) => {
      const p = s.points[s.points.length - 1];
      return { name: s.name, colour: s.colour, x: x(p.x) + 6, y: y(p.y) + 4 };
    })
    .sort((a, b) => a.y - b.y);
  for (let k = 1; k < ends.length; k++)
    if (ends[k].y < ends[k - 1].y + 12) ends[k].y = ends[k - 1].y + 12;
  const midY = (T + height - B) / 2;
  const nodes: SvgNode[] = [
    ...xt.map((v) =>
      el('g', {}, [
        el('line', {
          class: 'grid',
          x1: x(v),
          x2: x(v),
          y1: T,
          y2: height - B,
        }),
        txt({ x: x(v), y: height - B + 16, 'text-anchor': 'middle' }, xFmt(v)),
      ]),
    ),
    ...yt.map((v) =>
      el('g', {}, [
        el('line', { class: 'grid', x1: L, x2: width - R, y1: y(v), y2: y(v) }),
        txt({ x: L - 6, y: y(v) + 4, 'text-anchor': 'end' }, yFmt(v)),
      ]),
    ),
    txt(
      {
        x: (L + width - R) / 2,
        y: height - 6,
        'text-anchor': 'middle',
        class: 'axis-title',
      },
      xLabel,
    ),
    txt(
      {
        x: 14,
        y: midY,
        'text-anchor': 'middle',
        class: 'axis-title',
        transform: `rotate(-90 14 ${midY})`,
      },
      yLabel,
    ),
  ];
  for (const rf of refs) {
    const xa = Math.max(xd[0], yd[0] / rf.k);
    const xb = Math.min(xd[1], yd[1] / rf.k);
    if (xa < xb) {
      const x2 = x(xb);
      const y2 = y(xb * rf.k);
      nodes.push(
        el('g', {}, [
          el('line', { class: 'mark', x1: x(xa), y1: y(xa * rf.k), x2, y2 }),
          txt(
            {
              class: 'mark-label',
              x: x2 - 4,
              y: y2 + 12,
              'text-anchor': 'end',
            },
            rf.label,
          ),
        ]),
      );
    }
  }
  for (const s of series) {
    const fill = paint(s.colour);
    const kids: SvgNode[] = [];
    if (s.connect && s.points.length > 1) {
      const line = s.points
        .map((p) => `${x(p.x).toFixed(1)},${y(p.y).toFixed(1)}`)
        .join(' ');
      kids.push(
        styled(
          el('polyline', { fill: 'none', 'stroke-width': '1.4', points: line }),
          { stroke: fill },
        ),
      );
    }
    for (const p of s.points) {
      kids.push(
        styled(
          el('circle', {
            cx: x(p.x).toFixed(1),
            cy: y(p.y).toFixed(1),
            r: p.r || 3.6,
            'data-tip': p.tip || `${s.name}\n${p.label || ''}`,
          }),
          { fill },
        ),
      );
    }
    nodes.push(el('g', { class: 'series' }, kids));
  }
  if (labelEnds)
    for (const e of ends)
      nodes.push(
        styled(txt({ x: e.x, y: e.y, class: 'end-label' }, e.name), {
          fill: paint(e.colour),
        }),
      );
  return root(width, height, ariaLabel, nodes);
}
