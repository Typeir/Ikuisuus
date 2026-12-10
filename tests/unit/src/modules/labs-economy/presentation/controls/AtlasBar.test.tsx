/**
 * @fileoverview Unit tests for the atlas bar.
 *
 * @module tests/unit/src/modules/labs-economy/presentation/controls/AtlasBar.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { render, screen } from '@testing-library/react';
import {
  AtlasBar,
  UnitChoice,
} from '@/modules/labs-economy/presentation/controls/AtlasBar';

describe('AtlasBar', () => {
  it('builds the unit switch from its choices and mounts the tooltip', () => {
    const { container } = render(
      <AtlasBar label='Measure prices in'>
        <UnitChoice unit='coin'>Coins</UnitChoice>
        <UnitChoice unit='wheat'>Wheat</UnitChoice>
      </AtlasBar>,
    );
    expect(screen.getByRole('button', { name: 'Wheat' })).toBeInTheDocument();
    expect(container.firstElementChild).toHaveAttribute('data-chrome');
    expect(screen.getByRole('tooltip', { hidden: true })).toBeInTheDocument();
    expect(UnitChoice({ unit: 'coin', children: 'Coins' })).toBeNull();
  });
});
