/**
 * @fileoverview spell model tests
 * @description Compares damage per cast, the fit, tiers and casts with the artifact goldens.
 *
 * @module tests/unit/src/modules/labs-trees/domain/spells/model
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { createHash } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { readFixture } from '@tests/fixtures/labs-trees/harness';
import { PAGE_DATA } from '@tests/fixtures/labs-trees/corpus';
import {
  DEFAULT_KNOBS,
  PER_CHAR_LEVEL,
  castsAt,
  evFit,
  evOf,
  fitExpect,
  hitF,
  medianOf,
  sideMean,
  spellRows,
  tierOf,
} from '@/modules/labs-trees/domain/spells/model';
import type {
  DamageFit,
  SpellKnobs,
  SpellPlace,
  SpellRow,
} from '@/modules/labs-trees/domain/spells/model';
import type { Spell } from '@/modules/labs-trees/domain/types';

type RowTuple = (number | boolean | null)[];

const golden = readFixture<{
  knobs: SpellKnobs;
  sideMean: number;
  perCharLevel: number;
  fit: DamageFit;
  slugs: string[];
  rows: RowTuple[];
  medianSamples: number[];
  tierSamples: number[];
  dropRows: RowTuple[];
}>('spells-default.golden.json');

const grid = readFixture<{
  fits: Record<string, DamageFit>;
  grid: Record<
    string,
    { sha: string; perTier: number[]; capped: number; dropped: number }
  >;
}>('spells-grid.golden.json');

const spells = PAGE_DATA.spells;

const tuple = (x: SpellRow): RowTuple => [
  x.today,
  x.todayT,
  x.read,
  x.readT,
  x.placedT,
  x.casts,
  x.capped,
  x.dropped,
  x.delta,
  x.big,
  x.ev,
  x.ratio,
];

const sha = (s: string): string => createHash('sha256').update(s).digest('hex');

describe('constants', () => {
  it('match the artifact knobs and growth', () => {
    expect(DEFAULT_KNOBS).toEqual(golden.knobs);
    expect(PER_CHAR_LEVEL).toBe(golden.perCharLevel);
  });
});

describe('medianOf and tierOf', () => {
  it('match the sampled values', () => {
    expect(
      [[], [3], [1, 2], [5, 1, 3], [4, 1, 3, 2], [2, 2, 9, 1, 0.5]].map(
        medianOf,
      ),
    ).toEqual(golden.medianSamples);
    expect([0, 1, 2, 3, 4, 6, 7, 21, 22, 30].map(tierOf)).toEqual(
      golden.tierSamples,
    );
  });
});

describe('hitF', () => {
  it('hits always without a defence, halves on a save and uses accuracy otherwise', () => {
    expect(hitF('none', false, 65)).toBe(1);
    expect(hitF('DEX', true, 60)).toBeCloseTo(0.8);
    expect(hitF('AC', false, 65)).toBeCloseTo(0.65);
  });
});

describe('evOf', () => {
  it('returns 0 for a spell without damage inputs', () => {
    expect(evOf({ ...spells[0], ev: undefined } as Spell, DEFAULT_KNOBS)).toBe(
      0,
    );
  });
});

describe('sideMean and evFit', () => {
  it('match the artifact', () => {
    expect(sideMean(spells)).toBe(golden.sideMean);
    expect(evFit(spells, DEFAULT_KNOBS)).toEqual(golden.fit);
  });

  it('returns 0 without a side check', () => {
    expect(sideMean([])).toBe(0);
  });

  it('matches every sampled accuracy, uptime and swings fit', () => {
    for (const [key, fit] of Object.entries(grid.fits)) {
      const [acc, upt, swings] = key.split('|').map(Number);
      expect(
        evFit(spells, { ...DEFAULT_KNOBS, acc, upt, swings }),
        key,
      ).toEqual(fit);
    }
  });
});

describe('fitExpect and castsAt', () => {
  it('grows by the growth rate for a spell without damage', () => {
    const fit = evFit(spells, DEFAULT_KNOBS);
    expect(fitExpect(fit, 0, 'instant')).toBeCloseTo(Math.exp(fit.a.instant));
    expect(castsAt(spells[0], 0, fit, 4, 3, DEFAULT_KNOBS, 0)).toBeCloseTo(
      3 * PER_CHAR_LEVEL,
    );
  });
});

describe('spellRows', () => {
  it('matches every default row in data order', () => {
    const rows = spellRows(spells, DEFAULT_KNOBS);
    expect(rows.map((x) => x.spell.slug)).toEqual(golden.slugs);
    expect(rows.map(tuple)).toEqual(golden.rows);
  });

  it('matches every row with the drop placement', () => {
    expect(
      spellRows(spells, { ...DEFAULT_KNOBS, place: 'drop' }).map(tuple),
    ).toEqual(golden.dropRows);
  });

  it('matches the hash and counts of every sampled knob combination', () => {
    for (const [key, want] of Object.entries(grid.grid)) {
      const [place, side, base, acc, upt, swings] = key.split('|');
      const st: SpellKnobs = {
        ...DEFAULT_KNOBS,
        place: place as SpellPlace,
        side: side === 'true',
        base: +base,
        acc: +acc,
        upt: +upt,
        swings: +swings,
      };
      const rows = spellRows(spells, st).map(tuple);
      expect(sha(JSON.stringify(rows)), key).toBe(want.sha);
    }
  });
});
