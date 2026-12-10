/**
 * @fileoverview Constants, test users and client addresses shared by the labs end-to-end suite.
 *
 * @module tests/e2e/labs/support/labsEnv
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { randomInt } from 'crypto';
import { readFileSync } from 'fs';
import path from 'path';

/**
 * Port of the production server under test.
 *
 * @type {number}
 */
export const LABS_PORT = 3100;

/**
 * Origin of the production server under test.
 *
 * @type {string}
 */
export const LABS_BASE_URL = `http://localhost:${LABS_PORT}`;

/**
 * Cookie that carries the session token.
 *
 * @type {string}
 */
export const SESSION_COOKIE = '__Host-ik_session';

/**
 * Cookie that carries the CSRF token.
 *
 * @type {string}
 */
export const CSRF_COOKIE = '__Host-ik_csrf';

/**
 * Header the server reads the client address from first.
 *
 * @type {string}
 */
export const ADDRESS_HEADER = 'cf-connecting-ip';

/**
 * Git-ignored folder for the saved browser states of one run.
 *
 * @type {string}
 */
export const E2E_STATE_DIR = path.resolve(process.cwd(), '.meta', 'e2e-labs');

/**
 * Saved browser state of the admin.
 *
 * @type {string}
 */
export const ADMIN_STATE = path.join(E2E_STATE_DIR, 'admin.json');

/**
 * Saved browser state of the role-2 user.
 *
 * @type {string}
 */
export const GUY_STATE = path.join(E2E_STATE_DIR, 'guy.json');

/**
 * Role of a test user.
 *
 * @typedef {'admin' | 'guy'} TestRole
 */
export type TestRole = 'admin' | 'guy';

/**
 * Name and password of a test user.
 *
 * @interface TestUser
 * @property {string} username - Login name
 * @property {string} password - Plain-text password, never printed
 */
export interface TestUser {
  username: string;
  password: string;
}

/**
 * Names the two environment variables that carry a per-run user from global setup to the workers.
 *
 * @param {TestRole} role - Which user
 * @returns {readonly [string, string]} Variable of the name, then of the password
 */
export function userEnvNames(role: TestRole): readonly [string, string] {
  const stem = `LABS_E2E_${role.toUpperCase()}`;
  return [`${stem}_NAME`, `${stem}_PASS`];
}

/**
 * Reads a per-run test user from the environment.
 *
 * @param {TestRole} role - Which user
 * @returns {TestUser} Name and password
 * @throws {Error} When global setup did not run
 */
export function testUser(role: TestRole): TestUser {
  const [nameVar, passVar] = userEnvNames(role);
  const username = process.env[nameVar];
  const password = process.env[passVar];
  if (!username || !password) throw new Error(`No ${role} test user`);
  return { username, password };
}

/**
 * Makes a client address no other test of any run is likely to share.
 *
 * @returns {string} An address in 10.0.0.0/8
 */
export function randomAddress(): string {
  return `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`;
}

/**
 * Reads the session token of a saved browser state.
 *
 * @param {string} statePath - Saved state file
 * @returns {string} The session cookie value
 * @throws {Error} When the state holds no session cookie
 */
export function sessionToken(statePath: string): string {
  const state = JSON.parse(readFileSync(statePath, 'utf-8')) as {
    cookies: { name: string; value: string }[];
  };
  const cookie = state.cookies.find((c) => c.name === SESSION_COOKIE);
  if (!cookie) throw new Error(`No session cookie in ${statePath}`);
  return cookie.value;
}

/**
 * Builds a Cookie header that carries a session token.
 *
 * @param {string} token - Session token
 * @returns {Record<string, string>} The header
 */
export function sessionHeader(token: string): Record<string, string> {
  return { cookie: `${SESSION_COOKIE}=${token}` };
}
