/**
 * @fileoverview Server-side guards that read the session cookie.
 *
 * @module lib/auth/requireAdmin
 * @version 1.1.0
 * @author Typeir
 * @since 2026-12-09
 */

import 'server-only';

import { isAdmin, sessionFromToken, type SessionPayload } from '@/lib/db/auth';
import { routing } from '@/i18n/routing';
import { cookies, headers } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { LABS_PATH_HEADER, SESSION_COOKIE } from './sessionCookie';

/**
 * Resolves the user of the request's session cookie.
 *
 * @returns {Promise<SessionPayload | null>} The user, or null when signed out
 */
export async function currentSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  return sessionFromToken(store.get(SESSION_COOKIE)?.value);
}

/**
 * Resolves the path to return to after login when the caller names none.
 *
 * @param {string} locale - Locale segment of the request
 * @returns {Promise<string>} The path the middleware passed, or the labs index
 */
async function requestedLabsPath(locale: string): Promise<string> {
  const store = await headers();
  return store.get(LABS_PATH_HEADER) ?? `/${locale}/labs`;
}

/**
 * Lets only an admin past, on every labs layout and page.
 *
 * @param {string} locale - Locale segment of the request
 * @param {string} [path] - Path below the locale to return to after login
 * @returns {Promise<SessionPayload>} The admin's session
 */
export async function requireLabsAdmin(
  locale: string,
  path?: string,
): Promise<SessionPayload> {
  if (!routing.locales.some((known) => known === locale)) notFound();
  const session = await currentSession();
  if (!session) {
    const target = path
      ? `/${locale}/${path}`
      : await requestedLabsPath(locale);
    redirect(`/${locale}/login?next=${encodeURIComponent(target)}`);
  }
  if (!isAdmin(session.role)) notFound();
  return session;
}
