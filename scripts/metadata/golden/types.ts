/**
 * @fileoverview The golden record: one content file as its syntax tree states it.
 *
 * @module scripts/metadata/golden/types
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import type {
  ClauseBody,
  DiceValue,
  KeywordValue,
  UnitValue,
} from '@/lib/rules-grammar';

/**
 * Typed values a part of the page holds.
 *
 * @property {DiceValue[]} [dice] - Dice in order
 * @property {UnitValue[]} [units] - Measures in order
 * @property {KeywordValue[]} [keywords] - Keyword references in order
 */
export interface GoldenValues {
  dice?: DiceValue[];
  units?: UnitValue[];
  keywords?: KeywordValue[];
}

/**
 * Value of one slot.
 *
 * @property {string} text - Value as markdown with canonical shortcodes
 */
export interface GoldenSlot extends GoldenValues {
  text: string;
}

/**
 * One sentence of the prose.
 *
 * @property {number} line - Line the sentence starts on
 * @property {string} text - Clean text; each dice, unit and keyword is one placeholder
 * @property {string} [source] - Text with canonical shortcodes and no cited names, when it differs
 * @property {ClauseBody} [clause] - What the grammar read; absent for an unparsed sentence
 */
export interface GoldenSentence {
  line: number;
  text: string;
  source?: string;
  clause?: ClauseBody;
}

/**
 * One paragraph, list, table or quote.
 *
 * @property {number} line - First line
 * @property {string} text - Markdown with canonical shortcodes, one text line per source line
 * @property {GoldenSentence[]} sentences - Its sentences
 */
export interface GoldenProse {
  line: number;
  text: string;
  sentences: GoldenSentence[];
}

/**
 * Heading of a block or a section.
 *
 * @property {number} line - Line
 * @property {number} depth - Level, 1 to 6
 * @property {string} text - Heading as markdown with canonical shortcodes
 * @property {string} [aside] - Text of the element written beside the heading
 * @property {true} [underlined] - Set when a rule on the next line makes the text a heading
 */
export interface GoldenHeading {
  line: number;
  depth: number;
  text: string;
  aside?: string;
  underlined?: true;
}

/**
 * One component, or one stretch of page under a heading.
 *
 * @property {string | null} component - Component name, null for plain page text
 * @property {number} line - First line
 * @property {number} endLine - Last line
 * @property {GoldenHeading} [heading] - First heading inside
 * @property {Record<string, GoldenSlot>} slots - Slots by schema name
 * @property {Record<string, string | true>} attributes - Attributes that are not slots
 * @property {GoldenProse[]} prose - Own prose, child blocks left out
 * @property {GoldenBlock[]} blocks - Child blocks in source order
 */
export interface GoldenBlock extends GoldenValues {
  component: string | null;
  line: number;
  endLine: number;
  heading?: GoldenHeading;
  slots: Record<string, GoldenSlot>;
  attributes: Record<string, string | true>;
  prose: GoldenProse[];
  blocks: GoldenBlock[];
}

/**
 * One content file.
 *
 * @property {string} kind - Content kind
 * @property {string} slug - Slug of the file
 * @property {Record<string, unknown>} frontmatter - Frontmatter data
 * @property {Record<string, GoldenSlot>} slots - Slots of the host element
 * @property {GoldenBlock[]} blocks - Blocks of the page in source order
 */
export interface GoldenRecord {
  kind: string;
  slug: string;
  frontmatter: Record<string, unknown>;
  slots: Record<string, GoldenSlot>;
  blocks: GoldenBlock[];
}

/**
 * Fault the schema finds in a file that compiles.
 *
 * @property {number} line - Line
 * @property {string} message - What is wrong
 */
export interface GoldenProblem {
  line: number;
  message: string;
}
