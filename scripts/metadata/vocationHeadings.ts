/**
 * @fileoverview Finds the features of a vocation or a specialization by their headings.
 *
 * @module scripts/metadata/vocationHeadings
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { ordinal } from '@/modules/library/domain/derive';
import { findBlocks, findComponents } from './golden/findBlocks';
import type { GoldenBlock } from './golden/types';

/**
 * Heading of a page.
 *
 * @property {number} line - Line
 * @property {number} depth - Level, 1 to 6
 * @property {string} name - Text without bold marks
 * @property {number} [level] - Vocation level, on the heading of a leveled feature
 */
export interface PageHeading {
  line: number;
  depth: number;
  name: string;
  level?: number;
}

/**
 * Place of a feature on its page.
 *
 * @property {number} startLine - Line of the heading
 * @property {number} endLine - Last line with text
 * @property {string} heading - Heading with its level
 */
export interface FeaturePlace {
  startLine: number;
  endLine: number;
  heading: string;
}

/**
 * A feature with its level and its place.
 *
 * @property {number} level - Vocation level
 * @property {string} name - Name
 */
export interface LevelFeature extends FeaturePlace {
  level: number;
  name: string;
}

/**
 * Lists the headings of a page.
 *
 * @param {readonly GoldenBlock[]} blocks - Blocks of the page
 * @returns {PageHeading[]} Headings in source order
 */
export function pageHeadings(blocks: readonly GoldenBlock[]): PageHeading[] {
  const levels = new Map(
    findComponents(blocks, 'Feature').flatMap(({ heading, slots }) => {
      const level = Number.parseInt(slots.level?.text ?? '', 10);
      return heading && level > 0 ? [[heading.line, level] as const] : [];
    }),
  );
  return findBlocks(blocks, ({ heading }) => heading !== undefined).flatMap(
    ({ heading }) => {
      if (!heading) return [];
      const { line, depth, text } = heading;
      const level = levels.get(line);
      const name = text.replace(/\*\*/g, '').trim();
      return [{ line, depth, name, ...(level ? { level } : {}) }];
    },
  );
}

/**
 * Measures the section under a heading.
 *
 * @param {PageHeading} heading - Heading
 * @param {readonly PageHeading[]} headings - Headings of the page
 * @param {readonly string[]} lines - Lines of the page
 * @returns {FeaturePlace} Place of the section
 */
function placeOf(
  heading: PageHeading,
  headings: readonly PageHeading[],
  lines: readonly string[],
): FeaturePlace {
  const next = headings.find(
    ({ line, depth }) => line > heading.line && depth <= heading.depth,
  );
  let endLine = next ? next.line - 1 : lines.length;
  while (endLine > heading.line && !lines[endLine - 1].trim()) endLine -= 1;
  return {
    startLine: heading.line,
    endLine,
    heading: heading.level
      ? `${ordinal(heading.level)} Level – ${heading.name}`
      : heading.name,
  };
}

/**
 * Finds the section a feature name heads.
 *
 * @param {readonly PageHeading[]} headings - Headings of the page
 * @param {readonly string[]} lines - Lines of the page
 * @param {string} name - Feature name
 * @returns {FeaturePlace | null} Place, or null when no heading has the name
 */
export function findFeature(
  headings: readonly PageHeading[],
  lines: readonly string[],
  name: string,
): FeaturePlace | null {
  const target = name.replace(/\*\*/g, '').trim().toLowerCase();
  const heading = headings.find((entry) => entry.name.toLowerCase() === target);
  return heading ? placeOf(heading, headings, lines) : null;
}

/**
 * Reads the leveled features of a page.
 *
 * @param {readonly PageHeading[]} headings - Headings of the page
 * @param {readonly string[]} lines - Lines of the page
 * @returns {LevelFeature[]} Features in source order
 */
export function levelFeatures(
  headings: readonly PageHeading[],
  lines: readonly string[],
): LevelFeature[] {
  return headings.flatMap((heading) => {
    const { level, name } = heading;
    if (!level) return [];
    const place = placeOf(heading, headings, lines);
    return [
      {
        level,
        name,
        heading: place.heading,
        startLine: place.startLine,
        endLine: place.endLine,
      },
    ];
  });
}
