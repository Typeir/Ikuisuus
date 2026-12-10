/**
 * @fileoverview Unit tests for the atlas colour map.
 *
 * @module tests/unit/src/modules/labs-economy/domain/lib/palette.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { PALETTE, paint } from '@/modules/labs-economy/domain/lib/palette';

describe('paint', () => {
  it('maps a named colour to its theme property', () => {
    expect(paint('copper')).toBe('var(--color-warning)');
  });

  it('uses the fallback when the colour is absent', () => {
    expect(paint(undefined)).toBe('var(--color-primary)');
    expect(paint(undefined, 'ink-3')).toBe('var(--color-secondary)');
  });

  it('falls back to the text colour for an unknown name', () => {
    expect(paint('teal')).toBe('var(--color-text)');
  });

  it('points every name at a theme colour property', () => {
    for (const value of Object.values(PALETTE))
      expect(value).toMatch(/^--color-/);
  });
});
