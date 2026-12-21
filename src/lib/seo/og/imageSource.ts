/**
 * @fileoverview Loads OG card source images from the public folder.
 *
 * @module lib/seo/og/imageSource
 * @version 2.0.0
 * @author Typeir
 * @since 2026-11-28
 */

import { publicFilePath, resolvePlaceholder } from '@/lib/images/placeholder';
import { coverBox, fitInside, toPngDataUri } from '@/lib/raster';
import { getPublicFolder } from '@/lib/utils/getPublicFolder';
import { readFile } from 'fs/promises';
import path from 'path';
import { OG_HEIGHT, OG_WIDTH } from './tokens';

/**
 * Box a card draws one image in.
 *
 * @interface OgImageFit
 * @property {'inside' | 'cover'} mode - `inside` keeps the whole image, `cover` fills the box and crops.
 * @property {number} width - Box width in px.
 * @property {number} height - Box height in px.
 */
export interface OgImageFit {
  mode: 'inside' | 'cover';
  width: number;
  height: number;
}

/** Box of the entity picture on the card. */
export const OG_ART_FIT: OgImageFit = { mode: 'inside', width: 820, height: 820 };

/** Box of the full-bleed background picture on the card. */
export const OG_BACKGROUND_FIT: OgImageFit = {
  mode: 'cover',
  width: OG_WIDTH,
  height: OG_HEIGHT,
};

/**
 * Reads a public asset from disk.
 *
 * @param {string} publicPath - Root-relative asset path, e.g. `/library/images/monsters/x.sheet.webp`.
 * @returns {Promise<Uint8Array | undefined>} File bytes, or undefined when missing or outside the public folder.
 */
async function readPublicFile(
  publicPath: string,
): Promise<Uint8Array | undefined> {
  const root = getPublicFolder();
  const absolute = publicFilePath(path.posix.normalize(`/${publicPath}`));
  if (!absolute.startsWith(root + path.sep)) return undefined;

  try {
    return await readFile(absolute);
  } catch {
    return undefined;
  }
}

/**
 * Reads the bytes of a card image, or of its placeholder.
 *
 * @param {string} publicPath - Root-relative asset path; empty for no image.
 * @returns {Promise<Uint8Array | undefined>} Image bytes, else placeholder bytes, else undefined.
 */
export async function readOgImage(
  publicPath: string,
): Promise<Uint8Array | undefined> {
  if (!publicPath) return undefined;

  const local = await readPublicFile(publicPath);
  if (local) return local;

  const placeholder = await resolvePlaceholder(publicPath);
  return placeholder ? readPublicFile(placeholder) : undefined;
}

/**
 * Resizes image bytes to the size the card draws them at and returns a PNG data URI.
 *
 * @param {Uint8Array | undefined} bytes - Image bytes in any format sharp reads.
 * @param {OgImageFit} fit - Box the card draws the image in.
 * @returns {Promise<string | undefined>} PNG data URI, or undefined for no bytes.
 * @throws {Error} When the bytes are not a decodable image, so a broken picture never yields a card.
 */
export async function toOgDataUri(
  bytes: Uint8Array | undefined,
  fit: OgImageFit,
): Promise<string | undefined> {
  if (!bytes) return undefined;

  const source = Buffer.from(bytes);
  const sized =
    fit.mode === 'cover' ? coverBox(source, fit) : fitInside(source, fit);
  return toPngDataUri(sized, true);
}
