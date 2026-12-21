/**
 * @fileoverview CraftPick tests
 * @description Checks the pressed state and the change callback of a pick row.
 *
 * @module tests/unit/src/modules/labs-economy/presentation/craft/CraftPick
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-21
 */

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { CraftPick } from '@/modules/labs-economy/presentation/craft/CraftPick';

describe('CraftPick', () => {
  it('presses the value and reports a new one', async () => {
    const onChange = vi.fn();
    render(
      <CraftPick
        label='Chassis'
        items={['Hilted', 'Hafted']}
        value={['Hilted']}
        onChange={onChange}
      />,
    );
    expect(
      screen
        .getByRole('button', { name: 'Hilted' })
        .getAttribute('aria-pressed'),
    ).toBe('true');
    await userEvent.click(screen.getByRole('button', { name: 'Hafted' }));
    expect(onChange).toHaveBeenCalledWith(['Hafted']);
  });

  it('reports every pressed value of a multiple row', async () => {
    const onChange = vi.fn();
    render(
      <CraftPick
        label='Attributes'
        items={['Edged', 'Reach']}
        value={['Edged']}
        multiple
        onChange={onChange}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Reach' }));
    expect(onChange).toHaveBeenCalledWith(['Edged', 'Reach']);
  });
});
