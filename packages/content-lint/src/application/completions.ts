/**
 * @fileoverview Proposes keywords, damage types, units, routes and anchors at a cursor.
 * @module application/completions
 * @author Typeir
 * @version 1.0.0
 * @since 2026-11-29
 */
import type { Span } from '../domain/diagnostic.ts';
import type { Registry } from '../domain/registry.ts';

/** What a proposal stands for. */
export type SuggestionKind = 'keyword' | 'namespace' | 'damage-type' | 'unit' | 'route' | 'anchor';

/**
 * One proposal at a cursor.
 *
 * @interface Suggestion
 * @property {string} label - Text shown in the list
 * @property {string} detail - Where the proposal comes from
 * @property {string} insertText - Text written on accept
 * @property {Span} replace - Range the accepted text replaces
 * @property {SuggestionKind} kind - What the proposal stands for
 */
export interface Suggestion {
  label: string;
  detail: string;
  insertText: string;
  replace: Span;
  kind: SuggestionKind;
}

/** Units a unit block may name. */
export const UNIT_NAMES: readonly string[] = ['stride', 'league', 'burden', 'volume'];

/**
 * Proposes keyword namespaces and values.
 *
 * @param {string} typed - Text after `kw:` up to the cursor
 * @param {number} offset - Cursor offset
 * @param {string} locale - Locale of the file
 * @param {Registry} registry - Lookup tables
 * @returns {Suggestion[]} Values of the typed namespace, or namespaces and bare terms
 */
function keywordSuggestions(typed: string, offset: number, locale: string, registry: Registry): Suggestion[] {
  const entries = [...registry.keywords.entries()].filter(([key]) => key.startsWith(`${locale}|`)).map(([, entry]) => entry);
  const cut = typed.indexOf(':');
  if (cut !== -1) {
    const namespace = typed.slice(0, cut).trim().toLowerCase();
    const replace = { start: offset - (typed.length - cut - 1), end: offset };
    return entries
      .filter((entry) => entry.namespace === namespace && entry.depth > 1)
      .map((entry) => ({ label: entry.term.toLowerCase(), detail: entry.path, insertText: entry.term.toLowerCase(), replace, kind: 'keyword' as const }));
  }
  const replace = { start: offset - typed.length, end: offset };
  const namespaces = [...new Set(entries.map((entry) => entry.namespace).filter((namespace) => namespace !== ''))];
  return [
    ...namespaces.map((namespace) => ({ label: `${namespace}:`, detail: 'namespace', insertText: `${namespace}:`, replace, kind: 'namespace' as const })),
    ...entries.filter((entry) => entry.namespace === '').map((entry) => ({ label: entry.term, detail: entry.path, insertText: entry.term, replace, kind: 'keyword' as const })),
  ];
}

/**
 * Proposes routes, or the anchors of the page a typed route reaches.
 *
 * @param {string} route - Route typed so far
 * @param {string | undefined} fragment - Fragment typed so far, undefined before the hash
 * @param {number} offset - Cursor offset
 * @param {string} locale - Locale of the file
 * @param {Registry} registry - Lookup tables
 * @returns {Suggestion[]} Page routes, or anchors once a hash is typed
 */
function linkSuggestions(route: string, fragment: string | undefined, offset: number, locale: string, registry: Registry): Suggestion[] {
  if (fragment !== undefined) {
    const page = registry.routes.get(`${locale}|${route}`);
    const replace = { start: offset - fragment.length, end: offset };
    return [...(page?.anchors ?? [])].map((anchor) => ({ label: anchor, detail: page?.path ?? '', insertText: anchor, replace, kind: 'anchor' as const }));
  }
  const replace = { start: offset - route.length, end: offset };
  return [...registry.pages.values()]
    .filter((page) => page.locale === locale)
    .map((page) => ({ label: page.route, detail: page.path, insertText: page.route, replace, kind: 'route' as const }));
}

/**
 * Proposes completions at a cursor.
 *
 * @param {string} text - Whole file text
 * @param {number} offset - Cursor offset
 * @param {string} locale - Locale of the file
 * @param {Registry} registry - Lookup tables
 * @returns {Suggestion[]} Proposals fitting the block or link the cursor is in, empty elsewhere
 */
export function completionsAt(text: string, offset: number, locale: string, registry: Registry): Suggestion[] {
  const prefix = text.slice(text.lastIndexOf('\n', offset - 1) + 1, offset);
  const keyword = /\[#\s*kw:([^#\]\n;]*)$/.exec(prefix);
  if (keyword) return keywordSuggestions(keyword[1] ?? '', offset, locale, registry);
  const dice = /\[%\s*\d+d\d+[^%\]\n]*?\s([A-Za-z]*)$/.exec(prefix);
  if (dice) {
    const replace = { start: offset - (dice[1] ?? '').length, end: offset };
    return [...registry.vocabulary.damageTypes].map((type) => ({ label: type, detail: 'damage type', insertText: type, replace, kind: 'damage-type' as const }));
  }
  const unit = /\[=\s*\d+(?:\s*\/\s*\d+)?\s+([a-z]*)$/.exec(prefix);
  if (unit) {
    const replace = { start: offset - (unit[1] ?? '').length, end: offset };
    return UNIT_NAMES.map((name) => ({ label: name, detail: 'unit', insertText: name, replace, kind: 'unit' as const }));
  }
  const link = /\]\((\/[^)\s#]*)(?:#([^)\s]*))?$/.exec(prefix);
  return link ? linkSuggestions(link[1] ?? '', link[2], offset, locale, registry) : [];
}
