/**
 * @fileoverview Unit tests for the stat slot readers.
 *
 * @module tests/unit/scripts/metadata/monster/statSlots.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import {
  lethalityValue,
  readDefence,
  readHitPoints,
  readLethality,
  readList,
  readSaves,
  readScores,
  readSenses,
  readSpeed,
  readTierBonus,
  slotText,
  wholeNumber,
  type Slots,
} from '@scripts/metadata/monster/statSlots';
import { describe, expect, it } from 'vitest';
import { findComponents } from '@scripts/metadata/golden/findBlocks';
import { golden, SHARED_DATA } from '../golden/goldenFixture';

/**
 * Slots of a monster with the given attributes.
 *
 * @param {string} attributes - Attributes as written
 * @returns {Slots} Slots
 */
function slots(attributes: string): Slots {
  const { blocks } = golden(
    `# Beast\n\n<Monster ${attributes}>\n\nText.\n\n</Monster>`,
    'monster',
  );
  return findComponents(blocks, 'Monster')[0].slots;
}

describe('slotText and wholeNumber', () => {
  it('reads text and signed numbers', () => {
    expect(slotText(slots('poise="54"'), 'poise')).toBe('54');
    expect(slotText({}, 'poise')).toBeUndefined();
    expect(['+7', '−4', 'none'].map(wholeNumber)).toEqual([7, -4, undefined]);
  });
});

describe('readSpeed', () => {
  it('reads each movement mode', () => {
    expect(
      readSpeed(
        slots('speed="[= 8 stride =], climb [= 6 stride =], **swim [= 24 stride =]**"'),
      ),
    ).toMatchObject({ walk: 8, climb: 6, swim: 24 });
  });

  it('reads hover as flight and leaves a note out', () => {
    expect(
      readSpeed(slots('speed="[= 4 stride =] ([= 9 stride =] enraged), fly [= 6 stride =] (hover)"')),
    ).toMatchObject({ walk: 4, fly: 6, hover: true });
  });
});

describe('readSenses', () => {
  it('reads the distances and the passive scores', () => {
    expect(
      readSenses(
        slots('senses="Darkvision [= 12 stride =], passive Descry 14"'),
        SHARED_DATA,
      ),
    ).toMatchObject({ darkvision: 12, passiveDescry: 14 });
  });
});

describe('readDefence and readHitPoints', () => {
  it('reads the value, the note and the formula', () => {
    const read = slots(
      'defence="16 (natural)" deflect="6" hitPoints="1,640 ([% 80d20 +800 %])"',
    );
    expect(readDefence(read)).toMatchObject({
      value: 16,
      notes: 'natural',
      deflect: '6',
    });
    expect(readHitPoints(read)).toMatchObject({
      average: 1640,
      formula: '[% 80d20 +800 %]',
    });
    expect(readDefence({})).toBeUndefined();
    expect(readHitPoints({})).toBeUndefined();
  });
});

describe('readScores and readSaves', () => {
  it('keeps the sign', () => {
    expect(readScores(slots('str="18" wis="-4"'))).toEqual({ str: 18, wis: -4 });
    expect(readScores({})).toBeUndefined();
    expect(readSaves(slots('saves="DEX +5, CON +9"'))).toEqual({
      dex: 5,
      con: 9,
    });
  });
});

describe('readList', () => {
  it('splits the entries', () => {
    expect(readList(slots('immunities="Fire, **Poison**"'), 'immunities')).toEqual(
      ['Fire', 'Poison'],
    );
    expect(readList({}, 'immunities')).toEqual([]);
  });
});

describe('lethality', () => {
  it('reads fractions', () => {
    expect(readLethality(slots('lethality="1/2"'))).toBe('1/2');
    expect(lethalityValue('1/2')).toBe(0.5);
  });

  it('gives the stated tier bonus, else derives it', () => {
    expect(readTierBonus(slots('lethality="8" tierBonus="+5"'))).toBe(5);
    expect(readTierBonus(slots('lethality="8"'))).toBe(3);
    expect(readTierBonus({})).toBeUndefined();
  });
});
