/**
 * @fileoverview Tests for session storage on the PostgreSQL backend.
 * @description Drives the adapter through a hoisted fake EntityManager.
 *
 * @module tests/unit/src/lib/db/auth/postgresSessionAdapter.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { SessionEntity } from '@/lib/db/orm/entities/SessionEntity';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Fake EntityManager the adapter receives.
 *
 * @type {object}
 */
const mockEm = vi.hoisted(() => ({
  create: vi.fn(),
  flush: vi.fn(),
  findOne: vi.fn(),
  nativeUpdate: vi.fn(),
  nativeDelete: vi.fn(),
}));

vi.mock('@/lib/db/orm/orm', () => ({
  getEM: vi.fn(async () => mockEm),
}));

/**
 * A stored session.
 *
 * @type {object}
 */
const SESSION = {
  id: 'f'.repeat(64),
  username: 'example-a',
  createdAt: '2026-12-09T00:00:00.000Z',
  lastSeenAt: '2026-12-09T00:05:00.000Z',
  expiresAt: '2026-12-09T08:00:00.000Z',
};

/**
 * The row that session maps to.
 *
 * @type {object}
 */
const ROW = {
  id: 'f'.repeat(64),
  user: 'example-a',
  createdAt: new Date('2026-12-09T00:00:00.000Z'),
  lastSeenAt: new Date('2026-12-09T00:05:00.000Z'),
  expiresAt: new Date('2026-12-09T08:00:00.000Z'),
};

/**
 * Adapter under test.
 *
 * @type {typeof import('@/lib/db/auth/postgresSessionAdapter').postgresSessionAdapter}
 */
let adapter: typeof import('@/lib/db/auth/postgresSessionAdapter').postgresSessionAdapter;

beforeEach(async () => {
  for (const fn of Object.values(mockEm)) fn.mockReset();
  ({ postgresSessionAdapter: adapter } =
    await import('@/lib/db/auth/postgresSessionAdapter'));
});

describe('postgresSessionAdapter', () => {
  it('creates a row and flushes', async () => {
    await adapter.create(SESSION);

    expect(mockEm.create).toHaveBeenCalledWith(SessionEntity, ROW);
    expect(mockEm.flush).toHaveBeenCalledOnce();
  });

  it('maps a found row to a stored session', async () => {
    mockEm.findOne.mockResolvedValue(ROW);

    await expect(adapter.find(SESSION.id)).resolves.toEqual(SESSION);
    expect(mockEm.findOne).toHaveBeenCalledWith(SessionEntity, {
      id: SESSION.id,
    });
  });

  it('returns null for an unknown digest', async () => {
    mockEm.findOne.mockResolvedValue(null);

    await expect(adapter.find('absent')).resolves.toBeNull();
  });

  it('touches the last use in place', async () => {
    await adapter.touch(SESSION.id, '2026-12-09T01:00:00.000Z');

    expect(mockEm.nativeUpdate).toHaveBeenCalledWith(
      SessionEntity,
      { id: SESSION.id },
      { lastSeenAt: new Date('2026-12-09T01:00:00.000Z') },
    );
  });

  it('deletes by digest', async () => {
    await adapter.delete(SESSION.id);

    expect(mockEm.nativeDelete).toHaveBeenCalledWith(SessionEntity, {
      id: SESSION.id,
    });
  });

  it('deletes every session of a user', async () => {
    await adapter.deleteForUser('example-a');

    expect(mockEm.nativeDelete).toHaveBeenCalledWith(SessionEntity, {
      user: 'example-a',
    });
  });

  it('deletes sessions that ended at or before now', async () => {
    await adapter.deleteExpired('2026-12-09T08:00:00.000Z');

    expect(mockEm.nativeDelete).toHaveBeenCalledWith(SessionEntity, {
      expiresAt: { $lte: new Date('2026-12-09T08:00:00.000Z') },
    });
  });

  it('lets a database failure throw', async () => {
    mockEm.findOne.mockRejectedValue(new Error('test-db-down'));

    await expect(adapter.find('x')).rejects.toThrow('test-db-down');
  });
});
