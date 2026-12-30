/**
 * @fileoverview Tests the sentence splitter.
 *
 * @module tests/unit/src/lib/rules-grammar/sentences.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { splitSentences } from '@/lib/rules-grammar/sentences';
import { describe, expect, it } from 'vitest';
import { prose } from './proseFixture';

/**
 * Texts of the sentences of a source.
 *
 * @param {string} source - Run of prose
 * @returns {string[]} Sentences
 */
function split(source: string): string[] {
  const unit = prose(source);
  return splitSentences(unit).map(({ start, end }) =>
    unit.text.slice(start, end),
  );
}

describe('splitSentences', () => {
  it('splits at a stop before a blank', () => {
    expect(split('Targets save DEX.\nFailing targets fall.')).toEqual([
      'Targets save DEX.',
      'Failing targets fall.',
    ]);
  });

  it('keeps a decimal and a closing quote whole', () => {
    expect(split('It weighs 1.5 stone. "Run." He ran')).toEqual([
      'It weighs 1.5 stone.',
      '"Run."',
      'He ran',
    ]);
  });

  it('gives nothing for blank text', () => {
    expect(split('  ')).toEqual([]);
  });
});
