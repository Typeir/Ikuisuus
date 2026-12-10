/**
 * @fileoverview Tests for issuing, reading and revoking server-side sessions.
 * @description Runs the session service against an in-memory session store.
 *
 * @module tests/unit/src/lib/db/auth/sessionService.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import {
  issueSession,
  readSession,
  revokeSession,
  SESSION_ABSOLUTE_MS,
  SESSION_IDLE_MS,
  SESSION_TOUCH_MS,
  sessionIdOf,
} from '@/lib/db/auth/sessionService';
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
 * Returns a time some milliseconds after the login.
 *
 * @param {number} ms - Offset
 * @returns {Date} The time
 */
function after(ms: number): Date {
  return new Date(NOW.getTime() + ms);
}

/**
 * Stores of the current test.
 *
 * @type {MemoryAuthStores}
 */
let stores: MemoryAuthStores;

beforeEach(() => {
  stores = createMemoryAuthStores();
});

describe('constants', () => {
  it('limits a session to 8 hours, 30 idle minutes, and touches each minute', () => {
    expect(SESSION_ABSOLUTE_MS).toBe(8 * 3_600_000);
    expect(SESSION_IDLE_MS).toBe(30 * 60_000);
    expect(SESSION_TOUCH_MS).toBe(60_000);
  });
});

describe('sessionIdOf', () => {
  it('is the SHA-256 hex digest of the token', () => {
    expect(sessionIdOf('fake-token')).toBe(
      createHash('sha256').update('fake-token').digest('hex'),
    );
  });
});

describe('issueSession', () => {
  it('returns a 256-bit URL-safe token', async () => {
    const { token } = await issueSession(stores.adapters.sessions, 'a', NOW);

    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(Buffer.from(token, 'base64url')).toHaveLength(32);
  });

  it('stores only the digest with the owner and three times', async () => {
    const { token, session } = await issueSession(
      stores.adapters.sessions,
      'example-a',
      NOW,
    );

    expect(session).toEqual({
      id: sessionIdOf(token),
      username: 'example-a',
      createdAt: NOW.toISOString(),
      lastSeenAt: NOW.toISOString(),
      expiresAt: after(SESSION_ABSOLUTE_MS).toISOString(),
    });
    expect(stores.adapters.sessions.create).toHaveBeenCalledWith(session);
    expect(JSON.stringify([...stores.sessions.values()])).not.toContain(token);
  });

  it('issues a new token each time', async () => {
    const first = await issueSession(stores.adapters.sessions, 'a', NOW);
    const second = await issueSession(stores.adapters.sessions, 'a', NOW);

    expect(first.token).not.toBe(second.token);
  });
});

describe('readSession', () => {
  it('returns null for an unknown token', async () => {
    await expect(
      readSession(stores.adapters.sessions, 'fake-token', NOW),
    ).resolves.toBeNull();
  });

  it('returns a fresh session without touching it', async () => {
    const { token, session } = await issueSession(
      stores.adapters.sessions,
      'a',
      NOW,
    );

    await expect(
      readSession(stores.adapters.sessions, token, after(SESSION_TOUCH_MS - 1)),
    ).resolves.toEqual(session);
    expect(stores.adapters.sessions.touch).not.toHaveBeenCalled();
  });

  it('touches a session once the touch interval has passed', async () => {
    const { token, session } = await issueSession(
      stores.adapters.sessions,
      'a',
      NOW,
    );
    const at = after(SESSION_TOUCH_MS);

    const read = await readSession(stores.adapters.sessions, token, at);

    expect(read).toEqual({ ...session, lastSeenAt: at.toISOString() });
    expect(stores.sessions.get(session.id)?.lastSeenAt).toBe(at.toISOString());
  });

  it('keeps a session idle for exactly the idle limit', async () => {
    const { token } = await issueSession(stores.adapters.sessions, 'a', NOW);

    await expect(
      readSession(stores.adapters.sessions, token, after(SESSION_IDLE_MS)),
    ).resolves.not.toBeNull();
  });

  it('deletes a session idle past the limit', async () => {
    const { token, session } = await issueSession(
      stores.adapters.sessions,
      'a',
      NOW,
    );

    await expect(
      readSession(stores.adapters.sessions, token, after(SESSION_IDLE_MS + 1)),
    ).resolves.toBeNull();
    expect(stores.sessions.has(session.id)).toBe(false);
  });

  it('deletes a session at its absolute end', async () => {
    const { token, session } = await issueSession(
      stores.adapters.sessions,
      'a',
      NOW,
    );
    stores.sessions.set(session.id, {
      ...session,
      lastSeenAt: after(SESSION_ABSOLUTE_MS - 1).toISOString(),
    });

    await expect(
      readSession(stores.adapters.sessions, token, after(SESSION_ABSOLUTE_MS)),
    ).resolves.toBeNull();
    expect(stores.sessions.has(session.id)).toBe(false);
  });
});

describe('revokeSession', () => {
  it('deletes the session of a token and ignores an unknown one', async () => {
    const { token, session } = await issueSession(
      stores.adapters.sessions,
      'a',
      NOW,
    );

    await revokeSession(stores.adapters.sessions, token);
    await revokeSession(stores.adapters.sessions, token);

    expect(stores.sessions.has(session.id)).toBe(false);
    expect(stores.adapters.sessions.delete).toHaveBeenCalledWith(session.id);
  });
});
