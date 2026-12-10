/**
 * @fileoverview Tests for failed-login storage on the filesystem backend.
 * @description Uses a real temporary directory as the working directory.
 *
 * @module tests/unit/src/lib/db/auth/fsLoginAttemptAdapter.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Temporary working directory of the current test.
 *
 * @type {string}
 */
let dir = '';

/**
 * Adapter loaded against the current directory.
 *
 * @type {typeof import('@/lib/db/auth/fsLoginAttemptAdapter').fsLoginAttemptAdapter}
 */
let adapter: typeof import('@/lib/db/auth/fsLoginAttemptAdapter').fsLoginAttemptAdapter;

/**
 * Three instants a minute apart.
 *
 * @type {string[]}
 */
const [T0, T1, T2] = [
  '2026-12-09T00:00:00.000Z',
  '2026-12-09T00:01:00.000Z',
  '2026-12-09T00:02:00.000Z',
];

beforeEach(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), 'ik-auth-attempts-'));
  vi.spyOn(process, 'cwd').mockReturnValue(dir);
  vi.resetModules();
  ({ fsLoginAttemptAdapter: adapter } =
    await import('@/lib/db/auth/fsLoginAttemptAdapter'));
});

afterEach(async () => {
  vi.restoreAllMocks();
  await fs.rm(dir, { recursive: true, force: true });
});

describe('fsLoginAttemptAdapter', () => {
  it('opens a window on the first failure', async () => {
    const first = await adapter.recordFailure('k', T0, T0);

    expect(first).toEqual({
      key: 'k',
      failures: 1,
      windowStartedAt: T0,
      lockedUntil: null,
    });
    await expect(adapter.find('k')).resolves.toEqual(first);
  });

  it('counts failures inside a live window', async () => {
    await adapter.recordFailure('k', T0, T0);

    const second = await adapter.recordFailure('k', T1, T0);

    expect(second).toMatchObject({ failures: 2, windowStartedAt: T0 });
  });

  it('keeps a window that began exactly at the window start', async () => {
    await adapter.recordFailure('k', T0, T0);

    await expect(adapter.recordFailure('k', T1, T0)).resolves.toMatchObject({
      failures: 2,
    });
  });

  it('opens a new window and drops the lock once the old one is stale', async () => {
    await adapter.recordFailure('k', T0, T0);
    await adapter.lock('k', T1);

    const fresh = await adapter.recordFailure('k', T2, T1);

    expect(fresh).toEqual({
      key: 'k',
      failures: 1,
      windowStartedAt: T2,
      lockedUntil: null,
    });
  });

  it('locks a known counter and ignores an unknown one', async () => {
    await adapter.recordFailure('k', T0, T0);

    await adapter.lock('k', T2);
    await adapter.lock('absent', T2);

    await expect(adapter.find('k')).resolves.toMatchObject({ lockedUntil: T2 });
    await expect(adapter.find('absent')).resolves.toBeNull();
  });

  it('keeps counters of other keys apart', async () => {
    await adapter.recordFailure('a', T0, T0);
    await adapter.recordFailure('b', T0, T0);
    await adapter.recordFailure('b', T1, T0);

    await expect(adapter.find('a')).resolves.toMatchObject({ failures: 1 });
    await expect(adapter.find('b')).resolves.toMatchObject({ failures: 2 });
  });

  it('deletes one counter', async () => {
    await adapter.recordFailure('a', T0, T0);
    await adapter.recordFailure('b', T0, T0);

    await adapter.delete('a');

    await expect(adapter.find('a')).resolves.toBeNull();
    await expect(adapter.find('b')).resolves.not.toBeNull();
  });

  it('deletes only counters whose window and lock have both ended', async () => {
    await adapter.recordFailure('stale', T0, T0);
    await adapter.recordFailure('locked', T0, T0);
    await adapter.lock('locked', T2);
    await adapter.recordFailure('fresh', T1, T1);

    await adapter.deleteExpired(T1, T1);

    await expect(adapter.find('stale')).resolves.toBeNull();
    await expect(adapter.find('locked')).resolves.not.toBeNull();
    await expect(adapter.find('fresh')).resolves.not.toBeNull();
  });

  it('counts five sequential failures on three keys as five each', async () => {
    for (let i = 0; i < 5; i++) {
      await Promise.all(
        ['pair', 'ip', 'user'].map((key) => adapter.recordFailure(key, T0, T0)),
      );
    }

    for (const key of ['pair', 'ip', 'user']) {
      await expect(adapter.find(key)).resolves.toMatchObject({ failures: 5 });
    }
  });

  it('loses no failure when many are recorded at once', async () => {
    const keys = Array.from({ length: 10 }, (_, i) => `k${i}`);

    const counted = await Promise.all(
      [...keys, ...keys].map((key) => adapter.recordFailure(key, T0, T0)),
    );

    for (const key of keys) {
      await expect(adapter.find(key)).resolves.toMatchObject({ failures: 2 });
    }
    expect(counted.map(({ failures }) => failures).sort()).toEqual([
      ...Array<number>(10).fill(1),
      ...Array<number>(10).fill(2),
    ]);
  });
});
