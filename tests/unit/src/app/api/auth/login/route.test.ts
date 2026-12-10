/**
 * @fileoverview Tests for POST /api/auth/login.
 * @description Mocks the auth service and checks the token response and every refusal.
 *
 * @module tests/unit/src/app/api/auth/login/route.test
 * @version 2.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { POST } from '@/app/api/auth/login/route';
import { login } from '@/lib/db/auth';
import {
  bearerRequest,
  setCookies,
} from '@tests/integration/src/lib/db/auth/support/authRequests';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/db/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/db/auth')>();
  return { ...actual, login: vi.fn() };
});

vi.mock('@/lib/db/orm/orm', () => ({ getEM: vi.fn() }));

/**
 * Path of the route.
 *
 * @type {string}
 */
const PATH = '/api/auth/login';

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

/**
 * Posts a body to the route.
 *
 * @param {object} options - Body options for the request builder
 * @returns {Promise<Response>} The response
 */
function post(options: { json?: unknown; rawBody?: string }): Promise<Response> {
  return POST(bearerRequest(PATH, null, { method: 'POST', ...options }));
}

beforeEach(() => {
  vi.mocked(login).mockReset();
});

describe('POST /api/auth/login', () => {
  it('returns the token, its end and the user without caching', async () => {
    vi.mocked(login).mockResolvedValue(SUCCESS);

    const response = await post({ json: BODY });

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    await expect(response.json()).resolves.toEqual(SUCCESS);
  });

  it('sets no cookie and rotates no held session', async () => {
    vi.mocked(login).mockResolvedValue(SUCCESS);

    const response = await post({ json: BODY });

    expect(setCookies(response)).toEqual([]);
    expect(login).toHaveBeenCalledWith(BODY, {
      ip: '198.51.100.7',
      currentToken: undefined,
    });
  });

  it('answers 401 with the generic message', async () => {
    vi.mocked(login).mockResolvedValue({ error: 'test-refused' });

    const response = await post({ json: BODY });

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({ error: 'test-refused' });
  });

  it('answers 429 with Retry-After when throttled', async () => {
    vi.mocked(login).mockResolvedValue({ error: 'x', retryAfter: 120 });

    const response = await post({ json: BODY });

    expect(response.status).toBe(429);
    expect(response.headers.get('retry-after')).toBe('120');
  });

  it('answers 400 to bad input without calling the service', async () => {
    for (const rawBody of ['{', '[]', '{"username":"a"}']) {
      expect((await post({ rawBody })).status).toBe(400);
    }
    expect(login).not.toHaveBeenCalled();
  });

  it('answers 503 when the store fails', async () => {
    vi.mocked(login).mockRejectedValue(new Error('test-down'));

    expect((await post({ json: BODY })).status).toBe(503);
  });

  it('answers 415 to a body not declared as JSON without calling the service', async () => {
    const response = await POST(
      bearerRequest(PATH, null, {
        method: 'POST',
        json: BODY,
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
      }),
    );

    expect(response.status).toBe(415);
    expect(login).not.toHaveBeenCalled();
  });

  it('answers 413 to an oversized body without calling the service', async () => {
    const response = await post({
      json: { ...BODY, password: `test-${'x'.repeat(5000)}` },
    });

    expect(response.status).toBe(413);
    expect(login).not.toHaveBeenCalled();
  });

  it('takes the client address from the rightmost forwarded hop', async () => {
    vi.mocked(login).mockResolvedValue(SUCCESS);

    await POST(
      bearerRequest(PATH, null, {
        method: 'POST',
        json: BODY,
        headers: { 'x-forwarded-for': '203.0.113.66, 198.51.100.7' },
      }),
    );

    expect(login).toHaveBeenCalledWith(BODY, {
      ip: '198.51.100.7',
      currentToken: undefined,
    });
  });
});
