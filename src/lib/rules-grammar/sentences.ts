/**
 * @fileoverview Splits a run of prose into sentences.
 *
 * @module lib/rules-grammar/sentences
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import type { ProseUnit } from './types';

/** Closing marks that belong to the sentence before them. */
const TRAILING = /["'”’)*_\]]/;

/**
 * Whether an offset lies inside a typed part of the text.
 *
 * @param {ProseUnit} unit - Run of prose
 * @param {number} at - Offset
 * @returns {boolean} True inside an atom
 */
function insideAtom(unit: ProseUnit, at: number): boolean {
  return unit.atoms.some((atom) => atom.start <= at && at < atom.end);
}

/**
 * Finds the sentences of a run of prose.
 *
 * @param {ProseUnit} unit - Run of prose
 * @returns {Array<{ start: number; end: number }>} Offsets of each sentence, blanks left out
 */
export function splitSentences(
  unit: ProseUnit,
): Array<{ start: number; end: number }> {
  const { text } = unit;
  const spans: Array<{ start: number; end: number }> = [];
  let start = 0;

  const close = (end: number): void => {
    const lead = text.slice(start, end).search(/\S/);
    if (lead !== -1) {
      spans.push({
        start: start + lead,
        end: start + text.slice(start, end).trimEnd().length,
      });
    }
    start = end;
  };

  for (let at = 0; at < text.length; at += 1) {
    if (!/[.!?]/.test(text[at]) || insideAtom(unit, at)) continue;
    let end = at + 1;
    while (end < text.length && TRAILING.test(text[end])) end += 1;
    if (end < text.length && !/\s/.test(text[end])) continue;
    close(end);
    at = end - 1;
  }
  close(text.length);
  return spans;
}
