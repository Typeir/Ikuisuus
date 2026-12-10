/**
 * @fileoverview BarList tests
 * @description Checks the label, width, colour and count of each bar.
 *
 * @module tests/unit/src/modules/labs/presentation/stopgaps/BarList
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { BarList } from '@/modules/labs/presentation/stopgaps/BarList';

describe('BarList', () => {
  it('renders one row per bar with its width and colour', () => {
    const { container } = render(
      <BarList
        rows={[
          {
            key: 'a',
            label: 'fire',
            width: 50,
            value: 2,
            colour: 'var(--color-warning)',
          },
          { key: 'b', label: 'frost', width: 4, value: 1 },
        ]}
      />,
    );
    expect(container.textContent).toBe('fire2frost1');
    const bars = [...container.querySelectorAll<HTMLElement>('span[style]')];
    expect(bars.map((b) => b.style.width)).toEqual(['50%', '4%']);
    expect(bars[0].style.background).toBe('var(--color-warning)');
  });
});
