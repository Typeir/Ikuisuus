/**
 * @fileoverview Unit tests for the master-user credential reader and upsert.
 *
 * @module tests/unit/scripts/auth/adminSeed.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { verifyPassword } from '@/lib/db/auth/passwordHasher';
import { ROLE_ADMIN } from '@/lib/db/auth/schemas';
import { describe, expect, it, vi } from 'vitest';
import {
  END_ADMIN_SESSIONS_SQL,
  readAdminCredentials,
  UPSERT_ADMIN_SQL,
  upsertAdmin,
} from '../../../../scripts/auth/adminSeed';

const TEST_NAME = 'Test-Master';
const TEST_SECRET = 'test-passphrase-value';

describe('readAdminCredentials', () => {
  it('reads both values and lower-cases the name', () => {
    expect(
      readAdminCredentials({
        ADMIN_NAME: TEST_NAME,
        ADMIN_PASSWORD: TEST_SECRET,
      }),
    ).toEqual({ username: 'test-master', password: TEST_SECRET });
  });

  it.each([
    ['the name', { ADMIN_PASSWORD: TEST_SECRET }],
    ['the password', { ADMIN_NAME: TEST_NAME }],
    ['both', {}],
  ])('fails without %s and names no value', (_label, env) => {
    const read = (): unknown => readAdminCredentials(env);

    expect(read).toThrow(
      'ADMIN_NAME and ADMIN_PASSWORD must be set in the environment',
    );
    expect(read).not.toThrow(TEST_SECRET);
    expect(read).not.toThrow(TEST_NAME);
  });

  it('defaults to the process environment', () => {
    vi.stubEnv('ADMIN_NAME', TEST_NAME);
    vi.stubEnv('ADMIN_PASSWORD', TEST_SECRET);

    expect(readAdminCredentials().username).toBe('test-master');

    vi.unstubAllEnvs();
  });
});

describe('upsertAdmin', () => {
  it('writes the name, an Argon2id hash and the admin role', async () => {
    const query = vi.fn().mockResolvedValue(undefined);

    await upsertAdmin(
      { query },
      { username: 'test-master', password: TEST_SECRET },
    );

    const [sql, values] = query.mock.calls[0] as [string, unknown[]];
    const [username, passwordHash, role] = values as [string, string, number];
    expect(sql).toBe(UPSERT_ADMIN_SQL);
    expect(username).toBe('test-master');
    expect(role).toBe(ROLE_ADMIN);
    expect(passwordHash.split('$')[1]).toBe('argon2id');
    expect(passwordHash).not.toContain(TEST_SECRET);
    await expect(verifyPassword(TEST_SECRET, passwordHash)).resolves.toBe(true);
    expect(query).toHaveBeenLastCalledWith(END_ADMIN_SESSIONS_SQL, [
      'test-master',
    ]);
  });

  it('upserts on the name and never stores a value in the statement', () => {
    expect(UPSERT_ADMIN_SQL).toContain('ON CONFLICT ("user") DO UPDATE');
    expect(UPSERT_ADMIN_SQL).toContain('VALUES ($1, $2, $3)');
  });
});
