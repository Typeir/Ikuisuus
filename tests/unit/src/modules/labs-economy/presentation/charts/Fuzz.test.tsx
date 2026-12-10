/**
 * @fileoverview Unit tests for the fuzzy price components.
 *
 * @module tests/unit/src/modules/labs-economy/presentation/charts/Fuzz.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { render, screen } from '@testing-library/react';
import {
  Fuzz,
  FuzzKey,
  FuzzLegend,
} from '@/modules/labs-economy/presentation/charts/Fuzz';

describe('Fuzz', () => {
  it('renders the inline band with hidden rich content', () => {
    const { container } = render(
      <Fuzz lo={1} hi={2} name='Club' sub='band ×1' />,
    );
    const span = screen.getByLabelText('Club: usual price band');
    expect(span).toHaveAttribute('data-fuzz');
    expect(container.querySelectorAll('svg')).toHaveLength(2);
    expect(
      container.querySelector('[data-tip-content]')?.textContent,
    ).toContain('band ×1');
  });

  it('renders the inline band without a note', () => {
    const { container } = render(<Fuzz lo={1} hi={2} />);
    expect(container.querySelector('[data-tip-content] div')).toBeNull();
  });

  it('renders the full band with its name and note', () => {
    render(
      <Fuzz size='full' lo={1} hi={2} floor={0.5} name='Heirloom' sub='note' />,
    );
    expect(screen.getByText('Heirloom').tagName).toBe('B');
    expect(screen.getByText(/note/)).toBeInTheDocument();
  });

  it('renders the full band without name or note', () => {
    const { container } = render(<Fuzz size='full' lo={1} hi={2} />);
    expect(container.querySelector('b')).toBeNull();
    render(<Fuzz size='full' lo={1} hi={2} name='Bare' />);
    expect(screen.getByText('Bare').nextSibling).toBeNull();
  });
});

describe('FuzzLegend', () => {
  it('renders each key with its drawing', () => {
    const { container } = render(
      <FuzzLegend>
        <FuzzKey mark='band'>usual band</FuzzKey>
        <FuzzKey mark='floor'>floor</FuzzKey>
      </FuzzLegend>,
    );
    expect(container.querySelectorAll('svg')).toHaveLength(2);
    expect(screen.getByText('usual band')).toBeInTheDocument();
  });
});
