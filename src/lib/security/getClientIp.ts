/**
 * @fileoverview Client IP extraction behind the Cloudflare tunnel.
 * @description Trusts only the address the nearest proxy wrote.
 *
 * @module lib/security/getClientIp
 * @version 2.0.0
 * @author Typeir
 * @since 2026-04-08
 */

import type { NextRequest } from 'next/server';

/**
 * Returns a trimmed header value, or null when it is absent or blank.
 *
 * @param {NextRequest} req - Incoming request
 * @param {string} name - Header name
 * @returns {string | null} The trimmed value
 */
function headerValue(req: NextRequest, name: string): string | null {
  return req.headers.get(name)?.trim() || null;
}

/**
 * Returns the last `x-forwarded-for` hop, which the nearest proxy appended.
 *
 * @param {NextRequest} req - Incoming request
 * @returns {string | null} The hop, or null when there is none
 */
function lastForwardedHop(req: NextRequest): string | null {
  const hops = (req.headers.get('x-forwarded-for') ?? '')
    .split(',')
    .map((hop) => hop.trim())
    .filter(Boolean);
  return hops.at(-1) ?? null;
}

/**
 * Extracts the client address from the first trusted header present.
 *
 * @param {NextRequest} req - Incoming Next.js request
 * @returns {string} Client IP address or `'unknown'`
 */
export function getClientIp(req: NextRequest): string {
  return (
    headerValue(req, 'cf-connecting-ip') ??
    lastForwardedHop(req) ??
    headerValue(req, 'x-real-ip') ??
    'unknown'
  );
}
