/**
 * @fileoverview Username and password form of the login page.
 *
 * @module app/[locale]/login/LoginForm
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

'use client';

import {
  fetchWithCsrf,
  loadPage,
  SESSION_ROUTE,
} from '@/lib/auth/client/csrfClient';
import { Button, Field, Status, TextInput } from '@arkhe/react';
import { useState, type FormEvent } from 'react';
import styles from './page.module.scss';

/**
 * Message for every refused login.
 *
 * @type {string}
 */
export const LOGIN_REFUSED = 'Invalid username or password.';

/**
 * Message for a locked-out client.
 *
 * @type {string}
 */
export const LOGIN_THROTTLED = 'Too many attempts. Try again later.';

/**
 * Message for a failure that is not about the credentials.
 *
 * @type {string}
 */
export const LOGIN_UNAVAILABLE = 'Login is unavailable. Try again later.';

/**
 * Props for the login form.
 *
 * @property {string} next - Validated same-site path to load after login
 */
export interface LoginFormProps {
  readonly next: string;
}

/**
 * Maps a response status to the message shown.
 *
 * @param {number} status - HTTP status of the login response
 * @returns {string} The message
 */
export function loginMessage(status: number): string {
  if (status === 429) return LOGIN_THROTTLED;
  if (status === 400 || status === 401) return LOGIN_REFUSED;
  return LOGIN_UNAVAILABLE;
}

/**
 * Posts the credentials, then loads the destination with a full navigation.
 *
 * @param {LoginFormProps} props - Component props
 * @returns {React.ReactElement} The form
 */
export const LoginForm = ({ next }: LoginFormProps): React.ReactElement => {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);

    const response = await fetchWithCsrf(SESSION_ROUTE, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: form.get('username'),
        password: form.get('password'),
      }),
    }).catch(() => null);

    if (response?.ok) {
      loadPage(next);
      return;
    }
    setError(response ? loginMessage(response.status) : LOGIN_UNAVAILABLE);
    setBusy(false);
  };

  return (
    <form className={styles.form} onSubmit={submit} data-testid='login-form'>
      <Field label='Username'>
        {(control) => (
          <TextInput
            {...control}
            name='username'
            autoComplete='username'
            autoCapitalize='none'
            spellCheck={false}
            maxLength={64}
            required
          />
        )}
      </Field>
      <Field label='Password'>
        {(control) => (
          <TextInput
            {...control}
            name='password'
            type='password'
            autoComplete='current-password'
            maxLength={256}
            required
          />
        )}
      </Field>
      {error ? <Status kind='error'>{error}</Status> : null}
      <Button type='submit' variant='primary' disabled={busy}>
        Log in
      </Button>
    </form>
  );
};
