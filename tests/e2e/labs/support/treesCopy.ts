/**
 * @fileoverview Interface text of the trees labs pages, read from the private labs folder for the end-to-end suite.
 *
 * @module tests/e2e/labs/support/treesCopy
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-10
 */

import { readFileSync } from 'fs';
import path from 'path';
import type { TreesCopy } from '../../../../src/modules/labs-trees/presentation/copy/treesCopy';

/**
 * File that holds the text.
 *
 * @type {string}
 */
export const TREES_COPY_PATH = path.resolve(
  process.cwd(),
  'src/labs/trees/copy.json',
);

/**
 * Text the trees pages show.
 *
 * @type {TreesCopy}
 */
export const TREES_COPY: TreesCopy = JSON.parse(
  readFileSync(TREES_COPY_PATH, 'utf-8'),
);

/**
 * Returns the label of one choice of a toggle group or select.
 *
 * @param {ReadonlyArray<readonly [string, string]>} choices - Value and label pairs
 * @param {string} value - Value to find
 * @returns {string} The label
 * @throws {Error} When no choice has the value
 */
export function choiceLabel(
  choices: ReadonlyArray<readonly [string, string]>,
  value: string,
): string {
  const found = choices.find(([key]) => key === value);
  if (!found) throw new Error(`No choice ${value}`);
  return found[1];
}
