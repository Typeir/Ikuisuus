/**
 * @fileoverview points tests
 * @description Compares level costs, budgets, fits and point-build counts with the artifact, plus unit cases.
 *
 * @module tests/unit/src/modules/labs-trees/domain/trees/points
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';

import { readFixture } from '@tests/fixtures/labs-trees/harness';
import { PAGE_DATA } from '@tests/fixtures/labs-trees/corpus';
import {
  bankAt,
  BUILD_CAP,
  budgetOf,
  colLevel,
  costLookup,
  countPointBuilds,
  draftCostTable,
  parseCostOverrides,
  ptsOf,
  specFit,
  type SpecFit,
  specLevelCosts,
} from '@/modules/labs-trees/domain/trees/points';
import type {
  BudgetMode,
  PointBuildCount,
  Talent,
  Vocation,
} from '@/modules/labs-trees/domain/types';

interface ModeGolden {
  budget: number[];
  fits: SpecFit[];
  own: PointBuildCount[];
  any: PointBuildCount;
}

const golden = readFixture<{
  draftCount: number;
  draftSha: string;
  vocations: Record<
    string,
    {
      levelCosts: number[][];
      colLevel: number[];
      max: ModeGolden;
      median: ModeGolden;
    }
  >;
}>('trees-points.golden.json');

const draft = draftCostTable(PAGE_DATA.vocations);
const cost = costLookup(draft, {});

describe('draftCostTable', () => {
  it('equals the artifact DRAFT_COST', () => {
    expect(Object.keys(draft)).toHaveLength(golden.draftCount);
    expect(
      createHash('sha256').update(JSON.stringify(draft)).digest('hex'),
    ).toBe(golden.draftSha);
  });
});

describe('per-vocation points maths', () => {
  for (const v of PAGE_DATA.vocations.filter((x) => x.specs.length))
    it(`matches the artifact for ${v.slug}`, () => {
      const g = golden.vocations[v.slug];
      expect(v.specs.map((sp) => specLevelCosts(v, sp, cost))).toEqual(
        g.levelCosts,
      );
      expect(Array.from({ length: 23 }, (_, l) => colLevel(v, l))).toEqual(
        g.colLevel,
      );
      for (const mode of ['max', 'median'] as BudgetMode[]) {
        const b = budgetOf(v, mode, cost);
        const B = b.reduce((x, y) => x + y, 0);
        const cache = new Map<string, PointBuildCount>();
        expect(b).toEqual(g[mode].budget);
        expect(v.specs.map((sp) => specFit(v, sp, b, cost))).toEqual(
          g[mode].fits,
        );
        expect(
          v.specs.map((sp) => countPointBuilds(sp.talents, B, cost, cache)),
        ).toEqual(g[mode].own);
        expect(
          countPointBuilds(
            v.specs.flatMap((sp) => sp.talents),
            B,
            cost,
            cache,
          ),
        ).toEqual(g[mode].any);
      }
    });
});

describe('costLookup', () => {
  it('prefers overrides, then draft costs, then 2', () => {
    const lookup = costLookup({ a: { cost: 3, why: '' } }, { b: 1 });
    expect([lookup('a'), lookup('b'), lookup('c')]).toEqual([3, 1, 2]);
  });
});

describe('parseCostOverrides', () => {
  it('parses stored JSON the way the artifact does', () => {
    expect(parseCostOverrides(null)).toEqual({});
    expect(parseCostOverrides('')).toEqual({});
    expect(parseCostOverrides('null')).toEqual({});
    expect(parseCostOverrides('{"x":3}')).toEqual({ x: 3 });
    expect(parseCostOverrides('{bad')).toEqual({});
    expect(parseCostOverrides('5')).toEqual({});
  });
});

describe('budgetOf', () => {
  it('floors the mean of the two middle trees for an even median', () => {
    const v = {
      slotLevels: [3],
      specs: [
        { talents: [{ id: 'a', level: 3 }] },
        { talents: [{ id: 'b', level: 3 }] },
      ],
    } as unknown as Vocation;
    const costs: Record<string, number> = { a: 2, b: 3 };
    expect(budgetOf(v, 'median', (id) => costs[id])).toEqual([2]);
    expect(budgetOf(v, 'max', (id) => costs[id])).toEqual([3]);
  });
});

describe('ptsOf and bankAt', () => {
  it('creates a fresh points state and counts unspent points', () => {
    expect(ptsOf({ spec: 'a', picks: [] })).toEqual({ lvl: 0, buys: [] });
    const pts = { lvl: 1, buys: [{ id: 'x', at: 0 }] };
    expect(ptsOf({ spec: 'a', picks: [], pts })).toBe(pts);
    expect(bankAt(pts, [3, 2, 9], () => 2)).toBe(3);
  });
});

describe('countPointBuilds', () => {
  const t = (id: string, hard: string[], level = 3): Talent =>
    ({
      id,
      name: id,
      spec: 'S',
      level,
      first: '',
      damage: {},
      hard,
      soft: [],
      ruled: [],
      cost: 2,
      costWhy: '',
    }) as Talent;

  it('counts maximal sets that respect hard prerequisites', () => {
    const ts = [t('c', ['b']), t('a', []), t('b', ['a'], 1)];
    expect(countPointBuilds(ts, 4, () => 2)).toEqual({
      count: 1,
      capped: false,
    });
    expect(countPointBuilds(ts, 2, () => 2)).toEqual({
      count: 1,
      capped: false,
    });
    expect(countPointBuilds([t('a', []), t('b', [])], 2, () => 2)).toEqual({
      count: 2,
      capped: false,
    });
  });

  it('stops at the cap and returns the memoised result', () => {
    const cache = new Map<string, PointBuildCount>();
    const ts = [t('a', []), t('b', []), t('c', [])];
    const first = countPointBuilds(ts, 2, () => 2, cache, 2);
    expect(first).toEqual({ count: 2, capped: true });
    expect(countPointBuilds(ts, 2, () => 2, cache, 2)).toBe(first);
    expect(BUILD_CAP).toBe(2000000);
  });
});
