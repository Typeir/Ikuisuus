/**
 * @fileoverview Unit tests for the dumbbell geometry.
 *
 * @module tests/unit/src/modules/labs-economy/domain/charts/dumbbell.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { dumbbellChart } from '@/modules/labs-economy/domain/charts/dumbbell';
import type { SvgNode } from '@/modules/labs-economy/domain/charts/svgTree';

const all = (n: SvgNode): SvgNode[] => [n, ...(n.children ?? []).flatMap(all)];
const of = (n: SvgNode, tag: string): SvgNode[] =>
  all(n).filter((c) => c.tag === tag);

describe('dumbbellChart', () => {
  it('joins full pairs and leaves half pairs open', () => {
    const svg = dumbbellChart({
      aLabel: 'old',
      bLabel: 'new',
      format: 'coin',
      marks: [{ gp: 1, label: 'gp' }],
      rows: [
        { label: 'x', a: 1, b: 10 },
        { label: 'y', a: null, b: 5 },
        { label: 'z', a: 2, b: 0, tip: 'given' },
      ],
    });
    expect(
      of(svg, 'line').filter((l) => l.attrs.class === 'join'),
    ).toHaveLength(1);
    expect(of(svg, 'circle')).toHaveLength(4);
    const tips = of(svg, 'g')
      .map((g) => g.attrs['data-tip'])
      .filter(Boolean);
    expect(tips).toEqual([
      'x\nold: 1 gp\nnew: 10 gp',
      'y\nold: -\nnew: 5 gp',
      'given',
    ]);
    expect(of(svg, 'circle')[0].style).toEqual({
      fill: 'var(--color-secondary)',
    });
  });

  it('uses a fixed domain and plain numbers', () => {
    const svg = dumbbellChart({
      aLabel: 'a',
      bLabel: 'b',
      aColour: 'gold',
      bColour: 'silver',
      domain: [1, 1000],
      rows: [{ label: 'r', a: 3, b: null }],
    });
    expect(of(svg, 'g').at(-1)?.attrs['data-tip']).toBe('r\na: 3\nb: -');
    expect(svg.attrs['aria-label']).toBe('dumbbell chart');
  });
});
