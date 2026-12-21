/**
 * @fileoverview User storage on the PostgreSQL backend.
 *
 * @module lib/db/auth/postgresUserAdapter
 * @version 5.0.0
 * @author Typeir
 * @since 2026-03-08
 */

import { UserEntity } from '@/lib/db/orm/entities/UserEntity';
import { getEM } from '@/lib/db/orm/orm';
import { UniqueConstraintViolationException } from '@mikro-orm/core';
import type { StoredUser } from './schemas';
import {
  DuplicateUserError,
  normalizeUsername,
  type UserAdapter,
} from './userAdapter';

/**
 * Maps a row of the `user` table to a stored user.
 *
 * @param {UserEntity} row - Row to map
 * @returns {StoredUser} The stored user
 */
function rowToUser(row: UserEntity): StoredUser {
  return {
    username: row.user,
    passwordHash: row.passwordHash,
    role: row.role,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/**
 * User adapter over the `user` table, which lets a database failure throw.
 *
 * @type {UserAdapter}
 */
export const postgresUserAdapter: UserAdapter = {
  findByUsername: async (username) => {
    const em = await getEM();
    const row = await em.findOne(UserEntity, {
      user: normalizeUsername(username),
    });
    return row ? rowToUser(row) : null;
  },

  create: async (user) => {
    const em = await getEM();
    em.create(UserEntity, {
      user: normalizeUsername(user.username),
      passwordHash: user.passwordHash,
      role: user.role,
      createdAt: new Date(user.createdAt),
      updatedAt: new Date(user.updatedAt),
    });
    try {
      await em.flush();
    } catch (error) {
      if (error instanceof UniqueConstraintViolationException) {
        throw new DuplicateUserError(user.username);
      }
      throw error;
    }
  },

  update: async (username, changes) => {
    const em = await getEM();
    const row = await em.findOneOrFail(UserEntity, {
      user: normalizeUsername(username),
    });
    if (changes.passwordHash !== undefined)
      row.passwordHash = changes.passwordHash;
    if (changes.role !== undefined) row.role = changes.role;
    row.updatedAt = new Date();
    await em.flush();
  },

  listAll: async () => {
    const em = await getEM();
    const rows = await em.find(
      UserEntity,
      {},
      { orderBy: { createdAt: 'asc' } },
    );
    return rows.map(rowToUser);
  },

  delete: async (username) => {
    const em = await getEM();
    const row = await em.findOneOrFail(UserEntity, {
      user: normalizeUsername(username),
    });
    await em.removeAndFlush(row);
  },
};
