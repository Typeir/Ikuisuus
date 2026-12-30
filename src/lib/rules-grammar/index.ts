/**
 * @fileoverview Entry of the rules prose grammar.
 *
 * @module lib/rules-grammar
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { lexSentence } from './lexer';
import { parseTokens } from './parser';
import { splitSentences } from './sentences';
import type { GrammarVocabulary, ProseUnit, ReadSentence } from './types';

export { sentenceShape } from './shape';
export type * from './types';

/**
 * Reads every sentence of a run of prose.
 *
 * @param {ProseUnit} unit - Run of prose
 * @param {GrammarVocabulary} vocabulary - Terms
 * @param {boolean} [overcast] - Whether the prose stands in an `<Overcast>`
 * @returns {ReadSentence[]} Sentences in order, each with its clause or null
 */
export function readProse(
  unit: ProseUnit,
  vocabulary: GrammarVocabulary,
  overcast = false,
): ReadSentence[] {
  return splitSentences(unit).map((span) => ({
    ...span,
    clause: parseTokens(
      unit.text,
      lexSentence(unit, span, vocabulary),
      overcast,
    ),
  }));
}
