/**
 * @fileoverview Fuzzy price constant tests
 * @description Covers the appraiser pins, the tail reach and the band middle.
 *
 * @module tests/unit/src/modules/labs-economy/domain/lib/fuzz
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { describe, expect, it } from 'vitest';
import { middle, PINS, TAIL_X } from '@/modules/labs-economy/domain/lib/fuzz';

describe('fuzz constants', () => {
  it('match the artifact', () => {
    expect(PINS).toEqual([-50, -25, -10, 10, 25, 50]);
    expect(TAIL_X).toBe(2.2);
  });
  it('takes the geometric middle of a band', () => {
    expect(middle(1, 4)).toBe(2);
  });
});
