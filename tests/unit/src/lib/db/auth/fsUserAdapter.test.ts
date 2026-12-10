/**
 * @fileoverview Tests for user storage on the filesystem backend.
 * @description Uses a real temporary directory as the working directory.
 *
 * @module tests/unit/src/lib/db/auth/fsUserAdapter.test
 * @version 2.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type { StoredUser } from '@/lib/db/auth/schemas';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Temporary working directory of the current test.
 *
 * @type {string}
 */
let dir = '';

/**
 * Adapter loaded against the current directory.
 *
 * @type {typeof import('@/lib/db/auth/fsUserAdapter').fsUserAdapter}
 */
let adapter: typeof import('@/lib/db/auth/fsUserAdapter').fsUserAdapter;

/**
 * Builds a stored user.
 *
 * @param {string} username - Login name
 * @param {string} createdAt - ISO creation time
 * @returns {StoredUser} The user
 */
function user(username: string, createdAt = '2026-01-01T00:00:00.000Z'): StoredUser {
  return {
    username,
    passwordHash: 'fake-hash',
    role: 2,
    createdAt,
    updatedAt: createdAt,
  };
}

beforeEach(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), 'ik-auth-users-'));
  vi.spyOn(process, 'cwd').mockReturnValue(dir);
  vi.resetModules();
  ({ fsUserAdapter: adapter } = await import('@/lib/db/auth/fsUserAdapter'));
});

afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  await fs.rm(dir, { recursive: true, force: true });
});

describe('fsUserAdapter', () => {
  it('stores users in the runtime users file', async () => {
    await adapter.create(user('example-a'));

    const raw = await fs.readFile(
      path.join(dir, '.meta', 'runtime', 'users.json'),
      'utf-8',
    );
    expect(JSON.parse(raw)).toEqual([user('example-a')]);
  });

  it('finds a user without regard to case or surrounding space', async () => {
    await adapter.create(user('example-a'));

    await expect(adapter.findByUsername(' EXAMPLE-A ')).resolves.toEqual(
      user('example-a'),
    );
  });

  it('returns null for an unknown user', async () => {
    await expect(adapter.findByUsername('nobody')).resolves.toBeNull();
  });

  it('rejects a name taken in another case', async () => {
    await adapter.create(user('example-a'));

    await expect(adapter.create(user('Example-A'))).rejects.toThrow(
      'Username already exists: Example-A',
    );
  });

  it('changes the hash and role and stamps updatedAt', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-09T10:00:00.000Z'));
    await adapter.create(user('example-a'));

    await adapter.update('EXAMPLE-A', { role: 1, passwordHash: 'fake-new' });

    await expect(adapter.findByUsername('example-a')).resolves.toEqual({
      ...user('example-a'),
      role: 1,
      passwordHash: 'fake-new',
      updatedAt: '2026-12-09T10:00:00.000Z',
    });
  });

  it('changes only the named user', async () => {
    await adapter.create(user('example-a'));
    await adapter.create(user('example-b'));

    await adapter.update('example-b', { role: 1 });

    await expect(adapter.findByUsername('example-a')).resolves.toEqual(
      user('example-a'),
    );
    await expect(adapter.findByUsername('example-b')).resolves.toMatchObject({
      role: 1,
    });
  });

  it('rejects an update of an unknown user', async () => {
    await expect(adapter.update('nobody', { role: 1 })).rejects.toThrow(
      'User not found: nobody',
    );
  });

  it('lists every user in stored order', async () => {
    await adapter.create(user('example-a'));
    await adapter.create(user('example-b'));

    const names = (await adapter.listAll()).map((stored) => stored.username);
    expect(names).toEqual(['example-a', 'example-b']);
  });

  it('deletes only the named user', async () => {
    await adapter.create(user('example-a'));
    await adapter.create(user('example-b'));

    await adapter.delete('Example-A');

    const names = (await adapter.listAll()).map((stored) => stored.username);
    expect(names).toEqual(['example-b']);
  });

  it('rejects deleting an unknown user', async () => {
    await expect(adapter.delete('nobody')).rejects.toThrow(
      'User not found: nobody',
    );
  });

  it('throws the typed duplicate error for a taken name', async () => {
    const { DuplicateUserError } = await import('@/lib/db/auth/userAdapter');
    await adapter.create(user('example-a'));

    await expect(adapter.create(user('example-a'))).rejects.toBeInstanceOf(
      DuplicateUserError,
    );
  });

  it('loses no user among concurrent creates', async () => {
    const names = Array.from({ length: 12 }, (_, i) => `example-${i}`);

    await Promise.all(names.map((name) => adapter.create(user(name))));

    const stored = (await adapter.listAll()).map((row) => row.username);
    expect(stored.sort()).toEqual([...names].sort());
  });

  it('lets exactly one of two concurrent creates of a name succeed', async () => {
    const results = await Promise.allSettled([
      adapter.create(user('example-a')),
      adapter.create(user('EXAMPLE-A')),
    ]);

    expect(results.map((result) => result.status).sort()).toEqual([
      'fulfilled',
      'rejected',
    ]);
    await expect(adapter.listAll()).resolves.toHaveLength(1);
  });
});
