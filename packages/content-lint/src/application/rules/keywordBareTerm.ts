/**
 * @fileoverview Suggests a keyword where prose names a keyword term in plain words.
 * @module application/rules/keywordBareTerm
 * @author Typeir
 * @version 1.0.0
 * @since 2026-11-29
 */
import type { Diagnostic, Severity } from '../../domain/diagnostic.ts';
import type { ProseRun } from '../../domain/document.ts';
import type { Registry } from '../../domain/registry.ts';
import type { LintSettings, Rule, RuleContext } from '../../domain/rule.ts';
import { finding, keywordBlock, replaceWith } from './support.ts';

/**
 * One plain-word form the rule looks for.
 *
 * @interface Term
 * @property {string} namespace - Namespace of the keyword it stands for
 * @property {string} value - Value of the keyword it stands for
 * @property {string} path - File that defines the keyword
 * @property {boolean} alias - Whether the form is an inflection and not the term itself
 */
interface Term {
  namespace: string;
  value: string;
  path: string;
  alias: boolean;
}

/** Words that, right before a term, mark it as the rule and not as plain English. */
const STRONG_LEAD = /(?:immune to|immunity to|\bis|\bare|\bbe|\bbeing|\bbecomes?|\bremains?|\bwhile|\bno longer|\blevels? of|\bstacks? of|\bgains?|\binflicts?|\bsuffers?|\bthe)\s+(?:\*\*|_)?$/i;

/** Term tables built once per registry and settings pair. */
const CACHE = new WeakMap<Registry, Map<LintSettings, { terms: Map<string, Term>; pattern: RegExp | null }>>();

/**
 * Builds the plain-word forms of every keyword the settings ask to suggest.
 *
 * @param {Registry} registry - Lookup tables
 * @param {LintSettings} settings - Project choices
 * @returns {{ terms: Map<string, Term>; pattern: RegExp | null }} Forms by lowercase text and the pattern matching them
 */
function termTable(registry: Registry, settings: LintSettings): { terms: Map<string, Term>; pattern: RegExp | null } {
  const cached = CACHE.get(registry)?.get(settings);
  if (cached) return cached;
  const terms = new Map<string, Term>();
  for (const entry of registry.keywords.values()) {
    const text = entry.term.toLowerCase();
    const wanted = entry.namespace === '' ? text.includes(' ') || settings.suggestTerms.includes(text) : settings.suggestNamespaces.includes(entry.namespace) && entry.depth > 1;
    if (wanted && !settings.ignoreTerms.includes(text) && !terms.has(text)) terms.set(text, { namespace: entry.namespace, value: text, path: entry.path, alias: false });
  }
  for (const [word, reference] of Object.entries(settings.aliases)) {
    const cut = reference.indexOf(':');
    const namespace = cut === -1 ? '' : reference.slice(0, cut);
    const value = cut === -1 ? reference : reference.slice(cut + 1);
    const home = [...terms.values()].find((term) => term.namespace === namespace && term.value === value);
    terms.set(word.toLowerCase(), { namespace, value, path: home?.path ?? '', alias: true });
  }
  const words = [...terms.keys()].sort((left, right) => right.length - left.length).map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const table = { terms, pattern: words.length === 0 ? null : new RegExp(`(?<![\\w/-])(?:${words.join('|')})(?![\\w/-])`, 'gi') };
  CACHE.set(registry, (CACHE.get(registry) ?? new Map()).set(settings, table));
  return table;
}

/**
 * Tells whether a match is part of a capitalised name such as a spell title.
 *
 * @param {string} text - Whole file text
 * @param {number} start - Offset of the match
 * @param {number} end - Offset one past the match
 * @returns {boolean} True when a capitalised word touches a capitalised match
 */
function inProperName(text: string, start: number, end: number): boolean {
  if (!/^[A-Z]/.test(text.slice(start, end))) return false;
  return /[A-Z][\w'’]*\s$/.test(text.slice(Math.max(0, start - 40), start)) || /^\s[A-Z]/.test(text.slice(end, end + 2));
}

/**
 * Collects the suggestions of one prose run.
 *
 * @param {ProseRun} run - Prose run to search
 * @param {RuleContext} context - File, registry and settings
 * @returns {Diagnostic[]} One suggestion per plain-word term
 */
function checkRun(run: ProseRun, { document, registry, settings }: RuleContext): Diagnostic[] {
  const { terms, pattern } = termTable(registry, settings);
  if (pattern === null) return [];
  const diagnostics: Diagnostic[] = [];
  const text = document.text.slice(run.span.start, run.span.end);
  for (const match of text.matchAll(new RegExp(pattern.source, 'gi'))) {
    const term = terms.get(match[0].toLowerCase());
    const start = run.span.start + match.index;
    const end = start + match[0].length;
    if (!term || term.path === document.path || inProperName(document.text, start, end)) continue;
    const lowercase = settings.lowercaseNamespaces.includes(term.namespace);
    const block = term.alias ? keywordBlock(term.namespace, term.value, match[0]) : keywordBlock(term.namespace, lowercase ? term.value : match[0]);
    const strong = run.region === 'attribute' || STRONG_LEAD.test(document.text.slice(Math.max(0, start - 24), start));
    const severity: Severity = strong && term.namespace !== '' ? 'information' : 'hint';
    const name = term.namespace === '' ? term.value : `${term.namespace}:${term.value}`;
    diagnostics.push(finding(keywordBareTerm, { start, end }, `"${match[0]}" may be the keyword "${name}".`, replaceWith('Convert to a keyword', { start, end }, block), severity));
  }
  return diagnostics;
}

/** Rule suggesting keywords for plain-word terms. */
export const keywordBareTerm: Rule = {
  id: 'keyword/bare-term',
  severity: 'hint',
  summary: 'Prose names a keyword term without the keyword block.',
  check: (context) => context.document.prose.flatMap((run) => checkRun(run, context)),
};
