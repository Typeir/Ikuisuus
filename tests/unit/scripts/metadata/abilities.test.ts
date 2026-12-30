/**
 * @fileoverview Unit tests for the ability names.
 *
 * @module tests/unit/scripts/metadata/abilities.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import {
  ABILITY_MAP,
  abilityKey,
  abilityName,
} from '@scripts/metadata/abilities';
import { describe, expect, it } from 'vitest';

describe('abilityName', () => {
  it('reads the full and the short form in any case', () => {
    expect(['wisdom', 'WIS', 'Wis'].map(abilityName)).toEqual([
      'Wisdom',
      'Wisdom',
      'Wisdom',
    ]);
  });

  it('gives nothing for another word', () => {
    expect(abilityName('luck')).toBeUndefined();
  });
});

describe('abilityKey', () => {
  it('gives the short form of each ability', () => {
    expect(Object.keys(ABILITY_MAP).map(abilityKey)).toEqual([
      'str',
      'dex',
      'con',
      'wis',
      'cha',
    ]);
  });

  it('gives nothing for an ability the game dropped', () => {
    expect(abilityKey('INT')).toBeUndefined();
  });
});
