/**
 * @fileoverview Tests the grammar input rebuilt from a golden sentence.
 *
 * @module tests/unit/scripts/metadata/golden/sentenceUnit.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { sentenceUnit } from '@scripts/metadata/golden/sentenceUnit';
import { sentencesOf } from '@scripts/metadata/golden/views';
import { readProse } from '@/lib/rules-grammar';
import { grammarVocabulary } from '@scripts/metadata/golden/vocabulary';
import { describe, expect, it } from 'vitest';
import { golden, SHARED_DATA } from './goldenFixture';

describe('sentenceUnit', () => {
  it('gives the grammar the same clause the page gave', () => {
    const [sentence] = sentencesOf(
      golden(
        'Targets in the [= 3 stride =] cube save DEX, halving [% 2d6 + 3 fire %].',
      ).blocks,
    );
    const [read] = readProse(
      sentenceUnit(sentence),
      grammarVocabulary(SHARED_DATA),
    );
    expect(read.clause).toEqual(sentence.clause);
    expect(read.clause).not.toBeNull();
  });

  it('gives plain text no typed values', () => {
    expect(sentenceUnit({ line: 1, text: 'A pot.' })).toEqual({
      text: 'A pot.',
      atoms: [],
    });
  });

  it('keeps each value at its placeholder', () => {
    const { text, atoms } = sentenceUnit({
      line: 1,
      text: 'Be ‹KEYWORD› for ‹UNIT›.',
      source: 'Be [# kw:condition:prone #] for [= 2 stride =].',
    });
    expect(atoms.map(({ start, end }) => text.slice(start, end))).toEqual([
      '‹KEYWORD›',
      '‹UNIT›',
    ]);
  });
});
