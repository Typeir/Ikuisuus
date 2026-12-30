/**
 * @fileoverview Game Data Static Accessors
 * @description Typed accessors for shared-data.json game rules, item data,
 * and spell data.
 *
 * @module scripts/metadata/gameData
 * @version 1.0.0
 * @author Typeir
 * @since 2026-03-14
 */

import { TEXT } from './parsingPatterns';
import type { AbilityRef, SharedData } from './sharedData';

/**
 * Accessor methods for game rules data (creature stats, damage, conditions, etc.)
 */
export class GameData {
  /** @returns {string[]} All recognized damage types */
  static getDamageTypes(data: SharedData): string[] {
    return data.gameData.damageTypes;
  }

  /** @returns {string[]} All recognized conditions */
  static getConditions(data: SharedData): string[] {
    return data.gameData.conditions;
  }

  /** @returns {AbilityRef[]} Six ability score references */
  static getAbilities(data: SharedData): AbilityRef[] {
    return data.gameData.abilities;
  }

  /** @returns {string[]} Creature size categories */
  static getSizes(data: SharedData): string[] {
    return data.gameData.sizes;
  }

  /** @returns {string[]} Special sense types */
  static getSenses(data: SharedData): string[] {
    return data.gameData.senses;
  }

  /** @returns {string[]} Movement mode types */
  static getMovementTypes(data: SharedData): string[] {
    return data.gameData.movementTypes;
  }

  /** @returns {string[]} Mechanic keyword types */
  static getMechanicTypes(data: SharedData): string[] {
    return data.gameData.mechanicTypes;
  }

  /** @returns {string[]} Creature type categories */
  static getCreatureTypes(data: SharedData): string[] {
    return data.gameData.creatureTypes;
  }
}

/**
 * Accessor methods for item-related data (rarities, weapon types, properties, etc.)
 */
export class ItemData {
  /** @returns {string[]} Item rarity tiers */
  static getRarities(data: SharedData): string[] {
    return data.itemData.rarities;
  }

  /** @returns {string[]} All item type keywords */
  static getItemTypes(data: SharedData): string[] {
    return data.itemData.itemTypes;
  }

  /** @returns {string[]} Weapon property keywords */
  static getWeaponProperties(data: SharedData): string[] {
    return data.itemData.weaponProperties;
  }

  /** @returns {string[]} Weapon mastery properties */
  static getMasteryProperties(data: SharedData): string[] {
    return data.itemData.masteryProperties;
  }

  /** @returns {string[]} Weapon subtypes */
  static getWeaponTypes(data: SharedData): string[] {
    return data.itemData.weaponTypes;
  }

  /** @returns {string[]} Weapon chassis names */
  static getChassis(data: SharedData): string[] {
    return data.itemData.chassis;
  }

  /** @returns {string[]} Base damage finishes */
  static getFinishes(data: SharedData): string[] {
    return data.itemData.finishes;
  }

  /** @returns {string[]} Weapon art names */
  static getArts(data: SharedData): string[] {
    return data.itemData.arts;
  }

  /** @returns {string[]} Weapon attribute names */
  static getAttributes(data: SharedData): string[] {
    return data.itemData.attributes;
  }

  /** @returns {string[]} Armor subtypes */
  static getArmorTypes(data: SharedData): string[] {
    return data.itemData.armorTypes;
  }

  /** @returns {string[]} Clothing subtypes */
  static getClothingTypes(data: SharedData): string[] {
    return data.itemData.clothingTypes;
  }

  /** @returns {string[]} Base item categories (weapon, armor, clothing) */
  static getBaseCategoryTypes(data: SharedData): string[] {
    return data.itemData.baseCategoryTypes;
  }

  /**
   * Detects the item type the header values name, by the bare word or by a known type.
   *
   * @param {string[]} values - Header values, most telling first
   * @param {SharedData} data - Shared data object
   * @returns {string | undefined} Detected item type or undefined
   */
  static detectItemType(values: string[], data: SharedData): string | undefined {
    const itemTypes = this.getItemTypes(data);
    const weaponTypes = this.getWeaponTypes(data);
    const armorTypes = this.getArmorTypes(data);
    const clothingTypes = this.getClothingTypes(data);

    const weaponPattern =
      weaponTypes.length > 0
        ? new RegExp(
            `\\b(${weaponTypes.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')}|weapon)\\b`,
            'i',
          )
        : /\bweapon\b/i;

    const armorPattern =
      armorTypes.length > 0
        ? new RegExp(
            `\\b(${armorTypes.map((a) => a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')}|armor)\\b`,
            'i',
          )
        : /\barmor\b/i;

    const clothingPattern =
      clothingTypes.length > 0
        ? new RegExp(
            `\\b(${clothingTypes.map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')}|clothing)\\b`,
            'i',
          )
        : /\bclothing\b/i;

    for (const value of values) {
      if (/\bweapon\b/i.test(value)) return 'weapon';
      if (/\barmor\b/i.test(value)) return 'armor';
      if (/\bclothing\b/i.test(value)) return 'clothing';

      for (const itemType of itemTypes) {
        const escapedType = itemType.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        if (new RegExp(`\\b${escapedType}\\b`, 'i').test(value)) {
          return itemType;
        }
      }

      if (weaponPattern.test(value)) return 'weapon';
      if (armorPattern.test(value)) return 'armor';
      if (clothingPattern.test(value)) return 'clothing';
    }

    return undefined;
  }
}
