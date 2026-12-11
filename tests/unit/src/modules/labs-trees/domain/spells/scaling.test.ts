/**
 * @fileoverview scaling tests
 * @description Checks cantrip steps, the fit line and the growth a raised cast needs, by hand.
 *
 * @module tests/unit/src/modules/labs-trees/domain/spells/scaling
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-11
 */

import { describe, expect, it } from 'vitest';

import {
  addedCast,
  cantripAt,
  fitLine,
  reach,
} from '@/modules/labs-trees/domain/spells/scaling';

describe('scaling', () => {
  it('adds a share of the base at each step a cantrip has passed', () => {
    const at = (level: number): number => cantripAt(4, [8, 16, 24], 1, level);
    expect([1, 7, 8, 16, 30].map(at)).toEqual([4, 4, 8, 12, 16]);
    expect(cantripAt(4, [5], 0.5, 5)).toBe(6);
    expect(cantripAt(4, [], 1, 30)).toBe(4);
  });

  it('grows the fit line from the first level', () => {
    expect(fitLine(10, 2, 3)).toEqual([0, 10, 20, 40]);
  });

  it('raises a cast by a fixed amount per level', () => {
    expect(addedCast(3.5, 1, 1)).toBe(3.5);
    expect(addedCast(3.5, 1, 10)).toBe(35);
    expect(addedCast(3.5, 2, 3)).toBe(17.5);
  });

  it('solves the step and the factor that reach each target', () => {
    const rows = reach(2, [0, 2, 8, 18]);
    expect(rows).toEqual([
      { level: 2, target: 8, step: 3, factor: 4 },
      { level: 3, target: 18, step: 4, factor: 3 },
    ]);
    expect(addedCast(2, rows[1].step, 3)).toBe(18);
  });
});
