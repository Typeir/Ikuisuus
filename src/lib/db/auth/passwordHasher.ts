/**
 * @fileoverview Argon2id password hashing and verification.
 *
 * @module lib/db/auth/passwordHasher
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { hash, verify } from '@node-rs/argon2';
import { randomBytes } from 'crypto';

/**
 * Numeric id of the Argon2id variant in `@node-rs/argon2`.
 *
 * @type {number}
 */
export const ARGON2ID = 2;

/**
 * Argon2id cost parameters at the OWASP minimum of 19 MiB and two passes.
 *
 * @type {object}
 */
export const ARGON2_OPTIONS = {
  algorithm: ARGON2ID,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
} as const;

/**
 * Hash that no password matches, made once per process.
 *
 * @type {Promise<string> | undefined}
 */
let decoyHash: Promise<string> | undefined;

/**
 * Hashes a password with Argon2id and a fresh random salt.
 *
 * @param {string} password - Plain-text password
 * @returns {Promise<string>} Hash in PHC string format
 */
export function hashPassword(password: string): Promise<string> {
  return hash(password, ARGON2_OPTIONS);
}

/**
 * Checks a password against a stored hash.
 *
 * @param {string} password - Plain-text password
 * @param {string} storedHash - Hash in PHC string format
 * @returns {Promise<boolean>} True on a match, false on a mismatch or a malformed hash
 */
export async function verifyPassword(
  password: string,
  storedHash: string,
): Promise<boolean> {
  try {
    return await verify(storedHash, password);
  } catch {
    return false;
  }
}

/**
 * Spends the time of one real verification, for a login whose user does not exist.
 *
 * @param {string} password - Plain-text password
 * @returns {Promise<false>} Always false
 */
export async function verifyAgainstDecoy(password: string): Promise<false> {
  decoyHash ??= hashPassword(randomBytes(32).toString('base64url'));
  await verifyPassword(password, await decoyHash);
  return false;
}
