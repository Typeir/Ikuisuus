/**
 * Reusable Source Resolution
 *
 * @fileoverview Splices every reusable region into authored content source.
 *
 * @module lib/content/reusable/resolveReusableSource
 * @version 1.0.0
 * @author Typeir
 * @since 2026-08-03
 */

import path from 'path';
import { inlineReusables } from './inlineReusables';
import { discoverReusables, type ReusableEntry } from './reusableRegistry';

/** Content root scanned for files that opt into reuse. */
const CONTENT_ROOT = path.join(process.cwd(), 'src/content');

/**
 * Lists the reusable files of the content.
 *
 * @returns {Promise<Map<string, ReusableEntry>>} Entries by component name
 */
export function loadReusables(): Promise<Map<string, ReusableEntry>> {
  return discoverReusables(CONTENT_ROOT);
}

/**
 * Splices reusable regions into a document before it is compiled.
 *
 * @param {string} source - Authored document source
 * @returns {Promise<string>} Source with references resolved
 */
export async function resolveReusableSource(source: string): Promise<string> {
  return inlineReusables(source, await loadReusables());
}
