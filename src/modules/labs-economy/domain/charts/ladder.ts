/**
 * @fileoverview Geometry of the line chart across ordered categories on a log or linear y axis.
 *
 * @module modules/labs-economy/domain/charts/ladder
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { decades } from '../lib/chart';
import { formatOr } from '../lib/format';
import { paint } from '../lib/palette';
import { linX, logX } from '../lib/scale';
import { el, root, styled, txt, type SvgNode } from './svgTree';

/**
 * One line.
 *
 * @property {string} name - Line name.
 * @property {string} colour - Atlas colour name.
 * @property {(number | null)[]} values - One value per category, null for none.
 * @property {boolean} [dashed] - Dashed stroke.
 */
export interface LadderLineInput {
  name: string;
  colour: string;
  values: (number | null)[];
  dashed?: boolean;
}

/**
 * A shaded band over a category range.
 *
 * @property {number} from - First category index.
 * @property {number} to - Last category index.
 * @property {string} label - Band label.
 */
export interface LadderBandInput {
  from: number;
  to: number;
  label: string;
}

/**
 * Ladder input.
 *
 * @property {string[]} categories - Category names in order.
 * @property {LadderLineInput[]} lines - Lines.
 * @property {number} [width] - Width in px.
 * @property {number} [height] - Height in px.
 * @property {boolean} [log] - Log y axis.
 * @property {number} [yMin] - Linear axis bottom.
 * @property {string} [format] - Y format name.
 * @property {string} [yLabel] - Y axis title.
 * @property {string} [xLabel] - X axis title.
 * @property {string} [ariaLabel] - Accessible name.
 * @property {LadderBandInput[]} [bands] - Shaded bands.
 */
export interface LadderInput {
  categories: string[];
  lines: LadderLineInput[];
  width?: number;
  height?: number;
  log?: boolean;
  yMin?: number;
  format?: string;
  yLabel?: string;
  xLabel?: string;
  ariaLabel?: string;
  bands?: LadderBandInput[];
}

/**
 * Builds the ladder svg.
 *
 * @param {LadderInput} input - Chart input.
 * @returns {SvgNode} Root svg.
 */
export function ladderChart(input: LadderInput): SvgNode {
  const {
    categories,
    lines,
    width = 760,
    height = 380,
    log = true,
    yMin,
    yLabel = '',
    xLabel = '',
    ariaLabel = 'line chart',
    bands = [],
  } = input;
  const yFmt = formatOr(input.format);
  const L = 70;
  const R = 130;
  const T = 18;
  const B = 40;
  const ok = (v: number | null): v is number => v !== null && v > 0;
  const vals = lines.flatMap((l) => l.values).filter(ok);
  const yd: [number, number] = log
    ? [Math.min(...vals) / 1.5, Math.max(...vals) * 1.5]
    : [yMin ?? 0, Math.max(...vals) * 1.04];
  const y = log ? logX(yd, [height - B, T]) : linX(yd, [height - B, T]);
  const step = (width - L - R) / Math.max(1, categories.length - 1);
  const cx = (i: number): number => L + i * step;
  const yt = log ? decades(yd).map((t) => t.v) : y.ticks(5);
  const ends = lines
    .map((l) => {
      let i = l.values.length - 1;
      while (i >= 0 && !ok(l.values[i])) i--;
      return i < 0
        ? null
        : {
            name: l.name,
            colour: l.colour,
            x: cx(i) + 8,
            y: y(l.values[i] as number) + 4,
          };
    })
    .filter((e) => e !== null)
    .sort((a, b) => a.y - b.y);
  for (let k = 1; k < ends.length; k++)
    if (ends[k].y < ends[k - 1].y + 13) ends[k].y = ends[k - 1].y + 13;
  const midY = (T + height - B) / 2;
  const nodes: SvgNode[] = [
    ...bands.map((b) =>
      el('g', {}, [
        el('rect', {
          class: 'band',
          x: cx(b.from) - step / 2,
          y: T,
          width: (b.to - b.from + 1) * step,
          height: height - T - B,
        }),
        txt(
          { x: cx(b.from) - step / 2 + 4, y: T + 12, class: 'band-label' },
          b.label,
        ),
      ]),
    ),
    ...yt.map((v) =>
      el('g', {}, [
        el('line', { class: 'grid', x1: L, x2: width - R, y1: y(v), y2: y(v) }),
        txt({ x: L - 6, y: y(v) + 4, 'text-anchor': 'end' }, yFmt(v)),
      ]),
    ),
    ...categories.map((c, i) =>
      txt(
        { x: cx(i), y: height - B + 18, 'text-anchor': 'middle', class: 'cat' },
        c,
      ),
    ),
  ];
  if (yLabel)
    nodes.push(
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
    );
  if (xLabel)
    nodes.push(
      txt(
        {
          x: (L + width - R) / 2,
          y: height - 4,
          'text-anchor': 'middle',
          class: 'axis-title',
        },
        xLabel,
      ),
    );
  for (const l of lines) {
    const fill = paint(l.colour);
    const pts = l.values.flatMap((v, i) =>
      ok(v) ? [`${cx(i).toFixed(1)},${y(v).toFixed(1)}`] : [],
    );
    const attrs = {
      fill: 'none',
      'stroke-width': '1.8',
      ...(l.dashed ? { 'stroke-dasharray': '5 4' } : {}),
      points: pts.join(' '),
    };
    const dots = l.values.flatMap((v, i) =>
      ok(v)
        ? [
            styled(
              el('circle', {
                cx: cx(i),
                cy: y(v),
                r: '3.4',
                'data-tip': `${l.name}, ${categories[i]}\n${yFmt(v)}`,
              }),
              { fill },
            ),
          ]
        : [],
    );
    nodes.push(
      el('g', {}, [styled(el('polyline', attrs), { stroke: fill }), ...dots]),
    );
  }
  for (const e of ends)
    nodes.push(
      styled(txt({ x: e.x, y: e.y, class: 'end' }, e.name), {
        fill: paint(e.colour),
      }),
    );
  return root(width, height, ariaLabel, nodes);
}
