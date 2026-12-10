/**
 * @fileoverview Unit tests for the atlas unit switch.
 *
 * @module tests/unit/src/modules/labs-economy/presentation/controls/UnitSwitch.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UnitSwitch } from '@/modules/labs-economy/presentation/controls/UnitSwitch';
import {
  readUnit,
  resetUnit,
} from '@/modules/labs-economy/presentation/money/unitStore';

const items = [
  { value: 'coin', label: 'Coins' },
  { value: 'days', label: "Labourer's days" },
];

describe('UnitSwitch', () => {
  beforeEach(() => {
    resetUnit();
    window.localStorage.clear();
  });

  it('presses the chosen unit and stores a new choice', async () => {
    const user = userEvent.setup();
    render(<UnitSwitch label='Measure prices in' items={items} />);
    expect(screen.getByRole('button', { name: 'Coins' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await user.click(screen.getByRole('button', { name: "Labourer's days" }));
    expect(readUnit()).toBe('days');
    expect(
      screen.getByRole('button', { name: "Labourer's days" }),
    ).toHaveAttribute('aria-pressed', 'true');
    await user.click(screen.getByRole('button', { name: "Labourer's days" }));
    expect(readUnit()).toBe('days');
  });
});
