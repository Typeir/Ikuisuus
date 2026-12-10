/**
 * @fileoverview Session storage on the PostgreSQL backend.
 *
 * @module lib/db/auth/postgresSessionAdapter
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { SessionEntity } from '@/lib/db/orm/entities/SessionEntity';
import { getEM } from '@/lib/db/orm/orm';
import type { SessionAdapter, StoredSession } from './sessionAdapter';

/**
 * Maps a row of the `session` table to a stored session.
 *
 * @param {SessionEntity} row - Row to map
 * @returns {StoredSession} The stored session
 */
function rowToSession(row: SessionEntity): StoredSession {
  return {
    id: row.id,
    username: row.user,
    createdAt: row.createdAt.toISOString(),
    lastSeenAt: row.lastSeenAt.toISOString(),
    expiresAt: row.expiresAt.toISOString(),
  };
}

/**
 * Session adapter over the `session` table, which lets a database failure throw.
 *
 * @type {SessionAdapter}
 */
export const postgresSessionAdapter: SessionAdapter = {
  create: async (session) => {
    const em = await getEM();
    em.create(SessionEntity, {
      id: session.id,
      user: session.username,
      createdAt: new Date(session.createdAt),
      lastSeenAt: new Date(session.lastSeenAt),
      expiresAt: new Date(session.expiresAt),
    });
    await em.flush();
  },

  find: async (id) => {
    const em = await getEM();
    const row = await em.findOne(SessionEntity, { id });
    return row ? rowToSession(row) : null;
  },

  touch: async (id, lastSeenAt) => {
    const em = await getEM();
    await em.nativeUpdate(
      SessionEntity,
      { id },
      { lastSeenAt: new Date(lastSeenAt) },
    );
  },

  delete: async (id) => {
    const em = await getEM();
    await em.nativeDelete(SessionEntity, { id });
  },

  deleteForUser: async (username) => {
    const em = await getEM();
    await em.nativeDelete(SessionEntity, { user: username });
  },

  deleteExpired: async (now) => {
    const em = await getEM();
    await em.nativeDelete(SessionEntity, {
      expiresAt: { $lte: new Date(now) },
    });
  },
};
