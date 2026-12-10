/**
 * @fileoverview Tests for the login-attempt storage contract.
 * @description Checks the counter shape, the five operations and the stale-counter rule.
 *
 * @module tests/unit/src/lib/db/auth/loginAttemptAdapter.test
 * @version 2.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import {
  isStaleAttempt,
  type LoginAttemptAdapter,
  type StoredLoginAttempt,
} from '@/lib/db/auth/loginAttemptAdapter';
import { describe, expect, expectTypeOf, it, vi } from 'vitest';

/**
 * Current time of the stale checks.
 *
 * @type {string}
 */
const NOW = '2026-12-09T12:00:00.000Z';

/**
 * Start of the counting window at that time.
 *
 * @type {string}
 */
const WINDOW_START = '2026-12-09T11:45:00.000Z';

/**
 * Builds a counter with the given window start and lock.
 *
 * @param {string} windowStartedAt - Window start
 * @param {string | null} lockedUntil - Lock end
 * @returns {StoredLoginAttempt} The counter
 */
function counter(
  windowStartedAt: string,
  lockedUntil: string | null,
): StoredLoginAttempt {
  return { key: 'k', failures: 1, windowStartedAt, lockedUntil };
}

describe('StoredLoginAttempt', () => {
  it('holds the hashed key, the count, the window and the lock', () => {
    expectTypeOf<keyof StoredLoginAttempt>().toEqualTypeOf<
      'key' | 'failures' | 'windowStartedAt' | 'lockedUntil'
    >();
    expectTypeOf<StoredLoginAttempt['lockedUntil']>().toEqualTypeOf<
      string | null
    >();
  });
});

describe('LoginAttemptAdapter', () => {
  it('offers the five operations', async () => {
    const stored = counter(NOW, null);
    const adapter: LoginAttemptAdapter = {
      find: vi.fn().mockResolvedValue(null),
      recordFailure: vi.fn().mockResolvedValue(stored),
      lock: vi.fn().mockResolvedValue(undefined),
      delete: vi.fn().mockResolvedValue(undefined),
      deleteExpired: vi.fn().mockResolvedValue(undefined),
    };
    expect(Object.keys(adapter).sort()).toEqual([
      'delete',
      'deleteExpired',
      'find',
      'lock',
      'recordFailure',
    ]);
    await expect(adapter.recordFailure('k', 'a', 'b')).resolves.toBe(stored);
  });
});

describe('isStaleAttempt', () => {
  it('is stale once the window has ended and no lock is set', () => {
    expect(
      isStaleAttempt(
        counter('2026-12-09T11:00:00.000Z', null),
        NOW,
        WINDOW_START,
      ),
    ).toBe(true);
  });

  it('is stale once the window and the lock have both ended', () => {
    expect(
      isStaleAttempt(
        counter('2026-12-09T11:00:00.000Z', NOW),
        NOW,
        WINDOW_START,
      ),
    ).toBe(true);
  });

  it('is live while the lock runs', () => {
    expect(
      isStaleAttempt(
        counter('2026-12-09T11:00:00.000Z', '2026-12-09T12:00:00.001Z'),
        NOW,
        WINDOW_START,
      ),
    ).toBe(false);
  });

  it('is live while the window runs, including its first instant', () => {
    expect(isStaleAttempt(counter(WINDOW_START, null), NOW, WINDOW_START)).toBe(
      false,
    );
    expect(isStaleAttempt(counter(NOW, null), NOW, WINDOW_START)).toBe(false);
  });
});
