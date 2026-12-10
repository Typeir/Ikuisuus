/**
 * @fileoverview Issues, checks and revokes server-side sessions.
 *
 * @module lib/db/auth/sessionService
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { createHash, randomBytes } from 'crypto';
import type { SessionAdapter, StoredSession } from './sessionAdapter';

/**
 * Longest life of a session, in milliseconds.
 *
 * @type {number}
 */
export const SESSION_ABSOLUTE_MS = 8 * 60 * 60 * 1000;

/**
 * Longest gap between two uses of a session, in milliseconds.
 *
 * @type {number}
 */
export const SESSION_IDLE_MS = 30 * 60 * 1000;

/**
 * Shortest gap between two recorded uses, in milliseconds.
 *
 * @type {number}
 */
export const SESSION_TOUCH_MS = 60 * 1000;

/**
 * Random bytes in a session token.
 *
 * @type {number}
 */
const TOKEN_BYTES = 32;

/**
 * A new session and the only copy of its token.
 *
 * @property {string} token - Opaque token for the client
 * @property {StoredSession} session - The stored record
 */
export interface IssuedSession {
  token: string;
  session: StoredSession;
}

/**
 * Derives the storage key of a session token.
 *
 * @param {string} token - Session token
 * @returns {string} SHA-256 hex digest
 */
export function sessionIdOf(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/**
 * Creates a session for a user.
 *
 * @param {SessionAdapter} sessions - Session storage
 * @param {string} username - Lower-case login name
 * @param {Date} now - Current time
 * @returns {Promise<IssuedSession>} The token and the stored record
 */
export async function issueSession(
  sessions: SessionAdapter,
  username: string,
  now: Date,
): Promise<IssuedSession> {
  const token = randomBytes(TOKEN_BYTES).toString('base64url');
  const session: StoredSession = {
    id: sessionIdOf(token),
    username,
    createdAt: now.toISOString(),
    lastSeenAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + SESSION_ABSOLUTE_MS).toISOString(),
  };
  await sessions.create(session);
  return { token, session };
}

/**
 * Finds the live session of a token and records the use.
 *
 * @param {SessionAdapter} sessions - Session storage
 * @param {string} token - Session token
 * @param {Date} now - Current time
 * @returns {Promise<StoredSession | null>} The session, or null when unknown, expired or idle too long
 */
export async function readSession(
  sessions: SessionAdapter,
  token: string,
  now: Date,
): Promise<StoredSession | null> {
  const session = await sessions.find(sessionIdOf(token));
  if (!session) return null;

  const idleFor = now.getTime() - new Date(session.lastSeenAt).getTime();
  const expired = new Date(session.expiresAt).getTime() <= now.getTime();
  if (expired || idleFor > SESSION_IDLE_MS) {
    await sessions.delete(session.id);
    return null;
  }

  if (idleFor < SESSION_TOUCH_MS) return session;
  await sessions.touch(session.id, now.toISOString());
  return { ...session, lastSeenAt: now.toISOString() };
}

/**
 * Ends the session of a token.
 *
 * @param {SessionAdapter} sessions - Session storage
 * @param {string} token - Session token
 * @returns {Promise<void>}
 */
export async function revokeSession(
  sessions: SessionAdapter,
  token: string,
): Promise<void> {
  await sessions.delete(sessionIdOf(token));
}
