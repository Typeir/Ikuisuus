/**
 * @fileoverview Tests for user storage on the PostgreSQL backend.
 * @description Drives the adapter through a hoisted fake EntityManager.
 *
 * @module tests/unit/src/lib/db/auth/postgresUserAdapter.test
 * @version 2.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { UserEntity } from '@/lib/db/orm/entities/UserEntity';
import { UniqueConstraintViolationException } from '@mikro-orm/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Fake EntityManager the adapter receives.
 *
 * @type {object}
 */
const mockEm = vi.hoisted(() => ({
  findOne: vi.fn(),
  find: vi.fn(),
  create: vi.fn(),
  flush: vi.fn(),
  findOneOrFail: vi.fn(),
  removeAndFlush: vi.fn(),
}));

vi.mock('@/lib/db/orm/orm', () => ({
  getEM: vi.fn(async () => mockEm),
}));

/**
 * Builds a row in the shape MikroORM returns.
 *
 * @returns {object} A fresh row
 */
function row() {
  return {
    user: 'example-a',
    passwordHash: 'fake-hash',
    role: 1,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-02T00:00:00.000Z'),
  };
}

/**
 * The stored user that row maps to.
 *
 * @type {object}
 */
const MAPPED = {
  username: 'example-a',
  passwordHash: 'fake-hash',
  role: 1,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
};

/**
 * Adapter under test.
 *
 * @type {typeof import('@/lib/db/auth/postgresUserAdapter').postgresUserAdapter}
 */
let adapter: typeof import('@/lib/db/auth/postgresUserAdapter').postgresUserAdapter;

beforeEach(async () => {
  for (const fn of Object.values(mockEm)) fn.mockReset();
  ({ postgresUserAdapter: adapter } =
    await import('@/lib/db/auth/postgresUserAdapter'));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('postgresUserAdapter.findByUsername', () => {
  it('maps a row to a stored user', async () => {
    mockEm.findOne.mockResolvedValue(row());

    await expect(adapter.findByUsername('example-a')).resolves.toEqual(MAPPED);
  });

  it('looks the name up in its folded form', async () => {
    mockEm.findOne.mockResolvedValue(row());

    await adapter.findByUsername('  Example-A ');

    expect(mockEm.findOne).toHaveBeenCalledWith(UserEntity, {
      user: 'example-a',
    });
  });

  it('returns null when no row matches', async () => {
    mockEm.findOne.mockResolvedValue(null);

    await expect(adapter.findByUsername('nobody')).resolves.toBeNull();
  });

  it('lets a database failure throw', async () => {
    mockEm.findOne.mockRejectedValue(new Error('test-db-down'));

    await expect(adapter.findByUsername('x')).rejects.toThrow('test-db-down');
  });
});

describe('postgresUserAdapter.create', () => {
  it('creates a row with a folded name and flushes', async () => {
    await adapter.create({ ...MAPPED, username: 'Example-A' });

    expect(mockEm.create).toHaveBeenCalledWith(UserEntity, row());
    expect(mockEm.flush).toHaveBeenCalledOnce();
  });

  it('lets any other flush failure throw as it is', async () => {
    mockEm.flush.mockRejectedValue(new Error('test-db-down'));

    await expect(adapter.create(MAPPED)).rejects.toThrow('test-db-down');
  });

  it('turns a unique-key violation into the typed duplicate error', async () => {
    const { DuplicateUserError } = await import('@/lib/db/auth/userAdapter');
    mockEm.flush.mockRejectedValue(
      new UniqueConstraintViolationException(new Error('test-unique-violation')),
    );

    const created = adapter.create(MAPPED);

    await expect(created).rejects.toBeInstanceOf(DuplicateUserError);
    await expect(created).rejects.toThrow('Username already exists: example-a');
  });
});

describe('postgresUserAdapter.update', () => {
  it('changes the hash and role and stamps updatedAt', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-09T10:00:00.000Z'));
    const target = row();
    mockEm.findOneOrFail.mockResolvedValue(target);

    await adapter.update('EXAMPLE-A', { passwordHash: 'fake-new', role: 2 });

    expect(mockEm.findOneOrFail).toHaveBeenCalledWith(UserEntity, {
      user: 'example-a',
    });
    expect(target).toMatchObject({
      passwordHash: 'fake-new',
      role: 2,
      updatedAt: new Date('2026-12-09T10:00:00.000Z'),
    });
    expect(mockEm.flush).toHaveBeenCalledOnce();
  });

  it('leaves fields that are not in the changes', async () => {
    const target = row();
    mockEm.findOneOrFail.mockResolvedValue(target);

    await adapter.update('example-a', {});

    expect(target).toMatchObject({ passwordHash: 'fake-hash', role: 1 });
  });

  it('rejects an unknown user', async () => {
    mockEm.findOneOrFail.mockRejectedValue(new Error('UserEntity not found'));

    await expect(adapter.update('nobody', { role: 1 })).rejects.toThrow(
      'not found',
    );
    expect(mockEm.flush).not.toHaveBeenCalled();
  });
});

describe('postgresUserAdapter.listAll', () => {
  it('maps every row, oldest first', async () => {
    mockEm.find.mockResolvedValue([row()]);

    await expect(adapter.listAll()).resolves.toEqual([MAPPED]);
    expect(mockEm.find).toHaveBeenCalledWith(
      UserEntity,
      {},
      { orderBy: { createdAt: 'asc' } },
    );
  });

  it('lets a database failure throw', async () => {
    mockEm.find.mockRejectedValue(new Error('test-db-down'));

    await expect(adapter.listAll()).rejects.toThrow('test-db-down');
  });
});

describe('postgresUserAdapter.delete', () => {
  it('removes the row of the folded name', async () => {
    const target = row();
    mockEm.findOneOrFail.mockResolvedValue(target);

    await adapter.delete('Example-A');

    expect(mockEm.findOneOrFail).toHaveBeenCalledWith(UserEntity, {
      user: 'example-a',
    });
    expect(mockEm.removeAndFlush).toHaveBeenCalledWith(target);
  });

  it('rejects an unknown user', async () => {
    mockEm.findOneOrFail.mockRejectedValue(new Error('UserEntity not found'));

    await expect(adapter.delete('nobody')).rejects.toThrow('not found');
    expect(mockEm.removeAndFlush).not.toHaveBeenCalled();
  });
});
