/**
 * @fileoverview raise tests
 * @description Checks the raise variants against the Magic Missile tables of 11 Dec.
 *
 * @module tests/unit/src/modules/labs-trees/domain/spells/raise
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-11
 */

import { describe, expect, it } from 'vitest';

import {
  breakEvenGain,
  budgetCeiling,
  RAISE_VARIANTS,
  raisedCasts,
  raisedPerCast,
  raisedTotal,
  rotePrice,
  type RaiseVariant,
  type Rote,
} from '@/modules/labs-trees/domain/spells/raise';

const FLAT: RaiseVariant = { loss: 'flat', stepOn: 'cast', add: 1 };
const NONE: RaiseVariant = { loss: 'none', stepOn: 'cast', add: 1 };
const DARTS: Rote = { level: 1, casts: 4, perCast: 1, step: 1 };

const totals = (rote: Rote, v: RaiseVariant, last: number): number[] =>
  Array.from({ length: last }, (_, i) => raisedTotal(rote, i + 1, v));

describe('raise', () => {
  it('lists twelve distinct variants', () => {
    expect(new Set(RAISE_VARIANTS.map((v) => JSON.stringify(v))).size).toBe(12);
  });

  it('prices a rote at its level plus the surcharge', () => {
    expect(rotePrice(9, 1)).toBe(10);
    expect(rotePrice(9, 0)).toBe(9);
  });

  it('reproduces the dip of one dart per step under the flat loss', () => {
    expect(totals(DARTS, FLAT, 5)).toEqual([4, 6, 6, 4, 5]);
  });

  it('reproduces two darts per step under the flat loss', () => {
    expect(totals({ ...DARTS, step: 2 }, FLAT, 5)).toEqual([4, 9, 10, 7, 9]);
  });

  it('reproduces the bigger die per step under the flat loss', () => {
    expect(totals({ ...DARTS, perCast: 2.5 }, FLAT, 4)).toEqual([
      10, 10.5, 9, 5.5,
    ]);
  });

  it('reproduces the table without cast loss', () => {
    expect(totals(DARTS, NONE, 9)).toEqual([4, 8, 12, 16, 20, 24, 28, 32, 36]);
    expect(raisedTotal(DARTS, 9, NONE) * 3.5).toBe(126);
  });

  it('reproduces the same-budget ceiling and its darts per cast', () => {
    const levels = [1, 2, 3, 4, 5, 9];
    expect(levels.map((to) => budgetCeiling(DARTS, to, 1))).toEqual([
      4, 6, 8, 10, 12, 20,
    ]);
    expect(
      levels.map(
        (to) => budgetCeiling(DARTS, to, 1) / raisedCasts(DARTS, to, FLAT),
      ),
    ).toEqual([1, 2, 4, 10, 12, 20]);
    expect(budgetCeiling(DARTS, 9, 0)).toBe(36);
  });

  it('keeps casts by the price ratio with a floor of one', () => {
    const ratio: RaiseVariant = { loss: 'ratio', stepOn: 'cast', add: 1 };
    expect([1, 2, 3, 9].map((to) => raisedCasts(DARTS, to, ratio))).toEqual([
      4, 2, 2, 1,
    ]);
  });

  it('adds a step to the rote once when the variant says so', () => {
    const rote: RaiseVariant = { loss: 'flat', stepOn: 'rote', add: 1 };
    expect(raisedTotal(DARTS, 3, rote)).toBe(4);
    expect(raisedPerCast(DARTS, 3, rote)).toBe(2);
    expect(raisedPerCast(DARTS, 3, FLAT)).toBe(3);
  });

  it('casts in the best named mode that is open', () => {
    const moded: Rote = {
      ...DARTS,
      modes: [
        { from: 3, perCast: 9 },
        { from: 5, perCast: 2 },
      ],
    };
    expect(totals(moded, FLAT, 5)).toEqual([4, 6, 18, 9, 9]);
  });

  it('returns the gain a cast needs to break even', () => {
    expect([2, 3, 4, 5, 6].map((c) => breakEvenGain(c, 1))).toEqual([
      1,
      0.5,
      4 / 3 - 1,
      0.25,
      6 / 5 - 1,
    ]);
    expect(breakEvenGain(1, 1)).toBe(0);
  });
});
