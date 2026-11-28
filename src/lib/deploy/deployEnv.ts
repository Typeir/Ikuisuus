/**
 * @fileoverview Host-neutral reads of the deploy environment variables.
 *
 * @module lib/deploy/deployEnv
 * @version 1.0.0
 * @author Typeir
 * @since 9.0.0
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
 * Reads the first non-empty variable among the given names.
 *
 * @param {string[]} names - Variable names in priority order.
 * @returns {string | undefined} First non-empty value, or undefined when none is set.
 */
function firstSet(names: string[]): string | undefined {
  return names.map((name) => process.env[name]).find((value) => !!value);
}

/**
 * Returns the deploy environment name.
 *
 * @returns {string | undefined} `DEPLOY_ENV`, else `VERCEL_ENV`, else undefined.
 */
export function deployEnvName(): string | undefined {
  return firstSet([DEPLOY_ENV, 'VERCEL_ENV']);
}

/**
 * Returns the git ref being built.
 *
 * @returns {string | undefined} `GITHUB_REF_NAME`, else `VERCEL_GIT_COMMIT_REF`, else undefined.
 */
export function deployRef(): string | undefined {
  return firstSet(['GITHUB_REF_NAME', 'VERCEL_GIT_COMMIT_REF']);
}

/**
 * Returns the commit being built.
 *
 * @returns {string | undefined} `GITHUB_SHA`, else `VERCEL_GIT_COMMIT_SHA`, else undefined.
 */
export function deployCommitSha(): string | undefined {
  return firstSet(['GITHUB_SHA', 'VERCEL_GIT_COMMIT_SHA']);
}

/**
 * Whether this process runs on Vercel.
 *
 * @returns {boolean} True when `VERCEL` is `1`.
 */
export function isVercel(): boolean {
  return process.env['VERCEL'] === '1';
}

/**
 * Whether this process builds or runs a deploy.
 *
 * @returns {boolean} True when `DEPLOY_ENV` is set or `VERCEL` is `1`.
 */
export function isDeployBuild(): boolean {
  return !!process.env[DEPLOY_ENV] || isVercel();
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
