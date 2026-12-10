/**
 * @fileoverview Entity of the `login_attempt` table.
 *
 * @module lib/db/orm/entities/LoginAttemptEntity
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { OrmEntity, OrmPrimaryKey, OrmProperty } from '@/lib/db/orm/schema';

/**
 * Failed logins counted against one hashed throttle key.
 */
@OrmEntity('LoginAttemptEntity', { tableName: 'login_attempt' })
export class LoginAttemptEntity {
  @OrmPrimaryKey({ type: 'string' })
  key!: string;

  @OrmProperty({ type: 'number', columnType: 'integer', default: 0 })
  failures!: number;

  @OrmProperty({
    type: 'Date',
    fieldName: 'window_started_at',
    columnType: 'timestamptz',
    defaultRaw: 'now()',
  })
  windowStartedAt!: Date;

  @OrmProperty({
    type: 'Date',
    fieldName: 'locked_until',
    columnType: 'timestamptz',
    nullable: true,
  })
  lockedUntil?: Date | null;
}
