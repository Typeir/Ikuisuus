/**
 * @fileoverview Searches the blocks of a golden record.
 *
 * @module scripts/metadata/golden/findBlocks
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import type { GoldenBlock } from './types';

/**
 * Finds the blocks that match, outermost first.
 *
 * @param {readonly GoldenBlock[]} blocks - Blocks to search
 * @param {(block: GoldenBlock) => boolean} matches - Whether a block counts
 * @returns {GoldenBlock[]} Matches in source order
 */
export function findBlocks(
  blocks: readonly GoldenBlock[],
  matches: (block: GoldenBlock) => boolean,
): GoldenBlock[] {
  return blocks.flatMap((block) => [
    ...(matches(block) ? [block] : []),
    ...findBlocks(block.blocks, matches),
  ]);
}

/**
 * Finds the blocks of a component.
 *
 * @param {readonly GoldenBlock[]} blocks - Blocks to search
 * @param {...string} components - Component names
 * @returns {GoldenBlock[]} Matches in source order
 */
export function findComponents(
  blocks: readonly GoldenBlock[],
  ...components: string[]
): GoldenBlock[] {
  return findBlocks(
    blocks,
    ({ component }) => component !== null && components.includes(component),
  );
}
