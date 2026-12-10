/**
 * @fileoverview Unit tests for the logout control.
 *
 * @module tests/unit/src/lib/auth/client/LogoutButton.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { fetchWithCsrf, loadPage } from '@/lib/auth/client/csrfClient';
import { LogoutButton } from '@/lib/auth/client/LogoutButton';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/auth/client/csrfClient', () => ({
  SESSION_ROUTE: '/api/auth/session',
  fetchWithCsrf: vi.fn(),
  loadPage: vi.fn(),
}));

const clickLogout = async (): Promise<HTMLElement> => {
  render(<LogoutButton locale='en' />);
  const button = screen.getByRole('button', { name: 'Log out' });
  await userEvent.click(button);
  return button;
};

describe('LogoutButton', () => {
  afterEach(() => {
    vi.mocked(fetchWithCsrf).mockReset();
    vi.mocked(loadPage).mockReset();
  });

  it('deletes the session, then loads the login page', async () => {
    vi.mocked(fetchWithCsrf).mockResolvedValue(
      new Response(null, { status: 204 }),
    );

    const button = await clickLogout();

    await waitFor(() => expect(loadPage).toHaveBeenCalledWith('/en/login'));
    expect(fetchWithCsrf).toHaveBeenCalledWith('/api/auth/session', {
      method: 'DELETE',
    });
    expect(button).toBeDisabled();
  });

  it('stays on the page when the server refuses', async () => {
    vi.mocked(fetchWithCsrf).mockResolvedValue(
      new Response(null, { status: 403 }),
    );

    const button = await clickLogout();

    await waitFor(() => expect(button).toBeEnabled());
    expect(loadPage).not.toHaveBeenCalled();
  });

  it('stays on the page when the request fails', async () => {
    vi.mocked(fetchWithCsrf).mockRejectedValue(new Error('offline'));

    const button = await clickLogout();

    await waitFor(() => expect(button).toBeEnabled());
    expect(loadPage).not.toHaveBeenCalled();
  });
});
