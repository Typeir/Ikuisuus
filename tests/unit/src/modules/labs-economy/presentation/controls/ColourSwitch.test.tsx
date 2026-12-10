/**
 * @fileoverview Unit tests for the colour switch.
 *
 * @module tests/unit/src/modules/labs-economy/presentation/controls/ColourSwitch.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ColourSwitch } from '@/modules/labs-economy/presentation/controls/ColourSwitch';

describe('ColourSwitch', () => {
  it('recolours the chart and swaps the legends', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <ColourSwitch
        label='Colour the counters by'
        title='Colour by'
        items={[
          { value: 'status', label: 'what changed' },
          { value: 'sector', label: 'sector' },
        ]}>
        <div data-for='status'>status legend</div>
        <div data-for='sector' hidden>
          sector legend
        </div>
        <svg data-colour='status' />
      </ColourSwitch>,
    );
    expect(screen.getByText('Colour by')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'sector' }));
    expect(container.querySelector('svg[data-colour]')).toHaveAttribute(
      'data-colour',
      'sector',
    );
    expect(screen.getByText('status legend')).not.toBeVisible();
    expect(screen.getByText('sector legend')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'sector' }));
    expect(container.querySelector('svg[data-colour]')).toHaveAttribute(
      'data-colour',
      'sector',
    );
  });
});
