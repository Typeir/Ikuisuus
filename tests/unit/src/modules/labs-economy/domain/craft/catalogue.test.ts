/**
 * @fileoverview catalogue tests
 * @description Checks the list helper, the arts of a chassis and the changes of a choice.
 *
 * @module tests/unit/src/modules/labs-economy/domain/craft/catalogue
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-21
 */

import { describe, expect, it } from 'vitest';

import {
  artsOf,
  firstChoice,
  listOf,
  withChassis,
  withKind,
  withSize,
} from '@/modules/labs-economy/domain/craft/catalogue';
import { CATALOGUE } from '../../../../../../fixtures/labs-economy/craftCatalogue';

describe('listOf', () => {
  it('splits and trims, and gives none for an empty text', () => {
    expect(listOf('Vex,  Parry ')).toEqual(['Vex', 'Parry']);
    expect(listOf('')).toEqual([]);
  });
});

describe('artsOf', () => {
  it('returns the arts that name the chassis', () => {
    expect(artsOf(CATALOGUE, 'Hilted').map((a) => a.name)).toEqual([
      'Vexing',
      'Binding',
    ]);
    expect(artsOf(CATALOGUE, 'Slung')).toEqual([]);
  });
});

describe('firstChoice', () => {
  it('starts on the first parts at Mundane with nothing added', () => {
    expect(firstChoice(CATALOGUE)).toEqual({
      kind: 'weapon',
      chassis: 'Hilted',
      art: 'Vexing',
      attributes: [],
      armour: 'Full harness',
      rung: 'Mundane',
      enchants: {},
      gems: {},
    });
  });

  it('gives empty names for an empty catalogue', () => {
    const empty = {
      ...CATALOGUE,
      chassis: [],
      arts: [],
      armours: [],
      rungs: [],
    };
    const first = firstChoice(empty);
    expect([first.chassis, first.art, first.armour, first.rung]).toEqual([
      '',
      '',
      '',
      '',
    ]);
  });
});

describe('withChassis', () => {
  it('moves to the first art of the chassis and drops the attributes', () => {
    const start = { ...firstChoice(CATALOGUE), attributes: ['Pointed'] };
    const moved = withChassis(CATALOGUE, start, 'Hafted');
    expect([moved.chassis, moved.art, moved.attributes]).toEqual([
      'Hafted',
      'Binding',
      [],
    ]);
    expect(withChassis(CATALOGUE, start, 'Slung').art).toBe('');
  });
});

describe('withKind', () => {
  it('changes the kind and clears the enchantments and jewels', () => {
    const start = {
      ...firstChoice(CATALOGUE),
      enchants: { Keen: 1 },
      gems: { Ember: 1 },
    };
    const moved = withKind(start, 'armour');
    expect([moved.kind, moved.enchants, moved.gems]).toEqual([
      'armour',
      {},
      {},
    ]);
  });
});

describe('withSize', () => {
  it('sets a size and drops the entry at zero', () => {
    const one = withSize(firstChoice(CATALOGUE), 'enchants', 'Keen', 2);
    expect(one.enchants).toEqual({ Keen: 2 });
    const two = withSize(one, 'gems', 'Ember', 3);
    expect(two.gems).toEqual({ Ember: 3 });
    expect(withSize(two, 'enchants', 'Keen', 0).enchants).toEqual({});
  });
});
