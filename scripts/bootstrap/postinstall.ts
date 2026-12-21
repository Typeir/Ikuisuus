#!/usr/bin/env tsx
/**
 * @fileoverview Postinstall bootstrap, run after `npm install`.
 *
 * @module scripts/bootstrap/postinstall
 * @author Typeir
 *
 * @version 3.0.0
 * @since 2026-04-21
 */

import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { REPO_STEPS, type RepoStep } from './repoSteps';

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
 * @returns {boolean} Whether to skip every step.
 */
export function shouldSkip(env: BootstrapEnv): boolean {
  if (env.PAW_SKIP_POSTINSTALL === '1') {
    return true;
  }
  return (
    (env.CI === '1' || env.CI === 'true') && env.PAW_FORCE_POSTINSTALL !== '1'
  );
}

/**
 * Runs the repository steps unless skipped, and never fails the install.
 *
 * @param {BootstrapEnv} env - Environment to read.
 * @param {readonly RepoStep[]} [steps] - Steps to run.
 * @returns {string[]} The lines to print.
 */
export function bootstrap(
  env: BootstrapEnv,
  steps: readonly RepoStep[] = REPO_STEPS,
): string[] {
  if (shouldSkip(env)) {
    return ['[postinstall] skipped (CI or PAW_SKIP_POSTINSTALL=1).'];
  }
  return steps.map(
    ({ done, run }) => `[postinstall] ${run(REPO_ROOT) ?? `${done}.`}`,
  );
}

/**
 * True when this file is the process entry point.
 */
const invokedDirectly =
  fileURLToPath(import.meta.url) === resolve(process.argv[1] ?? '');

if (invokedDirectly) {
  process.stdout.write(`${bootstrap(process.env).join('\n')}\n`);
}
