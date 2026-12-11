/**
 * @fileoverview Data elements of the labs trees MDX pages, which the corpus loader reads and the page does not show.
 *
 * @module modules/labs-trees/presentation/components/data/treesData
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

/**
 * Renders nothing, so an authored data element only feeds the corpus.
 *
 * @function DataElement
 * @returns {null} Nothing.
 */
export function DataElement(): null {
  return null;
}

/**
 * Data element names of the trees pages.
 *
 * @constant DATA_ELEMENTS
 * @type {readonly string[]}
 */
export const DATA_ELEMENTS: readonly string[] = [
  'TreesSnapshot',
  'AspectCandidate',
  'TreeSpec',
  'Talent',
  'GrantedFeature',
  'BeyondFeature',
  'TierSpell',
  'InstantDamage',
  'LastingDamage',
  'SideEffects',
  'ListDoubt',
  'Migration',
  'SpellOvercast',
  'OvercastMode',
];

/**
 * Data element names mapped to the empty renderer.
 *
 * @constant dataComponents
 * @type {Readonly<Record<string, () => null>>}
 */
export const dataComponents: Readonly<Record<string, () => null>> =
  Object.fromEntries(DATA_ELEMENTS.map((name) => [name, DataElement]));
