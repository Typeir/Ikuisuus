/**
 * @fileoverview Checks test sources with a small set of terms.
 *
 * @module tests/unit/scripts/metadata/consistency/checkFixture
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { checkFile } from '@scripts/metadata/consistency/checkFile';
import type {
  CheckTerms,
  Finding,
} from '@scripts/metadata/consistency/types';
import { grammarVocabulary } from '@scripts/metadata/golden/vocabulary';
import { SHARED_DATA } from '../golden/goldenFixture';

/** Terms of the shared data with four keywords. */
export const TERMS: CheckTerms = {
  ...grammarVocabulary(SHARED_DATA),
  keywords: new Set(['resist', 'briefly', 'condition:prone', 'difficult-terrain']),
};

/**
 * Findings of a source as `line miss`.
 *
 * @param {string} source - MDX source
 * @param {string} [kind] - Content kind
 * @returns {string[]} Findings
 */
export function misses(source: string, kind = 'spell'): string[] {
  return found(source, kind).map(({ line, miss }) => `${line} ${miss}`);
}

/**
 * Findings of a source.
 *
 * @param {string} source - MDX source
 * @param {string} [kind] - Content kind
 * @returns {Finding[]} Findings
 */
export function found(source: string, kind = 'spell'): Finding[] {
  return checkFile(source, `test.${kind}.mdx`, SHARED_DATA, TERMS);
}
