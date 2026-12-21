/**
 * @fileoverview Spell Metadata Patterns
 * @description Pre-compiled regex patterns for the spell metadata generator.
 *
 * @module scripts/metadata/spellPatterns
 * @version 1.0.0
 * @author Typeir
 * @since 2026-04-14
 */

/**
 * Spell component detection patterns.
 *
 * @property {RegExp} verbal - Verbal component marker
 * @property {RegExp} somatic - Somatic component marker
 * @property {RegExp} material - Material component marker
 * @property {RegExp} materialDesc - Material description
 */
export const COMPONENTS = {
  verbal: /\bV\b/i,
  somatic: /\bS\b/i,
  material: /\bM\b/i,
  materialDesc: /\bM\s*\(([^)]+)\)/i,
} as const;

/**
 * Casting time classification patterns.
 *
 * @property {RegExp} minorAction - "Minor Action"
 * @property {RegExp} action - "action" (with negative lookbehind for "bonus")
 * @property {RegExp} reaction - "reaction"
 * @property {RegExp} timeDuration - "10 minutes", "1 hour", etc.
 * @property {RegExp} ritual - "ritual"
 */
export const CASTING_TIME = {
  minorAction: /\bminor\s+action\b/i,
  action: /\b(?<!minor\s)action\b/i,
  reaction: /\breaction\b/i,
  timeDuration: /(\d+\s*(?:minute|min|hour|hr|round|day)s?)/i,
  ritual: /\britual\b/i,
} as const;

/**
 * Duration and concentration patterns.
 *
 * @property {RegExp} concentration - "concentration" keyword
 * @property {RegExp} concentrationPrefix - "Concentration, " prefix to strip
 */
export const DURATION = {
  concentration: /\bconcentration\b/i,
  concentrationPrefix: /^concentration,\s*/i,
} as const;

/**
 * Spell tag detection patterns.
 *
 * @property {RegExp} aoeShape - Area-of-effect shapes
 * @property {RegExp} ritual - Ritual spell keyword
 */
export const SPELL_TAGS = {
  aoeShape: /\b(sphere|cube|cone|line|cylinder|radius)\b/i,
  ritual: /\britual\b/i,
} as const;
