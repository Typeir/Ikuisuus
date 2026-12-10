/**
 * @fileoverview Unit tests for the labs MDX page route.
 *
 * @module tests/unit/src/app/[locale]/labs/[...slug]/page.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import LabPage, { generateMetadata } from '@/app/[locale]/labs/[...slug]/page';
import { requireLabsAdmin } from '@/lib/auth/requireAdmin';
import { compileLabPage } from '@/modules/labs/application/compileLabPage';
import { render, screen } from '@testing-library/react';
import { notFound } from 'next/navigation';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/auth/requireAdmin', () => ({
  requireLabsAdmin: vi.fn(),
}));

vi.mock('@/modules/labs/application/compileLabPage', () => ({
  compileLabPage: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  notFound: vi.fn(() => {
    throw new Error('NEXT_NOT_FOUND');
  }),
}));

const props = {
  params: Promise.resolve({ locale: 'en', slug: ['economy', 'trades'] }),
};

describe('LabPage', () => {
  afterEach(() => {
    vi.mocked(requireLabsAdmin).mockReset();
    vi.mocked(compileLabPage).mockReset();
    vi.mocked(notFound).mockClear();
  });

  it('renders the compiled MDX for an admin', async () => {
    vi.mocked(compileLabPage).mockResolvedValue({
      content: <p>lab body</p>,
      title: 'Trades',
    });

    render(await LabPage(props));

    expect(requireLabsAdmin).toHaveBeenCalledWith('en', 'labs/economy/trades');
    expect(compileLabPage).toHaveBeenCalledWith(['economy', 'trades'], 'en');
    expect(screen.getByTestId('lab-page')).toHaveTextContent('lab body');
  });

  it('compiles nothing when the guard refuses', async () => {
    vi.mocked(requireLabsAdmin).mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(LabPage(props)).rejects.toThrow('NEXT_REDIRECT');
    expect(compileLabPage).not.toHaveBeenCalled();
  });

  it('answers 404 for a route with no MDX file', async () => {
    vi.mocked(compileLabPage).mockResolvedValue(null);

    await expect(LabPage(props)).rejects.toThrow('NEXT_NOT_FOUND');
  });
});

describe('generateMetadata', () => {
  afterEach(() => {
    vi.mocked(requireLabsAdmin).mockReset();
    vi.mocked(compileLabPage).mockReset();
  });

  it('titles the page from its frontmatter', async () => {
    vi.mocked(compileLabPage).mockResolvedValue({
      content: null,
      title: 'Trades',
    });

    expect(await generateMetadata(props)).toEqual({
      title: 'Trades | Library of Ikuisuus',
    });
  });

  it.each([[null], [{ content: null, title: null }]])(
    'falls back to a plain title for %j',
    async (page) => {
      vi.mocked(compileLabPage).mockResolvedValue(page);

      expect(await generateMetadata(props)).toEqual({
        title: 'Labs | Library of Ikuisuus',
      });
    },
  );

  it('reads no title when the guard refuses', async () => {
    vi.mocked(requireLabsAdmin).mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(generateMetadata(props)).rejects.toThrow('NEXT_REDIRECT');
    expect(compileLabPage).not.toHaveBeenCalled();
  });
});
