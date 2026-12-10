/**
 * @fileoverview Auth security suite, part four: cookie attributes, cache headers and CSRF.
 * @description Maps to OWASP ASVS V3.4 cookie controls and V4.2.2 / V13.2.3 CSRF controls over the real routes.
 *
 * @module tests/integration/src/lib/db/auth/authSecurity.http.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { GET as csrfRoute } from '@/app/api/auth/csrf/route';
import { DELETE, POST } from '@/app/api/auth/session/route';
import {
  CSRF_COOKIE,
  CSRF_HEADER,
  SESSION_COOKIE,
} from '@/lib/auth/sessionCookie';
import { timingSafeEqual } from 'crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  browserRequest,
  cookieOf,
  setCookies,
  TEST_CSRF,
  type BrowserRequestOptions,
} from './support/authRequests';
import type { MemoryAuthStores } from './support/memoryAuthStores';
import {
  cookieLogin,
  installStores,
  seedUser,
  sessionCookieValue,
  TEST_PASSWORD,
} from './support/securityHarness';

vi.mock('@/lib/db/orm/orm', () => ({ getEM: vi.fn() }));

vi.mock('crypto', async (importOriginal) => {
  const actual = await importOriginal<typeof import('crypto')>();
  return { ...actual, timingSafeEqual: vi.fn(actual.timingSafeEqual) };
});

/**
 * Header changes that each must make the CSRF defence refuse.
 *
 * @type {Array<[string, BrowserRequestOptions]>}
 */
const FORGED: Array<[string, BrowserRequestOptions]> = [
  ['a missing Origin', { headers: { origin: null } }],
  ['a cross-site Origin', { headers: { origin: 'https://evil.example' } }],
  [
    'a sibling-subdomain Origin',
    { headers: { origin: 'https://a.example.test' } },
  ],
  [
    'an http Origin on another port',
    { headers: { origin: 'http://example.test:8080' } },
  ],
  ['a malformed Origin', { headers: { origin: 'not a url' } }],
  ['an opaque null Origin', { headers: { origin: 'null' } }],
  [
    'Sec-Fetch-Site cross-site',
    { headers: { 'sec-fetch-site': 'cross-site' } },
  ],
  ['Sec-Fetch-Site same-site', { headers: { 'sec-fetch-site': 'same-site' } }],
  ['Sec-Fetch-Site none', { headers: { 'sec-fetch-site': 'none' } }],
  ['a missing CSRF header', { headers: { [CSRF_HEADER]: null } }],
  ['a missing CSRF cookie', { cookies: { [CSRF_COOKIE]: null } }],
  [
    'an empty CSRF cookie and header',
    { cookies: { [CSRF_COOKIE]: '' }, headers: { [CSRF_HEADER]: '' } },
  ],
  [
    'a CSRF header that differs',
    { headers: { [CSRF_HEADER]: 'test-csrf-other' } },
  ],
  [
    'a CSRF header that differs by case',
    { headers: { [CSRF_HEADER]: TEST_CSRF.toUpperCase() } },
  ],
];

/**
 * Stores of the current test.
 *
 * @type {MemoryAuthStores}
 */
let stores: MemoryAuthStores;

/**
 * Builds a forged login or logout, keeping a session cookie where the forgery keeps cookies.
 *
 * @param {string} method - POST or DELETE
 * @param {BrowserRequestOptions} forgery - Header changes
 * @param {string} [token] - Session token to send
 * @returns {Request} The request
 */
function forged(
  method: string,
  forgery: BrowserRequestOptions,
  token?: string,
) {
  return browserRequest('/api/auth/session', {
    method,
    json:
      method === 'POST'
        ? { username: 'example-user', password: TEST_PASSWORD }
        : undefined,
    ...forgery,
    cookies: {
      ...(token ? { [SESSION_COOKIE]: token } : {}),
      ...forgery.cookies,
    },
  });
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(Date.parse('2026-12-09T12:00:00.000Z'));
  vi.mocked(timingSafeEqual).mockClear();
  stores = installStores();
  await seedUser(stores, 'example-user');
});

afterEach(() => {
  vi.useRealTimers();
});

describe('ASVS V3.4 cookie attributes', () => {
  it('V3.4.1-V3.4.5 sets every auth cookie HttpOnly, Secure, SameSite, Path=/, __Host- and without Domain', async () => {
    const login = await cookieLogin('example-user');
    const token = sessionCookieValue(login);
    const responses = [
      csrfRoute(),
      login,
      await DELETE(
        browserRequest('/api/auth/session', {
          method: 'DELETE',
          cookies: { [SESSION_COOKIE]: token },
        }),
      ),
    ];

    const cookies = responses.flatMap(setCookies);
    expect(cookies.length).toBe(5);
    for (const cookie of cookies) {
      expect(cookie.name.startsWith('__Host-')).toBe(true);
      expect(cookie.attributes.has('httponly')).toBe(true);
      expect(cookie.attributes.has('secure')).toBe(true);
      expect(cookie.attributes.get('path')).toBe('/');
      expect(cookie.attributes.has('domain')).toBe(false);
      expect(cookie.attributes.get('samesite')).toBe(
        cookie.name === CSRF_COOKIE ? 'strict' : 'lax',
      );
    }
  });

  it('V3.4.3 sends the session cookie Lax and the issued CSRF cookie Strict', async () => {
    const session = cookieOf(await cookieLogin('example-user'), SESSION_COOKIE);
    const csrf = cookieOf(csrfRoute(), CSRF_COOKIE);

    expect(session?.attributes.get('samesite')).toBe('lax');
    expect(csrf?.attributes.get('samesite')).toBe('strict');
  });

  it('V3.4 ends the session cookie at the session absolute end', async () => {
    const response = await cookieLogin('example-user');
    const token = sessionCookieValue(response);
    const stored = [...stores.sessions.values()][0];

    expect(stored.id).toHaveLength(64);
    expect(
      Date.parse(
        cookieOf(response, SESSION_COOKIE)?.attributes.get('expires') ?? '',
      ),
    ).toBe(Date.parse(stored.expiresAt));
    expect(token.length).toBeGreaterThan(0);
  });

  it('V3.1.1 keeps the token out of the browser login body', async () => {
    const response = await cookieLogin('example-user');
    const token = sessionCookieValue(response);

    const body = await response.text();
    expect(body).not.toContain(token);
    expect(JSON.parse(body)).toEqual({
      user: { username: 'example-user', role: 2 },
    });
  });

  it('V8.2.1 marks every auth response Cache-Control no-store', async () => {
    const token = sessionCookieValue(await cookieLogin('example-user'));
    const responses = [
      csrfRoute(),
      await cookieLogin('example-user'),
      await POST(forged('POST', FORGED[0][1])),
      await POST(
        forged('POST', {
          json: { username: 'example-user', password: 'test-wrong' },
        }),
      ),
      await DELETE(forged('DELETE', {}, token)),
    ];

    for (const response of responses) {
      expect(response.headers.get('cache-control')).toBe('no-store');
    }
  });
});

describe('ASVS V4.2.2 CSRF on the cookie session', () => {
  for (const [label, forgery] of FORGED) {
    it(`V4.2.2 refuses a login with ${label} and opens no session`, async () => {
      const response = await POST(forged('POST', forgery));

      expect(response.status).toBe(403);
      expect(setCookies(response)).toEqual([]);
      expect(stores.sessions.size).toBe(0);
    });

    it(`V4.2.2 refuses a logout with ${label} and revokes nothing`, async () => {
      const token = sessionCookieValue(await cookieLogin('example-user'));

      const response = await DELETE(forged('DELETE', forgery, token));

      expect(response.status).toBe(403);
      expect(stores.sessions.size).toBe(1);
    });
  }

  it('V4.2.2 accepts a login and a logout when Origin, fetch metadata and tokens all match', async () => {
    const login = await POST(forged('POST', {}));
    const token = sessionCookieValue(login);

    const logout = await DELETE(forged('DELETE', {}, token));

    expect([login.status, logout.status]).toEqual([200, 204]);
    expect(stores.sessions.size).toBe(0);
  });

  it('V4.2.2 honours x-forwarded-host behind a proxy', async () => {
    const proxied = {
      host: 'internal:3000',
      'x-forwarded-host': 'example.test',
    };

    const accepted = await POST(forged('POST', { headers: proxied }));
    const refused = await POST(
      forged('POST', {
        headers: { ...proxied, 'x-forwarded-host': 'evil.example' },
      }),
    );

    expect([accepted.status, refused.status]).toEqual([200, 403]);
  });

  it('V4.2.2 compares the CSRF tokens with timingSafeEqual', async () => {
    await POST(forged('POST', {}));

    expect(timingSafeEqual).toHaveBeenCalledTimes(1);
  });
});
