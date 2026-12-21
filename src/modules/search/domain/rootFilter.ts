/**
 * @fileoverview Pagefind filter that tells live pages from those of a mirror folder.
 * @module modules/search/domain/rootFilter
 * @author Typeir
 * @version 1.0.0
 * @since 2026-12-07
 */

import type { MountableFolder } from '@/lib/constants/content';

/** Filter key every index record carries. */
export const ROOT_FILTER = 'root';

/** Root of the pages every reader finds. */
export const LIVE_ROOT = 'live';

/** Root an index record was collected from. */
export type SearchRoot = typeof LIVE_ROOT | MountableFolder;

/**
 * Limits a search to live pages and the mirror folders the reader mounts.
 *
 * @param {readonly MountableFolder[]} mounts - Mounted folders
 * @returns {Record<string, { any: SearchRoot[] }>} Pagefind filter that accepts any of the roots
 *
 * @example
 * rootFilter(['quarantine']) // { root: { any: ['live', 'quarantine'] } }
 */
export function rootFilter(
  mounts: readonly MountableFolder[],
): Record<string, { any: SearchRoot[] }> {
  return { [ROOT_FILTER]: { any: [LIVE_ROOT, ...mounts] } };
}
