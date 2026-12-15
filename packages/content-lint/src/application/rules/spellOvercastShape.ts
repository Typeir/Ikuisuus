/**
 * @fileoverview Rejects an `<Overcast>` element that is not on the inline or the block form.
 * @module application/rules/spellOvercastShape
 * @author Typeir
 * @version 1.0.0
 * @since 2026-12-11
 */
import type { Diagnostic } from '../../domain/diagnostic.ts';
import type { Rule } from '../../domain/rule.ts';
import { findElements } from '../../grammar/spellDocument.ts';
import { elementsOf, isSpell, type OvercastElement } from '../spellOvercasts.ts';
import { finding } from './support.ts';

/** Line that is block markdown or markup and not a phrase. */
const BLOCK_LINE = /^\s*(?:<|#{1,6}\s|\||[-*+]\s|\d+\.\s|>)/;

/**
 * States what is wrong with the form of one element.
 *
 * @param {OvercastElement} overcast - Element under check
 * @param {string} text - File text
 * @returns {string[]} Defects, empty when the element is sound
 */
function defectsOf(overcast: OvercastElement, text: string): string[] {
  if (!overcast.closed) return ['<Overcast> is never closed.'];
  if (findElements(overcast.children, 'Overcast').length > 0) return ['<Overcast> holds another <Overcast>; close each element before the next opens.'];
  if (text.slice(text.lastIndexOf('\n', overcast.span.start) + 1, overcast.span.start).trim() !== '') return ['<Overcast> must open at the start of its line.'];
  if (overcast.body.trim() === '') return ['<Overcast> is empty.'];
  if (overcast.inline) return [];

  const defects: string[] = [];
  const lines = overcast.body.split('\n');
  const first = lines[0] ?? '';
  const last = lines[lines.length - 1] ?? '';
  if (first.trim() !== '' || last.trim() !== '') defects.push('Block <Overcast> keeps its opening and its closing tag alone on their lines.');
  const written = lines.filter((line) => line.trim() !== '');
  if (written.length === 1 && !BLOCK_LINE.test(written[0] ?? '')) {
    defects.push('One-line clause; write it on the inline form, <Overcast …>clause</Overcast>, on one line.');
  }
  if (overcast.children.filter((child) => child.name === 'Feature').length > 1) {
    defects.push('<Overcast> holds several <Feature> modes; give each mode its own <Overcast> with its own gate.');
  }
  return defects;
}

/** Rule rejecting malformed `<Overcast>` elements. */
export const spellOvercastShape: Rule = {
  id: 'spell/overcast-shape',
  severity: 'error',
  summary: 'An `<Overcast>` element is unclosed, nested, empty, outside the top of `<Spell>`, or on neither the inline nor the block form.',
  check: ({ document }) => {
    if (!isSpell(document)) return [];
    const findings: Diagnostic[] = [];
    const tree = elementsOf(document);
    const spells = findElements(tree, 'Spell');
    for (const overcast of findElements(tree, 'Overcast')) {
      const defects = defectsOf(overcast, document.text);
      if (spells.length > 0 && !spells.some((spell) => spell.children.includes(overcast))) defects.push('<Overcast> sits inside another element; write it directly in <Spell>, after the body.');
      for (const defect of defects) findings.push(finding(spellOvercastShape, overcast.tagSpan, defect));
    }
    return findings;
  },
};
