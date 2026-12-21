/**
 * @fileoverview sheet tests
 * @description Checks the die, tier, price base, effects and broken rules of chosen weapons and armour.
 *
 * @module tests/unit/src/modules/labs-economy/domain/craft/sheet
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-21
 */

import { describe, expect, it } from 'vitest';

import {
  firstChoice,
  type CraftChoice,
} from '@/modules/labs-economy/domain/craft/catalogue';
import {
  armourSheet,
  effectsOf,
  rungOf,
  sheetOf,
  slotProblems,
  stepDie,
  weaponSheet,
} from '@/modules/labs-economy/domain/craft/sheet';
import { CATALOGUE } from '../../../../../../fixtures/labs-economy/craftCatalogue';

const FIRST = firstChoice(CATALOGUE);
const LADDER = CATALOGUE.rules.ladder;

/**
 * Returns the first choice with some fields changed.
 *
 * @param {Partial<CraftChoice>} over - Changed fields.
 * @returns {CraftChoice} Choice.
 */
function choice(over: Partial<CraftChoice>): CraftChoice {
  return { ...FIRST, ...over };
}

describe('rungOf', () => {
  it('finds the rung and falls back to Mundane', () => {
    expect(rungOf(CATALOGUE, choice({ rung: 'True' })).step).toBe(5);
    expect(rungOf(CATALOGUE, choice({ rung: 'Fabled' }))).toEqual({
      name: 'Mundane',
      step: 0,
    });
  });
});

describe('stepDie', () => {
  it('steps along the ladder and holds at both ends', () => {
    expect(stepDie(LADDER, '1d6', 1)).toBe('1d8');
    expect(stepDie(LADDER, '1d6', -5)).toBe('1');
    expect(stepDie(LADDER, '1d6', 40)).toBe('2d12');
    expect(stepDie(LADDER, 'none', 1)).toBe('1d4');
  });
});

describe('weaponSheet', () => {
  it('reads a longsword as the catalogue prices it', () => {
    const sheet = weaponSheet(CATALOGUE, choice({ attributes: ['Pointed'] }));
    expect(sheet.name).toBe('Mundane Hilted Vexing weapon');
    expect(Object.fromEntries(sheet.facts)).toEqual({
      Die: '1d8',
      Finish: 'Edged',
      Attributes: 'Pointed',
      'Art tier to wield it': 'Familiar',
      Masteries: 'Vex, Parry',
      'Masterful Blow': 'Confusing',
    });
    expect(sheet.base).toBeCloseTo(1.56, 2);
    expect(sheet.materials).toBe(3);
    expect(sheet.problems).toEqual([]);
  });

  it('reads a True greatsword two steps up for Two-handed and five for its rung', () => {
    const sheet = weaponSheet(
      CATALOGUE,
      choice({ attributes: ['Unwieldy', 'Two-handed'], rung: 'True' }),
    );
    expect(sheet.facts[0]).toEqual(['Die', '2d12']);
    expect(sheet.facts[3][1]).toBe('Proficient');
    expect(sheet.base).toBeCloseTo(2.08, 2);
    expect(sheet.materials).toBe(4);
  });

  it('reads a weapon with no attributes and an unknown chassis and art', () => {
    const sheet = weaponSheet(CATALOGUE, choice({ chassis: 'x', art: 'y' }));
    expect(Object.fromEntries(sheet.facts)).toMatchObject({
      Die: '1',
      Finish: '',
      Attributes: 'none',
      Masteries: '',
      'Masterful Blow': '',
    });
    expect(sheet.base).toBe(0);
  });

  it('names an attribute the art does not open, a repeated finish and a fifth attribute', () => {
    const sheet = weaponSheet(
      CATALOGUE,
      choice({
        attributes: ['Edged', 'Pointed', 'Unwieldy', 'Two-handed', 'Reach'],
      }),
    );
    expect(sheet.problems).toEqual([
      '5 attributes on a weapon that holds 4',
      'Vexing does not open Reach',
      'Edged is already the finish of Vexing',
    ]);
    expect(sheet.facts[3][1]).toBe('Savant');
    expect(sheet.base).toBeCloseTo(Math.sqrt(0.6 * 1.8) * 5, 6);
  });
});

describe('armourSheet', () => {
  it('adds the rung to the number of the pattern', () => {
    const sheet = armourSheet(CATALOGUE, choice({ rung: 'Superior' }));
    expect(sheet.name).toBe('Superior Full harness');
    expect(sheet.facts).toEqual([
      ['Kind', 'heavy'],
      ['Deflect', '11'],
    ]);
    expect([sheet.base, sheet.materials]).toEqual([70, 5]);
  });

  it('holds the number at zero and reads an unknown pattern as empty', () => {
    const low = armourSheet(
      CATALOGUE,
      choice({ armour: 'Shield', rung: 'Ruined' }),
    );
    expect(low.facts[1]).toEqual(['Dodge', '0']);
    const none = armourSheet(CATALOGUE, choice({ armour: 'x' }));
    expect(none.facts).toEqual([
      ['Kind', ''],
      ['', '0'],
    ]);
    expect([none.base, none.materials]).toEqual([0, 0]);
  });
});

describe('effectsOf', () => {
  it('steps a die for a rung enchantment and counts for a flat one', () => {
    expect(
      effectsOf(CATALOGUE, choice({ enchants: { Kindled: 3, Keen: 2 } })),
    ).toEqual(['Kindled 3: +1d6 fire damage', 'Keen 2: +2 accuracy']);
  });

  it('names a jewel by its quality and its aspect', () => {
    expect(effectsOf(CATALOGUE, choice({ gems: { Ember: 2 } }))).toEqual([
      'Superior Ember <damage:fire>: 2 times per Repose, deal 1d6 fire damage',
    ]);
    expect(effectsOf(CATALOGUE, choice({ gems: { Ember: 9 } }))[0]).toMatch(
      /^ Ember/,
    );
  });
});

describe('slotProblems', () => {
  it('finds none on a True item inside its limits', () => {
    expect(
      slotProblems(
        CATALOGUE,
        choice({ rung: 'True', enchants: { Keen: 5 }, gems: { Ember: 1 } }),
      ),
    ).toEqual([]);
  });

  it('names too many levels, too many sockets and a shared aspect', () => {
    expect(
      slotProblems(
        CATALOGUE,
        choice({
          rung: 'Enhanced',
          enchants: { Keen: 2 },
          gems: { Ember: 1, Cinder: 1 },
        }),
      ),
    ).toEqual([
      '2 enchantment levels on an item that holds 1',
      '2 sockets on an item that holds 1',
      'Two jewels carry <damage:fire>',
    ]);
  });

  it('names a jewel of a higher quality than the item', () => {
    expect(
      slotProblems(CATALOGUE, choice({ rung: 'Superior', gems: { Ember: 3 } })),
    ).toEqual(['Ember is of a higher quality than the item']);
  });

  it('holds nothing on an item under Mundane', () => {
    expect(
      slotProblems(
        CATALOGUE,
        choice({ rung: 'Ruined', enchants: { Keen: 1 } }),
      ),
    ).toEqual(['1 enchantment levels on an item that holds 0']);
  });
});

describe('sheetOf', () => {
  it('reads the kind the choice names', () => {
    expect(sheetOf(CATALOGUE, FIRST).name).toContain('weapon');
    expect(sheetOf(CATALOGUE, choice({ kind: 'armour' })).name).toBe(
      'Mundane Full harness',
    );
  });
});
