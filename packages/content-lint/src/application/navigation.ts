/**
 * @fileoverview Finds what the token or link under a cursor points at, and the text to show for it.
 * @module application/navigation
 * @author Typeir
 * @version 1.0.0
 * @since 2026-11-29
 */
import type { Span } from '../domain/diagnostic.ts';
import type { LinkToken, ScannedDocument, Token } from '../domain/document.ts';
import type { Registry } from '../domain/registry.ts';
import { libraryTarget, resolveKeyword, resolvePage } from './rules/support.ts';

/**
 * A place in a content file.
 *
 * @interface Location
 * @property {string} path - File path from the content root
 * @property {Span} span - Range inside the file
 */
export interface Location {
  path: string;
  span: Span;
}

/**
 * Text to show for the thing under a cursor.
 *
 * @interface HoverCard
 * @property {Span} span - Range the card belongs to
 * @property {string} markdown - Card body
 */
export interface HoverCard {
  span: Span;
  markdown: string;
}

/** Looks up a scanned file by content path. */
export type DocumentLookup = (path: string) => ScannedDocument | undefined;

/**
 * Tells whether a span holds an offset.
 *
 * @param {Span} span - Range to test
 * @param {number} offset - Cursor offset
 * @returns {boolean} True when the offset is inside or at the end of the span
 */
function holds(span: Span, offset: number): boolean {
  return offset >= span.start && offset <= span.end;
}

/**
 * Finds the token under a cursor.
 *
 * @param {ScannedDocument} document - Scanned file
 * @param {number} offset - Cursor offset
 * @returns {Token | undefined} Token holding the offset
 */
export function tokenAt(document: ScannedDocument, offset: number): Token | undefined {
  return document.tokens.find((token) => holds(token.span, offset));
}

/**
 * Finds the link under a cursor.
 *
 * @param {ScannedDocument} document - Scanned file
 * @param {number} offset - Cursor offset
 * @returns {LinkToken | undefined} Link holding the offset
 */
export function linkAt(document: ScannedDocument, offset: number): LinkToken | undefined {
  return document.links.find((link) => holds(link.span, offset));
}

/**
 * Extracts the text of the section a heading opens.
 *
 * @param {ScannedDocument} document - File holding the section
 * @param {string} anchor - Slug of the heading
 * @param {number} [limit] - Most characters returned
 * @returns {string} Heading line and body up to the next heading of the same or a higher level
 */
export function sectionText(document: ScannedDocument, anchor: string, limit = 1200): string {
  const index = document.headings.findIndex((heading) => heading.slug === anchor);
  const heading = document.headings[index];
  if (!heading) return '';
  const next = document.headings.slice(index + 1).find((candidate) => candidate.depth <= heading.depth);
  const body = document.text.slice(heading.span.start, next?.span.start ?? document.text.length).replace(/\r/g, '').replace(/\n---\s*$/, '').trim();
  return body.length > limit ? `${body.slice(0, limit)}…` : body;
}

/**
 * Finds the definition of the keyword or link under a cursor.
 *
 * @param {ScannedDocument} document - Scanned file
 * @param {number} offset - Cursor offset
 * @param {Registry} registry - Lookup tables
 * @param {DocumentLookup} lookup - Scanned file by content path
 * @returns {Location | null} Defining heading or linked page, null when nothing resolves
 */
export function definitionAt(document: ScannedDocument, offset: number, registry: Registry, lookup: DocumentLookup): Location | null {
  const token = tokenAt(document, offset);
  if (token?.kind === 'keyword' && token.reference) {
    const entry = resolveKeyword(registry, document.locale, token.reference.namespace, token.reference.value);
    return entry ? { path: entry.path, span: entry.span } : null;
  }
  const link = linkAt(document, offset);
  const target = link ? libraryTarget(link.url, document.locale) : null;
  const page = target ? resolvePage(registry, target) : undefined;
  if (!target || !page) return null;
  const heading = lookup(page.path)?.headings.find((candidate) => candidate.slug === target.anchor);
  return { path: page.path, span: heading?.span ?? { start: 0, end: 0 } };
}

/**
 * Builds the card for the token under a cursor.
 *
 * @param {ScannedDocument} document - Scanned file
 * @param {number} offset - Cursor offset
 * @param {Registry} registry - Lookup tables
 * @param {DocumentLookup} lookup - Scanned file by content path
 * @returns {HoverCard | null} Card for a keyword or dice block, null elsewhere
 */
export function hoverAt(document: ScannedDocument, offset: number, registry: Registry, lookup: DocumentLookup): HoverCard | null {
  const token = tokenAt(document, offset);
  if (token?.kind === 'keyword' && token.reference) {
    const entry = resolveKeyword(registry, document.locale, token.reference.namespace, token.reference.value);
    if (!entry) return { span: token.span, markdown: `Keyword \`${token.reference.value}\` is defined by no heading.` };
    const source = lookup(entry.path);
    const section = source ? sectionText(source, entry.anchor) : '';
    return { span: token.span, markdown: `${section}\n\n*${entry.path}*`.trim() };
  }
  if (token?.kind === 'dice' && token.parsed) {
    const [count = 0, sides = 0] = token.parsed.dice.split('d').map(Number);
    const modifier = token.parsed.modifier === null ? 0 : Number(token.parsed.modifier);
    const average = (count * (sides + 1)) / 2 + modifier;
    return { span: token.span, markdown: `Average **${Math.floor(average)}**, range ${count + modifier} to ${count * sides + modifier}${token.parsed.damageType ? `, ${token.parsed.damageType}` : ''}.` };
  }
  return null;
}
