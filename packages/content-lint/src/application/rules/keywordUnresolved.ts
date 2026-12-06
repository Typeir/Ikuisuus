/**
 * @fileoverview Rejects a keyword reference that no file defines, and repairs a missing namespace.
 * @module application/rules/keywordUnresolved
 * @author Typeir
 * @version 1.0.0
 * @since 2026-11-29
 */
import type { Diagnostic } from '../../domain/diagnostic.ts';
import type { KeywordToken } from '../../domain/document.ts';
import type { Rule, RuleContext } from '../../domain/rule.ts';
import { entriesNamed, finding, keywordBlock, replaceWith, resolveKeyword } from './support.ts';

/**
 * Checks one keyword token against the registry.
 *
 * @param {KeywordToken} token - Token with a parsed reference
 * @param {RuleContext} context - File, registry and settings
 * @returns {Diagnostic | null} Finding, null when the reference resolves
 */
function checkToken(token: KeywordToken, { document, registry }: RuleContext): Diagnostic | null {
  const reference = token.reference;
  if (reference === null || resolveKeyword(registry, document.locale, reference.namespace, reference.value)) return null;
  const label = reference.namespace ? `${reference.namespace}:${reference.value}` : reference.value;
  const swapped = reference.namespace === undefined && reference.display !== reference.value ? resolveKeyword(registry, document.locale, undefined, reference.display) : undefined;
  if (swapped) {
    return finding(
      keywordUnresolved,
      token.span,
      `Keyword "${label}" is defined by no heading; its display text "${reference.display}" is a keyword.`,
      replaceWith(`Reference "${reference.display}"`, token.span, keywordBlock('', reference.display)),
    );
  }
  const elsewhere = entriesNamed(registry, document.locale, reference.value);
  const only = elsewhere.length === 1 ? elsewhere[0] : undefined;
  if (only === undefined) return finding(keywordUnresolved, token.span, `Keyword "${label}" is defined by no heading.`);
  const written = token.inner.replace(/^kw:\s*/, '').split(';')[0]?.split(':').pop()?.trim() ?? reference.value;
  const display = reference.display === written ? undefined : reference.display;
  const home = only.namespace === '' ? 'the bare namespace' : `namespace "${only.namespace}"`;
  return finding(
    keywordUnresolved,
    token.span,
    `Keyword "${label}" is defined by no heading here; "${reference.value}" lives in ${home}.`,
    replaceWith(`Point at ${home}`, token.span, keywordBlock(only.namespace, written, display)),
  );
}

/** Rule rejecting keyword references that resolve to nothing. */
export const keywordUnresolved: Rule = {
  id: 'keyword/unresolved',
  severity: 'error',
  summary: 'A keyword reference resolves to no declared heading.',
  check: (context) =>
    context.document.tokens
      .filter((token): token is KeywordToken => token.kind === 'keyword')
      .map((token) => checkToken(token, context))
      .filter((diagnostic): diagnostic is Diagnostic => diagnostic !== null),
};
