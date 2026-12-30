/**
 * @fileoverview Tests the boons of a bloodline.
 *
 * @module tests/unit/scripts/metadata/bloodlineBoons.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { readBoons } from '@scripts/metadata/bloodlineBoons';
import { sourceLines } from '@scripts/metadata/golden/views';
import { describe, expect, it } from 'vitest';
import { golden, SHARED_DATA } from './golden/goldenFixture';

const PAGE = `# Folk

<Bloodline>

<Boons points="6">

## Boons

##### Night Eyes (2 BP)

You see in the dark.

##### Skin <span>Variable, choose one</span>

Pick a skin.

| Option | Cost | Effect |
| --- | --- | --- |
| Stone | 1 | Hard |
| Bark | 2 | Rough |

##### Howl (3 BP)

Everything in the [= 2 stride =] sphere saves WIS or is [# kw:condition:frightened #].

</Boons>

</Bloodline>
`;

/**
 * Reads the boons of a source.
 *
 * @param {string} source - MDX source
 * @returns {ReturnType<typeof readBoons>} Boons
 */
function boonsOf(source: string): ReturnType<typeof readBoons> {
  const { blocks } = golden(source, 'bloodline');
  return readBoons(blocks, sourceLines(blocks), SHARED_DATA);
}

describe('readBoons', () => {
  it('reads name, cost and place in source order', () => {
    const boons = boonsOf(PAGE);
    expect(boons.map(({ name }) => name)).toEqual(['Night Eyes', 'Skin', 'Howl']);
    expect(boons[0]).toMatchObject({ bpValue: 2, startLine: 9, endLine: 11 });
  });

  it('reads the options of a cost table', () => {
    const [, skin] = boonsOf(PAGE);
    expect(skin.bpValue).toBeUndefined();
    expect(skin.subOptionMode).toBe('choose-one');
    expect(skin.subOptions).toMatchObject([
      { name: 'Stone', bpValue: 1, effect: 'Hard' },
      { name: 'Bark', bpValue: 2, effect: 'Rough' },
    ]);
  });

  it('tags a boon from its save clause', () => {
    expect(boonsOf(PAGE)[2].tags).toEqual(
      expect.arrayContaining(['save:wis', 'condition:frightened']),
    );
  });

  it('gives no boons for a page without the section', () => {
    expect(boonsOf('# Folk\n\nNo boons.\n')).toEqual([]);
  });
});
