/**
 * @fileoverview Public surface of the auth module.
 *
 * @module lib/db/auth/index
 * @version 2.0.0
 * @author Typeir
 * @since 2026-03-08
 */

export {
  extractSession,
  getAuthAdapters,
  getUserAdapter,
  INVALID_CREDENTIALS,
  login,
  logout,
  readBearerToken,
  sessionFromToken,
  setAuthAdapters,
  setUserAdapter,
  TOO_MANY_ATTEMPTS,
  validateSessionToken,
} from './authService';
export type { LoginContext, LoginFailure } from './authService';

export { changePassword, createUser, deleteUser } from './userAccounts';

export { hashPassword, verifyPassword } from './passwordHasher';

export type {
  CreateUserRequest,
  LoginRequest,
  LoginResponse,
  SessionPayload,
  StoredUser,
  UserRole,
  ValidateResponse,
} from './schemas';

export {
  CreateUserRequestSchema,
  isAdmin,
  LoginRequestSchema,
  LoginResponseSchema,
  ROLE_ADMIN,
  ROLE_GUY,
  SessionPayloadSchema,
  StoredUserSchema,
  ValidateResponseSchema,
} from './schemas';

export { DuplicateUserError } from './userAdapter';
export type { UserAdapter } from './userAdapter';
