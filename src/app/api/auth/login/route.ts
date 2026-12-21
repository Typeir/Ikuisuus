/**
 * @fileoverview Token login for clients that send the session as a Bearer header.
 *
 * @module app/api/auth/login/route
 * @version 2.0.0
 * @author Typeir
 * @since 2026-03-08
 */

import { loginFromRequest, NO_STORE } from '@/lib/auth/authResponses';
import { NextResponse, type NextRequest } from 'next/server';

/**
 * POST /api/auth/login.
 *
 * @param {NextRequest} req - Request with a JSON body of name and password
 * @returns {Promise<NextResponse>} The session token, its end and the user, or a generic refusal
 */
export async function POST(req: NextRequest): Promise<NextResponse> {
  const result = await loginFromRequest(req);
  if (result instanceof NextResponse) return result;
  return NextResponse.json(result, { headers: NO_STORE });
}
