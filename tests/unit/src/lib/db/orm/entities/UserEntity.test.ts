/**
 * @fileoverview Tests for the user entity.
 *
 * @module tests/unit/src/lib/db/orm/entities/UserEntity.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { UserEntity } from '@/lib/db/orm/entities/UserEntity';
import { toSchemas } from '@/lib/db/orm/schema';
import { describe, expect, it } from 'vitest';

describe('UserEntity', () => {
  it('maps to the user table', () => {
    const [schema] = toSchemas([UserEntity]);

    expect(schema.meta.tableName).toBe('user');
  });

  it('holds only the ruled columns', () => {
    const [schema] = toSchemas([UserEntity]);
    const columns = Object.entries(schema.meta.properties).map(
      ([name, property]) => property.fieldName ?? name,
    );

    expect(columns.sort()).toEqual([
      'created_at',
      'password_hash',
      'role',
      'updated_at',
      'user',
    ]);
  });

  it('keeps the role an integer and the name the key', () => {
    const [schema] = toSchemas([UserEntity]);

    expect(schema.meta.properties.role.columnType).toBe('integer');
    expect(schema.meta.properties.user.primary).toBe(true);
  });

  it('accepts field assignments', () => {
    const entity = new UserEntity();
    entity.user = 'example-name';
    entity.role = 1;

    expect(entity).toMatchObject({ user: 'example-name', role: 1 });
  });
});
