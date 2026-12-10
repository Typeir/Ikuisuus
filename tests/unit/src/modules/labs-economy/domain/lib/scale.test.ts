/**
 * @fileoverview Scale tests
 * @description Proves the scale ports equal d3-scale 4.0.2 and d3-array 3.2.4 on recorded reference values.
 *
 * @module tests/unit/src/modules/labs-economy/domain/lib/scale
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { describe, expect, it } from 'vitest';
import ref from '../../../../../../../src/labs/.fixtures/economy/scales.json';
import {
  linearTicks,
  linX,
  logTicks,
  logX,
} from '@/modules/labs-economy/domain/lib/scale';

/**
 * Reads a two-number tuple out of a fixture array.
 *
 * @function pair
 * @param {number[]} a - Fixture array.
 * @returns {[number, number]} Tuple.
 */
function pair(a: number[]): [number, number] {
  return [a[0], a[1]];
}

describe('logX', () => {
  it.each(ref.log)(
    'equals d3 scaleLog().clamp(true) on $domain to $range',
    (c) => {
      const s = logX(pair(c.domain), pair(c.range));
      for (const [v, out] of c.values) expect(s(v)).toBe(out);
    },
  );
  it('carries log ticks', () => {
    expect(logX([0.2, 0.9], [0, 1]).ticks(4)).toEqual(ref.logTicks[1].ticks);
  });
});

describe('linX', () => {
  it.each(ref.linear)('equals d3 scaleLinear() on $domain to $range', (c) => {
    const s = linX(pair(c.domain), pair(c.range));
    for (const [v, out] of c.values) expect(s(v)).toBe(out);
  });
  it('maps everything to NaN over a NaN domain as d3 does', () => {
    expect(linX([Number.NaN, 1], [0, 1])(0.5)).toBeNaN();
  });
  it('carries linear ticks', () => {
    expect(linX([0, 105], [0, 1]).ticks(5)).toEqual(ref.ticks[0].ticks);
  });
});

describe('linearTicks', () => {
  it.each(ref.ticks)('equals d3 ticks($start, $stop, $count)', (c) => {
    expect(linearTicks(c.start, c.stop, c.count)).toEqual(c.ticks);
  });
});

describe('logTicks', () => {
  it.each(ref.logTicks)(
    'equals d3 scaleLog().domain($domain).ticks($count)',
    (c) => {
      expect(logTicks(c.domain[0], c.domain[1], c.count)).toEqual(c.ticks);
    },
  );
});
