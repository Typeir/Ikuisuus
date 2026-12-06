/**
 * @fileoverview Recognises comments a tool reads.
 *
 * @module scripts/utils/comments/toolComments
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-06
 */

/**
 * Openings of comments that a compiler, linter, bundler, test runner or PAW reads.
 */
const TOOL_OPENINGS = [
  /^eslint(?:-|\s)/,
  /^stylelint-/,
  /^global\s/,
  /^@ts-/,
  /^@vite-ignore\b/,
  /^webpack\w+\s*:/,
  /^turbopack\w+\s*:/,
  /^[#@]__(?:PURE|NO_SIDE_EFFECTS)__/,
  /^@jsx\w*\s/,
  /^[#@]\s*source(?:Mapping)?URL=/,
  /^prettier-ignore/,
  /^(?:istanbul|c8|v8)\s+ignore\b/,
  /^@vitest-environment\b/,
  /^paw:gate:[\w*-]+(?::[\w*-]+)?\s+ignore(?:-nextline)?$/i,
  /^\/\s*<reference\b/,
];

/**
 * Tells whether a tool reads a comment, or a license requires it.
 *
 * @param {string} comment - Comment with its delimiters
 * @returns {boolean} True when the comment must stay as it is
 */
export function isToolComment(comment) {
  if (/^\/\*!/.test(comment) || /@(?:license|preserve)\b/.test(comment)) return true;
  const body = comment.replace(/^\/[/*]/, '').replace(/\*\/$/, '').trim();
  return TOOL_OPENINGS.some((opening) => opening.test(body));
}
