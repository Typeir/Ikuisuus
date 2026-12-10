/**
 * @fileoverview Unit tests for the login page.
 *
 * @module tests/unit/src/app/[locale]/login/page.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import LoginPage, { dynamic, metadata } from '@/app/[locale]/login/page';
import { currentSession } from '@/lib/auth/requireAdmin';
import { render, screen } from '@testing-library/react';
import { redirect } from 'next/navigation';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/auth/requireAdmin', () => ({
  currentSession: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  redirect: vi.fn((path: string) => {
    throw new Error(`NEXT_REDIRECT ${path}`);
  }),
}));

vi.mock('@/app/[locale]/login/LoginForm', () => ({
  LoginForm: ({ next }: { next: string }) => (
    <span data-testid='login-next'>{next}</span>
  ),
}));

const loadLoginPage = (next?: string | string[]): Promise<React.ReactElement> =>
  LoginPage({
    params: Promise.resolve({ locale: 'en' }),
    searchParams: Promise.resolve({ next }),
  });

describe('LoginPage', () => {
  afterEach(() => {
    vi.mocked(currentSession).mockReset();
    vi.mocked(redirect).mockClear();
  });

  it('renders the form with the labs index as the default destination', async () => {
    vi.mocked(currentSession).mockResolvedValue(null);

    render(await loadLoginPage());

    expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument();
    expect(screen.getByTestId('login-next')).toHaveTextContent('/en/labs');
  });

  it('passes a same-site destination to the form', async () => {
    vi.mocked(currentSession).mockResolvedValue(null);

    render(await loadLoginPage(['/en/labs/trees', '/en/other']));

    expect(screen.getByTestId('login-next')).toHaveTextContent(
      '/en/labs/trees',
    );
  });

  it('replaces an off-site destination', async () => {
    vi.mocked(currentSession).mockResolvedValue(null);

    render(await loadLoginPage('//evil.example/path'));

    expect(screen.getByTestId('login-next')).toHaveTextContent('/en/labs');
  });

  it('redirects a signed-in visitor to the destination', async () => {
    vi.mocked(currentSession).mockResolvedValue({
      username: 'test-admin',
      role: 1,
    });

    await expect(loadLoginPage('/en/labs/economy')).rejects.toThrow(
      'NEXT_REDIRECT /en/labs/economy',
    );
  });

  it('is dynamic and noindex', () => {
    expect(dynamic).toBe('force-dynamic');
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });
});
