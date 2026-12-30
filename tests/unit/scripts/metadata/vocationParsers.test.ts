/**
 * @fileoverview Vocation parser unit tests.
 * @description Covers the core trait slots and the proficiency splits.
 *
 * @module tests/unit/scripts/metadata/vocationParsers.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-09-07
 */

import {
  parseFixedTrades,
  parseHitDie,
  parseProficiencies,
  parseSavingThrows,
  parseSkillProficiencies,
  readCoreTraits,
} from '@scripts/metadata/vocationParsers';
import { describe, expect, it } from 'vitest';

/** Slots of a vocation. */
const slots = (values: Record<string, string>) =>
  Object.fromEntries(
    Object.entries(values).map(([name, text]) => [name, { text }]),
  );

describe('readCoreTraits', () => {
  it('reads the slots of a vocation', () => {
    expect(
      readCoreTraits(
        slots({
          primaryAbility: 'Dexterity',
          hitDie: 'd8 per Rogue level',
          saves: 'Dexterity and Intelligence',
          skills: 'Choose 2: Athletics or Stealth',
          weapons: 'Simple weapons',
          armor: 'Light armor, Shields',
          trades: '[Thieves Tools](/items/tools/thievery)',
        }),
      ),
    ).toEqual({
      primaryAbility: ['Dexterity'],
      hitDie: 8,
      savingThrows: ['Dexterity', 'Intelligence'],
      skillProficiencies: { count: 2, choices: ['Athletics', 'Stealth'] },
      weaponProficiencies: ['Simple weapons'],
      armorProficiencies: ['Light armor', 'Shields'],
      toolProficiencies: ['Thieves Tools'],
    });
  });

  it('gives empty traits for a vocation without slots', () => {
    expect(readCoreTraits({})).toMatchObject({
      hitDie: 0,
      savingThrows: [],
      armorProficiencies: [],
    });
  });
});

describe('parseHitDie', () => {
  it('extracts the face count from hit die text', () => {
    expect(parseHitDie('d12 per Berserker level')).toBe(12);
    expect(parseHitDie('d8')).toBe(8);
  });

  it('returns 0 when no die is declared', () => {
    expect(parseHitDie('')).toBe(0);
    expect(parseHitDie('No die here.')).toBe(0);
  });
});

describe('parseSavingThrows', () => {
  it('splits bold-wrapped ability lists', () => {
    expect(parseSavingThrows('**Strength** and Constitution')).toEqual([
      'Strength',
      'Constitution',
    ]);
    expect(parseSavingThrows('Dexterity, Wisdom')).toEqual([
      'Dexterity',
      'Wisdom',
    ]);
  });
});

describe('parseSkillProficiencies', () => {
  it('reads the pick count and choices from choose phrasing', () => {
    expect(
      parseSkillProficiencies('Choose 2: Animal Handling, Athletics, Insight'),
    ).toEqual({
      count: 2,
      choices: ['Animal Handling', 'Athletics', 'Insight'],
    });
  });

  it('accepts spelled-out counts and or-joined options', () => {
    expect(
      parseSkillProficiencies('Pick any three: Acrobatics or Stealth'),
    ).toEqual({ count: 3, choices: ['Acrobatics', 'Stealth'] });
  });

  it('defaults to two picks when the value has no colon', () => {
    expect(parseSkillProficiencies('Animal Handling, Athletics')).toEqual({
      count: 2,
      choices: [],
    });
  });
});

describe('parseProficiencies', () => {
  it('splits and-joined proficiency lists', () => {
    expect(parseProficiencies('Light armor, Shields')).toEqual([
      'Light armor',
      'Shields',
    ]);
  });

  it('returns an empty list for none', () => {
    expect(parseProficiencies('None')).toEqual([]);
    expect(parseProficiencies('')).toEqual([]);
  });
});

describe('parseFixedTrades', () => {
  it('extracts tool link names and drops non-tool links', () => {
    const value =
      '[_Tinkers Kit_](/en/library/items/tools/tinkering) and [_Electricians Kit_](/en/library/items/tools/electrics) or [_Rope_](/en/library/items/trinkets/rope)';
    expect(parseFixedTrades(value)).toEqual([
      '_Tinkers Kit_',
      '_Electricians Kit_',
    ]);
  });

  it('dedupes repeated tool links', () => {
    const value =
      '[_Tinkers Kit_](/en/library/items/tools/tinkering), [_Tinkers Kit_](/en/library/items/tools/tinkering)';
    expect(parseFixedTrades(value)).toEqual(['_Tinkers Kit_']);
  });

  it('leaves out a trade the player chooses', () => {
    expect(
      parseFixedTrades(
        '[Smithing](/items/tools/smithing) (or [Pottery](/items/tools/pottery))',
      ),
    ).toEqual(['Smithing']);
  });
});
