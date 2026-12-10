/**
 * @fileoverview Tests for the session storage contract.
 * @description Checks the stored session shape and the six operations an adapter offers.
 *
 * @module tests/unit/src/lib/db/auth/sessionAdapter.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type {
  SessionAdapter,
  StoredSession,
} from '@/lib/db/auth/sessionAdapter';
import { describe, expect, expectTypeOf, it, vi } from 'vitest';

describe('StoredSession', () => {
  it('holds the digest, the owner and three ISO times', () => {
    expectTypeOf<keyof StoredSession>().toEqualTypeOf<
      'id' | 'username' | 'createdAt' | 'lastSeenAt' | 'expiresAt'
    >();
  });

  it('never holds the token itself', () => {
    expectTypeOf<StoredSession>().not.toHaveProperty('token');
  });
});

describe('SessionAdapter', () => {
  it('offers the six operations', async () => {
    const adapter: SessionAdapter = {
      create: vi.fn().mockResolvedValue(undefined),
      find: vi.fn().mockResolvedValue(null),
      touch: vi.fn().mockResolvedValue(undefined),
      delete: vi.fn().mockResolvedValue(undefined),
      deleteForUser: vi.fn().mockResolvedValue(undefined),
      deleteExpired: vi.fn().mockResolvedValue(undefined),
    };
    expect(Object.keys(adapter).sort()).toEqual([
      'create',
      'delete',
      'deleteExpired',
      'deleteForUser',
      'find',
      'touch',
    ]);
    await expect(adapter.find('x')).resolves.toBeNull();
  });
});
