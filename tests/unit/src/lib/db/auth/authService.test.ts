/**
 * @fileoverview Tests for login, session checks, logout and Bearer parsing.
 * @description Runs the auth service over in-memory stores with a fake password hasher.
 *
 * @module tests/unit/src/lib/db/auth/authService.test
 * @version 3.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import * as auth from '@/lib/db/auth/authService';
import { logger } from '@/lib/logging/logger';
import * as hasher from '@/lib/db/auth/passwordHasher';
import { sessionIdOf } from '@/lib/db/auth/sessionService';
import {
  createMemoryAuthStores,
  STORE_DOWN,
  type MemoryAuthStores,
} from '@tests/integration/src/lib/db/auth/support/memoryAuthStores';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/db/orm/orm', () => ({ getEM: vi.fn() }));

vi.mock('@/lib/db/auth/passwordHasher', () => ({
  hashPassword: vi.fn(async (password: string) => `fake-phc:${password}`),
  verifyPassword: vi.fn(
    async (password: string, hash: string) => hash === `fake-phc:${password}`,
  ),
  verifyAgainstDecoy: vi.fn(async () => false),
}));

/**
 * Login time of every test.
 *
 * @type {Date}
 */
const NOW = new Date('2026-12-09T12:00:00.000Z');

/**
 * Password of the seeded user.
 *
 * @type {string}
 */
const PASSWORD = 'test-password-ok';

/**
 * Client context of every login.
 *
 * @type {object}
 */
const CONTEXT = { ip: '192.0.2.1' };

/**
 * Stores of the current test.
 *
 * @type {MemoryAuthStores}
 */
let stores: MemoryAuthStores;

/**
 * Seeds a user straight into the store.
 *
 * @param {string} username - Lower-case name
 * @param {number} role - Role
 * @returns {void}
 */
function seed(username = 'example-a', role = 2): void {
  stores.users.set(username, {
    username,
    passwordHash: `fake-phc:${PASSWORD}`,
    role,
    createdAt: NOW.toISOString(),
    updatedAt: NOW.toISOString(),
  });
}

/**
 * Logs the seeded user in and returns the token.
 *
 * @returns {Promise<string>} Session token
 */
async function signIn(): Promise<string> {
  const result = await auth.login(
    { username: 'example-a', password: PASSWORD },
    CONTEXT,
  );
  if ('error' in result) throw new Error(result.error);
  return result.token;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  vi.clearAllMocks();
  stores = createMemoryAuthStores();
  auth.setAuthAdapters(stores.adapters);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('login', () => {
  it('opens a session and returns the token, its end and the user', async () => {
    seed('example-a', 1);

    const result = await auth.login(
      { username: 'example-a', password: PASSWORD },
      CONTEXT,
    );

    expect(result).toEqual({
      token: expect.any(String),
      expiresAt: '2026-12-09T20:00:00.000Z',
      user: { username: 'example-a', role: 1 },
    });
    expect(stores.sessions.size).toBe(1);
  });

  it('folds the typed name before looking it up', async () => {
    seed();

    await auth.login({ username: '  Example-A ', password: PASSWORD }, CONTEXT);

    expect(stores.adapters.users.findByUsername).toHaveBeenCalledWith(
      'example-a',
    );
  });

  it('refuses an unknown user after a decoy verification', async () => {
    const result = await auth.login(
      { username: 'nobody', password: PASSWORD },
      CONTEXT,
    );

    expect(result).toEqual({ error: auth.INVALID_CREDENTIALS });
    expect(hasher.verifyAgainstDecoy).toHaveBeenCalledWith(PASSWORD);
    expect(hasher.verifyPassword).not.toHaveBeenCalled();
  });

  it('refuses a wrong password with the same message', async () => {
    seed();

    const result = await auth.login(
      { username: 'example-a', password: 'test-wrong' },
      CONTEXT,
    );

    expect(result).toEqual({ error: auth.INVALID_CREDENTIALS });
    expect(hasher.verifyPassword).toHaveBeenCalledOnce();
    expect(hasher.verifyAgainstDecoy).not.toHaveBeenCalled();
  });

  it('counts a refusal and logs the address only', async () => {
    seed();

    await auth.login({ username: 'example-a', password: 'test-wrong' }, CONTEXT);

    expect(stores.attempts.size).toBe(3);
    expect(logger.warning).toHaveBeenCalledWith('Login refused', {
      ip: CONTEXT.ip,
    });
  });

  it('counts the attempt before verifying the password', async () => {
    seed();
    vi.mocked(hasher.verifyPassword).mockImplementationOnce(async () => {
      expect(stores.attempts.size).toBe(3);
      return false;
    });

    await auth.login({ username: 'example-a', password: 'test-wrong' }, CONTEXT);

    expect(hasher.verifyPassword).toHaveBeenCalledOnce();
  });

  it('logs the lockout at warn with the address and nothing else', async () => {
    seed();
    for (let i = 0; i < 5; i++) {
      await auth.login({ username: 'example-a', password: 'test-no' }, CONTEXT);
    }

    expect(logger.warning).toHaveBeenLastCalledWith('Login locked', {
      ip: CONTEXT.ip,
    });
    await auth.login({ username: 'example-a', password: 'test-no' }, CONTEXT);
    expect(logger.warning).toHaveBeenLastCalledWith('Login throttled', {
      ip: CONTEXT.ip,
      retryAfter: 900,
    });
  });

  it('logs a success at info with the address and nothing else', async () => {
    seed();
    const token = await signIn();

    expect(logger.message).toHaveBeenCalledWith('Login succeeded', {
      ip: CONTEXT.ip,
    });
    const logged = JSON.stringify([
      vi.mocked(logger.message).mock.calls,
      vi.mocked(logger.warning).mock.calls,
    ]);
    for (const secret of [PASSWORD, token, 'example-a', 'fake-phc']) {
      expect(logged).not.toContain(secret);
    }
  });

  it('keeps the address and user counters after a good login', async () => {
    seed();

    await signIn();

    expect([...stores.attempts.values()].map((a) => a.failures)).toEqual([
      1, 1,
    ]);
  });

  it('purges ended login counters at login', async () => {
    seed();
    stores.attempts.set('stale', {
      key: 'stale',
      failures: 5,
      windowStartedAt: '2026-12-08T00:00:00.000Z',
      lockedUntil: '2026-12-08T00:15:00.000Z',
    });

    await signIn();

    expect(stores.attempts.has('stale')).toBe(false);
    expect(stores.adapters.attempts.deleteExpired).toHaveBeenCalledWith(
      NOW.toISOString(),
      '2026-12-09T11:45:00.000Z',
    );
  });

  it('refuses a throttled client before looking the user up', async () => {
    seed();
    for (let i = 0; i < 5; i++) {
      await auth.login({ username: 'example-a', password: 'test-no' }, CONTEXT);
    }
    vi.clearAllMocks();

    const result = await auth.login(
      { username: 'example-a', password: PASSWORD },
      CONTEXT,
    );

    expect(result).toEqual({ error: auth.TOO_MANY_ATTEMPTS, retryAfter: 900 });
    expect(stores.adapters.users.findByUsername).not.toHaveBeenCalled();
    expect(hasher.verifyPassword).not.toHaveBeenCalled();
  });

  it('forgets the pair failures after a good login', async () => {
    seed();
    await auth.login({ username: 'example-a', password: 'test-no' }, CONTEXT);

    await signIn();

    expect(stores.attempts.size).toBe(2);
  });

  it('revokes the session the client already holds', async () => {
    seed();
    const old = await signIn();

    const result = await auth.login(
      { username: 'example-a', password: PASSWORD },
      { ...CONTEXT, currentToken: old },
    );

    expect(stores.sessions.has(sessionIdOf(old))).toBe(false);
    expect('token' in result && result.token).not.toBe(old);
  });

  it('revokes nothing when the client holds no session', async () => {
    seed();

    await auth.login(
      { username: 'example-a', password: PASSWORD },
      { ...CONTEXT, currentToken: null },
    );

    expect(stores.adapters.sessions.delete).not.toHaveBeenCalled();
  });

  it('purges expired sessions at login', async () => {
    seed();
    stores.sessions.set('stale', {
      id: 'stale',
      username: 'example-a',
      createdAt: '2026-12-08T00:00:00.000Z',
      lastSeenAt: '2026-12-08T00:00:00.000Z',
      expiresAt: '2026-12-08T08:00:00.000Z',
    });

    await signIn();

    expect(stores.sessions.has('stale')).toBe(false);
    expect(stores.adapters.sessions.deleteExpired).toHaveBeenCalledWith(
      NOW.toISOString(),
    );
  });

  it('lets a store failure throw', async () => {
    stores.setFailing(true);

    await expect(signIn()).rejects.toThrow(STORE_DOWN);
  });
});

describe('validateSessionToken', () => {
  it('returns the user of a live session', async () => {
    seed();
    const token = await signIn();

    await expect(auth.validateSessionToken(token)).resolves.toEqual({
      valid: true,
      session: { username: 'example-a', role: 2 },
    });
  });

  it('refuses an unknown token', async () => {
    await expect(auth.validateSessionToken('fake-token')).resolves.toEqual({
      valid: false,
      error: 'Invalid session token',
    });
  });

  it('revokes the session of a deleted user', async () => {
    seed();
    const token = await signIn();
    stores.users.delete('example-a');

    await expect(auth.validateSessionToken(token)).resolves.toMatchObject({
      valid: false,
    });
    expect(stores.sessions.size).toBe(0);
  });

  it('reads the role from the user store on each call', async () => {
    seed();
    const token = await signIn();
    seed('example-a', 1);

    await expect(auth.validateSessionToken(token)).resolves.toMatchObject({
      session: { role: 1 },
    });
  });
});

describe('sessionFromToken and extractSession', () => {
  it('returns null for a missing token without reading the store', async () => {
    for (const token of [null, undefined, '']) {
      await expect(auth.sessionFromToken(token)).resolves.toBeNull();
    }
    expect(stores.adapters.sessions.find).not.toHaveBeenCalled();
  });

  it('returns the user of a live token', async () => {
    seed();
    const token = await signIn();

    await expect(auth.sessionFromToken(token)).resolves.toEqual({
      username: 'example-a',
      role: 2,
    });
    await expect(auth.sessionFromToken('fake-token')).resolves.toBeNull();
  });

  it('reads only a Bearer header, with the scheme in any case', async () => {
    seed();
    const token = await signIn();

    for (const header of [null, token, `Basic ${token}`]) {
      await expect(auth.extractSession(header)).resolves.toBeNull();
    }
    for (const header of [`Bearer ${token}`, `bearer ${token}`]) {
      await expect(auth.extractSession(header)).resolves.toEqual({
        username: 'example-a',
        role: 2,
      });
    }
  });
});

describe('logout', () => {
  it('revokes the session of a token', async () => {
    seed();
    const token = await signIn();

    await auth.logout(token);

    await expect(auth.sessionFromToken(token)).resolves.toBeNull();
  });
});

describe('readBearerToken', () => {
  it('reads the token after the Bearer scheme in any case', () => {
    for (const scheme of ['Bearer', 'bearer', 'BEARER', 'bEaReR']) {
      expect(auth.readBearerToken(`${scheme} fake-token`)).toBe('fake-token');
    }
  });

  it('reads nothing from other schemes, bare tokens or extra parts', () => {
    for (const header of [
      null,
      '',
      'fake-token',
      'Basic fake-token',
      'Bearer',
      'Bearer ',
      'Bearer a b',
      'Bearerfake-token',
    ]) {
      expect(auth.readBearerToken(header)).toBeNull();
    }
  });
});

describe('getAuthAdapters', () => {
  it('returns the stores in use', () => {
    expect(auth.getAuthAdapters()).toEqual(stores.adapters);
  });
});

describe('adapter swapping', () => {
  it('swaps the user store alone', () => {
    const other = createMemoryAuthStores().adapters.users;

    auth.setUserAdapter(other);

    expect(auth.getUserAdapter()).toBe(other);
  });

  it('keeps the stores a partial swap leaves out', async () => {
    seed();
    auth.setAuthAdapters({ users: stores.adapters.users });

    await signIn();

    expect(stores.sessions.size).toBe(1);
  });
});
