/**
 * @fileoverview Map domain, decade ticks, beeswarm, tooltips and colour keys shared by the atlas charts.
 *
 * @module modules/labs-economy/domain/lib/chart
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { axisCoin, coins, labourDays } from './money';

/** Fixed price domain of the atlas in gp, half a copper to two million gp. */
export const MAP_DOMAIN: [number, number] = [0.005, 2e6];

/**
 * One decade tick of a log axis.
 *
 * @interface DecadeTick
 * @property {number} v - Tick value in gp.
 * @property {string} label - Coin label.
 * @property {number} days - Value in labourer's days.
 */
export interface DecadeTick {
  v: number;
  label: string;
  days: number;
}

/**
 * Item fields the tooltip reads.
 *
 * @interface TipItem
 * @property {string} name - Item name.
 * @property {number | null} price - Atlas price in gp.
 * @property {string} [sector] - Price sector, mundane when absent.
 * @property {number | null} [corpus] - Corpus price in gp.
 * @property {string} status - Price status.
 * @property {string} [trade] - Trade that makes it.
 * @property {string} [min_rung] - Lowest rung that makes it.
 */
export interface TipItem {
  name: string;
  price: number | null;
  sector?: string;
  corpus?: number | null;
  status: string;
  trade?: string;
  min_rung?: string;
}

/**
 * Lists the decade ticks inside a log domain.
 *
 * @function decades
 * @param {[number, number]} domain - Domain in gp.
 * @returns {DecadeTick[]} Ticks from the lowest power of ten up.
 */
export function decades(domain: [number, number]): DecadeTick[] {
  const out: DecadeTick[] = [];
  const lo = Math.ceil(Math.log10(domain[0]));
  const hi = Math.floor(Math.log10(domain[1]));
  for (let e = lo; e <= hi; e++) {
    const v = 10 ** e;
    out.push({ v, label: axisCoin(v), days: v / 0.2 });
  }
  return out;
}

/**
 * Labels a number of labourer's days as a fraction, whole days or years.
 *
 * @function daysLabel
 * @param {number} d - Days.
 * @returns {string} Label.
 */
export function daysLabel(d: number): string {
  if (d < 1) return `${+d.toFixed(2)} day`;
  if (d < 250) return `${Math.round(d)} days`;
  const y = d / 250;
  return y >= 100
    ? `${Math.round(y).toLocaleString('en-GB')} years`
    : `${+y.toFixed(1)} years`;
}

/**
 * Returns deterministic centre-out beeswarm y offsets that keep dots on one line apart.
 *
 * @function swarm
 * @param {number[]} xs - Dot x positions.
 * @param {number} radius - Clash radius.
 * @param {number} [maxRows=7] - Rows tried on each side of the line.
 * @returns {number[]} Y offsets in input order.
 */
export function swarm(
  xs: number[],
  radius: number,
  maxRows: number = 7,
): number[] {
  const placed: { x: number; y: number }[] = [];
  const order = xs.map((x, i) => ({ x, i })).sort((a, b) => a.x - b.x);
  const ys: number[] = new Array(xs.length).fill(0);
  const offsets = [0];
  for (let k = 1; k <= maxRows; k++) offsets.push(-k, k);
  for (const { x, i } of order) {
    const free = (o: number): boolean =>
      !placed.some(
        (p) =>
          Math.abs(p.x - x) < radius * 2 &&
          Math.abs(p.y - o * radius * 2) < radius * 2 - 0.01,
      );
    const chosen = offsets.find(free) ?? offsets[offsets.length - 1];
    ys[i] = chosen * radius * 2;
    placed.push({ x, y: ys[i] });
  }
  return ys;
}

/**
 * Builds the tooltip text of an item, one line per fact.
 *
 * @function tipFor
 * @param {TipItem} item - Item.
 * @returns {string} Lines joined by newlines.
 */
export function tipFor(item: TipItem): string {
  const sector = item.sector || 'mundane';
  const lines = [
    item.name,
    `${coins(item.price, sector)} · ${labourDays(item.price)}`,
  ];
  if (
    item.corpus !== null &&
    item.corpus !== undefined &&
    item.status !== 'anchor'
  ) {
    lines.push(`corpus ${coins(item.corpus, sector)} (${item.status})`);
  } else if (item.status === 'anchor') lines.push('kept as an anchor');
  if (item.trade)
    lines.push(
      `made by ${item.trade}${item.min_rung ? ', ' + item.min_rung.toLowerCase() + ' and up' : ''}`,
    );
  return lines.join('\n');
}

/** Display label of each price status. */
export const STATUS_LABEL: Record<string, string> = {
  kept: 'Kept',
  changed: 'Changed',
  new: 'New',
  anchor: 'Anchor',
  'no market': 'No market',
};
