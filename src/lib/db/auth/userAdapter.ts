/**
 * @fileoverview Contract of the user storage backends.
 *
 * @module lib/db/auth/userAdapter
 * @version 2.0.0
 * @author Typeir
 * @since 2026-03-08
 */

import type { StoredUser } from './schemas';

/**
 * Fields of a user that may change after creation.
 */
export type UserChanges = Partial<Pick<StoredUser, 'passwordHash' | 'role'>>;

/**
 * Persistence of users, keyed by lower-case login name.
 *
 * @property {(username: string) => Promise<StoredUser | null>} findByUsername - Finds a user without regard to case
 * @property {(user: StoredUser) => Promise<void>} create - Stores a new user and rejects a taken name
 * @property {(username: string, changes: UserChanges) => Promise<void>} update - Changes a user and rejects an unknown name
 * @property {() => Promise<StoredUser[]>} listAll - Returns every user, oldest first
 * @property {(username: string) => Promise<void>} delete - Removes a user and rejects an unknown name
 */
export interface UserAdapter {
  findByUsername: (username: string) => Promise<StoredUser | null>;
  create: (user: StoredUser) => Promise<void>;
  update: (username: string, changes: UserChanges) => Promise<void>;
  listAll: () => Promise<StoredUser[]>;
  delete: (username: string) => Promise<void>;
}

/**
 * Error a backend throws when a new user's name is taken.
 */
export class DuplicateUserError extends Error {
  /**
   * Builds the error for a taken name.
   *
   * @param {string} username - The taken name
   */
  constructor(username: string) {
    super(`Username already exists: ${username}`);
    this.name = 'DuplicateUserError';
  }
}

/**
 * Folds a login name to the form the backends key on.
 *
 * @param {string} username - Login name as typed
 * @returns {string} Trimmed lower-case name
 */
export function normalizeUsername(username: string): string {
  return username.trim().toLowerCase();
}
