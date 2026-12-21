/**
 * @fileoverview Resolves the placeholder picture for a library image that has no art yet.
 *
 * @module lib/images/placeholder
 * @version 1.0.0
 * @author Typeir
 * @since 2026-11-28
 */

import { CONTENT_SUFFIXES } from '@/lib/constants/content';
import { getPublicFolder } from '@/lib/utils/getPublicFolder';
import { access } from 'fs/promises';
import path from 'path';

/** Public folder that holds the placeholder pictures. */
export const PLACEHOLDER_DIR = '/library/images/_placeholders';

/** Placeholder used when the image names no known taxonomy. */
export const DEFAULT_PLACEHOLDER = 'default';

/** Image label that never falls back to the taxonomy picture. */
const BACKGROUND_LABEL = 'background';

/** Taxonomy suffixes without their leading dot. */
const TAXONOMIES: ReadonlySet<string> = new Set(
  CONTENT_SUFFIXES.map((suffix) => suffix.slice(1)),
);

/**
 * Splits an image file name into taxonomy and label.
 *
 * @param {string} publicPath - Root-relative image path, e.g. `/library/images/monsters/albedo.sheet.rear.webp`.
 * @returns {{ taxonomy: string | null; label: string }} Taxonomy suffix or null, and the label or an empty string.
 */
function parseImageName(publicPath: string): {
  taxonomy: string | null;
  label: string;
} {
  const segments = path.posix.basename(publicPath).split('.').slice(1, -1);
  const index = segments.findIndex((segment) => TAXONOMIES.has(segment));
  if (index === -1) return { taxonomy: null, label: segments.join('.') };

  return {
    taxonomy: segments[index]!,
    label: segments.slice(index + 1).join('.'),
  };
}

/**
 * Lists the placeholder pictures that may stand in for an image, best first.
 *
 * @param {string} publicPath - Root-relative image path.
 * @returns {string[]} Root-relative `.webp` paths; a `background` image lists only background placeholders.
 *
 * @example
 * placeholderCandidates('/library/images/monsters/albedo.sheet.rear.webp');
 * // ['.../_placeholders/sheet.rear.webp', '.../_placeholders/sheet.webp', '.../_placeholders/default.webp']
 */
export function placeholderCandidates(publicPath: string): string[] {
  const { taxonomy, label } = parseImageName(publicPath);
  const names =
    label === BACKGROUND_LABEL
      ? [taxonomy ? `${taxonomy}.${label}` : null, label]
      : [
          taxonomy && label ? `${taxonomy}.${label}` : null,
          taxonomy,
          DEFAULT_PLACEHOLDER,
        ];

  return names
    .filter((name): name is string => name !== null)
    .map((name) => `${PLACEHOLDER_DIR}/${name}.webp`);
}

/**
 * Resolves the absolute path of a root-relative public path.
 *
 * @param {string} publicPath - Root-relative path.
 * @returns {string} Absolute path inside the public folder.
 */
export function publicFilePath(publicPath: string): string {
  return path.join(getPublicFolder(), ...publicPath.split('/').filter(Boolean));
}

/**
 * Whether a file exists.
 *
 * @param {string} absolute - Absolute file path.
 * @returns {Promise<boolean>} True when the file can be accessed.
 */
async function exists(absolute: string): Promise<boolean> {
  try {
    await access(absolute);
    return true;
  } catch {
    return false;
  }
}

/**
 * Finds the first placeholder picture on disk for an image.
 *
 * @param {string} publicPath - Root-relative image path.
 * @returns {Promise<string | undefined>} Root-relative placeholder path, or undefined when none exists.
 */
export async function resolvePlaceholder(
  publicPath: string,
): Promise<string | undefined> {
  for (const candidate of placeholderCandidates(publicPath)) {
    if (await exists(publicFilePath(candidate))) return candidate;
  }
  return undefined;
}
