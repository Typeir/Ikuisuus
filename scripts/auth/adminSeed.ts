/**
 * @fileoverview Reads the master user's credentials and writes that user, without ever printing either.
 *
 * @module scripts/auth/adminSeed
 * @version 2.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { hashPassword } from '@/lib/db/auth/passwordHasher';
import { ROLE_ADMIN } from '@/lib/db/auth/schemas';
import { normalizeUsername } from '@/lib/db/auth/userAdapter';

/**
 * Name and password of the master user.
 *
 * @property {string} username - Lower-case login name
 * @property {string} password - Plain-text password
 */
export interface AdminCredentials {
  username: string;
  password: string;
}

/**
 * The one query method the seed needs from a database client.
 *
 * @property {(text: string, values?: unknown[]) => Promise<unknown>} query - Runs a parameterised statement
 */
export interface SeedClient {
  query: (text: string, values?: unknown[]) => Promise<unknown>;
}

/**
 * Statement that inserts the master user or resets its password and role.
 *
 * @type {string}
 */
export const UPSERT_ADMIN_SQL = `
  INSERT INTO "user" ("user", "password_hash", "role")
  VALUES ($1, $2, $3)
  ON CONFLICT ("user") DO UPDATE
  SET "password_hash" = EXCLUDED."password_hash", "role" = EXCLUDED."role", "updated_at" = now()`;

/**
 * Statement that ends every session of the master user after a password reset.
 *
 * @type {string}
 */
export const END_ADMIN_SESSIONS_SQL = 'DELETE FROM "session" WHERE "user" = $1';

/**
 * Reads the master user's credentials from the environment.
 *
 * @param {NodeJS.ProcessEnv} [env] - Environment that holds `ADMIN_NAME` and `ADMIN_PASSWORD`
 * @returns {AdminCredentials} Name and password
 * @throws {Error} When either value is missing, with a message that names no value
 */
export function readAdminCredentials(
  env: NodeJS.ProcessEnv = process.env,
): AdminCredentials {
  const username = env.ADMIN_NAME;
  const password = env.ADMIN_PASSWORD;
  if (!username || !password) {
    throw new Error(
      'ADMIN_NAME and ADMIN_PASSWORD must be set in the environment',
    );
  }
  return { username: normalizeUsername(username), password };
}

/**
 * Writes the master user into the `user` table with role 1 and ends its sessions.
 *
 * @param {SeedClient} client - Database client, inside a transaction when the caller has one
 * @param {AdminCredentials} credentials - Name and password
 * @returns {Promise<void>}
 */
export async function upsertAdmin(
  client: SeedClient,
  credentials: AdminCredentials,
): Promise<void> {
  const passwordHash = await hashPassword(credentials.password);
  await client.query(UPSERT_ADMIN_SQL, [
    credentials.username,
    passwordHash,
    ROLE_ADMIN,
  ]);
  await client.query(END_ADMIN_SESSIONS_SQL, [credentials.username]);
}
