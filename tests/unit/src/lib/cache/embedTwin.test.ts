/**
 * @fileoverview Tests for the embed twin invalidation.
 *
 * @module tests/unit/src/lib/cache/embedTwin.test
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

const { mockInvalidateRoute } = vi.hoisted(() => ({
  mockInvalidateRoute: vi.fn(),
}));

vi.mock('@/lib/cache/invalidator', () => ({
  cacheInvalidator: { invalidateRoute: mockInvalidateRoute },
}));

import { invalidateEmbedTwin } from '@/lib/cache/embedTwin';

afterEach(() => {
  vi.clearAllMocks();
});

describe('invalidateEmbedTwin', () => {
  it('invalidates the embed page of a library route', () => {
    expect(invalidateEmbedTwin('/en/library/spells/bane')).toBe(
      '/en/embed/spells/bane',
    );
    expect(mockInvalidateRoute).toHaveBeenCalledWith(
      '/en/embed/spells/bane',
      'page',
    );
  });

  it('keeps the locale and every following segment', () => {
    expect(
      invalidateEmbedTwin('/es/library/rules/steel-and-strife/conditions'),
    ).toBe('/es/embed/rules/steel-and-strife/conditions');
  });

  it('invalidates the embed root for the library root', () => {
    expect(invalidateEmbedTwin('/en/library')).toBe('/en/embed');
  });

  it.each([['/api/og/spells/bane'], ['/en/embed/spells/bane'], ['/en'], ['']])(
    'does nothing for %j',
    (route) => {
      expect(invalidateEmbedTwin(route)).toBeNull();
      expect(mockInvalidateRoute).not.toHaveBeenCalled();
    },
  );

  it('does not treat a segment that merely starts with library as the library tree', () => {
    expect(invalidateEmbedTwin('/en/library-notes/x')).toBeNull();
  });
});
