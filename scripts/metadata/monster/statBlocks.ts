/**
 * @fileoverview Finds the stat blocks of a page with their titles and images.
 *
 * @module scripts/metadata/monster/statBlocks
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { findBlocks, findComponents } from '../golden/findBlocks';
import type { GoldenBlock } from '../golden/types';
import { SLUG, TEXT } from '../parsingPatterns';
import { plain } from '../textUtils';
import { STAT_COMPONENTS } from './outline';

/**
 * A stat block of a page.
 *
 * @property {GoldenBlock} block - Monster or statlet
 * @property {string} title - Title, empty when the page gives none
 * @property {string} anchor - Slug of the title
 * @property {boolean} isObject - Whether it is an object, not a creature
 * @property {string} [image] - Image source
 */
export interface StatBlock {
  block: GoldenBlock;
  title: string;
  anchor: string;
  isObject: boolean;
  image?: string;
}

/**
 * Slug of a title.
 *
 * @param {string} title - Title
 * @returns {string} Slug
 */
function anchorOf(title: string): string {
  return title
    .toLowerCase()
    .replace(SLUG.nonAlphaKeepSpaces, '')
    .replace(TEXT.whitespaceCollapse, '-')
    .replace(SLUG.multiHyphens, '-')
    .replace(SLUG.singleEdgeHyphens, '');
}

/**
 * Title of a stat block: a statlet's own heading, or the last page heading above a monster.
 *
 * @param {readonly GoldenBlock[]} blocks - Blocks of the page
 * @param {GoldenBlock} block - Stat block
 * @returns {string} Title
 */
function titleOf(blocks: readonly GoldenBlock[], block: GoldenBlock): string {
  if (block.component === 'Statlet') return plain(block.heading?.text ?? '');
  const above = findBlocks(
    blocks,
    ({ component, heading }) =>
      !STAT_COMPONENTS.includes(component ?? '') &&
      heading !== undefined &&
      heading.depth <= 3 &&
      heading.line < block.line,
  );
  return plain(above[above.length - 1]?.heading?.text ?? '');
}

/**
 * Finds the stat blocks of a page.
 *
 * @param {readonly GoldenBlock[]} blocks - Blocks of the page
 * @returns {StatBlock[]} Stat blocks in reading order
 */
export function findStatBlocks(blocks: readonly GoldenBlock[]): StatBlock[] {
  const images = findComponents(blocks, 'BlendedImage', 'Image').filter(
    ({ attributes }) => typeof attributes.src === 'string',
  );
  const lastImage = (from: number, to: number): string | undefined =>
    images
      .filter(({ line }) => line > from && line < to)
      .map(({ attributes }) => String(attributes.src))
      .pop();

  const found = findComponents(blocks, ...STAT_COMPONENTS);
  const creatures = found.filter(
    ({ component, attributes }) =>
      component === 'Monster' || attributes.kind === 'creature',
  );
  return found.map((block) => {
    const title = titleOf(blocks, block);
    const at = creatures.indexOf(block);
    const image =
      at === -1
        ? undefined
        : (lastImage(creatures[at - 1]?.line ?? 0, block.line) ??
          lastImage(0, creatures[0].line));
    return {
      block,
      title,
      anchor: anchorOf(title),
      isObject: at === -1,
      ...(image ? { image } : {}),
    };
  });
}
