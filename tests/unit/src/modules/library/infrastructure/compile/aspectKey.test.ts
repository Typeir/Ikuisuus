/**
 * @fileoverview Tests which aspects a title wears.
 *
 * @module tests/unit/src/modules/library/infrastructure/compile/aspectKey.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { aspectKeyOf } from '@/modules/library/infrastructure/compile/aspectKey';
import { describe, expect, it } from 'vitest';

describe('aspectKeyOf', () => {
  it.each([
    ['a record by its own slug', 'a', '', 'a'],
    ['a part through the nearest record before it', 'bite', 'a b', 'b/bite'],
    ['a part through the first record without one', 'roar', '', 'a/roar'],
    ['a part that stands alone', 'lore', 'a', 'lore'],
    ['nothing for an unknown title', 'odd', 'a', null],
  ])('gives %s', (_, slug, trail, key) => {
    const index = {
      keys: ['a', 'b/bite', 'a/roar', 'lore'],
      records: ['a', 'b'],
    };
    expect(aspectKeyOf(slug, trail, index)).toBe(key);
  });

  it('gives nothing without an index', () => {
    expect(aspectKeyOf('a', '')).toBeNull();
  });
});
