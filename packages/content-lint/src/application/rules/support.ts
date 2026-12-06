/**
 * @fileoverview Lookups and builders the rules share.
 * @module application/rules/support
 * @author Typeir
 * @version 1.0.0
 * @since 2026-11-29
 */
import type { Diagnostic, Fix, Severity, Span } from '../../domain/diagnostic.ts';
import { scoped, type KeywordEntry, type PageEntry, type Registry } from '../../domain/registry.ts';
import type { Rule } from '../../domain/rule.ts';
import { anchorSlug } from '../../grammar/anchorSlug.ts';
import { keywordTemplateId } from '../../grammar/keywordIndex.ts';
import { expandLibraryUrl } from '../../grammar/libraryUrl.ts';

/**
 * Finds the entry a reference resolves to.
 *
 * @param {Registry} registry - Lookup tables
 * @param {string} locale - Locale of the referring file
 * @param {string | undefined} namespace - Namespace of the reference, undefined when bare
 * @param {string} value - Normalised reference value
 * @returns {KeywordEntry | undefined} Defining entry, undefined when nothing defines it
 */
export function resolveKeyword(registry: Registry, locale: string, namespace: string | undefined, value: string): KeywordEntry | undefined {
  return registry.keywords.get(scoped(locale, keywordTemplateId(namespace === '' ? undefined : namespace, anchorSlug(value))));
}

/**
 * Lists the entries of every namespace that define a value.
 *
 * @param {Registry} registry - Lookup tables
 * @param {string} locale - Locale of the referring file
 * @param {string} value - Normalised reference value
 * @returns {KeywordEntry[]} Entries whose slug equals the value's slug
 */
export function entriesNamed(registry: Registry, locale: string, value: string): KeywordEntry[] {
  const slug = anchorSlug(value);
  return [...registry.keywords.entries()].filter(([key, entry]) => key.startsWith(`${locale}|`) && entry.value === slug).map(([, entry]) => entry);
}

/**
 * A library link split into the page and anchor it names.
 *
 * @interface LibraryTarget
 * @property {string} locale - Locale the link addresses
 * @property {string} route - Route without locale and library segment
 * @property {string} anchor - Fragment without the hash, empty when absent
 * @property {boolean} longForm - Whether the link spelled out locale and library segment
 */
export interface LibraryTarget {
  locale: string;
  route: string;
  anchor: string;
  longForm: boolean;
}

/**
 * Reads a link target as a library route.
 *
 * @param {string} url - Link target as written
 * @param {string} locale - Locale of the file holding the link
 * @returns {LibraryTarget | null} Page and anchor, null when the link leaves the library
 */
export function libraryTarget(url: string, locale: string): LibraryTarget | null {
  if (!url.startsWith('/') || url.startsWith('//')) return null;
  const hash = url.indexOf('#');
  const path = (hash === -1 ? url : url.slice(0, hash)).split('?')[0] ?? '';
  const match = /^\/([a-z]{2})\/library(\/.*)?$/i.exec(expandLibraryUrl(path, locale));
  if (!match) return null;
  const route = (match[2] ?? '').replace(/\/+$/, '');
  return {
    locale: (match[1] ?? locale).toLowerCase(),
    route: route === '' ? '/' : route,
    anchor: hash === -1 ? '' : url.slice(hash + 1),
    longForm: /^\/[a-z]{2}\/library(\/|$)/i.test(path),
  };
}

/**
 * Finds the page a library target names.
 *
 * @param {Registry} registry - Lookup tables
 * @param {LibraryTarget} target - Page and anchor of a link
 * @returns {PageEntry | undefined} Page, undefined when no file answers the route
 */
export function resolvePage(registry: Registry, target: LibraryTarget): PageEntry | undefined {
  return registry.routes.get(scoped(target.locale, target.route)) ?? registry.routes.get(scoped(target.locale, `${target.route}/main`));
}

/**
 * Builds a finding of a rule.
 *
 * @param {Rule} rule - Rule that found it
 * @param {Span} span - Range the finding covers
 * @param {string} message - Statement of the defect
 * @param {Fix} [fix] - Edits that resolve it
 * @param {Severity} [severity] - Severity when it differs from the rule default
 * @returns {Diagnostic} Finding ready to report
 */
export function finding(rule: Pick<Rule, 'id' | 'severity'>, span: Span, message: string, fix?: Fix, severity?: Severity): Diagnostic {
  return { ruleId: rule.id, severity: severity ?? rule.severity, message, span, ...(fix ? { fix } : {}) };
}

/**
 * Builds a fix that replaces one span.
 *
 * @param {string} title - Label shown for the quick fix
 * @param {Span} span - Range to replace
 * @param {string} newText - Replacement text
 * @returns {Fix} Single-edit fix
 */
export function replaceWith(title: string, span: Span, newText: string): Fix {
  return { title, edits: [{ span, newText }] };
}

/**
 * Writes a keyword block.
 *
 * @param {string} namespace - Namespace name, empty for the bare namespace
 * @param {string} value - Reference value as it should be written
 * @param {string} [display] - Display override, left out when it equals the value
 * @returns {string} Block text with delimiters
 */
export function keywordBlock(namespace: string, value: string, display?: string): string {
  const target = namespace === '' ? value : `${namespace}:${value}`;
  return display === undefined || display === value ? `[# kw:${target} #]` : `[# kw:${target};${display} #]`;
}
