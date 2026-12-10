/**
 * @fileoverview strata tests
 * @description Checks the stratum colours and the fallback.
 *
 * @module tests/unit/src/modules/labs-trees/presentation/strata
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { describe, expect, it } from 'vitest';

import {
  STRATUM_COLOUR,
  stratumColour,
} from '@/modules/labs-trees/presentation/strata';

describe('stratumColour', () => {
  it('maps known strata to theme tokens and falls back to true', () => {
    expect(stratumColour('elemental')).toBe(STRATUM_COLOUR.elemental);
    expect(stratumColour(undefined)).toBe(STRATUM_COLOUR.true);
    expect(stratumColour('void')).toBe(STRATUM_COLOUR.true);
  });
});
