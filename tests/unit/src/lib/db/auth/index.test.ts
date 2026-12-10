/**
 * @fileoverview Tests for the public surface of the auth module.
 * @description Checks that the barrel re-exports the service, hasher and schemas unchanged.
 *
 * @module tests/unit/src/lib/db/auth/index.test
 * @version 2.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import * as barrel from '@/lib/db/auth';
import * as service from '@/lib/db/auth/authService';
import * as hasher from '@/lib/db/auth/passwordHasher';
import * as schemas from '@/lib/db/auth/schemas';
import * as accounts from '@/lib/db/auth/userAccounts';
import * as userAdapter from '@/lib/db/auth/userAdapter';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/db/orm/orm', () => ({ getEM: vi.fn() }));

describe('auth barrel', () => {
  it('re-exports the service functions and messages', () => {
    for (const name of [
      'extractSession',
      'getAuthAdapters',
      'getUserAdapter',
      'INVALID_CREDENTIALS',
      'login',
      'logout',
      'readBearerToken',
      'sessionFromToken',
      'setAuthAdapters',
      'setUserAdapter',
      'TOO_MANY_ATTEMPTS',
      'validateSessionToken',
    ] as const) {
      expect(barrel[name]).toBe(service[name]);
    }
  });

  it('re-exports the account functions and the duplicate error', () => {
    for (const name of ['changePassword', 'createUser', 'deleteUser'] as const) {
      expect(barrel[name]).toBe(accounts[name]);
    }
    expect(barrel.DuplicateUserError).toBe(userAdapter.DuplicateUserError);
  });

  it('re-exports the hasher entry points', () => {
    expect(barrel.hashPassword).toBe(hasher.hashPassword);
    expect(barrel.verifyPassword).toBe(hasher.verifyPassword);
  });

  it('re-exports the schemas and role helpers', () => {
    for (const name of [
      'CreateUserRequestSchema',
      'isAdmin',
      'LoginRequestSchema',
      'LoginResponseSchema',
      'ROLE_ADMIN',
      'ROLE_GUY',
      'SessionPayloadSchema',
      'StoredUserSchema',
      'ValidateResponseSchema',
    ] as const) {
      expect(barrel[name]).toBe(schemas[name]);
    }
  });

  it('does not expose the decoy or the session internals', () => {
    expect(Object.keys(barrel)).not.toContain('verifyAgainstDecoy');
    expect(Object.keys(barrel)).not.toContain('issueSession');
  });
});
