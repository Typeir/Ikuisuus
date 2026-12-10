/**
 * @fileoverview Display strings the labs spell table builds from each spell row.
 *
 * @module modules/labs-trees/domain/spells/display
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type { SpellRow } from './model';
import { TAGS } from './table';

/**
 * Label with an emphasis flag.
 *
 * @interface MarkedLabel
 * @property {string} text - Label text.
 * @property {boolean} marked - True when the artifact marks it with the `zero` class.
 */
export interface MarkedLabel {
  text: string;
  marked: boolean;
}

/**
 * Side-effect line of a spell row.
 *
 * @interface SideView
 * @property {string} label - Pill text.
 * @property {boolean} major - True for major side effects.
 * @property {string | null} change - Cast change text, or null for no change.
 * @property {string} note - Effects and reason.
 */
export interface SideView {
  label: string;
  major: boolean;
  change: string | null;
  note: string;
}

/**
 * Display strings of one spell row.
 *
 * @interface SpellRowView
 * @property {string} lists - Lists, or `no list`.
 * @property {string | null} today - Anchor with its tier, or null.
 * @property {boolean} lowConf - True when the read has low confidence.
 * @property {string | null} ev - Rounded damage per cast, or null.
 * @property {MarkedLabel | null} ratio - Damage ratio, or null.
 * @property {MarkedLabel} move - Move label, `new` and `0` unmarked.
 * @property {string | null} compared - Comparison sentence, or null.
 * @property {string | null} sustained - Lasting-spell line, or null.
 * @property {string} roleLine - Role, targets, rounds and casting line.
 * @property {SideView | null} side - Side-effect line, or null.
 * @property {string[]} listFit - List doubt lines.
 * @property {string[]} tags - Migration tag labels.
 * @property {string | null} mnotes - Migration notes shown with tags, or null.
 */
export interface SpellRowView {
  lists: string;
  today: string | null;
  lowConf: boolean;
  ev: string | null;
  ratio: MarkedLabel | null;
  move: MarkedLabel;
  compared: string | null;
  sustained: string | null;
  roleLine: string;
  side: SideView | null;
  listFit: string[];
  tags: string[];
  mnotes: string | null;
}

/**
 * Returns a signed count with U+2212 for negatives.
 *
 * @function signed
 * @param {number} d - Nonzero count.
 * @returns {string} `+n` or `−n`.
 */
function signed(d: number): string {
  return `${d > 0 ? '+' : '−'}${Math.abs(d)}`;
}

/**
 * Returns the move label of a read against its anchor.
 *
 * @function moveLabel
 * @param {number | null} d - Read minus anchor, or null.
 * @returns {MarkedLabel} `new`, `0` or a signed move, marked from two levels.
 */
export function moveLabel(d: number | null): MarkedLabel {
  if (d == null) return { text: 'new', marked: false };
  if (d === 0) return { text: '0', marked: false };
  return { text: signed(d), marked: Math.abs(d) >= 2 };
}

/**
 * Returns the plural suffix the artifact uses with a loose equality.
 *
 * @function plural
 * @param {number} n - Count.
 * @returns {string} Empty for 1, else `s`.
 */
function plural(n: number): string {
  return n == 1 ? '' : 's';
}

/**
 * Returns the lasting-spell line of a row, or null for other spells.
 *
 * @function sustainedLine
 * @param {SpellRow} x - Spell row.
 * @returns {string | null} Duration, rider, round and cast damage line.
 */
export function sustainedLine(x: SpellRow): string | null {
  const e = x.spell.ev;
  if (!e || e.kind !== 'sustained') return null;
  return (
    `Lasts ${e.dur} round${plural(e.dur)}` +
    (e.rider ? `; +${e.rider} per hit (${e.riderTo})` : '') +
    (e.rd ? `; ${e.rd} a round to ${e.rt}` : '') +
    (e.fd ? `; ${e.fd} on cast to ${e.ft}` : '') +
    (e.other ? `; ${e.other}` : '')
  );
}

/**
 * Returns the role line of a row.
 *
 * @function roleLine
 * @param {SpellRow} x - Spell row.
 * @returns {string} Role, targets, rounds, damage, defence, action, upkeep and reagent.
 */
export function roleLine(x: SpellRow): string {
  const s = x.spell;
  return (
    `${s.role}; ${s.targets} target${plural(s.targets)}, ${s.rounds} round${plural(s.rounds)}` +
    (s.dmg ? `; ${s.dmg} per target` : '') +
    (s.defence ? `; ${s.defence}` : '') +
    `; ${s.action}` +
    (s.maintained && s.maintained !== 'none' ? `, ${s.maintained}` : '') +
    (s.reagent && s.reagent !== 'none' ? `; reagent ${s.reagent}` : '')
  );
}

/**
 * Returns the side-effect line of a row, or null when it has none to show.
 *
 * @function sideView
 * @param {SpellRow} x - Spell row.
 * @returns {SideView | null} Pill, change and note.
 */
export function sideView(x: SpellRow): SideView | null {
  const side = x.spell.side;
  if (!side || side.weight === 'none') return null;
  return {
    label: `${side.weight} side effects`,
    major: side.weight === 'major',
    change: side.change ? `casts ${signed(side.change)}` : null,
    note: `${side.effects}. ${side.why}`,
  };
}

/**
 * Returns the display strings of a spell row.
 *
 * @function spellRowView
 * @param {SpellRow} x - Spell row.
 * @returns {SpellRowView} Strings in table column order.
 */
export function spellRowView(x: SpellRow): SpellRowView {
  const s = x.spell;
  const ratio = x.ev > 0 && x.ratio ? x.ratio : null;
  return {
    lists: s.lists.join(', ') || 'no list',
    today: x.today ? `${x.today} t${x.todayT}` : null,
    lowConf: s.conf === 'low',
    ev: x.ev > 0 ? String(Math.round(x.ev)) : null,
    ratio: ratio
      ? { text: `×${ratio.toFixed(1)}`, marked: ratio >= 2 || ratio <= 0.5 }
      : null,
    move: moveLabel(x.delta),
    compared: s.compared ? `Compared with ${s.compared}.` : null,
    sustained: sustainedLine(x),
    roleLine: roleLine(x),
    side: sideView(x),
    listFit: s.list_fit.map((f) => f.list + ': ' + f.why),
    tags: s.migration.map((t) => TAGS[t] || t),
    mnotes: s.migration.length && s.mnotes ? s.mnotes : null,
  };
}
