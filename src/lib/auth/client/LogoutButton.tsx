/**
 * @fileoverview Logout control for pages behind the admin session.
 *
 * @module lib/auth/client/LogoutButton
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

'use client';

import { Button } from '@arkhe/react';
import { useState } from 'react';
import { fetchWithCsrf, loadPage, SESSION_ROUTE } from './csrfClient';

/**
 * Props for the logout control.
 *
 * @property {string} locale - Locale segment of the page to land on
 */
export interface LogoutButtonProps {
  readonly locale: string;
}

/**
 * Ends the session, then loads the login page.
 *
 * @param {LogoutButtonProps} props - Component props
 * @returns {React.ReactElement} The button
 */
export const LogoutButton = ({
  locale,
}: LogoutButtonProps): React.ReactElement => {
  const [busy, setBusy] = useState(false);

  const signOut = async (): Promise<void> => {
    setBusy(true);
    const response = await fetchWithCsrf(SESSION_ROUTE, {
      method: 'DELETE',
    }).catch(() => null);
    if (response?.ok) {
      loadPage(`/${locale}/login`);
      return;
    }
    setBusy(false);
  };

  return (
    <Button variant='ghost' size='s' disabled={busy} onClick={signOut}>
      Log out
    </Button>
  );
};
