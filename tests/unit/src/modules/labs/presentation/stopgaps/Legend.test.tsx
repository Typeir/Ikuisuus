/**
 * @fileoverview Unit tests for the stopgap legend.
 *
 * @module tests/unit/src/modules/labs/presentation/stopgaps/Legend.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { render, screen } from '@testing-library/react';
import {
  Legend,
  LegendItem,
} from '@/modules/labs/presentation/stopgaps/Legend';

describe('Legend', () => {
  it('renders round and square swatches with labels', () => {
    const { container } = render(
      <Legend group='sector' hidden>
        <LegendItem colour='var(--color-info)'>mundane</LegendItem>
        <LegendItem colour='var(--color-danger)' square>
          magic
        </LegendItem>
      </Legend>,
    );
    const root = container.firstElementChild;
    expect(root).toHaveAttribute('data-for', 'sector');
    expect(root).toHaveAttribute('hidden');
    expect(screen.getByText('magic').querySelector('i')).toHaveStyle({
      background: 'var(--color-danger)',
    });
    const [round, square] = Array.from(container.querySelectorAll('i'));
    expect(round.className).not.toBe(square.className);
  });
});
