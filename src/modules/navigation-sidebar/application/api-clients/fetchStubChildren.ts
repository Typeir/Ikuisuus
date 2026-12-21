/**
 * @fileoverview Pure async function for fetching stub sidebar children from API
 * @module modules/navigation-sidebar/application/api-clients/fetchStubChildren
 * @author Typeir
 * @version 1.0.0
 * @since 2026-06-01
 */

import type { MountableFolder } from '@/lib/constants/content';
import { fetcher } from '@/lib/fetch/fetcher';
import { urlForContentWalk } from '@/lib/fetch/swrKeys';
import type { Item } from '@/modules/navigation-sidebar/domain/types';

/**
 * Fetches stub children for a sidebar item from the tree walk API
 *
 * @param {string} itemPath - Path of the item to fetch children for
 * @param {string} locale - Locale code for API call
 * @param {readonly MountableFolder[]} [mounts] - Mirror folders merged into the children
 * @returns {Promise<Item[]>} Array of items (WalkNode structure from API); empty on a network error
 */
export async function fetchStubChildren(
  itemPath: string,
  locale: string,
  mounts?: readonly MountableFolder[],
): Promise<Item[]> {
  try {
    const nodes = await fetcher<unknown>(
      urlForContentWalk(locale, itemPath, mounts),
    );
    return Array.isArray(nodes) ? (nodes as Item[]) : [];
  } catch {
    return [];
  }
}
