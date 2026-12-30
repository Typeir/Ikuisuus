/**
 * @fileoverview PostgreSQL Keyword Link Repository (MikroORM)
 * @description Implements `KeywordLinkRepository` by reading `produces` and
 * `consumes` from every file-level content table.
 *
 * @module lib/db/content/adapters/pg/pgKeywordLinkRepository
 * @version 1.0.0
 * @author Typeir
 * @since 2026-08-31
 */

import 'server-only';

import { BloodlineEntity } from '@/lib/db/orm/entities/BloodlineEntity';
import { FeatEntity } from '@/lib/db/orm/entities/FeatEntity';
import { HeirloomEntity } from '@/lib/db/orm/entities/HeirloomEntity';
import { MonsterEntity } from '@/lib/db/orm/entities/MonsterEntity';
import { RuleEntity } from '@/lib/db/orm/entities/RuleEntity';
import { SpecializationEntity } from '@/lib/db/orm/entities/SpecializationEntity';
import { SpellEntity } from '@/lib/db/orm/entities/SpellEntity';
import { TrinketEntity } from '@/lib/db/orm/entities/TrinketEntity';
import { MaterialEntity } from '@/lib/db/orm/entities/MaterialEntity';
import { VocationEntity } from '@/lib/db/orm/entities/VocationEntity';
import { WorldEntity } from '@/lib/db/orm/entities/WorldEntity';
import { getEM } from '@/lib/db/orm/orm';
import { logger } from '@/lib/logging/logger';
import type { EntityClass } from '@mikro-orm/core';
import type {
  KeywordLink,
  KeywordLinkRepository,
} from '../../repositories/keywordLinkRepository';

const log = logger.child({ module: 'PgKeywordLinkRepository' });

/** Every file-level table carrying the shard columns. */
const ENTITIES = [
  BloodlineEntity,
  FeatEntity,
  HeirloomEntity,
  MonsterEntity,
  RuleEntity,
  SpecializationEntity,
  SpellEntity,
  TrinketEntity,
  MaterialEntity,
  VocationEntity,
  WorldEntity,
] as unknown as EntityClass<KeywordLinkRow>[];

/**
 * The four columns the graph reads, common to every content entity.
 *
 * @interface KeywordLinkRow
 * @property {string} file - Source path
 * @property {string} link - Route without a locale prefix
 * @property {string[]} produces - Shard ids defined
 * @property {string[]} consumes - Shard ids ingested
 */
interface KeywordLinkRow {
  file?: string | null;
  link?: string | null;
  produces?: string[] | null;
  consumes?: string[] | null;
}

/**
 * PostgreSQL-backed keyword link repository.
 *
 * @class PgKeywordLinkRepository
 * @implements {KeywordLinkRepository}
 */
class PgKeywordLinkRepository implements KeywordLinkRepository {
  /**
   * Collects every row that defines or ingests a shard.
   *
   * @param {string} locale - Locale code
   * @returns {Promise<KeywordLink[]>} Participating records
   * @throws {Error} When the database query fails.
   */
  async listLinks(locale: string): Promise<KeywordLink[]> {
    try {
      const em = await getEM();
      const links: KeywordLink[] = [];

      for (const entity of ENTITIES) {
        const rows = await em.find(entity, { locale } as never);

        for (const row of rows as KeywordLinkRow[]) {
          const produces = row.produces ?? [];
          const consumes = row.consumes ?? [];
          if (!row.file || (!produces.length && !consumes.length)) continue;

          links.push({
            file: row.file,
            link: row.link ?? '',
            produces,
            consumes,
          });
        }
      }

      return links;
    } catch (error) {
      log.warning('Keyword link lookup failed', {
        locale,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  }
}

/** @property {KeywordLinkRepository} pgKeywordLinkRepository - Singleton instance. */
export const pgKeywordLinkRepository: KeywordLinkRepository =
  new PgKeywordLinkRepository();
