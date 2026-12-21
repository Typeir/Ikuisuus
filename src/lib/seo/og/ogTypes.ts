/**
 * @fileoverview Content types that have an OG card.
 *
 * @module lib/seo/og/ogTypes
 * @version 1.0.0
 * @author Typeir
 * @since 2026-11-28
 */

/** Supported OG content type keys. */
const SUPPORTED_OG_TYPES = [
  'monsters',
  'heirlooms',
  'spells',
  'trinkets',
  'bloodlines',
  'vocations',
  'specializations',
] as const;

/**
 * Returns all supported OG content type keys.
 *
 * @returns {string[]} Array of supported type strings
 */
export function getSupportedOgTypes(): string[] {
  return [...SUPPORTED_OG_TYPES];
}
