/**
 * @fileoverview Unit tests for the stopgap card grid and card.
 *
 * @module tests/unit/src/modules/labs/presentation/stopgaps/Card.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { render, screen } from '@testing-library/react';
import { Card, CardGrid } from '@/modules/labs/presentation/stopgaps/Card';

describe('Card', () => {
  it('renders plain and accented cards in a grid', () => {
    render(
      <CardGrid>
        <Card>plain</Card>
        <Card accent='var(--color-danger)'>accent</Card>
      </CardGrid>,
    );
    expect(screen.getByText('plain').getAttribute('style')).toBeNull();
    expect(screen.getByText('accent').getAttribute('style')).toContain(
      '--card-accent: var(--color-danger)',
    );
    expect(screen.getByText('plain').parentElement?.childElementCount).toBe(2);
  });
});
