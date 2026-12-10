/**
 * @fileoverview Entity of the `session` table.
 *
 * @module lib/db/orm/entities/SessionEntity
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import {
  OrmEntity,
  OrmIndex,
  OrmPrimaryKey,
  OrmProperty,
} from '@/lib/db/orm/schema';

/**
 * One signed-in session, keyed by the SHA-256 digest of its token.
 */
@OrmEntity('SessionEntity', { tableName: 'session' })
@OrmIndex({ properties: ['user'] })
@OrmIndex({ properties: ['expiresAt'] })
export class SessionEntity {
  @OrmPrimaryKey({ type: 'string' })
  id!: string;

  @OrmProperty({ type: 'string' })
  user!: string;

  @OrmProperty({
    type: 'Date',
    fieldName: 'created_at',
    columnType: 'timestamptz',
    defaultRaw: 'now()',
  })
  createdAt!: Date;

  @OrmProperty({
    type: 'Date',
    fieldName: 'last_seen_at',
    columnType: 'timestamptz',
    defaultRaw: 'now()',
  })
  lastSeenAt!: Date;

  @OrmProperty({
    type: 'Date',
    fieldName: 'expires_at',
    columnType: 'timestamptz',
  })
  expiresAt!: Date;
}
