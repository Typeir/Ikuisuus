/**
 * @fileoverview Tests for Argon2id password hashing and verification.
 *
 * @module tests/unit/src/lib/db/auth/passwordHasher.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import {
  ARGON2ID,
  ARGON2_OPTIONS,
  hashPassword,
  verifyAgainstDecoy,
  verifyPassword,
} from '@/lib/db/auth/passwordHasher';
import { describe, expect, it } from 'vitest';

describe('passwordHasher', () => {
  it('uses Argon2id at or above the OWASP minimum', () => {
    expect(ARGON2_OPTIONS.algorithm).toBe(ARGON2ID);
    expect(ARGON2_OPTIONS.memoryCost).toBeGreaterThanOrEqual(19456);
    expect(ARGON2_OPTIONS.timeCost).toBeGreaterThanOrEqual(2);
    expect(ARGON2_OPTIONS.parallelism).toBe(1);
  });

  it('writes the parameters into a PHC string', async () => {
    const hashed = await hashPassword('example-correct-horse');

    expect(hashed.split('$').slice(1, 4)).toEqual([
      'argon2id',
      'v=19',
      'm=19456,t=2,p=1',
    ]);
  });

  it('salts every hash', async () => {
    const first = await hashPassword('example-correct-horse');
    const second = await hashPassword('example-correct-horse');

    expect(first).not.toBe(second);
  });

  it('accepts the right password', async () => {
    const hashed = await hashPassword('example-correct-horse');

    await expect(verifyPassword('example-correct-horse', hashed)).resolves.toBe(
      true,
    );
  });

  it('rejects a wrong password', async () => {
    const hashed = await hashPassword('example-correct-horse');

    await expect(verifyPassword('example-wrong-horse', hashed)).resolves.toBe(
      false,
    );
  });

  it('rejects a malformed hash without throwing', async () => {
    await expect(
      verifyPassword('example-correct-horse', 'not-a-hash'),
    ).resolves.toBe(false);
  });

  it('never matches the decoy and reuses it', async () => {
    await expect(verifyAgainstDecoy('example-correct-horse')).resolves.toBe(
      false,
    );
    await expect(verifyAgainstDecoy('example-correct-horse')).resolves.toBe(
      false,
    );
  });
});
