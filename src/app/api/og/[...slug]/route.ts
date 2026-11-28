/**
 * @fileoverview Statically generated OG card of a library page.
 *
 * @module src/app/api/og/[...slug]/route
 * @version 3.0.0
 * @author Typeir
 * @since 3.0.0
 *
 * @example
 * ```
 * GET /api/og/monsters/abominable-avian
 * → 200 image/jpeg
 *
 * GET /api/og/rules/no-such-page
 * → 404 { error: "Not found" }
 * ```
 */

import { isVercel } from '@/lib/deploy/deployEnv';
import {
  cardCacheKey,
  readCachedCard,
  writeCachedCard,
  type CardAddress,
} from '@/lib/seo/og/cardCache';
import { listOgCardParams } from '@/lib/seo/og/cardParams';
import type { OGCardData } from '@/lib/seo/og/data';
import {
  OG_ART_FIT,
  OG_BACKGROUND_FIT,
  readOgImage,
  toOgDataUri,
} from '@/lib/seo/og/imageSource';
import { BACKGROUND_LABEL, mirrorImagePath } from '@/lib/seo/og/mirrorImage';
import type { OgCardParams } from '@/lib/seo/og/ogPath';
import { getPageCardData } from '@/lib/seo/og/pageCard';
import { renderOgCard } from '@/lib/seo/og/renderer';

export const dynamic = 'force-static';

/** Cache-Control header value. */
const CACHE_CONTROL = 'public, max-age=0, must-revalidate';

/** Response header telling whether the card came from the card cache. */
const CACHE_HEADER = 'x-ik-card-cache';

/**
 * Lists the cards rendered at build time.
 *
 * @returns {Promise<OgCardParams[]>} One card per library page, or none on Vercel where cards render on first request.
 */
export async function generateStaticParams(): Promise<OgCardParams[]> {
  if (isVercel()) return [];
  return listOgCardParams();
}

/**
 * Returns the card source version the cache may trust.
 *
 * @returns {string | undefined} `OG_SOURCE_VERSION` in production builds, else undefined so nothing is cached.
 */
function trustedSourceVersion(): string | undefined {
  return process.env.NODE_ENV === 'production'
    ? process.env.OG_SOURCE_VERSION
    : undefined;
}

/**
 * Renders a card from its data and picture bytes.
 *
 * @param {OGCardData} data - Card data.
 * @param {Uint8Array | undefined} image - Entity picture bytes.
 * @param {Uint8Array | undefined} background - Background picture bytes.
 * @returns {Promise<Uint8Array<ArrayBuffer>>} JPEG bytes.
 */
async function renderCard(
  data: OGCardData,
  image: Uint8Array | undefined,
  background: Uint8Array | undefined,
): Promise<Uint8Array<ArrayBuffer>> {
  const [imageUrl, backgroundImageUrl] = await Promise.all([
    toOgDataUri(image, OG_ART_FIT),
    toOgDataUri(background, OG_BACKGROUND_FIT),
  ]);

  return renderOgCard({
    data,
    imageUrl,
    backgroundImageUrl,
    description: data.description,
  });
}

/**
 * Builds the image response.
 *
 * @param {Uint8Array<ArrayBuffer>} jpeg - JPEG bytes.
 * @param {'hit' | 'miss' | 'off'} cache - Card cache outcome.
 * @returns {Response} 200 image response.
 */
function cardResponse(
  jpeg: Uint8Array<ArrayBuffer>,
  cache: 'hit' | 'miss' | 'off',
): Response {
  return new Response(jpeg, {
    headers: {
      'Content-Type': 'image/jpeg',
      'Cache-Control': CACHE_CONTROL,
      [CACHE_HEADER]: cache,
    },
  });
}

/**
 * Serves the OG card of a library page, from the card cache when its inputs are unchanged.
 *
 * @param {Request} _req - Incoming request, unused.
 * @param {{ params: Promise<OgCardParams> }} context - Next.js route context.
 * @returns {Promise<Response>} JPEG image, or a JSON 404 when the page does not exist.
 * @throws {Error} When the page has neither a picture nor a placeholder, or the render fails, so the failure is never cached.
 */
export async function GET(
  _req: Request,
  context: { params: Promise<OgCardParams> },
): Promise<Response> {
  const { slug } = await context.params;

  const data = await getPageCardData(slug);
  if (!data) {
    return Response.json({ error: 'Not found' }, { status: 404 });
  }

  const [image, background] = await Promise.all([
    readOgImage(mirrorImagePath(data.file ?? '')),
    readOgImage(mirrorImagePath(data.file ?? '', BACKGROUND_LABEL)),
  ]);

  if (!image) {
    throw new Error(
      `OG card of ${slug.join('/')} has neither a picture nor a placeholder`,
    );
  }

  const key = cardCacheKey({
    versionHash: data.versionHash,
    sourceVersion: trustedSourceVersion(),
    pictures: [image, background],
  });
  if (!key) return cardResponse(await renderCard(data, image, background), 'off');

  const address: CardAddress = { path: slug.join('/'), key };
  const cached = await readCachedCard(address);
  if (cached) return cardResponse(cached, 'hit');

  const jpeg = await renderCard(data, image, background);
  await writeCachedCard(address, jpeg);
  return cardResponse(jpeg, 'miss');
}
