/**
 * @fileoverview Login page at /[locale]/login.
 * @description Shows the form to a signed-out visitor and sends a signed-in one to the destination.
 *
 * @module app/[locale]/login/page
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 *
 * @example
 * ```
 * Route: /en/login?next=%2Fen%2Flabs
 * ```
 */

import { currentSession } from '@/lib/auth/requireAdmin';
import { safeNextPath } from '@/lib/auth/safeNextPath';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LoginForm } from './LoginForm';
import styles from './page.module.scss';

/**
 * Keeps the login page out of search indexes.
 *
 * @type {Metadata}
 */
export const metadata: Metadata = {
  title: 'Log in | Library of Ikuisuus',
  robots: { index: false, follow: false },
};

/**
 * Renders the page per request so the session cookie is read.
 *
 * @type {string}
 */
export const dynamic = 'force-dynamic';

/**
 * Props for the login page.
 *
 * @property {Promise<{ locale: string }>} params - Route params
 * @property {Promise<{ next?: string | string[] }>} searchParams - Query params
 */
interface LoginPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string | string[] }>;
}

/**
 * Login page.
 *
 * @param {LoginPageProps} props - Page props
 * @returns {Promise<React.ReactElement>} The heading and the form
 */
export default async function LoginPage({
  params,
  searchParams,
}: LoginPageProps): Promise<React.ReactElement> {
  const { locale } = await params;
  const { next } = await searchParams;
  const requested = Array.isArray(next) ? next[0] : next;
  const destination = safeNextPath(requested, `/${locale}/labs`);

  if (await currentSession()) redirect(destination);

  return (
    <div className={styles.page} data-testid='login-page'>
      <h1 className={styles.title}>Log in</h1>
      <LoginForm next={destination} />
    </div>
  );
}
