/**
 * @fileoverview Suggests a keyword for a link that points at a section a keyword already names.
 * @module application/rules/linkToKeyword
 * @author Typeir
 * @version 1.0.0
 * @since 2026-11-29
 */
import type { Diagnostic } from '../../domain/diagnostic.ts';
import type { LinkToken } from '../../domain/document.ts';
import type { KeywordEntry } from '../../domain/registry.ts';
import type { Rule, RuleContext } from '../../domain/rule.ts';
import { anchorSlug } from '../../grammar/anchorSlug.ts';
import { finding, keywordBlock, libraryTarget, replaceWith, resolvePage } from './support.ts';

/**
 * Writes the keyword block that replaces a link.
 *
 * @param {LinkToken} link - Link being replaced
 * @param {KeywordEntry} entry - Keyword the link target matches
 * @param {boolean} lowercase - Whether the namespace demands lowercase values
 * @returns {string | null} Replacement text, null when the link text holds markup the block cannot carry
 */
function blockFor(link: LinkToken, entry: KeywordEntry, lowercase: boolean): string | null {
  const parts = /^([*_]*)(.*?)([*_]*)$/.exec(link.text);
  const text = parts?.[2] ?? '';
  if (text === '' || /[[\]#;]/.test(text)) return null;
  const same = anchorSlug(text) === entry.value;
  const value = lowercase ? entry.term.toLowerCase() : same ? text : entry.term;
  const display = same ? undefined : text;
  return `${parts?.[1] ?? ''}${keywordBlock(entry.namespace, value, display)}${parts?.[3] ?? ''}`;
}

/**
 * Checks one link against the keyword table.
 *
 * @param {LinkToken} link - Link to check
 * @param {RuleContext} context - File, registry and settings
 * @returns {Diagnostic | null} Suggestion, null when no keyword names the target
 */
function checkLink(link: LinkToken, { document, registry, settings }: RuleContext): Diagnostic | null {
  const target = libraryTarget(link.url, document.locale);
  const page = target ? resolvePage(registry, target) : undefined;
  if (!target || !page || target.anchor === '' || page.path === document.path) return null;
  const matches = [...registry.keywords.values()].filter((entry) => entry.path === page.path && entry.anchor === target.anchor && entry.depth > 1);
  const entry = matches.find((candidate) => candidate.namespace !== '') ?? matches[0];
  if (!entry) return null;
  const block = blockFor(link, entry, settings.lowercaseNamespaces.includes(entry.namespace));
  const name = entry.namespace === '' ? entry.term : `${entry.namespace}:${entry.term.toLowerCase()}`;
  return finding(linkToKeyword, link.span, `This link points at the section keyword "${name}" names.`, block === null ? undefined : replaceWith('Convert the link to a keyword', link.span, block));
}

/** Rule suggesting keywords for links to keyword sections. */
export const linkToKeyword: Rule = {
  id: 'link/to-keyword',
  severity: 'information',
  summary: 'A link points at a section that a keyword names.',
  check: (context) => context.document.links.map((link) => checkLink(link, context)).filter((diagnostic): diagnostic is Diagnostic => diagnostic !== null),
};
