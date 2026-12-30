/**
 * @fileoverview Unit tests for the numbers of a monster feature.
 *
 * @module tests/unit/scripts/metadata/monster/featureFields.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import type { MonsterFeature } from '@/lib/types/feature';
import { findBlocks } from '@scripts/metadata/golden/findBlocks';
import { sentencesOf, sourceLines } from '@scripts/metadata/golden/views';
import {
  fillFeature,
  readAttack,
  readDamage,
  readRecharge,
  readSave,
  readSpellcasting,
  type FeatureText,
} from '@scripts/metadata/monster/featureFields';
import { describe, expect, it } from 'vitest';
import { golden } from '../golden/goldenFixture';

/**
 * What a component states.
 *
 * @param {string} open - Opening tag
 * @param {string} body - Text below the heading
 * @returns {FeatureText} Slots, text and clauses
 */
function stated(open: string, body: string): FeatureText {
  const name = open.match(/\w+/)?.[0];
  const { blocks } = golden(
    `# Beast\n\n<Monster defence="10">\n\n${open}\n\n#### Lash\n\n${body}\n\n</${name}>\n\n</Monster>`,
    'monster',
  );
  const [block] = findBlocks(blocks, ({ component }) => component === name);
  return {
    own: block.slots,
    slots: block.slots,
    text: sourceLines([block]).join('\n').trim(),
    clauses: sentencesOf([block]).flatMap(({ clause }) =>
      clause ? [clause] : [],
    ),
  };
}

describe('readAttack', () => {
  it('reads a melee and a ranged attack', () => {
    expect(
      readAttack(stated('<Attack accuracy="+7" reach="[= 2 stride =]">', 'One target.')),
    ).toEqual({ type: 'melee', bonus: 7, reach: 2, targets: 'one target' });
    expect(
      readAttack(
        stated('<Attack accuracy="+7" range="[= 6 stride =]/[= 24 stride =]">', 'Shot.'),
      ),
    ).toMatchObject({ type: 'ranged', range: { normal: 6, long: 24 } });
  });

  it('does not take the accuracy of a caster for an attack', () => {
    expect(
      readAttack(stated('<Action accuracy="+9">', 'It casts a spell.')),
    ).toBeUndefined();
  });
});

describe('readSave', () => {
  it('reads the clause with its difficulty', () => {
    expect(
      readSave(stated('<Action>', 'Targets save DEX against DC 17.')),
    ).toEqual({ ability: 'dex', dc: 17 });
  });

  it('takes a difficulty the clause does not give from the slots', () => {
    expect(
      readSave(stated('<Action saveDc="15">', 'Targets save CON.')),
    ).toEqual({ ability: 'con', dc: 15 });
    expect(
      readSave(stated('<Attack accuracy="+7" reach="[= 1 stride =]">', 'Targets save CON.'))
        ?.dc,
    ).toBe(17);
  });
});

describe('readDamage', () => {
  it('reads the hit before the damage of a save', () => {
    expect(
      readDamage(
        stated('<Action>', 'On a hit, 7 ([% 2d6 fire %]). Targets save DEX, halving [% 4d6 frost %].'),
      ),
    ).toEqual({ damage: '2d6', damageType: 'fire' });
    expect(
      readDamage(stated('<Action>', 'Targets save DEX, halving [% 4d6 frost %].')),
    ).toEqual({ damage: '4d6', damageType: 'frost' });
    expect(readDamage(stated('<Action>', 'It roars.'))).toEqual({});
  });
});

describe('readRecharge', () => {
  it('reads the name and the slot', () => {
    expect(readRecharge('Breath (Recharge 5–6)', {})).toEqual({ min: 5, max: 6 });
    expect(readRecharge('Breath', { recharge: { text: '6' } })).toEqual({
      min: 6,
      max: 6,
    });
    expect(readRecharge('Missiles (4 charges, Recharge 4–6)', {})).toEqual({
      charges: 4,
      min: 4,
      max: 6,
    });
    expect(readRecharge('Breath', {})).toBeUndefined();
  });
});

describe('readSpellcasting', () => {
  it('reads the ability, the numbers and the slots', () => {
    expect(
      readSpellcasting(
        stated('<Trait saveDc="18" accuracy="+10">', 'Its casting ability is **WIS**.\n\n1st level (4 slots)'),
      ),
    ).toEqual({
      ability: 'wisdom',
      dc: 18,
      attack_bonus: 10,
      slots: { 1: 4 },
    });
    expect(readSpellcasting(stated('<Trait>', 'It casts.'))).toBeUndefined();
  });
});

describe('fillFeature', () => {
  it('fills the feature from its text', () => {
    const feature: MonsterFeature = { id: 'x', name: 'Lash', flags: [] };
    fillFeature(
      feature,
      stated('<Action>', 'Each additional target in a [= 3 stride =] cone saves DEX. It uses its reaction.'),
    );
    expect(feature).toMatchObject({
      target: { type: 'cone', range: 3 },
      trigger: 'reaction',
      flags: ['escalation'],
    });
  });
});
