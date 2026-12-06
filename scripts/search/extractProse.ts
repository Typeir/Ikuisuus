/**
 * @fileoverview MDX Prose Extractor
 * @description Strips MDX/JSX/frontmatter/imports/code-fences to produce
 * readable plain text for Pagefind full-text indexing.
 *
 * @module scripts/search/extractProse
 * @version 1.0.0
 * @author Typeir
 * @since 8.0.0
 */

import matter from 'gray-matter';

import { stripDiceWrappers } from '@/lib/md/diceExpressionParser';
import {
  KEYWORD_EXPR_REGEX,
  parseKeywordReference,
} from '@/lib/md/keywordExpressionParser';
import { toPlainMeasure } from '@/lib/units/nativeMeasure';

/**
 * Removes YAML frontmatter from raw MDX content and returns the body.
 *
 * @param {string} raw - Raw file content
 * @returns {string} Body content without frontmatter
 */
function stripFrontmatter(raw: string): string {
  try {
    return matter(raw).content;
  } catch {
    return raw;
  }
}

/**
 * Strips MDX import and export blocks.
 *
 * @param {string} content - Body content
 * @returns {string} Content without import/export lines
 */
function stripMdxImports(content: string): string {
  return content
    .split('\n')
    .filter(
      (line) =>
        !/^\s*import\s/.test(line.trimStart()) &&
        !/^\s*export\s/.test(line.trimStart()),
    )
    .join('\n');
}

/** Patterns removed with their whole match, in the order they run. */
const JSX_PATTERNS = {
  selfClosingElement: /<[A-Z][^>]*\/>/g,
  openingTag: /<[A-Z][^>]*>/g,
  closingTag: /<\/[A-Z][^>]*>/g,
  gateDirective: /\{\/\*\s*paw:[\s\S]*?\*\/\}/g,
  comment: /\{\/\*[\s\S]*?\*\/\}/g,
  expression: /\{(?!\/\*)[^}]*\}/g,
};

/** Code patterns removed with their whole match, in the order they run. */
const CODE_PATTERNS = {
  fence: /```[\s\S]*?```/g,
  inline: /`{1,2}[^`]+`{1,2}/g,
};

/** Markdown patterns with their replacements, in the order they run. */
const MARKDOWN_PATTERNS: Record<string, [RegExp, string]> = {
  link: [/\[([^\]]*)\]\([^)]*\)/g, '$1'],
  image: [/!\[([^\]]*)\]\([^)]*\)/g, '$1'],
  starBoldItalic: [/\*{3}([^*]+)\*{3}/g, '$1'],
  starBold: [/\*{2}([^*]+)\*{2}/g, '$1'],
  starItalic: [/\*([^*]+)\*/g, '$1'],
  strikethrough: [/~{2}([^~]+)~{2}/g, '$1'],
  heading: [/^#{1,6}\s+/gm, ''],
  blockquote: [/^>\s?/gm, ''],
  horizontalRule: [/^[-*_]{3,}\s*$/gm, ''],
  unorderedMarker: [/^[-*+]\s/gm, ''],
  orderedMarker: [/^\d+\.\s/gm, ''],
  underscoreBoldItalic: [/_{3}([^_]+)_{3}/g, '$1'],
  underscoreBold: [/_{2}([^_]+)_{2}/g, '$1'],
  underscoreItalic: [/_([^_]+)_/g, '$1'],
};

/**
 * Removes every match of each pattern in order.
 *
 * @param {string} content - Text to clean
 * @param {Record<string, RegExp>} patterns - Named global patterns
 * @returns {string} Text without the matches
 */
function removeAll(content: string, patterns: Record<string, RegExp>): string {
  return Object.values(patterns).reduce(
    (text, pattern) => text.replace(pattern, ''),
    content,
  );
}

/**
 * Strips JSX elements, expressions and MDX comments.
 *
 * @param {string} content - Body content
 * @returns {string} Content without JSX
 */
function stripJsx(content: string): string {
  return removeAll(content, JSX_PATTERNS);
}

/**
 * Strips Markdown code fences and inline code.
 *
 * @param {string} content - Body content
 * @returns {string} Content without code
 */
function stripCode(content: string): string {
  return removeAll(content, CODE_PATTERNS);
}

/**
 * Strips Markdown formatting syntax, leaving the text content.
 *
 * @param {string} content - Body content
 * @returns {string} Content with formatting stripped
 */
function stripMarkdownSyntax(content: string): string {
  return Object.values(MARKDOWN_PATTERNS).reduce(
    (text, [pattern, replacement]) => text.replace(pattern, replacement),
    content,
  );
}

/**
 * Unwraps the authored shortcodes to the text a reader sees.
 *
 * @remarks Unwraps measures last, because one whose unit the converter does not
 * know is still markup.
 *
 * @param {string} content - Body content
 * @returns {string} Content with shortcodes reduced to their rendered text
 */
function stripShortcodes(content: string): string {
  const withoutKeywords = content.replace(
    KEYWORD_EXPR_REGEX,
    (whole: string, inner: string) =>
      parseKeywordReference(inner)?.display ?? whole,
  );

  const withoutDice = stripDiceWrappers(toPlainMeasure(withoutKeywords));

  return withoutDice.replace(
    /\[=\s*(.*?)\s*=\]/g,
    (_whole: string, inner: string) => inner.split(';')[0].trim(),
  );
}

/**
 * Collapses whitespace to single spaces and trims.
 *
 * @param {string} content - Body content
 * @returns {string} Cleaned prose string
 */
function collapseWhitespace(content: string): string {
  return content
    .replace(/\n+/g, ' ')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

/**
 * Extracts readable plain-text prose from a raw MDX file for Pagefind indexing.
 *
 * @param {string} raw - Raw MDX file content
 * @returns {string} Plain-text prose suitable for full-text search indexing
 */
export function extractProse(raw: string): string {
  let content = stripFrontmatter(raw);
  content = stripMdxImports(content);
  content = stripJsx(content);
  content = stripCode(content);
  content = stripShortcodes(content);
  content = stripMarkdownSyntax(content);
  return collapseWhitespace(content);
}
