/**
 * @fileoverview Suggests the shorthand for a library link that spells out locale and library segment.
 * @module application/rules/linkLongForm
 * @author Typeir
 * @version 1.0.0
 * @since 2026-11-29
 */
import type { Diagnostic } from '../../domain/diagnostic.ts';
import type { Rule } from '../../domain/rule.ts';
import { finding, libraryTarget, replaceWith } from './support.ts';

/** Rule suggesting shorthand library links. */
export const linkLongForm: Rule = {
  id: 'link/long-form',
  severity: 'information',
  summary: 'A library link spells out `/<locale>/library/`, which the renderer adds by itself.',
  check: ({ document }) => {
    const diagnostics: Diagnostic[] = [];
    for (const link of document.links) {
      const target = libraryTarget(link.url, document.locale);
      if (target === null || !target.longForm || target.locale !== document.locale || target.route === '/') continue;
      const shorthand = link.url.replace(/^\/[a-z]{2}\/library/i, '');
      diagnostics.push(
        finding(linkLongForm, link.urlSpan, `Write "${shorthand}"; the renderer adds "/${target.locale}/library".`, replaceWith('Shorten the library link', link.urlSpan, shorthand)),
      );
    }
    return diagnostics;
  },
};
