/**
 * @fileoverview Geometry of the three one-off figures, the four rulers, the notch rows and the creature swarm.
 *
 * @module modules/labs-economy/domain/charts/figures
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { swarm } from '../lib/chart';
import { paint } from '../lib/palette';
import { linX, logX } from '../lib/scale';
import { el, root, styled, txt, type SvgNode } from './svgTree';

/**
 * One ruler, a name and one label per tick.
 *
 * @property {string} name - Ruler name.
 * @property {string[]} labels - Labels in tick order.
 */
export interface RulerInput {
  name: string;
  labels: string[];
}

/**
 * One rung of the notch figure.
 *
 * @property {string} rung - Rung name.
 * @property {string} detail - Die and Deflect line.
 * @property {number} notches - Filled notches out of five.
 * @property {string} caption - Socket line.
 */
export interface NotchRungInput {
  rung: string;
  detail: string;
  notches: number;
  caption: string;
}

/**
 * A grade band of the swarm.
 *
 * @property {number} from - First Lethality.
 * @property {number} to - Band end.
 * @property {string} grade - Grade name.
 * @property {string} colour - Atlas colour name.
 */
export interface GradeBandInput {
  from: number;
  to: number;
  grade: string;
  colour: string;
}

/**
 * One creature dot.
 *
 * @property {number} lethality - Lethality.
 * @property {string} colour - Atlas colour name.
 * @property {string} tip - Tooltip text.
 */
export interface CreatureInput {
  lethality: number;
  colour: string;
  tip: string;
}

/**
 * Builds the four rulers on one log axis.
 *
 * @param {number[]} ticks - Tick values in gp.
 * @param {RulerInput[]} rulers - Rulers in order.
 * @param {string} label - Accessible name.
 * @returns {SvgNode} Root svg.
 */
export function rulersFigure(
  ticks: number[],
  rulers: RulerInput[],
  label: string,
): SvgNode {
  const W = 1000;
  const L = 150;
  const R = 30;
  const RH = 52;
  const x = logX([0.005, 20], [L, W - R]);
  const marks = ticks.map((gp) =>
    el('line', {
      class: 'mark',
      x1: x(gp),
      x2: x(gp),
      y1: '10',
      y2: rulers.length * RH + 6,
    }),
  );
  const rows = rulers.map((r, i) =>
    el('g', {}, [
      txt(
        { x: L - 12, y: i * RH + 34, 'text-anchor': 'end', class: 'label' },
        r.name,
      ),
      el('line', {
        x1: L,
        x2: W - R,
        y1: i * RH + 30,
        y2: i * RH + 30,
        class: 'ruler',
      }),
      ...ticks.map((gp, k) =>
        el('g', {}, [
          el('circle', { cx: x(gp), cy: i * RH + 30, r: '4.5', class: 'tick' }),
          txt(
            { x: x(gp), y: i * RH + 20, 'text-anchor': 'middle', class: 'tl' },
            r.labels[k],
          ),
        ]),
      ),
    ]),
  );
  return root(W, rulers.length * RH + 30, label, [...marks, ...rows]);
}

/**
 * Builds the notch rows, five sockets per rung.
 *
 * @param {NotchRungInput[]} rungs - Rungs in order.
 * @param {string} label - Accessible name.
 * @returns {SvgNode} Root svg.
 */
export function notchesFigure(rungs: NotchRungInput[], label: string): SvgNode {
  const groups = rungs.map((r, i) =>
    el('g', { transform: `translate(${30 + i * 155}, 10)` }, [
      txt({ x: '0', y: '14', class: 'label' }, r.rung),
      txt({ x: '0', y: '30', class: 'sub' }, r.detail),
      ...Array.from({ length: 5 }, (_, k) =>
        el('circle', {
          cx: 8 + k * 22,
          cy: '62',
          r: '8',
          class: k < r.notches ? 'notch on' : 'notch',
        }),
      ),
      txt({ x: '0', y: '96', class: 'sub' }, r.caption),
    ]),
  );
  return root(960, 120, label, groups);
}

/**
 * Builds the creature swarm over grade bands on a Lethality axis.
 *
 * @param {GradeBandInput[]} bands - Bands in order.
 * @param {CreatureInput[]} creatures - Creatures sorted by Lethality.
 * @param {string} label - Accessible name.
 * @param {string} axisLabel - Axis title.
 * @returns {SvgNode} Root svg.
 */
export function swarmFigure(
  bands: GradeBandInput[],
  creatures: CreatureInput[],
  label: string,
  axisLabel: string,
): SvgNode {
  const CW = 960;
  const cx = linX([0, 36], [30, CW - 20]);
  const cys = swarm(
    creatures.map((c) => cx(c.lethality)),
    5.2,
    9,
  );
  const ext = cys.length ? Math.max(...cys.map(Math.abs)) : 0;
  const CH = 2 * ext + 90;
  const mid = ext + 40;
  const nodes: SvgNode[] = [
    ...bands.map((b) =>
      el('g', {}, [
        styled(
          el('rect', {
            x: cx(b.from),
            y: '10',
            width: cx(b.to) - cx(b.from),
            height: CH - 40,
            class: 'lband',
          }),
          { fill: paint(b.colour) },
        ),
        txt({ x: cx(b.from) + 3, y: '22', class: 'lband-label' }, b.grade),
      ]),
    ),
    ...[0, 5, 10, 15, 20, 25, 30, 35].map((v) =>
      txt({ x: cx(v), y: CH - 12, 'text-anchor': 'middle' }, String(v)),
    ),
    txt({ x: CW / 2, y: CH, 'text-anchor': 'middle', class: 'sub' }, axisLabel),
    ...creatures.map((c, k) =>
      styled(
        el('circle', {
          cx: cx(c.lethality).toFixed(1),
          cy: (mid + cys[k]).toFixed(1),
          r: '4.6',
          'data-tip': c.tip,
        }),
        { fill: paint(c.colour) },
      ),
    ),
  ];
  return root(CW, CH, label, nodes);
}
