/**
 * @fileoverview Auth security suite, part five: authorisation, open redirects, input handling and store failures.
 * @description Maps to OWASP ASVS V4.1, V5.1.5 and V5.1 / V7.4 controls over the real routes and guards.
 *
 * @module tests/integration/src/lib/db/auth/authSecurity.access.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { POST as bearerLoginRoute } from '@/app/api/auth/login/route';
import { POST as bearerLogout } from '@/app/api/auth/logout/route';
import {
  DELETE,
  GET as sessionGet,
  POST as sessionPost,
} from '@/app/api/auth/session/route';
import { GET as usersGet, POST as usersPost } from '@/app/api/auth/users/route';
import { GET as validateRoute } from '@/app/api/auth/validate/route';
import { requireLabsAdmin } from '@/lib/auth/requireAdmin';
import { safeNextPath } from '@/lib/auth/safeNextPath';
import { SESSION_COOKIE } from '@/lib/auth/sessionCookie';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bearerRequest, browserRequest } from './support/authRequests';
import type { MemoryAuthStores } from './support/memoryAuthStores';
import {
  bearerToken,
  installStores,
  seedUser,
  TEST_PASSWORD,
} from './support/securityHarness';

vi.mock('@/lib/db/orm/orm', () => ({ getEM: vi.fn() }));

/**
 * Cookies the mocked Next cookie store holds.
 *
 * @type {Map<string, string>}
 */
const jar = vi.hoisted(() => new Map<string, string>());

vi.mock('next/headers', () => ({
  cookies: vi.fn(async () => ({
    get: (name: string) =>
      jar.has(name) ? { name, value: jar.get(name) } : undefined,
  })),
}));

vi.mock('next/navigation', () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT ${url}`);
  }),
  notFound: vi.fn(() => {
    throw new Error('NEXT_NOT_FOUND');
  }),
}));

/**
 * Stores of the current test.
 *
 * @type {MemoryAuthStores}
 */
let stores: MemoryAuthStores;

/**
 * Counts every call any store received.
 *
 * @returns {number} Total calls
 */
function storeCalls(): number {
  const { users, sessions, attempts } = stores.adapters;
  const methods: unknown[] = [
    ...Object.values(users),
    ...Object.values(sessions),
    ...Object.values(attempts),
  ];
  return methods.reduce<number>(
    (sum, method) =>
      sum + (vi.isMockFunction(method) ? method.mock.calls.length : 0),
    0,
  );
}

beforeEach(async () => {
  jar.clear();
  stores = installStores();
  await seedUser(stores, 'example-admin', 1);
  await seedUser(stores, 'example-user', 2);
});

afterEach(() => {
  stores.setFailing(false);
});

describe('ASVS V4.1 authorisation of /api/auth/users', () => {
  it('V4.1.1 refuses a request without a token with 401', async () => {
    expect(
      (await usersGet(bearerRequest('/api/auth/users', null))).status,
    ).toBe(401);
  });

  it('V4.1.3 refuses a role-2 user with 403', async () => {
    const token = await bearerToken('example-user');

    expect(
      (await usersGet(bearerRequest('/api/auth/users', token))).status,
    ).toBe(403);
    const created = await usersPost(
      bearerRequest('/api/auth/users', token, {
        method: 'POST',
        json: {
          username: 'example-new',
          password: 'test-password-long',
          role: 1,
        },
      }),
    );
    expect(created.status).toBe(403);
    expect(stores.users.has('example-new')).toBe(false);
  });

  it('V4.1.3 serves a role-1 admin and never includes passwordHash', async () => {
    const token = await bearerToken('example-admin');

    const response = await usersGet(bearerRequest('/api/auth/users', token));
    const text = await response.text();

    expect(response.status).toBe(200);
    expect(text).not.toContain('passwordHash');
    expect(text).not.toContain('argon2');
    expect(JSON.parse(text)).toHaveLength(2);
  });

  it('V4.1.3 treats role 3, role 0 and a string role 1 as non-admin', async () => {
    const stringRole: unknown = '1';
    for (const role of [3, 0, stringRole as number]) {
      await seedUser(stores, 'example-odd', role);
      const token = await bearerToken('example-odd');
      expect(
        (await usersGet(bearerRequest('/api/auth/users', token))).status,
      ).toBe(403);
    }
  });
});

describe('ASVS V4.1 labs guard', () => {
  it('V4.1.1 redirects a signed-out request to the login page with an encoded next', async () => {
    await expect(requireLabsAdmin('en', 'labs/trees')).rejects.toThrow(
      'NEXT_REDIRECT /en/login?next=%2Fen%2Flabs%2Ftrees',
    );
  });

  it('V4.1.3 answers not found to a role-2 user', async () => {
    jar.set(SESSION_COOKIE, await bearerToken('example-user'));

    await expect(requireLabsAdmin('en')).rejects.toThrow('NEXT_NOT_FOUND');
  });

  it('V4.1.3 returns the session of a role-1 admin', async () => {
    jar.set(SESSION_COOKIE, await bearerToken('example-admin'));

    await expect(requireLabsAdmin('en')).resolves.toEqual({
      username: 'example-admin',
      role: 1,
    });
  });

  it('V5.1.5 answers not found to a locale outside the routing instead of redirecting', async () => {
    for (const locale of ['xx', '%2F%2Fevil.example', '/evil.example', '..']) {
      await expect(requireLabsAdmin(locale)).rejects.toThrow('NEXT_NOT_FOUND');
    }
    jar.set(SESSION_COOKIE, await bearerToken('example-admin'));
    await expect(requireLabsAdmin('xx')).rejects.toThrow('NEXT_NOT_FOUND');
  });
});

describe('ASVS V5.1.5 open redirect', () => {
  it('V5.1.5 refuses absolute, protocol-relative, backslash and scheme destinations', () => {
    for (const next of [
      'https://evil.example/x',
      '//evil.example',
      '/\\evil.example',
      '\\\\evil.example',
      'javascript:alert(1)',
      'JaVaScRiPt:alert(1)',
      'data:text/html,x',
      '/\t/evil.example',
      'https:evil.example',
    ]) {
      expect(safeNextPath(next, '/en/labs')).toBe('/en/labs');
    }
  });

  it('V5.1.5 refuses dot segments that normalise into a protocol-relative path', () => {
    for (const next of [
      '/.//evil.com',
      '/..//evil.com',
      '/%2e//evil.com',
      '/%2E%2E//evil.com',
      '/./\\evil.com',
      '/a/..//evil.com',
    ]) {
      expect(safeNextPath(next, '/en/labs')).toBe('/en/labs');
    }
  });

  it('V5.1.5 keeps random same-site paths with their query and hash', () => {
    for (let i = 0; i < 100; i++) {
      const path = `/en/labs/${Math.random().toString(36).slice(2)}`;
      const next = `${path}?q=${i}#h${i}`;
      expect(safeNextPath(next, '/fallback')).toBe(next);
    }
  });
});

describe('ASVS V5.1 input handling', () => {
  it('V5.1.3 answers 400 to oversized, non-JSON and non-object login bodies without touching the stores', async () => {
    const bodies = [
      JSON.stringify({ username: 'u'.repeat(65), password: TEST_PASSWORD }),
      JSON.stringify({ username: 'example-user', password: 'p'.repeat(257) }),
      '{not json',
      '',
      '[]',
      '"text"',
      'null',
      '42',
      JSON.stringify({ username: 'example-user' }),
      JSON.stringify({ username: ['example-user'], password: TEST_PASSWORD }),
    ];
    const before = storeCalls();
    for (const rawBody of bodies) {
      const bearer = await bearerLoginRoute(
        bearerRequest('/api/auth/login', null, { method: 'POST', rawBody }),
      );
      const cookie = await sessionPost(
        browserRequest('/api/auth/session', { method: 'POST', rawBody }),
      );
      expect([bearer.status, cookie.status]).toEqual([400, 400]);
    }

    expect(storeCalls()).toBe(before);
  });

  it('V13.1.5 answers 415 to every body not declared as JSON without touching the stores', async () => {
    const token = await bearerToken('example-admin');
    const json = { username: 'example-user', password: TEST_PASSWORD };
    const types = [
      'text/plain',
      'application/x-www-form-urlencoded',
      'multipart/form-data',
      'text/json',
    ];
    const before = storeCalls();

    for (const type of types) {
      const headers = { 'content-type': type };
      const responses = [
        await bearerLoginRoute(
          bearerRequest('/api/auth/login', null, {
            method: 'POST',
            json,
            headers,
          }),
        ),
        await sessionPost(
          browserRequest('/api/auth/session', {
            method: 'POST',
            json,
            headers,
          }),
        ),
        await usersPost(
          bearerRequest('/api/auth/users', token, {
            method: 'POST',
            json,
            headers,
          }),
        ),
      ];
      expect(responses.map((response) => response.status)).toEqual([
        415, 415, 415,
      ]);
    }

    expect(storeCalls()).toBe(before);
  });

  it('V13.1.3 answers 413 to a body over 4096 bytes, declared or streamed, without touching the stores', async () => {
    const token = await bearerToken('example-admin');
    const json = {
      username: 'example-user',
      password: `test-${'x'.repeat(4200)}`,
    };
    const declared = { 'content-length': '4097' };
    const before = storeCalls();

    const responses = [
      await bearerLoginRoute(
        bearerRequest('/api/auth/login', null, { method: 'POST', json }),
      ),
      await sessionPost(
        browserRequest('/api/auth/session', { method: 'POST', json }),
      ),
      await usersPost(
        bearerRequest('/api/auth/users', token, { method: 'POST', json }),
      ),
      await bearerLoginRoute(
        bearerRequest('/api/auth/login', null, {
          method: 'POST',
          rawBody: '{}',
          headers: declared,
        }),
      ),
    ];

    expect(responses.map((response) => response.status)).toEqual([
      413, 413, 413, 413,
    ]);
    expect(storeCalls()).toBe(before);
  });
});

describe('ASVS V4.1 user creation outcomes', () => {
  /**
   * Posts a new user as the admin.
   *
   * @param {string} token - Admin token
   * @returns {Promise<Response>} The response
   */
  function create(token: string): Promise<Response> {
    return usersPost(
      bearerRequest('/api/auth/users', token, {
        method: 'POST',
        json: { username: 'Example-User', password: 'test-password-long' },
      }),
    );
  }

  it('V4.1.3 answers 409 to a taken name and keeps the stored user', async () => {
    const token = await bearerToken('example-admin');
    const kept = stores.users.get('example-user');

    const response = await create(token);

    expect(response.status).toBe(409);
    expect(stores.users.get('example-user')).toBe(kept);
  });

  it('V7.4.1 answers 503, not 409, when the store fails during creation', async () => {
    const token = await bearerToken('example-admin');
    stores.users.delete('example-user');
    vi.mocked(stores.adapters.users.create).mockRejectedValueOnce(
      new Error('test-store-down'),
    );

    const response = await create(token);

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({
      error: 'Service unavailable',
    });
  });
});

describe('ASVS V7.4 store failures', () => {
  it('V7.4.1 answers 503, never an empty 200, on every auth route when the store fails', async () => {
    const token = await bearerToken('example-admin');
    stores.setFailing(true);
    const login = { username: 'example-user', password: TEST_PASSWORD };
    const responses = [
      await bearerLoginRoute(
        bearerRequest('/api/auth/login', null, { method: 'POST', json: login }),
      ),
      await sessionPost(
        browserRequest('/api/auth/session', { method: 'POST', json: login }),
      ),
      await sessionGet(
        browserRequest('/api/auth/session', {
          cookies: { [SESSION_COOKIE]: token },
        }),
      ),
      await DELETE(
        browserRequest('/api/auth/session', {
          method: 'DELETE',
          cookies: { [SESSION_COOKIE]: token },
        }),
      ),
      await bearerLogout(
        bearerRequest('/api/auth/logout', token, { method: 'POST' }),
      ),
      await validateRoute(bearerRequest('/api/auth/validate', token)),
      await usersGet(bearerRequest('/api/auth/users', token)),
      await usersPost(
        bearerRequest('/api/auth/users', token, {
          method: 'POST',
          json: login,
        }),
      ),
    ];

    for (const response of responses) {
      expect(response.status).toBe(503);
      await expect(response.json()).resolves.toEqual({
        error: 'Service unavailable',
      });
    }
  });
});
