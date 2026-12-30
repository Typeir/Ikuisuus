/**
 * @fileoverview Finds the target of a rendered keyword.
 *
 * @module lib/md/keywordResolution
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

/**
 * Where a keyword points.
 *
 * @property {string} href - Locale-relative route and anchor
 * @property {string} templateId - Id of the shard that defines it
 * @property {string} heading - Heading text of the defining section
 */
export interface KeywordResolution {
  href: string;
  templateId: string;
  heading: string;
}

/** Targets by reference, `namespace;value` or a bare value. */
export type KeywordResolutions = Record<string, KeywordResolution>;

/**
 * Finds the target of a keyword.
 *
 * @param {{ term: string; namespace?: string }} keyword - Props the page gives it
 * @param {KeywordResolutions} resolutions - Targets
 * @returns {KeywordResolution | undefined} Target, or undefined when nothing defines it
 */
export function resolveKeyword(
  { term, namespace }: { term: string; namespace?: string },
  resolutions: KeywordResolutions,
): KeywordResolution | undefined {
  return resolutions[namespace ? `${namespace};${term}` : term];
}
