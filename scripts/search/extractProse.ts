/**
 * @fileoverview MDX Prose Extractor
 * @description Strips MDX/JSX/frontmatter/imports/code-fences to produce
 * readable plain text for Pagefind full-text indexing.
 *
 * @module scripts/search/extractProse
 * @version 1.0.0
 * @author Typeir
 * @since 2026-07-22
 */

import matter from 'gray-matter';

import { stripMarkdownSyntax, stripShortcodes } from '@/lib/md/plainText';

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
