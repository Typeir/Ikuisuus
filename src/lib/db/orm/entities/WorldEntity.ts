/**
 * @fileoverview MikroORM Entity — World
 * @description One row per lore page.
 *
 * @module lib/db/orm/entities/WorldEntity
 * @version 1.0.0
 * @author Typeir
 * @since 2026-08-17
 */

import {
  OrmEntity,
  OrmIndex,
  OrmPrimaryKey,
  OrmProperty,
  OrmUnique,
} from '@/lib/db/orm/schema';

/**
 * MikroORM entity for the `world` table.
 *
 * @property {string[]} produces - Shard ids this file defines
 * @property {string[]} consumes - Shard ids this file ingests
 * @property {string[]} consumers - Files ingesting a shard this one defines
 */
@OrmEntity('WorldEntity', { tableName: 'world' })
@OrmUnique({ properties: ['locale', 'slug'] })
@OrmIndex({ properties: ['locale', 'category'], name: 'world_locale_category_idx' })
export class WorldEntity {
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

  @OrmProperty({ type: 'string', nullable: true })
  category?: string | null;

  @OrmProperty({ type: 'string[]' })
  tags: string[] = [];

  @OrmProperty({ type: 'string[]' })
  produces: string[] = [];

  @OrmProperty({ type: 'string[]' })
  consumes: string[] = [];

  @OrmProperty({ type: 'string[]' })
  consumers: string[] = [];

  @OrmProperty({ type: 'string[]' })
  aliases: string[] = [];

  @OrmProperty({ type: 'string[]', fieldName: 'related_slugs' })
  relatedSlugs: string[] = [];

  /** @property {string[]} knowledgeTiers - Knowledge-tier names */
  @OrmProperty({ type: 'string[]', fieldName: 'knowledge_tiers' })
  knowledgeTiers: string[] = [];

  /** @property {string | null} description - Prose description */
  @OrmProperty({ type: 'text', nullable: true })
  description?: string | null;

  /** @property {string | null} image - Image path */
  @OrmProperty({ type: 'string', nullable: true })
  image?: string | null;

  /** @property {string | null} readingTime - Locale-aware reading time label */
  @OrmProperty({ type: 'string', fieldName: 'reading_time', nullable: true })
  readingTime?: string | null;

  /** @property {string | null} versionHash - FNV-1a content hash for incremental sync */
  @OrmProperty({ type: 'string', fieldName: 'version_hash', nullable: true })
  versionHash?: string | null;
}
