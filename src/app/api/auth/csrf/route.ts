/**
 * @fileoverview Issues the CSRF token a browser needs before it logs in or out.
 *
 * @module app/api/auth/csrf/route
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { NO_STORE } from '@/lib/auth/authResponses';
import { issueCsrfToken } from '@/lib/auth/csrf';
import { CSRF_COOKIE, csrfCookieOptions } from '@/lib/auth/sessionCookie';
import { NextResponse } from 'next/server';

/**
 * GET /api/auth/csrf.
 *
 * @returns {NextResponse} A fresh token in the body and in an httpOnly cookie
 */
export function GET(): NextResponse {
  const token = issueCsrfToken();
  const response = NextResponse.json({ token }, { headers: NO_STORE });
  response.cookies.set(CSRF_COOKIE, token, csrfCookieOptions());
  return response;
}
