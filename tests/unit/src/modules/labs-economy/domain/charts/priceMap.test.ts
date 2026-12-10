/**
 * @fileoverview Unit tests for the price map geometry.
 *
 * @module tests/unit/src/modules/labs-economy/domain/charts/priceMap.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { priceMapChart } from '@/modules/labs-economy/domain/charts/priceMap';
import type { SvgNode } from '@/modules/labs-economy/domain/charts/svgTree';

const all = (n: SvgNode): SvgNode[] => [n, ...(n.children ?? []).flatMap(all)];
const of = (n: SvgNode, tag: string): SvgNode[] =>
  all(n).filter((c) => c.tag === tag);

describe('priceMapChart', () => {
  it('lays rows of counters sorted by price and skips empty rows', () => {
    const svg = priceMapChart({
      rows: ['Food', 'Empty', 'Arms'],
      marks: [
        { gp: 1, label: 'one' },
        { gp: 10, label: 'ten' },
      ],
      items: [
        { name: 'bread', price: 0.02, row: 'Food', status: 'kept' },
        {
          name: 'ale',
          price: 0.01,
          row: 'Food',
          status: 'no market',
          corpus: 0.02,
          trade: 'Brewer',
          rung: 'Familiar',
        },
        {
          name: 'sword',
          price: 15,
          row: 'Arms',
          sector: 'magic',
          status: 'new',
        },
        { name: 'void', price: 0, row: 'Arms', status: 'new' },
      ],
    });
    const dots = of(svg, 'circle');
    expect(dots.map((d) => d.attrs.class)).toEqual([
      'dot st-no-market sec-mundane',
      'dot st-kept sec-mundane',
      'dot st-new sec-magic',
    ]);
    expect(dots[0].attrs['data-tip']).toContain('made by Brewer');
    expect(
      of(svg, 'text')
        .filter((t) => t.attrs.class === 'row-label')
        .map((t) => t.text),
    ).toEqual(['Food', 'Arms']);
    expect(svg.attrs['aria-label']).toContain('3 items');
    const labels = of(svg, 'text').filter(
      (t) => t.attrs.class === 'mark-label',
    );
    expect(Number(labels[0].attrs.y) - Number(labels[1].attrs.y)).toBe(12);
    expect(
      of(svg, 'rect').filter((c) => c.attrs.class === 'cheq').length,
    ).toBeGreaterThan(0);
  });
});
