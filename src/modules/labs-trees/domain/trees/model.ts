/**
 * @fileoverview Talent lookups, ranges and node states of the labs talent trees.
 *
 * @module modules/labs-trees/domain/trees/model
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type {
  CostFn,
  NodeState,
  PointBuildCount,
  TreeMode,
  TreeTalent,
  Vocation,
  VocState,
} from '../types';
import { bankAt, ptsOf } from './points';

/**
 * Damage stratum of each damage type.
 *
 * @constant STRATUM
 * @type {Readonly<Record<string, string>>}
 */
export const STRATUM: Readonly<Record<string, string>> = {
  slashing: 'physical',
  bludgeoning: 'physical',
  piercing: 'physical',
  frost: 'elemental',
  fire: 'elemental',
  lightning: 'elemental',
  poison: 'somatic',
  chemical: 'somatic',
  psychic: 'somatic',
  holy: 'akashic',
  dark: 'akashic',
  force: 'akashic',
  true: 'true',
};

/**
 * Talent owner as the cost export names it.
 *
 * @interface TalentOwner
 * @property {string} voc - Vocation name, or `?`.
 * @property {string} spec - Specialisation name, or `?`.
 * @property {string} name - Talent name, or the id when unknown.
 */
export interface TalentOwner {
  voc: string;
  spec: string;
  name: string;
}

/**
 * Returns the vocations keyed by slug as a plain object, like the artifact's `VOC`.
 *
 * @function vocationsBySlug
 * @param {readonly Vocation[]} vocations - Vocations in page order.
 * @returns {Record<string, Vocation>} Vocation per slug.
 */
export function vocationsBySlug(
  vocations: readonly Vocation[],
): Record<string, Vocation> {
  return Object.fromEntries(vocations.map((v) => [v.slug, v]));
}

/**
 * Returns every talent of a vocation with the slug of its tree.
 *
 * @function talentsOf
 * @param {Vocation} v - Vocation.
 * @returns {TreeTalent[]} Talents in tree order.
 */
export function talentsOf(v: Vocation): TreeTalent[] {
  return v.specs.flatMap((s) =>
    s.talents.map((t) => ({ ...t, specSlug: s.slug })),
  );
}

/**
 * Finds a talent of a vocation by id.
 *
 * @function byId
 * @param {Vocation} v - Vocation.
 * @param {string} id - Talent id.
 * @returns {TreeTalent | undefined} Talent, or undefined when the vocation lacks it.
 */
export function byId(v: Vocation, id: string): TreeTalent | undefined {
  return talentsOf(v).find((t) => t.id === id);
}

/**
 * Finds the vocation, tree and name of a talent across all vocations.
 *
 * @function byIdAny
 * @param {readonly Vocation[]} vocations - Vocations to search.
 * @param {string} id - Talent id.
 * @returns {TalentOwner} Owner names, or `?` with the id as name when unknown.
 */
export function byIdAny(
  vocations: readonly Vocation[],
  id: string,
): TalentOwner {
  for (const v of vocations)
    for (const sp of v.specs)
      for (const t of sp.talents)
        if (t.id === id) return { voc: v.name, spec: sp.name, name: t.name };
  return { voc: '?', spec: '?', name: id };
}

/**
 * Returns the owner names of every talent keyed by talent id.
 *
 * @function talentOwners
 * @param {readonly Vocation[]} vocations - Vocations to index.
 * @returns {Record<string, TalentOwner>} Vocation, tree and talent names per id.
 */
export function talentOwners(
  vocations: readonly Vocation[],
): Record<string, TalentOwner> {
  const out: Record<string, TalentOwner> = {};
  for (const v of vocations)
    for (const sp of v.specs)
      for (const t of sp.talents)
        out[t.id] ??= { voc: v.name, spec: sp.name, name: t.name };
  return out;
}

/**
 * Formats the span of some numbers as `a–b`, one number, or an en dash when empty.
 *
 * @function range
 * @param {readonly number[]} xs - Numbers.
 * @returns {string} Range label.
 */
export function range(xs: readonly number[]): string {
  if (!xs.length) return '–';
  const a = Math.min(...xs);
  const b = Math.max(...xs);
  return a === b ? String(a) : a + '–' + b;
}

/**
 * Formats a build count with English grouping and `+` when capped.
 *
 * @function fmtCount
 * @param {PointBuildCount} r - Build count.
 * @returns {string} Count label.
 */
export function fmtCount(r: PointBuildCount): string {
  return r.count.toLocaleString('en') + (r.capped ? '+' : '');
}

/**
 * Formats the pick levels with `×n` after levels that give several picks.
 *
 * @function pickLevelsLabel
 * @param {Vocation} v - Vocation.
 * @returns {string} Comma-separated pick levels.
 */
export function pickLevelsLabel(v: Vocation): string {
  return v.slotLevels
    .map((l) => (v.picksPerSlot[l] > 1 ? l + '×' + v.picksPerSlot[l] : l))
    .join(', ');
}

/**
 * True when a talent can fill the given slot with the talents already taken.
 *
 * @function qualifies
 * @param {Vocation} v - Vocation.
 * @param {TreeTalent} t - Talent.
 * @param {number} slotIdx - Slot index.
 * @param {ReadonlySet<string>} taken - Taken talent ids.
 * @returns {boolean} True when the level and every hard prerequisite are met.
 */
export function qualifies(
  v: Vocation,
  t: TreeTalent,
  slotIdx: number,
  taken: ReadonlySet<string>,
): boolean {
  return (
    t.level <= v.slots[slotIdx] &&
    !taken.has(t.id) &&
    t.hard.every((r) => taken.has(r))
  );
}

/**
 * Returns the label that lists missing hard prerequisites, or null when none miss.
 *
 * @function missingLabel
 * @param {Vocation} v - Vocation.
 * @param {TreeTalent} t - Talent.
 * @param {ReadonlySet<string>} taken - Taken talent ids.
 * @returns {string | null} `Needs …` label, or null.
 */
function missingLabel(
  v: Vocation,
  t: TreeTalent,
  taken: ReadonlySet<string>,
): string | null {
  const missing = t.hard
    .filter((r) => !taken.has(r))
    .map((r) => byId(v, r)?.name || r);
  return missing.length ? 'Needs ' + missing.join(', ') : null;
}

/**
 * Returns the state of a node in the one-pick-per-level model.
 *
 * @function nodeState
 * @param {Vocation} v - Vocation.
 * @param {VocState} vs - Vocation selections.
 * @param {TreeTalent} t - Talent of the node.
 * @param {ReadonlySet<string>} taken - Taken talent ids.
 * @param {number} nextIdx - Next slot index, or -1 when every pick is made.
 * @param {TreeMode} mode - Trees a talent may be taken from.
 * @returns {NodeState} State class and label.
 */
export function nodeState(
  v: Vocation,
  vs: VocState,
  t: TreeTalent,
  taken: ReadonlySet<string>,
  nextIdx: number,
  mode: TreeMode,
): NodeState {
  if (taken.has(t.id)) {
    const i = vs.picks.indexOf(t.id);
    return { cls: 'taken', text: 'Taken at level ' + v.slots[i] };
  }
  if (mode === 'own' && t.specSlug !== vs.spec)
    return { cls: 'other', text: 'Another tree' };
  if (nextIdx < 0) return { cls: 'wait', text: 'Every pick is made' };
  if (qualifies(v, t, nextIdx, taken))
    return { cls: 'open', text: 'Take at level ' + v.slots[nextIdx] };
  const needs = missingLabel(v, t, taken);
  if (needs) return { cls: 'wait', text: needs };
  return { cls: 'wait', text: 'From level ' + t.level };
}

/**
 * Returns the state of a node in the points model.
 *
 * @function nodeStatePts
 * @param {Vocation} v - Vocation.
 * @param {VocState} vs - Vocation selections.
 * @param {TreeTalent} t - Talent of the node.
 * @param {ReadonlySet<string>} taken - Bought talent ids.
 * @param {readonly number[]} budget - Points gained at each pick level.
 * @param {TreeMode} mode - Trees a talent may be taken from.
 * @param {CostFn} cost - Current cost per talent id.
 * @returns {NodeState} State class and label.
 * @throws {TypeError} When a taken id has no buy, as the artifact does.
 */
export function nodeStatePts(
  v: Vocation,
  vs: VocState,
  t: TreeTalent,
  taken: ReadonlySet<string>,
  budget: readonly number[],
  mode: TreeMode,
  cost: CostFn,
): NodeState {
  const pts = ptsOf(vs);
  const c = cost(t.id);
  if (taken.has(t.id)) {
    const b = pts.buys.filter((x) => x.id === t.id)[0];
    return { cls: 'taken', text: 'Bought at level ' + v.slotLevels[b.at] };
  }
  if (mode === 'own' && t.specSlug !== vs.spec)
    return { cls: 'other', text: 'Another tree' };
  const L = v.slotLevels[pts.lvl];
  if (t.level > L) return { cls: 'wait', text: 'From level ' + t.level };
  const needs = missingLabel(v, t, taken);
  if (needs) return { cls: 'wait', text: needs };
  const bank = bankAt(pts, budget, cost);
  if (c > bank)
    return { cls: 'wait', text: 'Costs ' + c + ', you have ' + bank };
  return { cls: 'open', text: 'Buy for ' + c };
}
