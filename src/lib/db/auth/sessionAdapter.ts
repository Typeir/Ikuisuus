/**
 * @fileoverview Contract of the session storage backends.
 *
 * @module lib/db/auth/sessionAdapter
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

/**
 * One session as a backend holds it.
 *
 * @property {string} id - SHA-256 hex digest of the session token
 * @property {string} username - Lower-case login name of the owner
 * @property {string} createdAt - ISO-8601 time of the login
 * @property {string} lastSeenAt - ISO-8601 time of the last use
 * @property {string} expiresAt - ISO-8601 time the session ends at the latest
 */
export interface StoredSession {
  id: string;
  username: string;
  createdAt: string;
  lastSeenAt: string;
  expiresAt: string;
}

/**
 * Persistence of sessions.
 *
 * @property {(session: StoredSession) => Promise<void>} create - Stores a new session
 * @property {(id: string) => Promise<StoredSession | null>} find - Finds a session by token digest
 * @property {(id: string, lastSeenAt: string) => Promise<void>} touch - Records a use
 * @property {(id: string) => Promise<void>} delete - Removes a session, silently when absent
 * @property {(username: string) => Promise<void>} deleteForUser - Removes every session of a user
 * @property {(now: string) => Promise<void>} deleteExpired - Removes every session past its end
 */
export interface SessionAdapter {
  create: (session: StoredSession) => Promise<void>;
  find: (id: string) => Promise<StoredSession | null>;
  touch: (id: string, lastSeenAt: string) => Promise<void>;
  delete: (id: string) => Promise<void>;
  deleteForUser: (username: string) => Promise<void>;
  deleteExpired: (now: string) => Promise<void>;
}
