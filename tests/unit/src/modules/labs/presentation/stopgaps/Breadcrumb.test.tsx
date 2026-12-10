/**
 * @fileoverview Unit tests for the stopgap breadcrumb.
 *
 * @module tests/unit/src/modules/labs/presentation/stopgaps/Breadcrumb.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { render, screen } from '@testing-library/react';
import { Breadcrumb } from '@/modules/labs/presentation/stopgaps/Breadcrumb';

describe('Breadcrumb', () => {
  it('renders the trail as a paragraph', () => {
    render(
      <Breadcrumb>
        <a href='/up'>Up</a> / Here
      </Breadcrumb>,
    );
    expect(
      screen.getByRole('link', { name: 'Up' }).parentElement?.tagName,
    ).toBe('P');
  });
});
