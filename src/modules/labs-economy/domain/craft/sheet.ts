/**
 * @fileoverview Sheet of a chosen weapon or armour, with its effects and broken rules.
 *
 * @module modules/labs-economy/domain/craft/sheet
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-21
 */

import {
  listOf,
  type CraftCatalogue,
  type CraftChoice,
  type CraftRung,
} from './catalogue';

/**
 * Art tiers by the number of attributes a weapon carries.
 *
 * @constant TIERS
 * @type {readonly string[]}
 */
const TIERS: readonly string[] = [
  'Familiar',
  'Familiar',
  'Proficient',
  'Expert',
  'Savant',
];

/**
 * A chosen item read as a sheet.
 *
 * @property {string} name - What it is.
 * @property {[string, string][]} facts - Labelled facts in order.
 * @property {string[]} effects - Text of each enchantment and jewel.
 * @property {string[]} problems - Rules the choice breaks.
 * @property {number} base - Mundane price in gp.
 * @property {number} materials - Materials of its recipe.
 */
export interface CraftSheet {
  name: string;
  facts: [string, string][];
  effects: string[];
  problems: string[];
  base: number;
  materials: number;
}

/**
 * Returns the rung a choice names.
 *
 * @function rungOf
 * @param {CraftCatalogue} c - Catalogue.
 * @param {CraftChoice} choice - Choice.
 * @returns {CraftRung} Chosen rung, Mundane when the name is unknown.
 */
export function rungOf(c: CraftCatalogue, choice: CraftChoice): CraftRung {
  return (
    c.rungs.find((r) => r.name === choice.rung) ?? { name: 'Mundane', step: 0 }
  );
}

/**
 * Returns the die a number of steps from a die on the ladder.
 *
 * @function stepDie
 * @param {readonly string[]} ladder - Dice ladder.
 * @param {string} die - Starting die.
 * @param {number} steps - Steps up, or down when negative.
 * @returns {string} Die, held at both ends of the ladder.
 */
export function stepDie(
  ladder: readonly string[],
  die: string,
  steps: number,
): string {
  const at = Math.max(0, ladder.indexOf(die)) + steps;
  return ladder[Math.max(0, Math.min(ladder.length - 1, at))];
}

/**
 * Returns the text of each enchantment and jewel of a choice.
 *
 * @function effectsOf
 * @param {CraftCatalogue} c - Catalogue.
 * @param {CraftChoice} choice - Choice.
 * @returns {string[]} Enchantments, then jewels.
 */
export function effectsOf(c: CraftCatalogue, choice: CraftChoice): string[] {
  const { ladder } = c.rules;
  const enchants = c.enchants
    .filter((e) => choice.enchants[e.name])
    .map((e) => {
      const level = choice.enchants[e.name];
      const size = e.grows === 'rung' ? ladder[level - 1] : String(level);
      return `${e.name} ${level}: ${e.text.replace('{n}', size)}`;
    });
  const gems = c.gems
    .filter((g) => choice.gems[g.name])
    .map((g) => {
      const step = choice.gems[g.name];
      const quality = c.rungs.find((r) => r.step === step)?.name ?? '';
      const text = g.text
        .split('{n}')
        .join(String(step))
        .replace('{die}', ladder[step]);
      return `${quality} ${g.name} <${g.aspect}>: ${text}`;
    });
  return [...enchants, ...gems];
}

/**
 * Lists the rules a choice of enchantments and jewels breaks.
 *
 * @function slotProblems
 * @param {CraftCatalogue} c - Catalogue.
 * @param {CraftChoice} choice - Choice.
 * @returns {string[]} One line a broken rule.
 */
export function slotProblems(c: CraftCatalogue, choice: CraftChoice): string[] {
  const cap = Math.max(0, rungOf(c, choice).step);
  const levels = Object.values(choice.enchants).reduce((a, b) => a + b, 0);
  const worn = c.gems.filter((g) => choice.gems[g.name]);
  const aspects = worn.map((g) => g.aspect);
  const twice = aspects.filter((a, i) => aspects.indexOf(a) !== i);
  return [
    levels > cap
      ? `${levels} enchantment levels on an item that holds ${cap}`
      : '',
    worn.length > cap
      ? `${worn.length} sockets on an item that holds ${cap}`
      : '',
    ...worn
      .filter((g) => choice.gems[g.name] > cap)
      .map((g) => `${g.name} is of a higher quality than the item`),
    ...[...new Set(twice)].map((a) => `Two jewels carry <${a}>`),
  ].filter(Boolean);
}

/**
 * Reads a chosen weapon.
 *
 * @function weaponSheet
 * @param {CraftCatalogue} c - Catalogue.
 * @param {CraftChoice} choice - Choice.
 * @returns {CraftSheet} Sheet.
 */
export function weaponSheet(
  c: CraftCatalogue,
  choice: CraftChoice,
): CraftSheet {
  const chassis = c.chassis.find((x) => x.name === choice.chassis);
  const art = c.arts.find((x) => x.name === choice.art);
  const held = c.attributes.filter((a) => choice.attributes.includes(a.name));
  const open = listOf(art?.attributes ?? '');
  const steps = held.reduce((sum, a) => sum + (a.steps ?? 0), 0);
  const rung = rungOf(c, choice);
  const count = held.length;
  const factor = c.rules.counts[Math.min(count, c.rules.counts.length - 1)];
  const shut = held.filter((a) => !open.includes(a.name)).map((a) => a.name);
  return {
    name: `${rung.name} ${choice.chassis} ${choice.art} weapon`,
    facts: [
      ['Die', stepDie(c.rules.ladder, chassis?.die ?? '', steps + rung.step)],
      ['Finish', art?.finish ?? ''],
      ['Attributes', held.map((a) => a.name).join(', ') || 'none'],
      ['Art tier to wield it', TIERS[Math.min(count, TIERS.length - 1)]],
      ['Masteries', art?.masteries ?? ''],
      ['Masterful Blow', art?.blow ?? ''],
    ],
    effects: effectsOf(c, choice),
    problems: [
      count > 4 ? `${count} attributes on a weapon that holds 4` : '',
      ...shut.map((name) => `${choice.art} does not open ${name}`),
      held.some((a) => a.name === art?.finish)
        ? `${art?.finish} is already the finish of ${choice.art}`
        : '',
      ...slotProblems(c, choice),
    ].filter(Boolean),
    base: Math.sqrt((chassis?.lo ?? 0) * (chassis?.hi ?? 0)) * factor,
    materials: held.some((a) => a.bigger) ? 4 : 3,
  };
}

/**
 * Reads a chosen armour or shield.
 *
 * @function armourSheet
 * @param {CraftCatalogue} c - Catalogue.
 * @param {CraftChoice} choice - Choice.
 * @returns {CraftSheet} Sheet.
 */
export function armourSheet(
  c: CraftCatalogue,
  choice: CraftChoice,
): CraftSheet {
  const armour = c.armours.find((a) => a.name === choice.armour);
  const rung = rungOf(c, choice);
  return {
    name: `${rung.name} ${choice.armour}`,
    facts: [
      ['Kind', armour?.group ?? ''],
      [
        armour?.stat ?? '',
        String(Math.max(0, (armour?.value ?? 0) + rung.step)),
      ],
    ],
    effects: effectsOf(c, choice),
    problems: slotProblems(c, choice),
    base: armour?.price ?? 0,
    materials: armour?.materials ?? 0,
  };
}

/**
 * Reads a choice of either kind.
 *
 * @function sheetOf
 * @param {CraftCatalogue} c - Catalogue.
 * @param {CraftChoice} choice - Choice.
 * @returns {CraftSheet} Sheet.
 */
export function sheetOf(c: CraftCatalogue, choice: CraftChoice): CraftSheet {
  return choice.kind === 'weapon'
    ? weaponSheet(c, choice)
    : armourSheet(c, choice);
}
