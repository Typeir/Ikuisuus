/**
 * @fileoverview Unit tests for the master-user seed script.
 *
 * @module tests/unit/scripts/auth/seedAdmin.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { fsUserAdapter } from '@/lib/db/auth/fsUserAdapter';
import { verifyPassword } from '@/lib/db/auth/passwordHasher';
import { ROLE_ADMIN, ROLE_GUY, type StoredUser } from '@/lib/db/auth/schemas';
import type { UserAdapter } from '@/lib/db/auth/userAdapter';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  END_ADMIN_SESSIONS_SQL,
  UPSERT_ADMIN_SQL,
} from '../../../../scripts/auth/adminSeed';
import {
  seedAdmin,
  seedPostgres,
  seedThroughAdapter,
} from '../../../../scripts/auth/seedAdmin';

const TEST_SECRET = 'test-passphrase-value';
const CREDENTIALS = { username: 'test-master', password: TEST_SECRET };
const TEST_ENV = { ADMIN_NAME: 'Test-Master', ADMIN_PASSWORD: TEST_SECRET };

const pool = vi.hoisted(() => ({
  query: vi.fn(),
  end: vi.fn(),
  options: [] as unknown[],
}));

vi.mock('pg', () => ({
  default: {
    Pool: class {
      query = pool.query;
      end = pool.end;
      /**
       * Records the options the script built the pool with.
       *
       * @param {unknown} options - Pool options
       */
      constructor(options: unknown) {
        pool.options.push(options);
      }
    },
  },
}));

vi.mock('@/lib/db/auth/fsSessionAdapter', () => ({
  fsSessionAdapter: { deleteForUser: vi.fn() },
}));

vi.mock('@/lib/db/auth/fsUserAdapter', () => ({
  fsUserAdapter: {
    findByUsername: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    listAll: vi.fn(),
    delete: vi.fn(),
  },
}));

const memoryUsers = (
  seed: StoredUser[] = [],
): UserAdapter & { rows: Map<string, StoredUser> } => {
  const rows = new Map(seed.map((user) => [user.username, user]));
  return {
    rows,
    findByUsername: async (username) => rows.get(username) ?? null,
    create: async (user) => {
      rows.set(user.username, user);
    },
    update: async (username, changes) => {
      const current = rows.get(username);
      if (current) rows.set(username, { ...current, ...changes });
    },
    listAll: async () => [...rows.values()],
    delete: async (username) => {
      rows.delete(username);
    },
  };
};

describe('seedThroughAdapter', () => {
  it('creates the master user as an admin', async () => {
    const users = memoryUsers();
    const sessions = { deleteForUser: vi.fn() };

    await seedThroughAdapter(users, sessions, CREDENTIALS);

    expect(sessions.deleteForUser).not.toHaveBeenCalled();

    const stored = users.rows.get('test-master');
    expect(stored?.role).toBe(ROLE_ADMIN);
    expect(stored?.createdAt).toBe(stored?.updatedAt);
    await expect(
      verifyPassword(TEST_SECRET, stored?.passwordHash ?? ''),
    ).resolves.toBe(true);
  });

  it('resets the password and the role of an existing user', async () => {
    const users = memoryUsers();
    const sessions = { deleteForUser: vi.fn() };
    await seedThroughAdapter(users, sessions, {
      username: 'test-master',
      password: 'test-stale-passphrase',
    });
    const stale = users.rows.get('test-master') as StoredUser;
    users.rows.set('test-master', {
      ...stale,
      role: ROLE_GUY,
      createdAt: '2026-01-01T00:00:00.000Z',
    });

    await seedThroughAdapter(users, sessions, CREDENTIALS);

    const stored = users.rows.get('test-master');
    expect(sessions.deleteForUser).toHaveBeenCalledWith('test-master');
    expect(users.rows.size).toBe(1);
    expect(stored?.role).toBe(ROLE_ADMIN);
    expect(stored?.createdAt).toBe('2026-01-01T00:00:00.000Z');
    await expect(
      verifyPassword(TEST_SECRET, stored?.passwordHash ?? ''),
    ).resolves.toBe(true);
  });
});

describe('seedPostgres', () => {
  afterEach(() => {
    pool.query.mockReset();
    pool.end.mockReset();
    pool.options.length = 0;
  });

  it('refuses to run without a connection string', async () => {
    await expect(seedPostgres(CREDENTIALS, undefined)).rejects.toThrow(
      'DATABASE_URL is not set',
    );
    expect(pool.options).toEqual([]);
  });

  it('upserts over one connection, then closes the pool', async () => {
    await seedPostgres(CREDENTIALS, 'postgres://test-host/test-db');

    expect(pool.options).toEqual([
      { connectionString: 'postgres://test-host/test-db', max: 1 },
    ]);
    expect(pool.query).toHaveBeenCalledWith(UPSERT_ADMIN_SQL, [
      'test-master',
      expect.stringMatching(/^\$argon2id\$/),
      ROLE_ADMIN,
    ]);
    expect(pool.query).toHaveBeenLastCalledWith(END_ADMIN_SESSIONS_SQL, [
      'test-master',
    ]);
    expect(pool.end).toHaveBeenCalledTimes(1);
  });

  it('closes the pool when the upsert fails', async () => {
    pool.query.mockRejectedValue(new Error('connection refused'));

    await expect(
      seedPostgres(CREDENTIALS, 'postgres://test-host/test-db'),
    ).rejects.toThrow('connection refused');
    expect(pool.end).toHaveBeenCalledTimes(1);
  });
});

describe('seedAdmin', () => {
  afterEach(() => {
    pool.query.mockReset();
    pool.end.mockReset();
    pool.options.length = 0;
    vi.mocked(fsUserAdapter.findByUsername).mockReset();
    vi.mocked(fsUserAdapter.create).mockReset();
    vi.restoreAllMocks();
  });

  const outsideRepo = (): void => {
    vi.spyOn(process, 'cwd').mockReturnValue('/test-no-such-directory');
  };

  it('writes to the file store by default', async () => {
    outsideRepo();
    vi.mocked(fsUserAdapter.findByUsername).mockResolvedValue(null);

    await expect(seedAdmin({ ...TEST_ENV })).resolves.toBe('fs');
    expect(fsUserAdapter.create).toHaveBeenCalledWith(
      expect.objectContaining({ username: 'test-master', role: ROLE_ADMIN }),
    );
    expect(pool.options).toEqual([]);
  });

  it('writes to Postgres when the backend is pg', async () => {
    outsideRepo();

    await expect(
      seedAdmin({
        ...TEST_ENV,
        METADATA_BACKEND: 'pg',
        DATABASE_URL: 'postgres://test-host/test-db',
      }),
    ).resolves.toBe('pg');
    expect(pool.query).toHaveBeenCalledTimes(2);
    expect(fsUserAdapter.create).not.toHaveBeenCalled();
  });

  it('rejects an unknown backend', async () => {
    outsideRepo();

    await expect(
      seedAdmin({ ...TEST_ENV, METADATA_BACKEND: 'sqlite' }),
    ).rejects.toThrow('Unsupported METADATA_BACKEND: sqlite');
  });

  it('reads the process environment when none is passed', async () => {
    outsideRepo();
    vi.stubEnv('ADMIN_NAME', '');
    vi.stubEnv('ADMIN_PASSWORD', '');

    await expect(seedAdmin()).rejects.toThrow('ADMIN_NAME and ADMIN_PASSWORD');

    vi.unstubAllEnvs();
  });
});
