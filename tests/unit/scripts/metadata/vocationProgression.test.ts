/**
 * @fileoverview Tests the progression table of a vocation.
 *
 * @module tests/unit/scripts/metadata/vocationProgression.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { readProgression } from '@scripts/metadata/vocationProgression';
import { describe, expect, it } from 'vitest';
import { golden } from './golden/goldenFixture';

const PAGE = `# Rogue

<Vocation hitDie="d8">

## Rogue Progression

<Progression casting="third" feats="4, 8" specialization="Specialization: 9">
  <Column label="Features">
    <Row at="6" unique>**Expertise**</Row>
  </Column>
  <Column label="Sneak Attack">
    <Row at="1">[% 1d6 %]</Row>
    <Row at="3">[% 2d6 %]</Row>
  </Column>
  <Column label="Abandon" values="12, 14, 18" />
</Progression>

<Feature level="1">

## Expertise

Choose two.

### Detail

More.

</Feature>

<Feature level="21">

## **Steady** Aim

Aim.

</Feature>

</Vocation>
`;

describe('readProgression', () => {
  it('reads the features by level, the headers and the slot flag', () => {
    const { blocks } = golden(PAGE, 'vocation');
    expect(readProgression(blocks)).toEqual({
      hasSpellSlots: true,
      headers: [
        'Level',
        'Tier Bonus',
        'Features',
        'Sneak Attack',
        'Abandon',
        '1st',
        '2nd',
        '3rd',
        '4th',
      ],
      features: [
        { level: 1, name: 'Expertise' },
        { level: 4, name: 'Feat' },
        { level: 6, name: 'Expertise' },
        { level: 8, name: 'Feat' },
        { level: 9, name: 'Specialization Feature' },
        { level: 21, name: 'Steady Aim' },
      ],
    });
  });

  it('reads a self-closing table', () => {
    const { blocks } = golden('# X\n\n<Progression casting="full" levels="2" />\n');
    expect(readProgression(blocks)).toEqual({
      features: [],
      hasSpellSlots: true,
      headers: ['Level', 'Tier Bonus', 'Features', '1st'],
    });
  });

  it('gives nothing for a page without a table', () => {
    const { blocks } = golden('# X\n\n| Level | Features |\n| --- | --- |\n');
    expect(readProgression(blocks).features).toEqual([]);
  });
});
