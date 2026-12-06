/**
 * @fileoverview Builds the keyword and route tables from every scanned file.
 * @module application/buildRegistry
 * @author Typeir
 * @version 1.0.0
 * @since 2026-11-29
 */
import type { ScannedDocument } from '../domain/document.ts';
import { scoped, type KeywordEntry, type PageEntry, type Registry, type Vocabulary } from '../domain/registry.ts';
import { anchorSlug } from '../grammar/anchorSlug.ts';
import { keywordTemplateId } from '../grammar/keywordIndex.ts';
import { declaredTerms } from '../grammar/producedKeys.ts';
import { withoutQuarantine } from '../grammar/quarantine.ts';

/**
 * Lists every route that reaches a file.
 *
 * @param {string} path - File path from the content root
 * @returns {string[]} Routes without locale, shortest first
 *
 * @example
 * routesOf('en/rules/steel-and-strife/conditions.rule.mdx');
 * // ['/rules/steel-and-strife/conditions', '/rules/steel-and-strife/conditions.rule']
 */
export function routesOf(path: string): string[] {
  const segments = withoutQuarantine(path).split('/').slice(1);
  const file = segments.pop() ?? '';
  const stem = file.replace(/\.mdx?$/i, '');
  const base = stem.replace(/\.[a-z-]+$/i, '');
  const dir = segments.join('/');
  const join = (leaf: string): string => `/${[dir, leaf].filter((part) => part !== '').join('/')}`;
  const routes = [join(base), join(stem)];
  if (dir !== '' && (base === segments[segments.length - 1] || stem === 'main')) routes.unshift(`/${dir}`);
  return [...new Set(routes)];
}

/**
 * Lists the keywords one file defines.
 *
 * @param {ScannedDocument} document - Scanned file
 * @returns {KeywordEntry[]} One entry per produced join key
 */
export function keywordsOf(document: ScannedDocument): KeywordEntry[] {
  const bySlug = new Map(document.headings.filter((heading) => heading.slug !== '').reverse().map((heading) => [heading.slug, heading]));
  const entries: KeywordEntry[] = [];
  const index = document.frontmatter.keywordIndex;
  const namespace = typeof index === 'string' ? index.trim().toLowerCase() : '';
  if (namespace !== '') {
    for (const heading of bySlug.values()) {
      entries.push({ key: keywordTemplateId(namespace, heading.slug), namespace, value: heading.slug, term: heading.text, path: document.path, anchor: heading.slug, depth: heading.depth, span: heading.span });
    }
  }
  for (const { term, heading: bearer } of declaredTerms(document.frontmatter.keywords)) {
    const heading = bySlug.get(anchorSlug(bearer));
    if (!heading) continue;
    const value = anchorSlug(term);
    entries.push({ key: keywordTemplateId(undefined, value), namespace: '', value, term, path: document.path, anchor: heading.slug, depth: heading.depth, span: heading.span });
  }
  return entries;
}

/**
 * Builds the lookup tables of a content tree.
 *
 * @param {readonly ScannedDocument[]} documents - Every scanned file
 * @param {Vocabulary} vocabulary - Closed word lists
 * @returns {Registry} Keyword, route and page tables
 */
export function buildRegistry(documents: readonly ScannedDocument[], vocabulary: Vocabulary): Registry {
  const keywords = new Map<string, KeywordEntry>();
  const routes = new Map<string, PageEntry>();
  const pages = new Map<string, PageEntry>();
  for (const document of documents) {
    const all = routesOf(document.path);
    const page: PageEntry = { path: document.path, locale: document.locale, route: all[0] ?? '/', routes: all, anchors: new Set(document.anchors) };
    pages.set(document.path, page);
    for (const route of all.slice(-2)) routes.set(scoped(document.locale, route), page);
  }
  for (const page of pages.values()) {
    const folder = scoped(page.locale, page.routes[0] ?? '/');
    if (!routes.has(folder)) routes.set(folder, page);
  }
  for (const document of documents) {
    for (const entry of keywordsOf(document)) {
      const key = scoped(document.locale, entry.key);
      if (!keywords.has(key)) keywords.set(key, entry);
    }
  }
  return { keywords, routes, pages, vocabulary };
}
