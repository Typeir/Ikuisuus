/**
 * @fileoverview Unit tests for the atlas price components.
 *
 * @module tests/unit/src/modules/labs-economy/presentation/money/Money.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { act, render, screen } from '@testing-library/react';
import {
  Money,
  MoneyText,
} from '@/modules/labs-economy/presentation/money/Money';
import {
  resetUnit,
  writeUnit,
} from '@/modules/labs-economy/presentation/money/unitStore';

describe('Money', () => {
  beforeEach(() => {
    resetUnit();
    window.localStorage.clear();
  });

  it('renders coins and follows the unit switch', () => {
    render(<Money gp={0.2} />);
    expect(screen.getByText('2 sp')).toHaveAttribute('data-sector', 'mundane');
    act(() => writeUnit('days'));
    expect(screen.getByText('1 day')).toHaveAttribute('data-gp', '0.2');
  });

  it('renders no market for a missing price', () => {
    render(<Money sector='magic' />);
    expect(screen.getByText('no market')).toHaveAttribute('data-gp', '');
  });
});

describe('MoneyText', () => {
  beforeEach(() => resetUnit());

  it('renders an svg label with its attributes', () => {
    render(
      <svg>
        <MoneyText gp={50} sector='magic' x={4} className='fz' />
      </svg>,
    );
    const t = screen.getByText('50 gp');
    expect(t.tagName).toBe('text');
    expect(t).toHaveAttribute('x', '4');
  });
});
