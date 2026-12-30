/**
 * @fileoverview MikroORM Configuration
 * @description Code-first MikroORM config with PostgreSQL, all entities referenced.
 *
 * @module lib/db/orm/ormConfig
 * @version 2.0.0
 * @author Typeir
 * @since 2026-03-11
 */

import { databaseSsl } from '@/lib/db/orm/databaseSsl';
import { toSchemas } from '@/lib/db/orm/schema';
import { defineConfig } from '@mikro-orm/postgresql';
import {
    AuditRecordEntity,
    BannedIpEntity,
    BloodlineBoonEntity,
    BloodlineBoonOptionEntity,
    BloodlineEntity,
    BloodlineFeatureEntity,
    LoginAttemptEntity,
    SessionEntity,
    UserEntity,
    DraftEntity,
    FeatAbilityIncreaseEmbed,
    FeatEntity,
    FeatFeatureEntity,
    HeirloomChargesEmbed,
    HeirloomEntity,
    MonsterDefenceEmbed,
    MonsterEntity,
    MonsterFeatureEntity,
    MonsterHPEmbed,
    MonsterSaveEmbed,
    MonsterScoreEmbed,
    MonsterSenseEmbed,
    MonsterSpeedEmbed,
    RuleEntity,
    SchemaMigrationEntity,
    SpecializationEntity,
    SpecializationFeatureEntity,
    SpecializationPreparedSpellEntity,
    SpecializationSpellcastingEmbed,
    SpellComponentEmbed,
    SpellEntity,
    SpellListEntity,
    MaterialEntity,
    TrinketEntity,
    TrinketSavingThrowEmbed,
    VocationEntity,
    VocationFeatureEntity,
    VocationSkillProficienciesEmbed,
    VocationSpellcastingEmbed,
    WorldEntity,
} from './entities';

/** MikroORM configuration, read from `DATABASE_URL` and `DATABASE_SSL`. */
export const ormConfig = defineConfig({
  clientUrl: process.env.DATABASE_URL,
  driverOptions: {
    connection: {
      ssl: databaseSsl(),
    },
  },
  entities: toSchemas([
    AuditRecordEntity,
    BannedIpEntity,
    BloodlineEntity,
    BloodlineBoonEntity,
    BloodlineBoonOptionEntity,
    BloodlineFeatureEntity,
    DraftEntity,
    FeatEntity,
    FeatFeatureEntity,
    FeatAbilityIncreaseEmbed,
    MonsterEntity,
    MonsterFeatureEntity,
    MonsterDefenceEmbed,
    MonsterHPEmbed,
    MonsterSpeedEmbed,
    MonsterScoreEmbed,
    MonsterSaveEmbed,
    MonsterSenseEmbed,
    HeirloomEntity,
    HeirloomChargesEmbed,
    SpellEntity,
    SpellComponentEmbed,
    SpellListEntity,
    MaterialEntity,
    TrinketEntity,
    TrinketSavingThrowEmbed,
    RuleEntity,
    WorldEntity,
    VocationEntity,
    VocationFeatureEntity,
    VocationSkillProficienciesEmbed,
    VocationSpellcastingEmbed,
    SpecializationEntity,
    SpecializationFeatureEntity,
    SpecializationPreparedSpellEntity,
    SpecializationSpellcastingEmbed,
    LoginAttemptEntity,
    SessionEntity,
    UserEntity,
    SchemaMigrationEntity,
  ]),
  debug: process.env.NODE_ENV !== 'production',
});
