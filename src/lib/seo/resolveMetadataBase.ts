/**
 * @fileoverview metadataBase URL resolver for the SEO module.
 *
 * @module lib/seo/resolveMetadataBase
 * @version 1.0.0
 * @author Typeir
 * @since 2026-04-23
 */

const LOCALHOST_FALLBACK = 'http://localhost:3000';

/**
 * Resolves the `metadataBase` URL for Next.js metadata generation.
 *
 * @returns {URL} Absolute base URL for the current deployment.
 */
export function resolveMetadataBase(): URL {
  if (process.env.SITE_URL) {
    const raw = process.env.SITE_URL;
    return new URL(raw.startsWith('http') ? raw : `https://${raw}`);
  }
  return new URL(LOCALHOST_FALLBACK);
}
