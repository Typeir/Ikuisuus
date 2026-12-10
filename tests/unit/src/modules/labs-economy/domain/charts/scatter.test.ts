/**
 * @fileoverview Unit tests for the scatter geometry.
 *
 * @module tests/unit/src/modules/labs-economy/domain/charts/scatter.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { scatterChart } from '@/modules/labs-economy/domain/charts/scatter';
import type { SvgNode } from '@/modules/labs-economy/domain/charts/svgTree';

const all = (n: SvgNode): SvgNode[] => [n, ...(n.children ?? []).flatMap(all)];
const of = (n: SvgNode, tag: string): SvgNode[] =>
  all(n).filter((c) => c.tag === tag);

describe('scatterChart', () => {
  it('draws series, end labels nudged apart and clipped reference lines', () => {
    const svg = scatterChart({
      xLabel: 'value',
      yLabel: 'price',
      xFormat: 'coin',
      refs: [
        { k: 1, label: 'par' },
        { k: 1e9, label: 'off' },
      ],
      series: [
        {
          name: 'a',
          colour: 'copper',
          connect: true,
          points: [
            { x: 1, y: 1 },
            { x: 100, y: 100, label: 'p', r: 5, tip: 'given' },
          ],
        },
        { name: 'b', colour: 'silver', points: [{ x: 100, y: 100 }] },
        { name: 'c', colour: 'gold', points: [] },
      ],
    });
    expect(of(svg, 'polyline')).toHaveLength(1);
    const dots = of(svg, 'circle');
    expect(dots.map((d) => d.attrs['data-tip'])).toEqual([
      'a\n',
      'given',
      'b\n',
    ]);
    expect(dots[1].attrs.r).toBe(5);
    const ends = of(svg, 'text').filter((t) => t.attrs.class === 'end-label');
    expect(ends).toHaveLength(2);
    expect(Number(ends[1].attrs.y) - Number(ends[0].attrs.y)).toBe(12);
    expect(of(svg, 'text').map((t) => t.text)).toContain('par');
    expect(of(svg, 'text').map((t) => t.text)).not.toContain('off');
  });

  it('falls back to linear ticks on a narrow domain and hides end labels', () => {
    const svg = scatterChart({
      xLabel: 'x',
      yLabel: 'y',
      labelEnds: false,
      xDomain: [2, 8],
      yDomain: [2, 8],
      series: [{ name: 'a', colour: 'v', points: [{ x: 3, y: 4 }] }],
    });
    expect(
      of(svg, 'text').filter((t) => t.attrs.class === 'end-label'),
    ).toHaveLength(0);
    expect(svg.attrs['aria-label']).toBe('scatter');
  });
});
