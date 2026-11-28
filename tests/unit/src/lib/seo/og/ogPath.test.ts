/**
 * @fileoverview Tests for the library slug path to OG card route mapping.
 *
 * @module tests/unit/src/lib/seo/og/ogPath.test
 */
import { ogCardRouteFor } from '@/lib/seo/og/ogPath';
import { describe, expect, it } from 'vitest';

describe('ogCardRouteFor', () => {
  it('maps a top-level page', () => {
    expect(ogCardRouteFor('monsters/abominable-avian')).toBe(
      '/api/og/monsters/abominable-avian',
    );
  });

  it('keeps the full nested path', () => {
    expect(ogCardRouteFor('character-creation/vocations/bard/spells')).toBe(
      '/api/og/character-creation/vocations/bard/spells',
    );
  });

  it('maps a single-segment folder page', () => {
    expect(ogCardRouteFor('rules')).toBe('/api/og/rules');
  });

  it('drops empty segments', () => {
    expect(ogCardRouteFor('/items//tools/alchemy/')).toBe(
      '/api/og/items/tools/alchemy',
    );
  });

  it('returns null for an empty path', () => {
    expect(ogCardRouteFor('')).toBeNull();
  });
});
