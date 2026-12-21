/**
 * @fileoverview Host-neutral reads of the deploy environment variables.
 *
 * @module lib/deploy/deployEnv
 * @version 1.0.0
 * @author Typeir
 * @since 2026-11-28
 */

/**
 * Explicit environment name set by the deploy job.
 *
 * @constant DEPLOY_ENV
 * @type {string}
 */
export const DEPLOY_ENV = 'DEPLOY_ENV';

/**
 * Environment name that marks the live deploy.
 *
 * @constant PRODUCTION
 * @type {string}
 */
const PRODUCTION = 'production';

/**
 * Branch whose deploys count as production when no environment name is set.
 *
 * @constant PRODUCTION_BRANCH
 * @type {string}
 */
const PRODUCTION_BRANCH = 'main';

/**
 * Returns the deploy environment name.
 *
 * @returns {string | undefined} `DEPLOY_ENV`, or undefined when unset.
 */
export function deployEnvName(): string | undefined {
  return process.env[DEPLOY_ENV] || undefined;
}

/**
 * Returns the git ref being built.
 *
 * @returns {string | undefined} `GITHUB_REF_NAME`, or undefined when unset.
 */
export function deployRef(): string | undefined {
  return process.env['GITHUB_REF_NAME'] || undefined;
}

/**
 * Returns the commit being built.
 *
 * @returns {string | undefined} `GITHUB_SHA`, or undefined when unset.
 */
export function deployCommitSha(): string | undefined {
  return process.env['GITHUB_SHA'] || undefined;
}

/**
 * Whether this process builds or runs a deploy.
 *
 * @returns {boolean} True when `DEPLOY_ENV` is set.
 */
export function isDeployBuild(): boolean {
  return !!process.env[DEPLOY_ENV];
}

/**
 * Whether the deploy targets production.
 *
 * @returns {boolean} True when the environment name is `production`, or the ref is `main` when no name is set.
 */
export function isProductionDeploy(): boolean {
  const name = deployEnvName();
  if (name) return name === PRODUCTION;

  return deployRef() === PRODUCTION_BRANCH;
}
