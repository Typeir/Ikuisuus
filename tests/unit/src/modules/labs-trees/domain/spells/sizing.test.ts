/**
 * @fileoverview sizing tests
 * @description Checks the ruled limit of one casting and the peer-sized native cast against hand-worked values.
 *
 * @module tests/unit/src/modules/labs-trees/domain/spells/sizing
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-12
 */

import { describe, expect, it } from 'vitest';

import { PAGE_DATA } from '@tests/fixtures/labs-trees/corpus';
import {
  fitGrowth,
  grown,
} from '@/modules/labs-trees/domain/spells/castingRules';
import {
  limitAt,
  parsePlacements,
} from '@/modules/labs-trees/domain/spells/celerity';
import { DEFAULT_KNOBS } from '@/modules/labs-trees/domain/spells/model';
import {
  barGrowth,
  limitSteps,
  peerCasts,
  zenithLimit,
  type ZenithCaster,
} from '@/modules/labs-trees/domain/spells/sizing';

const FULL: ZenithCaster = {
  pace: 3,
  cap: 10,
  add: 1,
  placement: parsePlacements('Full:4,12,20/16,24')[0],
  levels: 30,
};

const HALF: ZenithCaster = {
  ...FULL,
  pace: 6,
  placement: parsePlacements('Half:4,12,20/16')[0],
};

const at = (c: ZenithCaster, factors: number[], levels: number[]): number[] =>
  levels.map((l) => limitAt(zenithLimit(c, factors), l));

describe('sizing', () => {
  it('holds a casting to the price of a rote at the top spell level', () => {
    expect(at(FULL, [1, 1], [15, 16, 18, 19, 22, 28])).toEqual([
      Infinity,
      7,
      7,
      8,
      9,
      11,
    ]);
  });

  it('gives the greater form one and a half times that, rounded down', () => {
    expect(at(FULL, [1, 1.5], [23, 24, 25, 28, 30])).toEqual([
      9, 13, 15, 16, 16,
    ]);
  });

  it('follows the slower top spell level of a half caster', () => {
    expect(at(HALF, [1, 1.5], [16, 19, 25, 30])).toEqual([4, 5, 6, 6]);
  });

  it('drops the surcharge when a rote costs its level', () => {
    expect(at({ ...FULL, add: 0 }, [1, 1.5], [16, 24])).toEqual([6, 12]);
  });

  it('reads a limit text as the ruled limit or as fixed steps', () => {
    expect(limitSteps('zenith:1,1.5', FULL)).toEqual(
      zenithLimit(FULL, [1, 1.5]),
    );
    expect(limitSteps('8:4', FULL)).toEqual([{ from: 8, limit: 4 }]);
    expect(limitSteps('', FULL)).toEqual([]);
  });

  it('sizes the native cast of each spell level at one peer', () => {
    const casts = peerCasts({ name: 'Peer', die: 20, con: 0, factor: 1 }, 10);
    expect(Object.keys(casts)).toHaveLength(10);
    expect([casts[1], casts[2], casts[4], casts[10]]).toEqual([
      20, 31, 53, 119,
    ]);
  });

  it('holds a raised cast against the growth of the peer when one is given', () => {
    const bar = barGrowth(PAGE_DATA.spells, DEFAULT_KNOBS, 3, 'Peer:20:0:1');
    expect(grown(bar, 1, 2)).toBeCloseTo(31 / 20);
    expect(grown(bar, 9, 10)).toBeCloseTo(119 / 108);
    expect(grown(bar, 1, 10)).toBeCloseTo(119 / 20);
  });

  it('falls back to the damage fit without a peer', () => {
    const fit = fitGrowth(PAGE_DATA.spells, DEFAULT_KNOBS, 3);
    expect(barGrowth(PAGE_DATA.spells, DEFAULT_KNOBS, 3)).toBe(fit);
    expect(grown(fit, 2, 4)).toBeCloseTo(fit * fit);
  });
});
