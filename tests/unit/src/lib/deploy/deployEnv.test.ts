/**
 * @fileoverview Tests for the host-neutral deploy environment helpers.
 *
 * @module tests/unit/src/lib/deploy/deployEnv.test
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  DEPLOY_ENV,
  deployCommitSha,
  deployEnvName,
  deployRef,
  isDeployBuild,
  isProductionDeploy,
} from '@/lib/deploy/deployEnv';

const VARIABLES = [DEPLOY_ENV, 'GITHUB_REF_NAME', 'GITHUB_SHA'];

beforeEach(() => {
  for (const name of VARIABLES) vi.stubEnv(name, '');
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('deployEnv', () => {
  it('names the variable DEPLOY_ENV', () => {
    expect(DEPLOY_ENV).toBe('DEPLOY_ENV');
  });

  describe('deployEnvName', () => {
    it('is undefined when nothing is set', () => {
      expect(deployEnvName()).toBeUndefined();
    });

    it('reads DEPLOY_ENV', () => {
      vi.stubEnv(DEPLOY_ENV, 'production');
      expect(deployEnvName()).toBe('production');
    });
  });

  describe('deployRef', () => {
    it('is undefined when nothing is set', () => {
      expect(deployRef()).toBeUndefined();
    });

    it('reads GITHUB_REF_NAME', () => {
      vi.stubEnv('GITHUB_REF_NAME', 'deploy-first');
      expect(deployRef()).toBe('deploy-first');
    });
  });

  describe('deployCommitSha', () => {
    it('is undefined when nothing is set', () => {
      expect(deployCommitSha()).toBeUndefined();
    });

    it('reads GITHUB_SHA', () => {
      vi.stubEnv('GITHUB_SHA', 'aaa111');
      expect(deployCommitSha()).toBe('aaa111');
    });
  });

  describe('isDeployBuild', () => {
    it('is false on a developer machine', () => {
      expect(isDeployBuild()).toBe(false);
    });

    it('is true when DEPLOY_ENV is set', () => {
      vi.stubEnv(DEPLOY_ENV, 'preview');
      expect(isDeployBuild()).toBe(true);
    });

    it('is false when only a git ref is set, as in a plain CI test job', () => {
      vi.stubEnv('GITHUB_REF_NAME', 'main');
      expect(isDeployBuild()).toBe(false);
    });
  });

  describe('isProductionDeploy', () => {
    it('is true when the environment is production', () => {
      vi.stubEnv(DEPLOY_ENV, 'production');
      expect(isProductionDeploy()).toBe(true);
    });

    it('is false for another named environment, whatever the ref', () => {
      vi.stubEnv(DEPLOY_ENV, 'preview');
      vi.stubEnv('GITHUB_REF_NAME', 'main');
      expect(isProductionDeploy()).toBe(false);
    });

    it('falls back to the main ref when no name is set', () => {
      vi.stubEnv('GITHUB_REF_NAME', 'main');
      expect(isProductionDeploy()).toBe(true);
    });

    it('is false on another ref when no name is set', () => {
      vi.stubEnv('GITHUB_REF_NAME', 'feat/x');
      expect(isProductionDeploy()).toBe(false);
    });

    it('is false when nothing is set', () => {
      expect(isProductionDeploy()).toBe(false);
    });
  });
});
