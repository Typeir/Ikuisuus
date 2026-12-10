/**
 * @fileoverview Names and attributes of the session and CSRF cookies.
 *
 * @module lib/auth/sessionCookie
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

/**
 * Cookie that carries the session token.
 *
 * @type {string}
 */
export const SESSION_COOKIE = '__Host-ik_session';

/**
 * Cookie that carries the CSRF token.
 *
 * @type {string}
 */
export const CSRF_COOKIE = '__Host-ik_csrf';

/**
 * Request header that repeats the CSRF token.
 *
 * @type {string}
 */
export const CSRF_HEADER = 'x-csrf-token';

/**
 * Request header in which the middleware passes the labs path to the layout guard.
 *
 * @type {string}
 */
export const LABS_PATH_HEADER = 'x-ik-labs-path';

/**
 * Attributes of a cookie this module sets.
 *
 * @property {true} httpOnly - Hidden from scripts
 * @property {true} secure - Sent over HTTPS only
 * @property {'lax' | 'strict'} sameSite - Cross-site sending rule
 * @property {'/'} path - Whole site, as the `__Host-` prefix requires
 * @property {Date} [expires] - End of life, a browser-session cookie when omitted
 * @property {number} [maxAge] - Seconds to live, zero to delete
 */
export interface AuthCookieOptions {
  httpOnly: true;
  secure: true;
  sameSite: 'lax' | 'strict';
  path: '/';
  expires?: Date;
  maxAge?: number;
}

/**
 * Attributes every auth cookie shares.
 *
 * @type {Pick<AuthCookieOptions, 'httpOnly' | 'secure' | 'path'>}
 */
const BASE = { httpOnly: true, secure: true, path: '/' } as const;

/**
 * Attributes of the session cookie.
 *
 * @param {string} expiresAt - ISO-8601 time the session ends at the latest
 * @returns {AuthCookieOptions} Cookie attributes
 */
export function sessionCookieOptions(expiresAt: string): AuthCookieOptions {
  return { ...BASE, sameSite: 'lax', expires: new Date(expiresAt) };
}

/**
 * Attributes of the CSRF cookie.
 *
 * @returns {AuthCookieOptions} Cookie attributes
 */
export function csrfCookieOptions(): AuthCookieOptions {
  return { ...BASE, sameSite: 'strict' };
}

/**
 * Attributes that delete an auth cookie.
 *
 * @param {'lax' | 'strict'} [sameSite] - SameSite value the cookie was set with
 * @returns {AuthCookieOptions} Cookie attributes
 */
export function expiredCookieOptions(
  sameSite: 'lax' | 'strict' = 'lax',
): AuthCookieOptions {
  return { ...BASE, sameSite, maxAge: 0 };
}
