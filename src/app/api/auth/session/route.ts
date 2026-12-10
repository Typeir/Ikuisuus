/**
 * @fileoverview Cookie session of the browser, opened by login and closed by logout.
 *
 * @module app/api/auth/session/route
 * @version 1.1.0
 * @author Typeir
 * @since 2026-12-09
 */

import {
  authError,
  loginFromRequest,
  NO_STORE,
} from '@/lib/auth/authResponses';
import { passesCsrf } from '@/lib/auth/csrf';
import {
  CSRF_COOKIE,
  expiredCookieOptions,
  SESSION_COOKIE,
  sessionCookieOptions,
} from '@/lib/auth/sessionCookie';
import { logout, sessionFromToken } from '@/lib/db/auth';
import { NextResponse, type NextRequest } from 'next/server';

/**
 * GET /api/auth/session.
 *
 * @param {NextRequest} req - Incoming request
 * @returns {Promise<NextResponse>} The signed-in user, or 401
 */
export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    const token = req.cookies.get(SESSION_COOKIE)?.value;
    const user = await sessionFromToken(token);
    if (!user) return authError('Not signed in', 401);
    return NextResponse.json({ user }, { headers: NO_STORE });
  } catch {
    return authError('Service unavailable', 503);
  }
}

/**
 * POST /api/auth/session, the browser login.
 *
 * @param {NextRequest} req - Request with a JSON body of name and password
 * @returns {Promise<NextResponse>} The user and a fresh session cookie, never the token
 */
export async function POST(req: NextRequest): Promise<NextResponse> {
  if (!passesCsrf(req)) return authError('Forbidden', 403);

  const result = await loginFromRequest(
    req,
    req.cookies.get(SESSION_COOKIE)?.value,
  );
  if (result instanceof NextResponse) return result;

  const response = NextResponse.json(
    { user: result.user },
    { headers: NO_STORE },
  );
  response.cookies.set(
    SESSION_COOKIE,
    result.token,
    sessionCookieOptions(result.expiresAt),
  );
  response.cookies.set(CSRF_COOKIE, '', expiredCookieOptions('strict'));
  return response;
}

/**
 * DELETE /api/auth/session, the browser logout.
 *
 * @param {NextRequest} req - Incoming request
 * @returns {Promise<NextResponse>} 204 with the session cookie removed
 */
export async function DELETE(req: NextRequest): Promise<NextResponse> {
  if (!passesCsrf(req)) return authError('Forbidden', 403);

  const token = req.cookies.get(SESSION_COOKIE)?.value;
  try {
    if (token) await logout(token);
  } catch {
    return authError('Service unavailable', 503);
  }

  const response = new NextResponse(null, { status: 204, headers: NO_STORE });
  response.cookies.set(SESSION_COOKIE, '', expiredCookieOptions());
  response.cookies.set(CSRF_COOKIE, '', expiredCookieOptions('strict'));
  return response;
}
