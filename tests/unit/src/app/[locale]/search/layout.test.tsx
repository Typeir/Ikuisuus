/**
 * @fileoverview Unit tests for the search segment layout.
 *
 * @module tests/unit/src/app/[locale]/search/layout.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import SearchLayout, { dynamic } from '@/app/[locale]/search/layout';

describe('SearchLayout', () => {
  it('renders the page unchanged and marks the segment static', () => {
    render(
      <SearchLayout>
        <p>page</p>
      </SearchLayout>,
    );
    expect(screen.getByText('page').parentElement).toBe(document.body.firstChild);
    expect(dynamic).toBe('force-static');
  });
});
