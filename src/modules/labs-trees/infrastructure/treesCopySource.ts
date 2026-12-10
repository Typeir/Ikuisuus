/**
 * @fileoverview Reads the interface text of the labs trees widgets from the private labs folder.
 *
 * @module modules/labs-trees/infrastructure/treesCopySource
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-10
 */

import 'server-only';

import { readFileSync, statSync } from 'fs';
import path from 'path';
import type { TreesCopy } from '../presentation/copy/treesCopy';
import { TREES_DIR } from './treesSource';

/**
 * File that holds the text, inside the trees folder.
 *
 * @type {string}
 */
export const TREES_COPY_FILE = 'copy.json';

/** Last text read and the modification time of the file it came from. */
let cached: { stamp: number; copy: TreesCopy } | null = null;

/**
 * Returns the text, read again only when the file changed.
 *
 * @param {string} [dir] - Trees folder.
 * @returns {TreesCopy} The text.
 * @throws {Error} When the file is missing or is not JSON.
 */
export function loadTreesCopy(dir: string = TREES_DIR): TreesCopy {
  const file = path.join(dir, TREES_COPY_FILE);
  const stamp = statSync(file).mtimeMs;
  if (cached?.stamp !== stamp) {
    const copy: TreesCopy = JSON.parse(readFileSync(file, 'utf-8'));
    cached = { stamp, copy };
  }
  return cached.copy;
}
