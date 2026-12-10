/**
 * @fileoverview Reads a `TreeVocation` MDX element into the vocation model and derives its summary fields.
 *
 * @module modules/labs-trees/infrastructure/vocationElements
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type {
  DamageCounts,
  Feature,
  Spec,
  Talent,
  Vocation,
} from '../domain/types';
import {
  childrenNamed,
  choiceAttr,
  countsAttr,
  flagAttr,
  listAttr,
  numberAttr,
  numberListAttr,
  textAttr,
} from './elementAttrs';
import type { MdxElement } from './mdxElements';

/**
 * Casting styles a vocation may name.
 *
 * @type {readonly ('full' | 'half' | 'points' | 'pact')[]}
 */
const CASTINGS = ['full', 'half', 'points', 'pact'] as const;

/**
 * Lowercases a name and unifies apostrophes.
 *
 * @param {string} s - Name.
 * @returns {string} Normalised name.
 */
function normName(s: string): string {
  return s.replace(/[’']/g, "'").trim().toLowerCase();
}

/**
 * Turns a name into the slug that talent ids are built from.
 *
 * @param {string} s - Name.
 * @returns {string} Slug.
 */
export function talentSlug(s: string): string {
  return normName(s)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Reads a granted or out-of-reach feature of a tree.
 *
 * @param {MdxElement} el - Feature element.
 * @param {string} specName - Tree name.
 * @returns {Feature} The feature.
 */
function readFeature(el: MdxElement, specName: string): Feature {
  const name = textAttr(el, 'name');
  return {
    id: `${talentSlug(specName)}--${talentSlug(name)}`,
    name,
    spec: specName,
    level: numberAttr(el, 'level'),
    first: el.text,
    damage: countsAttr(el, 'damage'),
  };
}

/**
 * Reads a pickable talent of a tree.
 *
 * @param {MdxElement} el - Talent element.
 * @param {string} specName - Tree name.
 * @returns {Talent} The talent.
 */
function readTalent(el: MdxElement, specName: string): Talent {
  const base = readFeature(el, specName);
  const ids = (key: string): string[] =>
    listAttr(el, key).map((n) => `${talentSlug(specName)}--${talentSlug(n)}`);
  return {
    ...base,
    hard: ids('needs'),
    soft: ids('leansOn'),
    ruled: ids('ruled'),
    cost: numberAttr(el, 'cost'),
    costWhy: textAttr(el, 'why'),
  };
}

/**
 * Reads a tree with its talents and granted features.
 *
 * @param {MdxElement} el - Tree element.
 * @returns {Spec} The tree.
 */
function readSpec(el: MdxElement): Spec {
  const name = textAttr(el, 'name');
  return {
    name,
    slug: textAttr(el, 'slug', talentSlug(name)),
    talents: childrenNamed(el, 'Talent').map((t) => readTalent(t, name)),
    auto: childrenNamed(el, 'GrantedFeature').map((f) => readFeature(f, name)),
    builds: {
      own: numberAttr(el, 'builds'),
      ownFree: numberAttr(el, 'buildsWithFree'),
    },
  };
}

/**
 * Sums talent damage by type, most frequent first, ties in first-seen order.
 *
 * @param {readonly Talent[]} talents - Every talent of the vocation.
 * @returns {DamageCounts} Damage totals.
 */
function damageTotals(talents: readonly Talent[]): DamageCounts {
  const sums = new Map<string, number>();
  for (const t of talents)
    for (const [k, n] of Object.entries(t.damage))
      sums.set(k, (sums.get(k) ?? 0) + n);
  return Object.fromEntries([...sums.entries()].sort((a, b) => b[1] - a[1]));
}

/**
 * Names the last-level talents that need no other talent.
 *
 * @param {readonly Talent[]} talents - Every talent of the vocation.
 * @param {readonly number[]} slotLevels - Pick levels, ascending.
 * @returns {string[]} Entries as `name (tree)`.
 */
function looseCapstones(
  talents: readonly Talent[],
  slotLevels: readonly number[],
): string[] {
  const top = slotLevels[slotLevels.length - 1];
  const column = (lvl: number): number | undefined =>
    slotLevels.find((c) => lvl <= c);
  return talents
    .filter((t) => column(t.level) === top && !t.hard.length)
    .map((t) => `${t.name} (${t.spec})`);
}

/**
 * Lists the normalised feature names that every tree shares.
 *
 * @param {readonly MdxElement[]} specs - Tree elements.
 * @returns {string[]} Shared names, sorted; empty below two trees.
 */
function sharedNames(specs: readonly MdxElement[]): string[] {
  if (specs.length < 2) return [];
  const sets = specs.map(
    (sp) => new Set(sp.children.map((f) => normName(textAttr(f, 'name')))),
  );
  return [...sets[0]].filter((n) => sets.every((s) => s.has(n))).sort();
}

/**
 * Reads a vocation element with its trees, aspects and derived summaries.
 *
 * @param {MdxElement} el - `TreeVocation` element.
 * @returns {Vocation} The vocation.
 */
export function readVocation(el: MdxElement): Vocation {
  const specEls = childrenNamed(el, 'TreeSpec');
  const specs = specEls.map(readSpec);
  const talents = specs.flatMap((sp) => sp.talents);
  const slots = numberListAttr(el, 'picks');
  const slotLevels = [...new Set(slots)];
  const picksPerSlot: Record<string, number> = {};
  for (const l of slots) picksPerSlot[l] = (picksPerSlot[l] ?? 0) + 1;
  return {
    slug: textAttr(el, 'slug'),
    name: textAttr(el, 'name'),
    casting:
      el.attrs.casting === undefined
        ? null
        : choiceAttr(el, 'casting', CASTINGS),
    specLabel: textAttr(el, 'specLabel'),
    listedLevels: numberListAttr(el, 'listed'),
    slotLevels,
    picksPerSlot,
    slots,
    specs,
    excluded: specEls.flatMap((sp) =>
      childrenNamed(sp, 'BeyondFeature').map((f) =>
        readFeature(f, textAttr(sp, 'name')),
      ),
    ),
    stats: {
      cross: numberAttr(el, 'anyTreeBuilds'),
      crossCapped: flagAttr(el, 'anyTreeCapped'),
    },
    damage: damageTotals(talents),
    spellCount: numberAttr(el, 'spellCount'),
    spellForms: countsAttr(el, 'spellForms'),
    aspects: childrenNamed(el, 'AspectCandidate').map((a) => ({
      group: textAttr(a, 'group'),
      why: a.text,
    })),
    extendedAssault: talents
      .filter((t) => normName(t.name) === 'extended assault')
      .map((t) => t.spec),
    standaloneCaps: looseCapstones(talents, slotLevels),
    shared: sharedNames(specEls),
  };
}
