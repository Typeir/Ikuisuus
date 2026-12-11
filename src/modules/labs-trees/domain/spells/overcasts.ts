/**
 * @fileoverview Named Overcast modes and Overcast steps as the spell texts write them.
 *
 * @module modules/labs-trees/domain/spells/overcasts
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-11
 */

import type { Spell, SpellEv, SpellOvercast } from '../types';
import type { NamedRote } from './castingRules';
import { evOf, spellRows, tierOf, type SpellKnobs } from './model';

/**
 * Named Overcast mode placed on a tier.
 *
 * @interface NamedMode
 * @property {string} spell - Spell name.
 * @property {string} name - Mode name.
 * @property {number} from - Spell level the mode opens at, as written.
 * @property {number} tier - Tier the mode opens at.
 * @property {number} ownTier - Tier of the spell.
 * @property {number} perCast - Damage per cast of the mode.
 * @property {number} own - Damage per cast of the spell without the mode.
 */
export interface NamedMode {
  spell: string;
  name: string;
  from: number;
  tier: number;
  ownTier: number;
  perCast: number;
  own: number;
}

/**
 * Returns the tier a mode opens on, keeping its written distance from its spell.
 *
 * @function modeTier
 * @param {Spell} spell - Spell the mode belongs to.
 * @param {number} from - Spell level the mode opens at, as written.
 * @param {number} pace - Character levels per written spell level.
 * @returns {number} Tier, never below the tier of the spell.
 */
export function modeTier(spell: Spell, from: number, pace: number): number {
  return tierOf(spell.read + pace * Math.max(0, from - spell.level));
}

/**
 * Returns every named mode with damage, placed on its tier.
 *
 * @function namedModes
 * @param {readonly Spell[]} spells - Every spell.
 * @param {readonly SpellOvercast[]} overcasts - Overcasts as written.
 * @param {SpellKnobs} st - Knobs.
 * @param {number} pace - Character levels per written spell level.
 * @returns {NamedMode[]} Modes in data order.
 */
export function namedModes(
  spells: readonly Spell[],
  overcasts: readonly SpellOvercast[],
  st: SpellKnobs,
  pace: number,
): NamedMode[] {
  return overcasts.flatMap((o) =>
    spells
      .filter((s) => s.name === o.spell)
      .flatMap((s) =>
        o.modes.map((mode) => ({
          spell: s.name,
          name: mode.name,
          from: mode.from,
          tier: modeTier(s, mode.from, pace),
          ownTier: tierOf(s.read),
          perCast: evOf({ ...s, ev: mode.ev }, st),
          own: evOf(s, st),
        })),
      ),
  );
}

/**
 * Returns the rote of every damage spell with the Overcast step and named modes its text writes.
 *
 * @function writtenRotes
 * @param {readonly Spell[]} spells - Every spell.
 * @param {readonly SpellOvercast[]} overcasts - Overcasts as written.
 * @param {SpellKnobs} st - Knobs.
 * @param {number} pace - Character levels per written spell level.
 * @returns {NamedRote[]} Rotes in data order, a spell without an Overcast gaining nothing.
 */
export function writtenRotes(
  spells: readonly Spell[],
  overcasts: readonly SpellOvercast[],
  st: SpellKnobs,
  pace: number,
): NamedRote[] {
  const modes = namedModes(spells, overcasts, st, pace);
  return spellRows(spells, st)
    .filter((r) => r.ev > 0)
    .map((r) => {
      const step = overcasts.find((o) => o.spell === r.spell.name)?.step ?? 0;
      const perTarget = (r.spell.ev as SpellEv).fd || r.ev;
      return {
        name: r.spell.name,
        level: r.readT,
        casts: r.casts,
        perCast: r.ev,
        step: (r.ev * step) / perTarget,
        modes: modes
          .filter((m) => m.spell === r.spell.name)
          .map((m) => ({ from: m.tier, perCast: m.perCast })),
      };
    });
}
