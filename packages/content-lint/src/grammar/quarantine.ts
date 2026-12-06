/**
 * @fileoverview Quarantine mirror of the locale folders, whose pages answer the same routes as the live tree.
 * @module grammar/quarantine
 * @author Typeir
 * @version 1.0.0
 * @since 2026-12-02
 */

/** Content-root folder that mirrors the locale folders. */
export const QUARANTINE_FOLDER = 'quarantine';

/**
 * Drops the quarantine folder from the front of a content path, so a held page reads as its live counterpart.
 *
 * @param {string} path - File path from the content root
 * @returns {string} The same path without its leading quarantine folder
 *
 * @example
 * withoutQuarantine('quarantine/en/monsters/albedo.sheet.mdx'); // 'en/monsters/albedo.sheet.mdx'
 * withoutQuarantine('en/monsters/albedo.sheet.mdx'); // 'en/monsters/albedo.sheet.mdx'
 */
export function withoutQuarantine(path: string): string {
  return path.startsWith(`${QUARANTINE_FOLDER}/`) ? path.slice(QUARANTINE_FOLDER.length + 1) : path;
}
