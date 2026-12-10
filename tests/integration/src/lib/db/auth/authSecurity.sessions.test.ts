/**
 * @fileoverview Auth security suite, part three: session tokens, rotation, expiry, logout and revocation.
 * @description Maps to OWASP ASVS V3.2, V3.3 and V3.4 controls over the real routes and session service.
 *
 * @module tests/integration/src/lib/db/auth/authSecurity.sessions.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { POST as bearerLogout } from '@/app/api/auth/logout/route';
import { DELETE, GET as sessionRoute } from '@/app/api/auth/session/route';
import { GET as usersRoute } from '@/app/api/auth/users/route';
import { GET as validateRoute } from '@/app/api/auth/validate/route';
import { SESSION_COOKIE } from '@/lib/auth/sessionCookie';
import { changePassword, createUser, deleteUser } from '@/lib/db/auth';
import {
  issueSession,
  SESSION_ABSOLUTE_MS,
  SESSION_IDLE_MS,
  SESSION_TOUCH_MS,
} from '@/lib/db/auth/sessionService';
import { createHash, randomBytes } from 'crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  bearerRequest,
  browserRequest,
  cookieOf,
} from './support/authRequests';
import type { MemoryAuthStores } from './support/memoryAuthStores';
import {
  bearerLogin,
  bearerToken,
  cookieLogin,
  installStores,
  seedUser,
  sessionCookieValue,
  TEST_PASSWORD,
} from './support/securityHarness';

vi.mock('@/lib/db/orm/orm', () => ({ getEM: vi.fn() }));

/**
 * Password set by the password-change tests.
 *
 * @type {string}
 */
const NEW_PASSWORD = 'test-changed-horse-battery';

/**
 * Start time of every test.
 *
 * @type {number}
 */
const T0 = Date.parse('2026-12-09T12:00:00.000Z');

/**
 * Stores of the current test.
 *
 * @type {MemoryAuthStores}
 */
let stores: MemoryAuthStores;

/**
 * Moves the clock to some milliseconds after the start.
 *
 * @param {number} ms - Offset
 * @returns {void}
 */
function at(ms: number): void {
  vi.setSystemTime(T0 + ms);
}

/**
 * Asks the validate route about a token.
 *
 * @param {string} token - Session token
 * @returns {Promise<number>} HTTP status
 */
async function validate(token: string): Promise<number> {
  return (await validateRoute(bearerRequest('/api/auth/validate', token)))
    .status;
}

/**
 * Asks the session route about a cookie token.
 *
 * @param {string} token - Session token
 * @returns {Promise<number>} HTTP status
 */
async function cookieStatus(token: string): Promise<number> {
  const req = browserRequest('/api/auth/session', {
    cookies: { [SESSION_COOKIE]: token },
  });
  return (await sessionRoute(req)).status;
}

/**
 * SHA-256 hex digest of a string.
 *
 * @param {string} value - Input
 * @returns {string} Digest
 */
function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  at(0);
  stores = installStores();
  await seedUser(stores, 'example-user');
});

afterEach(() => {
  vi.useRealTimers();
});

describe('ASVS V3.2 session tokens', () => {
  it('V3.2.2 issues tokens of at least 256 random bits with balanced bits', async () => {
    let ones = 0;
    for (let i = 0; i < 1000; i++) {
      const { token } = await issueSession(
        stores.adapters.sessions,
        'a',
        new Date(),
      );
      const bytes = Buffer.from(token, 'base64url');
      expect(bytes.length).toBeGreaterThanOrEqual(32);
      for (const byte of bytes)
        ones += byte.toString(2).replaceAll('0', '').length;
    }

    expect(ones / (1000 * 256)).toBeGreaterThan(0.49);
    expect(ones / (1000 * 256)).toBeLessThan(0.51);
  });

  it('V3.2.2 issues 1,000 unique tokens', async () => {
    const tokens = new Set<string>();
    for (let i = 0; i < 1000; i++) {
      tokens.add(
        (await issueSession(stores.adapters.sessions, 'a', new Date())).token,
      );
    }

    expect(tokens.size).toBe(1000);
  });

  it('V3.2.3 hands only the SHA-256 digest of the token to the store', async () => {
    const token = sessionCookieValue(await cookieLogin('example-user'));

    const created = vi.mocked(stores.adapters.sessions.create).mock.calls[0][0];
    expect(created.id).toBe(sha256(token));
    expect(JSON.stringify(created)).not.toContain(token);
    expect(JSON.stringify([...stores.sessions.entries()])).not.toContain(token);
  });

  it('V3.2.2 makes tokens that do not derive from the username', async () => {
    const first = sessionCookieValue(await cookieLogin('example-user'));
    const second = sessionCookieValue(await cookieLogin('example-user'));

    expect(first).not.toBe(second);
    for (const token of [first, second]) {
      expect(token).not.toContain('example-user');
      expect(token).not.toBe(sha256('example-user'));
      expect(Buffer.from(token, 'base64url').toString('utf-8')).not.toContain(
        'example-user',
      );
    }
  });

  it('V3.2.2 accepts no random token', async () => {
    await cookieLogin('example-user');

    for (let i = 0; i < 200; i++) {
      expect(await validate(randomBytes(32).toString('base64url'))).toBe(401);
    }
  });
});

describe('ASVS V3.2.1 session fixation and rotation', () => {
  it('V3.2.1 revokes the presented session at login and issues a new token', async () => {
    const old = sessionCookieValue(await cookieLogin('example-user'));

    const fresh = sessionCookieValue(
      await cookieLogin('example-user', { [SESSION_COOKIE]: old }),
    );

    expect(fresh).not.toBe(old);
    expect(await cookieStatus(old)).toBe(401);
    expect(await cookieStatus(fresh)).toBe(200);
  });

  it('V3.2.1 never adopts a token the client chose', async () => {
    const planted = 'fake-planted-session-token';

    const fresh = sessionCookieValue(
      await cookieLogin('example-user', { [SESSION_COOKIE]: planted }),
    );

    expect(fresh).not.toBe(planted);
    expect(stores.sessions.has(sha256(planted))).toBe(false);
  });
});

describe('ASVS V3.3 session expiry', () => {
  it('V3.3.1 ends a session at the absolute limit even when used continuously', async () => {
    const token = await bearerToken('example-user');
    const step = 20 * 60 * 1000;

    for (let t = step; t < SESSION_ABSOLUTE_MS; t += step) {
      at(t);
      expect(await validate(token)).toBe(200);
    }
    at(SESSION_ABSOLUTE_MS);

    expect(await validate(token)).toBe(401);
    expect(stores.sessions.size).toBe(0);
  });

  it('V3.3.2 ends a session idle past 30 minutes and deletes it', async () => {
    const token = await bearerToken('example-user');
    const other = await bearerToken('example-user');

    at(SESSION_IDLE_MS);
    expect(await validate(other)).toBe(200);
    at(SESSION_IDLE_MS + 1);

    expect(await validate(token)).toBe(401);
    expect(stores.sessions.size).toBe(1);
  });

  it('V3.3.1 refreshes lastSeenAt no more often than the touch interval', async () => {
    const token = await bearerToken('example-user');
    const touch = vi.mocked(stores.adapters.sessions.touch);

    at(SESSION_TOUCH_MS - 1);
    await validate(token);
    expect(touch).not.toHaveBeenCalled();
    at(SESSION_TOUCH_MS);
    await validate(token);
    expect(touch).toHaveBeenCalledTimes(1);
    at(SESSION_TOUCH_MS * 2 - 1);
    await validate(token);

    expect(touch).toHaveBeenCalledTimes(1);
    expect([...stores.sessions.values()][0].lastSeenAt).toBe(
      new Date(T0 + SESSION_TOUCH_MS).toISOString(),
    );
  });

  it('V3.3.1 purges expired sessions at login', async () => {
    await bearerToken('example-user');
    at(SESSION_ABSOLUTE_MS + 1);

    await bearerToken('example-user');

    expect(stores.sessions.size).toBe(1);
  });
});

describe('ASVS V3.3.1 logout', () => {
  it('V3.3.1 revokes the cookie session server-side, clears the cookie and is idempotent', async () => {
    const token = sessionCookieValue(await cookieLogin('example-user'));
    const logout = (): Promise<Response> =>
      DELETE(
        browserRequest('/api/auth/session', {
          method: 'DELETE',
          cookies: { [SESSION_COOKIE]: token },
        }),
      );

    const first = await logout();
    const second = await logout();

    expect([first.status, second.status]).toEqual([204, 204]);
    expect(cookieOf(first, SESSION_COOKIE)?.attributes.get('max-age')).toBe(
      '0',
    );
    expect(cookieOf(first, SESSION_COOKIE)?.value).toBe('');
    expect(await cookieStatus(token)).toBe(401);
    expect(stores.sessions.size).toBe(0);
  });

  it('V3.3.1 revokes a Bearer session server-side and is idempotent', async () => {
    const token = await bearerToken('example-user');
    const logout = (): Promise<Response> =>
      bearerLogout(
        bearerRequest('/api/auth/logout', token, { method: 'POST' }),
      );

    expect((await logout()).status).toBe(204);
    expect((await logout()).status).toBe(204);
    expect(await validate(token)).toBe(401);
  });
});

describe('ASVS V3.3 and V4.1 changes behind a live session', () => {
  it('V3.3.3 stops and revokes the session of a deleted user', async () => {
    const token = await bearerToken('example-user');

    await stores.adapters.users.delete('example-user');

    expect(await validate(token)).toBe(401);
    expect(stores.sessions.size).toBe(0);
  });

  it('V3.3.3 leaves the old token invalid after the user is deleted and the name created again', async () => {
    const bearer = await bearerToken('example-user');
    const cookie = sessionCookieValue(await cookieLogin('example-user'));

    await deleteUser('example-user');
    await createUser({
      username: 'example-user',
      password: TEST_PASSWORD,
      role: 1,
    });

    expect(await validate(bearer)).toBe(401);
    expect(await cookieStatus(cookie)).toBe(401);
    expect(stores.sessions.size).toBe(0);
  });

  it('V3.3.3 drops sessions left under a name when the name is created again', async () => {
    const bearer = await bearerToken('example-user');
    stores.users.delete('example-user');

    await createUser({
      username: 'example-user',
      password: TEST_PASSWORD,
      role: 1,
    });

    expect(await validate(bearer)).toBe(401);
  });

  it('V3.3.3 ends every session of a user whose password changes', async () => {
    const bearer = await bearerToken('example-user');
    const cookie = sessionCookieValue(await cookieLogin('example-user'));
    const other = await seedUser(stores, 'example-other').then(() =>
      bearerToken('example-other'),
    );

    await changePassword('Example-User', NEW_PASSWORD);

    expect(await validate(bearer)).toBe(401);
    expect(await cookieStatus(cookie)).toBe(401);
    expect(await validate(other)).toBe(200);
    expect((await bearerLogin('example-user', TEST_PASSWORD)).status).toBe(401);
    expect((await bearerLogin('example-user', NEW_PASSWORD)).status).toBe(200);
  });

  it('V4.1.3 applies a role change on the next request', async () => {
    const token = await bearerToken('example-user');
    const list = async (): Promise<number> =>
      (await usersRoute(bearerRequest('/api/auth/users', token))).status;

    expect(await list()).toBe(403);
    await stores.adapters.users.update('example-user', { role: 1 });
    expect(await list()).toBe(200);
    await stores.adapters.users.update('example-user', { role: 2 });
    expect(await list()).toBe(403);
  });
});
