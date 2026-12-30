/**
 * @fileoverview Tests the nearest term of a misspelled word.
 *
 * @module tests/unit/scripts/metadata/consistency/closestTerm.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { closestTerm } from '@scripts/metadata/consistency/closestTerm';
import { describe, expect, it } from 'vitest';

describe('closestTerm', () => {
  it.each([
    ['frre', ['fire', 'force'], 'fire'],
    ['bludgoning', ['bludgeoning'], 'bludgeoning'],
    ['ligtnin', ['lightning'], 'lightning'],
    ['pyschic', ['psychic'], 'psychic'],
    ['fire', ['fire', 'fires'], null],
    ['fir', ['fire'], null],
    ['colt', ['cold', 'bolt'], 'cold'],
    ['water', ['fire'], null],
  ])('for %s among %j gives %s', (word, terms, expected) => {
    expect(closestTerm(word, terms)).toBe(expected);
  });
});
