/**
 * @fileoverview Everything a rule may look up about the content tree as a whole.
 * @module domain/registry
 * @author Typeir
 * @version 1.0.0
 * @since 2026-11-29
 */
import type { Span } from './diagnostic.ts';

/**
 * One keyword a content file defines.
 *
 * @interface KeywordEntry
 * @property {string} key - Join key, `kw-<namespace>-<slug>`
 * @property {string} namespace - Namespace name, empty for the bare namespace
 * @property {string} value - Slug references resolve against
 * @property {string} term - Term as an author writes it
 * @property {string} path - File that defines it
 * @property {string} anchor - Slug of the heading bearing the definition
 * @property {number} depth - Depth of the bearing heading
 * @property {Span} span - Range of the bearing heading
 */
export interface KeywordEntry {
  key: string;
  namespace: string;
  value: string;
  term: string;
  path: string;
  anchor: string;
  depth: number;
  span: Span;
}

/**
 * One page of the library.
 *
 * @interface PageEntry
 * @property {string} path - File path from the content root
 * @property {string} locale - Locale the page belongs to
 * @property {string} route - Shortest route that reaches the page, with a leading slash
 * @property {readonly string[]} routes - Every route that reaches the page
 * @property {ReadonlySet<string>} anchors - Anchors the page answers to
 */
export interface PageEntry {
  path: string;
  locale: string;
  route: string;
  routes: readonly string[];
  anchors: ReadonlySet<string>;
}

/**
 * Closed word lists the shortcodes draw from.
 *
 * @interface Vocabulary
 * @property {ReadonlySet<string>} damageTypes - Damage types a dice block may name
 */
export interface Vocabulary {
  damageTypes: ReadonlySet<string>;
}

/**
 * Lookup tables for one content tree.
 *
 * @interface Registry
 * @property {ReadonlyMap<string, KeywordEntry>} keywords - Entries by locale and join key
 * @property {ReadonlyMap<string, PageEntry>} routes - Pages by locale and route
 * @property {ReadonlyMap<string, PageEntry>} pages - Pages by file path
 * @property {Vocabulary} vocabulary - Closed word lists
 */
export interface Registry {
  keywords: ReadonlyMap<string, KeywordEntry>;
  routes: ReadonlyMap<string, PageEntry>;
  pages: ReadonlyMap<string, PageEntry>;
  vocabulary: Vocabulary;
}

/**
 * Builds the map key of a locale-scoped value.
 *
 * @param {string} locale - Locale code
 * @param {string} value - Join key or route
 * @returns {string} Key unique across locales
 */
export function scoped(locale: string, value: string): string {
  return `${locale}|${value}`;
}
