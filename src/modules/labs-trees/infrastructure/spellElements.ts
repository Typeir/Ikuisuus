/**
 * @fileoverview Reads a `TierSpell` MDX element into the spell model.
 *
 * @module modules/labs-trees/infrastructure/spellElements
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type {
  Spell,
  SpellDefence,
  SpellEv,
  SpellOvercast,
  SpellSide,
} from '../domain/types';
import {
  childrenNamed,
  choiceAttr,
  flagAttr,
  listAttr,
  numberAttr,
  optionalNumberAttr,
  textAttr,
} from './elementAttrs';
import type { MdxElement } from './mdxElements';

/**
 * Spell with its place in the Haiku catalogue.
 *
 * @interface CataloguedSpell
 * @property {number} catalogue - Position in the catalogue, which orders ties.
 * @property {Spell} spell - The spell.
 */
export interface CataloguedSpell {
  catalogue: number;
  spell: Spell;
}

/**
 * Defences a damage element may name.
 *
 * @type {readonly SpellDefence[]}
 */
const DEFENCES: readonly SpellDefence[] = ['save', 'attack', 'none'];

/**
 * Side-effect weights.
 *
 * @type {readonly SpellSide['weight'][]}
 */
const WEIGHTS: readonly SpellSide['weight'][] = [
  'none',
  'minor',
  'moderate',
  'major',
];

/**
 * Side-effect verdicts.
 *
 * @type {readonly SpellSide['verdict'][]}
 */
const VERDICTS: readonly SpellSide['verdict'][] = ['ok', 'too_many', 'too_few'];

/**
 * Read confidences.
 *
 * @type {readonly Spell['conf'][]}
 */
const CONFIDENCES: readonly Spell['conf'][] = ['high', 'medium', 'low'];

/**
 * Turns a spell name into the slug used when no slug is authored.
 *
 * @param {string} name - Spell name.
 * @returns {string} Slug.
 */
export function spellSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Reads the on-cast damage fields shared by both damage elements.
 *
 * @param {MdxElement} el - Damage element.
 * @returns {{ fd: number, ft: number, fdef: SpellDefence, fhalf: boolean }} On-cast fields.
 */
function castFields(el: MdxElement): {
  fd: number;
  ft: number;
  fdef: SpellDefence;
  fhalf: boolean;
} {
  return {
    fd: numberAttr(el, 'onCast'),
    ft: numberAttr(el, 'castTargets'),
    fdef: choiceAttr(el, 'castDefence', DEFENCES),
    fhalf: flagAttr(el, 'castHalf'),
  };
}

/**
 * Reads the damage-per-cast inputs of a spell, if it has any.
 *
 * @param {MdxElement} el - Spell element.
 * @returns {SpellEv | undefined} Inputs, or undefined for a spell without damage.
 */
function readEv(el: MdxElement): SpellEv | undefined {
  const [instant] = childrenNamed(el, 'InstantDamage');
  if (instant) return { kind: 'instant', ...castFields(instant) };
  const [lasting] = childrenNamed(el, 'LastingDamage');
  if (!lasting) return undefined;
  const cast = castFields(lasting);
  return {
    kind: 'sustained',
    dur: numberAttr(lasting, 'rounds'),
    conc: flagAttr(lasting, 'concentration'),
    rider: numberAttr(lasting, 'rider'),
    riderTo: textAttr(lasting, 'riderTo'),
    rd: numberAttr(lasting, 'perRound'),
    rt: numberAttr(lasting, 'roundTargets'),
    rdef: choiceAttr(lasting, 'roundDefence', DEFENCES),
    rhalf: flagAttr(lasting, 'roundHalf'),
    ...cast,
    other: textAttr(lasting, 'other'),
    notes: textAttr(lasting, 'notes'),
  };
}

/**
 * Reads the side-effect check of a spell, if it has one.
 *
 * @param {MdxElement} el - Spell element.
 * @returns {SpellSide | undefined} The check, or undefined.
 */
function readSide(el: MdxElement): SpellSide | undefined {
  const [side] = childrenNamed(el, 'SideEffects');
  if (!side) return undefined;
  return {
    weight: choiceAttr(side, 'weight', WEIGHTS),
    verdict: choiceAttr(side, 'verdict', VERDICTS),
    change: numberAttr(side, 'change'),
    effects: textAttr(side, 'effects'),
    why: side.text,
  };
}

/**
 * Reads a spell element with its catalogue position.
 *
 * @param {MdxElement} el - `TierSpell` element.
 * @returns {CataloguedSpell} The spell and its position.
 */
export function readSpell(el: MdxElement): CataloguedSpell {
  const name = textAttr(el, 'name');
  const [migration] = childrenNamed(el, 'Migration');
  const ev = readEv(el);
  const side = readSide(el);
  const spell: Spell = {
    slug: textAttr(el, 'slug', spellSlug(name)),
    name,
    level: numberAttr(el, 'level'),
    lists: listAttr(el, 'lists'),
    anchor: optionalNumberAttr(el, 'today'),
    read: numberAttr(el, 'read'),
    conf: choiceAttr(el, 'conf', CONFIDENCES),
    rank: optionalNumberAttr(el, 'rank'),
    why: el.text,
    compared: textAttr(el, 'compared'),
    role: textAttr(el, 'role'),
    targets: numberAttr(el, 'targets'),
    rounds: numberAttr(el, 'rounds'),
    dmg: optionalNumberAttr(el, 'dmg'),
    defence: textAttr(el, 'defence'),
    action: textAttr(el, 'action'),
    maintained: textAttr(el, 'maintained'),
    reagent: textAttr(el, 'reagent'),
    list_fit: childrenNamed(el, 'ListDoubt').map((d) => ({
      list: textAttr(d, 'list'),
      why: d.text,
    })),
    migration: migration ? listAttr(migration, 'tags') : [],
    mnotes: migration ? migration.text : '',
    ...(ev ? { ev } : {}),
    ...(side ? { side } : {}),
    migration_dismissed: migration ? listAttr(migration, 'dismissed') : [],
  };
  return { catalogue: numberAttr(el, 'catalogue'), spell };
}

/**
 * Reads a spell's Overcast element, keeping the named modes that deal damage.
 *
 * @param {MdxElement} el - `SpellOvercast` element.
 * @returns {SpellOvercast} The Overcast.
 */
export function readOvercast(el: MdxElement): SpellOvercast {
  return {
    spell: textAttr(el, 'spell'),
    step: numberAttr(el, 'step'),
    modes: childrenNamed(el, 'OvercastMode').flatMap((mode) => {
      const ev = readEv(mode);
      return ev
        ? [{ name: textAttr(mode, 'name'), from: numberAttr(mode, 'from'), ev }]
        : [];
    }),
  };
}
