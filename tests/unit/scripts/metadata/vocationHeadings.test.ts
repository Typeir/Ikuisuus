/**
 * @fileoverview Tests the feature headings of a vocation.
 *
 * @module tests/unit/scripts/metadata/vocationHeadings.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { sourceLines } from '@scripts/metadata/golden/views';
import {
  findFeature,
  levelFeatures,
  pageHeadings,
} from '@scripts/metadata/vocationHeadings';
import { describe, expect, it } from 'vitest';
import { golden } from './golden/goldenFixture';

const { blocks } = golden(
  `# Warrior

<Feature level="1">

## Rage

You rage.

### Detail

More.

</Feature>

<Feature level="21">

## **Reckless** Attack

You attack.

</Feature>
`,
  'vocation',
);
const headings = pageHeadings(blocks);
const lines = sourceLines(blocks);

describe('pageHeadings', () => {
  it('lists the headings and gives a feature its level', () => {
    expect(headings).toEqual([
      { line: 1, depth: 1, name: 'Warrior' },
      { line: 5, depth: 2, name: 'Rage', level: 1 },
      { line: 9, depth: 3, name: 'Detail' },
      { line: 17, depth: 2, name: 'Reckless Attack', level: 21 },
    ]);
  });
});

describe('findFeature', () => {
  it('stops at the next heading of the same depth', () => {
    expect(findFeature(headings, lines, 'rage')).toEqual({
      startLine: 5,
      endLine: 11,
      heading: '1st Level – Rage',
    });
  });

  it('returns null when no heading has the name', () => {
    expect(findFeature(headings, lines, 'Spellcasting')).toBeNull();
  });
});

describe('levelFeatures', () => {
  it('reads the features that state a level', () => {
    expect(levelFeatures(headings, lines)).toEqual([
      {
        level: 1,
        name: 'Rage',
        heading: '1st Level – Rage',
        startLine: 5,
        endLine: 11,
      },
      {
        level: 21,
        name: 'Reckless Attack',
        heading: '21st Level – Reckless Attack',
        startLine: 17,
        endLine: 19,
      },
    ]);
  });

  it('returns no features for a page without levels', () => {
    expect(levelFeatures([{ line: 1, depth: 1, name: 'Bare' }], [''])).toEqual(
      [],
    );
  });
});
