/**
 * @fileoverview Resolves the image that mirrors a content file.
 *
 * @module lib/seo/og/mirrorImage
 * @version 1.0.0
 * @author Typeir
 * @since 2026-11-28
 */

/** Public root of the mirrored image tree. */
const IMAGE_ROOT = '/library/images';

/** Leading `<anything>/src/content/<locale>/` or bare `<locale>/` of a content file path. */
const CONTENT_PREFIX = /^(?:.*\/)?src\/content\/[a-z]{2}\/|^[a-z]{2}\//;

/** Label of the page backdrop image. */
export const BACKGROUND_LABEL = 'background';

/**
 * Builds the public path of the image that mirrors a content file.
 *
 * @param {string} file - Content file path, absolute or relative to the repo,
 * the content folder or the locale
 * @param {string} [label] - Extra image label, e.g. `background`; omitted for the primary image.
 * @returns {string} Root-relative `.webp` path; empty when `file` is empty.
 *
 * @example
 * mirrorImagePath('src/content/en/monsters/albedo.sheet.mdx', 'background');
 * // '/library/images/monsters/albedo.sheet.background.webp'
 */
export function mirrorImagePath(file: string, label?: string): string {
  if (!file) return '';

  const stem = file
    .replace(/\\/g, '/')
    .replace(CONTENT_PREFIX, '')
    .replace(/\.mdx?$/, '');

  return `${IMAGE_ROOT}/${stem}${label ? `.${label}` : ''}.webp`;
}
