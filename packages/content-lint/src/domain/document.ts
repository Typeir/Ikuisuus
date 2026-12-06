/**
 * @fileoverview Shape of a content file after scanning, before any rule runs.
 * @module domain/document
 * @author Typeir
 * @version 1.0.0
 * @since 2026-11-29
 */
import type { ParsedDiceExpression } from '../grammar/diceExpression.ts';
import type { KeywordReference } from '../grammar/keywordExpression.ts';
import type { ParsedUnitExpression } from '../grammar/unitExpression.ts';
import type { Span } from './diagnostic.ts';

/** Part of a file an offset sits in. */
export type Region = 'body' | 'heading' | 'attribute' | 'frontmatter' | 'code' | 'markup';

/**
 * A `[# ... #]` block.
 *
 * @interface KeywordToken
 * @property {'keyword'} kind - Token discriminator
 * @property {Span} span - Range of the whole block
 * @property {string} inner - Text between the delimiters
 * @property {Region} region - Part of the file holding it
 * @property {KeywordReference | null} reference - Parsed parts, null when malformed
 */
export interface KeywordToken {
  kind: 'keyword';
  span: Span;
  inner: string;
  region: Region;
  reference: KeywordReference | null;
}

/**
 * A `[% ... %]` block.
 *
 * @interface DiceToken
 * @property {'dice'} kind - Token discriminator
 * @property {Span} span - Range of the whole block
 * @property {string} inner - Text between the delimiters
 * @property {Region} region - Part of the file holding it
 * @property {ParsedDiceExpression | null} parsed - Parsed parts, null when malformed
 */
export interface DiceToken {
  kind: 'dice';
  span: Span;
  inner: string;
  region: Region;
  parsed: ParsedDiceExpression | null;
}

/**
 * A `[= ... =]` block.
 *
 * @interface UnitToken
 * @property {'unit'} kind - Token discriminator
 * @property {Span} span - Range of the whole block
 * @property {string} inner - Text between the delimiters
 * @property {Region} region - Part of the file holding it
 * @property {ParsedUnitExpression | null} parsed - Parsed parts, null when malformed
 */
export interface UnitToken {
  kind: 'unit';
  span: Span;
  inner: string;
  region: Region;
  parsed: ParsedUnitExpression | null;
}

/** Any shortcode block of the house markdown style. */
export type Token = KeywordToken | DiceToken | UnitToken;

/**
 * A markdown link.
 *
 * @interface LinkToken
 * @property {Span} span - Range of the whole `[text](url)`
 * @property {Span} urlSpan - Range of the URL alone
 * @property {string} text - Link text as written
 * @property {string} url - Link target as written
 * @property {Region} region - Part of the file holding it
 */
export interface LinkToken {
  span: Span;
  urlSpan: Span;
  text: string;
  url: string;
  region: Region;
}

/**
 * An ATX heading.
 *
 * @interface Heading
 * @property {number} depth - Count of leading hashes
 * @property {string} text - Heading text without emphasis marks
 * @property {string} slug - Anchor the heading answers to
 * @property {Span} span - Range of the heading line
 */
export interface Heading {
  depth: number;
  text: string;
  slug: string;
  span: Span;
}

/**
 * A run of plain prose with no token, link or markup in it.
 *
 * @interface ProseRun
 * @property {Span} span - Range of the run
 * @property {Region} region - Part of the file holding it
 */
export interface ProseRun {
  span: Span;
  region: Region;
}

/**
 * A content file after scanning.
 *
 * @interface ScannedDocument
 * @property {string} path - Path from the content root, forward slashes
 * @property {string} locale - First path segment
 * @property {string} text - Whole file text
 * @property {Record<string, unknown>} frontmatter - Parsed frontmatter data
 * @property {readonly Heading[]} headings - Headings in file order
 * @property {readonly Token[]} tokens - Shortcode blocks in file order
 * @property {readonly LinkToken[]} links - Markdown links in file order
 * @property {readonly ProseRun[]} prose - Plain prose runs in file order
 * @property {readonly Span[]} unterminated - Openers with no closer on their line
 * @property {readonly string[]} anchors - Every anchor the file answers to
 */
export interface ScannedDocument {
  path: string;
  locale: string;
  text: string;
  frontmatter: Record<string, unknown>;
  headings: readonly Heading[];
  tokens: readonly Token[];
  links: readonly LinkToken[];
  prose: readonly ProseRun[];
  unterminated: readonly Span[];
  anchors: readonly string[];
}
