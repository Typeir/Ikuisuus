/**
 * @fileoverview Unit tests for the fuzzy price geometry.
 *
 * @module tests/unit/src/modules/labs-economy/domain/charts/fuzz.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { fuzzKey, fuzzSvg } from '@/modules/labs-economy/domain/charts/fuzz';
import type { SvgNode } from '@/modules/labs-economy/domain/charts/svgTree';

const of = (n: SvgNode, tag: string): SvgNode[] =>
  (n.children ?? []).filter((c) => c.tag === tag);

describe('fuzzSvg', () => {
  it('draws the inline band without pins or labels', () => {
    const svg = fuzzSvg({
      lo: 1,
      hi: 2,
      size: 'inline',
      name: 'Club',
      floor: 0.5,
    });
    expect(svg.attrs).toMatchObject({
      class: 'fuzz-svg fuzz-inline',
      viewBox: '0 0 120 14',
      'aria-label': 'Club usual price 10 sp to 20 sp',
    });
    expect(of(svg, 'circle')).toHaveLength(0);
    expect(of(svg, 'text')).toHaveLength(0);
    expect(of(svg, 'rect')).toHaveLength(8);
  });

  it('draws the full band with pins, a floor gap and money labels', () => {
    const svg = fuzzSvg({ lo: 100, hi: 1000, floor: 1, sector: 'magic' });
    expect(of(svg, 'circle')).toHaveLength(6);
    const texts = of(svg, 'text');
    expect(texts.some((t) => t.text === 'band starts ×100 the floor')).toBe(
      true,
    );
    const money = texts.filter((t) => t.money);
    expect(money.map((t) => t.money?.gp)).toEqual([
      1,
      100,
      1000,
      Math.sqrt(100 * 1000),
    ]);
    expect(money[0].attrs.class).toBe('m fz-floor-t');
    expect(texts.some((t) => t.text === '−50')).toBe(true);
  });

  it('formats small and mid gaps and drops the gap when it has no room', () => {
    const gap = (lo: number, floor: number): string | undefined =>
      of(fuzzSvg({ lo, hi: lo * 1.1, floor }), 'text').find((t) =>
        t.text?.startsWith('band'),
      )?.text;
    expect(gap(30, 1)).toBe('band starts ×30 the floor');
    expect(gap(5, 1)).toBe('band starts ×5.0 the floor');
    expect(gap(1.5, 1)).toBeUndefined();
    const narrow = fuzzSvg({ lo: 10, hi: 11, name: 'x' });
    expect(of(narrow, 'text').at(-1)?.attrs.y).toBe(79);
  });
});

describe('fuzzKey', () => {
  it('returns the legend key svgs', () => {
    expect(fuzzKey('forced').children?.[0].attrs.class).toBe(
      'fz-pin fz-forced',
    );
    expect(fuzzKey('tail').children?.[0].attrs.opacity).toBe('.25');
  });
});
