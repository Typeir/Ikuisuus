/**
 * @fileoverview Warns about a link whose fragment matches no anchor on the page it reaches.
 * @module application/rules/linkDeadAnchor
 * @author Typeir
 * @version 1.0.0
 * @since 2026-11-29
 */
import type { Diagnostic } from '../../domain/diagnostic.ts';
import type { Rule } from '../../domain/rule.ts';
import { finding, libraryTarget, resolvePage } from './support.ts';

/** Rule warning about fragments that match no anchor. */
export const linkDeadAnchor: Rule = {
  id: 'link/dead-anchor',
  severity: 'warning',
  summary: 'A link fragment matches no heading or named block on the target page.',
  check: ({ document, registry }) => {
    const diagnostics: Diagnostic[] = [];
    for (const link of document.links) {
      const own = link.url.startsWith('#');
      const target = own ? null : libraryTarget(link.url, document.locale);
      const page = own ? registry.pages.get(document.path) : target ? resolvePage(registry, target) : undefined;
      const anchor = own ? link.url.slice(1) : (target?.anchor ?? '');
      if (!page || anchor === '' || page.anchors.has(decodeURIComponent(anchor))) continue;
      diagnostics.push(finding(linkDeadAnchor, link.urlSpan, `Anchor "#${anchor}" matches no heading on ${page.route}.`));
    }
    return diagnostics;
  },
};
