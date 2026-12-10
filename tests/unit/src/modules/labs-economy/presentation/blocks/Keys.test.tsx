/**
 * @fileoverview Unit tests for the atlas colour keys and captions.
 *
 * @module tests/unit/src/modules/labs-economy/presentation/blocks/Keys.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { render, screen } from '@testing-library/react';
import {
  Caption,
  Legend,
  Swatch,
} from '@/modules/labs-economy/presentation/blocks/Keys';

describe('Keys', () => {
  it('renders a tagged legend with palette swatches and a caption', () => {
    const { container } = render(
      <figure>
        <Legend for='sector' hidden>
          <Swatch colour='silver'>mundane</Swatch>
          <Swatch colour='wheat' square>
            grain
          </Swatch>
        </Legend>
        <Caption>caption</Caption>
      </figure>,
    );
    expect(container.querySelector('[data-for="sector"]')).toHaveAttribute(
      'hidden',
    );
    expect(screen.getByText('mundane').querySelector('i')).toHaveStyle({
      background: 'var(--color-info)',
    });
    expect(screen.getByText('caption').tagName).toBe('FIGCAPTION');
    expect(container.querySelector('[data-for="sector"]')?.textContent).toBe(
      'mundane grain',
    );
  });
});
