/**
 * @fileoverview Character Sheet Types — compatibility shim
 * @description The canonical character model now lives in the
 * character-builder module's domain layer as `CharacterEntity` (one flat
 * JSON structure
 *
 * @see modules/character-builder/domain/character/characterEntity
 * @version 2.0.0
 * @author Typeir
 * @since 2026-05-08
 * @module src/lib/types/character
 */

export type {
  AbilityImportSource,
  AbilityKey,
  AbilityType,
  CharacterAbility,
  CharacterAttack,
  CharacterCoinHoldings,
  CharacterCurrency,
  CharacterEntity,
  CharacterShard,
  CharacterSheet,
  CharacterSkill,
  CharacterSpellSlot,
  CharacterTool,
  CoinDenomination,
  CompactCharacterRef,
  CurrencySystem,
  EquipmentItem,
  TierLevel,
  VocationEntry,
} from '@/modules/character-builder/domain/character/characterEntity';
