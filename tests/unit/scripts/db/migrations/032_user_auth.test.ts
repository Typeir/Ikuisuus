/**
 * @fileoverview Tests for migration 032 against an embedded Postgres.
 * @description Runs the migration, checks the tables against the entities, the seeded master user and the silence of every output stream.
 *
 * @module tests/unit/scripts/db/migrations/032_user_auth.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { verifyPassword } from '@/lib/db/auth/passwordHasher';
import { ROLE_ADMIN } from '@/lib/db/auth/schemas';
import { LoginAttemptEntity } from '@/lib/db/orm/entities/LoginAttemptEntity';
import { SessionEntity } from '@/lib/db/orm/entities/SessionEntity';
import { UserEntity } from '@/lib/db/orm/entities/UserEntity';
import { toSchemas } from '@/lib/db/orm/schema';
import { PGlite } from '@electric-sql/pglite';
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import type { SeedClient } from '../../../../../scripts/auth/adminSeed';
import {
  down,
  DOWN_STATEMENTS,
  up,
  UP_STATEMENTS,
} from '../../../../../scripts/db/migrations/032_user_auth';

const TEST_NAME = 'Test-Master';
const TEST_SECRET = 'test-passphrase-value';

/**
 * Row shape of the seeded user.
 *
 * @property {string} user - Login name
 * @property {string} password_hash - Stored hash
 * @property {number} role - Role integer
 * @property {Date} created_at - Creation time
 * @property {Date} updated_at - Last change time
 */
interface UserRow {
  user: string;
  password_hash: string;
  role: number;
  created_at: Date;
  updated_at: Date;
}

let db: PGlite;
let client: SeedClient;

const columnsOf = async (table: string): Promise<string[]> => {
  const result = await db.query<{ column_name: string }>(
    'SELECT column_name FROM information_schema.columns WHERE table_name = $1 ORDER BY column_name',
    [table],
  );
  return result.rows.map((row) => row.column_name);
};

const entityColumns = (entity: Parameters<typeof toSchemas>[0][number]) => {
  const [schema] = toSchemas([entity]);
  return {
    table: schema.meta.tableName,
    columns: Object.entries(schema.meta.properties)
      .map(([name, property]) => property.fieldName ?? name)
      .sort(),
  };
};

const tableNames = async (): Promise<string[]> => {
  const result = await db.query<{ table_name: string }>(
    "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name",
  );
  return result.rows.map((row) => row.table_name);
};

const stubCredentials = (): void => {
  vi.spyOn(process, 'cwd').mockReturnValue('/test-no-such-directory');
  vi.stubEnv('ADMIN_NAME', TEST_NAME);
  vi.stubEnv('ADMIN_PASSWORD', TEST_SECRET);
};

describe('migration 032', () => {
  beforeAll(() => {
    db = new PGlite();
    client = { query: (text, values) => db.query(text, values) };
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    await db.close();
  });

  it('creates nothing when the credentials are missing', async () => {
    vi.spyOn(process, 'cwd').mockReturnValue('/test-no-such-directory');
    vi.stubEnv('ADMIN_NAME', '');
    vi.stubEnv('ADMIN_PASSWORD', '');

    await expect(up(client)).rejects.toThrow('ADMIN_NAME and ADMIN_PASSWORD');
    expect(await tableNames()).toEqual([]);
  });

  it('runs, seeds the master user and writes no secret to any stream', async () => {
    stubCredentials();
    const written: string[] = [];
    const capture = (...parts: unknown[]): boolean => {
      written.push(parts.map(String).join(' '));
      return true;
    };
    vi.spyOn(process.stdout, 'write').mockImplementation(capture);
    vi.spyOn(process.stderr, 'write').mockImplementation(capture);
    for (const method of ['log', 'info', 'warn', 'error', 'debug'] as const) {
      vi.spyOn(console, method).mockImplementation(capture);
    }

    await up(client);
    vi.restoreAllMocks();

    const { rows } = await db.query<UserRow>('SELECT * FROM "user"');
    const output = written.join('\n');
    expect(rows).toHaveLength(1);
    expect(rows[0].user).toBe('test-master');
    expect(rows[0].role).toBe(ROLE_ADMIN);
    expect(rows[0].password_hash.split('$')[1]).toBe('argon2id');
    expect(rows[0].created_at).toBeInstanceOf(Date);
    expect(rows[0].updated_at).toBeInstanceOf(Date);
    await expect(
      verifyPassword(TEST_SECRET, rows[0].password_hash),
    ).resolves.toBe(true);
    expect(output).not.toContain(TEST_SECRET);
    expect(output).not.toContain(rows[0].password_hash);
    expect(output).not.toContain('argon2id');
  });

  it('creates exactly the three tables', async () => {
    expect(await tableNames()).toEqual(['login_attempt', 'session', 'user']);
  });

  it.each([
    ['user', UserEntity],
    ['session', SessionEntity],
    ['login_attempt', LoginAttemptEntity],
  ])('gives %s the columns of its entity', async (table, entity) => {
    const mapped = entityColumns(entity);

    expect(mapped.table).toBe(table);
    expect(await columnsOf(table)).toEqual(mapped.columns);
  });

  it('holds only the ruled user columns, with an integer role', async () => {
    const result = await db.query<{ column_name: string; data_type: string }>(
      "SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'user' ORDER BY column_name",
    );

    expect(result.rows).toEqual([
      { column_name: 'created_at', data_type: 'timestamp with time zone' },
      { column_name: 'password_hash', data_type: 'character varying' },
      { column_name: 'role', data_type: 'integer' },
      { column_name: 'updated_at', data_type: 'timestamp with time zone' },
      { column_name: 'user', data_type: 'character varying' },
    ]);
  });

  it('uses no json column anywhere', async () => {
    const result = await db.query<{ data_type: string }>(
      "SELECT data_type FROM information_schema.columns WHERE table_schema = 'public'",
    );

    expect(
      result.rows.filter((row) => row.data_type.startsWith('json')),
    ).toEqual([]);
  });

  it('indexes sessions by user and by expiry', async () => {
    const result = await db.query<{ indexname: string }>(
      "SELECT indexname FROM pg_indexes WHERE tablename = 'session' ORDER BY indexname",
    );

    expect(result.rows.map((row) => row.indexname)).toEqual([
      'session_expires_at_index',
      'session_pkey',
      'session_user_index',
    ]);
  });

  it('keeps no secret in its statements', () => {
    const text = [...UP_STATEMENTS, ...DOWN_STATEMENTS].join('\n');

    expect(text).not.toContain('argon2');
    expect(text).not.toMatch(/INSERT/i);
  });

  it('drops the three tables on the way down', async () => {
    await down(client);

    expect(await tableNames()).toEqual([]);
  });
});
