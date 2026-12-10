#!/usr/bin/env npx tsx --tsconfig tsconfig.scripts.json

/**
 * @fileoverview Writes the master user to the active backend, for a database that `db:init` built or the filesystem backend.
 *
 * @module scripts/auth/seedAdmin
 * @version 2.0.0
 * @author Typeir
 * @since 2026-03-03
 *
 * @example
 * ```bash
 * npx tsx --tsconfig tsconfig.scripts.json scripts/auth/seedAdmin.ts
 * METADATA_BACKEND=pg npx tsx --tsconfig tsconfig.scripts.json scripts/auth/seedAdmin.ts
 * ```
 */

import { fsSessionAdapter } from '@/lib/db/auth/fsSessionAdapter';
import { fsUserAdapter } from '@/lib/db/auth/fsUserAdapter';
import { hashPassword } from '@/lib/db/auth/passwordHasher';
import { ROLE_ADMIN } from '@/lib/db/auth/schemas';
import type { SessionAdapter } from '@/lib/db/auth/sessionAdapter';
import type { UserAdapter } from '@/lib/db/auth/userAdapter';
import { createLogger } from '@/lib/logging/logger';
import pg from 'pg';
import { pathToFileURL } from 'url';
import {
  readAdminCredentials,
  upsertAdmin,
  type AdminCredentials,
} from './adminSeed';

/**
 * Logger of this script.
 *
 * @type {ReturnType<typeof createLogger>}
 */
const log = createLogger({ script: 'seedAdmin' });

/**
 * Writes the master user through a user store, replacing its password and role when it exists.
 *
 * @param {UserAdapter} users - User store
 * @param {Pick<SessionAdapter, 'deleteForUser'>} sessions - Session store, cleared for the user on a reset
 * @param {AdminCredentials} credentials - Name and password
 * @returns {Promise<void>}
 */
export async function seedThroughAdapter(
  users: UserAdapter,
  sessions: Pick<SessionAdapter, 'deleteForUser'>,
  credentials: AdminCredentials,
): Promise<void> {
  const passwordHash = await hashPassword(credentials.password);
  if (await users.findByUsername(credentials.username)) {
    await users.update(credentials.username, {
      passwordHash,
      role: ROLE_ADMIN,
    });
    await sessions.deleteForUser(credentials.username);
    return;
  }

  const now = new Date().toISOString();
  await users.create({
    username: credentials.username,
    passwordHash,
    role: ROLE_ADMIN,
    createdAt: now,
    updatedAt: now,
  });
}

/**
 * Writes the master user into the database `DATABASE_URL` names.
 *
 * @param {AdminCredentials} credentials - Name and password
 * @param {string | undefined} connectionString - Database URL
 * @returns {Promise<void>}
 * @throws {Error} When the URL is unset
 */
export async function seedPostgres(
  credentials: AdminCredentials,
  connectionString: string | undefined,
): Promise<void> {
  if (!connectionString) throw new Error('DATABASE_URL is not set');
  const pool = new pg.Pool({ connectionString, max: 1 });
  try {
    await upsertAdmin(pool, credentials);
  } finally {
    await pool.end();
  }
}

/**
 * Seeds the backend `METADATA_BACKEND` names.
 *
 * @param {NodeJS.ProcessEnv} [env] - Environment to read the backend and URL from
 * @returns {Promise<string>} The backend written to
 * @throws {Error} When the backend is not supported
 */
export async function seedAdmin(
  env: NodeJS.ProcessEnv = process.env,
): Promise<string> {
  const backend = env.METADATA_BACKEND || 'fs';
  const credentials = readAdminCredentials(process.cwd(), env);

  if (backend === 'pg') await seedPostgres(credentials, env.DATABASE_URL);
  else if (backend === 'fs')
    await seedThroughAdapter(fsUserAdapter, fsSessionAdapter, credentials);
  else throw new Error(`Unsupported METADATA_BACKEND: ${backend}`);

  return backend;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  seedAdmin()
    .then((backend) => log.message('Master user written.', { backend }))
    .catch((err: unknown) => {
      log.error('seed-admin failed', {
        error: err instanceof Error ? err.message : String(err),
      });
      process.exit(1);
    });
}
