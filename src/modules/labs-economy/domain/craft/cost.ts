/**
 * @fileoverview Price of a chosen item, bought and crafted, and the level a purse first covers it.
 *
 * @module modules/labs-economy/domain/craft/cost
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-21
 */

import type { LadderInput } from '../charts/ladder';
import type { CraftCatalogue, CraftChoice, CraftPurse } from './catalogue';
import { rungOf, type CraftSheet } from './sheet';

/**
 * Price of a chosen item, step by step.
 *
 * @property {[string, number][]} steps - Running price in gp after each step.
 * @property {number} bought - Price in a shop.
 * @property {number} crafted - Cost when the maker buys every material and jewel.
 * @property {number} gathered - Cost when the maker also gathers them.
 * @property {number} dc - Craft DC of its rung, 0 for none.
 */
export interface CraftCost {
  steps: [string, number][];
  bought: number;
  crafted: number;
  gathered: number;
  dc: number;
}

/**
 * First levels one purse covers the three costs.
 *
 * @property {string} purse - Income name.
 * @property {(number | null)[]} from - Level for bought, crafted and gathered, none when never.
 */
export interface CraftAfford {
  purse: string;
  from: (number | null)[];
}

/**
 * Returns the price of one material of a grade.
 *
 * @function materialOf
 * @param {CraftCatalogue} c - Catalogue.
 * @param {number} step - Steps of the grade from Mundane.
 * @returns {number} Price in gp, 0 for a grade with none.
 */
export function materialOf(c: CraftCatalogue, step: number): number {
  return c.rungs.find((r) => r.step === step)?.material ?? 0;
}

/**
 * Prices a chosen item.
 *
 * @function costOf
 * @param {CraftCatalogue} c - Catalogue.
 * @param {CraftChoice} choice - Choice.
 * @param {CraftSheet} sheet - Its sheet.
 * @returns {CraftCost} Steps and the three costs.
 */
export function costOf(
  c: CraftCatalogue,
  choice: CraftChoice,
  sheet: CraftSheet,
): CraftCost {
  const { surplus, jewel } = c.rules;
  const rung = rungOf(c, choice);
  const n = sheet.materials;
  const raised = rung.step > 0;
  const inputs = raised ? sheet.base : sheet.base * (rung.factor ?? 1);
  const body = raised ? n * (rung.material ?? 0) : 0;
  const item = raised ? surplus * sheet.base + body : inputs;
  const levels = Object.values(choice.enchants).reduce((a, b) => a + b, 0);
  const charm = levels > 0 ? n * materialOf(c, levels) : 0;
  const enchanted = item * surplus ** levels + charm;
  const stones = Object.values(choice.gems);
  const setting = stones.length > 0 ? n * materialOf(c, stones.length) : 0;
  const socketed = enchanted * surplus ** stones.length + setting;
  const jewels = stones.reduce((sum, q) => sum + jewel * materialOf(c, q), 0);
  return {
    steps: [
      ['Mundane pattern', sheet.base],
      [`${rung.name}, ${n} materials`, item],
      [`${levels} enchantment levels`, enchanted],
      [`${stones.length} sockets`, socketed],
      [`${stones.length} jewels`, socketed + jewels],
    ],
    bought: socketed + jewels,
    crafted: inputs + body + charm + setting + jewels,
    gathered: inputs,
    dc: rung.dc ?? 0,
  };
}

/**
 * Returns the first level a purse covers a cost.
 *
 * @function firstLevel
 * @param {CraftPurse} purse - Wealth track.
 * @param {number} cost - Cost in gp.
 * @returns {number | null} Level from 1, none when the track never reaches it.
 */
export function firstLevel(purse: CraftPurse, cost: number): number | null {
  const at = purse.values.findIndex((v) => v >= cost);
  return at < 0 ? null : at + 1;
}

/**
 * Returns the first level each purse covers each cost.
 *
 * @function affordOf
 * @param {CraftCatalogue} c - Catalogue.
 * @param {CraftCost} cost - Costs.
 * @returns {CraftAfford[]} One row a purse.
 */
export function affordOf(c: CraftCatalogue, cost: CraftCost): CraftAfford[] {
  return c.purses.map((purse) => ({
    purse: purse.name,
    from: [cost.bought, cost.crafted, cost.gathered].map((x) =>
      firstLevel(purse, x),
    ),
  }));
}

/**
 * Builds the chart of the purses against the three costs.
 *
 * @function affordChart
 * @param {CraftCatalogue} c - Catalogue.
 * @param {CraftCost} cost - Costs.
 * @returns {LadderInput} Ladder chart input.
 */
export function affordChart(c: CraftCatalogue, cost: CraftCost): LadderInput {
  const levels = Math.max(0, ...c.purses.map((p) => p.values.length));
  const flat = (name: string, colour: string, value: number) => ({
    name,
    colour,
    dashed: true,
    values: Array.from({ length: levels }, () => Math.max(value, 0.01)),
  });
  return {
    categories: Array.from({ length: levels }, (_, i) => String(i + 1)),
    lines: [
      ...c.purses.map((p) => ({
        name: p.name,
        colour: p.colour,
        values: p.values.map((v) => (v > 0 ? v : null)),
      })),
      flat('bought', 'magic', cost.bought),
      flat('crafted, materials bought', 'copper', cost.crafted),
      flat('crafted, materials gathered', 'wheat', cost.gathered),
    ],
    width: 960,
    height: 360,
    format: 'coin',
    yLabel: 'gp (log)',
    xLabel: 'level',
    ariaLabel: 'wealth by level against the cost of the item',
  };
}
