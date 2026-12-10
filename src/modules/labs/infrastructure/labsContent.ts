/**
 * @fileoverview Finds and reads the MDX pages of the labs folder.
 * @description The labs folder sits beside `src`, so the content pipeline never indexes a draft as a rule.
 *
 * @module modules/labs/infrastructure/labsContent
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import 'server-only';

import { readdirSync, readFileSync, statSync } from 'fs';
import path from 'path';

/**
 * Folder that holds every labs page.
 *
 * @type {string}
 */
export const LABS_CONTENT_DIR = path.resolve(process.cwd(), 'src/labs');

/**
 * File name that serves a folder's own route.
 *
 * @type {string}
 */
const INDEX_FILE = 'index.mdx';

/**
 * Shape a route segment must have to reach the filesystem.
 *
 * @type {RegExp}
 */
const SAFE_SEGMENT = /^[a-z0-9][a-z0-9-]*$/;

/**
 * A labs page on disk.
 *
 * @property {string[]} segments - Route segments below `labs`
 * @property {string} file - Absolute path of the MDX file
 * @property {string} source - MDX text
 * @property {number} modified - Last change time in milliseconds
 */
export interface LabPageSource {
  segments: string[];
  file: string;
  source: string;
  modified: number;
}

/**
 * Lists the route segments of every MDX page under a folder, skipping names that are not safe segments.
 *
 * @param {string} [root] - Folder to scan
 * @returns {string[][]} Segment lists, sorted by route
 */
export function listLabPages(root: string = LABS_CONTENT_DIR): string[][] {
  const walk = (dir: string, trail: string[]): string[][] => {
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return [];
    }
    return entries.flatMap((entry) => {
      if (entry.isDirectory()) {
        return SAFE_SEGMENT.test(entry.name)
          ? walk(path.join(dir, entry.name), [...trail, entry.name])
          : [];
      }
      if (!entry.name.endsWith('.mdx')) return [];
      if (entry.name === INDEX_FILE) return trail.length > 0 ? [trail] : [];
      const name = entry.name.slice(0, -'.mdx'.length);
      return SAFE_SEGMENT.test(name) ? [[...trail, name]] : [];
    });
  };

  return walk(root, []).sort((a, b) => a.join('/').localeCompare(b.join('/')));
}

/**
 * Reads the MDX page of a route, as `<route>.mdx` or `<route>/index.mdx`.
 *
 * @param {string[]} segments - Route segments below `labs`
 * @param {string} [root] - Folder that holds the pages
 * @returns {LabPageSource | null} The page, or null when no safe path leads to one
 */
export function readLabPage(
  segments: string[],
  root: string = LABS_CONTENT_DIR,
): LabPageSource | null {
  if (segments.length === 0) return null;
  if (!segments.every((segment) => SAFE_SEGMENT.test(segment))) return null;

  const base = path.join(root, ...segments);
  for (const file of [`${base}.mdx`, path.join(base, INDEX_FILE)]) {
    try {
      const modified = statSync(/*turbopackIgnore: true*/ file).mtimeMs;
      return {
        segments,
        file,
        source: readFileSync(/*turbopackIgnore: true*/ file, 'utf-8'),
        modified,
      };
    } catch {
      continue;
    }
  }
  return null;
}
