/**
 * @fileoverview Records server response times of the labs pages, the login round trip and the Argon2id cost.
 *
 * @module tests/e2e/labs/bench.spec
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { randomBytes } from 'crypto';
import { mkdirSync, writeFileSync } from 'fs';
import path from 'path';
import { performance } from 'perf_hooks';
import {
  hashPassword,
  verifyPassword,
} from '../../../src/lib/db/auth/passwordHasher';
import { expect, test } from './support/fixtures';
import {
  ADDRESS_HEADER,
  ADMIN_STATE,
  CSRF_COOKIE,
  LABS_BASE_URL,
  randomAddress,
  sessionHeader,
  sessionToken,
  testUser,
} from './support/labsEnv';
import { labRoutes } from './support/labsRoutes';
import { SESSION_ROUTE } from './support/loginFlow';

/**
 * Timed samples per measured target.
 *
 * @type {number}
 */
const SAMPLES = 5;

/**
 * Login round trips timed; each costs one attempt against the throttle.
 *
 * @type {number}
 */
const LOGIN_SAMPLES = 3;

/**
 * File the results go to, in a git-ignored folder.
 *
 * @type {string}
 */
const OUT_FILE = path.resolve(process.cwd(), '.ignore/tasks/labs-bench.json');

/**
 * Median and 95th percentile of a sample, in milliseconds.
 *
 * @interface Stats
 * @property {number} median - Median
 * @property {number} p95 - 95th percentile, nearest rank
 */
interface Stats {
  median: number;
  p95: number;
}

/**
 * Reduces timings to their median and 95th percentile.
 *
 * @param {number[]} values - Timings in milliseconds
 * @returns {Stats} Rounded to 0.1 ms
 */
function stats(values: number[]): Stats {
  const sorted = [...values].sort((a, b) => a - b);
  const at = (q: number): number =>
    sorted[Math.min(sorted.length - 1, Math.ceil(q * sorted.length) - 1)];
  const round = (n: number): number => Math.round(n * 10) / 10;
  const mid = Math.floor(sorted.length / 2);
  const median =
    sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  return { median: round(median), p95: round(at(0.95)) };
}

/**
 * Times one GET until the headers arrive and until the body ends.
 *
 * @param {string} url - Path on the server
 * @param {Record<string, string>} headers - Request headers
 * @returns {Promise<{ ttfb: number; total: number; status: number }>} Timings in milliseconds and the status
 */
async function timeGet(
  url: string,
  headers: Record<string, string>,
): Promise<{ ttfb: number; total: number; status: number }> {
  const start = performance.now();
  const response = await fetch(`${LABS_BASE_URL}${url}`, {
    headers,
    redirect: 'manual',
  });
  const ttfb = performance.now() - start;
  await response.arrayBuffer();
  return { ttfb, total: performance.now() - start, status: response.status };
}

/**
 * Warms a page once, then times it.
 *
 * @param {string} url - Path on the server
 * @param {Record<string, string>} headers - Request headers
 * @returns {Promise<{ ttfb: Stats; total: Stats }>} Stats of the warm samples
 */
async function benchPage(
  url: string,
  headers: Record<string, string>,
): Promise<{ ttfb: Stats; total: Stats }> {
  expect((await timeGet(url, headers)).status, url).toBe(200);
  const runs = [];
  for (let i = 0; i < SAMPLES; i++) runs.push(await timeGet(url, headers));
  return {
    ttfb: stats(runs.map((r) => r.ttfb)),
    total: stats(runs.map((r) => r.total)),
  };
}

/**
 * Times one browser-style login, CSRF token fetch included, from a fresh address.
 *
 * @returns {Promise<number>} Milliseconds
 */
async function timeLogin(): Promise<number> {
  const address = randomAddress();
  const start = performance.now();
  const issued = await fetch(`${LABS_BASE_URL}/api/auth/csrf`, {
    headers: { [ADDRESS_HEADER]: address },
  });
  const { token } = (await issued.json()) as { token: string };
  const response = await fetch(`${LABS_BASE_URL}${SESSION_ROUTE}`, {
    method: 'POST',
    headers: {
      origin: LABS_BASE_URL,
      cookie: `${CSRF_COOKIE}=${token}`,
      'x-csrf-token': token,
      'content-type': 'application/json',
      [ADDRESS_HEADER]: address,
    },
    body: JSON.stringify(testUser('admin')),
  });
  await response.arrayBuffer();
  expect(response.status).toBe(200);
  return performance.now() - start;
}

/**
 * Times an async task several times.
 *
 * @param {() => Promise<unknown>} task - Task to time
 * @param {number} count - Samples
 * @returns {Promise<number[]>} Milliseconds per run
 */
async function timeRuns(
  task: () => Promise<unknown>,
  count: number,
): Promise<number[]> {
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    const start = performance.now();
    await task();
    out.push(performance.now() - start);
  }
  return out;
}

test.describe('labs benchmarks', () => {
  test('records response times and hashing cost', async () => {
    test.setTimeout(600_000);
    const admin = sessionHeader(sessionToken(ADMIN_STATE));
    const pages: Record<string, { ttfb: Stats; total: Stats }> = {};
    pages['/en/login'] = await benchPage('/en/login', {});
    for (const p of ['labs', ...labRoutes().map((r) => r.path)]) {
      pages[`/en/${p}`] = await benchPage(`/en/${p}`, admin);
    }

    const login = stats(await timeRuns(timeLogin, LOGIN_SAMPLES));
    const input = randomBytes(24).toString('base64url');
    const stored = await hashPassword(input);
    const hash = stats(await timeRuns(() => hashPassword(input), SAMPLES));
    const verify = stats(
      await timeRuns(() => verifyPassword(input, stored), SAMPLES),
    );

    mkdirSync(path.dirname(OUT_FILE), { recursive: true });
    writeFileSync(
      OUT_FILE,
      JSON.stringify(
        {
          recordedAt: new Date().toISOString(),
          samples: SAMPLES,
          loginSamples: LOGIN_SAMPLES,
          argon2id: { hash, verify },
          loginRoundTrip: login,
          pages,
        },
        null,
        2,
      ),
    );
    expect(Object.keys(pages).length).toBeGreaterThan(50);
  });
});
