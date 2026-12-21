/**
 * @fileoverview Reduces authored markdown and shortcodes to the text a reader sees.
 *
 * @module lib/md/plainText
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-10
 */

import { toPlainMeasure } from '@/lib/units/nativeMeasure';
import { stripDiceWrappers } from './diceExpressionParser';
import {
  KEYWORD_EXPR_REGEX,
  parseKeywordReference,
} from './keywordExpressionParser';

/** Markdown patterns with their replacements, in the order they run. */
const MARKDOWN_PATTERNS: Record<string, [RegExp, string]> = {
  image: [/!\[([^\]]*)\]\([^)]*\)/g, '$1'],
  link: [/\[([^\]]*)\]\([^)]*\)/g, '$1'],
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
 * Strips Markdown formatting syntax, leaving the text content.
 *
 * @param {string} content - Body content
 * @returns {string} Content with formatting stripped
 */
export function stripMarkdownSyntax(content: string): string {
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
export function stripShortcodes(content: string): string {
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
