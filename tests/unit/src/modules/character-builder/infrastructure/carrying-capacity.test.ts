/**
 * @fileoverview Carrying Capacity Infrastructure Tests
 * @description Unit tests for carrying capacity computation.
 *
 * @module tests/unit/src/modules/character-builder/infrastructure/carrying-capacity.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-06-02
 */

import { computeCapacity } from '@/modules/character-builder/infrastructure/carrying-capacity';
import { describe, expect, it } from 'vitest';

describe('computeCapacity', () => {
  it('matches the burden table for STR 10 medium biped', () => {
    expect(computeCapacity(10, 'medium', false)).toEqual({
      light: 20,
      medium: 40,
      heavy: 60,
    });
  });

  it('matches STR 15 medium biped', () => {
    expect(computeCapacity(15, 'medium', false)).toEqual({
      light: 30,
      medium: 60,
      heavy: 90,
    });
  });

  it('doubles all thresholds for Large bipeds', () => {
    expect(computeCapacity(15, 'large', false)).toEqual({
      light: 60,
      medium: 120,
      heavy: 180,
    });
  });

  it('uses quadruped multiplier 1.5 at Medium', () => {
    expect(computeCapacity(10, 'medium', true)).toEqual({
      light: 30,
      medium: 60,
      heavy: 90,
    });
  });

  it('uses quadruped multiplier 3 at Large', () => {
    expect(computeCapacity(15, 'large', true)).toEqual({
      light: 90,
      medium: 180,
      heavy: 270,
    });
  });

  it('halves thresholds at Tiny', () => {
    expect(computeCapacity(10, 'tiny', false)).toEqual({
      light: 10,
      medium: 20,
      heavy: 30,
    });
  });

  it('applies the quadruped multiplier below Medium', () => {
    expect(computeCapacity(10, 'tiny', true)).toEqual({
      light: 15,
      medium: 30,
      heavy: 45,
    });
  });

  it('reads STR 30 from the extended table', () => {
    expect(computeCapacity(30, 'medium', false)).toEqual({
      light: 80,
      medium: 160,
      heavy: 240,
    });
  });

  it('reads STR 80 from the extended table', () => {
    expect(computeCapacity(80, 'medium', false)).toEqual({
      light: 580,
      medium: 1160,
      heavy: 1740,
    });
  });

  it('clamps STR above 80 to the STR 80 row', () => {
    expect(computeCapacity(95, 'medium', false)).toEqual({
      light: 580,
      medium: 1160,
      heavy: 1740,
    });
  });

  it('returns zeros for STR below 1', () => {
    expect(computeCapacity(0, 'medium', false)).toEqual({
      light: 0,
      medium: 0,
      heavy: 0,
    });
  });
});
