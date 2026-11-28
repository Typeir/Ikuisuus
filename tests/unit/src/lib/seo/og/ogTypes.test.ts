/**
 * @fileoverview Tests for the OG content type list.
 *
 * @module tests/unit/src/lib/seo/og/ogTypes.test
 */
import { getSupportedOgTypes } from '@/lib/seo/og/ogTypes';
import { describe, expect, it } from 'vitest';

describe('getSupportedOgTypes', () => {
  it('lists the card types', () => {
    expect(getSupportedOgTypes()).toEqual([
      'monsters',
      'heirlooms',
      'spells',
      'trinkets',
      'bloodlines',
      'vocations',
      'specializations',
    ]);
  });

  it('returns a fresh array on each call', () => {
    const first = getSupportedOgTypes();
    first.push('rules');
    expect(getSupportedOgTypes()).not.toContain('rules');
  });
});
