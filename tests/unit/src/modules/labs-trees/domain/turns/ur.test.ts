/**
 * @fileoverview ur tests
 * @description Checks the prices in Ur against the turn model and the worked spells against the scores of the spell port.
 *
 * @module tests/unit/src/modules/labs-trees/domain/turns/ur
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-19
 */

import { describe, expect, it } from 'vitest';

import { parseBuild } from '@/modules/labs-trees/domain/turns/catalogue';
import { peerHp, turnAt } from '@/modules/labs-trees/domain/turns/turn';
import {
  castFactor,
  targetFactor,
  UR_KNOBS,
  urPrices,
  urSpells,
  accuracyUr,
  actionUr,
  castExtra,
} from '@/modules/labs-trees/domain/turns/ur';

const OPEN = { p: 0.65, dr: 0, rule: 'steps' as const };
const LEVELS = [7, 13, 19, 25, 28];
const FLOOR = parseBuild('Two-hander|rank=3');

/**
 * Returns the row of one priced thing.
 *
 * @param {string} name - Start of the row name.
 * @returns {number[]} Ur by level.
 */
function row(name: string): number[] {
  return (
    urPrices(FLOOR, LEVELS, OPEN).find((r) => r.name.startsWith(name))?.at ?? []
  );
}

describe('targetFactor', () => {
  it('is one for a single target', () => {
    expect(targetFactor(1, UR_KNOBS)).toBe(1);
  });

  it('adds the same weight for each other target', () => {
    expect(targetFactor(3, UR_KNOBS)).toBeCloseTo(1.6, 10);
    expect(targetFactor(12, UR_KNOBS)).toBeCloseTo(4.3, 10);
  });
});

describe('castFactor', () => {
  it('adds its share of the rote for each cast after the first', () => {
    expect([1, 2, 4].map((c) => castFactor(c))).toEqual([1, 1.5, 1.75]);
    expect(castFactor(3)).toBeCloseTo(5 / 3, 10);
    expect(castFactor(0)).toBe(0);
  });
});

describe('castExtra', () => {
  it('follows the action cost of a spell level', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8].map(castExtra)).toEqual([
      0, 0, 1, 1, 2, 2, 3, 3,
    ]);
    expect(castExtra(9)).toBe(Infinity);
  });
});

describe('actionUr', () => {
  it('splits a turn into its heavy swings and its light swings', () => {
    const act = actionUr(FLOOR, 1, OPEN);
    expect(act.turn).toBeCloseTo(turnAt(FLOOR, 1, OPEN).turn, 10);
    expect(act.major + act.other).toBeCloseTo(act.turn, 10);
    expect(act.other).toBeCloseTo(0.65 * 5.5, 10);
  });
});

describe('urPrices', () => {
  it('holds a point of damage and a hit point still at every level', () => {
    expect(row('+1 damage on one swing')).toEqual(LEVELS.map(() => 0.65));
    expect(row('+1 hit point')).toEqual(LEVELS.map(() => 1));
    expect(row('A barrier')).toEqual(LEVELS.map(() => 1.2));
  });

  it('prices the turn and the peer as the model has them', () => {
    expect(row('A whole turn')).toEqual(
      LEVELS.map((l) => turnAt(FLOOR, l, OPEN).turn),
    );
    expect(row('A peer')).toEqual(LEVELS.map(peerHp));
  });

  it('prices a point of accuracy at a thirteenth of the turn', () => {
    row('+1 accuracy').forEach((ur, i) =>
      expect(ur).toBeCloseTo(row('A whole turn')[i] / 13, 6),
    );
  });

  it('grows accuracy and holds flat damage near still', () => {
    const acc = row('+1 accuracy');
    const every = row('+1 damage on every swing');
    expect(acc[4] / acc[0]).toBeGreaterThan(5);
    expect(every[4] / every[0]).toBeLessThan(2);
  });

  it('counts the swings a flat rides', () => {
    expect(row('+1 damage on every swing').map((x) => x / 0.65)).toEqual([
      3, 4, 4, 5, 5,
    ]);
    expect(row('+1 damage on each heavy swing')[0]).toBe(0.65);
  });

  it('prices a die step and a point of resistance above a point of accuracy', () => {
    LEVELS.forEach((_, i) => {
      expect(row('A die step')[i]).toBeGreaterThan(row('+1 accuracy')[i]);
      expect(row('Resistance 1')[i]).toBeGreaterThan(row('+1 accuracy')[i]);
    });
  });

  it('marks the transformations as approximate Ur', () => {
    const marked = urPrices(parseBuild('Two-hander|rank=3'), [7], OPEN)
      .filter((r) => r.approx)
      .map((r) => r.name);
    expect(marked).toEqual([
      '+1 accuracy, or +1 Defence',
      'A die step on the weapon',
      'Resistance 1',
    ]);
  });

  it('drops the Minor swing of a build that has none', () => {
    const gun = urPrices(parseBuild('Gunner'), [1], OPEN);
    expect(
      gun.find((r) => r.name.startsWith('+1 damage on every'))?.at,
    ).toEqual([0.65]);
  });
});

describe('urSpells', () => {
  const point = (level: number): number =>
    accuracyUr(parseBuild('Two-hander|rank=3'), level, OPEN);

  it('scores Pyroblast on the raw output of tier 2', () => {
    const pyro = urSpells(FLOOR, OPEN, UR_KNOBS)[0];
    expect(pyro.level).toBe(4);
    expect(pyro.ur).toBeCloseTo(17.325, 6);
    expect(pyro.yard).toBe(24);
    expect(pyro.score).toBeCloseTo(1.155, 3);
    expect(pyro.fail).toBeCloseTo(21 / 31, 10);
  });

  it('scores a cast as its Ur over the line', () => {
    for (const s of urSpells(FLOOR, OPEN, UR_KNOBS)) {
      expect(s.cast).toBeCloseTo(s.ur * s.spread, 10);
      expect(s.score).toBeCloseTo(s.cast / s.yard, 10);
    }
  });

  it('adds the rider of Mind Blast and leaves the others as they are', () => {
    const rows = urSpells(FLOOR, OPEN, UR_KNOBS);
    const mind = rows[2];
    expect(mind.rider).toBeCloseTo(3.5 * point(7) * 0.65 * 3 * mind.spread, 10);
    expect(mind.whole).toBeCloseTo((mind.cast + mind.rider) / mind.yard, 10);
    expect(mind.whole).toBeGreaterThan(1);
    expect(mind.fuzz).toBeCloseTo(mind.rider / (mind.cast + mind.rider), 10);
    expect(rows[0].fuzz).toBe(0);
    expect(rows[0].rider).toBe(0);
    expect(rows[0].whole).toBe(rows[0].score);
  });

  it('prices the actions a cast costs and the return on them', () => {
    const rows = urSpells(FLOOR, OPEN, UR_KNOBS);
    expect(rows.map((s) => s.cost)).toEqual([
      'Major',
      'Major + 1',
      'Major + 1',
      'Major + 2',
      'Major + 2',
    ]);
    const act = actionUr(FLOOR, 7, OPEN);
    expect(rows[1].spent).toBeCloseTo(act.major + act.other, 10);
    expect(rows[1].back).toBeCloseTo(rows[1].cast / rows[1].spent, 10);
  });

  it('reads the spells at the first level of their tier', () => {
    expect(urSpells(FLOOR, OPEN, UR_KNOBS).map((s) => s.level)).toEqual([
      4, 7, 7, 13, 13,
    ]);
  });
});
