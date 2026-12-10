/**
 * @fileoverview Unit tests for the colour mode switch wrapper.
 *
 * @module tests/unit/src/modules/labs-economy/presentation/controls/ColourBy.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { render, screen } from '@testing-library/react';
import {
  ColourBy,
  ColourChoice,
} from '@/modules/labs-economy/presentation/controls/ColourBy';

describe('ColourBy', () => {
  it('turns choices into toggles and keeps the other children', () => {
    render(
      <ColourBy label='Colour the counters by' title='Colour by'>
        <ColourChoice value='status'>what changed</ColourChoice>
        <ColourChoice value='sector'>sector</ColourChoice>
        <p>legend</p>
      </ColourBy>,
    );
    expect(
      screen.getByRole('button', { name: 'what changed' }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('legend')).toBeInTheDocument();
    expect(ColourChoice({ value: 'v', children: 'l' })).toBeNull();
  });
});
