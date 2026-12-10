/**
 * @fileoverview Theme colour of each damage stratum on the labs trees pages.
 *
 * @module modules/labs-trees/presentation/strata
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

/**
 * Stratum to the damage type token whose hue matches the artifact's stratum colour.
 *
 * @constant STRATUM_COLOUR
 * @type {Readonly<Record<string, string>>}
 */
export const STRATUM_COLOUR: Readonly<Record<string, string>> = {
  physical: 'var(--aspect-damage-bludgeoning)',
  elemental: 'var(--aspect-damage-frost)',
  somatic: 'var(--aspect-damage-poison)',
  akashic: 'var(--aspect-damage-dark)',
  true: 'var(--aspect-damage-true)',
};

/**
 * Returns the colour of a stratum, the `true` colour for an unknown one.
 *
 * @function stratumColour
 * @param {string | undefined} stratum - Stratum name.
 * @returns {string} Css colour.
 */
export function stratumColour(stratum: string | undefined): string {
  return STRATUM_COLOUR[stratum ?? 'true'] ?? STRATUM_COLOUR.true;
}
