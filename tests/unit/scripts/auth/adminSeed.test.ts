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
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ADMIN_ENV_FILE,
  END_ADMIN_SESSIONS_SQL,
  parseEnvFile,
  readAdminCredentials,
  UPSERT_ADMIN_SQL,
  upsertAdmin,
} from '../../../../scripts/auth/adminSeed';

const TEST_NAME = 'Test-Master';
const TEST_SECRET = 'test-passphrase-value';

let cwd = '';

const writeEnvFile = (lines: string[]): void => {
  mkdirSync(join(cwd, '.ignore'), { recursive: true });
  writeFileSync(join(cwd, ADMIN_ENV_FILE), lines.join('\n'));
};

describe('parseEnvFile', () => {
  it('reads plain, exported and quoted assignments', () => {
    const parsed = parseEnvFile(
      [
        '# a comment',
        'PLAIN=one',
        'export EXPORTED = two ',
        'DOUBLE="three four"',
        "SINGLE='five'",
        'not an assignment',
        'EMPTY=',
      ].join('\r\n'),
    );

    expect(parsed).toEqual({
      PLAIN: 'one',
      EXPORTED: 'two',
      DOUBLE: 'three four',
      SINGLE: 'five',
      EMPTY: '',
    });
  });
});

describe('readAdminCredentials', () => {
  beforeEach(() => {
    cwd = mkdtempSync(join(tmpdir(), 'admin-seed-'));
  });

  afterEach(() => {
    rmSync(cwd, { recursive: true, force: true });
  });

  it('reads both values from the file and lower-cases the name', () => {
    writeEnvFile([`ADMIN_NAME=${TEST_NAME}`, `ADMIN_PASSWORD=${TEST_SECRET}`]);

    expect(readAdminCredentials(cwd, {})).toEqual({
      username: 'test-master',
      password: TEST_SECRET,
    });
  });

  it('prefers the file over the environment', () => {
    writeEnvFile([`ADMIN_NAME=${TEST_NAME}`, `ADMIN_PASSWORD=${TEST_SECRET}`]);

    const credentials = readAdminCredentials(cwd, {
      ADMIN_NAME: 'test-other',
      ADMIN_PASSWORD: 'test-other-passphrase',
    });

    expect(credentials.username).toBe('test-master');
    expect(credentials.password).toBe(TEST_SECRET);
  });

  it('takes a keychain reference from the environment instead', () => {
    writeEnvFile([
      'ADMIN_NAME=kc://ikuisuus/ADMIN_NAME',
      'ADMIN_PASSWORD=kc://ikuisuus/ADMIN_PASSWORD',
    ]);

    expect(
      readAdminCredentials(cwd, {
        ADMIN_NAME: TEST_NAME,
        ADMIN_PASSWORD: TEST_SECRET,
      }),
    ).toEqual({ username: 'test-master', password: TEST_SECRET });
  });

  it('falls back to the environment when the file is absent', () => {
    expect(
      readAdminCredentials(cwd, {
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
    const read = (): unknown => readAdminCredentials(cwd, env);

    expect(read).toThrow(
      `ADMIN_NAME and ADMIN_PASSWORD must be set in ${ADMIN_ENV_FILE} or in the environment`,
    );
    expect(read).not.toThrow(TEST_SECRET);
    expect(read).not.toThrow(TEST_NAME);
  });

  it('defaults to the working directory and the process environment', () => {
    vi.spyOn(process, 'cwd').mockReturnValue(cwd);
    vi.stubEnv('ADMIN_NAME', TEST_NAME);
    vi.stubEnv('ADMIN_PASSWORD', TEST_SECRET);

    expect(readAdminCredentials().username).toBe('test-master');

    vi.unstubAllEnvs();
    vi.restoreAllMocks();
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
