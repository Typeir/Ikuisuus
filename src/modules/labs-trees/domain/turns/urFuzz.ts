/**
 * @fileoverview Band a worked spell's Ur moves in across builds, and the drawing of that band.
 *
 * @module modules/labs-trees/domain/turns/urFuzz
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-20
 */

import {
  el,
  txt,
  type SvgNode,
} from '@/modules/labs-economy/domain/charts/svgTree';
import type { Build } from './build';
import type { Fight } from './turn';
import { urSpells, type UrKnobs } from './ur';

/**
 * Total of one spell on one build.
 *
 * @interface UrPin
 * @property {string} build - Build name.
 * @property {number} total - Ur and approximate Ur of the cast.
 */
export interface UrPin {
  build: string;
  total: number;
}

/**
 * Band of one worked spell across builds.
 *
 * @interface UrBand
 * @property {string} name - Spell name.
 * @property {number} at - Total on the floor build, the printed number.
 * @property {number} lo - Lowest total.
 * @property {number} hi - Highest total.
 * @property {number} yard - Raw output of its tier.
 * @property {number} fuzz - Share of the printed total that is approximate Ur.
 * @property {boolean} flagged - Whether any of the printed total is approximate Ur.
 * @property {UrPin[]} by - Total on each build.
 */
export interface UrBand {
  name: string;
  at: number;
  lo: number;
  hi: number;
  yard: number;
  fuzz: number;
  flagged: boolean;
  by: UrPin[];
}

/**
 * Returns the band of each worked spell across builds.
 *
 * @function urBands
 * @param {Build} floor - Build the printed number is read on.
 * @param {readonly Build[]} builds - Builds the band spans.
 * @param {Fight} f - Conditions.
 * @param {UrKnobs} k - Knobs.
 * @returns {UrBand[]} One band per spell.
 */
export function urBands(
  floor: Build,
  builds: readonly Build[],
  f: Fight,
  k: UrKnobs,
): UrBand[] {
  const runs = builds.map((b) => ({ build: b.name, rows: urSpells(b, f, k) }));
  return urSpells(floor, f, k).map((r, i) => {
    const at = r.cast + r.rider;
    const by = runs.map((run) => ({
      build: run.build,
      total: run.rows[i].cast + run.rows[i].rider,
    }));
    const totals = [at, ...by.map((p) => p.total)];
    return {
      name: r.name,
      at,
      lo: Math.min(...totals),
      hi: Math.max(...totals),
      yard: r.yard,
      fuzz: r.fuzz,
      flagged: r.fuzz > 0,
      by,
    };
  });
}

/**
 * Draws one band on a linear scale, with a pin a build and a tick at the printed number.
 *
 * @function urBandSvg
 * @param {UrBand} band - Band.
 * @returns {SvgNode} Root svg.
 */
export function urBandSvg(band: UrBand): SvgNode {
  const [W, H, PAD, y] = [420, 78, 34, 26];
  const span = Math.max(band.hi - band.lo, 1);
  const a = band.lo - span * 0.15;
  const b = band.hi + span * 0.15;
  const s = (x: number): number => PAD + ((x - a) / (b - a)) * (W - 2 * PAD);
  const [L, R, T] = [s(band.lo), s(band.hi), s(band.at)];
  const label = (x: number, value: number, cls: string, drop: number) =>
    txt(
      {
        x: x.toFixed(1),
        y: y + 28 + drop,
        'text-anchor': 'middle',
        'font-size': 12,
        class: `m ${cls}`,
      },
      value.toFixed(1),
    );
  const near = Math.min(T - L, R - T) < 34;
  return el(
    'svg',
    {
      class: 'fuzz-svg fuzz-full',
      viewBox: `0 0 ${W} ${H}`,
      width: W,
      height: H,
      role: 'img',
      'aria-label': `${band.name} total ${band.lo.toFixed(1)} to ${band.hi.toFixed(1)} Ur`,
    },
    [
      el('line', { x1: PAD, x2: W - PAD, y1: y, y2: y, class: 'fz-axis' }),
      el('rect', {
        x: L.toFixed(1),
        y: y - 7,
        width: Math.max(R - L, 2).toFixed(1),
        height: 14,
        class: 'fz-band',
      }),
      ...band.by.map((p) =>
        el('circle', {
          cx: s(p.total).toFixed(1),
          cy: y,
          r: '4',
          class: 'fz-pin',
        }),
      ),
      el('line', {
        x1: T.toFixed(1),
        x2: T.toFixed(1),
        y1: y - 16,
        y2: y + 16,
        class: 'fz-tick',
      }),
      label(L, band.lo, 'fz-muted', 0),
      label(R, band.hi, 'fz-muted', 0),
      label(T, band.at, 'fz-ink', near ? 13 : 0),
    ],
  );
}
