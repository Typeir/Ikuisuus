/**
 * @fileoverview Findings of the consistency check and the terms it compares with.
 *
 * @module scripts/metadata/consistency/types
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import type { GrammarVocabulary } from '@/lib/rules-grammar';

/**
 * Name of each near miss the check finds.
 */
export type NearMiss =
  | 'not-compiled'
  | 'unknown-slot'
  | 'unclosed'
  | 'unknown-shortcode'
  | 'keyword'
  | 'damage-type'
  | 'typeless-damage'
  | 'cut-off'
  | 'typo'
  | 'empty-block'
  | 'heading-by-rule'
  | 'old-save-outcome';

/**
 * One malformed pattern.
 *
 * @property {NearMiss} miss - Kind of near miss
 * @property {number} line - Line in the file
 * @property {string} pattern - Closest correct pattern
 * @property {string} reason - Why the line does not match it
 */
export interface Finding {
  miss: NearMiss;
  line: number;
  pattern: string;
  reason: string;
}

/**
 * Where a sentence stands.
 *
 * @property {boolean} last - Whether it ends its block
 * @property {boolean} table - Whether it stands in a table
 * @property {string} [next] - Sentence after it in the same paragraph
 */
export interface SentencePlace {
  last: boolean;
  table: boolean;
  next?: string;
}

/**
 * Terms the check compares with.
 *
 * @property {ReadonlySet<string>} keywords - Keyword references, `namespace:value` or bare
 */
export interface CheckTerms extends GrammarVocabulary {
  keywords: ReadonlySet<string>;
}
