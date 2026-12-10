/**
 * @fileoverview Tests for session storage on the filesystem backend.
 * @description Uses a real temporary directory as the working directory.
 *
 * @module tests/unit/src/lib/db/auth/fsSessionAdapter.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type { StoredSession } from '@/lib/db/auth/sessionAdapter';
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
 * @type {typeof import('@/lib/db/auth/fsSessionAdapter').fsSessionAdapter}
 */
let adapter: typeof import('@/lib/db/auth/fsSessionAdapter').fsSessionAdapter;

/**
 * Builds a stored session.
 *
 * @param {string} id - Token digest
 * @param {string} username - Owner
 * @param {string} expiresAt - ISO end time
 * @returns {StoredSession} The session
 */
function session(
  id: string,
  username = 'example-a',
  expiresAt = '2026-12-09T08:00:00.000Z',
): StoredSession {
  return {
    id,
    username,
    createdAt: '2026-12-09T00:00:00.000Z',
    lastSeenAt: '2026-12-09T00:00:00.000Z',
    expiresAt,
  };
}

/**
 * Ids of every stored session.
 *
 * @returns {Promise<string[]>} Ids in stored order
 */
async function ids(): Promise<string[]> {
  const raw = await fs.readFile(
    path.join(dir, '.meta', 'runtime', 'sessions.json'),
    'utf-8',
  );
  return (JSON.parse(raw) as StoredSession[]).map((stored) => stored.id);
}

beforeEach(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), 'ik-auth-sessions-'));
  vi.spyOn(process, 'cwd').mockReturnValue(dir);
  vi.resetModules();
  ({ fsSessionAdapter: adapter } =
    await import('@/lib/db/auth/fsSessionAdapter'));
});

afterEach(async () => {
  vi.restoreAllMocks();
  await fs.rm(dir, { recursive: true, force: true });
});

describe('fsSessionAdapter', () => {
  it('creates and finds a session by digest', async () => {
    await adapter.create(session('d1'));

    await expect(adapter.find('d1')).resolves.toEqual(session('d1'));
    await expect(adapter.find('d2')).resolves.toBeNull();
  });

  it('appends sessions to the file', async () => {
    await adapter.create(session('d1'));
    await adapter.create(session('d2'));

    await expect(ids()).resolves.toEqual(['d1', 'd2']);
  });

  it('touches only the named session', async () => {
    await adapter.create(session('d1'));
    await adapter.create(session('d2'));

    await adapter.touch('d2', '2026-12-09T01:00:00.000Z');

    await expect(adapter.find('d1')).resolves.toEqual(session('d1'));
    await expect(adapter.find('d2')).resolves.toMatchObject({
      lastSeenAt: '2026-12-09T01:00:00.000Z',
    });
  });

  it('deletes one session and ignores an absent one', async () => {
    await adapter.create(session('d1'));
    await adapter.create(session('d2'));

    await adapter.delete('d1');
    await adapter.delete('absent');

    await expect(ids()).resolves.toEqual(['d2']);
  });

  it('deletes every session of one user', async () => {
    await adapter.create(session('d1', 'example-a'));
    await adapter.create(session('d2', 'example-b'));
    await adapter.create(session('d3', 'example-a'));

    await adapter.deleteForUser('example-a');

    await expect(ids()).resolves.toEqual(['d2']);
  });

  it('deletes sessions that ended at or before now', async () => {
    await adapter.create(session('past', 'a', '2026-12-09T07:00:00.000Z'));
    await adapter.create(session('edge', 'a', '2026-12-09T08:00:00.000Z'));
    await adapter.create(session('live', 'a', '2026-12-09T08:00:00.001Z'));

    await adapter.deleteExpired('2026-12-09T08:00:00.000Z');

    await expect(ids()).resolves.toEqual(['live']);
  });

  it('loses no session among concurrent creates', async () => {
    const all = Array.from({ length: 12 }, (_, i) => `d${i}`);

    await Promise.all(all.map((id) => adapter.create(session(id))));

    await expect(ids().then((stored) => stored.sort())).resolves.toEqual(
      [...all].sort(),
    );
  });

  it('does not bring back a session that a racing delete removed', async () => {
    await adapter.create(session('d1'));

    await Promise.all([
      adapter.touch('d1', '2026-12-09T01:00:00.000Z'),
      adapter.delete('d1'),
      adapter.touch('d1', '2026-12-09T02:00:00.000Z'),
    ]);

    await expect(adapter.find('d1')).resolves.toBeNull();
    await expect(ids()).resolves.toEqual([]);
  });

  it('does not bring back sessions that a racing deleteForUser removed', async () => {
    await adapter.create(session('d1', 'example-a'));
    await adapter.create(session('d2', 'example-a'));

    await Promise.all([
      adapter.touch('d1', '2026-12-09T01:00:00.000Z'),
      adapter.deleteForUser('example-a'),
      adapter.touch('d2', '2026-12-09T01:00:00.000Z'),
    ]);

    await expect(ids()).resolves.toEqual([]);
  });
});
