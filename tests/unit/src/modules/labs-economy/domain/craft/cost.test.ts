/**
 * @fileoverview cost tests
 * @description Checks the price steps against the economy quality page and the levels a purse covers them.
 *
 * @module tests/unit/src/modules/labs-economy/domain/craft/cost
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-21
 */

import { describe, expect, it } from 'vitest';

import {
  firstChoice,
  type CraftChoice,
} from '@/modules/labs-economy/domain/craft/catalogue';
import {
  affordChart,
  affordOf,
  costOf,
  firstLevel,
  materialOf,
} from '@/modules/labs-economy/domain/craft/cost';
import { ladderChart } from '@/modules/labs-economy/domain/charts/ladder';
import { sheetOf } from '@/modules/labs-economy/domain/craft/sheet';
import { CATALOGUE } from '../../../../../../fixtures/labs-economy/craftCatalogue';

const LONGSWORD: CraftChoice = {
  ...firstChoice(CATALOGUE),
  attributes: ['Pointed'],
};

/**
 * Prices a choice on the shared catalogue.
 *
 * @param {Partial<CraftChoice>} over - Fields changed from the longsword.
 * @returns {ReturnType<typeof costOf>} Cost.
 */
function price(over: Partial<CraftChoice>): ReturnType<typeof costOf> {
  const choice = { ...LONGSWORD, ...over };
  return costOf(CATALOGUE, choice, sheetOf(CATALOGUE, choice));
}

describe('materialOf', () => {
  it('returns the price of a grade and 0 for a grade with none', () => {
    expect(materialOf(CATALOGUE, 2)).toBe(100);
    expect(materialOf(CATALOGUE, 0)).toBe(0);
    expect(materialOf(CATALOGUE, 9)).toBe(0);
  });
});

describe('costOf', () => {
  it('prices a Mundane longsword at its pattern, with the DC of the rung', () => {
    const cost = price({});
    expect(cost.bought).toBeCloseTo(1.56, 2);
    expect(cost.crafted).toBeCloseTo(1.56, 2);
    expect(cost.gathered).toBeCloseTo(1.56, 2);
    expect(cost.dc).toBe(10);
  });

  it('takes a share of the pattern under Mundane and has no DC there', () => {
    const cost = price({ rung: 'Ruined' });
    expect(cost.bought).toBeCloseTo(0.156, 3);
    expect(cost.dc).toBe(0);
  });

  it('takes the whole pattern at a rung with no factor', () => {
    const bare = {
      ...CATALOGUE,
      rungs: [{ name: 'Mundane', step: 0 }],
    };
    const cost = costOf(bare, LONGSWORD, sheetOf(bare, LONGSWORD));
    expect(cost.bought).toBeCloseTo(1.56, 2);
  });

  it('prices an Enhanced longsword at +1, and one socket with its materials', () => {
    expect(price({ rung: 'Enhanced' }).bought).toBeCloseTo(46.68, 1);
    expect(
      price({ rung: 'Enhanced', enchants: { Keen: 1 } }).bought,
    ).toBeCloseTo(182.04, 1);
    const full = price({
      rung: 'Enhanced',
      enchants: { Keen: 1 },
      gems: { Ember: 1 },
    });
    expect(full.steps.map(([label]) => label)).toEqual([
      'Mundane pattern',
      'Enhanced, 3 materials',
      '1 enchantment levels',
      '1 sockets',
      '1 jewels',
    ]);
    expect(full.steps[3][1]).toBeCloseTo(546.12 + 42, 1);
    expect(full.bought).toBeCloseTo(546.12 + 42 + 21, 1);
    expect(full.crafted).toBeCloseTo(1.56 + 42 + 42 + 42 + 21, 1);
    expect(full.gathered).toBeCloseTo(1.56, 2);
  });

  it('matches the quality page for a Superior harness at +2', () => {
    const cost = price({
      kind: 'armour',
      rung: 'Superior',
      enchants: { Warded: 2 },
    });
    expect(cost.steps[1][1]).toBe(710);
    expect(cost.bought).toBe(6890);
  });

  it('counts the materials of a rung with none as free', () => {
    const odd = {
      ...CATALOGUE,
      rungs: [...CATALOGUE.rungs, { name: 'Fabled', step: 6 }],
    };
    const choice = { ...LONGSWORD, rung: 'Fabled' };
    const cost = costOf(odd, choice, sheetOf(odd, choice));
    expect(cost.bought).toBeCloseTo(4.68, 2);
  });
});

describe('firstLevel', () => {
  it('returns the first level that covers the cost, or none', () => {
    const [track] = CATALOGUE.purses;
    expect(firstLevel(track, 1)).toBe(1);
    expect(firstLevel(track, 60)).toBe(3);
    expect(firstLevel(track, 5000)).toBeNull();
  });
});

describe('affordOf', () => {
  it('gives one row a purse for bought, crafted and gathered', () => {
    const cost = price({ rung: 'Enhanced', enchants: { Keen: 1 } });
    expect(affordOf(CATALOGUE, cost)).toEqual([
      { purse: 'track', from: [null, 5, 1] },
      { purse: 'hoard', from: [4, 1, 1] },
    ]);
  });
});

describe('affordChart', () => {
  it('draws each purse, a debt as a gap, and three flat cost lines', () => {
    const chart = affordChart(CATALOGUE, price({ rung: 'Enhanced' }));
    expect(chart.categories).toEqual(['1', '2', '3', '4', '5', '6']);
    expect(chart.lines[0].values).toEqual([44, 58, 70, 79, 87, null]);
    expect(chart.lines.map((l) => l.name)).toEqual([
      'track',
      'hoard',
      'bought',
      'crafted, materials bought',
      'crafted, materials gathered',
    ]);
    expect(chart.lines[2].values).toHaveLength(6);
    expect(chart.lines[2].dashed).toBe(true);
    expect(ladderChart(chart).tag).toBe('svg');
  });

  it('draws no levels without a purse and never a cost under a hundredth', () => {
    const none = { ...CATALOGUE, purses: [] };
    expect(affordChart(none, price({})).categories).toEqual([]);
    const free = { ...price({}), gathered: 0 };
    expect(affordChart(CATALOGUE, free).lines[4].values[0]).toBe(0.01);
  });
});
