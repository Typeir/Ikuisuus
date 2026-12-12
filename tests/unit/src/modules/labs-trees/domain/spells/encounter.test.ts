/**
 * @fileoverview encounter tests
 * @description Checks encounter budgets and body counts against the Experience ladder, by hand.
 *
 * @module tests/unit/src/modules/labs-trees/domain/spells/encounter
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-11
 */

import { describe, expect, it } from 'vitest';

import {
  bodies,
  budgetLevel,
  fightBudget,
  parseMix,
  recoveryBodies,
} from '@/modules/labs-trees/domain/spells/encounter';

const PARTY = { level: 10, worth: 1, size: 4 };

describe('encounter', () => {
  it('parses a mix of fights', () => {
    expect(parseMix('5x3,10x4,27x1')).toEqual([
      { multiple: 5, count: 3 },
      { multiple: 10, count: 4 },
      { multiple: 27, count: 1 },
    ]);
  });

  it('reads the budget at the level times the worth, capped at the ladder', () => {
    expect(budgetLevel(PARTY)).toBe(10);
    expect(budgetLevel({ ...PARTY, worth: 2 })).toBe(20);
    expect(budgetLevel({ level: 28, worth: 2, size: 4 })).toBe(35);
    expect(fightBudget(PARTY, 10)).toBe(5900);
    expect(fightBudget({ ...PARTY, worth: 2 }, 10)).toBe(25000);
  });

  it('counts peers double and each further block of monsters once more', () => {
    expect(bodies(5900, 10, PARTY)).toBe(4);
    expect(bodies(590, 10, PARTY)).toBe(1);
    expect(bodies(5900, 6, PARTY)).toBe(12);
    expect(bodies(5900, 2, PARTY)).toBe(30);
    expect(bodies(5900, 24, PARTY)).toBe(0);
    expect(bodies(5900, 99, PARTY)).toBe(0);
  });

  it('adds the bodies of every fight of a Recovery', () => {
    const mix = parseMix('5x3,10x4');
    expect(recoveryBodies(mix, 10, PARTY)).toBe(3 * 2 + 4 * 4);
    expect(recoveryBodies(mix, 10, { ...PARTY, worth: 2 })).toBe(
      3 * 11 + 4 * 16,
    );
  });
});
