/**
 * @fileoverview Finds the named features of a page.
 *
 * @module scripts/metadata/golden/features
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { plain } from '../textUtils';
import { findComponents } from './findBlocks';
import type { GoldenBlock } from './types';
import { proseView, type ProseView } from './views';

/**
 * A named feature and where it stands.
 *
 * @property {string} name - Name without markup
 * @property {number} startLine - First line
 * @property {number} endLine - Last line
 * @property {ProseView} view - Its text
 */
export interface NamedFeature {
  name: string;
  startLine: number;
  endLine: number;
  view: ProseView;
}

/** Components that hold one feature. */
export const FEATURE_COMPONENTS = [
  'Feature',
  'Trait',
  'Curse',
  'Action',
  'Attack',
  'Pool',
];

/** A list item that opens with its name in bold. */
const BOLD_BULLET = /^[-*+]\s+\*\*([^*]+)\.\*\*/;

/** A line that ends the item above it. */
const ITEM_END = /^(?:[-*+]\s|#{1,6}\s|---)/;

/**
 * Finds the feature blocks that have a heading.
 *
 * @param {readonly GoldenBlock[]} blocks - Blocks of the page
 * @returns {NamedFeature[]} Features in source order
 */
export function blockFeatures(blocks: readonly GoldenBlock[]): NamedFeature[] {
  return findComponents(blocks, ...FEATURE_COMPONENTS)
    .filter(({ heading }) => heading !== undefined && heading.depth > 1)
    .map((block) => ({
      name: plain(block.heading?.text ?? ''),
      startLine: block.line,
      endLine: block.endLine,
      view: proseView([block]),
    }));
}

/**
 * Finds the list items that open with a name in bold.
 *
 * @param {readonly GoldenBlock[]} blocks - Blocks of the page
 * @param {readonly string[]} lines - Lines of the page
 * @returns {NamedFeature[]} Features in source order
 */
export function bulletFeatures(
  blocks: readonly GoldenBlock[],
  lines: readonly string[],
): NamedFeature[] {
  return lines.flatMap((line, index) => {
    const name = line.match(BOLD_BULLET)?.[1].trim();
    if (!name) return [];
    let next = index + 1;
    while (next < lines.length && !ITEM_END.test(lines[next])) next += 1;
    while (next > index + 1 && !lines[next - 1].trim()) next -= 1;
    const range = { from: index + 1, to: next };
    return [
      {
        name,
        startLine: range.from,
        endLine: range.to,
        view: proseView(blocks, range),
      },
    ];
  });
}
