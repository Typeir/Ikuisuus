/**
 * @fileoverview Hook that picks the navigation tree for the reader's mounted folders.
 * @module modules/navigation-sidebar/application/hooks/useNavigationTree
 * @author Typeir
 * @version 1.0.0
 * @since 9.0.0
 */

'use client';

import { fetcher } from '@/lib/fetch/fetcher';
import { mountedTreeKey, urlForContentWalk } from '@/lib/fetch/swrKeys';
import { useMountedFolders } from '@/lib/hooks/useMountedFolders';
import type { Item } from '@/modules/navigation-sidebar/domain/types';
import useSWR from 'swr';

/** Identity of the prerendered tree. */
const PRERENDERED_TREE_ID = 'prerendered';

/**
 * Navigation tree to render.
 *
 * @interface NavigationTree
 * @property {string} id - Identity of the tree, used as a React key so loaded folders do not outlive it
 * @property {Item[]} items - Root navigation items
 */
export interface NavigationTree {
  id: string;
  items: Item[];
}

/**
 * Returns the prerendered tree, or the merged tree once it has loaded for a reader who mounts folders.
 *
 * @param {Item[]} prerendered - Tree shipped with the page, which is the same for every reader
 * @param {string} locale - Content locale
 * @returns {NavigationTree} Tree to render; the prerendered one while loading and after a failure
 */
export function useNavigationTree(
  prerendered: Item[],
  locale: string,
): NavigationTree {
  const mounts = useMountedFolders();
  const { data } = useSWR<Item[], Error>(mountedTreeKey(locale, mounts), () =>
    fetcher<Item[]>(urlForContentWalk(locale, '', mounts)),
  );

  return data
    ? { id: mounts.join(','), items: data }
    : { id: PRERENDERED_TREE_ID, items: prerendered };
}
