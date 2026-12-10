/**
 * @fileoverview Tests for POST /api/auth/logout.
 * @description Mocks the auth service and checks the Bearer logout responses.
 *
 * @module tests/unit/src/app/api/auth/logout/route.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { POST } from '@/app/api/auth/logout/route';
import { logout } from '@/lib/db/auth';
import { bearerRequest } from '@tests/integration/src/lib/db/auth/support/authRequests';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/db/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/db/auth')>();
  return { ...actual, logout: vi.fn() };
});

vi.mock('@/lib/db/orm/orm', () => ({ getEM: vi.fn() }));

/**
 * Path of the route.
 *
 * @type {string}
 */
const PATH = '/api/auth/logout';

beforeEach(() => {
  vi.mocked(logout).mockReset();
});

describe('POST /api/auth/logout', () => {
  it('revokes the Bearer token and answers 204 without caching', async () => {
    const response = await POST(
      bearerRequest(PATH, 'fake-token', { method: 'POST' }),
    );

    expect(response.status).toBe(204);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(logout).toHaveBeenCalledWith('fake-token');
  });

  it('answers 401 without a Bearer header', async () => {
    const response = await POST(bearerRequest(PATH, null, { method: 'POST' }));

    expect(response.status).toBe(401);
    expect(logout).not.toHaveBeenCalled();
  });

  it('answers 401 to another scheme', async () => {
    const response = await POST(
      bearerRequest(PATH, null, {
        method: 'POST',
        headers: { authorization: 'Basic fake-token' },
      }),
    );

    expect(response.status).toBe(401);
    expect(logout).not.toHaveBeenCalled();
  });

  it('reads the Bearer scheme in any case', async () => {
    const response = await POST(
      bearerRequest(PATH, null, {
        method: 'POST',
        headers: { authorization: 'bearer fake-token' },
      }),
    );

    expect(response.status).toBe(204);
    expect(logout).toHaveBeenCalledWith('fake-token');
  });

  it('answers 401 to a Bearer header without a token', async () => {
    const response = await POST(
      bearerRequest(PATH, null, {
        method: 'POST',
        headers: { authorization: 'Bearer ' },
      }),
    );

    expect(response.status).toBe(401);
    expect(logout).not.toHaveBeenCalled();
  });

  it('answers 503 when the store fails', async () => {
    vi.mocked(logout).mockRejectedValue(new Error('test-down'));

    const response = await POST(
      bearerRequest(PATH, 'fake-token', { method: 'POST' }),
    );

    expect(response.status).toBe(503);
  });
});
