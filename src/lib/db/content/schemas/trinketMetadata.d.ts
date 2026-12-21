/**
 * @fileoverview Trinket Metadata Domain Schema
 * @description Canonical TypeScript types derived from the real metadata output of
 * `scripts/metadata/generateTrinketMetadata.ts`.
 *
 * @module lib/db/content/schemas/trinketMetadata
 * @version 1.0.0
 * @author Typeir
 * @since 2026-03-08
 */

import type { BaseMetadata } from './baseMetadata';

/**
 * Complete trinket metadata record as emitted by the generator.
 *
 * @interface TrinketMetadata
 * @property {string} itemType - Item category (e.g. "Adventuring Gear")
 * @property {string} [damage] - Damage dice expression (e.g. "1d6")
 * @property {string} [damageType] - Damage type (e.g. "piercing", "bludgeoning")
 * @property {string[]} [properties] - Item properties (e.g. ["thrown", "special"])
 * @property {string} [range] - Weapon or thrown range (e.g. "30/60")
 * @property {string} [weight] - Item weight in its native unit (e.g. "1 burden per 5")
 * @property {number} [weightPer] - Stack size the weight is stated for, so a single unit weighs `weight / weightPer`
 * @property {Object} [savingThrow] - Saving throw info matching `TrinketSavingThrowEmbed`
 * @property {number} [savingThrow.dc] - Saving throw DC
 * @property {string} [savingThrow.ability] - Saving throw ability (e.g. "dexterity")
 * @property {string[]} [specialEffects] - Special effect keywords (e.g. ["restrain", "trip"])
 * @property {string[]} [inflictsConditions] - Conditions inflicted (e.g. ["prone"])
 */
export interface TrinketMetadata extends BaseMetadata {
  itemType: string;
  damage?: string;
  damageType?: string;
  properties?: string[];
  range?: string;
  weight?: string;
  weightPer?: number;
  savingThrow?: {
    dc?: number;
    ability?: string;
  };
  specialEffects?: string[];
  inflictsConditions?: string[];
  description?: string;
}

/**
 * Lightweight projection for table display.
 *
 * @interface TrinketIndexEntry
 * @property {string} itemType - Item category
 * @property {string} [damage] - Damage dice expression
 * @property {string} [damageType] - Damage type
 */
export interface TrinketIndexEntry {
  slug: string;
  title: string;
  itemType: string;
  damage?: string;
  damageType?: string;
}
