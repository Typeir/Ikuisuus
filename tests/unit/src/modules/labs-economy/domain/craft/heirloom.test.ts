/**
 * @fileoverview Heirloom writer tests
 * @description Checks the rarity band, the parts and the MDX source of a crafted item.
 *
 * @module tests/unit/src/modules/labs-economy/domain/craft/heirloom
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-21
 */

import { describe, expect, it } from 'vitest';

import { CATALOGUE } from '@tests/fixtures/labs-economy/craftCatalogue';
import {
  firstChoice,
  type CraftChoice,
} from '@/modules/labs-economy/domain/craft/catalogue';
import {
  blocksOf,
  entryOf,
  heirloomMdx,
  heirloomOf,
  rarityOf,
} from '@/modules/labs-economy/domain/craft/heirloom';
import { sheetOf } from '@/modules/labs-economy/domain/craft/sheet';

const made = (over: Partial<CraftChoice>, gp: number) => {
  const choice = { ...firstChoice(CATALOGUE), ...over };
  return heirloomOf(CATALOGUE, choice, sheetOf(CATALOGUE, choice), gp);
};

describe('rarityOf', () => {
  it('names the highest band a price reaches', () => {
    expect(
      [10, 50, 1999, 2000, 9e6].map((gp) => rarityOf(CATALOGUE, gp)),
    ).toEqual(['', 'Common', 'Common', 'Rare', 'Rare']);
  });
});

describe('entryOf', () => {
  it('splits at the first colon and keeps later ones', () => {
    expect(entryOf('Keen 2: +2 accuracy: always')).toEqual([
      'Keen 2',
      '+2 accuracy: always',
    ]);
  });
});

describe('heirloomOf', () => {
  it('writes a bare weapon with no rarity, attributes or enchantment', () => {
    expect(made({}, 1)).toEqual({
      title: 'Mundane Hilted Vexing weapon',
      slots: [
        ['base', 'Hilted, Edged, Vexing'],
        ['quality', 'Mundane'],
        ['damage', '1d6'],
        ['mastery', 'Vex, Parry'],
        ['masterfulBlow', 'Confusing'],
      ],
      traits: [],
      features: [],
    });
  });

  it('writes enchantments as traits and jewels as features', () => {
    const h = made(
      {
        attributes: ['Two-handed'],
        rung: 'Superior',
        enchants: { Keen: 1, Kindled: 1 },
        gems: { Ember: 2 },
      },
      4000,
    );
    expect(h.slots).toEqual([
      ['rarity', 'Rare'],
      ['base', 'Hilted, Edged, Vexing'],
      ['attributes', 'Two-handed'],
      ['quality', 'Superior'],
      ['enchantment', 'Kindled 1, Keen 1'],
      ['damage', '2d8'],
      ['mastery', 'Vex, Parry'],
      ['masterfulBlow', 'Confusing'],
    ]);
    expect(h.traits).toEqual([
      ['Kindled 1', '+1 fire damage'],
      ['Keen 1', '+1 accuracy'],
    ]);
    expect(h.features).toEqual([
      [
        'Superior Ember (damage:fire)',
        '2 times per Repose, deal 1d6 fire damage',
      ],
    ]);
  });

  it('writes an armour with its pattern and its number', () => {
    expect(
      made({ kind: 'armour', rung: 'Enhanced', enchants: { Warded: 1 } }, 300)
        .slots,
    ).toEqual([
      ['rarity', 'Common'],
      ['pattern', 'Full harness'],
      ['quality', 'Enhanced'],
      ['enchantment', 'Warded 1'],
      ['deflect', '10'],
    ]);
  });
});

describe('blocksOf', () => {
  it('writes nothing for an empty section', () => {
    expect(blocksOf('Traits', 'Trait', [])).toEqual([]);
  });
});

describe('heirloomMdx', () => {
  it('writes the heirloom template', () => {
    const text = heirloomMdx(
      made(
        {
          rung: 'Enhanced',
          enchants: { Keen: 1, Kindled: 1 },
          gems: { Ember: 1 },
        },
        60,
      ),
    );
    expect(text).toContain(
      '# Enhanced Hilted Vexing weapon\n\n<Heirloom\n  rarity="Common"\n  base="Hilted, Edged, Vexing"',
    );
    expect(text).toContain(
      'masterfulBlow="Confusing">\n\n---\n\n## Attributes',
    );
    expect(text).toContain(
      '## Traits\n\n<Trait>\n\n#### Kindled 1\n\n+1 fire damage\n\n</Trait>\n\n<Trait>\n\n#### Keen 1\n\n+1 accuracy\n\n</Trait>\n\n## Features\n\n<Feature>',
    );
    expect(text.endsWith('</Sheet>\n\n</Heirloom>')).toBe(true);
  });
});
