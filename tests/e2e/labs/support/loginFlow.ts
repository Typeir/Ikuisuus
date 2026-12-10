/**
 * @fileoverview Drives the login form and the auth API the way the browser does.
 *
 * @module tests/e2e/labs/support/loginFlow
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type { Page, Response } from '@playwright/test';
import type { TestUser } from './labsEnv';

/**
 * Path of the browser login and logout route.
 *
 * @type {string}
 */
export const SESSION_ROUTE = '/api/auth/session';

/**
 * Selector of the login form; the production build strips `data-testid`.
 *
 * @type {string}
 */
export const LOGIN_FORM = 'main form:has(input[name="password"])';

/**
 * Selector of a rendered labs MDX page.
 *
 * @type {string}
 */
export const LAB_ARTICLE = 'main article';

/**
 * Tells whether a response is the login POST.
 *
 * @param {Response} response - Any response of the page
 * @returns {boolean} True for POST /api/auth/session
 */
function isLoginPost(response: Response): boolean {
  return (
    response.url().endsWith(SESSION_ROUTE) &&
    response.request().method() === 'POST'
  );
}

/**
 * Fills and submits the login form on the current page; Chromium does not keep the POST body, so only the status is read.
 *
 * @param {Page} page - Page showing the login form
 * @param {TestUser} user - Name and password to type
 * @returns {Promise<number>} Status of the login POST
 */
export async function loginThroughForm(
  page: Page,
  user: TestUser,
): Promise<number> {
  const form = page.locator(LOGIN_FORM);
  await form.getByLabel('Username').fill(user.username);
  await form.getByLabel('Password').fill(user.password);
  const [response] = await Promise.all([
    page.waitForResponse(isLoginPost),
    form.getByRole('button', { name: 'Log in' }).click(),
  ]);
  return response.status();
}

/**
 * Result of a fetch run inside the page.
 *
 * @interface PageFetchResult
 * @property {number} status - HTTP status
 * @property {string | null} retryAfter - Retry-After header
 * @property {string} body - Response body
 */
export interface PageFetchResult {
  status: number;
  retryAfter: string | null;
  body: string;
}

/**
 * Posts a login from inside the page, with or without the CSRF token, as the site's own script does.
 *
 * @param {Page} page - Page on the site's origin
 * @param {TestUser} user - Name and password
 * @param {boolean} withToken - Fetch a CSRF token first and send it
 * @returns {Promise<PageFetchResult>} Status, Retry-After and body
 */
export function postLoginInPage(
  page: Page,
  user: TestUser,
  withToken: boolean,
): Promise<PageFetchResult> {
  return page.evaluate(
    async ({ route, credentials, sendToken }) => {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (sendToken) {
        const issued = await fetch('/api/auth/csrf', { cache: 'no-store' });
        const { token } = (await issued.json()) as { token: string };
        headers['x-csrf-token'] = token;
      }
      const response = await fetch(route, {
        method: 'POST',
        headers,
        body: JSON.stringify(credentials),
        credentials: 'same-origin',
      });
      return {
        status: response.status,
        retryAfter: response.headers.get('retry-after'),
        body: await response.text(),
      };
    },
    { route: SESSION_ROUTE, credentials: user, sendToken: withToken },
  );
}
