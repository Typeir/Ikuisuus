/**
 * @fileoverview Unit tests for the stacked bar geometry.
 *
 * @module tests/unit/src/modules/labs-economy/domain/charts/stack.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { stackChart } from '@/modules/labs-economy/domain/charts/stack';
import type { SvgNode } from '@/modules/labs-economy/domain/charts/svgTree';

const texts = (n: SvgNode): string[] => [
  ...(n.text !== undefined ? [n.text] : []),
  ...(n.children ?? []).flatMap(texts),
];
const rects = (n: SvgNode): SvgNode[] => [
  ...(n.tag === 'rect' ? [n] : []),
  ...(n.children ?? []).flatMap(rects),
];

describe('stackChart', () => {
  it('stacks parts, clamps negatives and draws references', () => {
    const svg = stackChart({
      rows: [
        {
          label: 'a',
          sub: 's',
          total: '10 sp',
          parts: [
            { value: 4, colour: 'wheat', label: 'grain' },
            { value: -1, colour: 'silver', label: 'rent' },
          ],
        },
      ],
      refs: [{ value: 6, label: 'wage' }],
      format: 'sp',
    });
    expect(texts(svg)).toEqual(
      expect.arrayContaining(['a', 's', '10 sp', 'wage', '0 sp']),
    );
    const [grain, rent] = rects(svg);
    expect(grain.attrs['data-tip']).toBe('a\ngrain');
    expect(rent.attrs.width).toBe(0);
    expect(grain.style).toEqual({ fill: 'var(--color-actionable)' });
  });

  it('uses a fixed top, fixed tick names and an empty total', () => {
    const svg = stackChart({
      rows: [{ label: 'a', parts: [{ value: 0.5, colour: 'v', label: 'p' }] }],
      domainMax: 1,
      format: 'num2',
      tickNames: { 1: 'all' },
    });
    expect(texts(svg)).toEqual(expect.arrayContaining(['all', '0.4', '']));
    expect(svg.attrs['aria-label']).toBe('stacked bars');
  });
});
