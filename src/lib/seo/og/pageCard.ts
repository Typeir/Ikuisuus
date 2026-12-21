/**
 * @fileoverview Resolves the OG card data of any library page.
 *
 * @module lib/seo/og/pageCard
 * @version 1.0.0
 * @author Typeir
 * @since 2026-11-28
 */

import { fnv1a32 } from '@/lib/metadata/contentHash';
import {
  contentTypeFromFrontmatter,
  resolveContentType,
  suffixOf,
} from '@/lib/metadata/contentTypes';
import { extractDescriptionFromMdx } from '@/lib/seo/extractDescription';
import {
  extractH1FromMdx,
  slugSegmentToTitle,
} from '@/modules/library/application/use-cases/buildLibraryMetadata';
import { fetchContent } from '@/modules/library/infrastructure/content/fetchContent';
import matter from 'gray-matter';
import { getOgCardData, type OGCardData } from './data';
import { getSupportedOgTypes } from './ogTypes';

/** Locale the cards are drawn in. */
const CARD_LOCALE = 'en';

/**
 * Frontmatter fields a card reads.
 *
 * @interface CardFrontmatter
 * @property {string} [title] - Page title.
 * @property {string} [description] - Page description.
 * @property {string} [contentType] - Declared content type of a `.sheet` file.
 */
interface CardFrontmatter {
  title?: string;
  description?: string;
  contentType?: string;
}

/**
 * Loads the typed card of a page from its metadata record.
 *
 * @param {string} file - Content file the page renders.
 * @param {CardFrontmatter} frontmatter - Parsed frontmatter.
 * @param {string} slug - Last slug segment.
 * @returns {Promise<OGCardData | null>} Typed card data, or null when the page has no record of a card type.
 */
async function typedCard(
  file: string,
  frontmatter: CardFrontmatter,
  slug: string,
): Promise<OGCardData | null> {
  const contentType = cardType(file, frontmatter);
  return contentType ? getOgCardData(contentType, slug) : null;
}

/**
 * Names the card type of a page.
 *
 * @param {string} file - Content file the page renders.
 * @param {CardFrontmatter} frontmatter - Parsed frontmatter.
 * @returns {string | null} Content type that has typed cards, or null for a page drawn as a default card.
 */
function cardType(file: string, frontmatter: CardFrontmatter): string | null {
  const contentType =
    resolveContentType(file) ??
    contentTypeFromFrontmatter(frontmatter.contentType);
  return contentType && getSupportedOgTypes().includes(contentType)
    ? contentType
    : null;
}

/**
 * Builds the default card of a page from its own text.
 *
 * @param {string} file - Content file the page renders.
 * @param {string} raw - Raw file text, frontmatter included.
 * @param {string} slug - Last slug segment.
 * @returns {OGCardData} Card with title, description, taxonomy label and a hash of the text.
 */
function defaultCard(file: string, raw: string, slug: string): OGCardData {
  const { data, content } = matter(raw);
  const frontmatter = data as CardFrontmatter;

  return {
    slug,
    title:
      frontmatter.title ?? extractH1FromMdx(raw) ?? slugSegmentToTitle(slug),
    file,
    versionHash: fnv1a32(raw),
    subLabel: suffixOf(file) ?? undefined,
    description:
      frontmatter.description ?? extractDescriptionFromMdx(content) ?? undefined,
  };
}

/**
 * Resolves the card data of a library page.
 *
 * @param {string[]} slugSegments - Library slug path segments.
 * @returns {Promise<OGCardData | null>} Typed card when the page has one, else the default card; null when the page does not exist.
 * @throws {Error} When the metadata lookup fails, so a database fault never ships as a default card.
 */
export async function getPageCardData(
  slugSegments: string[],
): Promise<OGCardData | null> {
  const slug = slugSegments[slugSegments.length - 1];
  if (!slug) return null;

  const result = await fetchContent(CARD_LOCALE, slugSegments.join('/'));
  if (!result) return null;

  const frontmatter = matter(result.content).data as CardFrontmatter;
  const typed = await typedCard(result.resolvedPath, frontmatter, slug);

  return typed
    ? { ...typed, file: result.resolvedPath }
    : defaultCard(result.resolvedPath, result.content, slug);
}
