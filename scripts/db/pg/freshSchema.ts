/**
 * @fileoverview Builds a schema in an empty database and records its migrations as applied.
 *
 * @module scripts/db/pg/freshSchema
 * @author Typeir
 * @version 1.0.0
 * @since 2026-12-06
 */

import { readdirSync } from 'fs';
import type { ClientBase } from 'pg';

/**
 * Contents of a fresh schema.
 *
 * @interface FreshSchema
 * @property {string[]} statements - DDL, in execution order.
 * @property {string[]} migrations - Migration file names the DDL already includes.
 */
export interface FreshSchema {
  statements: string[];
  migrations: string[];
}

/**
 * Lists the migration files of a directory.
 *
 * @param {string} dir - Migrations directory.
 * @returns {string[]} File names of `.sql` and `.ts` migrations, sorted.
 */
export function listMigrations(dir: string): string[] {
  return readdirSync(dir)
    .filter((name) => name.endsWith('.sql') || name.endsWith('.ts'))
    .sort();
}

/**
 * Creates a schema in one transaction.
 *
 * @param {Pick<ClientBase, 'query'>} client - Connected client.
 * @param {FreshSchema} schema - Statements to run and migrations to record.
 * @returns {Promise<void>}
 * @throws {Error} When the `public` schema already holds a table, or a statement fails.
 */
export async function createFreshSchema(
  client: Pick<ClientBase, 'query'>,
  schema: FreshSchema,
): Promise<void> {
  await client.query('BEGIN');
  try {
    const { rows } = await client.query<{ tablename: string }>(
      "SELECT tablename FROM pg_tables WHERE schemaname = 'public'",
    );
    if (rows.length > 0) {
      throw new Error(
        `database already holds ${rows.length} table(s); use db:migrate`,
      );
    }

    for (const statement of schema.statements) {
      await client.query(statement);
    }
    await client.query(
      'INSERT INTO schema_migrations (name) SELECT unnest($1::text[])',
      [schema.migrations],
    );
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  }
}
