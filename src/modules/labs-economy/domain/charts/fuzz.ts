/**
 * @fileoverview Geometry of the fuzzy price svg and its legend keys.
 *
 * @module modules/labs-economy/domain/charts/fuzz
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { PINS, TAIL_X, middle } from '../lib/fuzz';
import { coins } from '../lib/money';
import { el, txt, type SvgNode } from './svgTree';

/**
 * Input of one fuzzy price.
 *
 * @property {number} lo - Band bottom in gp.
 * @property {number} hi - Band top in gp.
 * @property {number} [floor] - Build cost floor in gp, none when absent or 0.
 * @property {string} [sector] - Price sector, mundane by default.
 * @property {'inline' | 'full'} [size] - Render size, full by default.
 * @property {string} [name] - Item name for the accessible label.
 */
export interface FuzzInput {
  lo: number;
  hi: number;
  floor?: number;
  sector?: string;
  size?: 'inline' | 'full';
  name?: string;
}

/**
 * Legend key names of the fuzzy price.
 *
 * @typedef {'band' | 'tick' | 'pin' | 'forced' | 'tail' | 'floor'} FuzzMark
 */
export type FuzzMark = 'band' | 'tick' | 'pin' | 'forced' | 'tail' | 'floor';

/**
 * Builds a price label that follows the unit switch.
 *
 * @param {number} x - X position.
 * @param {number} y - Baseline.
 * @param {number} gp - Price in gp.
 * @param {string} sector - Price sector.
 * @param {string} cls - Class names after `m`.
 * @param {number} size - Font size.
 * @returns {SvgNode} Text node.
 */
function label(
  x: number,
  y: number,
  gp: number,
  sector: string,
  cls: string,
  size: number,
): SvgNode {
  return {
    ...txt(
      {
        class: `m ${cls}`,
        x: x.toFixed(1),
        y,
        'text-anchor': 'middle',
        'font-size': size,
      },
      coins(gp, sector),
    ),
    money: { gp, sector },
  };
}

/**
 * Formats the ratio of the band bottom to the floor.
 *
 * @param {number} gap - Ratio.
 * @returns {string} Ratio text.
 */
function gapText(gap: number): string {
  return gap >= 100
    ? Math.round(gap).toLocaleString('en')
    : gap.toFixed(gap >= 10 ? 0 : 1);
}

/**
 * Builds one fuzzy price on its own log scale.
 *
 * @param {FuzzInput} input - Band, floor, sector, size and name.
 * @returns {SvgNode} Root svg.
 */
export function fuzzSvg(input: FuzzInput): SvgNode {
  const { lo, hi, floor, sector = 'mundane', size = 'full', name = '' } = input;
  const full = size === 'full';
  const [W, H, PAD, y] = full ? [720, 96, 30, 38] : [120, 14, 3, 7];
  const a0 = Math.min(lo / TAIL_X, floor ? floor / 1.6 : Infinity);
  const la = Math.log(a0);
  const lb = Math.log(hi * TAIL_X);
  const s = (x: number): number =>
    PAD + ((Math.log(Math.max(x, a0)) - la) / (lb - la)) * (W - 2 * PAD);
  const mid = middle(lo, hi);
  const [bh, th] = full ? [14, 6] : [8, 4];
  const [tl, tr, L, R] = [s(lo / TAIL_X), s(hi * TAIL_X), s(lo), s(hi)];
  const w1 = (L - tl) / 3;
  const w2 = (tr - R) / 3;
  const nodes: SvgNode[] = [
    el('line', { x1: PAD, x2: W - PAD, y1: y, y2: y, class: 'fz-axis' }),
  ];
  [0.3, 0.18, 0.08].forEach((op, i) => {
    nodes.push(
      el('rect', {
        x: (L - w1 * (i + 1)).toFixed(1),
        y: y - th / 2,
        width: w1.toFixed(1),
        height: th,
        class: 'fz-tail',
        opacity: op,
      }),
    );
    nodes.push(
      el('rect', {
        x: (R + w2 * i).toFixed(1),
        y: y - th / 2,
        width: w2.toFixed(1),
        height: th,
        class: 'fz-tail',
        opacity: op,
      }),
    );
  });
  nodes.push(
    el('rect', {
      x: L.toFixed(1),
      y: y - bh / 2,
      width: Math.max(R - L, 2).toFixed(1),
      height: bh,
      rx: bh / 2,
      class: 'fz-band',
    }),
  );
  if (full) {
    const [l0, l1] = [Math.log(lo), Math.log(hi)];
    const midX = s(Math.sqrt(lo * hi));
    let last = -Infinity;
    for (const d of PINS) {
      const x = s(Math.exp(l0 + (0.5 + d / 100) * (l1 - l0)));
      nodes.push(
        el('circle', {
          cx: x.toFixed(1),
          cy: y,
          r: '4',
          class: `fz-pin${d < -15 ? ' fz-forced' : ''}`,
        }),
      );
      if (x - last >= 22 && Math.abs(x - midX) >= 12) {
        nodes.push(
          txt(
            {
              x: x.toFixed(1),
              y: y - 12,
              'text-anchor': 'middle',
              'font-size': '10',
              class: 'fz-muted',
            },
            d > 0 ? '+' + d : '−' + -d,
          ),
        );
        last = x;
      }
    }
  }
  const tk = full ? 16 : 7;
  nodes.push(
    el('line', {
      x1: s(mid).toFixed(1),
      x2: s(mid).toFixed(1),
      y1: y - tk,
      y2: y + tk,
      class: 'fz-tick',
    }),
  );
  if (floor) {
    const fx = s(floor);
    nodes.push(
      el('rect', {
        x: (fx - (full ? 2 : 1)).toFixed(1),
        y: y - (full ? 12 : 7),
        width: full ? 4 : 2,
        height: full ? 24 : 14,
        class: 'fz-floor',
      }),
    );
    if (full) {
      nodes.push(label(fx, y + 28, floor, sector, 'fz-floor-t', 11));
      const gap = lo / floor;
      if (gap >= 2 && L - fx > 90) {
        nodes.push(
          txt(
            {
              x: ((fx + L) / 2).toFixed(1),
              y: y - 6,
              'text-anchor': 'middle',
              'font-size': '11',
              class: 'fz-floor-t',
            },
            `band starts ×${gapText(gap)} the floor`,
          ),
        );
      }
    }
  }
  if (full) {
    nodes.push(label(L, y + 28, lo, sector, 'fz-muted', 12));
    nodes.push(label(R, y + 28, hi, sector, 'fz-muted', 12));
    nodes.push(
      label(s(mid), y + 28 + (R - L < 120 ? 13 : 0), mid, sector, 'fz-ink', 12),
    );
  }
  const aria = `${name} usual price ${coins(lo, sector)} to ${coins(hi, sector)}`;
  return el(
    'svg',
    {
      class: `fuzz-svg fuzz-${size}`,
      viewBox: `0 0 ${W} ${H}`,
      width: W,
      height: H,
      role: 'img',
      'aria-label': aria,
    },
    nodes,
  );
}

/** Small svg of each legend key, as the artifact draws them. */
const KEYS: Record<FuzzMark, SvgNode> = {
  band: el('svg', { width: '28', height: '10' }, [
    el('rect', {
      x: '0',
      y: '2',
      width: '28',
      height: '6',
      rx: '3',
      class: 'fz-band',
    }),
  ]),
  tick: el('svg', { width: '28', height: '10' }, [
    el('line', { x1: '14', y1: '0', x2: '14', y2: '10', class: 'fz-tick' }),
  ]),
  pin: el('svg', { width: '28', height: '12' }, [
    el('circle', { cx: '14', cy: '6', r: '4', class: 'fz-pin' }),
  ]),
  forced: el('svg', { width: '28', height: '12' }, [
    el('circle', { cx: '14', cy: '6', r: '4', class: 'fz-pin fz-forced' }),
  ]),
  tail: el('svg', { width: '28', height: '10' }, [
    el('rect', {
      x: '0',
      y: '3',
      width: '28',
      height: '4',
      class: 'fz-tail',
      opacity: '.25',
    }),
  ]),
  floor: el('svg', { width: '28', height: '10' }, [
    el('rect', {
      x: '12',
      y: '0',
      width: '4',
      height: '10',
      class: 'fz-floor',
    }),
  ]),
};

/**
 * Returns the small svg of one legend key.
 *
 * @param {FuzzMark} mark - Key name.
 * @returns {SvgNode} Root svg.
 */
export function fuzzKey(mark: FuzzMark): SvgNode {
  return KEYS[mark];
}
