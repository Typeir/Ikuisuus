/**
 * @fileoverview Invalidates the embed page that mirrors a library page.
 *
 * @module lib/cache/embedTwin
 * @version 1.0.0
 * @author Typeir
 * @since 2026-11-28
 */

import 'server-only';

import { toEmbedPathname } from '@/lib/embed/embedRoutes';
import { cacheInvalidator } from './invalidator';

/**
 * Invalidates the embed twin of a library route.
 *
 * @param {string} route - Pathname with its locale, e.g. `/en/library/spells/bane`.
 * @returns {string | null} The embed pathname that was invalidated, or null for a route outside the library tree.
 */
export function invalidateEmbedTwin(route: string): string | null {
  const twin = toEmbedPathname(route);
  if (twin === route) return null;

  cacheInvalidator.invalidateRoute(twin, 'page');
  return twin;
}
