/**
 * @fileoverview Tests the shape of a sentence.
 *
 * @module tests/unit/src/lib/rules-grammar/shape.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { sentenceShape } from '@/lib/rules-grammar';
import { describe, expect, it } from 'vitest';
import { VOCABULARY } from './proseFixture';

/**
 * Shape of a sentence.
 *
 * @param {string} text - Sentence
 * @returns {string} Shape
 */
function shape(text: string): string {
  return sentenceShape(
    { text, atoms: [] },
    { start: 0, end: text.length },
    VOCABULARY,
  );
}

describe('sentenceShape', () => {
  it.each([
    ['The moon hums.', '…'],
    ['When the moon hums, take fire damage.', 'when … take {damage}'],
    ['Targets save DEX or fall.', '… save {STAT} …'],
  ])('reduces %j to %j', (text, expected) => {
    expect(shape(text)).toBe(expected);
  });
});
