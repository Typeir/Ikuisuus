/**
 * fsMaterialRepository Unit Tests
 *
 * @fileoverview Tests for the filesystem material repository adapter.
 *
 * @module tests/unit/lib/db/content/adapters/fs/fsMaterialRepository
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/db/content/adapters/fs/readMetadataFiles');
vi.mock('@/lib/logging/logger', () => ({
  logger: {
    child: () => ({ error: vi.fn(), debug: vi.fn(), message: vi.fn() }),
  },
}));

let fsMaterialRepository: typeof import('@/lib/db/content/adapters/fs/fsMaterialRepository').fsMaterialRepository;
let readMetadataFiles: ReturnType<typeof vi.fn>;

beforeEach(async () => {
  vi.resetModules();
  const rmf = await import('@/lib/db/content/adapters/fs/readMetadataFiles');
  readMetadataFiles = rmf.readMetadataFiles as ReturnType<typeof vi.fn>;

  const mod = await import('@/lib/db/content/adapters/fs/fsMaterialRepository');
  fsMaterialRepository = mod.fsMaterialRepository;
});

afterEach(() => vi.restoreAllMocks());

const MATERIALS = [
  { slug: 'test-material', title: 'Test Material' },
  { slug: 'old-compass', title: 'Old Compass' },
];

describe('fsMaterialRepository', () => {
  describe('list', () => {
    it('should return all material metadata', async () => {
      readMetadataFiles.mockReturnValue(MATERIALS);
      const result = await fsMaterialRepository.list('en');
      expect(result).toEqual(MATERIALS);
    });

    it('should return empty array on error', async () => {
      readMetadataFiles.mockImplementation(() => {
        throw new Error('fail');
      });
      const result = await fsMaterialRepository.list('en');
      expect(result).toEqual([]);
    });
  });

  describe('getBySlug', () => {
    it('should find material by slug', async () => {
      readMetadataFiles.mockReturnValue(MATERIALS);
      const result = await fsMaterialRepository.getBySlug('en', 'test-material');
      expect(result?.title).toBe('Test Material');
    });

    it('should return null when not found', async () => {
      readMetadataFiles.mockReturnValue(MATERIALS);
      const result = await fsMaterialRepository.getBySlug('en', 'missing');
      expect(result).toBeNull();
    });

    it('should return null on error', async () => {
      readMetadataFiles.mockImplementation(() => {
        throw new Error('fail');
      });
      const result = await fsMaterialRepository.getBySlug('en', 'test-material');
      expect(result).toBeNull();
    });
  });
});
