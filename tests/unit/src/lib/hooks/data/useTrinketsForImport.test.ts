/**
 * @fileoverview Tests that useTrinketsForImport loads trinkets from GET /api/trinkets and reports loading, error and disabled states.
 * @module tests/unit/src/lib/hooks/data/useTrinketsForImport.test
 */

import { FetchError } from '@/lib/fetch/fetcher';
import { useTrinketsForImport } from '@/lib/hooks/data/useTrinketsForImport';
import { act, renderHook, waitFor } from '@testing-library/react';
import React from 'react';
import { SWRConfig } from 'swr';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type Mock,
} from 'vitest';

const PHOENIX = { slug: 'phoenix-feather', title: 'Phoenix Feather' };
const COMPASS = { slug: 'brass-compass', title: 'Brass Compass' };

/**
 * Builds a JSON HTTP response.
 *
 * @param {unknown} body - Value to encode as the body
 * @param {number} [status] - HTTP status code
 * @returns {Response} Response carrying the encoded body
 */
function jsonResponse(body: unknown, status: number = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

/**
 * Wraps a hook in an isolated SWR cache that never retries.
 *
 * @param {{ children: React.ReactNode }} props - Wrapper props
 * @param {React.ReactNode} props.children - Hook host element
 * @returns {React.ReactElement} SWR provider around the children
 */
function wrapper({ children }: { children: React.ReactNode }) {
  return React.createElement(
    SWRConfig,
    {
      value: {
        provider: () => new Map(),
        dedupingInterval: 0,
        shouldRetryOnError: false,
      },
    },
    children,
  );
}

describe('useTrinketsForImport', () => {
  let fetchMock: Mock<(url: string) => Promise<Response>>;

  beforeEach(() => {
    fetchMock = vi.fn(async () => jsonResponse([PHOENIX, COMPASS]));
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('reports loading with no trinkets before the response arrives', async () => {
    const { result } = renderHook(
      () => useTrinketsForImport({ locale: 'en' }),
      { wrapper },
    );

    expect(result.current.isLoading).toBe(true);
    expect(result.current.trinkets).toEqual([]);
    expect(result.current.error).toBeUndefined();

    await waitFor(() => expect(result.current.isLoading).toBe(false));
  });

  it('returns the trinkets the API sends', async () => {
    const { result } = renderHook(
      () => useTrinketsForImport({ locale: 'en' }),
      { wrapper },
    );

    await waitFor(() =>
      expect(result.current.trinkets).toEqual([PHOENIX, COMPASS]),
    );
    expect(result.current.isLoading).toBe(false);
    expect(result.current.error).toBeUndefined();
  });

  it('requests the trinkets of the given locale', async () => {
    const { result } = renderHook(
      () => useTrinketsForImport({ locale: 'fi' }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe('/api/trinkets?locale=fi');
  });

  it('loads again when the locale changes', async () => {
    fetchMock.mockImplementation(async (url) =>
      jsonResponse(url.endsWith('locale=fi') ? [COMPASS] : [PHOENIX]),
    );
    const { result, rerender } = renderHook(
      ({ locale }: { locale: string }) => useTrinketsForImport({ locale }),
      { wrapper, initialProps: { locale: 'en' } },
    );
    await waitFor(() => expect(result.current.trinkets).toEqual([PHOENIX]));

    rerender({ locale: 'fi' });

    await waitFor(() => expect(result.current.trinkets).toEqual([COMPASS]));
  });

  it('surfaces a failed response as an error and keeps trinkets empty', async () => {
    fetchMock.mockImplementation(async () =>
      jsonResponse({ error: 'boom' }, 500),
    );
    const { result } = renderHook(
      () => useTrinketsForImport({ locale: 'en' }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.error).toBeInstanceOf(FetchError));

    expect(result.current.error).toMatchObject({
      status: 500,
      body: { error: 'boom' },
      url: '/api/trinkets?locale=en',
    });
    expect(result.current.trinkets).toEqual([]);
    expect(result.current.isLoading).toBe(false);
  });

  it('surfaces a network failure as an error', async () => {
    fetchMock.mockImplementation(async () => {
      throw new TypeError('Failed to fetch');
    });
    const { result } = renderHook(
      () => useTrinketsForImport({ locale: 'en' }),
      { wrapper },
    );

    await waitFor(() =>
      expect(result.current.error?.message).toBe('Failed to fetch'),
    );
    expect(result.current.trinkets).toEqual([]);
  });

  it('does not fetch while disabled', () => {
    const { result } = renderHook(
      () => useTrinketsForImport({ locale: 'en', enabled: false }),
      { wrapper },
    );

    expect(result.current.trinkets).toEqual([]);
    expect(result.current.isLoading).toBe(false);
    expect(result.current.error).toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('fetches once it becomes enabled', async () => {
    const { result, rerender } = renderHook(
      ({ enabled }: { enabled: boolean }) =>
        useTrinketsForImport({ locale: 'en', enabled }),
      { wrapper, initialProps: { enabled: false } },
    );
    expect(fetchMock).not.toHaveBeenCalled();

    rerender({ enabled: true });

    await waitFor(() =>
      expect(result.current.trinkets).toEqual([PHOENIX, COMPASS]),
    );
  });

  it('picks up new data when revalidated', async () => {
    fetchMock.mockImplementationOnce(async () => jsonResponse([PHOENIX]));
    const { result } = renderHook(
      () => useTrinketsForImport({ locale: 'en' }),
      { wrapper },
    );
    await waitFor(() => expect(result.current.trinkets).toEqual([PHOENIX]));

    act(() => {
      result.current.revalidate();
    });

    await waitFor(() =>
      expect(result.current.trinkets).toEqual([PHOENIX, COMPASS]),
    );
  });
});
