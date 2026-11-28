/**
 * @fileoverview Unit tests for the OG card API route.
 *
 * @module tests/unit/src/app/api/og/[...slug]/route.test
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/seo/og/pageCard', () => ({
  getPageCardData: vi.fn(),
}));

vi.mock('@/lib/seo/og/renderer', () => ({
  renderOgCard: vi.fn(),
}));

vi.mock('@/lib/seo/og/imageSource', () => ({
  readOgImage: vi.fn(async (p: string) =>
    p.includes('.background.') ? undefined : new Uint8Array([5]),
  ),
  toOgDataUri: vi.fn(async (b?: Uint8Array) => (b ? `uri:${b[0]}` : undefined)),
  OG_ART_FIT: { mode: 'inside', width: 820, height: 820 },
  OG_BACKGROUND_FIT: { mode: 'cover', width: 1200, height: 630 },
}));

vi.mock('@/lib/seo/og/cardParams', () => ({
  listOgCardParams: vi.fn(async () => [{ slug: ['monsters', 'ghoul'] }]),
}));

vi.mock('@/lib/seo/og/cardCache', () => ({
  cardCacheKey: vi.fn(),
  readCachedCard: vi.fn(),
  writeCachedCard: vi.fn(),
}));

import {
  dynamic,
  generateStaticParams,
  GET,
} from '@/app/api/og/[...slug]/route';
import {
  cardCacheKey,
  readCachedCard,
  writeCachedCard,
} from '@/lib/seo/og/cardCache';
import { readOgImage } from '@/lib/seo/og/imageSource';
import { getPageCardData } from '@/lib/seo/og/pageCard';
import { renderOgCard } from '@/lib/seo/og/renderer';

const mockGetPageCardData = vi.mocked(getPageCardData);
const mockRenderOgCard = vi.mocked(renderOgCard);
const mockKey = vi.mocked(cardCacheKey);
const mockRead = vi.mocked(readCachedCard);
const mockWrite = vi.mocked(writeCachedCard);

const RENDERED = new Uint8Array([255, 216, 255, 224]);
const CACHED = new Uint8Array([9, 9]);
const SLUG = ['items', 'heirlooms', 'deep-dredge'];
const card = {
  slug: 'deep-dredge',
  title: 'Deep Dredge',
  file: 'src/content/en/items/heirlooms/deep-dredge.heirloom.mdx',
  versionHash: 'aaaa1111',
};

/**
 * Builds a mock Next.js route context with resolved params.
 *
 * @param {string[]} slug - Slug path segments
 * @returns {{ params: Promise<{ slug: string[] }> }} Mock context
 */
function makeCtx(slug: string[]) {
  return { params: Promise.resolve({ slug }) };
}

const request = new Request('http://localhost');

beforeEach(() => {
  mockRenderOgCard.mockResolvedValue(RENDERED);
  mockKey.mockReturnValue(null);
});

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
});

describe('route config', () => {
  it('is statically generated', () => {
    expect(dynamic).toBe('force-static');
  });
});

describe('generateStaticParams', () => {
  it('lists every card off Vercel', async () => {
    vi.stubEnv('VERCEL', '');
    expect(await generateStaticParams()).toEqual([
      { slug: ['monsters', 'ghoul'] },
    ]);
  });

  it('prebuilds nothing on Vercel', async () => {
    vi.stubEnv('VERCEL', '1');
    expect(await generateStaticParams()).toEqual([]);
  });
});

describe('GET /api/og/[...slug]', () => {
  it('returns 404 when the page does not exist', async () => {
    mockGetPageCardData.mockResolvedValue(null);
    const res = await GET(request, makeCtx(['rules', 'ghost']));
    expect(res.status).toBe(404);
    expect(mockGetPageCardData).toHaveBeenCalledWith(['rules', 'ghost']);
  });

  it('reads the mirror image and background of the content file', async () => {
    mockGetPageCardData.mockResolvedValue(card);

    await GET(request, makeCtx(SLUG));

    expect(vi.mocked(readOgImage).mock.calls.map((call) => call[0])).toEqual([
      '/library/images/items/heirlooms/deep-dredge.heirloom.webp',
      '/library/images/items/heirlooms/deep-dredge.heirloom.background.webp',
    ]);
  });

  it('renders without caching when no key can be built', async () => {
    mockGetPageCardData.mockResolvedValue(card);

    const res = await GET(request, makeCtx(SLUG));

    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toBe('image/jpeg');
    expect(res.headers.get('Cache-Control')).toBe(
      'public, max-age=0, must-revalidate',
    );
    expect(res.headers.get('x-ik-card-cache')).toBe('off');
    expect(mockRenderOgCard).toHaveBeenCalledWith(
      expect.objectContaining({
        imageUrl: 'uri:5',
        backgroundImageUrl: undefined,
      }),
    );
    expect(mockRead).not.toHaveBeenCalled();
    expect(mockWrite).not.toHaveBeenCalled();
  });

  it('withholds the source version outside production', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('OG_SOURCE_VERSION', 'src1');
    mockGetPageCardData.mockResolvedValue(card);

    await GET(request, makeCtx(SLUG));

    expect(mockKey).toHaveBeenCalledWith(
      expect.objectContaining({ sourceVersion: undefined }),
    );
  });

  it('builds the key from content hash, source version and picture bytes', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('OG_SOURCE_VERSION', 'src1');
    mockGetPageCardData.mockResolvedValue(card);

    await GET(request, makeCtx(SLUG));

    expect(mockKey).toHaveBeenCalledWith({
      versionHash: 'aaaa1111',
      sourceVersion: 'src1',
      pictures: [new Uint8Array([5]), undefined],
    });
  });

  it('serves a cached card without rendering', async () => {
    mockGetPageCardData.mockResolvedValue(card);
    mockKey.mockReturnValue('k1');
    mockRead.mockResolvedValue(CACHED);

    const res = await GET(request, makeCtx(SLUG));

    expect(res.headers.get('x-ik-card-cache')).toBe('hit');
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(CACHED);
    expect(mockRead).toHaveBeenCalledWith({
      path: 'items/heirlooms/deep-dredge',
      key: 'k1',
    });
    expect(mockRenderOgCard).not.toHaveBeenCalled();
    expect(mockWrite).not.toHaveBeenCalled();
  });

  it('renders and stores the card on a cache miss', async () => {
    mockGetPageCardData.mockResolvedValue(card);
    mockKey.mockReturnValue('k1');
    mockRead.mockResolvedValue(undefined);

    const res = await GET(request, makeCtx(SLUG));

    expect(res.headers.get('x-ik-card-cache')).toBe('miss');
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(RENDERED);
    expect(mockWrite).toHaveBeenCalledWith(
      { path: 'items/heirlooms/deep-dredge', key: 'k1' },
      RENDERED,
    );
  });

  it('rejects when the page has neither a picture nor a placeholder', async () => {
    mockGetPageCardData.mockResolvedValue(card);
    vi.mocked(readOgImage).mockResolvedValueOnce(undefined);
    vi.mocked(readOgImage).mockResolvedValueOnce(undefined);

    await expect(GET(request, makeCtx(SLUG))).rejects.toThrow(
      'OG card of items/heirlooms/deep-dredge has neither a picture nor a placeholder',
    );
    expect(mockRenderOgCard).not.toHaveBeenCalled();
    expect(mockWrite).not.toHaveBeenCalled();
  });

  it('rejects when the renderer throws and stores nothing', async () => {
    mockGetPageCardData.mockResolvedValue(card);
    mockKey.mockReturnValue('k1');
    mockRead.mockResolvedValue(undefined);
    mockRenderOgCard.mockRejectedValueOnce(new Error('satori crash'));

    await expect(GET(request, makeCtx(SLUG))).rejects.toThrow('satori crash');
    expect(mockWrite).not.toHaveBeenCalled();
  });
});
