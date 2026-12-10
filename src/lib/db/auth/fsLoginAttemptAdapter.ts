/**
 * @fileoverview Failed-login storage on the filesystem backend.
 *
 * @module lib/db/auth/fsLoginAttemptAdapter
 * @version 2.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { createFsJsonStore } from './fsJsonStore';
import {
  isStaleAttempt,
  type LoginAttemptAdapter,
  type StoredLoginAttempt,
} from './loginAttemptAdapter';

/**
 * File of counters inside the runtime directory.
 *
 * @type {ReturnType<typeof createFsJsonStore<StoredLoginAttempt>>}
 */
const store = createFsJsonStore<StoredLoginAttempt>('login-attempts.json');

/**
 * Returns the rows with one counter replaced or added.
 *
 * @param {StoredLoginAttempt[]} rows - Stored counters
 * @param {StoredLoginAttempt} attempt - Counter to store
 * @returns {StoredLoginAttempt[]} The new rows
 */
function replaced(
  rows: StoredLoginAttempt[],
  attempt: StoredLoginAttempt,
): StoredLoginAttempt[] {
  return [...rows.filter((stored) => stored.key !== attempt.key), attempt];
}

/**
 * Failed-login adapter over `.meta/runtime/login-attempts.json`.
 *
 * @type {LoginAttemptAdapter}
 */
export const fsLoginAttemptAdapter: LoginAttemptAdapter = {
  find: async (key) => {
    const attempts = await store.read();
    return attempts.find((attempt) => attempt.key === key) ?? null;
  },

  recordFailure: (key, now, windowStart) =>
    store.update((rows) => {
      const stored = rows.find((attempt) => attempt.key === key);
      const next: StoredLoginAttempt =
        stored && stored.windowStartedAt >= windowStart
          ? { ...stored, failures: stored.failures + 1 }
          : { key, failures: 1, windowStartedAt: now, lockedUntil: null };
      return { rows: replaced(rows, next), result: next };
    }),

  lock: (key, until) =>
    store.update((rows) => {
      const stored = rows.find((attempt) => attempt.key === key);
      const next = stored
        ? replaced(rows, { ...stored, lockedUntil: until })
        : rows;
      return { rows: next, result: undefined };
    }),

  delete: (key) =>
    store.update((rows) => ({
      rows: rows.filter((attempt) => attempt.key !== key),
      result: undefined,
    })),

  deleteExpired: (now, windowStart) =>
    store.update((rows) => ({
      rows: rows.filter(
        (attempt) => !isStaleAttempt(attempt, now, windowStart),
      ),
      result: undefined,
    })),
};
