/**
 * @fileoverview build tests
 * @description Checks scores, quality, weapon dice and hit points against the labs martial table and the rulings of 14 Dec.
 *
 * @module tests/unit/src/modules/labs-trees/domain/turns/build
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-14
 */

import { describe, expect, it } from 'vitest';

import {
  buildHp,
  extended,
  heldRank,
  maxedDie,
  modifier,
  points,
  quality,
  QUALITIES,
  reached,
  score,
  weaponDice,
  CELERITY,
  type Build,
} from '@/modules/labs-trees/domain/turns/build';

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

describe('reached and extended', () => {
  it('counts breakpoints at or below the level', () => {
    expect([1, 4, 11, 12, 30].map((l) => reached(CELERITY, l))).toEqual([
      0, 1, 1, 2, 3,
    ]);
  });

  it('gives the fighter every Extended Assault and others the first', () => {
    expect([7, 8, 16, 24].map((l) => extended('fighter', l))).toEqual([
      0, 1, 2, 3,
    ]);
    expect([7, 8, 16, 24].map((l) => extended('martial', l))).toEqual([
      0, 1, 1, 1,
    ]);
    expect(extended('half', 30)).toBe(1);
  });
});

describe('points, score and modifier', () => {
  it('spends one point a level across the spread', () => {
    for (let level = 1; level <= 30; level++)
      for (const spread of ['main', 'half', 'con'] as const) {
        const p = points(spread, level);
        expect(p.main + p.con).toBe(level);
      }
    expect(points('half', 7)).toEqual({ main: 4, con: 3 });
    expect(points('con', 7)).toEqual({ main: 0, con: 7 });
  });

  it('adds the rank in tier bonuses and rounds a half rank down', () => {
    expect(score(5, 1, 7, 7)).toBe(15);
    expect(score(5, 0.5, 7, 0)).toBe(6);
    expect(score(5, 3, 28, 28)).toBe(63);
  });

  it('matches the stat modifiers of the labs martial table', () => {
    expect(
      [1, 4, 7, 10, 12, 16, 22, 28].map((l) => modifier(PLAIN, l)),
    ).toEqual([3, 5, 7, 9, 10, 13, 17, 21]);
  });

  it('holds Expert from a score of 20 and Savant from 45', () => {
    expect([10, 11, 23, 24].map((l) => heldRank(5, 3, l, l))).toEqual([
      1, 2, 2, 3,
    ]);
    expect(
      [16, 17, 30].map((l) => heldRank(5, 3, l, Math.ceil(l / 2))),
    ).toEqual([1, 2, 2]);
  });

  it('keeps a rank at or under Proficient from level 1', () => {
    expect(heldRank(5, 1, 1, 1)).toBe(1);
    expect(heldRank(5, 0.5, 30, 0)).toBe(0.5);
    expect(heldRank(4, 0, 30, 30)).toBe(0);
  });

  it('gives a build that takes Expert the Proficient modifier until level 11', () => {
    const expert = { ...PLAIN, rank: 2 };
    expect([1, 10, 11, 20].map((l) => modifier(expert, l))).toEqual([
      3, 9, 12, 19,
    ]);
  });

  it('gives 6 at level 7 with half the points in Constitution', () => {
    expect(modifier({ ...PLAIN, spread: 'half' }, 7)).toBe(6);
  });
});

describe('quality and weaponDice', () => {
  it('holds each grade for two tiers, then Perfected at tier 9 and True at tier 10', () => {
    expect(
      [1, 6, 7, 12, 13, 18, 19, 24, 25, 27, 28, 30].map(
        (l) => QUALITIES[quality(l)],
      ),
    ).toEqual([
      'Mundane',
      'Mundane',
      'Enhanced',
      'Enhanced',
      'Superior',
      'Superior',
      'Supreme',
      'Supreme',
      'Perfected',
      'Perfected',
      'True',
      'True',
    ]);
  });

  it('steps the two-handed dice from 1d10 at Mundane', () => {
    expect([1, 7, 13, 19, 28].map((l) => weaponDice(4, l))).toEqual([
      { count: 1, size: 10 },
      { count: 1, size: 12 },
      { count: 2, size: 8 },
      { count: 2, size: 10 },
      { count: 4, size: 8 },
    ]);
  });

  it('never rolls less with a level', () => {
    for (let mundane = 0; mundane <= 6; mundane++)
      for (let level = 2; level <= 30; level++) {
        const now = weaponDice(mundane, level);
        const before = weaponDice(mundane, level - 1);
        expect(now.count * (now.size + 1)).toBeGreaterThanOrEqual(
          before.count * (before.size + 1),
        );
      }
  });
});

describe('maxedDie and buildHp', () => {
  it('steps the hit die a rung per stack of Tough', () => {
    expect([0, 1, 2, 3].map((t) => maxedDie(8, t))).toEqual([8, 10, 12, 16]);
    expect(maxedDie(12, 3)).toBe(24);
  });

  it('adds the die, the level and the Constitution score', () => {
    expect(buildHp(PLAIN, 1)).toBe(10 + 1 + 4);
    expect(buildHp({ ...PLAIN, spread: 'half' }, 7)).toBe(20 + 7 + 4 + 3);
  });

  it('adds a maxed die of Resilience at each Celerity level', () => {
    expect(buildHp(PLAIN, 4) - buildHp(PLAIN, 3)).toBe(11);
    expect(buildHp(PLAIN, 20)).toBe(40 + 20 + 4);
  });

  it('counts the stepped die of Tough in every maxed die', () => {
    const tank = { ...PLAIN, die: 12, tough: 3, spread: 'con' as const };
    expect(buildHp(tank, 20)).toBe(4 * 24 + 20 + 4 + 20);
  });

  it('never loses hit points with a level', () => {
    for (const spread of ['main', 'half', 'con'] as const)
      for (let level = 2; level <= 30; level++)
        expect(buildHp({ ...PLAIN, spread }, level)).toBeGreaterThan(
          buildHp({ ...PLAIN, spread }, level - 1),
        );
  });
});
