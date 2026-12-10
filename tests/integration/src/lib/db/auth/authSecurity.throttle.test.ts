/**
 * @fileoverview Auth security suite, part two: rate limiting and lockout.
 * @description Maps to OWASP ASVS V2.2.1 anti-automation controls over the real Bearer login route.
 *
 * @module tests/integration/src/lib/db/auth/authSecurity.throttle.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { setAuthAdapters } from '@/lib/db/auth';
import {
  THROTTLE_LIMITS,
  THROTTLE_WINDOW_MS,
} from '@/lib/db/auth/loginThrottle';
import { verify } from '@node-rs/argon2';
import { createHash } from 'crypto';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MemoryAuthStores } from './support/memoryAuthStores';
import {
  bearerLogin,
  installStores,
  seedUser,
  TEST_PASSWORD,
  WRONG_PASSWORD,
} from './support/securityHarness';

vi.mock('@/lib/db/orm/orm', () => ({ getEM: vi.fn() }));

vi.mock('@node-rs/argon2', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@node-rs/argon2')>();
  return { ...actual, verify: vi.fn(actual.verify) };
});

/**
 * Start time of every test.
 *
 * @type {number}
 */
const T0 = Date.parse('2026-12-09T12:00:00.000Z');

/**
 * Address of the attacker in most tests.
 *
 * @type {string}
 */
const IP = '192.0.2.50';

/**
 * Generous timeout for tests that run dozens of Argon2 verifications.
 *
 * @type {number}
 */
const SLOW = 60_000;

/**
 * Stores of the current test.
 *
 * @type {MemoryAuthStores}
 */
let stores: MemoryAuthStores;

/**
 * Tries a login from an address.
 *
 * @param {string} username - Name as typed
 * @param {string} password - Password as typed
 * @param {string} ip - Client address
 * @returns {Promise<Response>} The response
 */
function attempt(
  username: string,
  password: string,
  ip = IP,
): Promise<Response> {
  return bearerLogin(username, password, { 'x-forwarded-for': ip });
}

/**
 * Fails a number of logins and checks each is a plain refusal.
 *
 * @param {number} count - Failures
 * @param {(i: number) => [string, string]} subject - Name and address of failure i
 * @returns {Promise<void>}
 */
async function failMany(
  count: number,
  subject: (i: number) => [string, string],
): Promise<void> {
  for (let i = 0; i < count; i++) {
    const [username, ip] = subject(i);
    expect((await attempt(username, WRONG_PASSWORD, ip)).status).toBe(401);
  }
}

/**
 * Moves the clock to some milliseconds after the start.
 *
 * @param {number} ms - Offset
 * @returns {void}
 */
function at(ms: number): void {
  vi.setSystemTime(T0 + ms);
}

/**
 * Returns a name with random case and surrounding whitespace.
 *
 * @param {string} name - Lower-case name
 * @returns {string} A variant that folds to the same name
 */
function scramble(name: string): string {
  const pad = (): string =>
    [' ', '\t', '\n', ''][Math.floor(Math.random() * 4)].repeat(
      Math.floor(Math.random() * 3),
    );
  const cased = [...name]
    .map((char) => (Math.random() < 0.5 ? char.toUpperCase() : char))
    .join('');
  return `${pad()}${cased}${pad()}`;
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  at(0);
  stores = installStores();
  await seedUser(stores, 'example-user');
});

afterEach(() => {
  vi.useRealTimers();
});

describe('ASVS V2.2.1 lockout of a user and address pair', () => {
  it('V2.2.1 locks the pair at its 5th failure for 15 minutes with 429 and Retry-After', async () => {
    await failMany(THROTTLE_LIMITS.pair, () => ['example-user', IP]);

    const locked = await attempt('example-user', WRONG_PASSWORD);

    expect(locked.status).toBe(429);
    expect(locked.headers.get('retry-after')).toBe(
      String(THROTTLE_WINDOW_MS / 1000),
    );
    expect(THROTTLE_WINDOW_MS).toBe(15 * 60 * 1000);
  });

  it('V2.2.1 refuses the correct password while locked and opens no session', async () => {
    await failMany(5, () => ['example-user', IP]);

    expect((await attempt('example-user', TEST_PASSWORD)).status).toBe(429);
    expect(stores.sessions.size).toBe(0);
  });

  it('V2.2.1 ends the lock exactly on time', async () => {
    await failMany(5, () => ['example-user', IP]);

    at(THROTTLE_WINDOW_MS - 1);
    const almost = await attempt('example-user', TEST_PASSWORD);
    at(THROTTLE_WINDOW_MS);
    const free = await attempt('example-user', TEST_PASSWORD);

    expect(almost.status).toBe(429);
    expect(almost.headers.get('retry-after')).toBe('1');
    expect(free.status).toBe(200);
  });

  it('V2.2.1 resets the count when the window passes', async () => {
    await failMany(4, () => ['example-user', IP]);
    at(THROTTLE_WINDOW_MS + 1);
    await failMany(4, () => ['example-user', IP]);

    expect((await attempt('example-user', TEST_PASSWORD)).status).toBe(200);
  });

  it('V2.2.1 clears the pair counter after a successful login', async () => {
    await failMany(4, () => ['example-user', IP]);
    expect((await attempt('example-user', TEST_PASSWORD)).status).toBe(200);
    await failMany(4, () => ['example-user', IP]);

    expect((await attempt('example-user', TEST_PASSWORD)).status).toBe(200);
  });

  it('V2.2.1 does not lock the same user from another address below the user limit', async () => {
    await failMany(5, () => ['example-user', IP]);

    expect((await attempt('example-user', TEST_PASSWORD, IP)).status).toBe(429);
    expect(
      (await attempt('example-user', TEST_PASSWORD, '198.51.100.20')).status,
    ).toBe(200);
  });
});

describe('ASVS V2.2.1 limits per address and per user', () => {
  it(
    'V2.2.1 locks an address at its 20th failure across rotating usernames',
    async () => {
      await failMany(THROTTLE_LIMITS.ip, (i) => [`example-ghost-${i}`, IP]);

      const locked = await attempt('example-user', TEST_PASSWORD);

      expect(locked.status).toBe(429);
      expect(locked.headers.get('retry-after')).toBe('900');
      expect(
        (await attempt('example-user', TEST_PASSWORD, '198.51.100.20')).status,
      ).toBe(200);
    },
    SLOW,
  );

  it(
    'V2.2.1 counts a successful login toward the address limit',
    async () => {
      await failMany(THROTTLE_LIMITS.ip - 1, (i) => [`example-ghost-${i}`, IP]);
      expect((await attempt('example-user', TEST_PASSWORD)).status).toBe(200);

      const refused = await attempt('example-user', TEST_PASSWORD);

      expect(refused.status).toBe(429);
      expect(refused.headers.get('retry-after')).toBe('900');
    },
    SLOW,
  );

  it(
    'V2.2.1 locks a user at its 50th failure across rotating addresses',
    async () => {
      await failMany(THROTTLE_LIMITS.user, (i) => [
        'example-user',
        `203.0.113.${i}`,
      ]);

      expect(
        (await attempt('example-user', TEST_PASSWORD, '198.51.100.2')).status,
      ).toBe(429);
      expect(
        (await attempt('example-other', WRONG_PASSWORD, '198.51.100.2')).status,
      ).toBe(401);
    },
    SLOW,
  );
});

describe('ASVS V2.2.1 parallel guessing', () => {
  it(
    'V2.2.1 lets 30 parallel wrong logins reach Argon2 at most 5 times',
    async () => {
      vi.mocked(verify).mockClear();

      const responses = await Promise.all(
        Array.from({ length: 30 }, () =>
          attempt('example-user', WRONG_PASSWORD),
        ),
      );

      const statuses = responses.map((response) => response.status);
      expect(vi.mocked(verify).mock.calls.length).toBeLessThanOrEqual(5);
      expect(statuses.filter((status) => status === 401)).toHaveLength(5);
      expect(statuses.filter((status) => status === 429)).toHaveLength(25);
    },
    SLOW,
  );

  it(
    'V2.2.1 holds the same bound on the filesystem backend',
    async () => {
      const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'ik-auth-race-'));
      vi.spyOn(process, 'cwd').mockReturnValue(dir);
      vi.resetModules();
      const { fsLoginAttemptAdapter } =
        await import('@/lib/db/auth/fsLoginAttemptAdapter');
      setAuthAdapters({ attempts: fsLoginAttemptAdapter });
      vi.mocked(verify).mockClear();

      try {
        const responses = await Promise.all(
          Array.from({ length: 30 }, () =>
            attempt('example-user', WRONG_PASSWORD),
          ),
        );

        expect(vi.mocked(verify).mock.calls.length).toBeLessThanOrEqual(5);
        expect(responses.filter((r) => r.status === 429)).toHaveLength(25);
        const pairs = await fsLoginAttemptAdapter.find(
          createHash('sha256')
            .update(`pair\nexample-user\n${IP}`)
            .digest('hex'),
        );
        expect(pairs?.failures).toBe(30);
      } finally {
        vi.restoreAllMocks();
        await fs.rm(dir, { recursive: true, force: true });
      }
    },
    SLOW,
  );
});

describe('ASVS V2.2.1 lockout bypass attempts', () => {
  it(
    'V2.2.1 counts every case and whitespace variant of a name as the same user',
    async () => {
      for (let round = 0; round < 8; round++) {
        const ip = `192.0.2.${100 + round}`;
        await failMany(5, () => [scramble('example-user'), ip]);
        expect(
          (await attempt(scramble('example-user'), TEST_PASSWORD, ip)).status,
        ).toBe(429);
      }
    },
    SLOW,
  );

  it('V2.2.1 counts every header format of one address as the same address', async () => {
    const formats: Array<Record<string, string | null>> = [
      { 'x-forwarded-for': IP },
      { 'x-forwarded-for': `10.0.0.1, ${IP}` },
      { 'x-forwarded-for': `  10.0.0.2 ,  ${IP}  ` },
      { 'x-forwarded-for': `198.51.100.9,10.0.0.3,${IP},` },
      { 'x-forwarded-for': null, 'x-real-ip': IP },
    ];
    for (const headers of formats) {
      expect(
        (await bearerLogin('example-user', WRONG_PASSWORD, headers)).status,
      ).toBe(401);
    }

    const locked = await bearerLogin('example-user', TEST_PASSWORD, {
      'cf-connecting-ip': IP,
      'x-forwarded-for': '10.9.9.9',
    });

    expect(locked.status).toBe(429);
  });

  it('V2.2.1 ignores a rotating client-written leftmost x-forwarded-for hop', async () => {
    for (let i = 0; i < THROTTLE_LIMITS.pair; i++) {
      const spoofed = { 'x-forwarded-for': `203.0.113.${i}, ${IP}` };
      expect(
        (await bearerLogin('example-user', WRONG_PASSWORD, spoofed)).status,
      ).toBe(401);
    }

    const locked = await bearerLogin('example-user', TEST_PASSWORD, {
      'x-forwarded-for': `203.0.113.99, ${IP}`,
    });

    expect(locked.status).toBe(429);
    expect(locked.headers.get('retry-after')).toBe('900');
  });

  it(
    'V2.2.1 holds the address limit against a rotating leftmost hop and rotating names',
    async () => {
      for (let i = 0; i < THROTTLE_LIMITS.ip; i++) {
        const spoofed = { 'x-forwarded-for': `203.0.113.${i}, ${IP}` };
        expect(
          (await bearerLogin(`example-ghost-${i}`, WRONG_PASSWORD, spoofed))
            .status,
        ).toBe(401);
      }

      const locked = await bearerLogin('example-user', TEST_PASSWORD, {
        'x-forwarded-for': `198.51.100.250, ${IP}`,
      });

      expect(locked.status).toBe(429);
    },
    SLOW,
  );
});
