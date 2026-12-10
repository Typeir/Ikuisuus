/**
 * @fileoverview Contract of the failed-login storage backends.
 *
 * @module lib/db/auth/loginAttemptAdapter
 * @version 2.0.0
 * @author Typeir
 * @since 2026-12-09
 */

/**
 * Login attempts counted against one throttle key.
 *
 * @property {string} key - SHA-256 hex digest of the throttle key
 * @property {number} failures - Attempts inside the current window
 * @property {string} windowStartedAt - ISO-8601 time the window opened
 * @property {string | null} lockedUntil - ISO-8601 time a lock ends, or null when unlocked
 */
export interface StoredLoginAttempt {
  key: string;
  failures: number;
  windowStartedAt: string;
  lockedUntil: string | null;
}

/**
 * Persistence of login-attempt counters.
 *
 * @property {(key: string) => Promise<StoredLoginAttempt | null>} find - Finds a counter
 * @property {(key: string, now: string, windowStart: string) => Promise<StoredLoginAttempt>} recordFailure - Adds one attempt atomically and restarts a stale window
 * @property {(key: string, until: string) => Promise<void>} lock - Locks a counter until a time
 * @property {(key: string) => Promise<void>} delete - Removes a counter, silently when absent
 * @property {(now: string, windowStart: string) => Promise<void>} deleteExpired - Removes counters whose window and lock have ended
 */
export interface LoginAttemptAdapter {
  find: (key: string) => Promise<StoredLoginAttempt | null>;
  recordFailure: (
    key: string,
    now: string,
    windowStart: string,
  ) => Promise<StoredLoginAttempt>;
  lock: (key: string, until: string) => Promise<void>;
  delete: (key: string) => Promise<void>;
  deleteExpired: (now: string, windowStart: string) => Promise<void>;
}

/**
 * Tells whether a counter's window and lock have both ended.
 *
 * @param {StoredLoginAttempt} attempt - Counter to test
 * @param {string} now - ISO-8601 current time
 * @param {string} windowStart - ISO-8601 start of the live window
 * @returns {boolean} True when the counter can be dropped
 */
export function isStaleAttempt(
  attempt: StoredLoginAttempt,
  now: string,
  windowStart: string,
): boolean {
  const lockEnded = attempt.lockedUntil === null || attempt.lockedUntil <= now;
  return attempt.windowStartedAt < windowStart && lockEnded;
}
