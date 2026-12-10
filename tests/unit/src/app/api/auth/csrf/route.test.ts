/**
 * @fileoverview Tests for GET /api/auth/csrf.
 * @description Checks the token body, the matching strict cookie and the no-store header.
 *
 * @module tests/unit/src/app/api/auth/csrf/route.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { GET } from '@/app/api/auth/csrf/route';
import { CSRF_COOKIE } from '@/lib/auth/sessionCookie';
import { cookieOf } from '@tests/integration/src/lib/db/auth/support/authRequests';
import { describe, expect, it } from 'vitest';

describe('GET /api/auth/csrf', () => {
  it('returns a fresh token in the body and the same token in a cookie', async () => {
    const response = GET();
    const { token } = (await response.json()) as { token: string };

    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(cookieOf(response, CSRF_COOKIE)?.value).toBe(token);
  });

  it('sets the cookie httpOnly, secure, strict and site-wide', () => {
    const cookie = cookieOf(GET(), CSRF_COOKIE);

    expect(cookie?.attributes.has('httponly')).toBe(true);
    expect(cookie?.attributes.has('secure')).toBe(true);
    expect(cookie?.attributes.get('samesite')).toBe('strict');
    expect(cookie?.attributes.get('path')).toBe('/');
    expect(cookie?.attributes.has('domain')).toBe(false);
  });

  it('keeps the response out of caches', () => {
    expect(GET().headers.get('cache-control')).toBe('no-store');
  });

  it('issues a different token per call', async () => {
    const first = (await GET().json()) as { token: string };
    const second = (await GET().json()) as { token: string };

    expect(first.token).not.toBe(second.token);
  });
});
