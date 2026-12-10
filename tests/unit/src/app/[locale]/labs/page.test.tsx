/**
 * @fileoverview Tests for the lab index page.
 *
 * @module tests/unit/src/app/[locale]/labs/page.test
 * @version 0.2.0
 * @author Typeir
 * @since 2026-09-05
 */

import { render, screen } from '@testing-library/react';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { labRoutes } from '@/app/[locale]/labs/labIndex';
import LabsIndexPage, { generateMetadata } from '@/app/[locale]/labs/page';
import { requireLabsAdmin } from '@/lib/auth/requireAdmin';

vi.mock('@/lib/auth/requireAdmin', () => ({
  requireLabsAdmin: vi.fn(),
}));

vi.mock('@/app/[locale]/labs/labIndex', () => ({
  labRoutes: vi.fn(() => []),
}));

const renderPage = async () =>
  render(await LabsIndexPage({ params: Promise.resolve({ locale: 'en' }) }));

describe('LabsIndexPage', () => {
  afterEach(() => {
    vi.mocked(labRoutes).mockReset();
  });

  it('lists every discovered lab as a locale-prefixed link', async () => {
    vi.mocked(labRoutes).mockReturnValue([
      { href: 'labs/sheets', name: 'sheets', segments: ['sheets'] },
      {
        href: 'labs/sheets/monster',
        name: 'monster',
        segments: ['sheets', 'monster'],
      },
    ]);
    await renderPage();
    const links = screen
      .getAllByRole('link')
      .map((a) => a.getAttribute('href'));
    expect(links).toEqual(['/en/labs/sheets', '/en/labs/sheets/monster']);
  });

  it('says so when there are no labs', async () => {
    vi.mocked(labRoutes).mockReturnValue([]);
    await renderPage();
    expect(screen.getByText('No labs yet.')).toBeInTheDocument();
    expect(screen.queryAllByRole('link')).toHaveLength(0);
  });

  it('runs the admin guard before listing anything', async () => {
    vi.mocked(requireLabsAdmin).mockRejectedValueOnce(
      new Error('NEXT_NOT_FOUND'),
    );

    await expect(renderPage()).rejects.toThrow('NEXT_NOT_FOUND');
    expect(requireLabsAdmin).toHaveBeenCalledWith('en');
    expect(labRoutes).not.toHaveBeenCalled();
  });

  it('titles the page', () => {
    expect(generateMetadata().title).toBe('Labs | Library of Ikuisuus');
  });
});
