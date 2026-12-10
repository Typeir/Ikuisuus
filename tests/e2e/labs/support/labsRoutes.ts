/**
 * @fileoverview Enumerates the labs routes and picks content sentinels from their MDX at run time.
 *
 * @module tests/e2e/labs/support/labsRoutes
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { readdirSync, readFileSync } from 'fs';
import path from 'path';
import { DATA_ELEMENTS } from '../../../../src/modules/labs-trees/presentation/components/data/treesData';

/**
 * Folder that holds every labs page.
 *
 * @type {string}
 */
export const LABS_DIR = path.resolve(process.cwd(), 'src/labs');

/**
 * Words in a prose sentinel.
 *
 * @type {number}
 */
const SENTINEL_WORDS = 6;

/**
 * A labs page and the text that only its admin view may contain.
 *
 * @interface LabRoute
 * @property {string} path - Path below the locale, such as `labs/economy/items`
 * @property {string} file - Absolute path of the MDX file
 * @property {string | null} sentinel - A run of plain prose words from the page, or null when it has none
 */
export interface LabRoute {
  path: string;
  file: string;
  sentinel: string | null;
}

/**
 * Lists every MDX file under a folder.
 *
 * @param {string} dir - Folder to scan
 * @returns {string[]} Absolute file paths
 */
function mdxFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return mdxFiles(full);
    return entry.name.endsWith('.mdx') ? [full] : [];
  });
}

/**
 * Turns an MDX file into its route below the locale.
 *
 * @param {string} file - Absolute MDX path
 * @returns {string | null} The route, or null for the root index the labs index page replaces and for a data file under a name that is not a route segment
 */
function routeOf(file: string): string | null {
  const parts = path.relative(LABS_DIR, file).split(path.sep);
  const leaf = parts.pop() as string;
  if (leaf !== 'index.mdx') parts.push(leaf.slice(0, -'.mdx'.length));
  if (!parts.every((part) => /^[a-z0-9][a-z0-9-]*$/.test(part))) return null;
  return parts.length ? ['labs', ...parts].join('/') : null;
}

/**
 * Removes the frontmatter block of an MDX source.
 *
 * @param {string} source - MDX text
 * @returns {string} The body
 */
function body(source: string): string {
  return source.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '');
}

/**
 * Removes the data elements, which feed the corpus and render nothing.
 *
 * @param {string} text - MDX body
 * @returns {string} The body without data elements
 */
function withoutData(text: string): string {
  return DATA_ELEMENTS.reduce(
    (rest, name) =>
      rest
        .replace(new RegExp(`<${name}\\b[^>]*?/>`, 'g'), '')
        .replace(new RegExp(`<${name}\\b[\\s\\S]*?</${name}>`, 'g'), ''),
    text,
  );
}

/**
 * Picks a run of plain words from the first pure-prose line outside the data elements.
 *
 * @param {string} source - MDX text
 * @returns {string | null} Space-joined words, or null when no line qualifies
 */
export function proseSentinel(source: string): string | null {
  const plain = /^[A-Za-z][A-Za-z0-9]*$/;
  for (const line of withoutData(body(source)).split(/\r?\n/)) {
    if (/[<>{}[\]`*_|#]/.test(line)) continue;
    const words = line.trim().split(/\s+/);
    for (let at = 0; at + SENTINEL_WORDS <= words.length; at++) {
      const run = words.slice(at, at + SENTINEL_WORDS);
      if (run.every((w) => plain.test(w))) return run.join(' ');
    }
  }
  return null;
}

/**
 * Lists every labs page route with its sentinel, sorted by route.
 *
 * @returns {LabRoute[]} The routes
 */
export function labRoutes(): LabRoute[] {
  return mdxFiles(LABS_DIR)
    .map((file) => ({ file, path: routeOf(file) }))
    .filter((r): r is { file: string; path: string } => r.path !== null)
    .map((r) => ({
      ...r,
      sentinel: proseSentinel(readFileSync(r.file, 'utf-8')),
    }))
    .sort((a, b) => a.path.localeCompare(b.path));
}

/**
 * Reads the `title` of an MDX file's frontmatter.
 *
 * @param {string} file - Absolute MDX path
 * @returns {string | null} The title, or null when absent
 */
export function frontmatterTitle(file: string): string | null {
  const match = readFileSync(file, 'utf-8').match(/^title:\s*"?(.+?)"?\s*$/m);
  return match ? match[1] : null;
}
