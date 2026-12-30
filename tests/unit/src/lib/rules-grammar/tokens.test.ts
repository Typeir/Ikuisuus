/**
 * @fileoverview Tests the token vocabulary.
 *
 * @module tests/unit/src/lib/rules-grammar/tokens.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { Any, TOKEN_TYPES, WORD_TYPES } from '@/lib/rules-grammar/tokens';
import { describe, expect, it } from 'vitest';

describe('token types', () => {
  it('lists every type a word maps to', () => {
    for (const type of WORD_TYPES.values()) expect(TOKEN_TYPES).toContain(type);
  });

  it('names each type once', () => {
    const names = TOKEN_TYPES.map(({ name }) => name);
    expect(new Set(names).size).toBe(names.length);
  });

  it('keeps the stop outside the category of words', () => {
    const stop = TOKEN_TYPES.find(({ name }) => name === 'Stop');
    expect(stop?.CATEGORIES ?? []).not.toContain(Any);
  });
});
