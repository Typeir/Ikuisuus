/**
 * @fileoverview Print Column Layout
 * @description Reads the print column count a document declares in its
 * frontmatter.
 *
 * @module modules/library/domain/printLayout
 * @version 1.0.0
 * @author Typeir
 * @since 2026-09-07
 */

/** Columns a printed article uses when its frontmatter declares none. */
export const DEFAULT_PRINT_COLUMNS = 1;

/** Most columns a printed article may declare. */
export const MAX_PRINT_COLUMNS = 3;

/**
 * Print column count a document declares.
 *
 * @param {Record<string, unknown> | undefined} frontmatter - Parsed frontmatter, when the document had any
 * @returns {number} Declared count, clamped to the supported range, or {@link DEFAULT_PRINT_COLUMNS}
 *
 * @description
 * Print runs single column unless a document asks for more.
 *
 * @example
 * printColumnsOf({ printColumns: 2 }); // 2
 * printColumnsOf({}); // 1
 */
export function printColumnsOf(
  frontmatter: Record<string, unknown> | undefined,
): number {
  const declared = Number(frontmatter?.printColumns);

  if (!Number.isInteger(declared)) return DEFAULT_PRINT_COLUMNS;

  return Math.min(
    Math.max(declared, DEFAULT_PRINT_COLUMNS),
    MAX_PRINT_COLUMNS,
  );
}
