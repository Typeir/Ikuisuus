/**
 * @fileoverview turn tests
 * @description Checks the turn of a build against the labs martial table and hand-worked swings.
 *
 * @module tests/unit/src/modules/labs-trees/domain/turns/turn
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-14
 */

import { describe, expect, it } from 'vitest';

import type { Build } from '@/modules/labs-trees/domain/turns/build';
import {
  median,
  peerHp,
  pour,
  swingPools,
  turnAt,
  type Fight,
} from '@/modules/labs-trees/domain/turns/turn';

const PLAIN: Build = {
  name: 'plain',
  track: 'martial',
  rank: 1,
  spread: 'main',
  die: 10,
  tough: 0,
  conRank: 0,
  weapon: 4,
  minor: 4,
  flat: 0,
  grand: 'none',
  pour: false,
  offMod: false,
  flatCap: null,
  aim: 0,
};

const OPEN: Fight = { p: 0.65, dr: 0, rule: 'steps' };

/**
 * Labs martial table: level, swings, turn and share of a peer.
 */
const LABS: ReadonlyArray<[number, number, number, number]> = [
  [1, 2, 9, 0.46],
  [4, 3, 14, 0.45],
  [7, 3, 17, 0.41],
  [10, 3, 24, 0.46],
  [12, 4, 36, 0.69],
  [16, 4, 46, 0.61],
  [22, 5, 64, 0.66],
  [28, 5, 86, 0.72],
];

describe('peerHp and pour', () => {
  it('holds 20 at level 1 and 119 at level 28', () => {
    expect([1, 3, 4, 28].map(peerHp)).toEqual([20, 20, 31, 119]);
  });

  it('pours two tier bonuses', () => {
    expect([1, 14, 28].map(pour)).toEqual([2, 10, 20]);
  });
});

describe('swingPools', () => {
  it('makes one swing heavy and one more per Extended Assault', () => {
    const fighter = { ...PLAIN, track: 'fighter' as const };
    expect(swingPools(PLAIN, 7).assault.map((p) => p.flat)).toEqual([7, 0]);
    expect(swingPools(PLAIN, 28).assault.map((p) => p.flat)).toEqual([
      21, 21, 0, 0,
    ]);
    expect(swingPools(fighter, 28).assault.map((p) => p.flat)).toEqual([
      21, 21, 21, 21,
    ]);
  });

  it('keeps the Minor swing to its dice unless the style buys the modifier', () => {
    expect(swingPools(PLAIN, 7).minor?.flat).toBe(0);
    expect(swingPools({ ...PLAIN, offMod: true }, 7).minor?.flat).toBe(7);
    expect(swingPools({ ...PLAIN, minor: null }, 7).minor).toBeNull();
  });

  it('adds Grand Blows on each heavy swing', () => {
    const at = (grand: Build['grand']): number[] =>
      swingPools({ ...PLAIN, grand }, 14).assault.map((p) => p.flat);
    expect(at('none')).toEqual([12, 12, 0]);
    expect(at('heavy')).toEqual([17, 17, 0]);
  });

  it('adds the style flat and the Pour to heavy swings only', () => {
    const b = { ...PLAIN, flat: 2, pour: true };
    expect(swingPools(b, 7).assault.map((p) => p.flat)).toEqual([15, 0]);
  });

  it('caps the heavy swings', () => {
    const b = { ...PLAIN, track: 'fighter' as const, flatCap: 1 };
    expect(swingPools(b, 28).flats).toBe(1);
  });
});

describe('turnAt', () => {
  it('reproduces the labs martial table', () => {
    for (const [level, swings, turn, share] of LABS) {
      const t = turnAt(PLAIN, level, OPEN);
      expect([level, t.swings + 1]).toEqual([level, swings]);
      expect([level, Math.round(t.turn)]).toEqual([level, turn]);
      expect([level, Math.round((t.turn / peerHp(level)) * 100) / 100]).toEqual(
        [level, share],
      );
    }
  });

  it('gives the level 14 swing of 3d10 and two flats of 12 at Mundane', () => {
    const t = turnAt({ ...PLAIN, weapon: 2 }, 14, OPEN);
    expect(t.dice).toEqual({ count: 1, size: 10 });
    expect(t.swings).toBe(3);
    expect(t.rawAssault).toBe(3 * 5.5 + 2 * 12);
  });

  it('gives the Assault of 12.35 at level 7 with half the points in Constitution', () => {
    const t = turnAt({ ...PLAIN, spread: 'half' }, 7, OPEN);
    expect(t.assault).toBeCloseTo(12.35, 10);
  });

  it('holds the chance to hit under the sure hit', () => {
    const t = turnAt({ ...PLAIN, aim: 0.5 }, 1, OPEN);
    expect(t.turn).toBeCloseTo(0.95 * t.rawTurn, 10);
  });

  it('never deals more against damage reduction', () => {
    for (const rule of ['steps', 'flat'] as const)
      for (let level = 1; level <= 30; level++) {
        let last = Infinity;
        for (let dr = 0; dr <= 6; dr++) {
          const now = turnAt(PLAIN, level, { p: 0.65, dr, rule }).turn;
          expect(now).toBeLessThanOrEqual(last + 1e-9);
          last = now;
        }
      }
  });

  it('scales with the chance to hit', () => {
    const half = turnAt(PLAIN, 12, { ...OPEN, p: 0.5 });
    expect(half.turn).toBeCloseTo(half.rawTurn / 2, 10);
    expect(half.assault).toBeLessThan(half.turn);
  });
});

describe('median', () => {
  it('takes the middle or the mean of the two middles', () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 2, 3])).toBe(2.5);
    expect(median([])).toBe(0);
  });
});
