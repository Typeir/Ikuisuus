/**
 * @fileoverview Unit tests for the bar chart geometry.
 *
 * @module tests/unit/src/modules/labs-economy/domain/charts/bars.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { barsChart } from '@/modules/labs-economy/domain/charts/bars';
import type { SvgNode } from '@/modules/labs-economy/domain/charts/svgTree';

const texts = (n: SvgNode): string[] => [
  ...(n.text !== undefined ? [n.text] : []),
  ...(n.children ?? []).flatMap(texts),
];

describe('barsChart', () => {
  it('draws a linear chart with a sub line, a reference and default tips', () => {
    const svg = barsChart({
      rows: [
        { label: 'a', value: 2, sub: 'note' },
        {
          label: 'b',
          value: 4,
          valueLabel: '4 sp',
          colour: 'copper',
          tip: 'tip b',
        },
      ],
      refValue: 3,
      refLabel: 'ref',
      format: 'sp',
    });
    expect(svg.attrs.width).toBe(760);
    expect(texts(svg)).toEqual(
      expect.arrayContaining(['a', 'note', '2', '4 sp', 'ref', '0 sp']),
    );
    const rows = svg.children?.filter((c) => c.attrs['data-tip']) ?? [];
    expect(rows.map((r) => r.attrs['data-tip'])).toEqual(['a\n2', 'tip b']);
    expect(rows[1].children?.[1].style).toEqual({
      fill: 'var(--color-warning)',
    });
  });

  it('draws a log chart with coin ticks and no reference', () => {
    const svg = barsChart({
      rows: [
        { label: 'a', value: 0.5 },
        { label: 'b', value: 50 },
      ],
      log: true,
      width: 900,
      ariaLabel: 'potions',
    });
    expect(svg.attrs['aria-label']).toBe('potions');
    expect(texts(svg)).toEqual(expect.arrayContaining(['1 gp', '10 gp']));
    expect(
      svg.children?.some((c) =>
        c.children?.some((k) => k.attrs.class === 'mark'),
      ),
    ).toBe(false);
  });

  it('formats log ticks and honours a fixed domain and a reference below the bars', () => {
    const svg = barsChart({
      rows: [{ label: 'a', value: 5 }],
      log: true,
      refValue: 1,
      refLabel: 'r',
      format: 'num0',
    });
    expect(texts(svg)).toContain('1');
    const fixed = barsChart({
      rows: [{ label: 'a', value: 5 }],
      domain: [0, 10],
    });
    expect(texts(fixed)).toContain('10');
  });
});
