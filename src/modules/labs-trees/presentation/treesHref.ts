/**
 * @fileoverview Route of each labs trees page, relative to the locale.
 *
 * @module modules/labs-trees/presentation/treesHref
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

/**
 * Page key of the overview, which sits at the folder index.
 *
 * @constant OVERVIEW_PAGE
 * @type {string}
 */
export const OVERVIEW_PAGE = 'overview';

/**
 * Returns the path of a trees page from its page key.
 *
 * @function treesHref
 * @param {string} page - `overview`, `findings`, `aspects`, `spells` or a vocation slug.
 * @returns {string} Path below the locale.
 */
export function treesHref(page: string): string {
  return page === OVERVIEW_PAGE ? '/labs/trees' : `/labs/trees/${page}`;
}
