/**
 * pgMaterialRepository Unit Tests
 *
 * @fileoverview Tests for the MikroORM-backed PostgreSQL material repository.
 *
 * @module tests/unit/lib/db/content/adapters/pg/pgMaterialRepository
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mockEM = {
  find: vi.fn(),
  findOne: vi.fn(),
};

vi.mock('@/lib/db/orm/orm', () => ({
  getEM: vi.fn().mockResolvedValue(mockEM),
}));
vi.mock('@/lib/logging/logger', () => ({
  logger: {
    child: () => ({ error: vi.fn(), debug: vi.fn(), message: vi.fn() }),
  },
}));

let pgMaterialRepository: typeof import('@/lib/db/content/adapters/pg/pgMaterialRepository').pgMaterialRepository;

beforeEach(async () => {
  vi.resetModules();

  vi.doMock('@/lib/db/orm/orm', () => ({
    getEM: vi.fn().mockResolvedValue(mockEM),
  }));

  const mod = await import('@/lib/db/content/adapters/pg/pgMaterialRepository');
  pgMaterialRepository = mod.pgMaterialRepository;
});

afterEach(() => {
  vi.restoreAllMocks();
  mockEM.find.mockReset();
  mockEM.findOne.mockReset();
});

/** MikroORM MaterialEntity row . */
const entityRow = {
  id: 1,
  locale: 'en',
  slug: 'test-material',
  title: 'Test Material',
  file: 'src/content/en/items/materials/test-material.mdx',
  link: '/library/items/materials/test-material',
  forms: ['knife'],
  quality: 'superior',
  availability: null,
  price: null,
  weight: null,
  weightPer: null,
  tags: ['form:knife'],
};

describe('pgMaterialRepository', () => {
  describe('list', () => {
    it('should map entity rows to MaterialMetadata objects', async () => {
      mockEM.find.mockResolvedValue([entityRow]);

      const result = await pgMaterialRepository.list('en');

      expect(result).toHaveLength(1);
      expect(result[0]).toMatchObject({
        slug: 'test-material',
        title: 'Test Material',
        forms: ['knife'],
        quality: 'superior',
        tags: ['form:knife'],
      });
    });

    it('should query with locale filter and slug ordering', async () => {
      mockEM.find.mockResolvedValue([]);
      await pgMaterialRepository.list('en');
      expect(mockEM.find).toHaveBeenCalledWith(
        expect.anything(),
        { locale: 'en' },
        { orderBy: { title: 'asc' }, populate: [] },
      );
    });

    it('should throw when the query fails', async () => {
      mockEM.find.mockRejectedValue(new Error('fail'));
      await expect(pgMaterialRepository.list('en')).rejects.toThrow('fail');
    });
  });

  describe('getBySlug', () => {
    it('should carry the version hash of the row', async () => {
      mockEM.findOne.mockResolvedValue({ ...entityRow, versionHash: 'aaaa1111' });

      const result = await pgMaterialRepository.getBySlug('en', 'any');

      expect(result?.versionHash).toBe('aaaa1111');
    });

    it('should return mapped MaterialMetadata when found', async () => {
      mockEM.findOne.mockResolvedValue(entityRow);

      const result = await pgMaterialRepository.getBySlug('en', 'test-material');

      expect(result).not.toBeNull();
      expect(result?.slug).toBe('test-material');
      expect(result?.quality).toBe('superior');
    });

    it('should query by locale and slug', async () => {
      mockEM.findOne.mockResolvedValue(null);
      await pgMaterialRepository.getBySlug('en', 'test-material');
      expect(mockEM.findOne).toHaveBeenCalledWith(
        expect.anything(),
        {
          locale: 'en',
          slug: 'test-material',
        },
        { populate: [] },
      );
    });

    it('should return null when not found', async () => {
      mockEM.findOne.mockResolvedValue(null);
      const result = await pgMaterialRepository.getBySlug('en', 'missing');
      expect(result).toBeNull();
    });

    it('should throw when the query fails', async () => {
      mockEM.findOne.mockRejectedValue(new Error('fail'));
      await expect(pgMaterialRepository.getBySlug('en', 'test-material')).rejects.toThrow('fail');
    });
  });
});
