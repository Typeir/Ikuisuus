/**
 * @fileoverview Auth security suite, part one: password storage, secrets in logs, generic errors and timing.
 * @description Maps to OWASP ASVS V2.4 credential storage and V2.2 anti-enumeration controls.
 *
 * @module tests/integration/src/lib/db/auth/authSecurity.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { POST as usersRoute } from '@/app/api/auth/users/route';
import { logger } from '@/lib/logging/logger';
import { verify } from '@node-rs/argon2';
import { performance } from 'perf_hooks';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { bearerRequest } from './support/authRequests';
import type { MemoryAuthStores } from './support/memoryAuthStores';
import {
  bearerLogin,
  bearerToken,
  cookieLogin,
  installStores,
  loggedText,
  seedUser,
  TEST_PASSWORD,
  WRONG_PASSWORD,
} from './support/securityHarness';

vi.mock('@/lib/db/orm/orm', () => ({ getEM: vi.fn() }));

vi.mock('@node-rs/argon2', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@node-rs/argon2')>();
  return { ...actual, hash: vi.fn(actual.hash), verify: vi.fn(actual.verify) };
});

/**
 * Runs per timing sample, for each path.
 *
 * @type {number}
 */
const TIMING_RUNS = 25;

/**
 * Largest allowed gap between the two median login times, as a share of the larger.
 *
 * @type {number}
 */
const TIMING_TOLERANCE = 0.4;

/**
 * Password of the user the admin creates.
 *
 * @type {string}
 */
const NEW_PASSWORD = 'test-new-user-password';

/**
 * Stores of the current test.
 *
 * @type {MemoryAuthStores}
 */
let stores: MemoryAuthStores;

/**
 * Returns the median of some numbers.
 *
 * @param {number[]} values - Samples
 * @returns {number} The median
 */
function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Times one Bearer login.
 *
 * @param {string} username - Name to try
 * @param {string} ip - Client address
 * @returns {Promise<number>} Milliseconds taken
 */
async function timeLogin(username: string, ip: string): Promise<number> {
  const started = performance.now();
  const response = await bearerLogin(username, WRONG_PASSWORD, {
    'x-forwarded-for': ip,
  });
  const elapsed = performance.now() - started;
  expect(response.status).toBe(401);
  return elapsed;
}

beforeEach(async () => {
  vi.clearAllMocks();
  stores = installStores();
  await seedUser(stores, 'example-admin', 1);
  await seedUser(stores, 'example-user', 2);
});

describe('ASVS V2.4 password storage', () => {
  it('V2.4.1 stores a created password only as an Argon2id PHC string at or above the OWASP minimum', async () => {
    const admin = await bearerToken('example-admin');

    const response = await usersRoute(
      bearerRequest('/api/auth/users', admin, {
        method: 'POST',
        json: { username: 'example-new', password: NEW_PASSWORD },
      }),
    );

    expect(response.status).toBe(201);
    const stored = stores.users.get('example-new')?.passwordHash ?? '';
    const [, algorithm, version, params, salt] = stored.split('$');
    const cost = Object.fromEntries(
      params.split(',').map((pair) => pair.split('=')),
    );
    expect(algorithm).toBe('argon2id');
    expect(version).toBe('v=19');
    expect(Number(cost.m)).toBeGreaterThanOrEqual(19456);
    expect(Number(cost.t)).toBeGreaterThanOrEqual(2);
    expect(Number(cost.p)).toBeGreaterThanOrEqual(1);
    expect(Buffer.from(salt, 'base64').length).toBeGreaterThanOrEqual(16);
    expect(stored).not.toContain(NEW_PASSWORD);
  });

  it('V2.4.1 lets the created user log in with the stored hash', async () => {
    const admin = await bearerToken('example-admin');
    await usersRoute(
      bearerRequest('/api/auth/users', admin, {
        method: 'POST',
        json: { username: 'Example-New', password: NEW_PASSWORD },
      }),
    );

    expect((await bearerLogin('example-new', NEW_PASSWORD)).status).toBe(200);
  });

  it('V7.1.1 never writes a password or a hash to the logger', async () => {
    const admin = await bearerToken('example-admin');
    await usersRoute(
      bearerRequest('/api/auth/users', admin, {
        method: 'POST',
        json: { username: 'example-new', password: NEW_PASSWORD },
      }),
    );
    await bearerLogin('example-user', WRONG_PASSWORD);
    await bearerLogin('nobody', WRONG_PASSWORD);
    await cookieLogin('example-user');

    const logged = loggedText();
    expect(logged.length).toBeGreaterThan(2);
    for (const secret of [TEST_PASSWORD, WRONG_PASSWORD, NEW_PASSWORD]) {
      expect(logged).not.toContain(secret);
    }
    for (const user of stores.users.values()) {
      expect(logged).not.toContain(user.passwordHash);
      expect(logged).not.toContain(user.passwordHash.split('$')[5]);
    }
  });

  it('V7.1.2 logs a success at info and a lockout at warn with the address and no name, password, token or hash', async () => {
    const ip = '198.51.100.44';
    const success = await bearerLogin('example-user', TEST_PASSWORD, {
      'x-forwarded-for': ip,
    });
    const { token } = (await success.json()) as { token: string };
    for (let i = 0; i < 5; i++) {
      await bearerLogin('example-user', WRONG_PASSWORD, {
        'x-forwarded-for': ip,
      });
    }

    expect(logger.message).toHaveBeenCalledWith('Login succeeded', { ip });
    expect(logger.warning).toHaveBeenCalledWith('Login locked', { ip });
    const logged = JSON.stringify([
      vi
        .mocked(logger.message)
        .mock.calls.filter(([text]) => String(text).startsWith('Login')),
      vi.mocked(logger.warning).mock.calls,
    ]);
    const hash = stores.users.get('example-user')?.passwordHash ?? '';
    for (const secret of [
      'example-user',
      TEST_PASSWORD,
      WRONG_PASSWORD,
      token,
      hash,
    ]) {
      expect(logged).not.toContain(secret);
    }
  });

  it('V2.4.1 never returns a password or a hash in a response body', async () => {
    const admin = await bearerToken('example-admin');
    const responses = [
      await usersRoute(
        bearerRequest('/api/auth/users', admin, {
          method: 'POST',
          json: { username: 'example-new', password: NEW_PASSWORD },
        }),
      ),
      await bearerLogin('example-user', TEST_PASSWORD),
      await bearerLogin('example-user', WRONG_PASSWORD),
      await cookieLogin('example-user'),
    ];

    const text = (
      await Promise.all(responses.map((response) => response.text()))
    ).join('\n');
    for (const secret of [TEST_PASSWORD, WRONG_PASSWORD, NEW_PASSWORD]) {
      expect(text).not.toContain(secret);
    }
    expect(text).not.toContain('argon2');
  });
});

describe('ASVS V2.2 generic errors', () => {
  it('V2.2.1 answers an unknown user and a wrong password with the same status and bytes', async () => {
    const unknown = await bearerLogin('nobody', WRONG_PASSWORD);
    const wrong = await bearerLogin('example-user', WRONG_PASSWORD);

    expect(unknown.status).toBe(401);
    expect(wrong.status).toBe(401);
    expect(await unknown.text()).toBe(await wrong.text());
  });

  it('V2.2.1 answers the cookie login the same way for both refusals', async () => {
    const unknown = await cookieLogin('nobody-at-all', {}, WRONG_PASSWORD);
    const wrong = await cookieLogin('example-user', {}, WRONG_PASSWORD);

    expect([unknown.status, wrong.status]).toEqual([401, 401]);
    expect(await unknown.text()).toBe(await wrong.text());
  });

  it('V2.2.1 does not reveal in a lock whether the user exists', async () => {
    for (let i = 0; i < 5; i++) {
      await bearerLogin('nobody', WRONG_PASSWORD, {
        'x-forwarded-for': '192.0.2.1',
      });
      await bearerLogin('example-user', WRONG_PASSWORD, {
        'x-forwarded-for': '192.0.2.2',
      });
    }

    const unknown = await bearerLogin('nobody', TEST_PASSWORD, {
      'x-forwarded-for': '192.0.2.1',
    });
    const known = await bearerLogin('example-user', TEST_PASSWORD, {
      'x-forwarded-for': '192.0.2.2',
    });

    expect([unknown.status, known.status]).toEqual([429, 429]);
    expect(unknown.headers.get('retry-after')).toBe(
      known.headers.get('retry-after'),
    );
    expect(await unknown.text()).toBe(await known.text());
  });
});

describe('ASVS V2.2 enumeration by timing', () => {
  it('V2.2.1 runs exactly one Argon2 verification for an unknown user and for a wrong password', async () => {
    await bearerLogin('warm-up', WRONG_PASSWORD, {
      'x-forwarded-for': '192.0.2.99',
    });
    vi.mocked(verify).mockClear();

    await bearerLogin('nobody', WRONG_PASSWORD);
    expect(verify).toHaveBeenCalledTimes(1);

    await bearerLogin('example-user', WRONG_PASSWORD);
    expect(verify).toHaveBeenCalledTimes(2);
  });

  it(`V2.2.1 keeps the median unknown-user and wrong-password times within ${TIMING_TOLERANCE * 100}%`, async ({
    annotate,
    task,
  }) => {
    await timeLogin('warm-up', '192.0.2.200');
    const unknown: number[] = [];
    const wrong: number[] = [];
    for (let i = 0; i < TIMING_RUNS; i++) {
      unknown.push(await timeLogin('nobody', `198.51.100.${i}`));
      wrong.push(await timeLogin('example-user', `203.0.113.${i}`));
    }

    const [a, b] = [median(unknown), median(wrong)];
    const summary = `median unknown ${a.toFixed(1)} ms, wrong ${b.toFixed(1)} ms, gap ${((Math.abs(a - b) / Math.max(a, b)) * 100).toFixed(1)}%`;
    Object.assign(task.meta, { timing: summary });
    await annotate(summary);
    expect(Math.abs(a - b)).toBeLessThan(TIMING_TOLERANCE * Math.max(a, b));
  }, 60_000);
});
