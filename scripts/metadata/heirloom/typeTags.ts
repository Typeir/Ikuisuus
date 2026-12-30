/**
 * @fileoverview Turns the types and properties of an heirloom into tags.
 *
 * @module scripts/metadata/heirloom/typeTags
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-30
 */

import { createLogger } from '@/lib/logging/logger';
import { GameData, ItemData } from '../gameData';
import type { SharedData } from '../sharedData';

const log = createLogger({ component: 'HeirloomMetadataGenerator' });

/** Weight classes of armor. */
const ARMOR_CLASSES = ['light', 'medium', 'heavy'];

/**
 * Tag of a value in a group.
 *
 * @param {string} group - Tag group
 * @param {string} value - Value
 * @returns {string} Tag
 */
function tagOf(group: string, value: string): string {
  return `${group}:${value.replace(/\s+/g, '-')}`;
}

/**
 * Tags a value when its group knows it.
 *
 * @param {string} group - Tag group
 * @param {string | undefined} value - Value
 * @param {readonly string[]} vocabulary - Values of the group
 * @param {string} label - Heirloom name, for the warning
 * @returns {string[]} The tag, or none with a warning
 */
export function vocabularyTag(
  group: string,
  value: string | undefined,
  vocabulary: readonly string[],
  label: string,
): string[] {
  const name = value?.trim().toLowerCase();
  if (!name) return [];
  if (vocabulary.some((entry) => entry.toLowerCase() === name)) {
    return [tagOf(group, name)];
  }
  log.warning(`${label}: "${value}" is not a known ${group}, so it gives no tag`);
  return [];
}

/**
 * Tags a specific type with the group that knows it.
 *
 * @param {string} type - Specific type, a size word before it allowed
 * @param {string} label - Heirloom name, for the warning
 * @param {SharedData} sharedData - Shared game data
 * @param {boolean} quiet - Whether an unknown type gives no warning
 * @returns {string[]} Tags
 */
export function typeTags(
  type: string,
  label: string,
  sharedData: SharedData,
  quiet: boolean,
): string[] {
  const [first, ...rest] = type.trim().toLowerCase().split(/\s+/);
  const isSized =
    rest.length > 0 &&
    GameData.getSizes(sharedData).some((size) => size.toLowerCase() === first);
  const sizes = isSized ? [`size:${first}`] : [];
  const name = (isSized ? rest : [first, ...rest]).join(' ');
  const armorClass = name.replace(/\s+armou?r$/, '');
  const armor = ARMOR_CLASSES.includes(armorClass) ? armorClass : name;

  const groups: ReadonlyArray<readonly [string, string, readonly string[]]> = [
    ['weapon', name, ItemData.getWeaponTypes(sharedData)],
    [
      'armor',
      armor,
      [...ItemData.getArmorTypes(sharedData), ...ARMOR_CLASSES],
    ],
    [
      'item',
      name,
      [
        ...ItemData.getItemTypes(sharedData),
        ...ItemData.getBaseCategoryTypes(sharedData),
      ],
    ],
  ];
  const match = groups.find(([, value, vocabulary]) =>
    vocabulary.some((entry) => entry.toLowerCase() === value),
  );
  if (match) return [...sizes, tagOf(match[0], match[1])];
  if (!quiet) {
    log.warning(
      `${label}: "${type}" is not a known weapon, armor or item type, so it gives no tag`,
    );
  }
  return sizes;
}
