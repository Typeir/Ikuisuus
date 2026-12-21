/**
 * @fileoverview Tells a Bearer client whether its session is still live.
 *
 * @module app/api/auth/validate/route
 * @version 2.0.0
 * @author Typeir
 * @since 2026-03-08
 */

import { authError, NO_STORE } from '@/lib/auth/authResponses';
import { extractSession } from '@/lib/db/auth';
import { NextResponse, type NextRequest } from 'next/server';

/**
 * GET /api/auth/validate.
 *
 * @param {NextRequest} req - Request with an `Authorization: Bearer` header
 * @returns {Promise<NextResponse>} The user when valid, else 401
 */
export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    const session = await extractSession(req.headers.get('authorization'));
    if (!session) {
      return NextResponse.json(
        { valid: false, error: 'Invalid or missing session token' },
        { status: 401, headers: NO_STORE },
      );
    }
    return NextResponse.json({ valid: true, session }, { headers: NO_STORE });
  } catch {
    return authError('Service unavailable', 503);
  }
}
