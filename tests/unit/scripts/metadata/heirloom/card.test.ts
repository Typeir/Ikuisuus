/**
 * @fileoverview Unit tests for the card of an heirloom.
 *
 * @module tests/unit/scripts/metadata/heirloom/card.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { readCard, type HeirloomCard } from '@scripts/metadata/heirloom/card';
import { describe, expect, it } from 'vitest';
import { golden } from '../golden/goldenFixture';

/**
 * Card of a source.
 *
 * @param {string} source - MDX source
 * @returns {HeirloomCard} Card
 */
function card(source: string): HeirloomCard {
  return readCard(golden(source, 'heirloom'));
}

describe('readCard', () => {
  it('cleans the rarity and splits the mastery', () => {
    const { header, mastery } = card(
      '# X\n\n<Heirloom rarity="Rare Heirloom" mastery="**Push** or Slow; Vex — see below">\n\nText.\n\n</Heirloom>',
    );
    expect(header.rarity).toBe('rare');
    expect(mastery).toEqual(['push', 'slow', 'vex']);
  });

  it('reads no mastery from the word none', () => {
    expect(
      card('# X\n\n<Heirloom mastery="None">\n\nText.\n\n</Heirloom>').mastery,
    ).toEqual([]);
  });

  it('reads the entries under page headings, not those inside an entry', () => {
    const { entries } = card(
      '# X\n\n<Heirloom rarity="rare">\n\n## Powers\n\n<Feature>\n\n#### ◆ Glow <span>Blow</span>\n\n<Targets>—</Targets>\n\n<Feature>\n\n##### Inner\n\nText.\n\n</Feature>\n\n</Feature>\n\n</Heirloom>',
    );
    expect(entries).toEqual([{ name: 'Glow', kind: 'feature', tag: 'Blow' }]);
  });

  it('gives an empty card without an heirloom', () => {
    expect(card('# Article\n\nText.')).toEqual({
      header: {},
      mastery: [],
      entries: [],
    });
  });
});
