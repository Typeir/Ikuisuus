/**
 * @fileoverview Picks the auth storage backends from `METADATA_BACKEND`.
 *
 * @module lib/db/auth/authAdapterFactory
 * @version 3.0.0
 * @author Typeir
 * @since 2026-03-11
 */

import { fsLoginAttemptAdapter } from './fsLoginAttemptAdapter';
import { fsSessionAdapter } from './fsSessionAdapter';
import { fsUserAdapter } from './fsUserAdapter';
import type { LoginAttemptAdapter } from './loginAttemptAdapter';
import { postgresLoginAttemptAdapter } from './postgresLoginAttemptAdapter';
import { postgresSessionAdapter } from './postgresSessionAdapter';
import { postgresUserAdapter } from './postgresUserAdapter';
import type { SessionAdapter } from './sessionAdapter';
import type { UserAdapter } from './userAdapter';

/**
 * The three stores the auth service needs.
 *
 * @property {UserAdapter} users - User storage
 * @property {SessionAdapter} sessions - Session storage
 * @property {LoginAttemptAdapter} attempts - Failed-login storage
 */
export interface AuthAdapters {
  users: UserAdapter;
  sessions: SessionAdapter;
  attempts: LoginAttemptAdapter;
}

/**
 * Stores of each supported backend.
 *
 * @type {Record<string, AuthAdapters>}
 */
const BACKENDS: Record<string, AuthAdapters> = {
  pg: {
    users: postgresUserAdapter,
    sessions: postgresSessionAdapter,
    attempts: postgresLoginAttemptAdapter,
  },
  fs: {
    users: fsUserAdapter,
    sessions: fsSessionAdapter,
    attempts: fsLoginAttemptAdapter,
  },
};

/**
 * Resolves the stores of a backend.
 *
 * @param {string} [backend] - Backend name, `fs` when omitted or empty
 * @returns {AuthAdapters} Stores of that backend
 * @throws {Error} When the backend is not supported
 */
export function resolveAuthAdapters(backend?: string): AuthAdapters {
  const name = backend || 'fs';
  if (!Object.hasOwn(BACKENDS, name)) {
    throw new Error(`Unsupported auth backend: ${name}`);
  }
  return BACKENDS[name];
}

/**
 * Stores of the backend `METADATA_BACKEND` names.
 *
 * @type {AuthAdapters}
 */
export const authAdapters = resolveAuthAdapters(process.env.METADATA_BACKEND);

/**
 * User storage of the active backend.
 *
 * @type {UserAdapter}
 */
export const userAdapter = authAdapters.users;
