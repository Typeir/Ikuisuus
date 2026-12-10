/**
 * @fileoverview Tests for GET and POST /api/auth/users.
 * @description Mocks the auth service and checks admin gating, hash stripping and every refusal.
 *
 * @module tests/unit/src/app/api/auth/users/route.test
 * @version 2.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { GET, POST } from '@/app/api/auth/users/route';
import { createUser, extractSession, getUserAdapter } from '@/lib/db/auth';
import { DuplicateUserError, type UserAdapter } from '@/lib/db/auth/userAdapter';
import { bearerRequest } from '@tests/integration/src/lib/db/auth/support/authRequests';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/db/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/db/auth')>();
  return {
    ...actual,
    createUser: vi.fn(),
    extractSession: vi.fn(),
    getUserAdapter: vi.fn(),
  };
});

vi.mock('@/lib/db/orm/orm', () => ({ getEM: vi.fn() }));

/**
 * Path of the route.
 *
 * @type {string}
 */
const PATH = '/api/auth/users';

/**
 * A stored user with its hash.
 *
 * @type {object}
 */
const STORED = {
  username: 'example-b',
  passwordHash: 'fake-hash',
  role: 2,
  createdAt: '2026-12-09T00:00:00.000Z',
  updatedAt: '2026-12-09T00:00:00.000Z',
};

/**
 * A valid create-user body.
 *
 * @type {object}
 */
const NEW_USER = { username: 'example-b', password: 'test-password-long' };

/**
 * Listing the GET reads.
 *
 * @type {object}
 */
const listAll = vi.fn<UserAdapter['listAll']>();

/**
 * User store the route receives.
 *
 * @type {UserAdapter}
 */
const ADAPTER: UserAdapter = {
  findByUsername: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  listAll,
  delete: vi.fn(),
};

/**
 * Sends a request as a user of a role, or anonymously.
 *
 * @param {(req: Request) => Promise<Response>} handler - Route handler
 * @param {number | null} role - Role of the caller, null for none
 * @param {string} [rawBody] - Body for a POST
 * @returns {Promise<Response>} The response
 */
async function call(
  handler: typeof GET | typeof POST,
  role: number | null,
  rawBody?: string,
): Promise<Response> {
  vi.mocked(extractSession).mockResolvedValue(
    role === null ? null : { username: 'example-a', role },
  );
  const method = rawBody === undefined ? 'GET' : 'POST';
  return handler(bearerRequest(PATH, 'fake-token', { method, rawBody }));
}

beforeEach(() => {
  vi.clearAllMocks();
  listAll.mockResolvedValue([STORED]);
  vi.mocked(getUserAdapter).mockReturnValue(ADAPTER);
  vi.mocked(createUser).mockResolvedValue(STORED);
});

describe('GET /api/auth/users', () => {
  it('answers 401 without a session', async () => {
    expect((await call(GET, null)).status).toBe(401);
    expect(listAll).not.toHaveBeenCalled();
  });

  it('answers 403 to a plain user', async () => {
    expect((await call(GET, 2)).status).toBe(403);
    expect(listAll).not.toHaveBeenCalled();
  });

  it('answers 403 to roles other than the integer 1', async () => {
    const role: unknown = '1';
    for (const value of [3, 0, role as number]) {
      expect((await call(GET, value)).status).toBe(403);
    }
  });

  it('lists users without their hashes to an admin', async () => {
    const response = await call(GET, 1);

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    await expect(response.json()).resolves.toEqual([
      {
        username: STORED.username,
        role: STORED.role,
        createdAt: STORED.createdAt,
        updatedAt: STORED.updatedAt,
      },
    ]);
  });

  it('answers 503 when the session check fails', async () => {
    vi.mocked(extractSession).mockRejectedValue(new Error('test-down'));

    const response = await GET(bearerRequest(PATH, 'fake-token'));

    expect(response.status).toBe(503);
  });

  it('answers 503 when the listing fails', async () => {
    listAll.mockRejectedValue(new Error('test-down'));

    expect((await call(GET, 1)).status).toBe(503);
  });
});

describe('POST /api/auth/users', () => {
  it('answers 401 without a session', async () => {
    expect((await call(POST, null, JSON.stringify(NEW_USER))).status).toBe(401);
    expect(createUser).not.toHaveBeenCalled();
  });

  it('answers 403 to a plain user', async () => {
    expect((await call(POST, 2, JSON.stringify(NEW_USER))).status).toBe(403);
    expect(createUser).not.toHaveBeenCalled();
  });

  it('answers 503 when the session check fails', async () => {
    vi.mocked(extractSession).mockRejectedValue(new Error('test-down'));

    const response = await POST(
      bearerRequest(PATH, 'fake-token', {
        method: 'POST',
        json: NEW_USER,
      }),
    );

    expect(response.status).toBe(503);
  });

  it('answers 400 to a body that is not JSON', async () => {
    const response = await call(POST, 1, '{');

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: 'Invalid input: expected object, received undefined',
    });
    expect(createUser).not.toHaveBeenCalled();
  });

  it('answers 400 with the schema message', async () => {
    const response = await call(
      POST,
      1,
      JSON.stringify({ ...NEW_USER, password: 'test-short' }),
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: 'Password must be at least 12 characters',
    });
  });

  it('creates a plain user by default and returns it without the hash', async () => {
    const response = await call(POST, 1, JSON.stringify(NEW_USER));

    expect(response.status).toBe(201);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(createUser).toHaveBeenCalledWith({ ...NEW_USER, role: 2 });
    const body = (await response.json()) as Record<string, unknown>;
    expect(body).not.toHaveProperty('passwordHash');
    expect(body.username).toBe('example-b');
  });

  it('answers 409 when the name is taken', async () => {
    vi.mocked(createUser).mockRejectedValue(new DuplicateUserError('example-b'));

    const response = await call(POST, 1, JSON.stringify(NEW_USER));

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toEqual({
      error: 'Username already exists',
    });
  });

  it('answers 503, not 409, when the store fails for any other reason', async () => {
    vi.mocked(createUser).mockRejectedValue(
      new Error('Username already exists: but not the typed error'),
    );

    const response = await call(POST, 1, JSON.stringify(NEW_USER));

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({
      error: 'Service unavailable',
    });
  });

  it('joins every schema message when several fields fail', async () => {
    const response = await call(
      POST,
      1,
      JSON.stringify({ username: '', password: 'test-short' }),
    );

    expect(response.status).toBe(400);
    const { error } = (await response.json()) as { error: string };
    expect(error.split('; ').length).toBeGreaterThan(1);
    expect(error).toContain('Password must be at least 12 characters');
  });

  it('answers 415 to a body not declared as JSON, before any session check', async () => {
    vi.mocked(extractSession).mockResolvedValue({ username: 'a', role: 1 });

    const response = await POST(
      bearerRequest(PATH, 'fake-token', {
        method: 'POST',
        json: NEW_USER,
        headers: { 'content-type': 'text/plain' },
      }),
    );

    expect(response.status).toBe(415);
    expect(extractSession).not.toHaveBeenCalled();
    expect(createUser).not.toHaveBeenCalled();
  });

  it('answers 413 to an oversized body, before any session check', async () => {
    vi.mocked(extractSession).mockResolvedValue({ username: 'a', role: 1 });

    const response = await POST(
      bearerRequest(PATH, 'fake-token', {
        method: 'POST',
        json: { ...NEW_USER, password: `test-${'x'.repeat(5000)}` },
      }),
    );

    expect(response.status).toBe(413);
    expect(extractSession).not.toHaveBeenCalled();
    expect(createUser).not.toHaveBeenCalled();
  });

  it('answers 413 to a declared length over the limit', async () => {
    const response = await POST(
      bearerRequest(PATH, 'fake-token', {
        method: 'POST',
        json: NEW_USER,
        headers: { 'content-length': '4097' },
      }),
    );

    expect(response.status).toBe(413);
    expect(extractSession).not.toHaveBeenCalled();
  });
});
