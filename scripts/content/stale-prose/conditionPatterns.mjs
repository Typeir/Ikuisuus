/**
 * @fileoverview Patterns of condition words written without their keyword.
 *
 * @module scripts/content/stale-prose/conditionPatterns
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-06
 */

/**
 * Condition words with no everyday sense in prose; bare, each is a keyword
 * that was never linked.
 */
const CONDITIONS =
  'blinded|charmed|deafened|frightened|grappled|incapacitated|paralyzed|' +
  'petrified|poisoned|prone|restrained|staggered|stunned|suffocating|' +
  'terrified|unconscious|unsteady';

/**
 * Condition words that are also ordinary English — a burning horse, a dying
 * breath
 */
const AMBIGUOUS_CONDITIONS =
  'bleeding|burning|dying|enthralled|invisible|slowed|steady|sundered';

/**
 * Condition patterns, the plain ones before those that need a reader.
 *
 * @type {ReadonlyArray<{id: string, family: string, severity: 'legacy'|'review', label: string, regex: RegExp, hint: string}>}
 */
export const CONDITION_PATTERNS = [
  {
    id: 'bare-condition',
    family: 'cond',
    severity: 'legacy',
    label: 'condition word without a keyword',
    regex: new RegExp(`(?<![:\\w])(?:${CONDITIONS})\\b(?![^\\[]*#\\])`, 'i'),
    hint: '`[# kw:condition:name #]`',
  },
  {
    id: 'ambiguous-condition',
    family: 'cond',
    severity: 'review',
    label: 'condition word that is also plain English',
    regex: new RegExp(
      `(?<![:\\w])(?:${AMBIGUOUS_CONDITIONS})\\b(?![^\\[]*#\\])`,
      'i',
    ),
    hint: 'the condition wants `[# kw:condition:name #]`; a burning horse or a dying breath wants nothing',
  },
];
