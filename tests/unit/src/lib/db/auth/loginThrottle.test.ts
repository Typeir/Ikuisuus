/**
 * @fileoverview Tests for the login rate limit and lockout.
 * @description Runs the throttle against an in-memory login-attempt store.
 *
 * @module tests/unit/src/lib/db/auth/loginThrottle.test
 * @version 2.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import {
  clearLoginFailures,
  lockExhaustedKeys,
  purgeLoginAttempts,
  reserveLoginAttempt,
  THROTTLE_LIMITS,
  THROTTLE_WINDOW_MS,
  type Reservation,
  type ThrottleSubject,
} from '@/lib/db/auth/loginThrottle';
import {
  createMemoryAuthStores,
  type MemoryAuthStores,
} from '@tests/integration/src/lib/db/auth/support/memoryAuthStores';
import { createHash } from 'crypto';
import { beforeEach, describe, expect, it } from 'vitest';

/**
 * Login time of every test.
 *
 * @type {Date}
 */
const NOW = new Date('2026-12-09T12:00:00.000Z');

/**
 * Attempt subject of every test.
 *
 * @type {ThrottleSubject}
 */
const SUBJECT: ThrottleSubject = { username: 'example-a', ip: '192.0.2.1' };

/**
 * Hashes a throttle key the way the throttle does.
 *
 * @param {string} kind - Key kind
 * @param {string} value - Key value
 * @returns {string} SHA-256 hex digest
 */
function keyOf(kind: string, value: string): string {
  return createHash('sha256').update(`${kind}\n${value}`).digest('hex');
}

/**
 * The pair, IP and user keys of the subject.
 *
 * @type {string[]}
 */
const [PAIR, IP, USER] = [
  keyOf('pair', `${SUBJECT.username}\n${SUBJECT.ip}`),
  keyOf('ip', SUBJECT.ip),
  keyOf('user', SUBJECT.username),
];

/**
 * Stores of the current test.
 *
 * @type {MemoryAuthStores}
 */
let stores: MemoryAuthStores;

/**
 * Reserves and fails attempts the way a wrong login does.
 *
 * @param {number} count - Attempts to fail
 * @param {ThrottleSubject} [subject] - Who fails
 * @param {Date} [now] - Time of the attempts
 * @returns {Promise<Reservation>} The last reservation
 */
async function fail(
  count: number,
  subject = SUBJECT,
  now = NOW,
): Promise<Reservation> {
  let last: Reservation = { retryAfter: 0, keys: [] };
  for (let i = 0; i < count; i++) {
    last = await reserveLoginAttempt(stores.adapters.attempts, subject, now);
    if (last.retryAfter === 0) {
      await lockExhaustedKeys(stores.adapters.attempts, last, now);
    }
  }
  return last;
}

/**
 * Builds an ISO time a number of milliseconds after the test time.
 *
 * @param {number} ms - Offset in milliseconds
 * @returns {string} ISO-8601 time
 */
function after(ms: number): string {
  return new Date(NOW.getTime() + ms).toISOString();
}

beforeEach(() => {
  stores = createMemoryAuthStores();
});

describe('constants', () => {
  it('uses a 15-minute window and lock', () => {
    expect(THROTTLE_WINDOW_MS).toBe(900_000);
  });

  it('limits pairs to 5, addresses to 20 and users to 50', () => {
    expect(THROTTLE_LIMITS).toEqual({ pair: 5, ip: 20, user: 50 });
  });
});

describe('reserveLoginAttempt', () => {
  it('counts the attempt against the hashed pair, address and user keys', async () => {
    const reservation = await reserveLoginAttempt(
      stores.adapters.attempts,
      SUBJECT,
      NOW,
    );

    expect(reservation.retryAfter).toBe(0);
    expect(reservation.keys.map(({ key }) => key)).toEqual([PAIR, IP, USER]);
    expect(reservation.keys.map(({ limit }) => limit)).toEqual([5, 20, 50]);
    for (const attempt of stores.attempts.values()) {
      expect(attempt.failures).toBe(1);
    }
  });

  it('never stores the name or the address in clear', async () => {
    await fail(1);

    const dump = JSON.stringify([...stores.attempts.entries()]);
    expect(dump).not.toContain(SUBJECT.username);
    expect(dump).not.toContain(SUBJECT.ip);
  });

  it('lets attempts through up to the limit without a lock', async () => {
    stores.attempts.set(PAIR, {
      key: PAIR,
      failures: 4,
      windowStartedAt: NOW.toISOString(),
      lockedUntil: null,
    });

    const reservation = await reserveLoginAttempt(
      stores.adapters.attempts,
      SUBJECT,
      NOW,
    );

    expect(reservation.retryAfter).toBe(0);
    expect(reservation.keys[0].attempt.failures).toBe(5);
  });

  it('tells the whole lock length right after locking', async () => {
    await fail(5);

    const reservation = await fail(1);

    expect(reservation.retryAfter).toBe(THROTTLE_WINDOW_MS / 1000);
  });

  it('rounds a part second up', async () => {
    await fail(5);

    const reservation = await fail(
      1,
      SUBJECT,
      new Date(NOW.getTime() + THROTTLE_WINDOW_MS - 1),
    );

    expect(reservation.retryAfter).toBe(1);
  });

  it('allows one attempt once the lock has ended', async () => {
    await fail(5);

    const reservation = await reserveLoginAttempt(
      stores.adapters.attempts,
      SUBJECT,
      new Date(NOW.getTime() + THROTTLE_WINDOW_MS),
    );

    expect(reservation.retryAfter).toBe(0);
  });

  it('takes the longest of the three locks', async () => {
    stores.attempts.set(IP, {
      key: IP,
      failures: 20,
      windowStartedAt: NOW.toISOString(),
      lockedUntil: after(90_000),
    });
    stores.attempts.set(USER, {
      key: USER,
      failures: 50,
      windowStartedAt: NOW.toISOString(),
      lockedUntil: after(30_000),
    });

    const reservation = await reserveLoginAttempt(
      stores.adapters.attempts,
      SUBJECT,
      NOW,
    );

    expect(reservation.retryAfter).toBe(90);
  });

  it('refuses a count over its limit with no lock until the window ends', async () => {
    stores.attempts.set(IP, {
      key: IP,
      failures: 20,
      windowStartedAt: new Date(NOW.getTime() - 600_000).toISOString(),
      lockedUntil: null,
    });

    const reservation = await reserveLoginAttempt(
      stores.adapters.attempts,
      SUBJECT,
      NOW,
    );

    expect(reservation.retryAfter).toBe(300);
  });

  it('refuses for at least one second at the very end of the window', async () => {
    stores.attempts.set(IP, {
      key: IP,
      failures: 20,
      windowStartedAt: new Date(
        NOW.getTime() - THROTTLE_WINDOW_MS,
      ).toISOString(),
      lockedUntil: null,
    });

    const reservation = await reserveLoginAttempt(
      stores.adapters.attempts,
      SUBJECT,
      NOW,
    );

    expect(reservation.retryAfter).toBe(1);
  });
});

describe('lockExhaustedKeys', () => {
  it('locks the pair at its fifth failure for one window', async () => {
    await fail(4);
    expect(stores.attempts.get(PAIR)?.lockedUntil).toBeNull();

    await fail(1);

    expect(stores.attempts.get(PAIR)?.lockedUntil).toBe(
      after(THROTTLE_WINDOW_MS),
    );
    expect(stores.attempts.get(IP)?.lockedUntil).toBeNull();
  });

  it('reports whether a key was locked', async () => {
    const first = await reserveLoginAttempt(
      stores.adapters.attempts,
      SUBJECT,
      NOW,
    );
    await expect(
      lockExhaustedKeys(stores.adapters.attempts, first, NOW),
    ).resolves.toBe(false);

    await fail(3);
    const fifth = await reserveLoginAttempt(
      stores.adapters.attempts,
      SUBJECT,
      NOW,
    );
    await expect(
      lockExhaustedKeys(stores.adapters.attempts, fifth, NOW),
    ).resolves.toBe(true);
  });

  it('locks an address at its twentieth failure across names', async () => {
    for (let i = 0; i < 19; i++) {
      await fail(1, { username: `example-${i}`, ip: SUBJECT.ip });
    }
    expect(stores.attempts.get(IP)?.lockedUntil).toBeNull();

    await fail(1, { username: 'example-last', ip: SUBJECT.ip });

    expect(stores.attempts.get(IP)?.lockedUntil).not.toBeNull();
  });

  it('locks a user at the fiftieth failure across addresses', async () => {
    for (let i = 0; i < 49; i++) {
      await fail(1, { username: SUBJECT.username, ip: `192.0.2.${i + 10}` });
    }
    expect(stores.attempts.get(USER)?.lockedUntil).toBeNull();

    await fail(1, { username: SUBJECT.username, ip: '198.51.100.1' });

    expect(stores.attempts.get(USER)?.lockedUntil).not.toBeNull();
  });
});

describe('clearLoginFailures', () => {
  it('forgets the pair and keeps the address and user counters', async () => {
    await fail(2);
    const reservation = await reserveLoginAttempt(
      stores.adapters.attempts,
      SUBJECT,
      NOW,
    );

    await clearLoginFailures(stores.adapters.attempts, reservation);

    expect(stores.attempts.has(PAIR)).toBe(false);
    expect(stores.attempts.get(IP)?.failures).toBe(3);
    expect(stores.attempts.get(USER)?.failures).toBe(3);
  });
});

describe('purgeLoginAttempts', () => {
  it('drops counters whose window and lock have both ended', async () => {
    stores.attempts.set(PAIR, {
      key: PAIR,
      failures: 5,
      windowStartedAt: after(-THROTTLE_WINDOW_MS - 1),
      lockedUntil: after(-1),
    });
    stores.attempts.set(IP, {
      key: IP,
      failures: 20,
      windowStartedAt: after(-THROTTLE_WINDOW_MS - 1),
      lockedUntil: after(60_000),
    });
    stores.attempts.set(USER, {
      key: USER,
      failures: 1,
      windowStartedAt: after(-60_000),
      lockedUntil: null,
    });

    await purgeLoginAttempts(stores.adapters.attempts, NOW);

    expect([...stores.attempts.keys()].sort()).toEqual([IP, USER].sort());
    expect(stores.adapters.attempts.deleteExpired).toHaveBeenCalledWith(
      NOW.toISOString(),
      after(-THROTTLE_WINDOW_MS),
    );
  });
});
