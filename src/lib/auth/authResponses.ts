/**
 * @fileoverview Shared request parsing and responses of the auth routes.
 *
 * @module lib/auth/authResponses
 * @version 1.1.0
 * @author Typeir
 * @since 2026-12-09
 */

import {
  login,
  LoginRequestSchema,
  type LoginFailure,
  type LoginResponse,
} from '@/lib/db/auth';
import { getClientIp } from '@/lib/security/getClientIp';
import { NextResponse, type NextRequest } from 'next/server';

/**
 * Headers that keep an auth response out of every cache.
 *
 * @type {Record<string, string>}
 */
export const NO_STORE = { 'Cache-Control': 'no-store' };

/**
 * Largest auth request body accepted, in bytes.
 *
 * @type {number}
 */
export const MAX_AUTH_BODY_BYTES = 4096;

/**
 * A parsed JSON body, or the refusal to send instead.
 *
 * @typedef {object} JsonBody
 */
export type JsonBody =
  { ok: true; value: unknown } | { ok: false; response: NextResponse };

/**
 * Builds a JSON error response that no cache keeps.
 *
 * @param {string} error - Message for the client
 * @param {number} status - HTTP status
 * @param {Record<string, string>} [headers] - Extra headers
 * @returns {NextResponse} The response
 */
export function authError(
  error: string,
  status: number,
  headers: Record<string, string> = {},
): NextResponse {
  return NextResponse.json(
    { error },
    { status, headers: { ...NO_STORE, ...headers } },
  );
}

/**
 * Turns a refused login into its response.
 *
 * @param {LoginFailure} failure - Refusal from the auth service
 * @returns {NextResponse} 429 with Retry-After when throttled, else 401
 */
export function loginFailureResponse(failure: LoginFailure): NextResponse {
  if (failure.retryAfter === undefined) return authError(failure.error, 401);
  return authError(failure.error, 429, {
    'Retry-After': String(failure.retryAfter),
  });
}

/**
 * Tells whether the request declares a JSON body.
 *
 * @param {NextRequest} req - Incoming request
 * @returns {boolean} True for `application/json` with any parameters
 */
function isJsonRequest(req: NextRequest): boolean {
  const type = req.headers.get('content-type') ?? '';
  return type.split(';')[0].trim().toLowerCase() === 'application/json';
}

/**
 * Reads the body as text and stops once it passes the limit.
 *
 * @param {NextRequest} req - Incoming request
 * @param {number} limit - Most bytes to accept
 * @returns {Promise<string | null>} The text, or null when the body is too large
 */
async function readCapped(
  req: NextRequest,
  limit: number,
): Promise<string | null> {
  if (!req.body) return '';
  const reader = req.body.getReader();
  const decoder = new TextDecoder();
  let text = '';
  let size = 0;
  for (
    let chunk = await reader.read();
    !chunk.done;
    chunk = await reader.read()
  ) {
    size += chunk.value.byteLength;
    if (size > limit) {
      await reader.cancel();
      return null;
    }
    text += decoder.decode(chunk.value, { stream: true });
  }
  return text + decoder.decode();
}

/**
 * Parses JSON text, giving undefined for anything malformed.
 *
 * @param {string} text - Body text
 * @returns {unknown} The parsed value
 */
function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/**
 * Reads a small JSON body, refusing other media types with 415 and large bodies with 413.
 *
 * @param {NextRequest} req - Incoming request
 * @returns {Promise<JsonBody>} The parsed body, or the response to send
 */
export async function readJsonBody(req: NextRequest): Promise<JsonBody> {
  if (!isJsonRequest(req)) {
    return { ok: false, response: authError('Unsupported media type', 415) };
  }
  const declared = Number(req.headers.get('content-length') ?? 0);
  const text =
    declared > MAX_AUTH_BODY_BYTES
      ? null
      : await readCapped(req, MAX_AUTH_BODY_BYTES);
  if (text === null) {
    return { ok: false, response: authError('Payload too large', 413) };
  }
  return { ok: true, value: parseJson(text) };
}

/**
 * Parses a login body and runs the login.
 *
 * @param {NextRequest} req - Incoming request with a JSON body
 * @param {string | null} [currentToken] - Session token the client already holds
 * @returns {Promise<LoginResponse | NextResponse>} A new session, or the error response to send
 */
export async function loginFromRequest(
  req: NextRequest,
  currentToken?: string | null,
): Promise<LoginResponse | NextResponse> {
  const body = await readJsonBody(req);
  if (!body.ok) return body.response;
  const parsed = LoginRequestSchema.safeParse(body.value);
  if (!parsed.success) return authError('Invalid input', 400);

  try {
    const result = await login(parsed.data, {
      ip: getClientIp(req),
      currentToken,
    });
    return 'error' in result ? loginFailureResponse(result) : result;
  } catch {
    return authError('Service unavailable', 503);
  }
}
