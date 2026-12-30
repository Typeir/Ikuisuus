/**
 * @fileoverview Empties the frontmatter of a source without moving its lines.
 *
 * @module lib/md/blankFrontmatter
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

/** Leading YAML block with its delimiters. */
const FRONTMATTER =
  /^(?:[^\S\r\n]*\r?\n)*[^\S\r\n]*---[^\S\r\n]*\r?\n[\s\S]*?\r?\n[^\S\r\n]*---[^\S\r\n]*(?=\r?\n|$)/;

/** Every character that is not a line break. */
const NOT_LINE_BREAK = /[^\r\n]/g;

/**
 * Empties a leading YAML frontmatter block, delimiters included, keeping its
 * line breaks so line numbers still match the source file.
 *
 * @param {string} raw - Raw MDX file content
 * @returns {string} Content with the frontmatter lines blanked
 */
export function blankFrontmatter(raw: string): string {
  return raw.replace(FRONTMATTER, (block) => block.replace(NOT_LINE_BREAK, ''));
}
