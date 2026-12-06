/**
 * @fileoverview Applies the comment length budget to a source file or stylesheet.
 *
 * @module scripts/utils/comments/lengthBudget
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-06
 */

import { extname } from 'node:path';

import { sourceCuts } from './sourceComments.mjs';
import { styleCuts } from './styleComments.mjs';

/**
 * Extensions of the source files the budget covers.
 */
export const SOURCE_EXTENSIONS = ['.ts', '.tsx', '.mts', '.cts', '.js', '.jsx', '.mjs', '.cjs'];

/**
 * Extensions of the stylesheets the budget covers.
 */
export const STYLE_EXTENSIONS = ['.scss', '.sass', '.css'];

/**
 * Directory names the budget exempts, source and tests alike.
 */
export const EXCLUDED_DIRS = ['world-sim', 'worldSim'];

/**
 * Tells whether the budget covers a file.
 *
 * @param {string} file - Root-relative path with forward slashes
 * @returns {boolean} False for the world sim, the content submodule and other file types
 */
export function isBudgeted(file) {
  const extension = extname(file);
  if (!SOURCE_EXTENSIONS.includes(extension) && !STYLE_EXTENSIONS.includes(extension)) return false;
  if (file.startsWith('src/content/')) return false;
  return !file.split('/').slice(0, -1).some((segment) => EXCLUDED_DIRS.includes(segment));
}

/**
 * Finds the comments of a file that are over the budget.
 *
 * @param {string} source - File text
 * @param {string} fileName - Path, deciding the parser
 * @param {import('./sentences.mjs').SentenceOptions} [options] - Word budget
 * @returns {import('./sourceComments.mjs').Cut[]} Replacements in source order
 */
export function findCuts(source, fileName, options = {}) {
  const find = STYLE_EXTENSIONS.includes(extname(fileName)) ? styleCuts : sourceCuts;
  return find(source, fileName, options);
}

/**
 * Cuts every comment of a file to the budget.
 *
 * @param {string} source - File text
 * @param {string} fileName - Path, deciding the parser
 * @param {import('./sentences.mjs').SentenceOptions} [options] - Word budget
 * @returns {{ text: string, changed: boolean, count: number }} Cut text and comment count
 */
export function cutComments(source, fileName, options = {}) {
  const cuts = findCuts(source, fileName, options);
  let text = '';
  let last = 0;
  for (const cut of cuts) {
    text += source.slice(last, cut.pos) + cut.text;
    last = cut.end;
  }
  text += source.slice(last);
  return { text, changed: cuts.length > 0, count: cuts.length };
}
