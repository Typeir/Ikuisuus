/**
 * @fileoverview Tests for the OG card source image loader.
 *
 * @module tests/unit/src/lib/seo/og/imageSource.test
 */
import path from 'path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const {
  mockReadFile,
  mockAccess,
  mockToPngDataUri,
  mockFitInside,
  mockCoverBox,
  mockResolvePlaceholder,
} = vi.hoisted(() => ({
  mockReadFile: vi.fn(),
  mockAccess: vi.fn(),
  mockToPngDataUri: vi.fn(),
  mockFitInside: vi.fn(),
  mockCoverBox: vi.fn(),
  mockResolvePlaceholder: vi.fn(),
}));

vi.mock('fs/promises', () => ({
  readFile: mockReadFile,
  access: mockAccess,
  default: { readFile: mockReadFile, access: mockAccess },
}));

vi.mock('@/lib/raster', () => ({
  toPngDataUri: mockToPngDataUri,
  fitInside: mockFitInside,
  coverBox: mockCoverBox,
}));

vi.mock('@/lib/seo/resolveMetadataBase', () => ({
  resolveMetadataBase: () => new URL('https://site.example'),
}));

vi.mock('@/lib/utils/getPublicFolder', () => ({
  getPublicFolder: () => path.resolve('/app/public'),
}));

vi.mock('@/lib/images/placeholder', () => ({
  resolvePlaceholder: mockResolvePlaceholder,
  publicFilePath: (p: string) =>
    path.join(path.resolve('/app/public'), ...p.split('/').filter(Boolean)),
}));

const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

import {
  OG_ART_FIT,
  OG_BACKGROUND_FIT,
  readOgImage,
  toOgDataUri,
} from '@/lib/seo/og/imageSource';

const IMAGE = '/library/images/monsters/x.sheet.webp';
const PLACEHOLDER = '/library/images/_placeholders/sheet.webp';
const abs = (p: string) => path.resolve(`/app/public${p}`);

/**
 * Makes only the named public files readable.
 *
 * @param {Record<string, number>} files - Root-relative path to a marker byte
 * @returns {void}
 */
function onDisk(files: Record<string, number>): void {
  mockReadFile.mockImplementation(async (file: string) => {
    const hit = Object.entries(files).find(([p]) => abs(p) === file);
    if (!hit) throw new Error('ENOENT');
    return Buffer.from([hit[1]]);
  });
}

beforeEach(() => {
  mockAccess.mockResolvedValue(undefined);
});

afterEach(() => {
  vi.resetAllMocks();
});

describe('readOgImage', () => {
  it('returns undefined for an empty path', async () => {
    expect(await readOgImage('')).toBeUndefined();
    expect(mockReadFile).not.toHaveBeenCalled();
  });

  it('returns the file read from the public folder', async () => {
    onDisk({ [IMAGE]: 1 });

    expect(await readOgImage(IMAGE)).toEqual(Buffer.from([1]));
    expect(mockResolvePlaceholder).not.toHaveBeenCalled();
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('returns the placeholder when the image is missing', async () => {
    onDisk({ [PLACEHOLDER]: 2 });
    mockResolvePlaceholder.mockResolvedValue(PLACEHOLDER);

    expect(await readOgImage(IMAGE)).toEqual(Buffer.from([2]));
    expect(mockResolvePlaceholder).toHaveBeenCalledWith(IMAGE);
  });

  it('returns undefined when neither image nor placeholder exists', async () => {
    onDisk({});
    mockResolvePlaceholder.mockResolvedValue(undefined);

    expect(await readOgImage(IMAGE)).toBeUndefined();
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('fetches from the site URL when the public folder is not on disk', async () => {
    mockAccess.mockRejectedValue(new Error('ENOENT'));
    mockFetch.mockResolvedValue({
      ok: true,
      arrayBuffer: async () => new Uint8Array([7]).buffer,
    });

    expect(await readOgImage(IMAGE)).toEqual(new Uint8Array([7]));
    expect(String(mockFetch.mock.calls[0]![0])).toBe(
      `https://site.example${IMAGE}`,
    );
    expect(mockReadFile).not.toHaveBeenCalled();
  });

  it('returns undefined when the site URL answers with an error', async () => {
    mockAccess.mockRejectedValue(new Error('ENOENT'));
    mockFetch.mockResolvedValue({ ok: false });

    expect(await readOgImage(IMAGE)).toBeUndefined();
  });

  it('returns undefined when the site URL cannot be reached', async () => {
    mockAccess.mockRejectedValue(new Error('ENOENT'));
    mockFetch.mockRejectedValue(new Error('offline'));

    expect(await readOgImage(IMAGE)).toBeUndefined();
  });

  it('never reads outside the public folder', async () => {
    onDisk({ '/etc/passwd': 3 });

    expect(await readOgImage('/../../etc/passwd')).toEqual(Buffer.from([3]));
    expect(mockReadFile).toHaveBeenCalledWith(abs('/etc/passwd'));
  });
});

describe('toOgDataUri', () => {
  it('returns undefined for no bytes', async () => {
    expect(await toOgDataUri(undefined, OG_ART_FIT)).toBeUndefined();
    expect(mockToPngDataUri).not.toHaveBeenCalled();
  });

  it('fits the art inside its box and encodes a fast PNG data URI', async () => {
    mockFitInside.mockReturnValue('sized-art');
    mockToPngDataUri.mockResolvedValue('data:image/png;base64,AA');

    expect(await toOgDataUri(new Uint8Array([1]), OG_ART_FIT)).toBe(
      'data:image/png;base64,AA',
    );
    expect(mockFitInside).toHaveBeenCalledWith(Buffer.from([1]), OG_ART_FIT);
    expect(mockToPngDataUri).toHaveBeenCalledWith('sized-art', true);
    expect(mockCoverBox).not.toHaveBeenCalled();
  });

  it('covers the card with the background', async () => {
    mockCoverBox.mockReturnValue('sized-background');
    mockToPngDataUri.mockResolvedValue('data:image/png;base64,BB');

    await toOgDataUri(new Uint8Array([2]), OG_BACKGROUND_FIT);

    expect(mockCoverBox).toHaveBeenCalledWith(
      Buffer.from([2]),
      OG_BACKGROUND_FIT,
    );
    expect(mockToPngDataUri).toHaveBeenCalledWith('sized-background', true);
  });

  it('sizes the boxes to the template', () => {
    expect(OG_ART_FIT).toEqual({ mode: 'inside', width: 820, height: 820 });
    expect(OG_BACKGROUND_FIT).toEqual({
      mode: 'cover',
      width: 1200,
      height: 630,
    });
  });

  it('throws when the bytes cannot be converted', async () => {
    mockToPngDataUri.mockRejectedValue(new Error('bad image'));

    await expect(toOgDataUri(new Uint8Array([1]), OG_ART_FIT)).rejects.toThrow(
      'bad image',
    );
  });
});
