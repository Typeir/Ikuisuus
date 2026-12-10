/**
 * @fileoverview Tests for GET, POST and DELETE /api/auth/session.
 * @description Mocks the auth service and drives the cookie login, check and logout.
 *
 * @module tests/unit/src/app/api/auth/session/route.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { DELETE, GET, POST } from '@/app/api/auth/session/route';
import { CSRF_COOKIE, SESSION_COOKIE } from '@/lib/auth/sessionCookie';
import { login, logout, sessionFromToken } from '@/lib/db/auth';
import {
  browserRequest,
  cookieOf,
  setCookies,
} from '@tests/integration/src/lib/db/auth/support/authRequests';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/db/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/db/auth')>();
  return {
    ...actual,
    login: vi.fn(),
    logout: vi.fn(),
    sessionFromToken: vi.fn(),
  };
});

vi.mock('@/lib/db/orm/orm', () => ({ getEM: vi.fn() }));

/**
 * Path of the route.
 *
 * @type {string}
 */
const PATH = '/api/auth/session';

/**
 * A valid login body.
 *
 * @type {object}
 */
const BODY = { username: 'example-a', password: 'test-password-ok' };

/**
 * A successful login result.
 *
 * @type {object}
 */
const SUCCESS = {
  token: 'fake-session-token',
  expiresAt: '2026-12-09T20:00:00.000Z',
  user: { username: 'example-a', role: 2 },
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(login).mockResolvedValue(SUCCESS);
  vi.mocked(logout).mockResolvedValue(undefined);
});

describe('GET /api/auth/session', () => {
  it('returns the user of the session cookie', async () => {
    vi.mocked(sessionFromToken).mockResolvedValue(SUCCESS.user);

    const response = await GET(
      browserRequest(PATH, { cookies: { [SESSION_COOKIE]: 'fake-a' } }),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    await expect(response.json()).resolves.toEqual({ user: SUCCESS.user });
    expect(sessionFromToken).toHaveBeenCalledWith('fake-a');
  });

  it('answers 401 without a live session', async () => {
    vi.mocked(sessionFromToken).mockResolvedValue(null);

    const response = await GET(browserRequest(PATH));

    expect(response.status).toBe(401);
    expect(sessionFromToken).toHaveBeenCalledWith(undefined);
  });

  it('answers 503 when the store fails', async () => {
    vi.mocked(sessionFromToken).mockRejectedValue(new Error('test-down'));

    expect((await GET(browserRequest(PATH))).status).toBe(503);
  });
});

describe('POST /api/auth/session', () => {
  it('sets the session cookie and returns only the user', async () => {
    const response = await POST(
      browserRequest(PATH, { method: 'POST', json: BODY }),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    await expect(response.json()).resolves.toEqual({ user: SUCCESS.user });
    const session = cookieOf(response, SESSION_COOKIE);
    expect(session?.value).toBe(SUCCESS.token);
    expect(session?.attributes.get('expires')).toBe(
      new Date(SUCCESS.expiresAt).toUTCString(),
    );
    expect(session?.attributes.get('samesite')).toBe('lax');
  });

  it('expires the used CSRF cookie with the Strict attribute it was set with', async () => {
    const response = await POST(
      browserRequest(PATH, { method: 'POST', json: BODY }),
    );

    const csrf = cookieOf(response, CSRF_COOKIE);
    expect(csrf?.attributes.get('max-age')).toBe('0');
    expect(csrf?.attributes.get('samesite')).toBe('strict');
  });

  it('hands the held session token to the login for rotation', async () => {
    await POST(
      browserRequest(PATH, {
        method: 'POST',
        json: BODY,
        cookies: { [SESSION_COOKIE]: 'fake-old' },
      }),
    );

    expect(login).toHaveBeenCalledWith(BODY, {
      ip: '198.51.100.7',
      currentToken: 'fake-old',
    });
  });

  it('answers 403 to a request that fails CSRF, before reading the body', async () => {
    const response = await POST(
      browserRequest(PATH, {
        method: 'POST',
        json: BODY,
        headers: { origin: 'https://evil.example' },
      }),
    );

    expect(response.status).toBe(403);
    expect(login).not.toHaveBeenCalled();
  });

  it('passes a refusal through without cookies', async () => {
    vi.mocked(login).mockResolvedValue({ error: 'test-refused' });

    const response = await POST(
      browserRequest(PATH, { method: 'POST', json: BODY }),
    );

    expect(response.status).toBe(401);
    expect(setCookies(response)).toEqual([]);
  });
});

describe('DELETE /api/auth/session', () => {
  it('revokes the session and deletes both cookies', async () => {
    const response = await DELETE(
      browserRequest(PATH, {
        method: 'DELETE',
        cookies: { [SESSION_COOKIE]: 'fake-a' },
      }),
    );

    expect(response.status).toBe(204);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(logout).toHaveBeenCalledWith('fake-a');
    for (const name of [SESSION_COOKIE, CSRF_COOKIE]) {
      expect(cookieOf(response, name)?.attributes.get('max-age')).toBe('0');
    }
    expect(cookieOf(response, SESSION_COOKIE)?.attributes.get('samesite')).toBe(
      'lax',
    );
    expect(cookieOf(response, CSRF_COOKIE)?.attributes.get('samesite')).toBe(
      'strict',
    );
  });

  it('answers 204 without a session cookie and revokes nothing', async () => {
    const response = await DELETE(browserRequest(PATH, { method: 'DELETE' }));

    expect(response.status).toBe(204);
    expect(logout).not.toHaveBeenCalled();
  });

  it('answers 403 to a request that fails CSRF', async () => {
    const response = await DELETE(
      browserRequest(PATH, {
        method: 'DELETE',
        cookies: { [SESSION_COOKIE]: 'fake-a' },
        headers: { 'x-csrf-token': null },
      }),
    );

    expect(response.status).toBe(403);
    expect(logout).not.toHaveBeenCalled();
  });

  it('answers 503 when the store fails', async () => {
    vi.mocked(logout).mockRejectedValue(new Error('test-down'));

    const response = await DELETE(
      browserRequest(PATH, {
        method: 'DELETE',
        cookies: { [SESSION_COOKIE]: 'fake-a' },
      }),
    );

    expect(response.status).toBe(503);
    expect(setCookies(response)).toEqual([]);
  });
});
