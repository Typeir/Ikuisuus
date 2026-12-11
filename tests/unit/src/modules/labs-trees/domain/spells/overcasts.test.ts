/**
 * @fileoverview overcasts tests
 * @description Checks named modes and written Overcast steps against Excision as its text writes it.
 *
 * @module tests/unit/src/modules/labs-trees/domain/spells/overcasts
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-11
 */

import { describe, expect, it } from 'vitest';

import { PAGE_DATA } from '@tests/fixtures/labs-trees/corpus';
import { DEFAULT_KNOBS } from '@/modules/labs-trees/domain/spells/model';
import {
  modeTier,
  namedModes,
  writtenRotes,
} from '@/modules/labs-trees/domain/spells/overcasts';

const { spells, overcasts } = PAGE_DATA;

describe('overcasts', () => {
  it('keeps a mode at its written distance from where the read put its spell', () => {
    const excision = spells.find((s) => s.name === 'Excision');
    expect(excision && [excision.level, excision.read]).toEqual([4, 9]);
    expect(excision && modeTier(excision, 6, 2)).toBe(5);
    expect(excision && modeTier(excision, 8, 2)).toBe(6);
    expect(excision && modeTier(excision, 2, 2)).toBe(3);
  });

  it('prices the two modes of Excision on their tiers', () => {
    const modes = namedModes(spells, overcasts, DEFAULT_KNOBS, 2).filter(
      (m) => m.spell === 'Excision',
    );
    expect(modes.map((m) => [m.name, m.from, m.tier, m.ownTier])).toEqual([
      ['Hollowing', 6, 5, 3],
      ['Finality', 8, 6, 3],
    ]);
    expect(modes[0].own).toBeCloseTo(29.7);
    expect(modes[0].perCast).toBeCloseTo(89.1);
    expect(modes[1].perCast).toBeCloseTo(111.375);
    expect(
      namedModes(
        spells,
        [{ spell: 'No', step: 0, modes: [] }],
        DEFAULT_KNOBS,
        2,
      ),
    ).toEqual([]);
  });

  it('gives each rote the step and modes its text writes', () => {
    const rotes = writtenRotes(spells, overcasts, DEFAULT_KNOBS, 2);
    const excision = rotes.find((r) => r.name === 'Excision');
    expect(excision?.step).toBeCloseTo(29.7 / 8);
    expect(excision?.modes?.map((m) => m.from)).toEqual([5, 6]);
    expect(rotes.some((r) => r.step === 0 && r.modes?.length === 0)).toBe(true);
    expect(rotes.every((r) => Number.isFinite(r.step))).toBe(true);
    expect(
      writtenRotes(spells, [], DEFAULT_KNOBS, 2).every((r) => !r.step),
    ).toBe(true);
  });
});
