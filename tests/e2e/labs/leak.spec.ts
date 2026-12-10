/**
 * @fileoverview Scans every public build asset for admin-only labs content picked from the sources at run time.
 *
 * @module tests/e2e/labs/leak.spec
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { readdirSync, readFileSync } from 'fs';
import path from 'path';
import { expect, test } from './support/fixtures';
import { labRoutes, LABS_DIR } from './support/labsRoutes';

/**
 * Folder of the assets the production server hands to anyone.
 *
 * @type {string}
 */
const STATIC_DIR = path.resolve(process.cwd(), '.next', 'static');

/**
 * Interface copy the trees server components read and pass to client components as props.
 *
 * @type {string}
 */
const TREES_COPY = path.resolve(process.cwd(), 'src/labs/trees/copy.json');

/**
 * File types of the static folder that hold text.
 *
 * @type {RegExp}
 */
const TEXT_FILE = /\.(js|mjs|css|json|txt|html|map)$/;

/**
 * Lists every file under a folder.
 *
 * @param {string} dir - Folder to scan
 * @returns {string[]} Absolute file paths
 */
function filesUnder(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? filesUnder(full) : [full];
  });
}

/**
 * Collects the values of one MDX attribute across the labs folder.
 *
 * @param {string} attribute - Attribute name
 * @param {number} minLength - Shortest value kept
 * @returns {string[]} Distinct values
 */
function attributeValues(attribute: string, minLength: number): string[] {
  const pattern = new RegExp(`\\s${attribute}="([^"]{${minLength},})"`, 'g');
  const found = new Set<string>();
  for (const file of filesUnder(LABS_DIR)) {
    for (const match of readFileSync(file, 'utf-8').matchAll(pattern)) {
      found.add(match[1]);
    }
  }
  return [...found];
}

/**
 * Takes evenly spaced items from a list.
 *
 * @param {string[]} items - Source list
 * @param {number} count - Items wanted
 * @returns {string[]} The sample
 */
function spread(items: string[], count: number): string[] {
  if (items.length <= count) return items;
  const step = items.length / count;
  return Array.from({ length: count }, (_, i) => items[Math.floor(i * step)]);
}

/**
 * Lists the ways a minifier may spell a string in a chunk.
 *
 * @param {string} text - Plain text
 * @returns {string[]} The text, and its form with non-ASCII as `\u` escapes
 */
function spellings(text: string): string[] {
  const escaped = text.replace(
    /[^\x20-\x7e]/g,
    (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`,
  );
  return escaped === text ? [text] : [text, escaped];
}

/**
 * Collects every string of a JSON value.
 *
 * @param {unknown} value - Parsed JSON.
 * @returns {string[]} Strings, in document order.
 */
function strings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (value === null || typeof value !== 'object') return [];
  return Object.values(value).flatMap(strings);
}

/**
 * Admin-only text picked from the MDX prose, the MDX tables and the copy the components carry.
 *
 * @returns {Record<string, string[]>} Sentinels by source
 */
function sentinels(): Record<string, string[]> {
  const copyStrings = strings(JSON.parse(readFileSync(TREES_COPY, 'utf-8')))
    .map((s) => s.trim())
    .filter((s) => s.length >= 30 && !s.includes('/') && !s.includes('@'));
  return {
    prose: spread(
      labRoutes()
        .map((r) => r.sentinel)
        .filter((s): s is string => s !== null),
      15,
    ),
    itemDerivations: spread(attributeValues('how', 30), 8),
    talentReasons: spread(attributeValues('compared', 30), 6),
    componentCopy: copyStrings,
  };
}

test.describe('labs bundle leak scan', () => {
  test('no public build asset contains admin-only labs content', () => {
    const picked = sentinels();
    for (const [source, list] of Object.entries(picked)) {
      expect(list.length, source).toBeGreaterThan(2);
    }
    const all = Object.values(picked).flat();
    expect(all.length).toBeGreaterThanOrEqual(10);

    const files = filesUnder(STATIC_DIR).filter((f) => TEXT_FILE.test(f));
    expect(files.length).toBeGreaterThan(50);

    const leaks: string[] = [];
    for (const file of files) {
      const text = readFileSync(file, 'utf-8');
      for (const sentinel of all) {
        if (spellings(sentinel).some((s) => text.includes(s))) {
          leaks.push(`${path.relative(STATIC_DIR, file)}: ${sentinel}`);
        }
      }
    }
    expect(leaks).toEqual([]);
  });
});
