/**
 * @fileoverview A crafted item written in the heirloom template.
 *
 * @module modules/labs-economy/domain/craft/heirloom
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-21
 */

import type { CraftCatalogue, CraftChoice } from './catalogue';
import type { CraftSheet } from './sheet';

/**
 * A crafted item as the parts of an heirloom page.
 *
 * @property {string} title - Page title.
 * @property {[string, string][]} slots - Attributes of the heirloom element in order.
 * @property {[string, string][]} traits - Name and text of each enchantment.
 * @property {[string, string][]} features - Name and text of each jewel.
 */
export interface CraftHeirloom {
  title: string;
  slots: [string, string][];
  traits: [string, string][];
  features: [string, string][];
}

/**
 * Returns the rarity whose price band holds a price.
 *
 * @function rarityOf
 * @param {CraftCatalogue} c - Catalogue.
 * @param {number} gp - Shop price in gp.
 * @returns {string} Rarity name, empty under the cheapest band.
 */
export function rarityOf(c: CraftCatalogue, gp: number): string {
  return c.rarities
    .filter((r) => r.from <= gp)
    .map((r) => r.name)
    .slice(-1)
    .join('');
}

/**
 * Splits an effect line into its name and its text.
 *
 * @function entryOf
 * @param {string} line - Effect line of a sheet.
 * @returns {[string, string]} Name, with its aspect in brackets, and text.
 */
export function entryOf(line: string): [string, string] {
  const [name, ...text] = line.split(': ');
  return [name.replace('<', '(').replace('>', ')'), text.join(': ')];
}

/**
 * Writes a chosen item as the parts of an heirloom page.
 *
 * @function heirloomOf
 * @param {CraftCatalogue} c - Catalogue.
 * @param {CraftChoice} choice - Choice.
 * @param {CraftSheet} sheet - Its sheet.
 * @param {number} gp - Its shop price in gp.
 * @returns {CraftHeirloom} Heirloom parts.
 */
export function heirloomOf(
  c: CraftCatalogue,
  choice: CraftChoice,
  sheet: CraftSheet,
  gp: number,
): CraftHeirloom {
  const fact: Record<string, string> = Object.fromEntries(sheet.facts);
  const levels = Object.keys(choice.enchants).length;
  const lines = sheet.effects.map(entryOf);
  const traits = lines.slice(0, levels);
  const weapon: [string, string][] = [
    ['base', `${choice.chassis}, ${fact.Finish}, ${choice.art}`],
    ['attributes', fact.Attributes],
    ['quality', choice.rung],
    ['enchantment', traits.map(([name]) => name).join(', ')],
    ['damage', fact.Die],
    ['mastery', fact.Masteries],
    ['masterfulBlow', fact['Masterful Blow']],
  ];
  const armour: [string, string][] = [
    ['pattern', choice.armour],
    ['quality', choice.rung],
    ['enchantment', traits.map(([name]) => name).join(', ')],
    ...sheet.facts
      .slice(1)
      .map(([k, v]): [string, string] => [k.toLowerCase(), v]),
  ];
  const slots: [string, string][] = [
    ['rarity', rarityOf(c, gp)],
    ...(choice.kind === 'weapon' ? weapon : armour),
  ];
  return {
    title: sheet.name,
    slots: slots.filter(([, value]) => value !== '' && value !== 'none'),
    traits,
    features: lines.slice(levels),
  };
}

/**
 * Writes the blocks of one section of an heirloom page.
 *
 * @function blocksOf
 * @param {string} heading - Section heading.
 * @param {string} element - Element name of a block.
 * @param {[string, string][]} entries - Name and text of each block.
 * @returns {string[]} Lines, none for an empty section.
 */
export function blocksOf(
  heading: string,
  element: string,
  entries: [string, string][],
): string[] {
  return entries.flatMap(([name, text], i) => [
    ...(i === 0 ? [`## ${heading}`, ''] : []),
    `<${element}>`,
    '',
    `#### ${name}`,
    '',
    text,
    '',
    `</${element}>`,
    '',
  ]);
}

/**
 * Writes heirloom parts as the MDX source of an heirloom page.
 *
 * @function heirloomMdx
 * @param {CraftHeirloom} h - Heirloom parts.
 * @returns {string} MDX source.
 */
export function heirloomMdx(h: CraftHeirloom): string {
  return [
    `# ${h.title}`,
    '',
    '<Heirloom',
    h.slots.map(([k, v]) => `  ${k}="${v}"`).join('\n') + '>',
    '',
    '---',
    '',
    '## Attributes',
    '',
    '<Attributes />',
    '',
    '<Sheet>',
    '',
    ...blocksOf('Traits', 'Trait', h.traits),
    ...blocksOf('Features', 'Feature', h.features),
    '</Sheet>',
    '',
    '</Heirloom>',
  ].join('\n');
}
