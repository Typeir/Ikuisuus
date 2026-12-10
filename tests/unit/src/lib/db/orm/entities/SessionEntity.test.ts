/**
 * @fileoverview Tests for the session entity.
 *
 * @module tests/unit/src/lib/db/orm/entities/SessionEntity.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { SessionEntity } from '@/lib/db/orm/entities/SessionEntity';
import { toSchemas } from '@/lib/db/orm/schema';
import { describe, expect, it } from 'vitest';

describe('SessionEntity', () => {
  it('maps to the session table', () => {
    const [schema] = toSchemas([SessionEntity]);

    expect(schema.meta.tableName).toBe('session');
  });

  it('holds the token digest, the owner and three times', () => {
    const [schema] = toSchemas([SessionEntity]);
    const columns = Object.entries(schema.meta.properties).map(
      ([name, property]) => property.fieldName ?? name,
    );

    expect(columns.sort()).toEqual([
      'created_at',
      'expires_at',
      'id',
      'last_seen_at',
      'user',
    ]);
  });

  it('indexes the owner and the expiry', () => {
    const [schema] = toSchemas([SessionEntity]);
    const indexed = schema.meta.indexes.map((index) => index.properties);

    expect(indexed.flat().sort()).toEqual(['expiresAt', 'user']);
  });

  it('accepts field assignments', () => {
    const entity = new SessionEntity();
    entity.id = 'a'.repeat(64);
    entity.user = 'example-name';

    expect(entity).toMatchObject({ user: 'example-name' });
  });
});
