/**
 * @fileoverview Tests for the user storage contract and name folding.
 * @description Covers normalizeUsername and the shape an adapter must satisfy.
 *
 * @module tests/unit/src/lib/db/auth/userAdapter.test
 * @version 2.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import {
  normalizeUsername,
  type UserAdapter,
  type UserChanges,
} from '@/lib/db/auth/userAdapter';
import { describe, expect, expectTypeOf, it, vi } from 'vitest';

describe('normalizeUsername', () => {
  it('lower-cases a name', () => {
    expect(normalizeUsername('Example-User')).toBe('example-user');
  });

  it('trims surrounding whitespace', () => {
    expect(normalizeUsername(' \t example \n')).toBe('example');
  });

  it('keeps inner characters', () => {
    expect(normalizeUsername('a_b-C 1')).toBe('a_b-c 1');
  });

  it('folds every case and whitespace variant to one key', () => {
    const variants = ['ALICE', 'alice', ' Alice', 'aLiCe ', '\talice\t'];
    expect(new Set(variants.map(normalizeUsername))).toEqual(new Set(['alice']));
  });
});

describe('UserAdapter contract', () => {
  it('allows only the hash and the role to change', () => {
    expectTypeOf<keyof UserChanges>().toEqualTypeOf<'passwordHash' | 'role'>();
  });

  it('is satisfied by an object with the five operations', async () => {
    const adapter: UserAdapter = {
      findByUsername: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue(undefined),
      update: vi.fn().mockResolvedValue(undefined),
      listAll: vi.fn().mockResolvedValue([]),
      delete: vi.fn().mockResolvedValue(undefined),
    };
    await expect(adapter.findByUsername('x')).resolves.toBeNull();
    await expect(adapter.listAll()).resolves.toEqual([]);
  });
});
