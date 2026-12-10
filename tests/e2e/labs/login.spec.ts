/**
 * @fileoverview Proves login, logout, cookie attributes, session rotation, CSRF refusal and lockout in Chromium.
 *
 * @module tests/e2e/labs/login.spec
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type { BrowserContext, Cookie } from '@playwright/test';
import { expect, test } from './support/fixtures';
import {
  ADDRESS_HEADER,
  CSRF_COOKIE,
  LABS_BASE_URL,
  SESSION_COOKIE,
  sessionHeader,
  testUser,
} from './support/labsEnv';
import {
  LAB_ARTICLE,
  LOGIN_FORM,
  loginThroughForm,
  postLoginInPage,
  SESSION_ROUTE,
} from './support/loginFlow';

/**
 * Message the form shows for every refused login.
 *
 * @type {string}
 */
const REFUSED = 'Invalid username or password.';

/**
 * Message the form shows for a locked-out client.
 *
 * @type {string}
 */
const THROTTLED = 'Too many attempts. Try again later.';

/**
 * Finds the session cookie of a context.
 *
 * @param {BrowserContext} context - Browser context
 * @returns {Promise<Cookie | undefined>} The cookie, or undefined when absent
 */
async function sessionCookie(
  context: BrowserContext,
): Promise<Cookie | undefined> {
  return (await context.cookies()).find((c) => c.name === SESSION_COOKIE);
}

/**
 * Builds the headers of a login POST that passes the double-submit check.
 *
 * @param {string} origin - Origin header to claim
 * @param {string} address - Client address to claim
 * @returns {Record<string, string>} The headers
 */
function apiLoginHeaders(
  origin: string,
  address: string,
): Record<string, string> {
  return {
    origin,
    cookie: `${CSRF_COOKIE}=e2e-token`,
    'x-csrf-token': 'e2e-token',
    'content-type': 'application/json',
    [ADDRESS_HEADER]: address,
  };
}

test.describe('labs login and logout', () => {
  test('wrong password and unknown user get the same message and status', async ({
    page,
    request,
    address,
  }) => {
    const admin = testUser('admin');
    const wrongUser = { username: admin.username, password: `${admin.password}x` };
    const unknownUser = {
      username: `nobody-${Date.now()}`,
      password: admin.password,
    };
    await page.goto('/en/login');
    const wrong = await loginThroughForm(page, wrongUser);
    await expect(page.getByRole('main').getByText(REFUSED)).toBeVisible();

    await page.reload();
    const unknown = await loginThroughForm(page, unknownUser);
    await expect(page.getByRole('main').getByText(REFUSED)).toBeVisible();

    expect(wrong).toBe(401);
    expect(unknown).toBe(wrong);
    expect(await sessionCookie(page.context())).toBeUndefined();

    const bodies: string[] = [];
    for (const data of [wrongUser, unknownUser]) {
      const response = await request.post(SESSION_ROUTE, {
        headers: apiLoginHeaders(LABS_BASE_URL, address),
        data,
      });
      expect(response.status()).toBe(401);
      bodies.push(await response.text());
    }
    expect(bodies[1]).toBe(bodies[0]);
  });

  test('a login lands on next and sets a __Host- Secure httpOnly Lax cookie', async ({
    page,
  }) => {
    await page.goto('/en/login?next=%2Fen%2Flabs%2Feconomy%2Fitems');
    expect(await loginThroughForm(page, testUser('admin'))).toBe(200);
    await page.waitForURL('**/en/labs/economy/items');
    await expect(page.locator(LAB_ARTICLE)).toBeVisible();

    const cookie = await sessionCookie(page.context());
    expect(cookie).toBeDefined();
    expect(cookie).toMatchObject({
      domain: 'localhost',
      path: '/',
      httpOnly: true,
      secure: true,
      sameSite: 'Lax',
    });
    expect(cookie?.value).not.toBe('');
    const csrf = (await page.context().cookies()).find(
      (c) => c.name === CSRF_COOKIE,
    );
    expect(csrf).toBeUndefined();
  });

  test('an off-site next lands on the labs index', async ({ page }) => {
    await page.goto(`/en/login?next=${encodeURIComponent('//evil.example')}`);
    await loginThroughForm(page, testUser('admin'));
    await page.waitForURL(`${LABS_BASE_URL}/en/labs`);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Labs' }),
    ).toBeVisible();

    for (const next of ['https://evil.example', '/\\evil', '//evil.example']) {
      const response = await page.request.get(
        `/en/login?next=${encodeURIComponent(next)}`,
        {
          maxRedirects: 0,
          headers: sessionHeader(
            (await sessionCookie(page.context()))?.value as string,
          ),
        },
      );
      expect(response.status(), next).toBe(307);
      expect(response.headers().location, next).toBe('/en/labs');
    }
  });

  test('logging in again rotates the session id, keeps it out of the body and revokes the old one', async ({
    page,
  }) => {
    const admin = testUser('admin');
    await page.goto('/en/login');
    await loginThroughForm(page, admin);
    await page.waitForURL('**/en/labs');
    const first = (await sessionCookie(page.context()))?.value as string;

    const again = await postLoginInPage(page, admin, true);
    expect(again.status).toBe(200);
    const second = (await sessionCookie(page.context()))?.value as string;
    expect(second).not.toBe(first);
    expect(again.body).not.toContain(second);

    const replay = await page.request.get('/en/labs', {
      maxRedirects: 0,
      headers: sessionHeader(first),
    });
    expect(replay.status()).toBe(307);
    const current = await page.request.get('/en/labs', {
      maxRedirects: 0,
      headers: sessionHeader(second),
    });
    expect(current.status()).toBe(200);
  });

  test('logout clears the cookie, labs redirects again and a replayed cookie is refused', async ({
    page,
    context,
  }) => {
    await page.goto('/en/login?next=%2Fen%2Flabs%2Ftrees');
    await loginThroughForm(page, testUser('admin'));
    await page.waitForURL('**/en/labs/trees');
    const old = (await sessionCookie(context)) as Cookie;

    await page.getByRole('button', { name: 'Log out' }).click();
    await page.waitForURL('**/en/login');
    expect(await sessionCookie(context)).toBeUndefined();

    await page.goto('/en/labs/trees');
    await expect(page).toHaveURL(/\/en\/login\?next=%2Fen%2Flabs%2Ftrees$/);
    await expect(page.locator(LOGIN_FORM)).toBeVisible();

    await context.addCookies([old]);
    await page.goto('/en/labs/trees');
    await expect(page).toHaveURL(/\/en\/login\?next=%2Fen%2Flabs%2Ftrees$/);
    await expect(page.locator(LAB_ARTICLE)).toHaveCount(0);
  });

  test('a login POST without the CSRF token is refused', async ({ page }) => {
    await page.goto('/en/login');
    const result = await postLoginInPage(page, testUser('admin'), false);
    expect(result.status).toBe(403);
    expect(await sessionCookie(page.context())).toBeUndefined();
  });

  test('a login POST with a cross-site Origin is refused', async ({
    request,
    address,
  }) => {
    const body = { username: testUser('guy').username, password: 'wrong' };
    const crossSite = await request.post(SESSION_ROUTE, {
      headers: apiLoginHeaders('https://evil.example', address),
      data: body,
    });
    expect(crossSite.status()).toBe(403);

    const fetchSite = await request.post(SESSION_ROUTE, {
      headers: {
        ...apiLoginHeaders(LABS_BASE_URL, address),
        'sec-fetch-site': 'cross-site',
      },
      data: body,
    });
    expect(fetchSite.status()).toBe(403);

    const sameSite = await request.post(SESSION_ROUTE, {
      headers: apiLoginHeaders(LABS_BASE_URL, address),
      data: body,
    });
    expect(sameSite.status()).toBe(401);
  });

  test('six bad attempts from one address lock it out with Retry-After', async ({
    page,
    request,
    address,
  }) => {
    const guy = testUser('guy');
    const bad = { username: guy.username, password: `${guy.password}x` };
    const statuses: number[] = [];
    let retryAfter: string | undefined;
    for (let attempt = 0; attempt < 6; attempt++) {
      const response = await request.post(SESSION_ROUTE, {
        headers: apiLoginHeaders(LABS_BASE_URL, address),
        data: bad,
      });
      statuses.push(response.status());
      retryAfter = response.headers()['retry-after'];
    }
    expect(statuses).toEqual([401, 401, 401, 401, 401, 429]);
    expect(Number(retryAfter)).toBeGreaterThan(0);

    const correct = await request.post(SESSION_ROUTE, {
      headers: apiLoginHeaders(LABS_BASE_URL, address),
      data: guy,
    });
    expect(correct.status()).toBe(429);

    await page.goto('/en/login');
    expect(await loginThroughForm(page, guy)).toBe(429);
    await expect(page.getByRole('main').getByText(THROTTLED)).toBeVisible();
  });
});
