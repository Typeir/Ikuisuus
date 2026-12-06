/**
 * @fileoverview Finds the comments of a TypeScript or JavaScript file, and those over the length budget.
 *
 * @module scripts/utils/comments/sourceComments
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-06
 */

import { extname } from 'node:path';
import ts from 'typescript';

import { truncateJsdoc } from './jsdocBlocks.mjs';

/**
 * One comment in a file.
 *
 * @typedef {object} Comment
 * @property {number} pos - Offset of its first character
 * @property {number} end - Offset after its last character
 * @property {string} text - Text with its delimiters
 */

/**
 * Replacement that brings a comment within the length budget.
 *
 * @typedef {object} Cut
 * @property {number} pos - Offset of the first character replaced
 * @property {number} end - Offset after the last character replaced
 * @property {string} text - Text that goes there
 */

const SCRIPT_KINDS = {
  '.ts': ts.ScriptKind.TS,
  '.mts': ts.ScriptKind.TS,
  '.cts': ts.ScriptKind.TS,
  '.tsx': ts.ScriptKind.TSX,
  '.js': ts.ScriptKind.JS,
  '.mjs': ts.ScriptKind.JS,
  '.cjs': ts.ScriptKind.JS,
  '.jsx': ts.ScriptKind.JSX,
};
const LITERAL_KINDS = new Set([
  ts.SyntaxKind.StringLiteral,
  ts.SyntaxKind.NoSubstitutionTemplateLiteral,
  ts.SyntaxKind.TemplateHead,
  ts.SyntaxKind.TemplateMiddle,
  ts.SyntaxKind.TemplateTail,
  ts.SyntaxKind.RegularExpressionLiteral,
  ts.SyntaxKind.JsxText,
]);

/**
 * Tells whether a comment is a JSDoc block.
 *
 * @param {string} text - Comment with its delimiters
 * @returns {boolean} True for a block that opens with two stars
 */
export function isJsdoc(text) {
  return /^\/\*\*(?!\/)/.test(text);
}

/**
 * Parses a source file.
 *
 * @param {string} source - File text
 * @param {string} fileName - Path, for the parser's script kind
 * @returns {ts.SourceFile} Syntax tree with parents
 */
export function parseSource(source, fileName) {
  const kind = SCRIPT_KINDS[extname(fileName)] ?? ts.ScriptKind.TS;
  return ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true, kind);
}

/**
 * Lists the comments of a file, without those inside strings, templates and JSX text.
 *
 * @param {ts.SourceFile} sourceFile - Parsed file
 * @returns {Comment[]} Comments in source order
 */
export function listComments(sourceFile) {
  const source = sourceFile.text;
  /** @type {Map<number, number>} */
  const found = new Map();
  /** @type {[number, number][]} */
  const literals = [];
  const add = (ranges) => {
    for (const { pos, end } of ranges ?? []) found.set(pos, end);
  };
  const visit = (node) => {
    if (LITERAL_KINDS.has(node.kind)) literals.push([node.getStart(sourceFile), node.end]);
    add(ts.getLeadingCommentRanges(source, node.getFullStart()));
    add(ts.getTrailingCommentRanges(source, node.getEnd()));
    if (ts.isJSDoc(node)) return;
    for (const child of node.getChildren(sourceFile)) visit(child);
  };
  visit(sourceFile);
  const insideLiteral = (pos, end) => literals.some(([from, to]) => pos < to && end > from);
  let lastEnd = 0;
  return [...found]
    .sort(([a], [b]) => a - b)
    .filter(([pos, end]) => {
      if (pos < lastEnd || insideLiteral(pos, end)) return false;
      lastEnd = end;
      return true;
    })
    .map(([pos, end]) => ({ pos, end, text: source.slice(pos, end) }));
}

/**
 * Picks the JSDoc blocks over the length budget from the comments of a file.
 *
 * @param {Comment[]} comments - Comments in source order
 * @param {import('./sentences.mjs').SentenceOptions} [options] - Word budget
 * @returns {Cut[]} Replacements in source order
 */
export function jsdocCuts(comments, options = {}) {
  return comments
    .filter(({ text }) => isJsdoc(text))
    .map(({ pos, end, text }) => ({ pos, end, before: text, text: truncateJsdoc(text, options) }))
    .filter(({ before, text }) => text !== before)
    .map(({ pos, end, text }) => ({ pos, end, text }));
}

/**
 * Finds the JSDoc blocks over the length budget.
 *
 * @param {string} source - File text
 * @param {string} fileName - Path, for the parser's script kind
 * @param {import('./sentences.mjs').SentenceOptions} [options] - Word budget
 * @returns {Cut[]} Replacements in source order
 */
export function sourceCuts(source, fileName, options = {}) {
  return jsdocCuts(listComments(parseSource(source, fileName)), options);
}
