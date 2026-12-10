/**
 * @fileoverview Tests for the login attempt entity.
 *
 * @module tests/unit/src/lib/db/orm/entities/LoginAttemptEntity.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { LoginAttemptEntity } from '@/lib/db/orm/entities/LoginAttemptEntity';
import { toSchemas } from '@/lib/db/orm/schema';
import { describe, expect, it } from 'vitest';

describe('LoginAttemptEntity', () => {
  it('maps to the login_attempt table', () => {
    const [schema] = toSchemas([LoginAttemptEntity]);

    expect(schema.meta.tableName).toBe('login_attempt');
  });

  it('holds a hashed key, a count and two times', () => {
    const [schema] = toSchemas([LoginAttemptEntity]);
    const columns = Object.entries(schema.meta.properties).map(
      ([name, property]) => property.fieldName ?? name,
    );

    expect(columns.sort()).toEqual([
      'failures',
      'key',
      'locked_until',
      'window_started_at',
    ]);
  });

  it('accepts field assignments', () => {
    const entity = new LoginAttemptEntity();
    entity.key = 'b'.repeat(64);
    entity.failures = 3;
    entity.lockedUntil = null;

    expect(entity).toMatchObject({ failures: 3, lockedUntil: null });
  });
});
