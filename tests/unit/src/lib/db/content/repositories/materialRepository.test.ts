/**
 * materialRepository Factory Unit Tests
 *
 * @fileoverview Tests for the material repository factory + env var switching.
 *
 * @module tests/unit/lib/db/content/repositories/materialRepository
 */

import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/db/content/adapters/fs/fsMaterialRepository', () => ({
  fsMaterialRepository: { list: vi.fn(), getBySlug: vi.fn() },
}));
vi.mock('@/lib/db/content/adapters/pg/pgMaterialRepository', () => ({
  pgMaterialRepository: { list: vi.fn(), getBySlug: vi.fn() },
}));

const originalEnv = process.env.METADATA_BACKEND;

afterEach(() => {
  vi.resetModules();
  vi.restoreAllMocks();
  if (originalEnv === undefined) {
    delete process.env.METADATA_BACKEND;
  } else {
    process.env.METADATA_BACKEND = originalEnv;
  }
});

describe('materialRepository factory', () => {
  it('should default to fs adapter', async () => {
    delete process.env.METADATA_BACKEND;
    const { materialRepository } =
      await import('@/lib/db/content/repositories/materialRepository');
    const { fsMaterialRepository } =
      await import('@/lib/db/content/adapters/fs/fsMaterialRepository');
    expect(materialRepository).toBe(fsMaterialRepository);
  });

  it('should use pg adapter when METADATA_BACKEND=pg', async () => {
    process.env.METADATA_BACKEND = 'pg';
    const { materialRepository } =
      await import('@/lib/db/content/repositories/materialRepository');
    const { pgMaterialRepository } =
      await import('@/lib/db/content/adapters/pg/pgMaterialRepository');
    expect(materialRepository).toBe(pgMaterialRepository);
  });

  it('should throw for unknown backend', async () => {
    process.env.METADATA_BACKEND = 'redis';
    await expect(
      import('@/lib/db/content/repositories/materialRepository'),
    ).rejects.toThrow('Unsupported metadata backend');
  });
});
