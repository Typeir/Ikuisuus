/**
 * @fileoverview Unit tests for the stopgap pager.
 *
 * @module tests/unit/src/modules/labs/presentation/stopgaps/Pager.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { render, screen } from '@testing-library/react';
import { Pager } from '@/modules/labs/presentation/stopgaps/Pager';

describe('Pager', () => {
  it('names the navigation and keeps the links', () => {
    render(
      <Pager label='Other trades'>
        <a href='/a'>Previous</a>
        <a href='/b'>Next</a>
      </Pager>,
    );
    expect(
      screen
        .getByRole('navigation', { name: 'Other trades' })
        .querySelectorAll('a'),
    ).toHaveLength(2);
  });
});
