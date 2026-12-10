/**
 * @fileoverview Tests for creating, deleting and re-keying users.
 * @description Runs the account functions over in-memory stores with a fake password hasher.
 *
 * @module tests/unit/src/lib/db/auth/userAccounts.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import {
  login,
  setAuthAdapters,
  validateSessionToken,
} from '@/lib/db/auth/authService';
import {
  changePassword,
  createUser,
  deleteUser,
} from '@/lib/db/auth/userAccounts';
import { DuplicateUserError } from '@/lib/db/auth/userAdapter';
import { logger } from '@/lib/logging/logger';
import {
  createMemoryAuthStores,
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
 * Creation time of every test.
 *
 * @type {Date}
 */
const NOW = new Date('2026-12-09T12:00:00.000Z');

/**
 * Password of the created users.
 *
 * @type {string}
 */
const PASSWORD = 'test-password-ok';

/**
 * Replacement password.
 *
 * @type {string}
 */
const NEW_PASSWORD = 'test-password-new';

/**
 * Name of the test user as typed with upper case.
 *
 * @type {string}
 */
const TYPED_NAME = 'EXAMPLE-B';

/**
 * Name no user holds.
 *
 * @type {string}
 */
const UNKNOWN_NAME = 'nobody';

/**
 * Stores of the current test.
 *
 * @type {MemoryAuthStores}
 */
let stores: MemoryAuthStores;

/**
 * Logs a user in and returns the token.
 *
 * @param {string} username - Name as typed
 * @param {string} [password] - Password as typed
 * @returns {Promise<string>} Session token
 */
async function signIn(username: string, password = PASSWORD): Promise<string> {
  const result = await login({ username, password }, { ip: '192.0.2.1' });
  if ('error' in result) throw new Error(result.error);
  return result.token;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  vi.clearAllMocks();
  stores = createMemoryAuthStores();
  setAuthAdapters(stores.adapters);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('createUser', () => {
  it('stores a folded name, the hasher output and the role', async () => {
    const user = await createUser({
      username: 'Example-B',
      password: PASSWORD,
      role: 1,
    });

    expect(user).toEqual({
      username: 'example-b',
      passwordHash: `fake-phc:${PASSWORD}`,
      role: 1,
      createdAt: NOW.toISOString(),
      updatedAt: NOW.toISOString(),
    });
    expect(stores.users.get('example-b')).toEqual(user);
  });

  it('logs the name and role but not the password or hash', async () => {
    await createUser({ username: 'example-b', password: PASSWORD, role: 2 });

    expect(logger.message).toHaveBeenCalledWith('User created', {
      username: 'example-b',
      role: 2,
    });
    expect(JSON.stringify(vi.mocked(logger.message).mock.calls)).not.toContain(
      PASSWORD,
    );
  });

  it('rejects a taken name with the typed duplicate error', async () => {
    await createUser({ username: 'example-b', password: PASSWORD, role: 2 });

    await expect(
      createUser({ username: 'EXAMPLE-B', password: PASSWORD, role: 2 }),
    ).rejects.toBeInstanceOf(DuplicateUserError);
  });

  it('drops sessions left under the name by a delete outside this module', async () => {
    await createUser({ username: 'example-b', password: PASSWORD, role: 1 });
    const old = await signIn('example-b');
    stores.users.delete('example-b');

    await createUser({ username: 'example-b', password: PASSWORD, role: 2 });

    await expect(validateSessionToken(old)).resolves.toMatchObject({
      valid: false,
    });
  });
});

describe('deleteUser', () => {
  it('deletes the user and every session it holds', async () => {
    await createUser({ username: 'example-b', password: PASSWORD, role: 2 });
    await signIn('example-b');
    await signIn('example-b');

    await deleteUser('Example-B');

    expect(stores.users.has('example-b')).toBe(false);
    expect(stores.sessions.size).toBe(0);
  });

  it('leaves the old token invalid after the name is created again', async () => {
    await createUser({ username: 'example-b', password: PASSWORD, role: 1 });
    const old = await signIn('example-b');

    await deleteUser('example-b');
    await createUser({ username: 'example-b', password: PASSWORD, role: 1 });

    await expect(validateSessionToken(old)).resolves.toMatchObject({
      valid: false,
    });
  });

  it('keeps other users signed in', async () => {
    await createUser({ username: 'example-b', password: PASSWORD, role: 2 });
    await createUser({ username: 'example-c', password: PASSWORD, role: 2 });
    const other = await signIn('example-c');

    await deleteUser('example-b');

    await expect(validateSessionToken(other)).resolves.toMatchObject({
      valid: true,
    });
  });

  it('rejects an unknown user and touches no session', async () => {
    await expect(deleteUser('nobody')).rejects.toThrow('User not found');
    expect(stores.adapters.sessions.deleteForUser).not.toHaveBeenCalled();
  });
});

describe('changePassword', () => {
  it('stores the new hash and ends every session of the user', async () => {
    await createUser({ username: 'example-b', password: PASSWORD, role: 2 });
    const old = await signIn('example-b');

    await changePassword(TYPED_NAME, NEW_PASSWORD);

    expect(stores.users.get('example-b')?.passwordHash).toBe(
      `fake-phc:${NEW_PASSWORD}`,
    );
    await expect(validateSessionToken(old)).resolves.toMatchObject({
      valid: false,
    });
    await expect(signIn('example-b', NEW_PASSWORD)).resolves.toEqual(
      expect.any(String),
    );
  });

  it('rejects an unknown user', async () => {
    await expect(changePassword(UNKNOWN_NAME, NEW_PASSWORD)).rejects.toThrow(
      'User not found',
    );
  });
});
