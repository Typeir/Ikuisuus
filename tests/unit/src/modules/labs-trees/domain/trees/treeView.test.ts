/**
 * @fileoverview treeView tests
 * @description Compares every vocation page under default state with the artifact, plus unit cases.
 *
 * @module tests/unit/src/modules/labs-trees/domain/trees/treeView
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { describe, expect, it } from 'vitest';

import {
  buildVocationView,
  type ExtractedView,
  readFixture,
} from '@tests/fixtures/labs-trees/harness';
import { PAGE_DATA } from '@tests/fixtures/labs-trees/corpus';
import { draftCostTable } from '@/modules/labs-trees/domain/trees/points';
import { initialTreesState } from '@/modules/labs-trees/domain/trees/state';
import {
  costTitle,
  damageDots,
  fitText,
} from '@/modules/labs-trees/domain/trees/treeView';
import type {
  BudgetMode,
  PointBuildCount,
  Pricing,
  Talent,
} from '@/modules/labs-trees/domain/types';

const pages = readFixture<{
  vocations: Record<string, Record<string, ExtractedView>>;
}>('trees-pages.golden.json');
const draft = draftCostTable(PAGE_DATA.vocations);

describe('vocation pages under default state', () => {
  for (const v of PAGE_DATA.vocations)
    for (const key of ['picks-max', 'points-max', 'points-median']) {
      it(`match the artifact for ${v.slug} ${key}`, () => {
        const [pricing, budget] = key.split('-') as [Pricing, BudgetMode];
        const state = { ...initialTreesState(), pricing, budget };
        const expected = { ...pages.vocations[v.slug][key] };
        delete expected.picker;
        const cache = new Map<string, PointBuildCount>();
        expect(buildVocationView(v, state, draft, cache, true)).toEqual(
          expected,
        );
      });
    }
});

describe('damageDots', () => {
  it('keeps four types and maps unknown types to the true stratum', () => {
    const t = {
      damage: { fire: 1, holy: 1, slashing: 1, poison: 1, true: 1 },
    } as unknown as Talent;
    expect(damageDots(t)).toEqual([
      { type: 'fire', stratum: 'elemental' },
      { type: 'holy', stratum: 'akashic' },
      { type: 'slashing', stratum: 'physical' },
      { type: 'poison', stratum: 'somatic' },
    ]);
    const odd = { damage: { acid: 2 } } as unknown as Talent;
    expect(damageDots(odd)).toEqual([{ type: 'acid', stratum: 'true' }]);
    expect(damageDots({} as unknown as Talent)).toEqual([]);
  });
});

describe('costTitle', () => {
  it('names ribbon, feature and heavy, with feature for any other cost', () => {
    expect([1, 2, 3, 4].map(costTitle)).toEqual([
      'ribbon',
      'feature',
      'heavy',
      'feature',
    ]);
  });
});

describe('fitText', () => {
  it('reports short, spare and exact fits', () => {
    const base = { total: 4, budgetTotal: 4, at: null };
    expect(fitText({ ...base, short: 2, at: 6, spare: -2 })).toBe(
      'short by 2 at level 6',
    );
    expect(fitText({ ...base, short: 0, spare: 3 })).toBe('fits, 3 to spare');
    expect(fitText({ ...base, short: 0, spare: 0 })).toBe('fits exactly');
  });
});
