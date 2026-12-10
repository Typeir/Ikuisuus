/**
 * @fileoverview Failed-login storage on the PostgreSQL backend.
 *
 * @module lib/db/auth/postgresLoginAttemptAdapter
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { LoginAttemptEntity } from '@/lib/db/orm/entities/LoginAttemptEntity';
import { getEM } from '@/lib/db/orm/orm';
import type {
  LoginAttemptAdapter,
  StoredLoginAttempt,
} from './loginAttemptAdapter';

/**
 * Row the counting statement returns.
 *
 * @property {string} key - Hashed throttle key
 * @property {number} failures - Failures inside the current window
 * @property {Date} window_started_at - Time the window opened
 * @property {Date | null} locked_until - Time a lock ends
 */
interface AttemptRow {
  key: string;
  failures: number;
  window_started_at: Date;
  locked_until: Date | null;
}

/**
 * Statement that adds one failure, or opens a new window, in one step.
 *
 * @type {string}
 */
export const RECORD_FAILURE_SQL = `
  INSERT INTO login_attempt AS a (key, failures, window_started_at, locked_until)
  VALUES (?, 1, ?, NULL)
  ON CONFLICT (key) DO UPDATE SET
    failures = CASE WHEN a.window_started_at < ? THEN 1 ELSE a.failures + 1 END,
    locked_until = CASE WHEN a.window_started_at < ? THEN NULL ELSE a.locked_until END,
    window_started_at = CASE WHEN a.window_started_at < ? THEN EXCLUDED.window_started_at ELSE a.window_started_at END
  RETURNING key, failures, window_started_at, locked_until`;

/**
 * Maps a raw counter row to a stored counter.
 *
 * @param {AttemptRow} row - Row to map
 * @returns {StoredLoginAttempt} The stored counter
 */
function rowToAttempt(row: AttemptRow): StoredLoginAttempt {
  return {
    key: row.key,
    failures: row.failures,
    windowStartedAt: new Date(row.window_started_at).toISOString(),
    lockedUntil: row.locked_until
      ? new Date(row.locked_until).toISOString()
      : null,
  };
}

/**
 * Failed-login adapter over the `login_attempt` table, which lets a database failure throw.
 *
 * @type {LoginAttemptAdapter}
 */
export const postgresLoginAttemptAdapter: LoginAttemptAdapter = {
  find: async (key) => {
    const em = await getEM();
    const row = await em.findOne(LoginAttemptEntity, { key });
    if (!row) return null;
    return rowToAttempt({
      key: row.key,
      failures: row.failures,
      window_started_at: row.windowStartedAt,
      locked_until: row.lockedUntil ?? null,
    });
  },

  recordFailure: async (key, now, windowStart) => {
    const em = await getEM();
    const rows = await em
      .getConnection()
      .execute<AttemptRow[]>(RECORD_FAILURE_SQL, [
        key,
        now,
        windowStart,
        windowStart,
        windowStart,
      ]);
    return rowToAttempt(rows[0]);
  },

  lock: async (key, until) => {
    const em = await getEM();
    await em.nativeUpdate(
      LoginAttemptEntity,
      { key },
      { lockedUntil: new Date(until) },
    );
  },

  delete: async (key) => {
    const em = await getEM();
    await em.nativeDelete(LoginAttemptEntity, { key });
  },

  deleteExpired: async (now, windowStart) => {
    const em = await getEM();
    await em.nativeDelete(LoginAttemptEntity, {
      windowStartedAt: { $lt: new Date(windowStart) },
      $or: [{ lockedUntil: null }, { lockedUntil: { $lte: new Date(now) } }],
    });
  },
};
