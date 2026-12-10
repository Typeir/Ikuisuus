/**
 * @fileoverview Damage per cast, the damage fit, tiers and casts of the labs spell-tier screen.
 *
 * @module modules/labs-trees/domain/spells/model
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type { Spell, SpellEv } from '../types';

/**
 * Spell placement mode.
 *
 * @typedef {'read' | 'today' | 'drop'} SpellPlace
 */
export type SpellPlace = 'read' | 'today' | 'drop';

/**
 * Row filter of the spell table.
 *
 * @typedef {string} SpellShow
 */
export type SpellShow =
  'all' | 'moved' | 'big' | 'capped' | 'dropped' | 'side' | 'high' | 'lists';

/**
 * Sort order of the spell table.
 *
 * @typedef {string} SpellSort
 */
export type SpellSort = 'level' | 'tier' | 'move' | 'casts' | 'ratio';

/**
 * Knobs and filters of the spell-tier screen.
 *
 * @interface SpellKnobs
 * @property {boolean} side - True when the side-effect cast change applies.
 * @property {SpellPlace} place - Placement mode.
 * @property {number} base - Base casts.
 * @property {string} list - List filter, empty for every list.
 * @property {string} role - Role filter, empty for every role.
 * @property {string} tag - Migration tag filter, empty for none.
 * @property {string} q - Name search.
 * @property {SpellShow} show - Row filter.
 * @property {SpellSort} sort - Sort order.
 * @property {number} acc - Accuracy in percent.
 * @property {number} upt - Uptime in rounds.
 * @property {number} swings - Swings a round.
 */
export interface SpellKnobs {
  side: boolean;
  place: SpellPlace;
  base: number;
  list: string;
  role: string;
  tag: string;
  q: string;
  show: SpellShow;
  sort: SpellSort;
  acc: number;
  upt: number;
  swings: number;
}

/**
 * Damage fit of log damage per cast against the anchor level.
 *
 * @interface DamageFit
 * @property {Record<'instant' | 'sustained', number>} a - Intercept per spell kind.
 * @property {number} b - Shared slope per character level.
 * @property {number} n - Spells in the fit.
 * @property {number} spread - Median distance from the line in levels.
 */
export interface DamageFit {
  a: Record<SpellEv['kind'], number>;
  b: number;
  n: number;
  spread: number;
}

/**
 * Derived numbers of one spell row.
 *
 * @interface SpellRow
 * @property {Spell} spell - Spell.
 * @property {number | null} today - Anchor level, or null.
 * @property {number | null} todayT - Anchor tier, or null.
 * @property {number} read - Read level.
 * @property {number} readT - Read tier.
 * @property {number} placedT - Placed tier.
 * @property {number} casts - Casts, rounded and clamped.
 * @property {boolean} capped - True when the casts hit a limit.
 * @property {boolean} dropped - True when the spell dropped a tier.
 * @property {number | null} delta - Read minus anchor, or null.
 * @property {boolean} big - True when the move is two levels or more.
 * @property {number} ev - Damage per cast.
 * @property {number | null} ratio - Damage against the fit at its level, or null.
 */
export interface SpellRow {
  spell: Spell;
  today: number | null;
  todayT: number | null;
  read: number;
  readT: number;
  placedT: number;
  casts: number;
  capped: boolean;
  dropped: boolean;
  delta: number | null;
  big: boolean;
  ev: number;
  ratio: number | null;
}

/**
 * Knob values the page starts with.
 *
 * @constant DEFAULT_KNOBS
 * @type {Readonly<SpellKnobs>}
 */
export const DEFAULT_KNOBS: Readonly<SpellKnobs> = {
  side: true,
  place: 'read',
  base: 3,
  list: '',
  role: '',
  tag: '',
  q: '',
  show: 'all',
  sort: 'level',
  acc: 65,
  upt: 3,
  swings: 2,
};

/**
 * Cast growth per character level, hard-coded in the artifact.
 *
 * @constant PER_CHAR_LEVEL
 * @type {number}
 */
export const PER_CHAR_LEVEL = 1.16;

/**
 * Returns the chance a damage roll lands.
 *
 * @function hitF
 * @param {string | undefined} def - Defence, `none` for an automatic hit.
 * @param {boolean | undefined} half - True when a save halves the damage.
 * @param {number} acc - Accuracy in percent.
 * @returns {number} Chance from 0 to 1.
 */
export function hitF(
  def: string | undefined,
  half: boolean | undefined,
  acc: number,
): number {
  const a = acc / 100;
  return def === 'none' ? 1 : half ? a + (1 - a) / 2 : a;
}

/**
 * Returns the expected damage per cast of a spell.
 *
 * @function evOf
 * @param {Spell} s - Spell.
 * @param {SpellKnobs} st - Knobs.
 * @returns {number} Damage per cast, 0 without damage inputs.
 */
export function evOf(s: Spell, st: SpellKnobs): number {
  const e = s.ev;
  if (!e) return 0;
  if (e.kind === 'instant') return e.fd * e.ft * hitF(e.fdef, e.fhalf, st.acc);
  const U = Math.min(e.dur, st.upt);
  let v = e.rider * st.swings * (st.acc / 100) * U;
  if (e.fd)
    v +=
      e.fd * e.ft * hitF(e.fdef, e.fhalf, st.acc) +
      e.rd * e.rt * hitF(e.rdef, e.rhalf, st.acc) * Math.max(0, U - 1);
  else v += e.rd * e.rt * hitF(e.rdef, e.rhalf, st.acc) * U;
  return v;
}

/**
 * Returns the median of some numbers.
 *
 * @function medianOf
 * @param {readonly number[]} xs - Numbers.
 * @returns {number} Median, 0 when empty.
 */
export function medianOf(xs: readonly number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const n = s.length;
  return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : 0;
}

/**
 * Fits log damage per cast to the anchor level with a shared slope per kind.
 *
 * @function evFit
 * @param {readonly Spell[]} spells - Every spell.
 * @param {SpellKnobs} st - Knobs.
 * @returns {DamageFit} Theil-Sen slope, kind intercepts and spread.
 */
export function evFit(spells: readonly Spell[], st: SpellKnobs): DamageFit {
  const pts = spells
    .filter((s) => s.anchor && s.level >= 1 && evOf(s, st) > 0)
    .map((s): [number, number, SpellEv['kind']] => [
      s.anchor as number,
      Math.log(evOf(s, st)),
      (s.ev as SpellEv).kind,
    ]);
  const sl: number[] = [];
  for (let i = 0; i < pts.length; i++)
    for (let j = i + 1; j < pts.length; j++)
      if (pts[j][0] !== pts[i][0] && pts[j][2] === pts[i][2])
        sl.push((pts[j][1] - pts[i][1]) / (pts[j][0] - pts[i][0]));
  const b = medianOf(sl);
  const a = { instant: 0, sustained: 0 };
  for (const k of ['instant', 'sustained'] as const)
    a[k] = medianOf(pts.filter((p) => p[2] === k).map(([x, y]) => y - b * x));
  const spread = medianOf(pts.map(([x, y, k]) => Math.abs((y - a[k]) / b - x)));
  return { a, b, n: pts.length, spread };
}

/**
 * Returns the typical damage per cast the fit expects at a level.
 *
 * @function fitExpect
 * @param {DamageFit} fit - Damage fit.
 * @param {number} L - Character level.
 * @param {SpellEv['kind']} kind - Spell kind.
 * @returns {number} Expected damage per cast.
 */
export function fitExpect(
  fit: DamageFit,
  L: number,
  kind: SpellEv['kind'],
): number {
  return Math.exp(fit.a[kind] + fit.b * L);
}

/**
 * Returns the tier of a character level, three levels a tier.
 *
 * @function tierOf
 * @param {number} L - Character level.
 * @returns {number} Tier, at least 1.
 */
export function tierOf(L: number): number {
  return Math.max(1, Math.ceil(L / 3));
}

/**
 * Returns the mean side-effect cast change over spells that have the check.
 *
 * @function sideMean
 * @param {readonly Spell[]} spells - Every spell.
 * @returns {number} Mean change, 0 when no spell has the check.
 */
export function sideMean(spells: readonly Spell[]): number {
  const xs = spells
    .filter((s) => s.side)
    .map((s) => (s.side as { change: number }).change);
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
}

/**
 * Returns the unrounded casts of a spell placed at a level.
 *
 * @function castsAt
 * @param {Spell} s - Spell.
 * @param {number} ev - Damage per cast.
 * @param {DamageFit} F - Damage fit.
 * @param {number} L - Placed character level.
 * @param {number} read - Read level.
 * @param {SpellKnobs} st - Knobs.
 * @param {number} mean - Mean side-effect change.
 * @returns {number} Casts before rounding.
 */
export function castsAt(
  s: Spell,
  ev: number,
  F: DamageFit,
  L: number,
  read: number,
  st: SpellKnobs,
  mean: number,
): number {
  let c: number;
  if (ev > 0) {
    c = (st.base * fitExpect(F, L, (s.ev as SpellEv).kind)) / ev;
    if (st.side && s.side) c += s.side.change - mean;
  } else c = st.base * Math.pow(PER_CHAR_LEVEL, L - read);
  return c;
}

/**
 * Returns the derived row of every spell of level 1 or more.
 *
 * @function spellRows
 * @param {readonly Spell[]} spells - Every spell.
 * @param {SpellKnobs} st - Knobs.
 * @returns {SpellRow[]} Rows in data order.
 */
export function spellRows(
  spells: readonly Spell[],
  st: SpellKnobs,
): SpellRow[] {
  const F = evFit(spells, st);
  const mean = sideMean(spells);
  return spells
    .filter((s) => s.level >= 1)
    .map((s) => {
      const ev = evOf(s, st);
      const today = s.anchor;
      const read = s.read;
      let placedL = st.place === 'read' || !today ? read : today;
      let dropped = false;
      let casts = castsAt(s, ev, F, placedL, read, st, mean);
      if (st.place === 'drop' && Math.round(casts) > st.base && placedL > 3) {
        placedL -= 3;
        dropped = true;
        casts = castsAt(s, ev, F, placedL, read, st, mean);
      }
      const capped = casts > 2 * st.base + 0.5 || casts < 0.5;
      const ratio =
        ev > 0
          ? ev / fitExpect(F, today || read, (s.ev as SpellEv).kind)
          : null;
      const delta = today ? read - today : null;
      return {
        spell: s,
        today,
        todayT: today ? tierOf(today) : null,
        read,
        readT: tierOf(read),
        placedT: tierOf(placedL),
        casts: Math.max(1, Math.min(2 * st.base, Math.round(casts))),
        capped,
        dropped,
        delta,
        big: delta != null && Math.abs(delta) >= 2,
        ev,
        ratio,
      };
    });
}
