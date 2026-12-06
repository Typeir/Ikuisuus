/**
 * @fileoverview Rejects a keyword that points at a page title, where a link belongs.
 * @module application/rules/keywordTargetsTitle
 * @author Typeir
 * @version 1.0.0
 * @since 2026-11-29
 */
import type { Diagnostic } from '../../domain/diagnostic.ts';
import type { Rule } from '../../domain/rule.ts';
import { finding, replaceWith, resolveKeyword } from './support.ts';

/** Rule rejecting keywords that resolve to a depth-one heading. */
export const keywordTargetsTitle: Rule = {
  id: 'keyword/targets-title',
  severity: 'error',
  summary: 'A keyword resolves to the title of an index page, which no author declared as a term.',
  check: ({ document, registry }) => {
    const diagnostics: Diagnostic[] = [];
    for (const token of document.tokens) {
      if (token.kind !== 'keyword' || token.reference === null) continue;
      const entry = resolveKeyword(registry, document.locale, token.reference.namespace, token.reference.value);
      const page = entry ? registry.pages.get(entry.path) : undefined;
      if (!entry || !page || entry.depth !== 1 || entry.namespace === '') continue;
      diagnostics.push(
        finding(
          keywordTargetsTitle,
          token.span,
          `Keyword "${token.reference.value}" points at the title of ${page.route}; link to the page instead.`,
          replaceWith('Convert to a link', token.span, `[${token.reference.display}](${page.route})`),
        ),
      );
    }
    return diagnostics;
  },
};
