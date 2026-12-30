/**
 * @fileoverview Rebuilds the grammar input of a golden sentence.
 *
 * @module scripts/metadata/golden/sentenceUnit
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { parseDiceExpression } from '@/lib/md/diceExpressionParser';
import { parseKeywordReference } from '@/lib/md/keywordExpressionParser';
import { parseUnitExpression } from '@/lib/md/unitExpressionParser';
import type { ProseAtom, ProseUnit } from '@/lib/rules-grammar';
import type { GoldenSentence } from './types';

/** Shortcode of any kind with its content. */
const SHORTCODE = /\[([%=#])\s*(.*?)\s*\1\]/g;

/** Placeholder of any kind. */
const PLACEHOLDER = /‹(?:DICE|UNIT|KEYWORD)›/g;

/** A typed value before it has its place. */
type Value = ProseAtom extends infer A
  ? A extends ProseAtom
    ? Omit<A, 'start' | 'end'>
    : never
  : never;

/**
 * Reads the value of one shortcode.
 *
 * @param {string} mark - Mark of the shortcode
 * @param {string} inner - Its content
 * @returns {Value | null} Typed value, or null when the content is malformed
 */
function valueOf(mark: string, inner: string): Value | null {
  if (mark === '%') {
    const read = parseDiceExpression(inner);
    return (
      read && {
        kind: 'dice',
        dice: {
          dice: read.dice,
          modifier: read.modifier ?? undefined,
          damageType: read.damageType ?? undefined,
        },
      }
    );
  }
  if (mark === '=') {
    const read = parseUnitExpression(inner);
    return (
      read && { kind: 'unit', unit: { value: read.numerator, unit: read.unit } }
    );
  }
  const keyword = parseKeywordReference(inner);
  return keyword && { kind: 'keyword', keyword };
}

/**
 * Pairs the placeholders of a sentence with the values of its source.
 *
 * @param {GoldenSentence} sentence - Sentence
 * @returns {ProseUnit} Clean text with its typed values; cited names are plain words
 */
export function sentenceUnit({ text, source }: GoldenSentence): ProseUnit {
  const values = [...(source ?? '').matchAll(SHORTCODE)].flatMap(
    ([, mark, inner]) => valueOf(mark, inner) ?? [],
  );
  const atoms = [...text.matchAll(PLACEHOLDER)].flatMap((match, index) => {
    const value = values[index];
    return value
      ? [{ start: match.index, end: match.index + match[0].length, ...value }]
      : [];
  });
  return { text, atoms };
}
