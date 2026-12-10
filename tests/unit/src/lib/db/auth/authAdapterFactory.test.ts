/**
 * @fileoverview Tests for picking the auth storage backends.
 * @description Covers resolveAuthAdapters and the stores METADATA_BACKEND selects at import.
 *
 * @module tests/unit/src/lib/db/auth/authAdapterFactory.test
 * @version 2.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Sentinel stores standing in for the six adapters.
 *
 * @type {object}
 */
const fakes = vi.hoisted(() => ({
  pgUsers: { name: 'pg-users' },
  pgSessions: { name: 'pg-sessions' },
  pgAttempts: { name: 'pg-attempts' },
  fsUsers: { name: 'fs-users' },
  fsSessions: { name: 'fs-sessions' },
  fsAttempts: { name: 'fs-attempts' },
}));

vi.mock('@/lib/db/auth/postgresUserAdapter', () => ({
  postgresUserAdapter: fakes.pgUsers,
}));
vi.mock('@/lib/db/auth/postgresSessionAdapter', () => ({
  postgresSessionAdapter: fakes.pgSessions,
}));
vi.mock('@/lib/db/auth/postgresLoginAttemptAdapter', () => ({
  postgresLoginAttemptAdapter: fakes.pgAttempts,
}));
vi.mock('@/lib/db/auth/fsUserAdapter', () => ({ fsUserAdapter: fakes.fsUsers }));
vi.mock('@/lib/db/auth/fsSessionAdapter', () => ({
  fsSessionAdapter: fakes.fsSessions,
}));
vi.mock('@/lib/db/auth/fsLoginAttemptAdapter', () => ({
  fsLoginAttemptAdapter: fakes.fsAttempts,
}));

/**
 * Environment before each test.
 *
 * @type {NodeJS.ProcessEnv}
 */
const originalEnv = { ...process.env };

/**
 * Imports a fresh factory under the current environment.
 *
 * @returns {Promise<typeof import('@/lib/db/auth/authAdapterFactory')>} The module
 */
async function load(): Promise<typeof import('@/lib/db/auth/authAdapterFactory')> {
  vi.resetModules();
  return import('@/lib/db/auth/authAdapterFactory');
}

beforeEach(() => {
  delete process.env.METADATA_BACKEND;
});

afterEach(() => {
  process.env = { ...originalEnv };
});

describe('resolveAuthAdapters', () => {
  it('returns the three PostgreSQL stores for pg', async () => {
    const { resolveAuthAdapters } = await load();

    expect(resolveAuthAdapters('pg')).toEqual({
      users: fakes.pgUsers,
      sessions: fakes.pgSessions,
      attempts: fakes.pgAttempts,
    });
  });

  it('returns the three filesystem stores for fs', async () => {
    const { resolveAuthAdapters } = await load();

    expect(resolveAuthAdapters('fs')).toEqual({
      users: fakes.fsUsers,
      sessions: fakes.fsSessions,
      attempts: fakes.fsAttempts,
    });
  });

  it('falls back to fs when the name is omitted or empty', async () => {
    const { resolveAuthAdapters } = await load();

    expect(resolveAuthAdapters().users).toBe(fakes.fsUsers);
    expect(resolveAuthAdapters('').users).toBe(fakes.fsUsers);
  });

  it('rejects an unknown backend', async () => {
    const { resolveAuthAdapters } = await load();

    expect(() => resolveAuthAdapters('redis')).toThrow(
      'Unsupported auth backend: redis',
    );
  });

  it('rejects names inherited from Object.prototype', async () => {
    const { resolveAuthAdapters } = await load();

    for (const name of ['toString', 'constructor', '__proto__', 'hasOwnProperty']) {
      expect(() => resolveAuthAdapters(name)).toThrow('Unsupported auth backend');
    }
  });
});

describe('authAdapters', () => {
  it('follows METADATA_BACKEND=pg at import', async () => {
    process.env.METADATA_BACKEND = 'pg';
    const { authAdapters, userAdapter } = await load();

    expect(authAdapters.sessions).toBe(fakes.pgSessions);
    expect(userAdapter).toBe(fakes.pgUsers);
  });

  it('uses fs when METADATA_BACKEND is unset', async () => {
    const { authAdapters, userAdapter } = await load();

    expect(authAdapters.attempts).toBe(fakes.fsAttempts);
    expect(userAdapter).toBe(fakes.fsUsers);
  });

  it('fails the import for an unsupported METADATA_BACKEND', async () => {
    process.env.METADATA_BACKEND = 'redis';

    await expect(load()).rejects.toThrow('Unsupported auth backend: redis');
  });

  it('does not pick pg from DATABASE_URL alone', async () => {
    process.env.DATABASE_URL = 'postgresql://example.invalid/db';
    const { userAdapter } = await load();

    expect(userAdapter).toBe(fakes.fsUsers);
  });
});
