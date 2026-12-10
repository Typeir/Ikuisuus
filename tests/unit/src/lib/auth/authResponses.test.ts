/**
 * @fileoverview Tests for the shared parsing and responses of the auth routes.
 * @description Mocks the login service and checks status, headers and bodies.
 *
 * @module tests/unit/src/lib/auth/authResponses.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import {
  authError,
  loginFailureResponse,
  loginFromRequest,
  MAX_AUTH_BODY_BYTES,
  NO_STORE,
  readJsonBody,
} from '@/lib/auth/authResponses';
import { login } from '@/lib/db/auth';
import { NextRequest, NextResponse } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/db/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/db/auth')>();
  return { ...actual, login: vi.fn() };
});

vi.mock('@/lib/db/orm/orm', () => ({ getEM: vi.fn() }));

/**
 * A successful login result.
 *
 * @type {object}
 */
const SUCCESS = {
  token: 'fake-token',
  expiresAt: '2026-12-09T20:00:00.000Z',
  user: { username: 'example-a', role: 2 },
};

/**
 * Builds a login request.
 *
 * @param {string} body - Raw body
 * @param {Record<string, string>} [headers] - Extra headers
 * @returns {NextRequest} The request
 */
function request(
  body: string,
  headers: Record<string, string> = {},
): NextRequest {
  return new NextRequest('https://example.test/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body,
  });
}

beforeEach(() => {
  vi.mocked(login).mockReset();
});

describe('authError', () => {
  it('sends a JSON error that no cache keeps', async () => {
    const response = authError('test-message', 418);

    expect(response.status).toBe(418);
    expect(response.headers.get('cache-control')).toBe('no-store');
    await expect(response.json()).resolves.toEqual({ error: 'test-message' });
  });

  it('adds extra headers', () => {
    expect(NO_STORE).toEqual({ 'Cache-Control': 'no-store' });
    expect(
      authError('x', 429, { 'Retry-After': '9' }).headers.get('retry-after'),
    ).toBe('9');
  });
});

describe('loginFailureResponse', () => {
  it('answers 401 to a plain refusal', async () => {
    const response = loginFailureResponse({ error: 'test-refused' });

    expect(response.status).toBe(401);
    expect(response.headers.has('retry-after')).toBe(false);
  });

  it('answers 429 with Retry-After to a throttled refusal', () => {
    const response = loginFailureResponse({ error: 'x', retryAfter: 0 });

    expect(response.status).toBe(429);
    expect(response.headers.get('retry-after')).toBe('0');
  });
});

/**
 * Builds a POST request whose body arrives in the given chunks.
 *
 * @param {Uint8Array[]} chunks - Body chunks
 * @param {Record<string, string>} [headers] - Headers
 * @returns {NextRequest} The request
 */
function streamed(
  chunks: Uint8Array[],
  headers: Record<string, string> = { 'content-type': 'application/json' },
): NextRequest {
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(chunk);
      controller.close();
    },
  });
  return new NextRequest('https://example.test/api/auth/login', {
    method: 'POST',
    headers,
    body,
    duplex: 'half',
  });
}

describe('readJsonBody', () => {
  it('caps bodies at 4096 bytes', () => {
    expect(MAX_AUTH_BODY_BYTES).toBe(4096);
  });

  it('parses a JSON body with any media type parameters', async () => {
    const result = await readJsonBody(
      request('{"a":1}', { 'content-type': 'Application/JSON; charset=utf-8' }),
    );

    expect(result).toEqual({ ok: true, value: { a: 1 } });
  });

  it('answers 415 to a request without a Content-Type header', async () => {
    const bare = new NextRequest('https://example.test/api/auth/login', {
      method: 'POST',
    });

    const result = await readJsonBody(bare);

    expect(result.ok ? 0 : result.response.status).toBe(415);
  });

  it('answers 415 to a missing or other media type', async () => {
    for (const type of [
      'text/plain',
      'application/x-www-form-urlencoded',
      'application/jsonx',
      '',
    ]) {
      const result = await readJsonBody(
        request('{}', { 'content-type': type }),
      );
      expect(result.ok ? 0 : result.response.status).toBe(415);
    }
  });

  it('answers 413 when Content-Length declares too much, without reading', async () => {
    const req = request('{}', { 'content-length': '4097' });
    const read = vi.spyOn(req, 'body', 'get');

    const result = await readJsonBody(req);

    expect(result.ok ? 0 : result.response.status).toBe(413);
    expect(read).not.toHaveBeenCalled();
  });

  it('answers 413 when the stream passes the limit whatever the header says', async () => {
    const chunk = new Uint8Array(3000).fill(0x20);

    const result = await readJsonBody(
      streamed([chunk, chunk], {
        'content-type': 'application/json',
        'content-length': '10',
      }),
    );

    expect(result.ok ? 0 : result.response.status).toBe(413);
  });

  it('accepts a body of exactly the limit', async () => {
    const text = `"${'x'.repeat(MAX_AUTH_BODY_BYTES - 2)}"`;

    const result = await readJsonBody(request(text));

    expect(result).toEqual({ ok: true, value: 'x'.repeat(4094) });
  });

  it('decodes a character split across chunks', async () => {
    const bytes = new TextEncoder().encode('{"name":"ä"}');
    const split = bytes.indexOf(0xc3) + 1;

    const result = await readJsonBody(
      streamed([bytes.slice(0, split), bytes.slice(split)]),
    );

    expect(result).toEqual({ ok: true, value: { name: 'ä' } });
  });

  it('gives undefined for an empty or malformed body', async () => {
    const empty = new NextRequest('https://example.test/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
    });

    await expect(readJsonBody(empty)).resolves.toEqual({
      ok: true,
      value: undefined,
    });
    await expect(readJsonBody(request('{bad'))).resolves.toEqual({
      ok: true,
      value: undefined,
    });
  });
});

describe('loginFromRequest', () => {
  it('returns the login result with the client address and held token', async () => {
    vi.mocked(login).mockResolvedValue(SUCCESS);

    const result = await loginFromRequest(
      request('{"username":"example-a","password":"test-pw"}', {
        'x-forwarded-for': '192.0.2.9, 10.0.0.1',
      }),
      'fake-held',
    );

    expect(result).toEqual(SUCCESS);
    expect(login).toHaveBeenCalledWith(
      { username: 'example-a', password: 'test-pw' },
      { ip: '10.0.0.1', currentToken: 'fake-held' },
    );
  });

  it('refuses a body that is not declared as JSON before any login', async () => {
    const result = (await loginFromRequest(
      request('{"username":"a","password":"test-pw"}', {
        'content-type': 'text/plain',
      }),
    )) as NextResponse;

    expect(result.status).toBe(415);
    expect(login).not.toHaveBeenCalled();
  });

  it('refuses an oversized body before any login', async () => {
    const result = (await loginFromRequest(
      request(`{"username":"a","password":"${'x'.repeat(5000)}"}`),
    )) as NextResponse;

    expect(result.status).toBe(413);
    expect(login).not.toHaveBeenCalled();
  });

  it('answers 400 to a body that is not JSON', async () => {
    const result = await loginFromRequest(request('{not json'));

    expect(result).toBeInstanceOf(NextResponse);
    expect((result as NextResponse).status).toBe(400);
    expect(login).not.toHaveBeenCalled();
  });

  it('answers 400 to JSON that is not a login body', async () => {
    for (const body of ['[]', 'null', '"x"', '42', '{"username":"a"}']) {
      const result = await loginFromRequest(request(body));
      expect((result as NextResponse).status).toBe(400);
    }
    expect(login).not.toHaveBeenCalled();
  });

  it('maps a refusal to its response', async () => {
    vi.mocked(login).mockResolvedValue({
      error: 'test-refused',
      retryAfter: 5,
    });

    const result = (await loginFromRequest(
      request('{"username":"a","password":"test-pw"}'),
    )) as NextResponse;

    expect(result.status).toBe(429);
    await expect(result.json()).resolves.toEqual({ error: 'test-refused' });
  });

  it('answers 503 when the service fails', async () => {
    vi.mocked(login).mockRejectedValue(new Error('test-store-down'));

    const result = (await loginFromRequest(
      request('{"username":"a","password":"test-pw"}'),
    )) as NextResponse;

    expect(result.status).toBe(503);
    await expect(result.json()).resolves.toEqual({
      error: 'Service unavailable',
    });
  });
});
