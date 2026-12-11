/**
 * @fileoverview Unit tests for the ladder geometry.
 *
 * @module tests/unit/src/modules/labs-economy/domain/charts/ladder.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { ladderChart } from '@/modules/labs-economy/domain/charts/ladder';
import type { SvgNode } from '@/modules/labs-economy/domain/charts/svgTree';

const all = (n: SvgNode): SvgNode[] => [n, ...(n.children ?? []).flatMap(all)];
const of = (n: SvgNode, tag: string): SvgNode[] =>
  all(n).filter((c) => c.tag === tag);

describe('ladderChart', () => {
  it('draws log lines with gaps, bands, a y title and nudged end labels', () => {
    const svg = ladderChart({
      categories: ['I', 'II', 'III'],
      yLabel: 'gp',
      xLabel: 'tier',
      format: 'coin',
      bands: [{ from: 0, to: 1, label: 'early' }],
      lines: [
        { name: 'a', colour: 'copper', values: [1, null, 10], dashed: true },
        { name: 'b', colour: 'silver', values: [1, 10, 10] },
        { name: 'c', colour: 'gold', values: [null, 0] },
      ],
    });
    const [a, b] = of(svg, 'polyline');
    expect(a.attrs['stroke-dasharray']).toBe('5 4');
    expect(b.attrs['stroke-dasharray']).toBeUndefined();
    expect(String(a.attrs.points).split(' ')).toHaveLength(2);
    expect(of(svg, 'circle')[0].attrs['data-tip']).toBe('a, I\n1 gp');
    const ends = of(svg, 'text').filter((t) => t.attrs.class === 'end');
    expect(ends).toHaveLength(2);
    expect(Number(ends[1].attrs.y) - Number(ends[0].attrs.y)).toBe(13);
    expect(of(svg, 'rect')).toHaveLength(1);
    expect(
      of(svg, 'text').filter((t) => t.attrs.class === 'axis-title'),
    ).toHaveLength(2);
  });

  it('draws a linear axis from yMin with one category', () => {
    const svg = ladderChart({
      categories: ['only'],
      log: false,
      yMin: 5,
      lines: [{ name: 'a', colour: 'v', values: [20] }],
    });
    expect(of(svg, 'text').some((t) => t.attrs.class === 'axis-title')).toBe(
      false,
    );
    expect(svg.attrs['aria-label']).toBe('line chart');
    expect(
      ladderChart({
        categories: ['x'],
        log: false,
        lines: [{ name: 'a', colour: 'v', values: [2] }],
      }).tag,
    ).toBe('svg');
  });
});
