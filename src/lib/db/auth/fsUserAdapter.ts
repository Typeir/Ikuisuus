/**
 * @fileoverview User storage on the filesystem backend.
 *
 * @module lib/db/auth/fsUserAdapter
 * @version 3.0.0
 * @author Typeir
 * @since 2026-04-08
 */

import { createFsJsonStore } from './fsJsonStore';
import type { StoredUser } from './schemas';
import {
  DuplicateUserError,
  normalizeUsername,
  type UserAdapter,
} from './userAdapter';

/**
 * File of users inside the runtime directory.
 *
 * @type {ReturnType<typeof createFsJsonStore<StoredUser>>}
 */
const store = createFsJsonStore<StoredUser>('users.json');

/**
 * Finds the position of a user in a list.
 *
 * @param {StoredUser[]} users - Users to search
 * @param {string} username - Login name in any case
 * @returns {number} Index, or -1 when absent
 */
function indexOfUser(users: StoredUser[], username: string): number {
  const key = normalizeUsername(username);
  return users.findIndex((user) => normalizeUsername(user.username) === key);
}

/**
 * Finds the position of a user that must exist.
 *
 * @param {StoredUser[]} users - Users to search
 * @param {string} username - Login name in any case
 * @returns {number} Index
 * @throws {Error} When the user is absent
 */
function indexOfKnown(users: StoredUser[], username: string): number {
  const index = indexOfUser(users, username);
  if (index === -1) throw new Error(`User not found: ${username}`);
  return index;
}

/**
 * User adapter over `.meta/runtime/users.json`.
 *
 * @type {UserAdapter}
 */
export const fsUserAdapter: UserAdapter = {
  findByUsername: async (username) => {
    const users = await store.read();
    return users[indexOfUser(users, username)] ?? null;
  },

  create: (user) =>
    store.update((users) => {
      if (indexOfUser(users, user.username) !== -1) {
        throw new DuplicateUserError(user.username);
      }
      return { rows: [...users, user], result: undefined };
    }),

  update: (username, changes) =>
    store.update((users) => {
      const index = indexOfKnown(users, username);
      const updatedAt = new Date().toISOString();
      const rows = users.map((user, position) =>
        position === index ? { ...user, ...changes, updatedAt } : user,
      );
      return { rows, result: undefined };
    }),

  listAll: () => store.read(),

  delete: (username) =>
    store.update((users) => {
      const index = indexOfKnown(users, username);
      const rows = users.filter((_, position) => position !== index);
      return { rows, result: undefined };
    }),
};
