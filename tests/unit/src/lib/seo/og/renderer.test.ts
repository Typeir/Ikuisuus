/**
 * @fileoverview Unit tests for the OG image renderer.
 *
 * @module tests/unit/src/lib/seo/og/renderer.test
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('satori', () => ({
  default: vi.fn().mockResolvedValue('<svg></svg>'),
}));

const { resvgOptions, mockSharp } = vi.hoisted(() => ({
  resvgOptions: [] as unknown[],
  mockSharp: vi.fn(() => ({
    jpeg: () => ({
      toBuffer: async () => Buffer.from([0xff, 0xd8, 0xff, 0xe0]),
    }),
  })),
}));

vi.mock('@resvg/resvg-js', () => {
  class MockResvg {
    constructor(_svg: string, options: unknown) {
      resvgOptions.push(options);
    }
    render() {
      return { pixels: new Uint8Array([1, 2, 3, 255]), width: 1, height: 1 };
    }
  }
  return { Resvg: MockResvg };
});

vi.mock('sharp', () => ({ default: mockSharp }));

const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

import { renderOgCard } from '@/lib/seo/og/renderer';
import satori from 'satori';

const mockSatori = vi.mocked(satori);

const cardProps = {
  data: {
    slug: 'abominable-avian',
    title: 'Abominable Avian',
    creatureType: 'beast',
  },
};

beforeEach(() => {
  vi.clearAllMocks();
  mockSatori.mockResolvedValue('<svg></svg>');
});

describe('renderOgCard', () => {
  it('calls satori with width 1200 and height 630', async () => {
    await renderOgCard(cardProps);
    expect(mockSatori).toHaveBeenCalledOnce();
    const [, opts] = mockSatori.mock.calls[0]!;
    expect(opts.width).toBe(1200);
    expect(opts.height).toBe(630);
  });

  it('passes SVG string to satori', async () => {
    await renderOgCard(cardProps);
    expect(mockSatori).toHaveBeenCalledOnce();
  });

  it('loads every font from disk without a network request', async () => {
    await renderOgCard(cardProps);
    const [, opts] = mockSatori.mock.calls[0]!;
    expect(opts.fonts.map((font) => font.name)).toEqual([
      'Junicode',
      'Junicode',
      'Empyrean Initialem',
      'Inter',
    ]);
    expect(opts.fonts.every((font) => font.data.byteLength > 0)).toBe(true);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('returns a Uint8Array starting with JPEG magic bytes', async () => {
    const result = await renderOgCard(cardProps);
    expect(result).toBeInstanceOf(Uint8Array);
    expect(result[0]).toBe(0xff);
    expect(result[1]).toBe(0xd8);
  });

  it('rasterises without scanning system fonts', async () => {
    await renderOgCard(cardProps);
    expect(resvgOptions.at(-1)).toMatchObject({
      font: { loadSystemFonts: false },
    });
  });

  it('hands the raster to the encoder as premultiplied raw pixels', async () => {
    await renderOgCard(cardProps);
    expect(mockSharp).toHaveBeenCalledWith(new Uint8Array([1, 2, 3, 255]), {
      raw: { width: 1, height: 1, channels: 4, premultiplied: true },
    });
  });

  it('accepts optional imageUrl prop without throwing', async () => {
    await expect(
      renderOgCard({ ...cardProps, imageUrl: 'https://example.com/img.webp' }),
    ).resolves.not.toThrow();
  });
});
