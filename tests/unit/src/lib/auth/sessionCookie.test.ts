/**
 * @fileoverview Tests for the names and attributes of the auth cookies.
 * @description Checks the `__Host-` names and the attributes of the session, CSRF and deleting cookies.
 *
 * @module tests/unit/src/lib/auth/sessionCookie.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import {
  CSRF_COOKIE,
  CSRF_HEADER,
  csrfCookieOptions,
  expiredCookieOptions,
  SESSION_COOKIE,
  sessionCookieOptions,
} from '@/lib/auth/sessionCookie';
import { describe, expect, it } from 'vitest';

describe('cookie names', () => {
  it('prefixes both cookies with __Host-', () => {
    expect(SESSION_COOKIE).toBe('__Host-ik_session');
    expect(CSRF_COOKIE).toBe('__Host-ik_csrf');
  });

  it('names the CSRF header in lower case', () => {
    expect(CSRF_HEADER).toBe('x-csrf-token');
  });
});

describe('sessionCookieOptions', () => {
  it('is httpOnly, secure, lax, site-wide and ends with the session', () => {
    expect(sessionCookieOptions('2026-12-09T20:00:00.000Z')).toEqual({
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
      expires: new Date('2026-12-09T20:00:00.000Z'),
    });
  });

  it('sets no domain', () => {
    expect(sessionCookieOptions('2026-12-09T20:00:00.000Z')).not.toHaveProperty(
      'domain',
    );
  });
});

describe('csrfCookieOptions', () => {
  it('is httpOnly, secure, strict, site-wide and lasts the browser session', () => {
    expect(csrfCookieOptions()).toEqual({
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      path: '/',
    });
  });
});

describe('expiredCookieOptions', () => {
  it('deletes with a zero max age and the same scope', () => {
    expect(expiredCookieOptions()).toEqual({
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 0,
    });
  });

  it('deletes the CSRF cookie with the Strict attribute it was set with', () => {
    expect(expiredCookieOptions('strict')).toEqual({
      ...csrfCookieOptions(),
      maxAge: 0,
    });
  });

  it('returns a new object each call', () => {
    expect(expiredCookieOptions()).not.toBe(expiredCookieOptions());
  });
});
