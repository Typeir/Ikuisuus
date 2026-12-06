#!/usr/bin/env tsx
/**
 * @fileoverview Postinstall bootstrap, run after `npm install`.
 *
 * @module scripts/bootstrap/postinstall
 * @author Typeir
 *
 * @version 2.0.0
 * @since 3.0.0
 */

import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { runPawSync } from '../multirepo/pawSync';

/**
 * Absolute path to the repository root (two levels up from this script).
 */
const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

/**
 * Environment variables the bootstrap reads.
 */
type BootstrapEnv = Readonly<Record<string, string | undefined>>;

/**
 * True when the bootstrap should be skipped.
 *
 * @param {BootstrapEnv} env - Environment to read.
 * @returns {boolean} Whether to skip the PAW sync.
 */
export function shouldSkip(env: BootstrapEnv): boolean {
  if (env.PAW_SKIP_POSTINSTALL === '1') {
    return true;
  }
  return env.CI === '1' && env.PAW_FORCE_POSTINSTALL !== '1';
}

/**
 * Syncs PAW unless skipped, and never fails the install.
 *
 * @param {BootstrapEnv} env - Environment to read.
 * @param {(repoRoot: string) => string | null} [sync] - PAW sync, returning a warning or null.
 * @returns {string} The line to print.
 */
export function bootstrap(
  env: BootstrapEnv,
  sync: (repoRoot: string) => string | null = runPawSync,
): string {
  if (shouldSkip(env)) {
    return '[postinstall] PAW sync skipped (CI or PAW_SKIP_POSTINSTALL=1).';
  }
  return `[postinstall] ${sync(REPO_ROOT) ?? 'PAW synced.'}`;
}

/**
 * True when this file is the process entry point.
 */
const invokedDirectly =
  fileURLToPath(import.meta.url) === resolve(process.argv[1] ?? '');

if (invokedDirectly) {
  process.stdout.write(`${bootstrap(process.env)}\n`);
}
