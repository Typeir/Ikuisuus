/**
 * @fileoverview Unit tests for the login form.
 *
 * @module tests/unit/src/app/[locale]/login/LoginForm.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import {
  LOGIN_REFUSED,
  LOGIN_THROTTLED,
  LOGIN_UNAVAILABLE,
  LoginForm,
  loginMessage,
} from '@/app/[locale]/login/LoginForm';
import { fetchWithCsrf, loadPage } from '@/lib/auth/client/csrfClient';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/auth/client/csrfClient', () => ({
  SESSION_ROUTE: '/api/auth/session',
  fetchWithCsrf: vi.fn(),
  loadPage: vi.fn(),
}));

const submitForm = async (): Promise<void> => {
  render(<LoginForm next='/en/labs' />);
  await userEvent.type(screen.getByLabelText('Username'), 'test-admin');
  await userEvent.type(screen.getByLabelText('Password'), 'test-passphrase');
  await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
};

const formStatus = (message: string): Promise<HTMLElement> =>
  within(screen.getByTestId('login-form')).findByText(message);

describe('loginMessage', () => {
  it.each([
    [400, LOGIN_REFUSED],
    [401, LOGIN_REFUSED],
    [429, LOGIN_THROTTLED],
    [403, LOGIN_UNAVAILABLE],
    [503, LOGIN_UNAVAILABLE],
  ])('maps status %i', (status, message) => {
    expect(loginMessage(status)).toBe(message);
  });
});

describe('LoginForm', () => {
  afterEach(() => {
    vi.mocked(fetchWithCsrf).mockReset();
    vi.mocked(loadPage).mockReset();
  });

  it('marks the inputs for password managers', () => {
    render(<LoginForm next='/en/labs' />);

    expect(screen.getByLabelText('Username')).toHaveAttribute(
      'autocomplete',
      'username',
    );
    expect(screen.getByLabelText('Password')).toHaveAttribute(
      'type',
      'password',
    );
    expect(screen.getByLabelText('Password')).toHaveAttribute(
      'autocomplete',
      'current-password',
    );
  });

  it('posts the credentials, then loads the destination', async () => {
    vi.mocked(fetchWithCsrf).mockResolvedValue(Response.json({ user: {} }));

    await submitForm();

    await waitFor(() => expect(loadPage).toHaveBeenCalledWith('/en/labs'));
    expect(fetchWithCsrf).toHaveBeenCalledWith('/api/auth/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'test-admin',
        password: 'test-passphrase',
      }),
    });
    expect(
      within(screen.getByTestId('login-form')).queryByText(LOGIN_REFUSED),
    ).not.toBeInTheDocument();
  });

  it('shows the generic message on a refusal', async () => {
    vi.mocked(fetchWithCsrf).mockResolvedValue(
      new Response(null, { status: 401 }),
    );

    await submitForm();

    expect(await formStatus(LOGIN_REFUSED)).toBeInTheDocument();
    expect(loadPage).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Log in' })).toBeEnabled();
  });

  it('shows the unavailable message when the request fails', async () => {
    vi.mocked(fetchWithCsrf).mockRejectedValue(new Error('offline'));

    await submitForm();

    expect(await formStatus(LOGIN_UNAVAILABLE)).toBeInTheDocument();
    expect(loadPage).not.toHaveBeenCalled();
  });
});
