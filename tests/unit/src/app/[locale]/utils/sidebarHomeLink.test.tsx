/**
 * @fileoverview Unit tests for SidebarHomeLink
 * @module tests/unit/src/app/[locale]/utils/sidebarHomeLink.test
 * @description Renders the home link, the site mark and both title lines.
 *
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SidebarHomeLink } from '@/app/[locale]/utils/sidebarHomeLink';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

describe('SidebarHomeLink', () => {
  it('links home with the site mark and both title lines', () => {
    render(<SidebarHomeLink />);

    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', '/');
    expect(screen.getByRole('img', { name: 'libraryTitle' })).toHaveClass(
      'logo',
    );
    expect(link).toHaveTextContent('libraryTitleSmall');
    expect(link).toHaveTextContent('libraryTitleLarge');
  });
});
