/**
 * @fileoverview Segment tests
 * @description Checks the pressed state and the change callback of a segment.
 *
 * @module tests/unit/src/modules/labs-trees/presentation/components/controls/Segment
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Segment } from '@/modules/labs-trees/presentation/components/controls/Segment';

describe('Segment', () => {
  it('presses the value and reports other choices only', async () => {
    const onChange = vi.fn();
    const { container } = render(
      <Segment
        name='Budget mode'
        label='Budget'
        choices={[
          ['median', 'median tree'],
          ['max', '[labs copy]'],
        ]}
        value='max'
        onChange={onChange}
      />,
    );
    expect(container.textContent).toBe('Budgetmedian tree[labs copy]');
    expect(
      screen
        .getByRole('button', { name: '[labs copy]' })
        .getAttribute('aria-pressed'),
    ).toBe('true');
    await userEvent.click(
      screen.getByRole('button', { name: '[labs copy]' }),
    );
    expect(onChange).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'median tree' }));
    expect(onChange).toHaveBeenCalledWith('median');
  });

  it('renders without a visible label', () => {
    const { container } = render(
      <Segment
        name='Mode'
        choices={[['a', 'A']]}
        value='a'
        onChange={() => undefined}
      />,
    );
    expect(container.textContent).toBe('A');
  });
});
