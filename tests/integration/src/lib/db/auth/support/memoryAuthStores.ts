/**
 * @fileoverview In-memory user, session and failed-login stores for the auth security suite.
 * @description Each store follows its adapter contract and can be switched to fail every call.
 *
 * @module tests/integration/src/lib/db/auth/support/memoryAuthStores
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type { AuthAdapters } from '@/lib/db/auth/authAdapterFactory';
import {
  isStaleAttempt,
  type LoginAttemptAdapter,
  type StoredLoginAttempt,
} from '@/lib/db/auth/loginAttemptAdapter';
import type { StoredUser } from '@/lib/db/auth/schemas';
import type {
  SessionAdapter,
  StoredSession,
} from '@/lib/db/auth/sessionAdapter';
import {
  DuplicateUserError,
  normalizeUsername,
  type UserAdapter,
} from '@/lib/db/auth/userAdapter';
import { vi } from 'vitest';

/**
 * Error every store throws while failing.
 *
 * @type {string}
 */
export const STORE_DOWN = 'test-store-down';

/**
 * The three stores with their raw contents and a failure switch.
 *
 * @property {AuthAdapters} adapters - Adapters to hand to the auth service
 * @property {Map<string, StoredUser>} users - Users by lower-case name
 * @property {Map<string, StoredSession>} sessions - Sessions by token digest
 * @property {Map<string, StoredLoginAttempt>} attempts - Counters by hashed key
 * @property {(failing: boolean) => void} setFailing - Makes every call throw or succeed
 */
export interface MemoryAuthStores {
  adapters: AuthAdapters;
  users: Map<string, StoredUser>;
  sessions: Map<string, StoredSession>;
  attempts: Map<string, StoredLoginAttempt>;
  setFailing: (failing: boolean) => void;
}

/**
 * Builds a user store over a map.
 *
 * @param {Map<string, StoredUser>} rows - Backing map
 * @param {() => void} check - Throws while the stores fail
 * @returns {UserAdapter} The user store
 */
function memoryUsers(
  rows: Map<string, StoredUser>,
  check: () => void,
): UserAdapter {
  const known = (username: string): StoredUser => {
    const stored = rows.get(normalizeUsername(username));
    if (!stored) throw new Error(`User not found: ${username}`);
    return stored;
  };
  return {
    findByUsername: vi.fn<UserAdapter['findByUsername']>(async (username) => {
      check();
      return rows.get(normalizeUsername(username)) ?? null;
    }),
    create: vi.fn<UserAdapter['create']>(async (user) => {
      check();
      const key = normalizeUsername(user.username);
      if (rows.has(key)) throw new DuplicateUserError(key);
      rows.set(key, { ...user });
    }),
    update: vi.fn<UserAdapter['update']>(async (username, changes) => {
      check();
      const stored = known(username);
      const updatedAt = new Date().toISOString();
      rows.set(normalizeUsername(username), {
        ...stored,
        ...changes,
        updatedAt,
      });
    }),
    listAll: vi.fn<UserAdapter['listAll']>(async () => {
      check();
      return [...rows.values()].sort((a, b) =>
        a.createdAt.localeCompare(b.createdAt),
      );
    }),
    delete: vi.fn<UserAdapter['delete']>(async (username) => {
      check();
      known(username);
      rows.delete(normalizeUsername(username));
    }),
  };
}

/**
 * Builds a session store over a map.
 *
 * @param {Map<string, StoredSession>} rows - Backing map
 * @param {() => void} check - Throws while the stores fail
 * @returns {SessionAdapter} The session store
 */
function memorySessions(
  rows: Map<string, StoredSession>,
  check: () => void,
): SessionAdapter {
  const removeWhere = (drop: (session: StoredSession) => boolean): void => {
    for (const [id, session] of rows) if (drop(session)) rows.delete(id);
  };
  return {
    create: vi.fn<SessionAdapter['create']>(async (session) => {
      check();
      rows.set(session.id, { ...session });
    }),
    find: vi.fn<SessionAdapter['find']>(async (id) => {
      check();
      const session = rows.get(id);
      return session ? { ...session } : null;
    }),
    touch: vi.fn<SessionAdapter['touch']>(async (id, lastSeenAt) => {
      check();
      const session = rows.get(id);
      if (session) rows.set(id, { ...session, lastSeenAt });
    }),
    delete: vi.fn<SessionAdapter['delete']>(async (id) => {
      check();
      rows.delete(id);
    }),
    deleteForUser: vi.fn<SessionAdapter['deleteForUser']>(async (username) => {
      check();
      removeWhere((session) => session.username === username);
    }),
    deleteExpired: vi.fn<SessionAdapter['deleteExpired']>(async (now) => {
      check();
      removeWhere((session) => session.expiresAt <= now);
    }),
  };
}

/**
 * Builds a failed-login store over a map, counting in one synchronous step.
 *
 * @param {Map<string, StoredLoginAttempt>} rows - Backing map
 * @param {() => void} check - Throws while the stores fail
 * @returns {LoginAttemptAdapter} The failed-login store
 */
function memoryAttempts(
  rows: Map<string, StoredLoginAttempt>,
  check: () => void,
): LoginAttemptAdapter {
  return {
    find: vi.fn<LoginAttemptAdapter['find']>(async (key) => {
      check();
      const attempt = rows.get(key);
      return attempt ? { ...attempt } : null;
    }),
    recordFailure: vi.fn<LoginAttemptAdapter['recordFailure']>(
      async (key, now, windowStart) => {
        check();
        const stored = rows.get(key);
        const next: StoredLoginAttempt =
          stored && stored.windowStartedAt >= windowStart
            ? { ...stored, failures: stored.failures + 1 }
            : { key, failures: 1, windowStartedAt: now, lockedUntil: null };
        rows.set(key, next);
        return { ...next };
      },
    ),
    lock: vi.fn<LoginAttemptAdapter['lock']>(async (key, until) => {
      check();
      const stored = rows.get(key);
      if (stored) rows.set(key, { ...stored, lockedUntil: until });
    }),
    delete: vi.fn<LoginAttemptAdapter['delete']>(async (key) => {
      check();
      rows.delete(key);
    }),
    deleteExpired: vi.fn<LoginAttemptAdapter['deleteExpired']>(
      async (now, windowStart) => {
        check();
        for (const [key, attempt] of rows) {
          if (isStaleAttempt(attempt, now, windowStart)) rows.delete(key);
        }
      },
    ),
  };
}

/**
 * Creates empty in-memory stores.
 *
 * @returns {MemoryAuthStores} The stores and their contents
 */
export function createMemoryAuthStores(): MemoryAuthStores {
  const state = { failing: false };
  const check = (): void => {
    if (state.failing) throw new Error(STORE_DOWN);
  };
  const users = new Map<string, StoredUser>();
  const sessions = new Map<string, StoredSession>();
  const attempts = new Map<string, StoredLoginAttempt>();
  return {
    adapters: {
      users: memoryUsers(users, check),
      sessions: memorySessions(sessions, check),
      attempts: memoryAttempts(attempts, check),
    },
    users,
    sessions,
    attempts,
    setFailing: (failing) => {
      state.failing = failing;
    },
  };
}
