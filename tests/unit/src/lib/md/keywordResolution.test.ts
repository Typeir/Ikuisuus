/**
 * @fileoverview Tests the lookup of a keyword target.
 *
 * @module tests/unit/src/lib/md/keywordResolution.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { resolveKeyword } from '@/lib/md/keywordResolution';
import { describe, expect, it } from 'vitest';

describe('resolveKeyword', () => {
  const target = { href: 'x#a', templateId: 'kw-a', heading: 'A' };

  it('looks up the namespace with the term', () => {
    const resolutions = { 'condition;a': target };
    expect(resolveKeyword({ term: 'a', namespace: 'condition' }, resolutions)).toBe(target);
    expect(resolveKeyword({ term: 'a' }, resolutions)).toBeUndefined();
  });

  it('looks up a bare term', () => {
    expect(resolveKeyword({ term: 'a' }, { a: target })).toBe(target);
  });
});
