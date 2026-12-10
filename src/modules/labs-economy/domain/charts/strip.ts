/**
 * @fileoverview Geometry of one price strip, a beeswarm of items on a log price axis.
 *
 * @module modules/labs-economy/domain/charts/strip
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { daysLabel, decades, MAP_DOMAIN, swarm, tipFor } from '../lib/chart';
import { paint } from '../lib/palette';
import { logX } from '../lib/scale';
import { el, root, styled, txt, type SvgNode } from './svgTree';

/**
 * One item on the strip.
 *
 * @property {string} name - Item name.
 * @property {number} price - Price in gp.
 * @property {string} [sector] - Price sector, mundane by default.
 * @property {string} [status] - Price status, new by default.
 * @property {string} [colour] - Atlas colour name, board by default.
 * @property {boolean} [ring] - Draw as a hollow ring.
 * @property {string} [tip] - Tooltip text, derived by default.
 */
export interface StripDot {
  name: string;
  price: number;
  sector?: string;
  status?: string;
  colour?: string;
  ring?: boolean;
  tip?: string;
}

/**
 * A labelled vertical mark.
 *
 * @property {number} gp - Mark value in gp.
 * @property {string} label - Mark label.
 */
export interface GpMark {
  gp: number;
  label: string;
}

/**
 * Strip input.
 *
 * @property {StripDot[]} items - Items to place.
 * @property {[number, number]} [domain] - Price domain in gp.
 * @property {number} [width] - Width in px.
 * @property {string} [label] - Row label.
 * @property {GpMark[]} [marks] - Vertical marks.
 * @property {number} [r] - Dot radius.
 * @property {boolean} [showDays] - Draw the labourer's days scale on top.
 */
export interface StripInput {
  items: StripDot[];
  domain?: [number, number];
  width?: number;
  label?: string;
  marks?: GpMark[];
  r?: number;
  showDays?: boolean;
}

/**
 * Builds the strip svg.
 *
 * @param {StripInput} input - Chart input.
 * @returns {SvgNode} Root svg.
 */
export function stripChart(input: StripInput): SvgNode {
  const {
    items,
    domain = MAP_DOMAIN,
    width = 1080,
    label = '',
    marks = [],
    r = 4,
    showDays = true,
  } = input;
  const L = label ? 120 : 12;
  const R = 14;
  const x = logX(domain, [L, width - R]);
  const pts = items.filter((i) => i.price > 0);
  const xs = pts.map((p) => x(p.price));
  const ys = swarm(xs, r + 0.5, 6);
  const ext = ys.length ? Math.max(...ys.map(Math.abs)) : 0;
  const top = showDays ? 22 : 8;
  const mid = top + ext + r + 6;
  const H = mid + ext + r + 30 + (marks.length ? 14 : 0);
  const ticks = decades(domain).map((t) =>
    el('g', {}, [
      el('line', {
        class: 'grid',
        x1: x(t.v),
        x2: x(t.v),
        y1: top - 4,
        y2: H - 26,
      }),
      ...(showDays
        ? [
            txt(
              { x: x(t.v), y: top - 8, 'text-anchor': 'middle' },
              daysLabel(t.days),
            ),
          ]
        : []),
      txt({ x: x(t.v), y: H - 12, 'text-anchor': 'middle' }, t.label),
    ]),
  );
  const head = label
    ? [
        txt(
          { x: L - 8, y: mid + 4, 'text-anchor': 'end', class: 'label' },
          label,
        ),
      ]
    : [];
  const axis = el('line', {
    class: 'axis-line',
    x1: L,
    x2: width - R,
    y1: mid,
    y2: mid,
  });
  const lines = marks.map((m) =>
    el('g', {}, [
      el('line', {
        class: 'mark',
        x1: x(m.gp),
        x2: x(m.gp),
        y1: top - 2,
        y2: H - 26,
      }),
      txt({ class: 'mark-label', x: x(m.gp) + 4, y: H - 28 }, m.label),
    ]),
  );
  const dots = pts.map((p, k) =>
    styled(
      el('circle', {
        cx: xs[k].toFixed(1),
        cy: (mid + ys[k]).toFixed(1),
        r,
        class: p.ring ? 'ring' : '',
        'data-tip':
          p.tip ||
          tipFor({
            ...p,
            sector: p.sector || 'mundane',
            status: p.status || 'new',
          }),
      }),
      { fill: paint(p.colour) },
    ),
  );
  return root(width, H, label || 'items on the price axis', [
    ...ticks,
    ...head,
    axis,
    ...lines,
    ...dots,
  ]);
}
