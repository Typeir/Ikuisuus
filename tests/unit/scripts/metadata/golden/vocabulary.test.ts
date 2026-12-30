/**
 * @fileoverview Tests the grammar vocabulary.
 *
 * @module tests/unit/scripts/metadata/golden/vocabulary.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { grammarVocabulary } from '@scripts/metadata/golden/vocabulary';
import { describe, expect, it } from 'vitest';
import { SHARED_DATA } from './goldenFixture';

describe('grammarVocabulary', () => {
  it('maps both names of a stat to its key', () => {
    const { stats } = grammarVocabulary(SHARED_DATA);
    expect([stats.wis, stats.wisdom]).toEqual(['wis', 'wis']);
  });

  it('takes its terms from the shared data', () => {
    const { damageTypes, conditions } = grammarVocabulary(SHARED_DATA);
    expect(damageTypes).toHaveLength(SHARED_DATA.gameData.damageTypes.length);
    expect(conditions).toHaveLength(SHARED_DATA.gameData.conditions.length);
  });

  it('builds one vocabulary per shared data', () => {
    expect(grammarVocabulary(SHARED_DATA)).toBe(grammarVocabulary(SHARED_DATA));
  });
});
