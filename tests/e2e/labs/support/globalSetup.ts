/**
 * @fileoverview Creates the per-run admin and role-2 users, then saves one logged-in browser state for each.
 *
 * @module tests/e2e/labs/support/globalSetup
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { chromium, type FullConfig } from '@playwright/test';
import { randomBytes } from 'crypto';
import { mkdirSync } from 'fs';
import { fsSessionAdapter } from '../../../../src/lib/db/auth/fsSessionAdapter';
import { fsUserAdapter } from '../../../../src/lib/db/auth/fsUserAdapter';
import { hashPassword } from '../../../../src/lib/db/auth/passwordHasher';
import { ROLE_ADMIN, ROLE_GUY } from '../../../../src/lib/db/auth/schemas';
import {
  ADDRESS_HEADER,
  ADMIN_STATE,
  E2E_STATE_DIR,
  GUY_STATE,
  LABS_BASE_URL,
  randomAddress,
  SESSION_COOKIE,
  userEnvNames,
  type TestRole,
  type TestUser,
} from './labsEnv';
import { loginThroughForm } from './loginFlow';

/**
 * Makes a per-run user and publishes it to the workers through the environment.
 *
 * @param {TestRole} role - Which user
 * @returns {TestUser} Name and password
 */
function makeUser(role: TestRole): TestUser {
  const user = {
    username: `e2e-${role}-${randomBytes(6).toString('hex')}`,
    password: randomBytes(24).toString('base64url'),
  };
  const [nameVar, passVar] = userEnvNames(role);
  process.env[nameVar] = user.username;
  process.env[passVar] = user.password;
  return user;
}

/**
 * Writes a user with an Argon2id hash into the filesystem store and drops any session under its name.
 *
 * @param {TestUser} user - Name and password
 * @param {number} role - Role number
 * @returns {Promise<void>}
 */
async function createFsUser(user: TestUser, role: number): Promise<void> {
  const now = new Date().toISOString();
  await fsUserAdapter.create({
    username: user.username,
    passwordHash: await hashPassword(user.password),
    role,
    createdAt: now,
    updatedAt: now,
  });
  await fsSessionAdapter.deleteForUser(user.username);
}

/**
 * Logs a user in through the real login form and saves the browser state.
 *
 * @param {TestUser} user - Name and password
 * @param {string} statePath - File to save the state to
 * @returns {Promise<void>}
 */
async function saveLoggedInState(
  user: TestUser,
  statePath: string,
): Promise<void> {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({
      baseURL: LABS_BASE_URL,
      extraHTTPHeaders: { [ADDRESS_HEADER]: randomAddress() },
    });
    const page = await context.newPage();
    await page.goto('/en/login?next=%2Fen');
    const status = await loginThroughForm(page, user);
    if (status !== 200) {
      throw new Error(`Setup login refused with ${status}`);
    }
    await page.waitForLoadState('load');
    const cookies = await context.cookies();
    if (!cookies.some((c) => c.name === SESSION_COOKIE)) {
      throw new Error('Setup login set no session cookie');
    }
    await context.storageState({ path: statePath });
  } finally {
    await browser.close();
  }
}

/**
 * Global setup of the labs suite.
 *
 * @param {FullConfig} _config - Resolved Playwright configuration
 * @returns {Promise<void>}
 */
export default async function globalSetup(_config: FullConfig): Promise<void> {
  mkdirSync(E2E_STATE_DIR, { recursive: true });
  const admin = makeUser('admin');
  const guy = makeUser('guy');
  await createFsUser(admin, ROLE_ADMIN);
  await createFsUser(guy, ROLE_GUY);
  await saveLoggedInState(admin, ADMIN_STATE);
  await saveLoggedInState(guy, GUY_STATE);
}
