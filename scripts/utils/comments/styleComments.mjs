/**
 * @fileoverview Finds the stylesheet comments over the length budget.
 *
 * @module scripts/utils/comments/styleComments
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-06
 */

import { extname } from 'node:path';

import { truncateJsdoc } from './jsdocBlocks.mjs';
import { firstSentence } from './sentences.mjs';
import { isToolComment } from './toolComments.mjs';

/**
 * One comment in a stylesheet.
 *
 * @typedef {object} StyleComment
 * @property {number} pos - Offset of its first character
 * @property {number} end - Offset after its last character
 * @property {boolean} block - False for a `//` comment
 */

const LINE_OPENER = /^\/\/ ?/;
const COMMENTED_CODE = /[;{}]$/;
const URL_OPEN = /^url\($/i;
const IDENT_CHAR = /[\w-]/;
const RUN_GAP = /^\r?\n[ \t]*$/;

/**
 * Skips a quoted string.
 *
 * @param {string} source - File text
 * @param {number} index - Offset of the opening quote
 * @returns {number} Offset after the string
 */
function skipQuoted(source, index) {
  const quote = source[index];
  let i = index + 1;
  while (i < source.length) {
    if (source[i] === '\\') {
      i += 2;
      continue;
    }
    if (source[i] === quote || source[i] === '\n') return i + 1;
    i += 1;
  }
  return source.length;
}

/**
 * Skips the argument of `url()`.
 *
 * @param {string} source - File text
 * @param {number} index - Offset after the opening parenthesis
 * @returns {number} Offset after the closing parenthesis
 */
function skipUrl(source, index) {
  let i = index;
  while (i < source.length) {
    const c = source[i];
    if (c === '"' || c === "'") {
      i = skipQuoted(source, i);
      continue;
    }
    if (c === ')') return i + 1;
    i += 1;
  }
  return source.length;
}

/**
 * Lists the comments of a stylesheet.
 *
 * @param {string} source - File text
 * @param {boolean} allowLine - Whether `//` opens a comment
 * @returns {StyleComment[]} Comments in source order
 */
function styleComments(source, allowLine) {
  /** @type {StyleComment[]} */
  const out = [];
  let i = 0;
  while (i < source.length) {
    const c = source[i];
    if (c === '"' || c === "'") {
      i = skipQuoted(source, i);
      continue;
    }
    if (c === '/' && source[i + 1] === '*') {
      const close = source.indexOf('*/', i + 2);
      const end = close === -1 ? source.length : close + 2;
      out.push({ pos: i, end, block: true });
      i = end;
      continue;
    }
    if (allowLine && c === '/' && source[i + 1] === '/') {
      const newline = source.indexOf('\n', i);
      let end = newline === -1 ? source.length : newline;
      if (source[end - 1] === '\r') end -= 1;
      out.push({ pos: i, end, block: false });
      i = end;
      continue;
    }
    if (URL_OPEN.test(source.slice(i, i + 4)) && !IDENT_CHAR.test(source[i - 1] ?? '')) {
      i = skipUrl(source, i + 4);
      continue;
    }
    i += 1;
  }
  return out;
}

/**
 * Reads the indent of a comment that has its line to itself.
 *
 * @param {string} source - File text
 * @param {number} pos - Offset of the comment
 * @returns {string | null} Indent, or null when code comes first
 */
function ownLineIndent(source, pos) {
  const start = source.lastIndexOf('\n', pos - 1) + 1;
  const prefix = source.slice(start, pos);
  return prefix.trim() === '' ? prefix : null;
}

/**
 * Joins adjacent `//` comments of one indent.
 *
 * @param {StyleComment[]} comments - Comments in source order
 * @param {string} source - File text
 * @returns {StyleComment[][]} Groups read as one comment each
 */
function groupComments(comments, source) {
  /** @type {StyleComment[][]} */
  const groups = [];
  for (const comment of comments) {
    const previous = groups[groups.length - 1];
    const last = previous?.[previous.length - 1];
    const joins =
      last &&
      !last.block &&
      !comment.block &&
      ownLineIndent(source, comment.pos) !== null &&
      RUN_GAP.test(source.slice(last.end, comment.pos)) &&
      ownLineIndent(source, last.pos) === ownLineIndent(source, comment.pos);
    if (joins) previous.push(comment);
    else groups.push([comment]);
  }
  return groups;
}

/**
 * Reads the line ending of a file.
 *
 * @param {string} source - File text
 * @returns {string} CRLF or LF
 */
function eolOf(source) {
  return source.includes('\r\n') ? '\r\n' : '\n';
}

/**
 * Cuts a run of `//` comments.
 *
 * @param {StyleComment[]} group - Comments read as one
 * @param {string} source - File text
 * @param {import('./sentences.mjs').SentenceOptions} options - Word budget
 * @returns {string | null} Replacement, or null when nothing is cut
 */
function cutLineRun(group, source, options) {
  const indent = ownLineIndent(source, group[0].pos) ?? '';
  const text = group
    .map(({ pos, end }) => source.slice(pos, end).replace(LINE_OPENER, '').trimEnd())
    .join('\n')
    .trim();
  if (text === '' || COMMENTED_CODE.test(text)) return null;
  const cut = firstSentence(text, options);
  if (cut === text) return null;
  return cut
    .split('\n')
    .map((line, index) => `${index === 0 ? '' : indent}//${line === '' ? '' : ` ${line}`}`)
    .join(eolOf(source));
}

/**
 * Cuts a block comment.
 *
 * @param {StyleComment} comment - Comment to cut
 * @param {string} source - File text
 * @param {import('./sentences.mjs').SentenceOptions} options - Word budget
 * @returns {string | null} Replacement, or null when nothing is cut
 */
function cutStyleBlock(comment, source, options) {
  const block = source.slice(comment.pos, comment.end);
  if (/^\/\*\*(?!\/)/.test(block)) {
    const cut = truncateJsdoc(block, options);
    return cut === block ? null : cut;
  }
  if (!block.endsWith('*/') || isToolComment(block)) return null;
  const text = block
    .slice(2, -2)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .join('\n')
    .trim();
  if (text === '' || COMMENTED_CODE.test(text)) return null;
  const cut = firstSentence(text, options);
  if (cut === text) return null;
  const indent = `${ownLineIndent(source, comment.pos) ?? ''}   `;
  const body = cut
    .split('\n')
    .map((line, index) => (index === 0 ? line : `${indent}${line}`))
    .join(eolOf(source));
  return `/* ${body} */`;
}

/**
 * Finds the stylesheet comments over the length budget.
 *
 * @param {string} source - File text
 * @param {string} fileName - Path, deciding whether `//` opens a comment
 * @param {import('./sentences.mjs').SentenceOptions} [options] - Word budget
 * @returns {import('./sourceComments.mjs').Cut[]} Replacements in source order
 */
export function styleCuts(source, fileName, options = {}) {
  const comments = styleComments(source, extname(fileName) !== '.css');
  return groupComments(comments, source).flatMap((group) => {
    const text = group[0].block
      ? cutStyleBlock(group[0], source, options)
      : cutLineRun(group, source, options);
    if (text === null) return [];
    return [{ pos: group[0].pos, end: group[group.length - 1].end, text }];
  });
}
