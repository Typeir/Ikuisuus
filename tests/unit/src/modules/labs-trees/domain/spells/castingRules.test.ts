/**
 * @fileoverview castingRules tests
 * @description Checks the counterexample search on hand-built rotes and on the labs spell data.
 *
 * @module tests/unit/src/modules/labs-trees/domain/spells/castingRules
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-11
 */

import { describe, expect, it } from 'vitest';

import { PAGE_DATA } from '@tests/fixtures/labs-trees/corpus';
import {
  bestBuys,
  damageRotes,
  fitGrowth,
  nativeByLevel,
  overBudget,
  overNative,
  type NamedRote,
} from '@/modules/labs-trees/domain/spells/castingRules';
import { DEFAULT_KNOBS } from '@/modules/labs-trees/domain/spells/model';
import type { RaiseVariant } from '@/modules/labs-trees/domain/spells/raise';

const FLAT: RaiseVariant = { loss: 'flat', stepOn: 'cast', add: 1 };
const NONE: RaiseVariant = { loss: 'none', stepOn: 'cast', add: 1 };
const DARTS: NamedRote = {
  name: 'Darts',
  level: 1,
  casts: 4,
  perCast: 1,
  step: 1,
};
const BOLT: NamedRote = {
  name: 'Bolt',
  level: 2,
  casts: 1,
  perCast: 20,
  step: 0,
};

describe('castingRules', () => {
  it('takes the median damage per cast of each spell level', () => {
    const native = nativeByLevel(PAGE_DATA.spells, DEFAULT_KNOBS);
    expect(Object.keys(native).map(Number)).toEqual(
      expect.arrayContaining([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]),
    );
    expect(native[1]).toBeGreaterThan(0);
    expect(native[9]).toBeGreaterThan(native[1]);
  });

  it('counts named modes as spells of their tier', () => {
    const plain = nativeByLevel(PAGE_DATA.spells, DEFAULT_KNOBS);
    const moded = nativeByLevel(PAGE_DATA.spells, DEFAULT_KNOBS, [
      { tier: 10, perCast: 1 },
      { tier: 11, perCast: 7 },
    ]);
    expect(moded[10]).toBeLessThan(plain[10]);
    expect(moded[11]).toBe(7);
    expect(moded[1]).toBe(plain[1]);
  });

  it('builds one rote per damage spell with the gain as its step', () => {
    const rotes = damageRotes(PAGE_DATA.spells, DEFAULT_KNOBS, 0.5);
    expect(rotes.length).toBeGreaterThan(100);
    expect(rotes.every((r) => r.level >= 1 && r.casts >= 1)).toBe(true);
    expect(rotes[0].step).toBe(rotes[0].perCast / 2);
  });

  it('finds the cast that outgrows the fit', () => {
    expect(overNative([DARTS], 1.9, FLAT, 3)).toEqual({
      checked: 2,
      failed: 1,
      worst: { name: 'Darts', level: 1, to: 2, value: 2, bar: 1.9 },
    });
    expect(overNative([DARTS], 2, FLAT, 3).worst).toBeNull();
  });

  it('leaves named modes out of that search and takes a ratio as the bar', () => {
    const moded = { ...DARTS, modes: [{ from: 2, perCast: 99 }] };
    expect(overNative([moded], 2, FLAT, 3).worst).toBeNull();
    expect(overNative([DARTS], () => 1.5, FLAT, 3).failed).toBe(2);
  });

  it('reads the growth per spell level from the fit', () => {
    const growth = fitGrowth(PAGE_DATA.spells, DEFAULT_KNOBS, 2);
    expect(growth).toBeGreaterThan(1.2);
    expect(growth).toBeLessThan(1.5);
  });

  it('finds the rote that holds more than its attunement in base rotes', () => {
    expect(overBudget([DARTS], FLAT, 9).failed).toBe(0);
    expect(overBudget([DARTS], NONE, 3)).toEqual({
      checked: 2,
      failed: 2,
      worst: { name: 'Darts', level: 1, to: 3, value: 12, bar: 8 },
    });
  });

  it('names the best buy at each top spell level', () => {
    expect(bestBuys([DARTS, BOLT], NONE, 3)).toEqual([
      { name: 'Darts', level: 1, to: 1, value: 2, bar: 1 },
      { name: 'Bolt', level: 2, to: 2, value: 20 / 3, bar: 2 },
      { name: 'Bolt', level: 2, to: 2, value: 20 / 3, bar: 3 },
    ]);
    expect(bestBuys([], NONE, 1)).toEqual([
      { name: '', level: 0, to: 0, value: 0, bar: 1 },
    ]);
  });
});
