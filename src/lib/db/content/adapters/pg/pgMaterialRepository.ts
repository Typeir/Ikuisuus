/**
 * @fileoverview PostgreSQL Material Repository (MikroORM)
 * @description Implements `MaterialRepository` via MikroORM against the
 * `materials` table.
 *
 * @module lib/db/content/adapters/pg/pgMaterialRepository
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-29
 */

import 'server-only';

import { MaterialEntity } from '@/lib/db/orm/entities/MaterialEntity';
import { nonEmpty, orUndef } from '@/lib/db/orm/helpers';
import type { MaterialRepository } from '../../repositories/materialRepository';
import type { MaterialMetadata } from '../../schemas/materialMetadata';
import { PgMetadataRepository } from './PgMetadataRepository';

/**
 * Maps a material row to its metadata.
 *
 * @param {MaterialEntity} row - Material row
 * @returns {MaterialMetadata} Metadata record
 */
const rowToMaterial = (row: MaterialEntity): MaterialMetadata => ({
  slug: row.slug,
  versionHash: orUndef(row.versionHash),
  title: row.title,
  file: row.file,
  link: row.link,
  forms: row.forms,
  quality: orUndef(row.quality),
  availability: orUndef(row.availability),
  price: orUndef(row.price),
  weight: orUndef(row.weight),
  weightPer: orUndef(row.weightPer),
  tags: nonEmpty(row.tags),
  description: orUndef(row.description),
});

/**
 * MikroORM-backed material repository.
 *
 * @class PgMaterialRepository
 * @extends {PgMetadataRepository<MaterialEntity, MaterialMetadata>}
 * @implements {MaterialRepository}
 */
class PgMaterialRepository
  extends PgMetadataRepository<MaterialEntity, MaterialMetadata>
  implements MaterialRepository
{
  protected readonly entityClass = MaterialEntity;

  protected override orderBy(): Record<string, 'asc' | 'desc'> {
    return { title: 'asc' };
  }

  protected override toMetadata(row: MaterialEntity): MaterialMetadata {
    return rowToMaterial(row);
  }
}

/** @type {MaterialRepository} */
export const pgMaterialRepository: MaterialRepository = new PgMaterialRepository();
