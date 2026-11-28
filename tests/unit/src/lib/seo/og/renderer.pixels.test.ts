/**
 * @fileoverview Renders real OG cards through satori, resvg and sharp and checks the pixels.
 *
 * @module tests/unit/src/lib/seo/og/renderer.pixels.test
 */

import sharp from 'sharp';
import { describe, expect, it } from 'vitest';

import {
  OG_ART_FIT,
  OG_BACKGROUND_FIT,
  toOgDataUri,
} from '@/lib/seo/og/imageSource';
import { renderOgCard } from '@/lib/seo/og/renderer';

const RENDER_TIMEOUT = 30_000;
const CARD_BACKGROUND = [17, 18, 23];
const JPEG_TOLERANCE = 6;

const data = {
  slug: 'abominable-avian',
  title: 'Abominable Avian',
  creatureType: 'aberration',
  description: 'Discarded flesh born from great Silent Ones.',
};

/**
 * Builds a flat opaque picture.
 *
 * @param {number} width - Width in px.
 * @param {number} height - Height in px.
 * @param {{ r: number; g: number; b: number }} colour - Fill colour.
 * @returns {Promise<Uint8Array>} PNG bytes.
 */
async function flat(
  width: number,
  height: number,
  colour: { r: number; g: number; b: number },
): Promise<Uint8Array> {
  const png = await sharp({
    create: { width, height, channels: 4, background: { ...colour, alpha: 1 } },
  })
    .png()
    .toBuffer();
  return new Uint8Array(png);
}

/**
 * Reads one pixel of an encoded card.
 *
 * @param {Uint8Array} card - Encoded card bytes.
 * @param {number} x - Column in px.
 * @param {number} y - Row in px.
 * @returns {Promise<number[]>} Red, green and blue.
 */
async function pixel(card: Uint8Array, x: number, y: number): Promise<number[]> {
  const { data: raw, info } = await sharp(Buffer.from(card))
    .raw()
    .toBuffer({ resolveWithObject: true });
  const at = (y * info.width + x) * info.channels;
  return [raw[at]!, raw[at + 1]!, raw[at + 2]!];
}

/**
 * Tells whether two colours are within the JPEG tolerance on every channel.
 *
 * @param {number[]} actual - Measured colour.
 * @param {number[]} expected - Wanted colour.
 * @returns {boolean} True when every channel is close.
 */
function near(actual: number[], expected: number[]): boolean {
  return actual.every(
    (value, index) => Math.abs(value - expected[index]!) <= JPEG_TOLERANCE,
  );
}

describe('renderOgCard, real pixels', () => {
  it(
    'renders a 1200x630 opaque JPEG on the card background',
    async () => {
      const card = await renderOgCard({ data, description: data.description });
      const meta = await sharp(Buffer.from(card)).metadata();

      expect(meta.format).toBe('jpeg');
      expect([meta.width, meta.height, meta.channels]).toEqual([1200, 630, 3]);
      expect(near(await pixel(card, 5, 620), CARD_BACKGROUND)).toBe(true);
    },
    RENDER_TIMEOUT,
  );

  it(
    'draws the title, so the text panel is not flat background',
    async () => {
      const card = await renderOgCard({ data });
      const { data: raw, info } = await sharp(Buffer.from(card))
        .extract({ left: 150, top: 100, width: 400, height: 70 })
        .raw()
        .toBuffer({ resolveWithObject: true });

      let bright = 0;
      for (let at = 0; at < raw.length; at += info.channels) {
        if (raw[at + 1]! > 150) bright++;
      }
      expect(bright).toBeGreaterThan(500);
    },
    RENDER_TIMEOUT,
  );

  it(
    'draws the art picture at the right of the card',
    async () => {
      const art = await flat(400, 400, { r: 220, g: 20, b: 20 });
      const card = await renderOgCard({
        data,
        imageUrl: await toOgDataUri(art, OG_ART_FIT),
      });

      const [red, green, blue] = await pixel(card, 846, 315);
      expect(red).toBeGreaterThan(180);
      expect(green).toBeLessThan(70);
      expect(blue).toBeLessThan(70);
    },
    RENDER_TIMEOUT,
  );

  it(
    'draws the background picture faintly across the card',
    async () => {
      const backdrop = await flat(300, 300, { r: 255, g: 255, b: 255 });
      const plain = await renderOgCard({ data });
      const tinted = await renderOgCard({
        data,
        backgroundImageUrl: await toOgDataUri(backdrop, OG_BACKGROUND_FIT),
      });

      const before = await pixel(plain, 5, 620);
      const after = await pixel(tinted, 5, 620);
      expect(after[0]! - before[0]!).toBeGreaterThan(15);
      expect(after[0]!).toBeLessThan(80);
    },
    RENDER_TIMEOUT,
  );
});
