/**
 * @fileoverview health tests
 * @description Checks hit points under both rules and the cast measures against them, by hand.
 *
 * @module tests/unit/src/modules/labs-trees/domain/spells/health
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-11
 */

import { describe, expect, it } from 'vitest';

import {
  gridDamage,
  hitPoints,
  parseTargets,
  recoveryShare,
  shareCast,
  stepToKill,
  tierLevel,
  weightCast,
} from '@/modules/labs-trees/domain/spells/health';

describe('health', () => {
  it('parses targets', () => {
    expect(parseTargets('Caster: 6:5:1;Boss:20:40:3')).toEqual([
      { name: 'Caster', die: 6, con: 5, factor: 1 },
      { name: 'Boss', die: 20, con: 40, factor: 3 },
    ]);
  });

  it('gives one die per tier with the first maxed', () => {
    const [caster, boss] = parseTargets('Caster:6:5:1;Boss:20:40:3');
    expect(hitPoints('tier', caster, 1)).toBe(11);
    expect(hitPoints('tier', caster, 20)).toBe(6 + 6 * 4 + 5);
    expect(hitPoints('tier', boss, 28)).toBe(397);
  });

  it('gives the die and the level under the flat rule', () => {
    const [caster] = parseTargets('Caster:6:5:1');
    expect(hitPoints('flat', caster, 1)).toBe(12);
    expect(hitPoints('flat', caster, 20)).toBe(31);
  });

  it('finds the first level of a spell level', () => {
    expect([1, 2, 10].map((t) => tierLevel(t, 3))).toEqual([1, 4, 28]);
  });

  it('solves the step for a one-cast kill', () => {
    expect(stepToKill(35, 3.5, 9)).toBe(1);
    expect(stepToKill(119, 3.5, 9)).toBeCloseTo(3.67, 2);
    expect(stepToKill(20, 3.5, 0)).toBe(0);
  });

  it('sizes a cast by weight or by share of a Recovery', () => {
    expect(weightCast(120, 2)).toBe(60);
    expect(shareCast(120, 0.1, 8, 9)).toBeCloseTo(10.67, 2);
    expect(recoveryShare(60, 9, 120, 8)).toBeCloseTo(0.5625, 4);
    expect(recoveryShare(shareCast(120, 0.1, 8, 3), 3, 120, 8)).toBeCloseTo(
      0.1,
      6,
    );
  });

  it('grows a cast on both axes', () => {
    const cast = {
      perCast: 2,
      storeStep: 1,
      levelSteps: [8, 16],
      levelGain: 0.5,
    };
    expect(gridDamage(cast, 1, 1)).toBe(2);
    expect(gridDamage(cast, 3, 1)).toBe(6);
    expect(gridDamage(cast, 1, 16)).toBe(4);
    expect(gridDamage(cast, 3, 16)).toBe(12);
  });
});
