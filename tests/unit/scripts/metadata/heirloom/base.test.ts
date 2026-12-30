/**
 * @fileoverview Unit tests for the base of an heirloom.
 *
 * @module tests/unit/scripts/metadata/heirloom/base.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import {
  readAttributes,
  readBuiltBase,
  readHeirloomDamage,
  readNounBase,
  splitOutsideBrackets,
} from '@scripts/metadata/heirloom/base';
import { describe, expect, it } from 'vitest';
import { SHARED_DATA } from '../golden/goldenFixture';

describe('splitOutsideBrackets', () => {
  it('keeps a list in brackets whole', () => {
    expect(splitOutsideBrackets('A, B (c, d), E')).toEqual([
      'A',
      'B (c, d)',
      'E',
    ]);
  });
});

describe('readBuiltBase', () => {
  it('reads chassis, finish and art', () => {
    expect(readBuiltBase('Hammered, Pointed, Hammering', SHARED_DATA)).toEqual({
      chassis: 'hammered',
      finish: 'pointed',
      art: 'hammering',
    });
    expect(readBuiltBase('Longsword (Finesse)', SHARED_DATA)).toBeUndefined();
  });
});

describe('readNounBase', () => {
  it('reads the type and the properties', () => {
    expect(readNounBase('Longsword (Finesse, Oddity)', SHARED_DATA)).toEqual({
      type: 'Longsword',
      listed: false,
      properties: ['finesse'],
      tags: ['unique:oddity'],
    });
  });

  it('takes the type of a category from its list', () => {
    expect(readNounBase('Clothing (Robes)', SHARED_DATA)).toMatchObject({
      type: 'Robes',
      listed: true,
    });
    expect(readNounBase('Armor, Helmet', SHARED_DATA).type).toBe('Helmet');
  });

  it('reads only the first brackets', () => {
    expect(
      readNounBase('Longsword (Versatile) and Shield (Defence +3)', SHARED_DATA),
    ).toMatchObject({ properties: ['versatile'], tags: [] });
  });
});

describe('readAttributes', () => {
  it('reads the names and the catalyst types', () => {
    expect(readAttributes('Two-handed, Catalyst (Key, Fold)')).toEqual({
      attributes: ['two-handed', 'catalyst'],
      catalyst: ['key', 'fold'],
    });
  });
});

describe('readHeirloomDamage', () => {
  it('takes the first dice that name a type', () => {
    expect(
      readHeirloomDamage(
        { text: '', dice: [{ dice: '1d10', damageType: 'Slashing' }] },
        { text: '', dice: [{ dice: '1d12' }] },
      ),
    ).toEqual({
      damage: '1d10',
      damageType: 'slashing',
      versatileDamage: '1d12',
    });
    expect(readHeirloomDamage(undefined, undefined)).toBeUndefined();
  });
});
