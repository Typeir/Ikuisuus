/**
 * @fileoverview Warns about a declared keyword that no heading in its file bears.
 * @module application/rules/frontmatterKeyword
 * @author Typeir
 * @version 1.0.0
 * @since 2026-11-29
 */
import type { Diagnostic } from '../../domain/diagnostic.ts';
import type { Rule } from '../../domain/rule.ts';
import { anchorSlug } from '../../grammar/anchorSlug.ts';
import { declaredTerms } from '../../grammar/producedKeys.ts';
import { frontmatterEnd } from '../regions.ts';
import { finding } from './support.ts';

/** Rule warning about declared keywords with no bearing heading. */
export const frontmatterKeyword: Rule = {
  id: 'frontmatter/keyword-without-heading',
  severity: 'warning',
  summary: 'A term in `keywords:` matches no heading in the file, so it defines nothing.',
  check: ({ document }) => {
    const slugs = new Set(document.headings.map((heading) => heading.slug));
    const limit = frontmatterEnd(document.text);
    const diagnostics: Diagnostic[] = [];
    for (const { term, heading } of declaredTerms(document.frontmatter.keywords)) {
      if (slugs.has(anchorSlug(heading))) continue;
      const at = document.text.slice(0, limit).toLowerCase().indexOf(term.toLowerCase());
      const span = at === -1 ? { start: 0, end: 3 } : { start: at, end: at + term.length };
      diagnostics.push(finding(frontmatterKeyword, span, `Declared keyword "${term}" has no heading "${heading}" in this file.`));
    }
    return diagnostics;
  },
};
