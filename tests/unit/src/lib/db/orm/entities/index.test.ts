/**
 * Entity Barrel Export Unit Tests
 *
 * @fileoverview Tests that the entities barrel re-exports all expected classes.
 *
 * @module tests/unit/src/lib/db/orm/entities/index.test
 */

import {
    HeirloomChargesEmbed,
    HeirloomEntity,
    LoginAttemptEntity,
    MonsterDefenceEmbed,
    MonsterEntity,
    MonsterHPEmbed,
    MonsterSaveEmbed,
    MonsterScoreEmbed,
    MonsterSenseEmbed,
    MonsterSpeedEmbed,
    SchemaMigrationEntity,
    SessionEntity,
    SpellComponentEmbed,
    SpellEntity,
    SpellListEntity,
    RuleEntity,
    TrinketEntity,
    WorldEntity,
    TrinketSavingThrowEmbed,
    UserEntity,
} from '@/lib/db/orm/entities';
import { describe, expect, it } from 'vitest';

describe('entities/index barrel', () => {
  it('should re-export all entity classes', () => {
    expect(UserEntity).toBeDefined();
    expect(SessionEntity).toBeDefined();
    expect(LoginAttemptEntity).toBeDefined();
    expect(MonsterEntity).toBeDefined();
    expect(SpellEntity).toBeDefined();
    expect(SpellListEntity).toBeDefined();
    expect(HeirloomEntity).toBeDefined();
    expect(TrinketEntity).toBeDefined();
    expect(RuleEntity).toBeDefined();
    expect(WorldEntity).toBeDefined();
    expect(SchemaMigrationEntity).toBeDefined();
  });

  it('should re-export all embeddable classes', () => {
    expect(MonsterDefenceEmbed).toBeDefined();
    expect(MonsterHPEmbed).toBeDefined();
    expect(MonsterSpeedEmbed).toBeDefined();
    expect(MonsterScoreEmbed).toBeDefined();
    expect(MonsterSaveEmbed).toBeDefined();
    expect(MonsterSenseEmbed).toBeDefined();
    expect(SpellComponentEmbed).toBeDefined();
    expect(HeirloomChargesEmbed).toBeDefined();
    expect(TrinketSavingThrowEmbed).toBeDefined();
  });
});
