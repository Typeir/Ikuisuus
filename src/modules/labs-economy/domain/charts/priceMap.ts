/**
 * @fileoverview Geometry of the counting board, one counter per priced item.
 *
 * @module modules/labs-economy/domain/charts/priceMap
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { daysLabel, decades, MAP_DOMAIN, swarm, tipFor } from '../lib/chart';
import { logX } from '../lib/scale';
import type { GpMark } from './strip';
import { el, txt, type SvgNode } from './svgTree';

/**
 * One counter on the board.
 *
 * @property {string} name - Item name.
 * @property {number} price - Price in gp.
 * @property {string} row - Board row.
 * @property {string} [sector] - Price sector, mundane by default.
 * @property {string} status - Price status.
 * @property {number} [corpus] - Corpus price in gp.
 * @property {string} [trade] - Trade that makes it.
 * @property {string} [rung] - Lowest rung that makes it.
 */
export interface MapCounter {
  name: string;
  price: number;
  row: string;
  sector?: string;
  status: string;
  corpus?: number;
  trade?: string;
  rung?: string;
}

/**
 * Price map input.
 *
 * @property {MapCounter[]} items - Counters.
 * @property {string[]} rows - Row names in order.
 * @property {GpMark[]} [marks] - Vertical marks.
 * @property {number} [width] - Width in px.
 */
export interface PriceMapInput {
  items: MapCounter[];
  rows: string[];
  marks?: GpMark[];
  width?: number;
}

/** Copper, silver and gold bands along the top of the board. */
const COIN_BANDS = [
  { name: 'copper', a: MAP_DOMAIN[0], b: 0.1, cls: 'cb-c' },
  { name: 'silver', a: 0.1, b: 1, cls: 'cb-s' },
  { name: 'gold', a: 1, b: MAP_DOMAIN[1], cls: 'cb-g' },
];

/**
 * Builds the price map svg.
 *
 * @param {PriceMapInput} input - Chart input.
 * @returns {SvgNode} Root svg.
 */
export function priceMapChart(input: PriceMapInput): SvgNode {
  const { items, rows, marks = [], width = 1080 } = input;
  const L = 150;
  const R = 14;
  const TOP = 54;
  const BOTTOM = 34;
  const r = 3.2;
  const x = logX(MAP_DOMAIN, [L, width - R]);
  const plotted = items.filter((i) => i.price > 0);
  let yCursor = TOP;
  const laid = rows
    .map((row) => {
      const its = plotted
        .filter((i) => i.row === row)
        .sort((a, b) => a.price - b.price);
      const xs = its.map((i) => x(i.price));
      const ys = swarm(xs, r + 0.4, 8);
      const ext = ys.length ? Math.max(...ys.map(Math.abs)) : 0;
      return { row, its, xs, ys, h: Math.max(28, ext * 2 + r * 2 + 10) };
    })
    .filter((d) => d.its.length)
    .map((d, idx) => {
      const y0 = yCursor;
      yCursor += d.h;
      return { ...d, y0, mid: y0 + d.h / 2, idx };
    });
  const H = yCursor + BOTTOM;
  const cells: { e: number; x0: number; x1: number }[] = [];
  for (
    let e = Math.floor(Math.log10(MAP_DOMAIN[0]));
    e < Math.ceil(Math.log10(MAP_DOMAIN[1]));
    e++
  ) {
    cells.push({
      e,
      x0: x(Math.max(10 ** e, MAP_DOMAIN[0])),
      x1: x(Math.min(10 ** (e + 1), MAP_DOMAIN[1])),
    });
  }
  const nodes: SvgNode[] = [
    ...COIN_BANDS.map((c) =>
      el('g', {}, [
        el('rect', {
          class: c.cls,
          x: x(c.a),
          y: 4,
          width: x(c.b) - x(c.a),
          height: 14,
        }),
        txt(
          {
            x: (x(c.a) + x(c.b)) / 2,
            y: 14.5,
            'text-anchor': 'middle',
            class: 'cb-label',
          },
          c.name,
        ),
      ]),
    ),
    ...laid.flatMap((d) =>
      cells
        .filter((c) => (c.e + d.idx) % 2 === 0)
        .map((c) =>
          el('rect', {
            class: 'cheq',
            x: c.x0,
            y: d.y0,
            width: c.x1 - c.x0,
            height: d.h,
          }),
        ),
    ),
    ...decades(MAP_DOMAIN).map((t) =>
      el('g', {}, [
        el('line', {
          class: 'grid',
          x1: x(t.v),
          x2: x(t.v),
          y1: TOP - 6,
          y2: H - BOTTOM,
        }),
        txt(
          {
            x: x(t.v),
            y: TOP - 10,
            'text-anchor': 'middle',
            class: 'tick-days',
          },
          daysLabel(t.days),
        ),
        txt(
          {
            x: x(t.v),
            y: H - BOTTOM + 16,
            'text-anchor': 'middle',
            class: 'tick-coin',
          },
          t.label,
        ),
      ]),
    ),
    txt(
      { x: L - 8, y: TOP - 10, 'text-anchor': 'end', class: 'axis-name' },
      "labourer's days",
    ),
    txt(
      {
        x: L - 8,
        y: H - BOTTOM + 16,
        'text-anchor': 'end',
        class: 'axis-name',
      },
      'coins',
    ),
    ...laid.map((d) =>
      el('g', {}, [
        txt(
          { x: L - 10, y: d.mid + 4, 'text-anchor': 'end', class: 'row-label' },
          d.row,
        ),
        el('line', {
          class: 'row-rule',
          x1: L,
          x2: width - R,
          y1: d.y0 + d.h,
          y2: d.y0 + d.h,
        }),
        ...d.its.map((it, k) => {
          const sector = it.sector ?? 'mundane';
          return el('circle', {
            class: `dot st-${it.status.replace(' ', '-')} sec-${sector}`,
            cx: d.xs[k].toFixed(1),
            cy: (d.mid + d.ys[k]).toFixed(1),
            r,
            'data-tip': tipFor({
              name: it.name,
              price: it.price,
              sector,
              status: it.status,
              corpus: it.corpus,
              trade: it.trade,
              min_rung: it.rung,
            }),
          });
        }),
      ]),
    ),
    ...marks.map((m, k) =>
      el('g', {}, [
        el('line', {
          class: 'mark',
          x1: x(m.gp),
          x2: x(m.gp),
          y1: TOP - 4,
          y2: H - BOTTOM + 2,
        }),
        txt(
          {
            class: 'mark-label',
            x: x(m.gp) + 4,
            y: H - BOTTOM - 6 - (k % 2) * 12,
          },
          m.label,
        ),
      ]),
    ),
  ];
  const label = `Price map: ${plotted.length} items on a log axis from half a copper to two million gold`;
  return el(
    'svg',
    {
      class: 'pricemap',
      id: 'pricemap',
      'data-colour': 'status',
      viewBox: `0 0 ${width} ${H}`,
      width,
      role: 'img',
      'aria-label': label,
    },
    nodes,
  );
}
