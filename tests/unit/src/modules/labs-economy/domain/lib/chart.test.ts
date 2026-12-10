/**
 * @fileoverview Chart helper tests
 * @description Covers decade ticks, day labels, the beeswarm, tooltips and the colour maps.
 *
 * @module tests/unit/src/modules/labs-economy/domain/lib/chart
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { describe, expect, it } from 'vitest';
import {
  daysLabel,
  decades,
  MAP_DOMAIN,
  STATUS_LABEL,
  swarm,
  tipFor,
} from '@/modules/labs-economy/domain/lib/chart';

describe('decades', () => {
  it('lists every power of ten inside the domain', () => {
    const ticks = decades([0.005, 20]);
    expect(ticks.map((t) => [t.v, t.label])).toEqual([
      [0.01, '1 cp'],
      [0.1, '1 sp'],
      [1, '1 gp'],
      [10, '10 gp'],
    ]);
    expect(ticks.map((t) => t.days)).toEqual([0.01 / 0.2, 0.1 / 0.2, 5, 50]);
    expect(decades(MAP_DOMAIN)).toHaveLength(9);
  });
});

describe('daysLabel', () => {
  it('formats fractions, days and years', () => {
    expect(daysLabel(0.05)).toBe('0.05 day');
    expect(daysLabel(50)).toBe('50 days');
    expect(daysLabel(500)).toBe('2 years');
    expect(daysLabel(5e6)).toBe('20,000 years');
  });
});

describe('swarm', () => {
  it('stacks clashing dots centre-out and keeps free dots on the line', () => {
    expect(swarm([10, 10, 10, 50], 2)).toEqual([0, -4, 4, 0]);
  });
  it('falls back to the last offset when every row clashes', () => {
    expect(swarm([0, 0, 0, 0], 1, 1)).toEqual([0, -2, 2, 2]);
  });
});

describe('tipFor', () => {
  it('lists price, corpus and maker', () => {
    expect(
      tipFor({
        name: 'Club',
        price: 0.19,
        corpus: 0.1,
        status: 'changed',
        trade: 'Carpentry',
        min_rung: 'Familiar',
      }),
    ).toBe(
      'Club\n1 sp 9 cp · 0.95 of a day\ncorpus 1 sp (changed)\nmade by Carpentry, familiar and up',
    );
  });
  it('marks anchors and omits a missing rung or corpus', () => {
    expect(
      tipFor({
        name: 'A',
        price: 50,
        sector: 'magic',
        corpus: 50,
        status: 'anchor',
        trade: 'Alchemy',
      }),
    ).toBe('A\n50 gp · 250 days\nkept as an anchor\nmade by Alchemy');
    expect(tipFor({ name: 'B', price: 0.2, corpus: null, status: 'new' })).toBe(
      'B\n2 sp · 1 day',
    );
  });
});

describe('STATUS_LABEL', () => {
  it('names each price status', () => {
    expect(STATUS_LABEL['no market']).toBe('No market');
  });
});
