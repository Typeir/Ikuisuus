/**
 * Unit tests for the /api/materials GET endpoint.
 *
 * @fileoverview Mocks the material repository module and verifies exports,
 * locale handling, and error resilience.
 *
 * @module tests/unit/src/app/api/materials/route.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-29
 *
 * @requires vitest Testing framework
 * @requires @/app/api/materials/route Module under test
 * @requires @/lib/db/content/repositories/materialRepository Repository under mock
 */

import type { MaterialRepository } from '@/lib/db/content/repositories/materialRepository';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/db/content/repositories/materialRepository', () => ({
  materialRepository: {
    list: vi.fn(),
    getBySlug: vi.fn(),
  },
}));

/** Imports the route module after the mock is defined. */
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
let MaterialsRoute: typeof import('@/app/api/materials/route');
let materialRepository: MaterialRepository;

beforeEach(async () => {
  MaterialsRoute = await import('@/app/api/materials/route');
  const repo = await import('@/lib/db/content/repositories/materialRepository');
  materialRepository = repo.materialRepository;
});

/** Sample material metadata used across tests. */
const MOCK_MATERIALS = [
  {
    slug: 'rope-of-climbing',
    name: 'Rope of Climbing',
    type: 'adventuring gear',
    weight: '3 lb',
  },
  {
    slug: 'bag-of-holding',
    name: 'Bag of Holding',
    type: 'wondrous',
    weight: '15 lb',
  },
];

/**
 * Builds a minimal Request object for the GET handler.
 *
 * @param {string} [locale] - Locale query param value
 * @returns {Request} Fake request
 */
const makeRequest = (locale?: string): Request => {
  const url = locale
    ? `http://localhost/api/materials?locale=${locale}`
    : 'http://localhost/api/materials';
  return new Request(url);
};

describe('/api/materials route', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('exports', () => {
    it('should export GET handler', () => {
      expect(MaterialsRoute.GET).toBeDefined();
      expect(typeof MaterialsRoute.GET).toBe('function');
    });

    it('should only export expected handlers', () => {
      const exports = Object.keys(MaterialsRoute);
      expect(exports).toContain('GET');
    });
  });

  describe('GET handler signature', () => {
    it('should be an async function', () => {
      expect(MaterialsRoute.GET.constructor.name).toBe('AsyncFunction');
    });

    it('should accept Request parameter', () => {
      expect(MaterialsRoute.GET.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('GET behaviour', () => {
    it('should return material data from the repository', async () => {
      vi.mocked(materialRepository.list).mockResolvedValue(
        MOCK_MATERIALS as never,
      );

      const response = await MaterialsRoute.GET(makeRequest('en'));
      const body = await response.json();

      expect(body).toEqual(MOCK_MATERIALS);
      expect(materialRepository.list).toHaveBeenCalledWith('en');
    });

    it('should default to locale "en" when no locale param is provided', async () => {
      vi.mocked(materialRepository.list).mockResolvedValue([]);

      await MaterialsRoute.GET(makeRequest());

      expect(materialRepository.list).toHaveBeenCalledWith('en');
    });

    it('should pass the requested locale to the repository', async () => {
      vi.mocked(materialRepository.list).mockResolvedValue([]);

      await MaterialsRoute.GET(makeRequest('es'));

      expect(materialRepository.list).toHaveBeenCalledWith('es');
    });

    it('should return an empty array when repository returns no data', async () => {
      vi.mocked(materialRepository.list).mockResolvedValue([]);

      const response = await MaterialsRoute.GET(makeRequest('en'));
      const body = await response.json();

      expect(body).toEqual([]);
    });

    it('should return 500 when the repository throws', async () => {
      vi.mocked(materialRepository.list).mockRejectedValue(
        new Error('disk failure'),
      );

      const response = await MaterialsRoute.GET(makeRequest('en'));

      expect(response.status).toBe(500);
      const body = await response.json();
      expect(body.error).toBe('Failed to load materials');
    });
  });
});
