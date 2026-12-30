/**
 * @fileoverview Tests the checks on one sentence.
 *
 * @module tests/unit/scripts/metadata/consistency/sentenceChecks.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { checkSentence } from '@scripts/metadata/consistency/sentenceChecks';
import type { SentencePlace } from '@scripts/metadata/consistency/types';
import { sentencesOf } from '@scripts/metadata/golden/views';
import { describe, expect, it } from 'vitest';
import { golden } from '../golden/goldenFixture';
import { TERMS } from './checkFixture';

/**
 * Near misses of the first sentence of a source.
 *
 * @param {string} source - MDX source
 * @param {Partial<SentencePlace>} [place] - Where the sentence stands
 * @returns {string[]} Near misses
 */
function misses(source: string, place: Partial<SentencePlace> = {}): string[] {
  const [sentence] = sentencesOf(golden(source).blocks);
  return checkSentence(
    sentence,
    { last: true, table: false, ...place },
    TERMS,
  ).map(({ miss }) => miss);
}

describe('checkSentence', () => {
  it.each([
    'You take [% 1d4 %] turns in a row.',
    'The claw deals [% 1d6 %] instead of [% 1d4 %].',
    'Targets take [% 1d6 %] of the same type.',
    'Dark clouds deal [% 1d6 %].',
  ])('does not ask for a damage type in %j', (source) => {
    expect(misses(source)).toEqual([]);
  });

  it('asks for a damage type of rolled damage', () => {
    expect(misses('The claw deals [% 1d4 %] damage.')).toEqual([
      'typeless-damage',
    ]);
  });

  it('accepts a damage type the next sentence lets the player choose', () => {
    expect(
      misses('The claw deals [% 1d4 %] damage.', {
        next: 'Choose slashing or piercing.',
      }),
    ).toEqual([]);
  });

  it.each([
    'You can change its direction.',
    'When you prepare spells, you can change the list.',
    'Falling creatures take piercing damage.',
  ])('does not call an ordinary word a typo in %j', (source) => {
    expect(misses(source)).toEqual([]);
  });

  it('allows a lead-in with an ellipsis in a table', () => {
    expect(misses('The creature will...')).toEqual(['cut-off']);
    expect(misses('The creature will...', { table: true, last: false })).toEqual(
      [],
    );
  });

  it('allows an ellipsis the sentence goes on after', () => {
    expect(
      misses('Dream not of what you are...', { next: 'but of the sea.' }),
    ).toEqual([]);
  });

  it('allows an ellipsis after a full thought', () => {
    expect(misses('Cracked ribs, torn sinew, lacerations...')).toEqual([]);
  });
});
