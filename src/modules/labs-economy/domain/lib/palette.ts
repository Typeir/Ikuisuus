/**
 * @fileoverview Maps the atlas's colour names onto the site's theme custom properties.
 *
 * @module modules/labs-economy/domain/lib/palette
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

/**
 * Theme custom property for each colour name the atlas pages use.
 *
 * @type {Readonly<Record<string, string>>}
 */
export const PALETTE: Readonly<Record<string, string>> = {
  paper: '--color-bg',
  'paper-2': '--color-bg-secondary',
  'paper-3': '--color-bg-tertiary',
  ink: '--color-text',
  'ink-2': '--color-text-secondary',
  'ink-3': '--color-secondary',
  rule: '--color-border',
  board: '--color-primary',
  copper: '--color-warning',
  silver: '--color-info',
  gold: '--color-emphasis',
  magic: '--color-danger',
  wheat: '--color-actionable',
  kept: '--color-text-secondary',
  changed: '--color-warning',
  new: '--color-primary',
  anchor: '--color-danger',
  nomarket: '--color-secondary',
  v: '--color-primary',
  c: '--color-secondary',
  s: '--color-warning',
  focus: '--color-accent',
};

/**
 * Returns the css value of an atlas colour name, the text colour for an unknown name.
 *
 * @param {string | undefined} colour - Atlas colour name.
 * @param {string} [fallback='board'] - Name used when the colour is absent.
 * @returns {string} A `var()` reference.
 */
export function paint(
  colour: string | undefined,
  fallback: string = 'board',
): string {
  return `var(${PALETTE[colour ?? fallback] ?? PALETTE.ink})`;
}
