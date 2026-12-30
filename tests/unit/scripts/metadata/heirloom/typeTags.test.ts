/**
 * @fileoverview Unit tests for the type tags of an heirloom.
 *
 * @module tests/unit/scripts/metadata/heirloom/typeTags.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { typeTags, vocabularyTag } from '@scripts/metadata/heirloom/typeTags';
import { describe, expect, it } from 'vitest';
import { SHARED_DATA } from '../golden/goldenFixture';

describe('vocabularyTag', () => {
  it('tags a known value and drops another', () => {
    expect(vocabularyTag('rarity', 'Very Rare', ['very rare'], 'X')).toEqual([
      'rarity:very-rare',
    ]);
    expect(vocabularyTag('rarity', 'odd', ['rare'], 'X')).toEqual([]);
    expect(vocabularyTag('rarity', undefined, ['rare'], 'X')).toEqual([]);
  });
});

describe('typeTags', () => {
  it('tags a type with the group that knows it', () => {
    expect(typeTags('longsword', 'X', SHARED_DATA, true)).toEqual([
      'weapon:longsword',
    ]);
    expect(typeTags('Heavy Armor', 'X', SHARED_DATA, true)).toEqual([
      'armor:heavy',
    ]);
  });

  it('splits a size word off', () => {
    expect(typeTags('large greatsword', 'X', SHARED_DATA, true)).toEqual([
      'size:large',
      'weapon:greatsword',
    ]);
  });

  it('gives nothing for an unknown type', () => {
    expect(typeTags('thingamajig', 'X', SHARED_DATA, true)).toEqual([]);
  });
});
