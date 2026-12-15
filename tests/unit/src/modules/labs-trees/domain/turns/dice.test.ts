/**
 * @fileoverview dice tests
 * @description Checks the damage ladder and each damage reduction reading against the example of 14 Dec.
 *
 * @module tests/unit/src/modules/labs-trees/domain/turns/dice
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-14
 */

import { describe, expect, it } from 'vitest';

import {
  average,
  distribution,
  fitted,
  LADDER,
  maximum,
  nearest,
  parsePool,
  poolText,
  reduced,
  room,
  rung,
  shrink,
  SIZES,
  through,
  type DrRule,
} from '@/modules/labs-trees/domain/turns/dice';

describe('ladder', () => {
  it('holds a rung inside the ladder', () => {
    expect(rung(-2)).toEqual({ count: 1, size: 1 });
    expect(rung(4)).toEqual({ count: 1, size: 10 });
    expect(rung(99)).toBe(LADDER[LADDER.length - 1]);
  });

  it('never lowers the average from one rung to the next', () => {
    const means = LADDER.map((d) => average({ dice: [d], flat: 0 }));
    means.slice(1).forEach((m, i) => expect(m).toBeGreaterThan(means[i]));
  });
});

describe('parsePool and poolText', () => {
  it('reads dice groups and flats', () => {
    expect(parsePool('3d12 + 10')).toEqual({
      dice: [{ count: 3, size: 12 }],
      flat: 10,
    });
    expect(parsePool('10d6+10d6').dice).toHaveLength(2);
    expect(parsePool('7')).toEqual({ dice: [], flat: 7 });
  });

  it('writes a pool back', () => {
    expect(poolText(parsePool('3d12 + 10'))).toBe('3d12 + 10');
    expect(poolText(parsePool('4d6'))).toBe('4d6');
    expect(poolText({ dice: [{ count: 4, size: 1 }], flat: 0 })).toBe('4');
    expect(poolText({ dice: [], flat: 0 })).toBe('0');
  });
});

describe('average and maximum', () => {
  it('takes half a face more than half the size a die', () => {
    expect(average(parsePool('8d6'))).toBe(28);
    expect(average(parsePool('1d10 + 8'))).toBe(13.5);
    expect(maximum(parsePool('8d6'))).toBe(48);
    expect(maximum(parsePool('1d10 + 8'))).toBe(18);
  });
});

describe('shrink', () => {
  it('drops a size a step and stops at a flat 1', () => {
    expect(shrink({ count: 4, size: 8 }, 1)).toEqual({ count: 4, size: 6 });
    expect(shrink({ count: 4, size: 8 }, 3)).toEqual({ count: 4, size: 1 });
    expect(shrink({ count: 4, size: 8 }, 9)).toEqual({ count: 4, size: 1 });
  });
});

describe('steps rule', () => {
  it('counts the sizes above the floor', () => {
    expect(room(parsePool('4d8'))).toBe(3);
    expect(room(parsePool('1d4 + 2d12'))).toBe(5);
    expect(room(parsePool('5'))).toBe(0);
  });

  it('steps 4d8 + 5 to the floor and then shaves the flat', () => {
    const texts = [1, 2, 3, 4, 6].map((dr) => {
      const r = reduced(parsePool('4d8 + 5'), dr, 'steps');
      return poolText(r.pool) + ' less ' + r.off;
    });
    expect(texts).toEqual([
      '4d6 + 5 less 0',
      '4d4 + 5 less 0',
      '4 + 5 less 0',
      '4 + 5 less 1',
      '4 + 5 less 3',
    ]);
    expect(through(parsePool('4d8'), 4, 'steps')).toBe(3);
  });
});

describe('distribution', () => {
  it('sums to one and matches the average', () => {
    for (const text of ['1d4', '2d6', '4d8', '3d12']) {
      const chances = distribution(parsePool(text));
      expect(chances.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10);
      expect(chances.reduce((sum, c, total) => sum + c * total, 0)).toBeCloseTo(
        average(parsePool(text)),
        10,
      );
    }
  });
});

describe('through', () => {
  it('deals 5 with 6d12 and 12 with 3d12 + 10 at DR 6', () => {
    expect(through(parsePool('6d12'), 6, 'steps')).toBe(5);
    expect(through(parsePool('3d12 + 10'), 6, 'steps')).toBe(12);
  });

  it('takes only the flat loss from a spell pool', () => {
    expect(through(parsePool('8d6'), 3, 'flat')).toBeCloseTo(25, 10);
    expect(through(parsePool('1d4'), 6, 'flat')).toBe(0);
  });

  it('never rises with more damage reduction and never exceeds the average', () => {
    const rules: DrRule[] = ['steps', 'flat'];
    for (const size of SIZES.slice(1))
      for (const count of [1, 2, 4, 8])
        for (const flat of [0, 5, 20])
          for (const rule of rules) {
            const pool = { dice: [{ count, size }], flat };
            let last = average(pool);
            for (let dr = 0; dr <= 8; dr++) {
              const got = through(pool, dr, rule);
              expect(got).toBeLessThanOrEqual(last + 1e-9);
              expect(got).toBeGreaterThanOrEqual(0);
              last = got;
            }
          }
  });
});

describe('nearest', () => {
  it('keeps the die size and takes the closest count', () => {
    expect(poolText(nearest(23, 6, 0))).toBe('7d6');
    expect(poolText(nearest(17.5, 6, 0))).toBe('5d6');
    expect(poolText(nearest(30, 8, 8))).toBe('5d8 + 8');
    expect(poolText(nearest(1, 12, 0))).toBe('1d12');
  });

  it('lands within half a die of the target', () => {
    for (const size of SIZES.slice(1))
      for (let target = size; target < 120; target += 3.5)
        expect(
          Math.abs(average(nearest(target, size, 0)) - target),
        ).toBeLessThanOrEqual((size + 1) / 4 + 1e-9);
  });
});

describe('fitted', () => {
  it('equals the nearest pool when nothing is reduced', () => {
    for (const size of SIZES.slice(1))
      for (let target = size; target < 90; target += 4.5)
        expect(fitted(target, size, 0, 0, 'flat')).toEqual(
          nearest(target, size, 0),
        );
  });

  it('adds dice to pay for damage reduction', () => {
    expect(poolText(fitted(28, 6, 0, 0, 'flat'))).toBe('8d6');
    expect(poolText(fitted(28, 6, 0, 3, 'flat'))).toBe('9d6');
    expect(poolText(fitted(28, 6, 0, 3, 'steps'))).toBe('29d6');
  });
});
