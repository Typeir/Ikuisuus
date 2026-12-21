/**
 * @fileoverview Removes JSX tags from MDX text, including tags written across several lines.
 *
 * @module lib/md/stripJsxTags
 * @version 1.0.0
 * @author Typeir
 * @since 2026-11-29
 */

/** Characters that may start a tag name after `<` or `</`. */
const TAG_START = /[A-Za-z]/;

/**
 * Finds where a tag that opens at `start` closes.
 *
 * @param {string} text - MDX text.
 * @param {number} start - Index of the opening `<`.
 * @returns {number} Index just past the closing `>`, or -1 when the tag never closes.
 */
function tagEnd(text: string, start: number): number {
  let depth = 0;
  let quote = '';

  for (let i = start + 1; i < text.length; i += 1) {
    const char = text[i];

    if (quote) {
      if (char === quote) quote = '';
      continue;
    }
    if (char === '"' || char === "'" || char === '`') quote = char;
    else if (char === '{') depth += 1;
    else if (char === '}') depth -= 1;
    else if (char === '<' && depth === 0) return -1;
    else if (char === '>' && depth === 0) return i + 1;
  }

  return -1;
}

/**
 * Tells whether a `<` at `index` opens a JSX tag.
 *
 * @param {string} text - MDX text.
 * @param {number} index - Index of a `<`.
 * @returns {boolean} True for `<Name` and `</Name`.
 */
function opensTag(text: string, index: number): boolean {
  const next = text[index + 1] === '/' ? text[index + 2] : text[index + 1];
  return next !== undefined && TAG_START.test(next);
}

/**
 * Removes every JSX opening, closing and self-closing tag and keeps the text between them.
 *
 * @param {string} text - MDX text.
 * @returns {string} The text with tags removed; a `<` that opens no complete tag is left as written.
 *
 * @example
 * stripJsxTags("<Image\n  src='/a.webp'\n  alt='A'\n/>\nProse.")  // "\nProse."
 */
export function stripJsxTags(text: string): string {
  let out = '';
  let i = 0;

  while (i < text.length) {
    if (text[i] === '<' && opensTag(text, i)) {
      const end = tagEnd(text, i);
      if (end !== -1) {
        i = end;
        continue;
      }
    }
    out += text[i];
    i += 1;
  }

  return out;
}
