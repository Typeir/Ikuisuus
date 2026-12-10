/**
 * @fileoverview Tests for the origin check and double-submit CSRF defence.
 * @description Builds NextRequest instances with chosen Origin, host, fetch-metadata and token headers.
 *
 * @module tests/unit/src/lib/auth/csrf.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import {
  constantTimeEqual,
  isSameOrigin,
  issueCsrfToken,
  passesCsrf,
} from '@/lib/auth/csrf';
import { timingSafeEqual } from 'crypto';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('crypto', async (importOriginal) => {
  const actual = await importOriginal<typeof import('crypto')>();
  return { ...actual, timingSafeEqual: vi.fn(actual.timingSafeEqual) };
});

/**
 * Builds a request with exactly the given headers.
 *
 * @param {Record<string, string>} headers - Request headers
 * @returns {NextRequest} The request
 */
function request(headers: Record<string, string>): NextRequest {
  return new NextRequest('https://example.test/api/auth/session', {
    method: 'POST',
    headers,
  });
}

/**
 * Headers of a same-origin request with matching tokens.
 *
 * @type {Record<string, string>}
 */
const GOOD = {
  origin: 'https://example.test',
  host: 'example.test',
  'sec-fetch-site': 'same-origin',
  cookie: '__Host-ik_csrf=test-csrf-a',
  'x-csrf-token': 'test-csrf-a',
};

/**
 * Returns the good headers without one of them.
 *
 * @param {string} name - Header to drop
 * @returns {Record<string, string>} The remaining headers
 */
function without(name: string): Record<string, string> {
  return Object.fromEntries(
    Object.entries(GOOD).filter(([key]) => key !== name),
  );
}

beforeEach(() => {
  vi.mocked(timingSafeEqual).mockClear();
});

describe('issueCsrfToken', () => {
  it('returns 32 random bytes as base64url', () => {
    const token = issueCsrfToken();

    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(Buffer.from(token, 'base64url')).toHaveLength(32);
  });

  it('never repeats over many issues', () => {
    const tokens = new Set(Array.from({ length: 500 }, issueCsrfToken));

    expect(tokens.size).toBe(500);
  });
});

describe('constantTimeEqual', () => {
  it('tells equal and different strings apart', () => {
    expect(constantTimeEqual('test-a', 'test-a')).toBe(true);
    expect(constantTimeEqual('test-a', 'test-b')).toBe(false);
  });

  it('compares strings of different lengths without throwing', () => {
    expect(constantTimeEqual('test-a', 'test-a-longer')).toBe(false);
    expect(constantTimeEqual('', 'test-a')).toBe(false);
  });

  it('compares fixed-length digests with timingSafeEqual', () => {
    constantTimeEqual('test-short', 'test-much-longer-value');

    expect(timingSafeEqual).toHaveBeenCalledOnce();
    const [left, right] = vi.mocked(timingSafeEqual).mock.calls[0];
    expect(left.byteLength).toBe(32);
    expect(right.byteLength).toBe(32);
  });
});

describe('isSameOrigin', () => {
  it('accepts an Origin that names this host', () => {
    expect(isSameOrigin(request(GOOD))).toBe(true);
  });

  it('accepts a matching Origin without fetch metadata', () => {
    expect(isSameOrigin(request(without('sec-fetch-site')))).toBe(true);
  });

  it('refuses a request without Origin', () => {
    expect(isSameOrigin(request(without('origin')))).toBe(false);
  });

  it('refuses a request without a host', () => {
    expect(isSameOrigin(request(without('host')))).toBe(false);
  });

  it('refuses a malformed or opaque Origin', () => {
    for (const origin of ['null', 'not a url', 'example.test']) {
      expect(isSameOrigin(request({ ...GOOD, origin }))).toBe(false);
    }
  });

  it('refuses another host, scheme-less lookalike or port', () => {
    for (const origin of [
      'https://evil.example',
      'https://example.test.evil.example',
      'https://example.test:8443',
    ]) {
      expect(isSameOrigin(request({ ...GOOD, origin }))).toBe(false);
    }
  });

  it('refuses fetch metadata other than same-origin', () => {
    for (const site of ['same-site', 'cross-site', 'none']) {
      expect(isSameOrigin(request({ ...GOOD, 'sec-fetch-site': site }))).toBe(
        false,
      );
    }
  });

  it('prefers x-forwarded-host over host', () => {
    const proxied = { ...GOOD, host: 'internal:3000' };

    expect(
      isSameOrigin(request({ ...proxied, 'x-forwarded-host': 'example.test' })),
    ).toBe(true);
    expect(
      isSameOrigin(request({ ...GOOD, 'x-forwarded-host': 'other.example' })),
    ).toBe(false);
  });
});

describe('passesCsrf', () => {
  it('accepts a same-origin request with equal cookie and header tokens', () => {
    expect(passesCsrf(request(GOOD))).toBe(true);
    expect(timingSafeEqual).toHaveBeenCalledOnce();
  });

  it('refuses a missing cookie or header token', () => {
    expect(passesCsrf(request(without('cookie')))).toBe(false);
    expect(passesCsrf(request(without('x-csrf-token')))).toBe(false);
  });

  it('refuses tokens that differ', () => {
    expect(
      passesCsrf(request({ ...GOOD, 'x-csrf-token': 'test-csrf-b' })),
    ).toBe(false);
  });

  it('refuses a cross-site request even with equal tokens', () => {
    expect(
      passesCsrf(request({ ...GOOD, origin: 'https://evil.example' })),
    ).toBe(false);
    expect(timingSafeEqual).not.toHaveBeenCalled();
  });
});
