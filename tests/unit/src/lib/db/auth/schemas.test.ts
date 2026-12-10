/**
 * @fileoverview Tests for the auth Zod schemas and role helpers.
 * @description Covers roles, stored users, login and create-user bodies, and response shapes.
 *
 * @module tests/unit/src/lib/db/auth/schemas.test
 * @version 2.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import {
  CreateUserRequestSchema,
  isAdmin,
  LoginRequestSchema,
  LoginResponseSchema,
  ROLE_ADMIN,
  ROLE_GUY,
  SessionPayloadSchema,
  StoredUserSchema,
  UserRole,
  ValidateResponseSchema,
} from '@/lib/db/auth/schemas';
import { describe, expect, it } from 'vitest';

/**
 * Fake Argon2id PHC string built from parts.
 *
 * @type {string}
 */
const FAKE_PHC = ['', 'argon2id', 'v=19', 'm=19456,t=2,p=1', 'ZmFrZQ', 'ZmFrZQ'].join(
  '$',
);

/**
 * A valid stored user.
 *
 * @type {object}
 */
const STORED = {
  username: 'example-user',
  passwordHash: FAKE_PHC,
  role: ROLE_GUY,
  createdAt: '2026-12-09T00:00:00.000Z',
  updatedAt: '2026-12-09T00:00:00.000Z',
};

describe('roles', () => {
  it('numbers the admin 1 and the plain user 2', () => {
    expect(ROLE_ADMIN).toBe(1);
    expect(ROLE_GUY).toBe(2);
  });

  it('accepts positive integers only', () => {
    expect(UserRole.safeParse(1).success).toBe(true);
    expect(UserRole.safeParse(0).success).toBe(false);
    expect(UserRole.safeParse(-1).success).toBe(false);
    expect(UserRole.safeParse(1.5).success).toBe(false);
    expect(UserRole.safeParse('1').success).toBe(false);
  });

  it('treats only the integer 1 as admin', () => {
    expect(isAdmin(ROLE_ADMIN)).toBe(true);
    expect(isAdmin(ROLE_GUY)).toBe(false);
    expect(isAdmin(3)).toBe(false);
    expect(isAdmin(0)).toBe(false);
  });

  it('does not coerce a string role to admin', () => {
    const role: unknown = '1';
    expect(isAdmin(role as number)).toBe(false);
  });
});

describe('StoredUserSchema', () => {
  it('accepts a complete user', () => {
    expect(StoredUserSchema.safeParse(STORED).success).toBe(true);
  });

  it('rejects a hash that is not Argon2id', () => {
    const argon2i = FAKE_PHC.replace('argon2id', 'argon2i');
    expect(
      StoredUserSchema.safeParse({ ...STORED, passwordHash: argon2i }).success,
    ).toBe(false);
    expect(
      StoredUserSchema.safeParse({ ...STORED, passwordHash: 'a'.repeat(64) })
        .success,
    ).toBe(false);
  });

  it('rejects a short, long or non-alphanumeric name', () => {
    for (const username of ['ab', 'a'.repeat(33), 'bad name', 'bad.name']) {
      expect(StoredUserSchema.safeParse({ ...STORED, username }).success).toBe(
        false,
      );
    }
  });

  it('rejects a string role', () => {
    expect(StoredUserSchema.safeParse({ ...STORED, role: 'admin' }).success).toBe(
      false,
    );
  });

  it('rejects a time that is not ISO-8601', () => {
    expect(
      StoredUserSchema.safeParse({ ...STORED, updatedAt: 'yesterday' }).success,
    ).toBe(false);
  });
});

describe('LoginRequestSchema', () => {
  it('accepts a name and password', () => {
    const parsed = LoginRequestSchema.safeParse({
      username: 'example-user',
      password: 'test-password',
    });
    expect(parsed.success).toBe(true);
  });

  it('requires both fields', () => {
    expect(LoginRequestSchema.safeParse({ username: 'x' }).success).toBe(false);
    expect(
      LoginRequestSchema.safeParse({ username: '', password: 'test-pw' }).success,
    ).toBe(false);
  });

  it('caps the name at 64 and the password at 256 characters', () => {
    const ok = { username: 'u'.repeat(64), password: 'p'.repeat(256) };
    expect(LoginRequestSchema.safeParse(ok).success).toBe(true);
    expect(
      LoginRequestSchema.safeParse({ ...ok, username: 'u'.repeat(65) }).success,
    ).toBe(false);
    expect(
      LoginRequestSchema.safeParse({ ...ok, password: 'p'.repeat(257) }).success,
    ).toBe(false);
  });

  it('rejects non-object bodies', () => {
    for (const body of [null, [], 'text', 42, undefined]) {
      expect(LoginRequestSchema.safeParse(body).success).toBe(false);
    }
  });
});

describe('CreateUserRequestSchema', () => {
  it('defaults the role to the plain user', () => {
    const parsed = CreateUserRequestSchema.parse({
      username: 'example-user',
      password: 'test-password-long',
    });
    expect(parsed.role).toBe(ROLE_GUY);
  });

  it('keeps an explicit admin role', () => {
    const parsed = CreateUserRequestSchema.parse({
      username: 'example-user',
      password: 'test-password-long',
      role: ROLE_ADMIN,
    });
    expect(parsed.role).toBe(ROLE_ADMIN);
  });

  it('requires a password of 12 to 256 characters', () => {
    const base = { username: 'example-user' };
    const short = CreateUserRequestSchema.safeParse({
      ...base,
      password: 'test-short',
    });
    expect(short.success).toBe(false);
    expect(short.error?.issues[0].message).toBe(
      'Password must be at least 12 characters',
    );
    expect(
      CreateUserRequestSchema.safeParse({ ...base, password: 'p'.repeat(257) })
        .success,
    ).toBe(false);
  });

  it('reports the username rule that failed', () => {
    const parsed = CreateUserRequestSchema.safeParse({
      username: 'no spaces',
      password: 'test-password-long',
    });
    expect(parsed.error?.issues[0].message).toBe(
      'Username must be alphanumeric with hyphens or underscores',
    );
  });
});

describe('response schemas', () => {
  it('accepts a session payload with an integer role', () => {
    expect(
      SessionPayloadSchema.safeParse({ username: 'x', role: 1 }).success,
    ).toBe(true);
    expect(
      SessionPayloadSchema.safeParse({ username: '', role: 1 }).success,
    ).toBe(false);
  });

  it('accepts a login response with a token and an end time', () => {
    const parsed = LoginResponseSchema.safeParse({
      token: 'fake-token',
      expiresAt: '2026-12-09T08:00:00.000Z',
      user: { username: 'x', role: 2 },
    });
    expect(parsed.success).toBe(true);
  });

  it('rejects a login response without a token', () => {
    const parsed = LoginResponseSchema.safeParse({
      token: '',
      expiresAt: '2026-12-09T08:00:00.000Z',
      user: { username: 'x', role: 2 },
    });
    expect(parsed.success).toBe(false);
  });

  it('accepts valid and invalid validate responses', () => {
    expect(
      ValidateResponseSchema.safeParse({
        valid: true,
        session: { username: 'x', role: 1 },
      }).success,
    ).toBe(true);
    expect(
      ValidateResponseSchema.safeParse({ valid: false, error: 'nope' }).success,
    ).toBe(true);
    expect(ValidateResponseSchema.safeParse({}).success).toBe(false);
  });
});
