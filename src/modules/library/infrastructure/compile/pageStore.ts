/**
 * @fileoverview Reads and writes the pages the metadata step compiled.
 * @description A page is stored under the hash of its source, so a changed source never finds an old page.
 *
 * @module modules/library/infrastructure/compile/pageStore
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { createHash } from 'crypto';
import { promises as fs } from 'fs';
import path from 'path';

/**
 * Finds the file a compiled page is stored in.
 *
 * @param {string} source - Source with its reusable regions in place
 * @param {string} locale - Locale
 * @returns {string} Absolute path
 */
export function compiledPagePath(source: string, locale: string): string {
  const hash = createHash('sha256').update(source).digest('hex');
  return path.join(process.cwd(), '.meta', locale, '_pages', `${hash}.js`);
}

/**
 * Stores a compiled page.
 *
 * @param {string} source - Source with its reusable regions in place
 * @param {string} locale - Locale
 * @param {string} code - Code of the page
 * @returns {Promise<void>} Resolves when the file is written
 */
export async function storeCompiledPage(
  source: string,
  locale: string,
  code: string,
): Promise<void> {
  const file = compiledPagePath(source, locale);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, code, 'utf8');
}

/**
 * Loads a stored page.
 *
 * @param {string} source - Source with its reusable regions in place
 * @param {string} locale - Locale
 * @returns {Promise<string | null>} Code of the page, or null when none is stored
 */
export async function loadCompiledPage(
  source: string,
  locale: string,
): Promise<string | null> {
  try {
    return await fs.readFile(compiledPagePath(source, locale), 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }
}
