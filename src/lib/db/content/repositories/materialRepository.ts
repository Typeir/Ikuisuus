/**
 * @fileoverview Material repository port and factory.
 * @description Defines the material metadata repository contract and resolves
 * the instance from `METADATA_BACKEND` env var.
 *
 * @module lib/db/content/repositories/materialRepository
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-29
 */

import 'server-only';

import { fsMaterialRepository } from '../adapters/fs/fsMaterialRepository';
import { pgMaterialRepository } from '../adapters/pg/pgMaterialRepository';
import type { MaterialMetadata } from '../schemas/materialMetadata';

/**
 * Repository contract for material metadata.
 */
export interface MaterialRepository {
  /**
   * Returns all material metadata records for a locale.
   *
   * @param {string} locale - Locale code (e.g. 'en', 'es')
   * @returns {Promise<MaterialMetadata[]>} Full metadata array
   */
  list(locale: string): Promise<MaterialMetadata[]>;

  /**
   * Returns a single material by slug.
   *
   * @param {string} locale - Locale code
   * @param {string} slug - Material slug identifier
   * @returns {Promise<MaterialMetadata | null>} Matched record or null
   */
  getBySlug(locale: string, slug: string): Promise<MaterialMetadata | null>;
}

/** @property {string} metadataBackend - Active backend */
const metadataBackend = process.env.METADATA_BACKEND || 'fs';

/**
 * Resolves the material repository for the active backend.
 *
 * @returns {MaterialRepository} Material metadata repository
 * @throws {Error} If `METADATA_BACKEND` is not `'fs'` or `'pg'`
 */
const createMaterialRepository = (): MaterialRepository => {
  switch (metadataBackend) {
    case 'pg':
      return pgMaterialRepository;
    case 'fs':
      return fsMaterialRepository;
    default:
      throw new Error(`Unsupported metadata backend: ${metadataBackend}`);
  }
};

/** @property {MaterialRepository} materialRepository - Resolved material repository instance. */
export const materialRepository = createMaterialRepository();
