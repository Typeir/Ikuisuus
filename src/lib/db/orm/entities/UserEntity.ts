/**
 * @fileoverview Entity of the `user` table.
 *
 * @module lib/db/orm/entities/UserEntity
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { OrmEntity, OrmPrimaryKey, OrmProperty } from '@/lib/db/orm/schema';

/**
 * A person who may sign in.
 */
@OrmEntity('UserEntity', { tableName: 'user' })
export class UserEntity {
  @OrmPrimaryKey({ type: 'string' })
  user!: string;

  @OrmProperty({ type: 'string', fieldName: 'password_hash' })
  passwordHash!: string;

  @OrmProperty({ type: 'number', columnType: 'integer' })
  role!: number;

  @OrmProperty({
    type: 'Date',
    fieldName: 'created_at',
    columnType: 'timestamptz',
    defaultRaw: 'now()',
  })
  createdAt!: Date;

  @OrmProperty({
    type: 'Date',
    fieldName: 'updated_at',
    columnType: 'timestamptz',
    defaultRaw: 'now()',
  })
  updatedAt!: Date;
}
