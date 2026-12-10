/**
 * @fileoverview Deletes the per-run users, their sessions and the saved browser states.
 *
 * @module tests/e2e/labs/support/globalTeardown
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type { FullConfig } from '@playwright/test';
import { rmSync } from 'fs';
import { fsSessionAdapter } from '../../../../src/lib/db/auth/fsSessionAdapter';
import { fsUserAdapter } from '../../../../src/lib/db/auth/fsUserAdapter';
import { E2E_STATE_DIR, userEnvNames, type TestRole } from './labsEnv';

/**
 * Deletes one per-run user and every session it holds, when setup created it.
 *
 * @param {TestRole} role - Which user
 * @returns {Promise<void>}
 */
async function removeUser(role: TestRole): Promise<void> {
  const username = process.env[userEnvNames(role)[0]];
  if (!username) return;
  if (await fsUserAdapter.findByUsername(username)) {
    await fsUserAdapter.delete(username);
  }
  await fsSessionAdapter.deleteForUser(username);
}

/**
 * Global teardown of the labs suite.
 *
 * @param {FullConfig} _config - Resolved Playwright configuration
 * @returns {Promise<void>}
 */
export default async function globalTeardown(
  _config: FullConfig,
): Promise<void> {
  await removeUser('admin');
  await removeUser('guy');
  rmSync(E2E_STATE_DIR, { recursive: true, force: true });
}
