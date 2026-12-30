/**
 * @fileoverview Schema Barrel Export
 * @description Re-exports all domain metadata schemas from a single entry point.
 *
 * @module lib/db/content/schemas
 * @version 1.0.0
 * @author Typeir
 * @since 2026-03-08
 */

export type { BaseMetadata } from './baseMetadata';
export type { RuleMetadata } from './ruleMetadata';
export type { WorldMetadata } from './worldMetadata';

export type {
    BloodlineBoon,
    BloodlineCoreFeatures,
    BloodlineIndexEntry,
    BloodlineMetadata
} from './bloodlineMetadata';

export type {
    MonsterDefence,
    MonsterHP,
    MonsterIndexEntry,
    MonsterMetadata,
    MonsterSenses,
    MonsterSpeed
} from './monsterMetadata';

export type { HeirloomIndexEntry, HeirloomMetadata } from './heirloomMetadata';

export type {
    SpellIndexEntry,
    SpellListRef,
    SpellMetadata
} from './spellMetadata';

export type { DraftInput, DraftMetadata, DraftStatus } from './draftMetadata';
export type { TrinketIndexEntry, TrinketMetadata } from './trinketMetadata';
export type { MaterialIndexEntry, MaterialMetadata } from './materialMetadata';

export type {
    AlwaysPreparedSpells,
    SpecializationFeature,
    SpecializationIndexEntry,
    SpecializationMetadata,
    SpecializationSpellcasting
} from './specializationMetadata';

export type {
    VocationFeature,
    VocationIndexEntry,
    VocationMetadata,
    VocationSkillProficiencies,
    VocationSpellcasting
} from './vocationMetadata';

export type { FeatAbilityIncrease, FeatMetadata } from './featMetadata';

