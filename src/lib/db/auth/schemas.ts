/**
 * @fileoverview Zod schemas and types of the user auth system.
 *
 * @module lib/db/auth/schemas
 * @version 2.0.0
 * @author Typeir
 * @since 2026-03-08
 */

import { z } from 'zod';

/**
 * Role of a user who may open the labs and manage users.
 *
 * @type {number}
 */
export const ROLE_ADMIN = 1;

/**
 * Role of a user who may sign in and submit edits.
 *
 * @type {number}
 */
export const ROLE_GUY = 2;

/**
 * A role stored as a plain positive integer.
 */
export const UserRole = z.number().int().positive();

/**
 * A role value.
 */
export type UserRole = z.infer<typeof UserRole>;

/**
 * Tells whether a role is the admin role.
 *
 * @param {UserRole} role - Role to test
 * @returns {boolean} True for the admin role
 */
export function isAdmin(role: UserRole): boolean {
  return role === ROLE_ADMIN;
}

/**
 * Login name rules shared by stored users and new users.
 */
const Username = z
  .string()
  .min(3, 'Username must be at least 3 characters')
  .max(32, 'Username must be at most 32 characters')
  .regex(
    /^[a-zA-Z0-9_-]+$/,
    'Username must be alphanumeric with hyphens or underscores',
  );

/**
 * User record as the storage backend holds it.
 *
 * @property {string} username - Login name, unique without regard to case
 * @property {string} passwordHash - Argon2id hash in PHC string format
 * @property {UserRole} role - Access level
 * @property {string} createdAt - ISO-8601 creation time
 * @property {string} updatedAt - ISO-8601 time of the last change
 */
export const StoredUserSchema = z.object({
  username: Username,
  passwordHash: z.string().startsWith('$argon2id$'),
  role: UserRole,
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

/**
 * A stored user.
 */
export type StoredUser = z.infer<typeof StoredUserSchema>;

/**
 * Body a client sends to log in.
 *
 * @property {string} username - Login name
 * @property {string} password - Plain-text password
 */
export const LoginRequestSchema = z.object({
  username: z.string().min(1, 'Username is required').max(64),
  password: z.string().min(1, 'Password is required').max(256),
});

/**
 * A login request body.
 */
export type LoginRequest = z.infer<typeof LoginRequestSchema>;

/**
 * What a signed-in client may know about its user.
 *
 * @property {string} username - Login name
 * @property {UserRole} role - Access level
 */
export const SessionPayloadSchema = z.object({
  username: z.string().min(1),
  role: UserRole,
});

/**
 * The user behind a session.
 */
export type SessionPayload = z.infer<typeof SessionPayloadSchema>;

/**
 * Body of a successful login.
 *
 * @property {string} token - Opaque session token
 * @property {string} expiresAt - ISO-8601 time the session ends at the latest
 * @property {SessionPayload} user - The signed-in user
 */
export const LoginResponseSchema = z.object({
  token: z.string().min(1),
  expiresAt: z.string().datetime(),
  user: SessionPayloadSchema,
});

/**
 * A login response body.
 */
export type LoginResponse = z.infer<typeof LoginResponseSchema>;

/**
 * Body for creating a user.
 *
 * @property {string} username - Login name
 * @property {string} password - Plain-text password
 * @property {UserRole} [role] - Access level, the plain user role when omitted
 */
export const CreateUserRequestSchema = z.object({
  username: Username,
  password: z
    .string()
    .min(12, 'Password must be at least 12 characters')
    .max(256, 'Password must be at most 256 characters'),
  role: UserRole.default(ROLE_GUY),
});

/**
 * A create-user request body.
 */
export type CreateUserRequest = z.infer<typeof CreateUserRequestSchema>;

/**
 * Body of the validate endpoint.
 *
 * @property {boolean} valid - Whether the session token is good
 * @property {SessionPayload} [session] - The user, when valid
 * @property {string} [error] - Reason, when invalid
 */
export const ValidateResponseSchema = z.object({
  valid: z.boolean(),
  session: SessionPayloadSchema.optional(),
  error: z.string().optional(),
});

/**
 * A validate response body.
 */
export type ValidateResponse = z.infer<typeof ValidateResponseSchema>;
