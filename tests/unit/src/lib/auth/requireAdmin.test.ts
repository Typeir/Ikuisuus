/**
 * @fileoverview Tests for the server-side session and labs admin guards.
 * @description Mocks the cookie store and the throwing Next navigation helpers.
 *
 * @module tests/unit/src/lib/auth/requireAdmin.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { currentSession, requireLabsAdmin } from '@/lib/auth/requireAdmin';
import { LABS_PATH_HEADER, SESSION_COOKIE } from '@/lib/auth/sessionCookie';
import { sessionFromToken } from '@/lib/db/auth';
import { routing } from '@/i18n/routing';
import { notFound, redirect } from 'next/navigation';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Cookies the mocked store holds.
 *
 * @type {Map<string, string>}
 */
const jar = vi.hoisted(() => new Map<string, string>());

/**
 * Request headers the mocked store holds.
 *
 * @type {Map<string, string>}
 */
const sent = vi.hoisted(() => new Map<string, string>());

vi.mock('next/headers', () => ({
  cookies: vi.fn(async () => ({
    get: (name: string) =>
      jar.has(name) ? { name, value: jar.get(name) } : undefined,
  })),
  headers: vi.fn(async () => ({
    get: (name: string) => sent.get(name) ?? null,
  })),
}));

vi.mock('next/navigation', () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT ${url}`);
  }),
  notFound: vi.fn(() => {
    throw new Error('NEXT_NOT_FOUND');
  }),
}));

vi.mock('@/lib/db/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/db/auth')>();
  return { ...actual, sessionFromToken: vi.fn() };
});

vi.mock('@/lib/db/orm/orm', () => ({ getEM: vi.fn() }));

beforeEach(() => {
  jar.clear();
  sent.clear();
  vi.clearAllMocks();
});

describe('currentSession', () => {
  it('resolves the session cookie to its user', async () => {
    jar.set(SESSION_COOKIE, 'fake-token');
    vi.mocked(sessionFromToken).mockResolvedValue({ username: 'a', role: 1 });

    await expect(currentSession()).resolves.toEqual({ username: 'a', role: 1 });
    expect(sessionFromToken).toHaveBeenCalledWith('fake-token');
  });

  it('passes undefined when no session cookie is set', async () => {
    vi.mocked(sessionFromToken).mockResolvedValue(null);

    await expect(currentSession()).resolves.toBeNull();
    expect(sessionFromToken).toHaveBeenCalledWith(undefined);
  });
});

describe('requireLabsAdmin', () => {
  it('redirects a signed-out request to the login page with an encoded next', async () => {
    vi.mocked(sessionFromToken).mockResolvedValue(null);

    await expect(requireLabsAdmin('en', 'labs/trees?x=1')).rejects.toThrow(
      'NEXT_REDIRECT /en/login?next=%2Fen%2Flabs%2Ftrees%3Fx%3D1',
    );
    expect(notFound).not.toHaveBeenCalled();
  });

  it('defaults the return path to the labs index', async () => {
    vi.mocked(sessionFromToken).mockResolvedValue(null);

    await expect(requireLabsAdmin('en')).rejects.toThrow(
      'NEXT_REDIRECT /en/login?next=%2Fen%2Flabs',
    );
  });

  it('returns to the path the middleware passed when the caller names none', async () => {
    vi.mocked(sessionFromToken).mockResolvedValue(null);
    sent.set(LABS_PATH_HEADER, '/en/labs/trees/bard');

    await expect(requireLabsAdmin('en')).rejects.toThrow(
      'NEXT_REDIRECT /en/login?next=%2Fen%2Flabs%2Ftrees%2Fbard',
    );
    await expect(requireLabsAdmin('en', 'labs/economy')).rejects.toThrow(
      'NEXT_REDIRECT /en/login?next=%2Fen%2Flabs%2Feconomy',
    );
  });

  it('answers not found to a locale outside the routing, before any redirect', async () => {
    vi.mocked(sessionFromToken).mockResolvedValue(null);

    for (const locale of [
      'xx',
      '..',
      'en%2F%2Fevil.example',
      '/evil.example',
      '',
    ]) {
      await expect(requireLabsAdmin(locale)).rejects.toThrow('NEXT_NOT_FOUND');
    }
    expect(redirect).not.toHaveBeenCalled();
    expect(sessionFromToken).not.toHaveBeenCalled();
  });

  it('accepts every routing locale', async () => {
    vi.mocked(sessionFromToken).mockResolvedValue({ username: 'a', role: 1 });

    for (const locale of routing.locales) {
      await expect(requireLabsAdmin(locale)).resolves.toMatchObject({
        role: 1,
      });
    }
  });

  it('answers not found to a signed-in non-admin', async () => {
    vi.mocked(sessionFromToken).mockResolvedValue({ username: 'a', role: 2 });

    await expect(requireLabsAdmin('en')).rejects.toThrow('NEXT_NOT_FOUND');
    expect(redirect).not.toHaveBeenCalled();
  });

  it('treats roles other than the integer 1 as non-admin', async () => {
    const role: unknown = '1';
    for (const value of [3, 0, role as number]) {
      vi.mocked(sessionFromToken).mockResolvedValue({
        username: 'a',
        role: value,
      });
      await expect(requireLabsAdmin('en')).rejects.toThrow('NEXT_NOT_FOUND');
    }
  });

  it('returns the session of an admin', async () => {
    vi.mocked(sessionFromToken).mockResolvedValue({ username: 'a', role: 1 });

    await expect(requireLabsAdmin('en')).resolves.toEqual({
      username: 'a',
      role: 1,
    });
  });
});
