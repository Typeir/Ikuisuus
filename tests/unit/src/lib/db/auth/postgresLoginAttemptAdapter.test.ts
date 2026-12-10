/**
 * @fileoverview Tests for failed-login storage on the PostgreSQL backend.
 * @description Drives the adapter through a hoisted fake EntityManager and connection.
 *
 * @module tests/unit/src/lib/db/auth/postgresLoginAttemptAdapter.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { LoginAttemptEntity } from '@/lib/db/orm/entities/LoginAttemptEntity';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Fake connection and EntityManager the adapter receives.
 *
 * @type {object}
 */
const mocks = vi.hoisted(() => {
  const execute = vi.fn();
  return {
    execute,
    em: {
      findOne: vi.fn(),
      nativeUpdate: vi.fn(),
      nativeDelete: vi.fn(),
      getConnection: vi.fn(() => ({ execute })),
    },
  };
});

vi.mock('@/lib/db/orm/orm', () => ({
  getEM: vi.fn(async () => mocks.em),
}));

/**
 * Two instants.
 *
 * @type {string[]}
 */
const [T0, T1] = ['2026-12-09T00:00:00.000Z', '2026-12-09T00:15:00.000Z'];

/**
 * Module under test.
 *
 * @type {typeof import('@/lib/db/auth/postgresLoginAttemptAdapter')}
 */
let mod: typeof import('@/lib/db/auth/postgresLoginAttemptAdapter');

beforeEach(async () => {
  mocks.execute.mockReset();
  mocks.em.findOne.mockReset();
  mocks.em.nativeUpdate.mockReset();
  mocks.em.nativeDelete.mockReset();
  mod = await import('@/lib/db/auth/postgresLoginAttemptAdapter');
});

describe('postgresLoginAttemptAdapter.find', () => {
  it('maps an unlocked row', async () => {
    mocks.em.findOne.mockResolvedValue({
      key: 'k',
      failures: 2,
      windowStartedAt: new Date(T0),
      lockedUntil: undefined,
    });

    await expect(mod.postgresLoginAttemptAdapter.find('k')).resolves.toEqual({
      key: 'k',
      failures: 2,
      windowStartedAt: T0,
      lockedUntil: null,
    });
    expect(mocks.em.findOne).toHaveBeenCalledWith(LoginAttemptEntity, {
      key: 'k',
    });
  });

  it('maps a locked row', async () => {
    mocks.em.findOne.mockResolvedValue({
      key: 'k',
      failures: 5,
      windowStartedAt: new Date(T0),
      lockedUntil: new Date(T1),
    });

    await expect(
      mod.postgresLoginAttemptAdapter.find('k'),
    ).resolves.toMatchObject({ lockedUntil: T1 });
  });

  it('returns null for an unknown key', async () => {
    mocks.em.findOne.mockResolvedValue(null);

    await expect(mod.postgresLoginAttemptAdapter.find('k')).resolves.toBeNull();
  });
});

describe('postgresLoginAttemptAdapter.recordFailure', () => {
  it('runs one upsert with the window start bound three times', async () => {
    mocks.execute.mockResolvedValue([
      { key: 'k', failures: 3, window_started_at: T0, locked_until: null },
    ]);

    const counted = await mod.postgresLoginAttemptAdapter.recordFailure(
      'k',
      T1,
      T0,
    );

    expect(mocks.execute).toHaveBeenCalledWith(mod.RECORD_FAILURE_SQL, [
      'k',
      T1,
      T0,
      T0,
      T0,
    ]);
    expect(counted).toEqual({
      key: 'k',
      failures: 3,
      windowStartedAt: T0,
      lockedUntil: null,
    });
  });

  it('maps a returned lock time', async () => {
    mocks.execute.mockResolvedValue([
      {
        key: 'k',
        failures: 6,
        window_started_at: new Date(T0),
        locked_until: new Date(T1),
      },
    ]);

    await expect(
      mod.postgresLoginAttemptAdapter.recordFailure('k', T1, T0),
    ).resolves.toMatchObject({ lockedUntil: T1 });
  });

  it('resets the count and the lock of a stale window in SQL', () => {
    const sql = mod.RECORD_FAILURE_SQL.replace(/\s+/g, ' ');

    expect(sql).toContain('ON CONFLICT (key) DO UPDATE');
    expect(sql).toContain(
      'failures = CASE WHEN a.window_started_at < ? THEN 1 ELSE a.failures + 1 END',
    );
    expect(sql).toContain(
      'locked_until = CASE WHEN a.window_started_at < ? THEN NULL ELSE a.locked_until END',
    );
    expect(sql.match(/\?/g)).toHaveLength(5);
  });
});

describe('postgresLoginAttemptAdapter.lock and delete', () => {
  it('sets the lock end in place', async () => {
    await mod.postgresLoginAttemptAdapter.lock('k', T1);

    expect(mocks.em.nativeUpdate).toHaveBeenCalledWith(
      LoginAttemptEntity,
      { key: 'k' },
      { lockedUntil: new Date(T1) },
    );
  });

  it('deletes by key', async () => {
    await mod.postgresLoginAttemptAdapter.delete('k');

    expect(mocks.em.nativeDelete).toHaveBeenCalledWith(LoginAttemptEntity, {
      key: 'k',
    });
  });

  it('deletes rows whose window has ended and whose lock is absent or over', async () => {
    await mod.postgresLoginAttemptAdapter.deleteExpired(T1, T0);

    expect(mocks.em.nativeDelete).toHaveBeenCalledWith(LoginAttemptEntity, {
      windowStartedAt: { $lt: new Date(T0) },
      $or: [{ lockedUntil: null }, { lockedUntil: { $lte: new Date(T1) } }],
    });
  });

  it('lets a database failure throw', async () => {
    mocks.execute.mockRejectedValue(new Error('test-db-down'));

    await expect(
      mod.postgresLoginAttemptAdapter.recordFailure('k', T1, T0),
    ).rejects.toThrow('test-db-down');
  });
});
