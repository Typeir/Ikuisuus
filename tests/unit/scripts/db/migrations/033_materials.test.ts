/**
 * @fileoverview Tests for migration 033 against an embedded Postgres.
 * @description Runs the migration and checks the table against its entity.
 *
 * @module tests/unit/scripts/db/migrations/033_materials.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-31
 */

import { MaterialEntity } from '@/lib/db/orm/entities/MaterialEntity';
import { toSchemas } from '@/lib/db/orm/schema';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  down,
  up,
  type MigrationClient,
} from '../../../../../scripts/db/migrations/033_materials';

let db: PGlite;
let client: MigrationClient;

const columnsOf = async (table: string): Promise<string[]> => {
  const { rows } = await db.query<{ column_name: string }>(
    'SELECT column_name FROM information_schema.columns WHERE table_name = $1 ORDER BY column_name',
    [table],
  );
  return rows.map((row) => row.column_name);
};

describe('migration 033', () => {
  beforeAll(() => {
    db = new PGlite();
    client = {
      query: (text: string) => db.query(text),
    } as unknown as MigrationClient;
  });

  afterAll(async () => {
    await db.close();
  });

  it('gives materials the columns of its entity', async () => {
    await up(client);

    const [schema] = toSchemas([MaterialEntity]);
    const mapped = Object.entries(schema.meta.properties)
      .map(([name, property]) => property.fieldName ?? name)
      .sort();

    expect(schema.meta.tableName).toBe('materials');
    expect(await columnsOf('materials')).toEqual(mapped);
  });

  it('indexes quality and tags', async () => {
    const { rows } = await db.query<{ indexname: string }>(
      "SELECT indexname FROM pg_indexes WHERE tablename = 'materials' ORDER BY indexname",
    );

    expect(rows.map((row) => row.indexname)).toEqual([
      'materials_locale_quality_idx',
      'materials_locale_slug_unique',
      'materials_pkey',
      'materials_tags_gin_idx',
    ]);
  });

  it('refuses a second material with the same locale and slug', async () => {
    const insert =
      "INSERT INTO materials (locale, slug, title, file, link, forms, tags) VALUES ('en', 'a', 'A', 'a', 'a', '{}', '{}')";
    await db.query(insert);

    await expect(db.query(insert)).rejects.toThrow('materials_locale_slug_unique');
  });

  it('drops the table on the way down', async () => {
    await down(client);

    expect(await columnsOf('materials')).toEqual([]);
  });
});
