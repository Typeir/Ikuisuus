/**
 * @fileoverview Creates the full PostgreSQL schema in an empty database.
 *
 * @module scripts/db/pg/init-db
 * @author Typeir
 * @version 2.0.0
 * @since 2026-03-09
 */

import { createLogger } from '@/lib/logging/logger';
import { MikroORM } from '@mikro-orm/postgresql';
import { readFileSync } from 'fs';
import { dirname, join, resolve } from 'path';
import pg from 'pg';
import { fileURLToPath } from 'url';
import { guardDeployWrites } from './deployGuard';
import { createFreshSchema, listMigrations } from './freshSchema';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '../../../');
const MIGRATIONS_DIR = join(__dirname, '..', 'migrations');
const log = createLogger({ script: 'init-db' });

/** Schema parts the entity decorators do not express. */
const SUPPLEMENTARY_STATEMENTS: string[] = [
  `CREATE UNIQUE INDEX IF NOT EXISTS monsters_locale_display_slug_uidx
     ON monsters (locale, COALESCE(sub_slug, slug))`,
  `CREATE INDEX IF NOT EXISTS monsters_tags_gin_idx
     ON monsters USING GIN (tags)`,
  `CREATE INDEX IF NOT EXISTS monster_features_monster_id_idx
     ON monster_features (monster_id)`,
  `CREATE INDEX IF NOT EXISTS monster_features_tags_gin_idx
     ON monster_features USING GIN (tags)`,
  `CREATE INDEX IF NOT EXISTS heirlooms_tags_gin_idx
     ON heirlooms USING GIN (tags)`,
  `CREATE INDEX IF NOT EXISTS spells_tags_gin_idx
     ON spells USING GIN (tags)`,
  `CREATE INDEX IF NOT EXISTS trinkets_tags_gin_idx
     ON trinkets USING GIN (tags)`,
  `CREATE INDEX IF NOT EXISTS materials_tags_gin_idx
     ON materials USING GIN (tags)`,
  `CREATE INDEX IF NOT EXISTS bloodlines_tags_gin_idx
     ON bloodlines USING GIN (tags)`,
  `CREATE INDEX IF NOT EXISTS bloodline_boons_bloodline_id_idx
     ON bloodline_boons (bloodline_id)`,
  `CREATE INDEX IF NOT EXISTS bloodline_boons_sort_order_idx
     ON bloodline_boons (bloodline_id, sort_order)`,
  `CREATE INDEX IF NOT EXISTS bloodline_boons_tags_gin_idx
     ON bloodline_boons USING GIN (tags)`,
  `CREATE INDEX IF NOT EXISTS vocations_tags_gin_idx
     ON vocations USING GIN (tags)`,
  `CREATE INDEX IF NOT EXISTS vocation_features_vocation_id_idx
     ON vocation_features (vocation_id)`,
  `CREATE INDEX IF NOT EXISTS specializations_tags_gin_idx
     ON specializations USING GIN (tags)`,
  `CREATE INDEX IF NOT EXISTS specialization_features_specialization_id_idx
     ON specialization_features (specialization_id)`,
  `CREATE INDEX IF NOT EXISTS specialization_prepared_spells_specialization_id_idx
     ON specialization_prepared_spells (specialization_id)`,
  `CREATE INDEX IF NOT EXISTS audit_logs_timestamp_idx
     ON audit_logs (timestamp DESC)`,
  `CREATE INDEX IF NOT EXISTS audit_logs_token_id_idx
     ON audit_logs (token_id)`,
  `CREATE INDEX IF NOT EXISTS banned_ips_range_idx
     ON banned_ips (range)`,
  `CREATE INDEX IF NOT EXISTS feats_tags_gin_idx
     ON feats USING GIN (tags)`,
  `CREATE INDEX IF NOT EXISTS feat_features_feat_id_idx
     ON feat_features (feat_id)`,
  `CREATE TYPE draft_status AS ENUM ('active', 'pending', 'archived')`,
  `ALTER TABLE drafts
     ALTER COLUMN status DROP DEFAULT,
     ALTER COLUMN status TYPE draft_status USING status::draft_status,
     ALTER COLUMN status SET DEFAULT 'active'::draft_status`,
  `CREATE UNIQUE INDEX IF NOT EXISTS drafts_one_active_per_slug_idx
     ON drafts (locale, slug) WHERE status = 'active'::draft_status`,
];

/**
 * Copies names missing from `process.env` out of `.env.local`.
 *
 * @returns {void}
 */
function loadEnv(): void {
  try {
    const raw = readFileSync(resolve(ROOT, '.env.local'), 'utf8');
    for (const line of raw.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed
        .slice(eqIdx + 1)
        .trim()
        .replace(/^["']|["']$/g, '');
      if (!process.env[key]) process.env[key] = val;
    }
  } catch {
    log.message('.env.local not found, using the process environment.');
  }
}

/**
 * Renders the DDL of every entity registered in `ormConfig`.
 *
 * @returns {Promise<string>} Create statements.
 */
async function renderSchema(): Promise<string> {
  const { ormConfig } = await import('../../../src/lib/db/orm/ormConfig');
  const orm = await MikroORM.init({ ...ormConfig, connect: false, debug: false });

  try {
    return await orm.schema.getCreateSchemaSQL({ wrap: false });
  } finally {
    await orm.close(true);
  }
}

/**
 * Creates the schema in the database `DATABASE_URL` names.
 *
 * @returns {Promise<void>}
 * @throws {Error} When `DATABASE_URL` is unset or the database already holds tables.
 */
async function main(): Promise<void> {
  loadEnv();
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set');

  const migrations = listMigrations(MIGRATIONS_DIR);
  const ddl = await renderSchema();
  const client = new pg.Client({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 10_000,
  });

  await client.connect();
  try {
    await createFreshSchema(client, {
      statements: [ddl, ...SUPPLEMENTARY_STATEMENTS],
      migrations,
    });
  } finally {
    await client.end();
  }

  log.message('✅  Schema created.', { migrationsRecorded: migrations.length });
}

guardDeployWrites('database initialisation');

main().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);
  log.error('❌  init-db failed:', { error: message });
  process.exit(1);
});
