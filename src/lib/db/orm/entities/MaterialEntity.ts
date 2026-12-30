/**
 * @fileoverview MikroORM entity of a material.
 * @description Maps the `materials` table.
 *
 * @module lib/db/orm/entities/MaterialEntity
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-29
 */

import {
  OrmEntity,
  OrmIndex,
  OrmPrimaryKey,
  OrmProperty,
  OrmUnique,
} from '@/lib/db/orm/schema';

/**
 * MikroORM entity for the `materials` table.
 */
@OrmEntity('MaterialEntity', { tableName: 'materials' })
@OrmUnique({ properties: ['locale', 'slug'] })
@OrmIndex({
  properties: ['locale', 'quality'],
  name: 'materials_locale_quality_idx',
})
export class MaterialEntity {
  @OrmPrimaryKey({ type: 'number', autoincrement: true })
  id!: number;

  @OrmProperty({ type: 'string' })
  locale!: string;

  @OrmProperty({ type: 'string' })
  slug!: string;

  @OrmProperty({ type: 'string' })
  title!: string;

  @OrmProperty({ type: 'string' })
  file!: string;

  @OrmProperty({ type: 'string' })
  link!: string;

  @OrmProperty({ type: 'string[]' })
  forms: string[] = [];

  @OrmProperty({ type: 'string', nullable: true })
  quality?: string | null;

  @OrmProperty({ type: 'text', nullable: true })
  availability?: string | null;

  @OrmProperty({ type: 'string', nullable: true })
  price?: string | null;

  @OrmProperty({ type: 'string', nullable: true })
  weight?: string | null;

  @OrmProperty({
    type: 'number',
    columnType: 'smallint',
    fieldName: 'weight_per',
    nullable: true,
  })
  weightPer?: number | null;

  @OrmProperty({ type: 'string[]' })
  tags: string[] = [];

  /** @property {string | null} description - First paragraph of the page */
  @OrmProperty({ type: 'text', nullable: true })
  description?: string | null;

  /** @property {string | null} image - Image path of the page */
  @OrmProperty({ type: 'string', nullable: true })
  image?: string | null;

  /** @property {string | null} versionHash - Content hash for incremental sync */
  @OrmProperty({ type: 'string', fieldName: 'version_hash', nullable: true })
  versionHash?: string | null;
}
