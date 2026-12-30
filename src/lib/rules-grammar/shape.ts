/**
 * @fileoverview Reduces a sentence to the words the templates act on.
 *
 * @module lib/rules-grammar/shape
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import type { TokenType } from 'chevrotain';
import { lexSentence } from './lexer';
import * as T from './tokens';
import type { GrammarVocabulary, ProseUnit } from './types';

/** Mark that stands for any other words. */
const REST = '…';

/** Label of each token type a shape keeps by name. */
const LABELS: ReadonlyMap<TokenType, string> = new Map([
  [T.Dice, '{dice}'],
  [T.Unit, '{unit}'],
  [T.Stat, '{STAT}'],
  [T.Condition, '{condition}'],
  [T.Damage, '{damage}'],
]);

/** Token types a shape keeps as written. */
const KEPT: ReadonlySet<TokenType> = new Set([
  T.Save,
  T.Against,
  T.Halving,
  T.Taking,
  T.Take,
  T.Failing,
  T.Saving,
  T.Gain,
  T.Increase,
  T.Adjust,
  T.Advantage,
  T.Sway,
  T.When,
  T.Unless,
  T.Additional,
  T.Resist,
  T.Briefly,
]);

/**
 * Shape of one sentence, such as `when … take {dice} …`.
 *
 * @param {ProseUnit} unit - Run of prose
 * @param {{ start: number; end: number }} span - Sentence
 * @param {GrammarVocabulary} vocabulary - Terms
 * @returns {string} Template words and typed values, other words as one mark
 */
export function sentenceShape(
  unit: ProseUnit,
  span: { start: number; end: number },
  vocabulary: GrammarVocabulary,
): string {
  const parts: string[] = [];
  for (const { tokenType, image } of lexSentence(unit, span, vocabulary)) {
    if (tokenType === T.Stop) continue;
    const part =
      tokenType === T.Resist || tokenType === T.Briefly
        ? tokenType.name.toLowerCase()
        : (LABELS.get(tokenType) ??
          (KEPT.has(tokenType) ? image.toLowerCase() : REST));
    if (part !== REST || parts[parts.length - 1] !== REST) parts.push(part);
  }
  return parts.join(' ');
}
