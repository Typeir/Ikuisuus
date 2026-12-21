/**
 * @fileoverview Builds Next.js Metadata objects for library content pages.
 *
 * @module lib/seo/buildPageMetadata
 * @version 1.0.0
 * @author Typeir
 * @since 2026-04-23
 */

import type { Metadata } from 'next';
import { ogCardRouteFor } from './og/ogPath';
import { DEFAULT_PLACEHOLDER, PLACEHOLDER_DIR } from '../images/placeholder';
import { resolveMetadataBase } from './resolveMetadataBase';
import type { PageSeoInput } from './types';

const SITE_NAME_SUFFIX = '| Library of Ikuisuus';

/** Image used when a page has neither a frontmatter image nor a slug path. */
const DEFAULT_IMAGE = `${PLACEHOLDER_DIR}/${DEFAULT_PLACEHOLDER}.webp`;
const OG_IMAGE_WIDTH = 1200;
const OG_IMAGE_HEIGHT = 630;

/**
 * Appends the site name suffix to a page title.
 *
 * @param {string} title - Page title without site suffix.
 * @returns {string} Full formatted title for `<title>` and `og:title`.
 */
function formatTitle(title: string): string {
  return `${title} ${SITE_NAME_SUFFIX}`;
}

/**
 * Builds the `openGraph` sub-object for a library content page.
 *
 * @param {PageSeoInput} input - SEO input record for the page.
 * @param {string} imageUrl - Resolved root-relative image path.
 * @returns {NonNullable<Metadata['openGraph']>} Open Graph metadata object.
 */
function buildOpenGraph(
  input: PageSeoInput,
  imageUrl: string,
): NonNullable<Metadata['openGraph']> {
  return {
    title: input.title,
    description: input.description,
    url: `/${input.locale}/library/${input.slugPath}`,
    images: [
      {
        url: imageUrl,
        width: OG_IMAGE_WIDTH,
        height: OG_IMAGE_HEIGHT,
        alt: input.imageAlt ?? input.title,
      },
    ],
    type: 'article',
  };
}

/**
 * Builds the `twitter` sub-object for a library content page.
 *
 * @param {PageSeoInput} input - SEO input record for the page.
 * @param {string} imageUrl - Resolved root-relative image path.
 * @returns {NonNullable<Metadata['twitter']>} Twitter Card metadata object.
 */
function buildTwitter(
  input: PageSeoInput,
  imageUrl: string,
): NonNullable<Metadata['twitter']> {
  return {
    card: 'summary_large_image' as const,
    title: input.title,
    description: input.description,
    images: [imageUrl],
  };
}

/**
 * Assembles a full Next.js `Metadata` object for a library content page.
 *
 * @param {PageSeoInput} input - SEO input record for the page.
 * @returns {Metadata} Complete Next.js Metadata object.
 */
export function buildPageMetadata(input: PageSeoInput): Metadata {
  const imageUrl =
    input.image ?? ogCardRouteFor(input.slugPath) ?? DEFAULT_IMAGE;
  return {
    title: formatTitle(input.title),
    description: input.description,
    keywords: input.keywords,
    authors: [
      { name: 'Library of Ikuisuus', url: resolveMetadataBase().origin },
    ],
    publisher: 'Library of Ikuisuus',
    robots: { index: true, follow: true },
    alternates: { canonical: `/${input.locale}/library/${input.slugPath}` },
    openGraph: buildOpenGraph(input, imageUrl),
    twitter: buildTwitter(input, imageUrl),
  };
}
