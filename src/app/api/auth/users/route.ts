/**
 * @fileoverview Lists and creates users, for admins only.
 *
 * @module app/api/auth/users/route
 * @version 2.1.0
 * @author Typeir
 * @since 2026-03-08
 */

import { authError, NO_STORE, readJsonBody } from '@/lib/auth/authResponses';
import {
  createUser,
  CreateUserRequestSchema,
  DuplicateUserError,
  extractSession,
  getUserAdapter,
  isAdmin,
  type StoredUser,
} from '@/lib/db/auth';
import { NextResponse, type NextRequest } from 'next/server';

/**
 * Refuses a request that does not come from an admin.
 *
 * @param {NextRequest} req - Incoming request
 * @returns {Promise<NextResponse | null>} The refusal, or null for an admin
 */
async function refuseNonAdmin(req: NextRequest): Promise<NextResponse | null> {
  const session = await extractSession(req.headers.get('authorization'));
  if (!session) return authError('Unauthorized', 401);
  if (!isAdmin(session.role)) return authError('Admin access required', 403);
  return null;
}

/**
 * Strips the password hash from a user.
 *
 * @param {StoredUser} user - Stored user
 * @returns {Omit<StoredUser, 'passwordHash'>} The fields a client may see
 */
function publicUser(user: StoredUser): Omit<StoredUser, 'passwordHash'> {
  const { username, role, createdAt, updatedAt } = user;
  return { username, role, createdAt, updatedAt };
}

/**
 * GET /api/auth/users.
 *
 * @param {NextRequest} req - Request with an admin's Bearer token
 * @returns {Promise<NextResponse>} Every user without its hash
 */
export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    const refusal = await refuseNonAdmin(req);
    if (refusal) return refusal;

    const users = await getUserAdapter().listAll();
    return NextResponse.json(users.map(publicUser), { headers: NO_STORE });
  } catch {
    return authError('Service unavailable', 503);
  }
}

/**
 * POST /api/auth/users.
 *
 * @param {NextRequest} req - Request with an admin's Bearer token and a new user
 * @returns {Promise<NextResponse>} The created user without its hash
 */
export async function POST(req: NextRequest): Promise<NextResponse> {
  const body = await readJsonBody(req);
  if (!body.ok) return body.response;

  try {
    const refusal = await refuseNonAdmin(req);
    if (refusal) return refusal;
  } catch {
    return authError('Service unavailable', 503);
  }

  const parsed = CreateUserRequestSchema.safeParse(body.value);
  if (!parsed.success) {
    const message = parsed.error.issues.map((issue) => issue.message);
    return authError(message.join('; '), 400);
  }

  try {
    const user = await createUser(parsed.data);
    return NextResponse.json(publicUser(user), {
      status: 201,
      headers: NO_STORE,
    });
  } catch (error) {
    if (error instanceof DuplicateUserError) {
      return authError('Username already exists', 409);
    }
    return authError('Service unavailable', 503);
  }
}
