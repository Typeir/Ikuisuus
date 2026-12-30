/**
 * @fileoverview Unit tests for the outline of a stat block.
 *
 * @module tests/unit/scripts/metadata/monster/outline.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { findComponents } from '@scripts/metadata/golden/findBlocks';
import {
  boundariesOf,
  outlineOf,
  type FeatureEntry,
} from '@scripts/metadata/monster/outline';
import { describe, expect, it } from 'vitest';
import { golden } from '../golden/goldenFixture';

/**
 * Outline of a monster with the given body.
 *
 * @param {string} body - Body of the monster
 * @param {string} [component] - Stat component to outline
 * @returns {FeatureEntry[]} Entries
 */
function outline(body: string, component = 'Monster'): FeatureEntry[] {
  const { blocks } = golden(
    `# Beast\n\n<Monster defence="10">\n\n${body}\n\n</Monster>`,
    'monster',
  );
  return outlineOf(findComponents(blocks, component)[0], boundariesOf(blocks));
}

describe('outlineOf', () => {
  it('gives each feature the trigger of its section', () => {
    const entries = outline(
      '## Traits\n\n<Trait>\n\n#### Scales\n\nHard.\n\n</Trait>\n\n## Minor Actions\n\n<Action>\n\n#### Skitter\n\nIt moves.\n\n</Action>',
    );
    expect(entries.map(({ name, trigger }) => [name, trigger])).toEqual([
      ['Scales', 'passive'],
      ['Skitter', 'minor_action'],
    ]);
  });

  it('reads the names in bold of a list as features', () => {
    const entries = outline(
      '## Deeds\n\n### Act\n\n- **Overrun (Costs 2 Deeds).** It moves.\n- **Roar.** It roars.',
    );
    expect(entries.map(({ name, deed }) => [name, deed])).toEqual([
      ['Overrun (Costs 2 Deeds)', 'act'],
      ['Roar', 'act'],
    ]);
  });

  it('ends a feature before the next one', () => {
    const [first, second] = outline(
      '## Traits\n\n<Trait>\n\n#### One\n\nText.\n\n</Trait>\n\n<Trait>\n\n#### Two\n\nText.\n\n</Trait>',
    );
    expect(first.range.to).toBeLessThan(second.range.from);
  });

  it('keeps the features of a statlet with the statlet', () => {
    const body =
      '## Traits\n\n<Statlet kind="creature">\n\n#### Drone\n\n<Trait>\n\n##### Deathburst\n\nIt bursts.\n\n</Trait>\n\n</Statlet>\n\n<Trait>\n\n#### Link\n\nIt knows.\n\n</Trait>';
    expect(outline(body).map(({ name }) => name)).toEqual(['Link']);
    expect(outline(body, 'Statlet').map(({ name }) => name)).toEqual([
      'Deathburst',
    ]);
  });
});

describe('boundariesOf', () => {
  it('lists the lines of the headings', () => {
    expect(boundariesOf(golden('# A\n\nText.\n\n## B\n\nText.').blocks)).toEqual(
      expect.arrayContaining([1, 5]),
    );
  });
});
