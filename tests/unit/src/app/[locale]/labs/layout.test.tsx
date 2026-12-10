/**
 * @fileoverview Unit tests for the labs segment layout guard.
 * @description Verifies the segment renders children only after the admin guard passes.
 *
 * @module tests/unit/src/app/[locale]/labs/layout.test
 * @version 2.0.0
 * @author Typeir
 * @since 2026-12-09
 *
 * @requires vitest
 * @requires @/app/[locale]/labs/layout
 */

import LabsLayout, { dynamic, metadata } from '@/app/[locale]/labs/layout';
import { requireLabsAdmin } from '@/lib/auth/requireAdmin';
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/auth/requireAdmin', () => ({
  requireLabsAdmin: vi.fn(),
}));

vi.mock('@/lib/auth/client/LogoutButton', () => ({
  LogoutButton: ({ locale }: { locale: string }) => (
    <span data-testid='logout-locale'>{locale}</span>
  ),
}));

const loadLayout = (): Promise<React.ReactElement> =>
  LabsLayout({
    children: <span>lab child</span>,
    params: Promise.resolve({ locale: 'en' }),
  });

describe('LabsLayout', () => {
  afterEach(() => {
    vi.mocked(requireLabsAdmin).mockReset();
  });

  it('renders children and the logout control for an admin', async () => {
    vi.mocked(requireLabsAdmin).mockResolvedValue({
      username: 'test-admin',
      role: 1,
    });

    render(await loadLayout());

    expect(requireLabsAdmin).toHaveBeenCalledWith('en');
    expect(screen.getByText('lab child')).toBeInTheDocument();
    expect(screen.getByTestId('logout-locale')).toHaveTextContent('en');
  });

  it('renders nothing when the guard refuses', async () => {
    vi.mocked(requireLabsAdmin).mockRejectedValue(new Error('NEXT_NOT_FOUND'));

    await expect(loadLayout()).rejects.toThrow('NEXT_NOT_FOUND');
  });

  it('is dynamic and noindex', () => {
    expect(dynamic).toBe('force-dynamic');
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });
});
