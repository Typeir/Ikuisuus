/**
 * @fileoverview Unit tests for the utils segment layout.
 *
 * @module tests/unit/src/app/[locale]/utils/layout.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import UtilsLayout, { dynamic } from '@/app/[locale]/utils/layout';

describe('UtilsLayout', () => {
  it('renders the page unchanged and marks the segment static', () => {
    render(
      <UtilsLayout>
        <p>page</p>
      </UtilsLayout>,
    );
    expect(screen.getByText('page').parentElement).toBe(document.body.firstChild);
    expect(dynamic).toBe('force-static');
  });
});
