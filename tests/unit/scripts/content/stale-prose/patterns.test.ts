/**
 * @fileoverview Tests for the shape of the stale-prose patterns.
 *
 * @module tests/unit/scripts/content/stale-prose/patterns.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-06
 */

import { describe, expect, it } from 'vitest';
import { PATTERNS } from '../../../../../scripts/content/stale-prose/patterns.mjs';

describe('PATTERNS', () => {
  it('gives every pattern an id, a family, a severity and a hint', () => {
    for (const pattern of PATTERNS) {
      expect(pattern.id, pattern.label).toMatch(/^[a-z-]+$/);
      expect(pattern.family, pattern.id).toBeTruthy();
      expect(['legacy', 'review'], pattern.id).toContain(pattern.severity);
      expect(pattern.hint, pattern.id).toBeTruthy();
    }
  });

  it('keeps ids unique', () => {
    const ids = PATTERNS.map((pattern) => pattern.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
