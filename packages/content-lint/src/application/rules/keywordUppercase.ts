/**
 * @fileoverview Rejects capital letters in the value of a keyword from a lowercase namespace.
 * @module application/rules/keywordUppercase
 * @author Typeir
 * @version 1.0.0
 * @since 2026-11-29
 */
import type { Diagnostic } from '../../domain/diagnostic.ts';
import type { Rule } from '../../domain/rule.ts';
import { finding, replaceWith } from './support.ts';

/** Rule rejecting capitalised tokens in lowercase namespaces. */
export const keywordUppercase: Rule = {
  id: 'keyword/uppercase',
  severity: 'error',
  summary: 'A keyword value in a lowercase namespace holds a capital letter.',
  check: ({ document, settings }) => {
    const diagnostics: Diagnostic[] = [];
    for (const token of document.tokens) {
      if (token.kind !== 'keyword' || !token.reference?.namespace || !settings.lowercaseNamespaces.includes(token.reference.namespace)) continue;
      const head = token.inner.split(';')[0] ?? '';
      if (head === head.toLowerCase()) continue;
      const text = document.text.slice(token.span.start, token.span.end);
      diagnostics.push(
        finding(
          keywordUppercase,
          token.span,
          `Keyword "${head.replace(/^kw:\s*/, '')}" must be lowercase in namespace "${token.reference.namespace}".`,
          replaceWith('Lowercase the keyword', token.span, text.replace(head, head.toLowerCase())),
        ),
      );
    }
    return diagnostics;
  },
};
