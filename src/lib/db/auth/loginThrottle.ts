/**
 * @fileoverview Rate limit and lockout of logins, counted before the password is checked.
 *
 * @module lib/db/auth/loginThrottle
 * @version 2.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { createHash } from 'crypto';
import type {
  LoginAttemptAdapter,
  StoredLoginAttempt,
} from './loginAttemptAdapter';

/**
 * Length of a counting window and of a lock, in milliseconds.
 *
 * @type {number}
 */
export const THROTTLE_WINDOW_MS = 15 * 60 * 1000;

/**
 * Attempts allowed per window for each kind of throttle key.
 *
 * @type {object}
 */
export const THROTTLE_LIMITS = {
  pair: 5,
  ip: 20,
  user: 50,
} as const;

/**
 * Who a login attempt comes from and whom it names.
 *
 * @property {string} username - Lower-case login name
 * @property {string} ip - Client address
 */
export interface ThrottleSubject {
  username: string;
  ip: string;
}

/**
 * One counted throttle key.
 *
 * @property {string} key - SHA-256 hex digest of the key
 * @property {number} limit - Attempts that lock the key
 * @property {StoredLoginAttempt} attempt - Counter after this attempt
 */
interface CountedKey {
  key: string;
  limit: number;
  attempt: StoredLoginAttempt;
}

/**
 * An attempt already counted against its three keys.
 *
 * @property {number} retryAfter - Seconds to wait, or 0 when the attempt may go ahead
 * @property {CountedKey[]} keys - The counted keys
 */
export interface Reservation {
  retryAfter: number;
  keys: CountedKey[];
}

/**
 * Builds the three hashed keys an attempt counts against.
 *
 * @param {ThrottleSubject} subject - Who attempts and whom they name
 * @returns {Array<{ key: string, limit: number }>} Hashed keys with their limits
 */
function keysOf(
  subject: ThrottleSubject,
): Array<{ key: string; limit: number }> {
  const parts: Array<[keyof typeof THROTTLE_LIMITS, string]> = [
    ['pair', `${subject.username}\n${subject.ip}`],
    ['ip', subject.ip],
    ['user', subject.username],
  ];
  return parts.map(([kind, value]) => ({
    key: createHash('sha256').update(`${kind}\n${value}`).digest('hex'),
    limit: THROTTLE_LIMITS[kind],
  }));
}

/**
 * Tells how long a counted key makes the attempt wait.
 *
 * @param {CountedKey} counted - Key after counting
 * @param {Date} now - Current time
 * @returns {number} Milliseconds to wait, zero or less when free
 */
function waitOf({ attempt, limit }: CountedKey, now: Date): number {
  if (attempt.lockedUntil) {
    return Date.parse(attempt.lockedUntil) - now.getTime();
  }
  if (attempt.failures <= limit) return 0;
  const windowEnd = Date.parse(attempt.windowStartedAt) + THROTTLE_WINDOW_MS;
  return Math.max(1, windowEnd - now.getTime());
}

/**
 * Counts an attempt against its three keys before any password check.
 *
 * @param {LoginAttemptAdapter} attempts - Login-attempt storage
 * @param {ThrottleSubject} subject - Who attempts and whom they name
 * @param {Date} now - Current time
 * @returns {Promise<Reservation>} The counted keys and how long to wait
 */
export async function reserveLoginAttempt(
  attempts: LoginAttemptAdapter,
  subject: ThrottleSubject,
  now: Date,
): Promise<Reservation> {
  const windowStart = new Date(now.getTime() - THROTTLE_WINDOW_MS);
  const keys = await Promise.all(
    keysOf(subject).map(async ({ key, limit }) => ({
      key,
      limit,
      attempt: await attempts.recordFailure(
        key,
        now.toISOString(),
        windowStart.toISOString(),
      ),
    })),
  );
  const wait = Math.max(0, ...keys.map((counted) => waitOf(counted, now)));
  return { retryAfter: Math.ceil(wait / 1000), keys };
}

/**
 * Locks every key of a failed attempt that reached its limit.
 *
 * @param {LoginAttemptAdapter} attempts - Login-attempt storage
 * @param {Reservation} reservation - The failed attempt
 * @param {Date} now - Current time
 * @returns {Promise<boolean>} True when a key was locked
 */
export async function lockExhaustedKeys(
  attempts: LoginAttemptAdapter,
  reservation: Reservation,
  now: Date,
): Promise<boolean> {
  const until = new Date(now.getTime() + THROTTLE_WINDOW_MS).toISOString();
  const exhausted = reservation.keys.filter(
    ({ attempt, limit }) => attempt.failures >= limit,
  );
  await Promise.all(exhausted.map(({ key }) => attempts.lock(key, until)));
  return exhausted.length > 0;
}

/**
 * Forgets the attempts of one user from one address after a good login.
 *
 * @param {LoginAttemptAdapter} attempts - Login-attempt storage
 * @param {Reservation} reservation - The successful attempt
 * @returns {Promise<void>}
 */
export async function clearLoginFailures(
  attempts: LoginAttemptAdapter,
  reservation: Reservation,
): Promise<void> {
  await attempts.delete(reservation.keys[0].key);
}

/**
 * Drops every counter whose window and lock have ended.
 *
 * @param {LoginAttemptAdapter} attempts - Login-attempt storage
 * @param {Date} now - Current time
 * @returns {Promise<void>}
 */
export async function purgeLoginAttempts(
  attempts: LoginAttemptAdapter,
  now: Date,
): Promise<void> {
  const windowStart = new Date(now.getTime() - THROTTLE_WINDOW_MS);
  await attempts.deleteExpired(now.toISOString(), windowStart.toISOString());
}
