/**
 * @fileoverview Wiring of the auth security suite over in-memory stores and the real routes.
 * @description Installs the stores, seeds users with real Argon2id hashes and drives both logins.
 *
 * @module tests/integration/src/lib/db/auth/support/securityHarness
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { POST as bearerLoginRoute } from '@/app/api/auth/login/route';
import { POST as sessionLoginRoute } from '@/app/api/auth/session/route';
import { SESSION_COOKIE } from '@/lib/auth/sessionCookie';
import { setAuthAdapters } from '@/lib/db/auth';
import { hashPassword } from '@/lib/db/auth/passwordHasher';
import { logger } from '@/lib/logging/logger';
import { vi } from 'vitest';
import { bearerRequest, browserRequest, cookieOf } from './authRequests';
import {
  createMemoryAuthStores,
  type MemoryAuthStores,
} from './memoryAuthStores';

/**
 * Password of every seeded user.
 *
 * @type {string}
 */
export const TEST_PASSWORD = 'test-correct-horse-battery';

/**
 * A password no seeded user has.
 *
 * @type {string}
 */
export const WRONG_PASSWORD = 'test-wrong-horse-battery';

/**
 * Hash of the seeded password, made once per file.
 *
 * @type {Promise<string> | undefined}
 */
let seededHash: Promise<string> | undefined;

/**
 * Creates empty stores and hands them to the auth service.
 *
 * @returns {MemoryAuthStores} The installed stores
 */
export function installStores(): MemoryAuthStores {
  const stores = createMemoryAuthStores();
  setAuthAdapters(stores.adapters);
  return stores;
}

/**
 * Puts a user with a real Argon2id hash of the seeded password into the store.
 *
 * @param {MemoryAuthStores} stores - Installed stores
 * @param {string} username - Lower-case name
 * @param {number} [role] - Role, the plain user when omitted
 * @returns {Promise<void>}
 */
export async function seedUser(
  stores: MemoryAuthStores,
  username: string,
  role = 2,
): Promise<void> {
  seededHash ??= hashPassword(TEST_PASSWORD);
  const now = new Date().toISOString();
  stores.users.set(username, {
    username,
    passwordHash: await seededHash,
    role,
    createdAt: now,
    updatedAt: now,
  });
}

/**
 * Logs in through POST /api/auth/login.
 *
 * @param {string} username - Name as typed
 * @param {string} password - Password as typed
 * @param {Record<string, string | null>} [headers] - Extra headers, such as x-forwarded-for
 * @returns {Promise<Response>} The response
 */
export function bearerLogin(
  username: string,
  password: string,
  headers: Record<string, string | null> = {},
): Promise<Response> {
  return bearerLoginRoute(
    bearerRequest('/api/auth/login', null, {
      method: 'POST',
      json: { username, password },
      headers,
    }),
  );
}

/**
 * Logs in through POST /api/auth/login and returns the token.
 *
 * @param {string} username - Name as typed
 * @returns {Promise<string>} Session token
 */
export async function bearerToken(username: string): Promise<string> {
  const response = await bearerLogin(username, TEST_PASSWORD);
  const body = (await response.json()) as { token?: string };
  if (!body.token) throw new Error(`Login failed: ${response.status}`);
  return body.token;
}

/**
 * Logs in through POST /api/auth/session.
 *
 * @param {string} username - Name as typed
 * @param {Record<string, string>} [cookies] - Cookies the browser already holds
 * @param {string} [password] - Password as typed, the seeded one when omitted
 * @returns {Promise<Response>} The response
 */
export function cookieLogin(
  username: string,
  cookies: Record<string, string> = {},
  password = TEST_PASSWORD,
): Promise<Response> {
  return sessionLoginRoute(
    browserRequest('/api/auth/session', {
      method: 'POST',
      json: { username, password },
      cookies,
    }),
  );
}

/**
 * Reads the session token a cookie login set.
 *
 * @param {Response} response - Login response
 * @returns {string} The token
 */
export function sessionCookieValue(response: Response): string {
  const value = cookieOf(response, SESSION_COOKIE)?.value;
  if (!value) throw new Error('No session cookie');
  return value;
}

/**
 * Every argument the mocked logger received, serialised.
 *
 * @returns {string} One JSON string of all calls
 */
export function loggedText(): string {
  const methods = [logger.debug, logger.message, logger.warning, logger.error];
  return JSON.stringify(methods.map((method) => vi.mocked(method).mock.calls));
}
