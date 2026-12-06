/**
 * @fileoverview Tests for building a schema in an empty database.
 *
 * @module tests/unit/scripts/db/pg/freshSchema.test
 */

import { mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createFreshSchema,
  listMigrations,
} from '../../../../../scripts/db/pg/freshSchema';

/**
 * Builds a client stub that records each query text.
 *
 * @param {string[]} tables - Tables the database already holds.
 * @param {string} [failing] - Query text that rejects.
 * @returns {{ client: Parameters<typeof createFreshSchema>[0], query: ReturnType<typeof vi.fn>, texts: () => string[] }} Stub and its log.
 */
function stubClient(tables: string[], failing?: string) {
  const query = vi.fn(async (text: string) => {
    if (text === failing) throw new Error('statement failed');
    return {
      rows: text.includes('pg_tables')
        ? tables.map((tablename) => ({ tablename }))
        : [],
    };
  });

  return {
    client: { query } as unknown as Parameters<typeof createFreshSchema>[0],
    query,
    texts: () => query.mock.calls.map(([text]) => text),
  };
}

describe('createFreshSchema', () => {
  it('runs the statements in order and records the migrations', async () => {
    const { client, query, texts } = stubClient([]);

    await createFreshSchema(client, {
      statements: ['create a', 'create b'],
      migrations: ['001_a.sql', '002_b.ts'],
    });

    expect(texts()[0]).toBe('BEGIN');
    expect(texts().slice(2, 4)).toEqual(['create a', 'create b']);
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO schema_migrations'),
      [['001_a.sql', '002_b.ts']],
    );
    expect(texts().at(-1)).toBe('COMMIT');
  });

  it('refuses a database that holds tables', async () => {
    const { client, texts } = stubClient(['monsters']);

    await expect(
      createFreshSchema(client, { statements: ['create a'], migrations: [] }),
    ).rejects.toThrow('already holds 1 table(s)');

    expect(texts()).not.toContain('create a');
    expect(texts().at(-1)).toBe('ROLLBACK');
  });

  it('rolls back when a statement fails', async () => {
    const { client, texts } = stubClient([], 'create b');

    await expect(
      createFreshSchema(client, {
        statements: ['create a', 'create b'],
        migrations: ['001_a.sql'],
      }),
    ).rejects.toThrow('statement failed');

    expect(texts()).not.toContain('COMMIT');
    expect(texts().at(-1)).toBe('ROLLBACK');
  });
});

describe('listMigrations', () => {
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), 'migrations-'));
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it('returns sql and ts files sorted by name', () => {
    for (const name of ['002_b.ts', '001_a.sql', 'notes.md']) {
      writeFileSync(path.join(dir, name), '');
    }

    expect(listMigrations(dir)).toEqual(['001_a.sql', '002_b.ts']);
  });
});
