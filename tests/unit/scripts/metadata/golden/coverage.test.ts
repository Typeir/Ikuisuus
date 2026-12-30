/**
 * @fileoverview Tests the counts of read and unread sentences.
 *
 * @module tests/unit/scripts/metadata/golden/coverage.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { measureCoverage } from '@scripts/metadata/golden/coverage';
import { grammarVocabulary } from '@scripts/metadata/golden/vocabulary';
import { describe, expect, it } from 'vitest';
import { golden, SHARED_DATA } from './goldenFixture';

const SOURCE = [
  'Targets save DEX, halving [% 2d6 fire %].',
  'Targets save CON, halving [% 2d6 fire %].',
  'If the moon hums, run.',
  'The moon hums.',
].join('\n\n');

const coverage = measureCoverage(
  [
    { file: 'a.spell.mdx', record: golden(SOURCE) },
    { file: 'b.rule.mdx', record: golden('A rule.', 'rule') },
  ],
  grammarVocabulary(SHARED_DATA),
);

describe('measureCoverage', () => {
  it('counts parsed and unparsed sentences per kind', () => {
    expect(coverage.kinds).toEqual({
      spell: { parsed: 2, unparsed: 2 },
      rule: { parsed: 0, unparsed: 1 },
    });
    expect(coverage.rules).toEqual({ save: 2 });
  });

  it('lists unparsed shapes that have a template word', () => {
    expect(coverage.unparsed).toEqual([
      { shape: 'if …', count: 1, places: ['a.spell.mdx:5'] },
    ]);
  });

  it('groups clauses by the parts they have', () => {
    expect(coverage.clauses).toEqual([
      {
        shape: 'save + outcome:halving + stat + targets',
        count: 2,
        places: ['a.spell.mdx:1', 'a.spell.mdx:3'],
      },
    ]);
  });
});
