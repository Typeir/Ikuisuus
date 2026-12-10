/**
 * @fileoverview Ends the session of a Bearer token.
 *
 * @module app/api/auth/logout/route
 * @version 1.1.0
 * @author Typeir
 * @since 2026-12-09
 */

import { authError, NO_STORE } from '@/lib/auth/authResponses';
import { logout, readBearerToken } from '@/lib/db/auth';
import { NextResponse, type NextRequest } from 'next/server';

/**
 * POST /api/auth/logout.
 *
 * @param {NextRequest} req - Request with an `Authorization: Bearer` header
 * @returns {Promise<NextResponse>} 204 whether or not the token was live
 */
export async function POST(req: NextRequest): Promise<NextResponse> {
  const token = readBearerToken(req.headers.get('authorization'));
  if (!token) return authError('Unauthorized', 401);

  try {
    await logout(token);
  } catch {
    return authError('Service unavailable', 503);
  }
  return new NextResponse(null, { status: 204, headers: NO_STORE });
}
