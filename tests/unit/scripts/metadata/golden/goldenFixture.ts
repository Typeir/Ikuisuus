/**
 * @fileoverview Compiles test sources to golden records.
 *
 * @module tests/unit/scripts/metadata/golden/goldenFixture
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { loadSharedData } from '@scripts/metadata/sharedData';
import {
  compileGolden,
  type GoldenResult,
} from '@scripts/metadata/golden/compileGolden';
import type { GoldenRecord } from '@scripts/metadata/golden/types';

/** Shared data every test reads with. */
export const SHARED_DATA = await loadSharedData();

/**
 * Compiles a source.
 *
 * @param {string} source - MDX source
 * @param {string} [kind] - Content kind
 * @returns {GoldenResult} Record and faults
 */
export function compile(source: string, kind = 'spell'): GoldenResult {
  return compileGolden(source, `src/content/en/x/test.${kind}.mdx`, SHARED_DATA, {
    kind,
  });
}

/**
 * Golden record of a source.
 *
 * @param {string} source - MDX source
 * @param {string} [kind] - Content kind
 * @returns {GoldenRecord} Record
 */
export function golden(source: string, kind = 'spell'): GoldenRecord {
  return compile(source, kind).record;
}
