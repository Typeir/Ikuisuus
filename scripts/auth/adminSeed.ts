/**
 * @fileoverview Reads the master user's credentials and writes that user, without ever printing either.
 *
 * @module scripts/auth/adminSeed
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { hashPassword } from '@/lib/db/auth/passwordHasher';
import { ROLE_ADMIN } from '@/lib/db/auth/schemas';
import { normalizeUsername } from '@/lib/db/auth/userAdapter';
import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';

/**
 * Git-ignored file that holds the master user's name and password.
 *
 * @type {string}
 */
export const ADMIN_ENV_FILE = '.ignore/KV.env';

/**
 * Prefix of a value that names a keychain entry in place of the secret.
 *
 * @type {string}
 */
const KEYCHAIN_PREFIX = 'kc://';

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
 * Parses the `KEY=VALUE` lines of a dotenv file.
 *
 * @param {string} text - File content
 * @returns {Record<string, string>} Values by key, quotes removed
 */
export function parseEnvFile(text: string): Record<string, string> {
  const values: Record<string, string> = {};
  for (const line of text.split(/\r?\n/)) {
    const match =
      /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line);
    if (match) values[match[1]] = match[2].replace(/^(['"])(.*)\1$/, '$2');
  }
  return values;
}

/**
 * Reads the master user's credentials from the env file, then from the environment.
 *
 * @param {string} [cwd] - Directory that holds the `.ignore` folder
 * @param {NodeJS.ProcessEnv} [env] - Environment used when the file lacks a value or names a keychain entry
 * @returns {AdminCredentials} Name and password
 * @throws {Error} When either value is missing, with a message that names no value
 */
export function readAdminCredentials(
  cwd: string = process.cwd(),
  env: NodeJS.ProcessEnv = process.env,
): AdminCredentials {
  const file = resolve(cwd, ADMIN_ENV_FILE);
  const fromFile = existsSync(file)
    ? parseEnvFile(readFileSync(file, 'utf-8'))
    : {};

  const pick = (key: string): string | undefined => {
    const value = fromFile[key];
    return value && !value.startsWith(KEYCHAIN_PREFIX) ? value : env[key];
  };

  const username = pick('ADMIN_NAME');
  const password = pick('ADMIN_PASSWORD');
  if (!username || !password) {
    throw new Error(
      `ADMIN_NAME and ADMIN_PASSWORD must be set in ${ADMIN_ENV_FILE} or in the environment`,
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
