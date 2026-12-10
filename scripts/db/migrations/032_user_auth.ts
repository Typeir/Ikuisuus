/**
 * @fileoverview Migration 032 creates the `user`, `session` and `login_attempt` tables and seeds the master user.
 *
 * @module scripts/db/migrations/032_user_auth
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import {
  readAdminCredentials,
  upsertAdmin,
  type SeedClient,
} from '../../auth/adminSeed';

/**
 * Statements that create the three tables as their entities declare them.
 *
 * @type {string[]}
 */
export const UP_STATEMENTS: string[] = [
  `CREATE TABLE "user" (
     "user" varchar(255) NOT NULL,
     "password_hash" varchar(255) NOT NULL,
     "role" integer NOT NULL,
     "created_at" timestamptz NOT NULL DEFAULT now(),
     "updated_at" timestamptz NOT NULL DEFAULT now(),
     CONSTRAINT "user_pkey" PRIMARY KEY ("user")
   )`,
  `CREATE TABLE "session" (
     "id" varchar(255) NOT NULL,
     "user" varchar(255) NOT NULL,
     "created_at" timestamptz NOT NULL DEFAULT now(),
     "last_seen_at" timestamptz NOT NULL DEFAULT now(),
     "expires_at" timestamptz NOT NULL,
     CONSTRAINT "session_pkey" PRIMARY KEY ("id")
   )`,
  `CREATE INDEX "session_user_index" ON "session" ("user")`,
  `CREATE INDEX "session_expires_at_index" ON "session" ("expires_at")`,
  `CREATE TABLE "login_attempt" (
     "key" varchar(255) NOT NULL,
     "failures" integer NOT NULL DEFAULT 0,
     "window_started_at" timestamptz NOT NULL DEFAULT now(),
     "locked_until" timestamptz NULL,
     CONSTRAINT "login_attempt_pkey" PRIMARY KEY ("key")
   )`,
];

/**
 * Statements that remove the three tables.
 *
 * @type {string[]}
 */
export const DOWN_STATEMENTS: string[] = [
  'DROP TABLE IF EXISTS "login_attempt"',
  'DROP TABLE IF EXISTS "session"',
  'DROP TABLE IF EXISTS "user"',
];

/**
 * Creates the tables, then seeds the master user from `.ignore/KV.env` or the environment.
 *
 * @param {SeedClient} client - Client inside the runner's transaction
 * @returns {Promise<void>}
 * @throws {Error} When the credentials are missing, which rolls the migration back
 */
export async function up(client: SeedClient): Promise<void> {
  const credentials = readAdminCredentials();
  for (const statement of UP_STATEMENTS) {
    await client.query(statement);
  }
  await upsertAdmin(client, credentials);
}

/**
 * Drops the three tables.
 *
 * @param {SeedClient} client - Client inside the runner's transaction
 * @returns {Promise<void>}
 */
export async function down(client: SeedClient): Promise<void> {
  for (const statement of DOWN_STATEMENTS) {
    await client.query(statement);
  }
}
