/**
 * @fileoverview Maps library slug paths to OG card routes.
 *
 * @module lib/seo/og/ogPath
 * @version 2.0.0
 * @author Typeir
 * @since 2026-11-28
 */

/** Route prefix every OG card is served under. */
const OG_ROUTE = '/api/og';

/**
 * Route params of one OG card.
 *
 * @interface OgCardParams
 * @property {string[]} slug - Library slug path segments of the page the card belongs to.
 */
export interface OgCardParams {
  slug: string[];
}

/**
 * Builds the OG card route of a library page.
 *
 * @param {string} slugPath - Slash-separated content path without locale.
 * @returns {string | null} Root-relative route, or null for an empty path.
 *
 * @example
 * ogCardRouteFor('items/heirlooms/dreaded-defender');
 * // '/api/og/items/heirlooms/dreaded-defender'
 */
export function ogCardRouteFor(slugPath: string): string | null {
  const segments = slugPath.split('/').filter(Boolean);
  return segments.length > 0 ? `${OG_ROUTE}/${segments.join('/')}` : null;
}
