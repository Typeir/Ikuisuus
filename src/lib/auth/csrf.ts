/**
 * @fileoverview CSRF defence by origin check and double-submit token.
 *
 * @module lib/auth/csrf
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { createHash, randomBytes, timingSafeEqual } from 'crypto';
import type { NextRequest } from 'next/server';
import { CSRF_COOKIE, CSRF_HEADER } from './sessionCookie';

/**
 * Random bytes in a CSRF token.
 *
 * @type {number}
 */
const TOKEN_BYTES = 32;

/**
 * Makes a CSRF token.
 *
 * @returns {string} Random URL-safe token
 */
export function issueCsrfToken(): string {
  return randomBytes(TOKEN_BYTES).toString('base64url');
}

/**
 * Compares two strings in constant time.
 *
 * @param {string} left - First string
 * @param {string} right - Second string
 * @returns {boolean} True when equal
 */
export function constantTimeEqual(left: string, right: string): boolean {
  const digest = (value: string): Buffer =>
    createHash('sha256').update(value).digest();
  return timingSafeEqual(digest(left), digest(right));
}

/**
 * Tells whether a request comes from a page of this site.
 *
 * @param {NextRequest} req - Incoming request
 * @returns {boolean} True when the Origin host is this host and no fetch metadata says otherwise
 */
export function isSameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get('origin');
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  if (!origin || !host || !URL.canParse(origin)) return false;

  const site = req.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin') return false;

  return new URL(origin).host === host;
}

/**
 * Tells whether a state-changing request passes the CSRF defence.
 *
 * @param {NextRequest} req - Incoming request
 * @returns {boolean} True when same-origin and the header token equals the cookie token
 */
export function passesCsrf(req: NextRequest): boolean {
  const cookieToken = req.cookies.get(CSRF_COOKIE)?.value;
  const headerToken = req.headers.get(CSRF_HEADER);
  if (!isSameOrigin(req) || !cookieToken || !headerToken) return false;
  return constantTimeEqual(cookieToken, headerToken);
}
