/**
 * @fileoverview Tests for the host-neutral deploy environment reads.
 *
 * @module tests/unit/src/lib/deploy/deployEnv.test
 */
import {
  deployCommitSha,
  deployEnvName,
  deployRef,
  isDeployBuild,
  isProductionDeploy,
  isVercel,
} from '@/lib/deploy/deployEnv';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const NAMES = [
  'DEPLOY_ENV',
  'VERCEL',
  'VERCEL_ENV',
  'VERCEL_GIT_COMMIT_REF',
  'VERCEL_GIT_COMMIT_SHA',
  'GITHUB_REF_NAME',
  'GITHUB_SHA',
];

describe('deployEnv', () => {
  beforeEach(() => {
    NAMES.forEach((name) => vi.stubEnv(name, ''));
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  describe('deployEnvName', () => {
    it('returns undefined when nothing is set', () => {
      expect(deployEnvName()).toBeUndefined();
    });

    it('prefers DEPLOY_ENV over VERCEL_ENV', () => {
      vi.stubEnv('DEPLOY_ENV', 'production');
      vi.stubEnv('VERCEL_ENV', 'preview');
      expect(deployEnvName()).toBe('production');
    });

    it('falls back to VERCEL_ENV', () => {
      vi.stubEnv('VERCEL_ENV', 'preview');
      expect(deployEnvName()).toBe('preview');
    });
  });

  describe('deployRef', () => {
    it('prefers GITHUB_REF_NAME over VERCEL_GIT_COMMIT_REF', () => {
      vi.stubEnv('GITHUB_REF_NAME', '2026.11.28');
      vi.stubEnv('VERCEL_GIT_COMMIT_REF', 'main');
      expect(deployRef()).toBe('2026.11.28');
    });

    it('falls back to VERCEL_GIT_COMMIT_REF', () => {
      vi.stubEnv('VERCEL_GIT_COMMIT_REF', 'feat/x');
      expect(deployRef()).toBe('feat/x');
    });

    it('returns undefined when nothing is set', () => {
      expect(deployRef()).toBeUndefined();
    });
  });

  describe('deployCommitSha', () => {
    it('prefers GITHUB_SHA over VERCEL_GIT_COMMIT_SHA', () => {
      vi.stubEnv('GITHUB_SHA', 'aaa');
      vi.stubEnv('VERCEL_GIT_COMMIT_SHA', 'bbb');
      expect(deployCommitSha()).toBe('aaa');
    });

    it('falls back to VERCEL_GIT_COMMIT_SHA', () => {
      vi.stubEnv('VERCEL_GIT_COMMIT_SHA', 'bbb');
      expect(deployCommitSha()).toBe('bbb');
    });

    it('returns undefined when nothing is set', () => {
      expect(deployCommitSha()).toBeUndefined();
    });
  });

  describe('isVercel', () => {
    it('is true when VERCEL is 1', () => {
      vi.stubEnv('VERCEL', '1');
      expect(isVercel()).toBe(true);
    });

    it('is false when DEPLOY_ENV alone is set', () => {
      vi.stubEnv('DEPLOY_ENV', 'production');
      expect(isVercel()).toBe(false);
    });
  });

  describe('isDeployBuild', () => {
    it('is false on a plain machine', () => {
      expect(isDeployBuild()).toBe(false);
    });

    it('is false in CI without DEPLOY_ENV', () => {
      vi.stubEnv('GITHUB_SHA', 'aaa');
      vi.stubEnv('GITHUB_REF_NAME', 'main');
      expect(isDeployBuild()).toBe(false);
    });

    it('is true when DEPLOY_ENV is set', () => {
      vi.stubEnv('DEPLOY_ENV', 'production');
      expect(isDeployBuild()).toBe(true);
    });

    it('is true on Vercel', () => {
      vi.stubEnv('VERCEL', '1');
      expect(isDeployBuild()).toBe(true);
    });
  });

  describe('isProductionDeploy', () => {
    it('is true when DEPLOY_ENV is production on a tag ref', () => {
      vi.stubEnv('DEPLOY_ENV', 'production');
      vi.stubEnv('GITHUB_REF_NAME', '2026.11.28');
      expect(isProductionDeploy()).toBe(true);
    });

    it('is false for a named non-production environment on main', () => {
      vi.stubEnv('VERCEL_ENV', 'preview');
      vi.stubEnv('VERCEL_GIT_COMMIT_REF', 'main');
      expect(isProductionDeploy()).toBe(false);
    });

    it('falls back to the main ref when no name is set', () => {
      vi.stubEnv('VERCEL_GIT_COMMIT_REF', 'main');
      expect(isProductionDeploy()).toBe(true);
    });

    it('is false on another ref when no name is set', () => {
      vi.stubEnv('GITHUB_REF_NAME', 'feat/x');
      expect(isProductionDeploy()).toBe(false);
    });
  });
});
