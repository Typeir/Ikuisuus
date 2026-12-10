/**
 * @fileoverview Proves every labs route refuses a visitor and a role-2 user and serves an admin.
 *
 * @module tests/e2e/labs/gate.spec
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type { APIResponse } from '@playwright/test';
import { expect, test } from './support/fixtures';
import {
  ADMIN_STATE,
  GUY_STATE,
  LABS_BASE_URL,
  sessionHeader,
  sessionToken,
} from './support/labsEnv';
import { labRoutes, type LabRoute } from './support/labsRoutes';

/**
 * Pattern of the robots meta tag that keeps a page out of indexes.
 *
 * @type {RegExp}
 */
const NOINDEX = /<meta name="robots" content="noindex, nofollow"\s*\/?>/;

/**
 * Text only the labs index page shows.
 *
 * @type {string}
 */
const INDEX_SENTINEL = 'Scratch routes for working on components';

/**
 * Markup only the labs layout renders, for an admin; the production build strips `data-testid`.
 *
 * @type {string}
 */
const ADMIN_MARKER = '>Log out</button>';

/**
 * A route under test in one locale.
 *
 * @interface GateCase
 * @property {string} url - Path with the locale
 * @property {string | null} sentinel - Text only the admin view contains
 * @property {string} marker - Markup the admin view of this route has
 */
interface GateCase {
  url: string;
  sentinel: string | null;
  marker: string;
}

/**
 * Locale segments the app does not route, which must redirect to `en` before any gate.
 *
 * @type {readonly string[]}
 */
const UNROUTED_LOCALES = ['fi', 'es'];

/**
 * Builds the `en` case of a route.
 *
 * @param {LabRoute} route - Labs route
 * @returns {GateCase} The case
 */
function caseOf(route: LabRoute): GateCase {
  return {
    url: `/en/${route.path}`,
    sentinel: route.sentinel,
    marker: '<article',
  };
}

/**
 * Every labs route and the labs index, in `en`, the only routed locale.
 *
 * @returns {GateCase[]} The cases
 */
function gateCases(): GateCase[] {
  return [
    { url: '/en/labs', sentinel: INDEX_SENTINEL, marker: '<h1' },
    ...labRoutes().map(caseOf),
  ];
}

/**
 * Asserts a response is a redirect to the login page of the request's locale and returns its `next`.
 *
 * @param {APIResponse} response - Response fetched without following redirects
 * @param {string} url - Requested path
 * @returns {string | null} The `next` query value
 */
function expectLoginRedirect(
  response: APIResponse,
  url: string,
): string | null {
  expect(response.status()).toBe(307);
  const target = new URL(response.headers().location ?? '', LABS_BASE_URL);
  const locale = url.split('/')[1];
  expect(target.origin).toBe(LABS_BASE_URL);
  expect(target.pathname).toBe(`/${locale}/login`);
  return target.searchParams.get('next');
}

/**
 * Asserts a response body carries none of the admin view.
 *
 * @param {string} text - Response body
 * @param {GateCase} gate - Route under test
 * @returns {void}
 */
function expectNoContent(text: string, gate: GateCase): void {
  expect(text).not.toContain(ADMIN_MARKER);
  if (gate.sentinel) expect(text).not.toContain(gate.sentinel);
}

test.describe('labs gate', () => {
  const cases = gateCases();

  test('enumerates the labs folder', () => {
    expect(cases.length).toBeGreaterThan(60);
    const withSentinel = cases.filter((c) => c.sentinel !== null).length;
    expect(withSentinel).toBeGreaterThanOrEqual(10);
  });

  for (const gate of cases) {
    test(`gates ${gate.url}`, async ({ request }) => {
      const anonymous = await request.get(gate.url, { maxRedirects: 0 });
      expect(expectLoginRedirect(anonymous, gate.url)).toBe(gate.url);
      expectNoContent(await anonymous.text(), gate);

      const stale = await request.get(gate.url, {
        maxRedirects: 0,
        headers: sessionHeader('stale-or-forged-token'),
      });
      expect(expectLoginRedirect(stale, gate.url)).toBe(gate.url);
      expectNoContent(await stale.text(), gate);

      const guy = await request.get(gate.url, {
        maxRedirects: 0,
        headers: sessionHeader(sessionToken(GUY_STATE)),
      });
      expect(guy.status()).toBe(404);
      expectNoContent(await guy.text(), gate);

      const admin = await request.get(gate.url, {
        maxRedirects: 0,
        headers: sessionHeader(sessionToken(ADMIN_STATE)),
      });
      expect(admin.status()).toBe(200);
      const html = await admin.text();
      expect(html).toContain(ADMIN_MARKER);
      expect(html).toContain(gate.marker);
      if (gate.sentinel) expect(html).toContain(gate.sentinel);
      expect(html).toMatch(NOINDEX);
    });
  }

  test('a stale session cookie keeps the requested page as next', async ({
    request,
  }) => {
    const url = '/en/labs/economy/items';
    const stale = await request.get(url, {
      maxRedirects: 0,
      headers: sessionHeader('stale-or-forged-token'),
    });
    expect(expectLoginRedirect(stale, url)).toBe(url);
  });

  test('redirects an unrouted locale to en without content, then gates it', async ({
    request,
  }) => {
    const headers = sessionHeader(sessionToken(GUY_STATE));
    for (const locale of UNROUTED_LOCALES) {
      for (const rest of ['labs', 'labs/economy/items', 'labs/trees/bard']) {
        const response = await request.get(`/${locale}/${rest}`, {
          maxRedirects: 0,
          headers,
        });
        expect(response.status()).toBe(308);
        const target = new URL(response.headers().location ?? '', LABS_BASE_URL);
        expect(target.pathname).toBe(`/en/${rest}`);
        const text = await response.text();
        expect(text).not.toContain(ADMIN_MARKER);
        expect(text).not.toContain('<article');
        const anonymous = await request.get(`/en/${rest}`, { maxRedirects: 0 });
        expect(expectLoginRedirect(anonymous, `/en/${rest}`)).toBe(`/en/${rest}`);
      }
    }
  });

  test('marks the login page noindex', async ({ request }) => {
    const login = await request.get('/en/login');
    expect(login.status()).toBe(200);
    expect(await login.text()).toMatch(NOINDEX);
  });

  test('answers 404 to an admin for a route with no file', async ({
    request,
  }) => {
    const headers = sessionHeader(sessionToken(ADMIN_STATE));
    for (const url of [
      '/en/labs/economy/no-such-page',
      '/en/labs/nothing-here',
      '/en/labs/economy/..%2F..%2Fpackage',
    ]) {
      const response = await request.get(url, { maxRedirects: 0, headers });
      expect(response.status(), url).toBe(404);
      expect(await response.text()).not.toContain('<article');
    }
  });
});
