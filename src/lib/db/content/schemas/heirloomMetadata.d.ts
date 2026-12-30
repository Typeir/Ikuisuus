/**
 * @fileoverview Heirloom Metadata Domain Schema
 * @description Canonical TypeScript types derived from the real metadata output of
 * `scripts/metadata/generateHeirloomMetadata.ts`.
 *
 * @module lib/db/content/schemas/heirloomMetadata
 * @version 1.0.0
 * @author Typeir
 * @since 2026-03-08
 */

import type { BaseMetadata } from './baseMetadata';

/**
 * Charge economy info parsed from the item description.
 *
 * @property {string} [initial] - Initial charge count or dice expression (e.g. "10", "1d6+4")
 * @property {string} [recharge] - Recharge formula (e.g. "1d6+4 at dawn")
 * @property {boolean} [depletes] - True if the item becomes permanently inert when charges are exhausted
 */
export interface HeirloomCharges {
  initial?: string;
  recharge?: string;
  depletes?: boolean;
}

/**
 *
 * Complete heirloom metadata record as emitted by the generator.
 *
 * @interface HeirloomMetadata
 * @property {string} [rarity] - Rarity tier (e.g. "common", "uncommon", "rare", "very rare", "legendary")
 * @property {string} [itemType] - High-level item category (e.g. "weapon", "armor", "wondrous item")
 * @property {string} [weaponType] - Specific weapon/armor subtype (e.g. "curved longsword", "cloak")
 * @property {string} [chassis] - Weapon chassis (e.g. "hilted")
 * @property {string} [finish] - Base damage finish (e.g. "edged")
 * @property {string} [art] - Weapon art the base is built under (e.g. "vexing")
 * @property {string[]} [catalyst] - Catalyst types the item channels (e.g. ["fold", "key"])
 * @property {boolean} [requiresAttunement] - Whether attunement is required
 * @property {string} [attunementRequirements] - Specific attunement restrictions (e.g. "by a paladin")
 * @property {string[]} [weaponProperties] - Weapon property keywords (e.g. ["finesse", "martial", "versatile"])
 * @property {string[]} [mastery] - Weapon mastery keywords (e.g. ["hamper", "cleave"])
 * @property {string} [weaponDamage] - Weapon damage dice expression (e.g. "1d10").
 * @property {string} [weaponDamageType] - Weapon damage type (e.g. "slashing").
 * @property {string} [versatileDamage] - Versatile damage dice expression (e.g. "1d12").
 * @property {number} [hitModifier] - Magic weapon attack bonus (e.g. +1, +3)
 * @property {string} [range] - Weapon or thrown range (e.g. "30/90")
 * @property {string} [weight] - Item weight in its native unit (e.g. "3 burden")
 * @property {number} [weightPer] - Stack size the weight is stated for, so a single unit weighs `weight / weightPer`
 * @property {string[]} [damageTypesDealt] - Damage types the item can deal
 * @property {string[]} [savingThrowTypes] - Saving throw types the item requires
 * @property {HeirloomCharges} [charges] - Charge economy info (initial count, recharge formula, depletion flag)
 */
export interface HeirloomMetadata extends BaseMetadata {
  rarity?: string;
  itemType?: string;
  weaponType?: string;
  chassis?: string;
  finish?: string;
  art?: string;
  catalyst?: string[];
  requiresAttunement?: boolean;
  attunementRequirements?: string;
  weaponProperties?: string[];
  mastery?: string[];
  weaponDamage?: string;
  weaponDamageType?: string;
  versatileDamage?: string;
  hitModifier?: number;
  range?: string;
  weight?: string;
  weightPer?: number;
  damageTypesDealt?: string[];
  savingThrowTypes?: string[];
  charges?: HeirloomCharges;
  indexVersion?: number;
}

/**
 * Lightweight projection for table and dropdown display.
 *
 * @interface HeirloomIndexEntry
 * @property {string} [rarity] - Rarity tier
 * @property {string} [itemType] - Item category
 * @property {boolean} [requiresAttunement] - Whether attunement is required
 */
export interface HeirloomIndexEntry {
  slug: string;
  title: string;
  rarity?: string;
  itemType?: string;
  requiresAttunement?: boolean;
}
