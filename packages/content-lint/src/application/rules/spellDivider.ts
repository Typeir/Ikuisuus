/**
 * @fileoverview Rejects a spell whose `<Spell>` element does not follow a divider.
 * @module application/rules/spellDivider
 * @author Typeir
 * @version 1.0.0
 * @since 2026-12-14
 */
import type { Rule } from '../../domain/rule.ts';
import { findElements } from '../../grammar/spellDocument.ts';
import { elementsOf, isSpell } from '../spellOvercasts.ts';
import { finding, replaceWith } from './support.ts';

/** Frontmatter block at the start of a file. */
const FRONTMATTER = /^---\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n|$)/;

/** Divider line that ends a text. */
const DIVIDER = /(?:^|\n)---[ \t]*$/;

/** Rule rejecting a `<Spell>` element with no divider above it. */
export const spellDivider: Rule = {
  id: 'spell/divider',
  severity: 'error',
  summary: 'A `<Spell>` element does not follow a `---` divider that closes the flavor text.',
  check: ({ document }) => {
    if (!isSpell(document)) return [];
    const [spell] = findElements(elementsOf(document), 'Spell');
    if (!spell) return [];
    const from = FRONTMATTER.exec(document.text)?.[0].length ?? 0;
    const above = document.text.slice(Math.min(from, spell.span.start), spell.span.start).trimEnd();
    if (DIVIDER.test(above)) return [];
    const newline = document.text.includes('\r\n') ? '\r\n' : '\n';
    const at = { start: spell.span.start, end: spell.span.start };
    return [finding(spellDivider, spell.tagSpan, 'Close the flavor text with a `---` line before <Spell>.', replaceWith('Insert the divider', at, `---${newline}${newline}`))];
  },
};
