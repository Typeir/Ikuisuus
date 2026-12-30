/**
 * @fileoverview Tests the terms the consistency check compares with.
 *
 * @module tests/unit/scripts/metadata/consistency/checkTerms.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import {
  keywordKey,
  loadCheckTerms,
} from '@scripts/metadata/consistency/checkTerms';
import { describe, expect, it } from 'vitest';
import { SHARED_DATA } from '../golden/goldenFixture';

describe('keywordKey', () => {
  it('writes the namespace and the anchor', () => {
    expect(keywordKey('condition', 'prone')).toBe('condition:prone');
    expect(keywordKey(undefined, 'difficult terrain')).toBe('difficult-terrain');
  });
});

describe('loadCheckTerms', () => {
  it('holds the keywords of the templates and the terms of the shared data', async () => {
    const terms = await loadCheckTerms(SHARED_DATA);
    expect(terms.keywords.has('resist')).toBe(true);
    expect(terms.damageTypes).toContain('fire');
    expect([...terms.keywords].some((key) => key.startsWith('kw-'))).toBe(false);
  });
});
