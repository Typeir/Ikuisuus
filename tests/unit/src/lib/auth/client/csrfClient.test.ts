/**
 * @fileoverview Unit tests for the browser session helpers.
 *
 * @module tests/unit/src/lib/auth/client/csrfClient.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import {
  CSRF_ROUTE,
  fetchWithCsrf,
  loadPage,
  SESSION_ROUTE,
} from '@/lib/auth/client/csrfClient';
import { CSRF_HEADER } from '@/lib/auth/sessionCookie';
import { afterEach, describe, expect, it, vi } from 'vitest';

describe('fetchWithCsrf', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends the issued token with the guarded request', async () => {
    const guarded = new Response(null, { status: 204 });
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ token: 'test-csrf-token' }))
      .mockResolvedValueOnce(guarded);
    vi.stubGlobal('fetch', fetchMock);

    const response = await fetchWithCsrf(SESSION_ROUTE, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
    });

    expect(response).toBe(guarded);
    expect(fetchMock).toHaveBeenNthCalledWith(1, CSRF_ROUTE, {
      credentials: 'same-origin',
      cache: 'no-store',
    });
    const [url, init] = fetchMock.mock.calls[1] as [string, RequestInit];
    const headers = new Headers(init.headers);
    expect(url).toBe(SESSION_ROUTE);
    expect(init.method).toBe('DELETE');
    expect(init.credentials).toBe('same-origin');
    expect(headers.get(CSRF_HEADER)).toBe('test-csrf-token');
    expect(headers.get('Content-Type')).toBe('application/json');
  });

  it('returns the token failure without sending the guarded request', async () => {
    const failed = new Response(null, { status: 503 });
    const fetchMock = vi.fn().mockResolvedValueOnce(failed);
    vi.stubGlobal('fetch', fetchMock);

    const response = await fetchWithCsrf(SESSION_ROUTE, { method: 'POST' });

    expect(response).toBe(failed);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('loadPage', () => {
  it('navigates the window to the path', () => {
    loadPage('#test-destination');

    expect(window.location.hash).toBe('#test-destination');
  });
});
