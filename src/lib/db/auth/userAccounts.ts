/**
 * @fileoverview Creates, deletes and re-keys users, ending their sessions where trust changes.
 *
 * @module lib/db/auth/userAccounts
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { logger } from '@/lib/logging/logger';
import { getAuthAdapters } from './authService';
import { hashPassword } from './passwordHasher';
import type { CreateUserRequest, StoredUser } from './schemas';
import { normalizeUsername } from './userAdapter';

/**
 * Logger of the user accounts.
 *
 * @type {ReturnType<typeof logger.child>}
 */
const log = logger.child({ module: 'UserAccounts' });

/**
 * Creates a user with an Argon2id password hash and drops any session left under its name.
 *
 * @param {CreateUserRequest} input - Validated name, password and role
 * @returns {Promise<StoredUser>} The stored user
 * @throws {DuplicateUserError} When the name is taken
 */
export async function createUser(
  input: CreateUserRequest,
): Promise<StoredUser> {
  const { users, sessions } = getAuthAdapters();
  const now = new Date().toISOString();
  const user: StoredUser = {
    username: normalizeUsername(input.username),
    passwordHash: await hashPassword(input.password),
    role: input.role,
    createdAt: now,
    updatedAt: now,
  };

  await users.create(user);
  await sessions.deleteForUser(user.username);
  log.message('User created', { username: user.username, role: user.role });
  return user;
}

/**
 * Deletes a user and every session it holds.
 *
 * @param {string} username - Login name in any case
 * @returns {Promise<void>}
 * @throws {Error} When the user does not exist
 */
export async function deleteUser(username: string): Promise<void> {
  const { users, sessions } = getAuthAdapters();
  const key = normalizeUsername(username);
  await users.delete(key);
  await sessions.deleteForUser(key);
  log.message('User deleted', { username: key });
}

/**
 * Replaces a user's password and ends every session it holds.
 *
 * @param {string} username - Login name in any case
 * @param {string} password - New plain-text password
 * @returns {Promise<void>}
 * @throws {Error} When the user does not exist
 */
export async function changePassword(
  username: string,
  password: string,
): Promise<void> {
  const { users, sessions } = getAuthAdapters();
  const key = normalizeUsername(username);
  await users.update(key, { passwordHash: await hashPassword(password) });
  await sessions.deleteForUser(key);
  log.message('Password changed', { username: key });
}
