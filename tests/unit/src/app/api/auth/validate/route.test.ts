/**
 * @fileoverview Tests for GET /api/auth/validate.
 * @description Mocks the auth service and checks the valid, invalid and failing answers.
 *
 * @module tests/unit/src/app/api/auth/validate/route.test
 * @version 2.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { GET } from '@/app/api/auth/validate/route';
import { extractSession } from '@/lib/db/auth';
import { bearerRequest } from '@tests/integration/src/lib/db/auth/support/authRequests';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/db/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/db/auth')>();
  return { ...actual, extractSession: vi.fn() };
});

vi.mock('@/lib/db/orm/orm', () => ({ getEM: vi.fn() }));

/**
 * Path of the route.
 *
 * @type {string}
 */
const PATH = '/api/auth/validate';

beforeEach(() => {
  vi.mocked(extractSession).mockReset();
});

describe('GET /api/auth/validate', () => {
  it('returns the user of a live token', async () => {
    vi.mocked(extractSession).mockResolvedValue({ username: 'a', role: 2 });

    const response = await GET(bearerRequest(PATH, 'fake-token'));

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    await expect(response.json()).resolves.toEqual({
      valid: true,
      session: { username: 'a', role: 2 },
    });
    expect(extractSession).toHaveBeenCalledWith('Bearer fake-token');
  });

  it('answers 401 to a missing or dead token', async () => {
    vi.mocked(extractSession).mockResolvedValue(null);

    const response = await GET(bearerRequest(PATH, null));

    expect(response.status).toBe(401);
    expect(response.headers.get('cache-control')).toBe('no-store');
    await expect(response.json()).resolves.toEqual({
      valid: false,
      error: 'Invalid or missing session token',
    });
    expect(extractSession).toHaveBeenCalledWith(null);
  });

  it('answers 503 when the store fails', async () => {
    vi.mocked(extractSession).mockRejectedValue(new Error('test-down'));

    const response = await GET(bearerRequest(PATH, 'fake-token'));

    expect(response.status).toBe(503);
  });
});
