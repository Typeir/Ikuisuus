/**
 * @fileoverview Tests for the OG card params listing.
 *
 * @module tests/unit/src/lib/seo/og/cardParams.test
 */
import { describe, expect, it, vi } from 'vitest';

const { mockLibraryParams } = vi.hoisted(() => ({
  mockLibraryParams: vi.fn(),
}));

vi.mock('@/modules/library/application/use-cases', () => ({
  generateLibraryStaticParams: mockLibraryParams,
}));

import { listOgCardParams } from '@/lib/seo/og/cardParams';

describe('listOgCardParams', () => {
  it('lists one card per library route', async () => {
    const pages = [
      { slug: ['monsters', 'abominable-avian'] },
      { slug: ['rules', 'combat'] },
      { slug: ['rules'] },
      { slug: ['character-creation', 'vocations', 'bard', 'spells'] },
    ];
    mockLibraryParams.mockResolvedValue(pages);

    expect(await listOgCardParams()).toEqual(pages);
  });

  it('returns an empty list when there are no pages', async () => {
    mockLibraryParams.mockResolvedValue([]);
    expect(await listOgCardParams()).toEqual([]);
  });
});
