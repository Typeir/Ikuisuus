/**
 * @fileoverview Reads the base, attributes and damage of an heirloom.
 *
 * @module scripts/metadata/heirloom/base
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { ItemData } from '../gameData';
import type { GoldenSlot } from '../golden/types';
import type { SharedData } from '../sharedData';
import { plain } from '../textUtils';

/**
 * A base written as chassis, finish and art.
 *
 * @property {string} chassis - Chassis name
 * @property {string} [finish] - Base damage finish
 * @property {string} [art] - Art the base is built under
 */
export interface BuiltBase {
  chassis: string;
  finish?: string;
  art?: string;
}

/**
 * A base written as a noun with an optional list in brackets.
 *
 * @property {string} [type] - Specific type
 * @property {boolean} listed - Whether the type comes from the list
 * @property {string[]} properties - Weapon properties
 * @property {string[]} tags - Tags the other list entries give
 */
export interface NounBase {
  type?: string;
  listed: boolean;
  properties: string[];
  tags: string[];
}

/**
 * Damage an heirloom deals.
 *
 * @property {string} damage - Dice
 * @property {string} damageType - Damage type
 * @property {string} [versatileDamage] - Dice when held in two hands
 */
export interface HeirloomDamage {
  damage: string;
  damageType: string;
  versatileDamage?: string;
}

/**
 * Splits a list at the commas that stand outside brackets.
 *
 * @param {string} text - List
 * @returns {string[]} Entries
 */
export function splitOutsideBrackets(text: string): string[] {
  const parts = [''];
  let depth = 0;
  for (const letter of text) {
    if (letter === '(') depth += 1;
    if (letter === ')') depth -= 1;
    if (letter === ',' && depth === 0) parts.push('');
    else parts[parts.length - 1] += letter;
  }
  return parts.map((part) => part.trim()).filter(Boolean);
}

/**
 * Text inside the first brackets, brackets within it kept.
 *
 * @param {string} text - Text
 * @returns {string} Inner text, empty without brackets
 */
function firstBracket(text: string): string {
  const open = text.indexOf('(');
  let depth = 0;
  for (let index = open; index >= 0 && index < text.length; index += 1) {
    if (text[index] === '(') depth += 1;
    if (text[index] === ')') depth -= 1;
    if (depth === 0) return text.slice(open + 1, index);
  }
  return '';
}

/**
 * Whether a list holds a name, letter case aside.
 *
 * @param {readonly string[]} names - Names
 * @param {string} name - Name in lower case
 * @returns {boolean} True when it does
 */
function holds(names: readonly string[], name: string): boolean {
  return names.some((entry) => entry.toLowerCase() === name);
}

/**
 * Reads a base of the form "Chassis, Finish, Art".
 *
 * @param {string} base - Base slot
 * @param {SharedData} sharedData - Shared game data
 * @returns {BuiltBase | undefined} The three parts, undefined for a noun base
 */
export function readBuiltBase(
  base: string,
  sharedData: SharedData,
): BuiltBase | undefined {
  const parts = base.split(',').map((part) => part.trim().toLowerCase());
  const [first] = parts[0].split(/\s+(?:\+|or)\s+/);
  if (!ItemData.getChassis(sharedData).includes(first)) return undefined;
  const finishes = ItemData.getFinishes(sharedData);
  const arts = ItemData.getArts(sharedData);
  return {
    chassis: parts[0],
    finish: parts.find((part) => finishes.includes(part)),
    art: parts.find((part) => arts.includes(part)),
  };
}

/**
 * Reads a base of the form "Type (entries)" or "Type, Subtype".
 *
 * @param {string} base - Base slot
 * @param {SharedData} sharedData - Shared game data
 * @returns {NounBase} Type, properties and tags
 */
export function readNounBase(base: string, sharedData: SharedData): NounBase {
  const open = base.indexOf('(');
  const [head, ...rest] = splitOutsideBrackets(base);
  const noun = open === -1 ? head : base.slice(0, open).trim();
  const inner = open === -1 ? rest : splitOutsideBrackets(firstBracket(base));
  const isWeapon = holds(ItemData.getWeaponTypes(sharedData), noun.toLowerCase());
  const known = ItemData.getWeaponProperties(sharedData);
  const properties: string[] = [];
  const tags: string[] = [];

  for (const entry of inner.map(plain)) {
    const name = entry.toLowerCase();
    const [qualified] = name.split(/\s/);
    const slug = name.replace(/\s+/g, '-');
    if (known.includes(name)) properties.push(name);
    else if (known.includes(qualified)) properties.push(qualified);
    else if (holds(ItemData.getArmorTypes(sharedData), name)) {
      tags.push(`armor:${slug}`);
    } else tags.push(`${isWeapon ? 'unique' : 'slot'}:${slug}`);
  }

  const isCategory = holds(
    ItemData.getBaseCategoryTypes(sharedData),
    noun.toLowerCase(),
  );
  return {
    type: isCategory ? inner[0] : noun,
    listed: isCategory && inner.length > 0,
    properties,
    tags,
  };
}

/**
 * Reads the attributes slot.
 *
 * @param {string} text - Attributes slot
 * @returns {{ attributes: string[]; catalyst: string[] }} Attribute names and the catalyst types
 */
export function readAttributes(text: string): {
  attributes: string[];
  catalyst: string[];
} {
  const attributes: string[] = [];
  const catalyst: string[] = [];
  for (const entry of splitOutsideBrackets(text)) {
    const [name, list = ''] = entry.toLowerCase().split(/\s*\(/);
    attributes.push(name);
    if (name === 'catalyst') {
      catalyst.push(
        ...list
          .replace(')', '')
          .split(',')
          .map((type) => type.trim())
          .filter(Boolean),
      );
    }
  }
  return { attributes, catalyst };
}

/**
 * Reads the damage slots.
 *
 * @param {GoldenSlot | undefined} damage - Damage slot
 * @param {GoldenSlot | undefined} versatile - Versatile slot
 * @returns {HeirloomDamage | undefined} The first dice that name a type
 */
export function readHeirloomDamage(
  damage: GoldenSlot | undefined,
  versatile: GoldenSlot | undefined,
): HeirloomDamage | undefined {
  const typed = damage?.dice?.find(({ damageType }) => damageType);
  if (!typed?.damageType) return undefined;
  return {
    damage: typed.dice,
    damageType: typed.damageType.toLowerCase(),
    versatileDamage: versatile?.dice?.[0]?.dice,
  };
}
