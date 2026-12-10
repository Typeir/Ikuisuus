/**
 * @fileoverview Unit tests for the atlas svg renderer.
 *
 * @module tests/unit/src/modules/labs-economy/presentation/charts/SvgTree.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { render } from '@testing-library/react';
import { el, styled, txt } from '@/modules/labs-economy/domain/charts/svgTree';
import {
  chartClass,
  SvgTree,
} from '@/modules/labs-economy/presentation/charts/SvgTree';

vi.mock(
  '@/modules/labs-economy/presentation/charts/charts.module.scss',
  () => ({ default: { grid: '_grid_x' } }),
);

describe('chartClass', () => {
  it('maps known names, keeps unknown ones and drops empty classes', () => {
    expect(chartClass('')).toBeUndefined();
    expect(chartClass(undefined)).toBeUndefined();
    expect(chartClass('grid mark')).toBe('_grid_x mark');
  });
});

describe('SvgTree', () => {
  it('renders attributes, styles, text and money labels', () => {
    const node = el(
      'svg',
      { viewBox: '0 0 10 10', role: 'img', 'aria-label': 'chart' },
      [
        styled(
          el('rect', {
            x: 1,
            'stroke-width': '2',
            class: 'grid',
            skip: undefined,
          }),
          { fill: 'var(--color-primary)' },
        ),
        txt({ 'text-anchor': 'end', 'font-size': 11 }, 'label'),
        { ...txt({ x: 2 }, '1 gp'), money: { gp: 1, sector: 'magic' } },
      ],
    );
    const { container } = render(<SvgTree node={node} />);
    const rect = container.querySelector('rect');
    expect(rect).toHaveAttribute('stroke-width', '2');
    expect(rect).toHaveStyle({ fill: 'var(--color-primary)' });
    expect(rect?.hasAttribute('skip')).toBe(false);
    expect(container.querySelector('text')).toHaveAttribute(
      'text-anchor',
      'end',
    );
    expect(container.querySelector('[data-gp="1"]')?.textContent).toBe('1 gp');
  });
});
