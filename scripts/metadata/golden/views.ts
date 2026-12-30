/**
 * @fileoverview Text of golden blocks, as the projections and extractors read it.
 *
 * @module scripts/metadata/golden/views
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import type { ClauseBody, EffectTerm } from '@/lib/rules-grammar';
import { plain } from '../textUtils';
import { findBlocks } from './findBlocks';
import type { GoldenBlock, GoldenRecord, GoldenSentence } from './types';

/**
 * Text the tag extractors read.
 *
 * @property {string} text - Slots, headings and prose as markdown
 * @property {string} loose - Slots, headings and the sentences the grammar did not read
 * @property {string[]} stated - Tags the clauses give
 */
export interface ProseView {
  text: string;
  loose: string;
  stated: string[];
}

/**
 * Part of a file, by line.
 *
 * @property {number} from - First line
 * @property {number} to - Last line
 */
export interface LineRange {
  from: number;
  to: number;
}

/** Underscore of an emphasis; it hides the word beside it from a word boundary. */
const EMPHASIS_MARK = /(?<!\w)_|_(?!\w)/g;

/** The whole file. */
const EVERYWHERE: LineRange = { from: 0, to: Number.POSITIVE_INFINITY };

/**
 * Collects the effects a clause states.
 *
 * @param {ClauseBody} clause - Clause
 * @returns {EffectTerm[]} Effects in the order of the clause
 */
export function effectsOf(clause: ClauseBody): EffectTerm[] {
  const parts: Array<EffectTerm | undefined> = [
    'lead' in clause ? clause.lead : undefined,
    'condition' in clause ? clause.condition : undefined,
    'when' in clause ? clause.when : undefined,
    'outcome' in clause ? clause.outcome?.effect : undefined,
    'effect' in clause ? clause.effect : undefined,
    'rolls' in clause ? clause.rolls : undefined,
  ];
  return parts.filter((part): part is EffectTerm => part !== undefined);
}

/**
 * Derives the save, damage and condition tags of a clause.
 *
 * @param {ClauseBody} clause - Clause
 * @returns {string[]} Tags
 */
export function clauseTags(clause: ClauseBody): string[] {
  const effects = effectsOf(clause);
  return [
    ...(clause.rule === 'save' ? [`save:${clause.stat}`] : []),
    ...('having' in clause ? (clause.having ?? []) : []).map(
      (name) => `condition:${name}`,
    ),
    ...effects.flatMap((effect) => [
      ...effect.saves.map((stat) => `save:${stat}`),
      ...[...effect.conditions, ...(effect.having ?? [])].map((name) => `condition:${name}`),
      ...effect.damage.flatMap(({ types }) =>
        types.map((type) => `damage:${type}`),
      ),
    ]),
  ];
}

/**
 * Lists the sentences of blocks in reading order.
 *
 * @param {readonly GoldenBlock[]} blocks - Blocks
 * @returns {GoldenSentence[]} Sentences, child blocks included
 */
export function sentencesOf(blocks: readonly GoldenBlock[]): GoldenSentence[] {
  return blocks.flatMap((block) => [
    ...block.prose.flatMap((prose) => prose.sentences),
    ...sentencesOf(block.blocks),
  ]);
}

/**
 * Writes the headings and prose of blocks, each text line at its source line.
 *
 * @param {readonly GoldenBlock[]} blocks - Blocks
 * @returns {string[]} Lines; index 0 is line 1
 */
export function sourceLines(blocks: readonly GoldenBlock[]): string[] {
  const rows: string[] = [];
  const put = (line: number, text: string): void => {
    text.split('\n').forEach((part, offset) => {
      const at = line - 1 + offset;
      while (rows.length <= at) rows.push('');
      rows[at] = [rows[at], part].filter(Boolean).join(' ');
    });
  };
  const visit = (block: GoldenBlock): void => {
    if (block.heading) {
      const { line, depth, text, underlined } = block.heading;
      put(
        line,
        underlined ? `${text}\n---` : `${'#'.repeat(depth)} ${text}`,
      );
    }
    for (const prose of block.prose) put(prose.line, prose.text);
    block.blocks.forEach(visit);
  };
  blocks.forEach(visit);
  return rows;
}

/**
 * Builds the text the tag extractors read.
 *
 * @param {readonly GoldenBlock[]} blocks - Blocks
 * @param {LineRange} [range] - Part of the file to read
 * @returns {ProseView} The view
 */
export function proseView(
  blocks: readonly GoldenBlock[],
  range: LineRange = EVERYWHERE,
): ProseView {
  const text: string[] = [];
  const loose: string[] = [];
  const stated = new Set<string>();
  const inside = (line: number): boolean =>
    line >= range.from && line <= range.to;
  const both = (line: string): void => {
    text.push(line);
    loose.push(line);
  };

  const visit = (block: GoldenBlock): void => {
    if (block.heading && inside(block.heading.line)) {
      both(`${'#'.repeat(block.heading.depth)} ${block.heading.text}`);
    }
    if (inside(block.line)) {
      for (const [name, slot] of Object.entries(block.slots)) {
        both(`${name} = ${slot.text}`);
      }
    }
    for (const prose of block.prose) {
      text.push(
        ...prose.text
          .replace(EMPHASIS_MARK, '')
          .split('\n')
          .filter((_, offset) => inside(prose.line + offset)),
      );
      for (const sentence of prose.sentences) {
        if (!inside(sentence.line)) continue;
        if (sentence.clause) {
          clauseTags(sentence.clause).forEach((tag) => stated.add(tag));
        } else {
          loose.push(sentence.source ?? sentence.text);
        }
      }
    }
    block.blocks.forEach(visit);
  };
  blocks.forEach(visit);
  return { text: text.join('\n'), loose: loose.join('\n'), stated: [...stated] };
}

/**
 * Title of a page: its first level-one heading.
 *
 * @param {readonly GoldenBlock[]} blocks - Blocks of the page
 * @returns {string} Title without markup, empty when the page has none
 */
export function pageTitle(blocks: readonly GoldenBlock[]): string {
  const [title] = findBlocks(blocks, ({ heading }) => heading?.depth === 1);
  return title?.heading ? plain(title.heading.text) : '';
}

/**
 * Source of the last image on a page.
 *
 * @param {readonly GoldenBlock[]} blocks - Blocks of the page
 * @returns {string | undefined} Image source
 */
export function findImage(blocks: readonly GoldenBlock[]): string | undefined {
  const images = findBlocks(
    blocks,
    ({ component, attributes }) =>
      (component === 'BlendedImage' || component === 'Image') &&
      typeof attributes.src === 'string',
  );
  return images[images.length - 1]?.attributes.src as string | undefined;
}

/**
 * Source book the frontmatter declares.
 *
 * @param {GoldenRecord} golden - Golden record
 * @returns {string | undefined} Source book
 */
export function sourceOfRecord({
  frontmatter,
}: GoldenRecord): string | undefined {
  return typeof frontmatter.source === 'string'
    ? frontmatter.source.trim()
    : undefined;
}
