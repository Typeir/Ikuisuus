/**
 * @fileoverview Session storage on the filesystem backend.
 *
 * @module lib/db/auth/fsSessionAdapter
 * @version 2.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { createFsJsonStore } from './fsJsonStore';
import type { SessionAdapter, StoredSession } from './sessionAdapter';

/**
 * File of sessions inside the runtime directory.
 *
 * @type {ReturnType<typeof createFsJsonStore<StoredSession>>}
 */
const store = createFsJsonStore<StoredSession>('sessions.json');

/**
 * Rewrites the file with the sessions a predicate keeps, in one serialised step.
 *
 * @param {(session: StoredSession) => boolean} keep - Tells whether a session stays
 * @returns {Promise<void>}
 */
function retain(keep: (session: StoredSession) => boolean): Promise<void> {
  return store.update((sessions) => ({
    rows: sessions.filter(keep),
    result: undefined,
  }));
}

/**
 * Session adapter over `.meta/runtime/sessions.json`.
 *
 * @type {SessionAdapter}
 */
export const fsSessionAdapter: SessionAdapter = {
  create: (session) =>
    store.update((sessions) => ({
      rows: [...sessions, session],
      result: undefined,
    })),

  find: async (id) => {
    const sessions = await store.read();
    return sessions.find((session) => session.id === id) ?? null;
  },

  touch: (id, lastSeenAt) =>
    store.update((sessions) => ({
      rows: sessions.map((session) =>
        session.id === id ? { ...session, lastSeenAt } : session,
      ),
      result: undefined,
    })),

  delete: (id) => retain((session) => session.id !== id),

  deleteForUser: (username) =>
    retain((session) => session.username !== username),

  deleteExpired: (now) => retain((session) => session.expiresAt > now),
};
