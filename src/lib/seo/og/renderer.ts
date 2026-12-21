/**
 * @fileoverview Renders an OG card to JPEG bytes.
 *
 * @module lib/seo/og/renderer
 * @version 1.0.0
 * @author Typeir
 * @since 2026-04-23
 */

import { openRaw, toJpeg } from '@/lib/raster';
import { Resvg } from '@resvg/resvg-js';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import React from 'react';
import satori from 'satori';
import type { OGTemplateProps } from './OGTemplate';
import { OGTemplate } from './OGTemplate';
import { OG_HEIGHT, OG_WIDTH } from './tokens';

/** Module-level cache for local font binaries, keyed by file name. */
const localFontCache = new Map<string, ArrayBuffer>();

/**
 * Reads a font from `public/fonts`.
 *
 * @param {string} fileName - File name inside `public/fonts`
 * @returns {Promise<ArrayBuffer>} Raw font binary satori can parse
 */
async function loadLocalFont(fileName: string): Promise<ArrayBuffer> {
  const cached = localFontCache.get(fileName);
  if (cached) return cached;

  const bytes = await fs.readFile(
    path.join(process.cwd(), 'public', 'fonts', fileName),
  );
  const buffer = bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength,
  ) as ArrayBuffer;
  localFontCache.set(fileName, buffer);
  return buffer;
}

/**
 * Returns satori font descriptors for the card
 *
 * @returns {Promise<import('satori').Font[]>} Array of satori font configs
 */
async function loadFonts(): Promise<import('satori').Font[]> {
  const [junicodeRegular, junicodeBold, empyrean, inter] = await Promise.all([
    loadLocalFont('JunicodeOG-Regular.ttf'),
    loadLocalFont('JunicodeOG-Bold.ttf'),
    loadLocalFont('EmpyreanInitialemOG.otf'),
    loadLocalFont('InterOG-Regular.ttf'),
  ]);

  return [
    { name: 'Junicode', data: junicodeRegular, weight: 400, style: 'normal' },
    { name: 'Junicode', data: junicodeBold, weight: 700, style: 'normal' },
    { name: 'Empyrean Initialem', data: empyrean, weight: 400, style: 'normal' },
    { name: 'Inter', data: inter, weight: 400, style: 'normal' },
  ];
}

/**
 * Renders an OG card to JPEG bytes.
 *
 * @param {OGTemplateProps} props - Data and optional image URL for the card
 * @returns {Promise<Uint8Array<ArrayBuffer>>} JPEG image data
 */
export async function renderOgCard(
  props: OGTemplateProps,
): Promise<Uint8Array<ArrayBuffer>> {
  const fonts = await loadFonts();

  const element = React.createElement(OGTemplate, props);

  const svg = await satori(element, {
    width: OG_WIDTH,
    height: OG_HEIGHT,
    fonts,
  });

  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: OG_WIDTH },
    font: { loadSystemFonts: false },
  });

  const { pixels, width, height } = resvg.render();
  const jpeg = await toJpeg(openRaw(pixels, { width, height }));

  return new Uint8Array(jpeg);
}
