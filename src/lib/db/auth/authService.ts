/**
 * @fileoverview Login, logout and session checks over swappable stores.
 *
 * @module lib/db/auth/authService
 * @version 3.0.0
 * @author Typeir
 * @since 2026-03-08
 */

import { logger } from '@/lib/logging/logger';
import { authAdapters, type AuthAdapters } from './authAdapterFactory';
import {
  clearLoginFailures,
  lockExhaustedKeys,
  purgeLoginAttempts,
  reserveLoginAttempt,
  type Reservation,
} from './loginThrottle';
import { verifyAgainstDecoy, verifyPassword } from './passwordHasher';
import type {
  LoginRequest,
  LoginResponse,
  SessionPayload,
  StoredUser,
  ValidateResponse,
} from './schemas';
import { issueSession, readSession, revokeSession } from './sessionService';
import { normalizeUsername, type UserAdapter } from './userAdapter';

/**
 * Logger of the auth service.
 *
 * @type {ReturnType<typeof logger.child>}
 */
const log = logger.child({ module: 'AuthService' });

/**
 * The one message for a wrong name and for a wrong password.
 *
 * @type {string}
 */
export const INVALID_CREDENTIALS = 'Invalid username or password';

/**
 * Message for a client that must wait before the next attempt.
 *
 * @type {string}
 */
export const TOO_MANY_ATTEMPTS = 'Too many attempts. Try again later.';

/**
 * Where a login comes from.
 *
 * @property {string} ip - Client address
 * @property {string | null} [currentToken] - Session token the client already holds
 */
export interface LoginContext {
  ip: string;
  currentToken?: string | null;
}

/**
 * A refused login.
 *
 * @property {string} error - Generic message for the client
 * @property {number} [retryAfter] - Seconds to wait, when throttled
 */
export interface LoginFailure {
  error: string;
  retryAfter?: number;
}

/**
 * Stores in use.
 *
 * @type {AuthAdapters}
 */
let adapters: AuthAdapters = authAdapters;

/**
 * Replaces some or all of the stores.
 *
 * @param {Partial<AuthAdapters>} next - Stores to swap in
 * @returns {void}
 */
export function setAuthAdapters(next: Partial<AuthAdapters>): void {
  adapters = { ...adapters, ...next };
}

/**
 * Returns the stores in use.
 *
 * @returns {AuthAdapters} The stores
 */
export function getAuthAdapters(): AuthAdapters {
  return adapters;
}

/**
 * Replaces the user store.
 *
 * @param {UserAdapter} users - User store to use
 * @returns {void}
 */
export function setUserAdapter(users: UserAdapter): void {
  setAuthAdapters({ users });
}

/**
 * Returns the user store in use.
 *
 * @returns {UserAdapter} The user store
 */
export function getUserAdapter(): UserAdapter {
  return adapters.users;
}

/**
 * Refuses a client that must wait.
 *
 * @param {string} ip - Client address
 * @param {number} retryAfter - Seconds to wait
 * @returns {LoginFailure} The refusal
 */
function throttled(ip: string, retryAfter: number): LoginFailure {
  log.warning('Login throttled', { ip, retryAfter });
  return { error: TOO_MANY_ATTEMPTS, retryAfter };
}

/**
 * Refuses wrong credentials and locks every key that reached its limit.
 *
 * @param {Reservation} reservation - The counted attempt
 * @param {string} ip - Client address
 * @param {Date} now - Current time
 * @returns {Promise<LoginFailure>} The refusal
 */
async function refused(
  reservation: Reservation,
  ip: string,
  now: Date,
): Promise<LoginFailure> {
  const locked = await lockExhaustedKeys(adapters.attempts, reservation, now);
  log.warning(locked ? 'Login locked' : 'Login refused', { ip });
  return { error: INVALID_CREDENTIALS };
}

/**
 * Opens a fresh session for checked credentials.
 *
 * @param {StoredUser} user - The signed-in user
 * @param {Reservation} reservation - The counted attempt
 * @param {LoginContext} context - Client address and any session it holds
 * @param {Date} now - Current time
 * @returns {Promise<LoginResponse>} The new session
 */
async function openSession(
  user: StoredUser,
  reservation: Reservation,
  context: LoginContext,
  now: Date,
): Promise<LoginResponse> {
  await clearLoginFailures(adapters.attempts, reservation);
  if (context.currentToken) {
    await revokeSession(adapters.sessions, context.currentToken);
  }
  await adapters.sessions.deleteExpired(now.toISOString());
  await purgeLoginAttempts(adapters.attempts, now);

  const { token, session } = await issueSession(
    adapters.sessions,
    normalizeUsername(user.username),
    now,
  );
  log.message('Login succeeded', { ip: context.ip });
  return {
    token,
    expiresAt: session.expiresAt,
    user: { username: user.username, role: user.role },
  };
}

/**
 * Counts the attempt, checks the name and password, then opens a fresh session.
 *
 * @param {LoginRequest} credentials - Name and password as typed
 * @param {LoginContext} context - Client address and any session it holds
 * @returns {Promise<LoginResponse | LoginFailure>} A new session, or a generic refusal
 */
export async function login(
  credentials: LoginRequest,
  context: LoginContext,
): Promise<LoginResponse | LoginFailure> {
  const now = new Date();
  const subject = {
    username: normalizeUsername(credentials.username),
    ip: context.ip,
  };

  const reservation = await reserveLoginAttempt(
    adapters.attempts,
    subject,
    now,
  );
  if (reservation.retryAfter > 0) {
    return throttled(context.ip, reservation.retryAfter);
  }

  const user = await adapters.users.findByUsername(subject.username);
  const matches = user
    ? await verifyPassword(credentials.password, user.passwordHash)
    : await verifyAgainstDecoy(credentials.password);

  return user && matches
    ? openSession(user, reservation, context, now)
    : refused(reservation, context.ip, now);
}

/**
 * Resolves a session token to its user.
 *
 * @param {string} token - Session token
 * @returns {Promise<ValidateResponse>} The user when the session is live and its owner still exists
 */
export async function validateSessionToken(
  token: string,
): Promise<ValidateResponse> {
  const invalid = { valid: false, error: 'Invalid session token' };
  const session = await readSession(adapters.sessions, token, new Date());
  if (!session) return invalid;

  const user = await adapters.users.findByUsername(session.username);
  if (!user) {
    await revokeSession(adapters.sessions, token);
    return invalid;
  }

  return { valid: true, session: { username: user.username, role: user.role } };
}

/**
 * Resolves the user behind a session token.
 *
 * @param {string | null | undefined} token - Session token, if any
 * @returns {Promise<SessionPayload | null>} The user, or null
 */
export async function sessionFromToken(
  token: string | null | undefined,
): Promise<SessionPayload | null> {
  if (!token) return null;
  return (await validateSessionToken(token)).session ?? null;
}

/**
 * Reads the token of an Authorization header with the Bearer scheme in any case.
 *
 * @param {string | null} authHeader - Raw header value
 * @returns {string | null} The token, or null when the header holds none
 */
export function readBearerToken(authHeader: string | null): string | null {
  return /^bearer +(\S+)$/i.exec(authHeader ?? '')?.[1] ?? null;
}

/**
 * Resolves the user behind a Bearer authorization header.
 *
 * @param {string | null} authHeader - Raw header value
 * @returns {Promise<SessionPayload | null>} The user, or null
 */
export async function extractSession(
  authHeader: string | null,
): Promise<SessionPayload | null> {
  return sessionFromToken(readBearerToken(authHeader));
}

/**
 * Ends the session of a token.
 *
 * @param {string} token - Session token
 * @returns {Promise<void>}
 */
export async function logout(token: string): Promise<void> {
  await revokeSession(adapters.sessions, token);
}
