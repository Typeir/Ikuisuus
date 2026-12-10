/**
 * @fileoverview Builds the navigation tree of the labs pages from their routes.
 *
 * @module modules/labs/domain/labsTree
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-10
 */

import { MAIN_INDEX_SLUG } from '@/lib/constants/content';
import { toTitleCase } from '@/lib/utils/toTitleCase';
import type { Item } from '@/modules/navigation-sidebar/domain/types';

/**
 * Route segment of the labs pages, after the locale.
 *
 * @type {string}
 */
export const LABS_SECTION = 'labs';

/**
 * Id of the element in the layout shell that receives the labs tree.
 *
 * @type {string}
 */
export const LABS_TREE_SLOT_ID = 'labs-tree-slot';

/**
 * Builds the items below a route prefix.
 *
 * @param {readonly string[][]} routes - Segment lists of every page.
 * @param {readonly string[]} prefix - Segments of the parent route.
 * @returns {Item[]} Items in route order; a route with pages below it is a folder.
 */
function itemsBelow(
  routes: readonly string[][],
  prefix: readonly string[],
): Item[] {
  const below = routes.filter(
    (route) =>
      route.length > prefix.length &&
      prefix.every((segment, index) => route[index] === segment),
  );
  const names = [...new Set(below.map((route) => route[prefix.length]))];
  return names.map((segment) => {
    const trail = [...prefix, segment];
    const path = trail.join('/');
    const name = toTitleCase(segment);
    const children = itemsBelow(below, trail);
    if (children.length === 0) return { name, path };
    const own = below.some((route) => route.join('/') === path)
      ? [{ name, path: `${path}/${MAIN_INDEX_SLUG}` }]
      : [];
    return { name, path, children: [...own, ...children] };
  });
}

/**
 * Builds the sidebar tree of the labs pages.
 *
 * @param {readonly string[][]} routes - Segment lists of every page, as `listLabPages` returns them.
 * @returns {Item[]} Root items; a folder that is itself a page carries an index child the sidebar serves at the folder route.
 */
export function labsTree(routes: readonly string[][]): Item[] {
  return itemsBelow(routes, []);
}
