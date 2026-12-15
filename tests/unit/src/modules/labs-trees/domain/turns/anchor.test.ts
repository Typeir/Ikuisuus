/**
 * @fileoverview anchor tests
 * @description Checks the reference Assault, the old curve and the worked spells against the check values of the brief.
 *
 * @module tests/unit/src/modules/labs-trees/domain/turns/anchor
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-14
 */

import { describe, expect, it } from 'vitest';

import {
  fiveAttack,
  fiveHp,
  formationDrops,
  landing,
  OLD_K,
  oldK,
  portLevel,
  reference,
  referenceBuilds,
  waste,
  WORKED,
} from '@/modules/labs-trees/domain/turns/anchor';
import { average, parsePool } from '@/modules/labs-trees/domain/turns/dice';
import { turnAt } from '@/modules/labs-trees/domain/turns/turn';

const OPEN = { p: 0.65, dr: 0, rule: 'steps' as const };

describe('oldK', () => {
  it('holds the last listed level at or below', () => {
    expect(oldK(1)).toBe(1.2);
    expect(oldK(7)).toBe(0.39);
    expect(oldK(13)).toBe(0.27);
    expect(oldK(30)).toBe(0.22);
  });

  it('never rises with the level', () => {
    OLD_K.slice(1).forEach(([, k], i) => expect(k).toBeLessThan(OLD_K[i][1]));
  });
});

describe('landing and portLevel', () => {
  it('lands half of a passed save when the spell halves', () => {
    expect(landing(0.65, true)).toBeCloseTo(0.825, 10);
    expect(landing(0.5, true)).toBe(0.75);
    expect(landing(0.65, false)).toBe(0.65);
  });

  it('reads a spell level at twice the level less one', () => {
    expect(WORKED.map((w) => portLevel(w.rank))).toEqual([5, 9, 9, 13, 15]);
  });
});

describe('worked spells', () => {
  it('gives the check values of Pyroblast and Hellfire Orb', () => {
    const at = (name: string): number =>
      average(parsePool(WORKED.find((w) => w.name === name)?.pool ?? '0')) *
      landing(0.65, true);
    expect(Math.round(at('Pyroblast'))).toBe(23);
    expect(Math.round(at('Hellfire Orb'))).toBe(58);
    expect(
      Math.round(average(parsePool('3d6 + 2d6')) * landing(0.65, true)),
    ).toBe(14);
  });
});

describe('reference', () => {
  it('takes the named builds with half their points in Constitution', () => {
    const builds = referenceBuilds();
    expect(builds.map((b) => b.name)).not.toContain('Tank');
    expect(builds.every((b) => b.spread === 'half')).toBe(true);
    expect(builds.length).toBe(8);
  });

  it('is the median expected Assault', () => {
    const builds = referenceBuilds();
    const all = builds
      .map((b) => turnAt(b, 7, OPEN).assault)
      .sort((a, b) => a - b);
    expect(reference(builds, 7, OPEN)).toBe((all[3] + all[4]) / 2);
  });

  it('never falls with a level', () => {
    const builds = referenceBuilds();
    for (let level = 2; level <= 30; level++)
      expect(reference(builds, level, OPEN)).toBeGreaterThanOrEqual(
        reference(builds, level - 1, OPEN),
      );
  });
});

describe('fiveAttack and fiveHp', () => {
  it('swings 2d6 and the modifier once per attack held', () => {
    expect(fiveAttack(1, false)).toBe(10);
    expect(fiveAttack(5, false)).toBe(22);
    expect(fiveAttack(11, false)).toBe(24);
    expect(fiveAttack(11, true)).toBe(36);
    expect(fiveAttack(20, true)).toBe(48);
  });

  it('adds the average die and the modifier each level', () => {
    expect(fiveHp(8, 1, 2)).toBe(10);
    expect(fiveHp(8, 7, 2)).toBe(8 + 6 * 5 + 14);
  });
});

describe('waste and formationDrops', () => {
  it('wastes the damage past the hit points', () => {
    expect(waste(30, 20)).toBe(10);
    expect(waste(10, 20)).toBe(0);
  });

  it('doubles the damage and carries it across members', () => {
    expect(formationDrops(10, 20, 4)).toBe(4);
    expect(formationDrops(5, 20, 4)).toBe(2);
    expect(formationDrops(40, 20, 4)).toBe(4);
    expect(formationDrops(2, 20, 4)).toBe(0);
  });
});
