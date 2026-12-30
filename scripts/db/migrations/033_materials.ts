/**
 * @fileoverview Migration 033 creates the `materials` table.
 *
 * @module scripts/db/migrations/033_materials
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-31
 */

import type { PoolClient } from 'pg';

/**
 * Client surface the migration uses.
 *
 * @type {Pick<PoolClient, 'query'>}
 */
export type MigrationClient = Pick<PoolClient, 'query'>;

/**
 * Statements that create the table as its entity and `init-db` declare it.
 *
 * @type {string[]}
 */
export const UP_STATEMENTS: string[] = [
  `CREATE TABLE "materials" (
     "id" serial PRIMARY KEY,
     "locale" varchar(255) NOT NULL,
     "slug" varchar(255) NOT NULL,
     "title" varchar(255) NOT NULL,
     "file" varchar(255) NOT NULL,
     "link" varchar(255) NOT NULL,
     "forms" text[] NOT NULL,
     "quality" varchar(255) NULL,
     "availability" text NULL,
     "price" varchar(255) NULL,
     "weight" varchar(255) NULL,
     "weight_per" smallint NULL,
     "tags" text[] NOT NULL,
     "description" text NULL,
     "image" varchar(255) NULL,
     "version_hash" varchar(255) NULL,
     CONSTRAINT "materials_locale_slug_unique" UNIQUE ("locale", "slug")
   )`,
  `CREATE INDEX "materials_locale_quality_idx" ON "materials" ("locale", "quality")`,
  `CREATE INDEX "materials_tags_gin_idx" ON "materials" USING GIN ("tags")`,
];

/**
 * Creates the table and its indexes.
 *
 * @param {MigrationClient} client - Client inside the runner's transaction
 * @returns {Promise<void>}
 */
export async function up(client: MigrationClient): Promise<void> {
  for (const statement of UP_STATEMENTS) {
    await client.query(statement);
  }
}

/**
 * Drops the table.
 *
 * @param {MigrationClient} client - Client inside the runner's transaction
 * @returns {Promise<void>}
 */
export async function down(client: MigrationClient): Promise<void> {
  await client.query('DROP TABLE IF EXISTS "materials"');
}
