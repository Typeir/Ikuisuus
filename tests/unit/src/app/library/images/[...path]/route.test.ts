/**
 * @fileoverview Unit tests for the library image placeholder route.
 *
 * @module tests/unit/src/app/library/images/[...path]/route.test
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

const { mockResolve, mockReadFile } = vi.hoisted(() => ({
  mockResolve: vi.fn(),
  mockReadFile: vi.fn(),
}));

vi.mock('@/lib/images/placeholder', () => ({
  resolvePlaceholder: mockResolve,
  publicFilePath: (p: string) => `/abs${p}`,
}));

vi.mock('fs/promises', () => ({
  readFile: mockReadFile,
  default: { readFile: mockReadFile },
}));

import { GET } from '@/app/library/images/[...path]/route';

/**
 * Builds a mock Next.js route context.
 *
 * @param {string[]} path - Path segments below `/library/images`
 * @returns {{ params: Promise<{ path: string[] }> }} Mock context
 */
function makeCtx(path: string[]) {
  return { params: Promise.resolve({ path }) };
}

const request = new Request('http://localhost');

afterEach(() => {
  vi.resetAllMocks();
});

describe('GET /library/images/[...path]', () => {
  it('serves the resolved placeholder as webp', async () => {
    mockResolve.mockResolvedValue('/library/images/_placeholders/sheet.webp');
    mockReadFile.mockResolvedValue(Buffer.from([1, 2, 3]));

    const res = await GET(request, makeCtx(['monsters', 'albedo.sheet.webp']));

    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toBe('image/webp');
    expect(res.headers.get('x-ik-placeholder')).toBe('sheet');
    expect(res.headers.get('Cache-Control')).toBe(
      'public, max-age=0, must-revalidate',
    );
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(
      new Uint8Array([1, 2, 3]),
    );
    expect(mockResolve).toHaveBeenCalledWith(
      '/library/images/monsters/albedo.sheet.webp',
    );
    expect(mockReadFile).toHaveBeenCalledWith(
      '/abs/library/images/_placeholders/sheet.webp',
    );
  });

  it('returns 404 when no placeholder exists', async () => {
    mockResolve.mockResolvedValue(undefined);

    const res = await GET(
      request,
      makeCtx(['monsters', 'albedo.sheet.background.webp']),
    );

    expect(res.status).toBe(404);
    expect(mockReadFile).not.toHaveBeenCalled();
  });

  it('returns 404 for a non-image path', async () => {
    const res = await GET(request, makeCtx(['monsters', 'notes.txt']));

    expect(res.status).toBe(404);
    expect(mockResolve).not.toHaveBeenCalled();
  });
});
