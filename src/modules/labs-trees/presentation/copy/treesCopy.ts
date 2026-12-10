/**
 * @fileoverview Interface text of the labs trees widgets, passed to client components as props so that no public script holds it.
 *
 * @module modules/labs-trees/presentation/copy/treesCopy
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type { NumericKnob } from '../../domain/spells/knobs';
import type {
  SpellPlace,
  SpellShow,
  SpellSort,
} from '../../domain/spells/model';
import type { BudgetMode, Pricing, TreeMode } from '../../domain/types';

/**
 * Value and label of a segment button.
 *
 * @typedef {readonly [T, string]} Choice
 * @template {string} T - Value type.
 */
export type Choice<T extends string = string> = readonly [T, string];

/**
 * Returns the choices unchanged, checking each value against its type.
 *
 * @function choicesOf
 * @template {string} T - Value type.
 * @param {readonly Choice<T>[]} list - Choices.
 * @returns {readonly Choice<T>[]} Same choices.
 */
function choicesOf<T extends string>(
  list: readonly Choice<T>[],
): readonly Choice<T>[] {
  return list;
}

/**
 * Text of the vocation workbench.
 *
 * @constant VOCATION_COPY
 * @type {Readonly<Record<string, unknown>>}
 */
export const VOCATION_COPY = {
  claude: '[labs copy]',
  mode: choicesOf<TreeMode>([
    ['any', '[labs copy]'],
    ['own', '[labs copy]'],
  ]),
  modeLabel: 'Trees a talent may be taken from',
  pricing: choicesOf<Pricing>([
    ['picks', '[labs copy]'],
    ['[labs copy]', '[labs copy]'],
  ]),
  pricingLabel: 'Pricing rule of talents',
  budget: '[labs copy]',
  budgets: choicesOf<BudgetMode>([
    ['median', '[labs copy]'],
    ['max', '[labs copy]'],
  ]),
  spec: '[labs copy]',
  everyOpen: '[labs copy]',
  reset: '[labs copy]',
  picksHint:
    '[labs copy]',
  pointsHint: '[labs copy]',
  undo: '[labs copy]',
  granted: '[labs copy]',
  legendLines: [
    ['', '[labs copy]'],
    ['soft', '[labs copy]'],
    ['[labs copy]', '[labs copy]'],
    ['live', '[labs copy]'],
  ] as readonly Choice[],
  strata: ['[labs copy]', '[labs copy]', '[labs copy]', '[labs copy]'] as readonly string[],
  pointsNote:
    '[labs copy] ',
  budgetWhy: {
    median: '[labs copy]',
    max: '[labs copy]',
  },
  total: '[labs copy]',
  ownPath: '[labs copy]',
  buildsWithPoints: '[labs copy]',
  anyTree: '[labs copy]',
  tiers: ['[labs copy]', '[labs copy]', '[labs copy]'] as readonly string[],
  level: '[labs copy]',
  nerfed: '[labs copy]',
  nerfedTail: " [labs copy]",
  prices: '[labs copy]',
  pricesNote: '[labs copy]',
  changedTail: ' [labs copy]',
  copyChanges: '[labs copy]',
  resetCosts: "[labs copy]",
  priceHeads: ['[labs copy]', '[labs copy]', '[labs copy]', '[labs copy]', '[labs copy]'] as readonly string[],
  yours: '[labs copy]',
  draftWas: '[labs copy]',
  claudeSays: '[labs copy]',
  costOf: '[labs copy]',
};

/**
 * Text of the vocation workbench.
 *
 * @typedef {typeof VOCATION_COPY} VocationCopy
 */
export type VocationCopy = typeof VOCATION_COPY;

/**
 * Text of the points table on the Findings page.
 *
 * @constant POINTS_COPY
 * @type {Readonly<Record<string, unknown>>}
 */
export const POINTS_COPY = {
  budget: VOCATION_COPY.budget,
  budgets: VOCATION_COPY.budgets,
  heads: [
    '[labs copy]',
    '[labs copy]',
    "[labs copy]",
    '[labs copy]',
    '[labs copy]',
    '[labs copy]',
  ] as readonly string[],
  none: '[labs copy]',
};

/**
 * Text of the points table on the Findings page.
 *
 * @typedef {typeof POINTS_COPY} PointsCopy
 */
export type PointsCopy = typeof POINTS_COPY;

/**
 * Text of the spell-tier workbench.
 *
 * @constant SPELLS_COPY
 * @type {Readonly<Record<string, unknown>>}
 */
export const SPELLS_COPY = {
  placement: '[labs copy]',
  places: choicesOf<SpellPlace>([
    ['read', "[labs copy]"],
    ['today', "[labs copy]"],
    ['drop', '[labs copy]'],
  ]),
  side: '[labs copy]',
  sides: choicesOf<'true' | 'false'>([
    ['true', '[labs copy]'],
    ['false', '[labs copy]'],
  ]),
  knobs: [
    ['acc', '[labs copy]', '5', '95', '5'],
    ['upt', '[labs copy]', '1', '10', '1'],
    ['swings', '[labs copy]', '1', '6', '1'],
  ] as readonly (readonly [NumericKnob, string, string, string, string])[],
  base: '[labs copy]',
  perTier: '[labs copy]',
  tier: '[labs copy]',
  readAgainst: '[labs copy]',
  card: {
    spells: '[labs copy]',
    cantrips: '[labs copy]',
    plus: '[labs copy]',
    fit: '[labs copy]',
    side: '[labs copy]',
    sideCount: '[labs copy]',
    fewer: '[labs copy]',
    more: '[labs copy]',
    dropped: '[labs copy]',
    switchHint: ' [labs copy]',
    capped: '[labs copy]',
    up: '[labs copy]',
    down: '[labs copy]',
    big: '[labs copy]',
    high: '[labs copy]',
    lists: '[labs copy]',
  },
  migration: '[labs copy]',
  triage:
    '[labs copy]',
  show: '[labs copy]',
  shows: choicesOf<SpellShow>([
    ['[labs copy]', '[labs copy]'],
    ['[labs copy]', '[labs copy]'],
    ['big', '[labs copy]'],
    ['capped', '[labs copy]'],
    ['[labs copy]', '[labs copy]'],
    ['side', '[labs copy]'],
    ['high', '[labs copy]'],
    ['lists', '[labs copy]'],
  ]),
  everyList: '[labs copy]',
  listLabel: '[labs copy]',
  everyRole: '[labs copy]',
  roleLabel: '[labs copy]',
  sortLabel: '[labs copy]',
  sorts: choicesOf<SpellSort>([
    ['tier', '[labs copy]'],
    ['move', '[labs copy]'],
    ['casts', '[labs copy]'],
    ['ratio', '[labs copy]'],
  ]),
  byLevel: '[labs copy]',
  find: '[labs copy]',
  shown: '[labs copy]',
  with: '[labs copy]',
  clear: '[labs copy]',
  heads: [
    '[labs copy]',
    '[labs copy]',
    '[labs copy]',
    '[labs copy]',
    '[labs copy]',
    '[labs copy]',
    '[labs copy]',
    '[labs copy]',
    '[labs copy]',
    '[labs copy]',
  ] as readonly string[],
  low: '[labs copy]',
  dropped: '[labs copy]',
};

/**
 * Text of the spell-tier workbench.
 *
 * @typedef {typeof SPELLS_COPY} SpellsCopy
 */
export type SpellsCopy = typeof SPELLS_COPY;
