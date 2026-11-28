/**
 * @fileoverview Tests that POST /api/resolve-preview-path maps a content kind and slug to a library path.
 * @module tests/unit/src/app/api/resolve-preview-path/route.test
 */

import { POST } from '@/app/api/resolve-preview-path/route';
import { CONTENT_SUBDIRS } from '@/lib/constants/contentPaths';
import { describe, expect, it } from 'vitest';

const ENDPOINT = 'http://localhost/api/resolve-preview-path';

/**
 * Builds a POST request carrying a raw body string.
 *
 * @param {string} body - Raw request body
 * @returns {Request} Request aimed at the endpoint
 */
function rawRequest(body: string): Request {
  return new Request(ENDPOINT, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body,
  });
}

/**
 * Builds a POST request carrying a JSON-encoded payload.
 *
 * @param {unknown} payload - Value to encode as the body
 * @returns {Request} Request aimed at the endpoint
 */
function jsonRequest(payload: unknown): Request {
  return rawRequest(JSON.stringify(payload));
}

describe('POST /api/resolve-preview-path', () => {
  it.each(Object.entries(CONTENT_SUBDIRS))(
    'resolves kind %s under %s',
    async (kind, prefix) => {
      const res = await POST(jsonRequest({ kind, slug: 'ember-wolf' }));

      expect(res.status).toBe(200);
      await expect(res.json()).resolves.toEqual({
        path: `${prefix}/ember-wolf`,
      });
    },
  );

  it('keeps a nested slug intact', async () => {
    const res = await POST(
      jsonRequest({ kind: 'world', slug: 'regions/north/keep' }),
    );

    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({
      path: 'world/regions/north/keep',
    });
  });

  it('sends specializations to the vocations directory', async () => {
    const res = await POST(
      jsonRequest({ kind: 'specializations', slug: 'duelist' }),
    );

    await expect(res.json()).resolves.toEqual({
      path: 'character-creation/vocations/duelist',
    });
  });

  it.each([
    ['kind is missing', { slug: 'ember-wolf' }],
    ['slug is missing', { kind: 'monsters' }],
    ['kind is empty', { kind: '', slug: 'ember-wolf' }],
    ['slug is empty', { kind: 'monsters', slug: '' }],
    ['the body is an empty object', {}],
  ])('answers 400 when %s', async (_label, payload) => {
    const res = await POST(jsonRequest(payload));

    expect(res.status).toBe(400);
    await expect(res.json()).resolves.toEqual({
      error: 'kind and slug required',
    });
  });

  it('answers 400 when the body is not JSON', async () => {
    const res = await POST(rawRequest('not json'));

    expect(res.status).toBe(400);
    await expect(res.json()).resolves.toEqual({
      error: 'kind and slug required',
    });
  });

  it('answers 400 when the body is empty', async () => {
    const res = await POST(new Request(ENDPOINT, { method: 'POST' }));

    expect(res.status).toBe(400);
    await expect(res.json()).resolves.toEqual({
      error: 'kind and slug required',
    });
  });

  it('answers 400 and names the kind when it is unknown', async () => {
    const res = await POST(jsonRequest({ kind: 'dragons', slug: 'smaug' }));

    expect(res.status).toBe(400);
    await expect(res.json()).resolves.toEqual({
      error: 'Unknown kind: dragons',
    });
  });

  it('treats kind as case sensitive', async () => {
    const res = await POST(jsonRequest({ kind: 'Monsters', slug: 'smaug' }));

    expect(res.status).toBe(400);
    await expect(res.json()).resolves.toEqual({
      error: 'Unknown kind: Monsters',
    });
  });

  it.each([['constructor'], ['toString'], ['__proto__'], ['hasOwnProperty']])(
    'answers 400 for the inherited object key %s',
    async (kind) => {
      const res = await POST(jsonRequest({ kind, slug: 'ember-wolf' }));

      expect(res.status).toBe(400);
      await expect(res.json()).resolves.toEqual({
        error: `Unknown kind: ${kind}`,
      });
    },
  );

  it.each([['null'], ['42'], ['"monsters"'], ['[]']])(
    'answers 400 instead of throwing for the JSON body %s',
    async (body) => {
      const res = await POST(rawRequest(body));

      expect(res.status).toBe(400);
      await expect(res.json()).resolves.toEqual({
        error: 'kind and slug required',
      });
    },
  );

  it.each([
    [{ kind: 'monsters', slug: { a: 1 } }],
    [{ kind: 'monsters', slug: 7 }],
    [{ kind: ['monsters'], slug: 'ember-wolf' }],
    [{ kind: true, slug: 'ember-wolf' }],
  ])('answers 400 when kind or slug is not a string: %j', async (payload) => {
    const res = await POST(jsonRequest(payload));

    expect(res.status).toBe(400);
    await expect(res.json()).resolves.toEqual({
      error: 'kind and slug required',
    });
  });
});
