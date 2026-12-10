/**
 * @fileoverview Unit tests for the price strip geometry.
 *
 * @module tests/unit/src/modules/labs-economy/domain/charts/strip.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { stripChart } from '@/modules/labs-economy/domain/charts/strip';
import type { SvgNode } from '@/modules/labs-economy/domain/charts/svgTree';

const all = (n: SvgNode): SvgNode[] => [n, ...(n.children ?? []).flatMap(all)];
const of = (n: SvgNode, tag: string): SvgNode[] =>
  all(n).filter((c) => c.tag === tag);

describe('stripChart', () => {
  it('places dots with derived and given tips, marks and a label', () => {
    const svg = stripChart({
      label: 'Smith',
      marks: [{ gp: 1, label: 'gp' }],
      items: [
        { name: 'nail', price: 0.01 },
        {
          name: 'sword',
          price: 15,
          sector: 'magic',
          status: 'kept',
          colour: 'copper',
          ring: true,
          tip: 'given',
        },
        { name: 'void', price: 0 },
      ],
    });
    const dots = of(svg, 'circle');
    expect(dots).toHaveLength(2);
    expect(dots[0].attrs['data-tip']).toContain('nail');
    expect(dots[0].attrs.class).toBe('');
    expect(dots[1].attrs).toMatchObject({ class: 'ring', 'data-tip': 'given' });
    expect(dots[1].style).toEqual({ fill: 'var(--color-warning)' });
    expect(svg.attrs['aria-label']).toBe('Smith');
    expect(of(svg, 'text').some((t) => t.text === 'gp')).toBe(true);
    expect(of(svg, 'text').some((t) => t.text?.endsWith('days'))).toBe(true);
  });

  it('draws an empty strip without the days scale', () => {
    const svg = stripChart({ items: [], showDays: false, domain: [1, 100] });
    expect(of(svg, 'circle')).toHaveLength(0);
    expect(of(svg, 'text').every((t) => !t.text?.includes('day'))).toBe(true);
    expect(svg.attrs['aria-label']).toBe('items on the price axis');
  });
});
