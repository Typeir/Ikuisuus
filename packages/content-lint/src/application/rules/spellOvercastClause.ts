/**
 * @fileoverview Rejects an Overcast clause that opens with a capital, since it continues its label.
 * @module application/rules/spellOvercastClause
 * @author Typeir
 * @version 1.0.0
 * @since 2026-12-14
 */
import type { Diagnostic } from '../../domain/diagnostic.ts';
import type { Rule } from '../../domain/rule.ts';
import { findElements } from '../../grammar/spellDocument.ts';
import { elementsOf, isSpell } from '../spellOvercasts.ts';
import { finding, replaceWith } from './support.ts';

/** Words that open a sentence and name nothing, so a capital on them is a sentence capital. */
const OPENERS = new Set(['A', 'All', 'An', 'Any', 'Each', 'Every', 'If', 'It', 'Its', 'One', 'Target', 'Targets', 'That', 'The', 'These', 'This', 'Those', 'Until', 'When', 'Whenever', 'While', 'You', 'Your']);

/** First word of a clause, after the blank lines of the block form. */
const FIRST_WORD = /^\s*([A-Za-z]+)/;

/** Rule rejecting a sentence capital on an Overcast clause. */
export const spellOvercastClause: Rule = {
  id: 'spell/overcast-clause',
  severity: 'error',
  summary: 'An `<Overcast>` clause opens with a sentence capital; it continues the label and opens in lowercase.',
  check: ({ document }) => {
    if (!isSpell(document)) return [];
    const findings: Diagnostic[] = [];
    for (const overcast of findElements(elementsOf(document), 'Overcast')) {
      const match = FIRST_WORD.exec(overcast.body);
      const word = match?.[1] ?? '';
      if (!match || !OPENERS.has(word)) continue;
      const start = overcast.bodyStart + match[0].length - word.length;
      const lowered = `${word.charAt(0).toLowerCase()}${word.slice(1)}`;
      findings.push(finding(spellOvercastClause, { start, end: start + word.length }, `The clause continues "Overcast (…)"; open it in lowercase, "${lowered}".`, replaceWith(`Write "${lowered}"`, { start, end: start + word.length }, lowered)));
    }
    return findings;
  },
};
