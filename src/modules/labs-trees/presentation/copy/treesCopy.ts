/**
 * @fileoverview Shape of the interface text of the labs trees widgets; the text itself is in the private labs folder.
 *
 * @module modules/labs-trees/presentation/copy/treesCopy
 * @version 2.0.0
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
 * Key, label, minimum, maximum and step of a numeric knob.
 *
 * @typedef {readonly [NumericKnob, string, string, string, string]} KnobCopy
 */
export type KnobCopy = readonly [NumericKnob, string, string, string, string];

/**
 * Text of the vocation workbench.
 *
 * @interface VocationCopy
 * @property {string} claude - Name of the draft's author.
 * @property {readonly Choice<TreeMode>[]} mode - Tree mode choices.
 * @property {string} modeLabel - Name of the tree mode switch.
 * @property {readonly Choice<Pricing>[]} pricing - Pricing choices.
 * @property {string} pricingLabel - Name of the pricing switch.
 * @property {string} budget - Name of the budget switch.
 * @property {readonly Choice<BudgetMode>[]} budgets - Budget choices.
 * @property {string} spec - Name of the specialisation select.
 * @property {string} everyOpen - Note shown when every tree is open.
 * @property {string} reset - Reset button.
 * @property {string} picksHint - Hint in picks pricing.
 * @property {string} pointsHint - Hint in points pricing.
 * @property {string} undo - Title of an undo slot.
 * @property {string} granted - Lead of the granted talents.
 * @property {readonly Choice[]} legendLines - Line kinds of the tree legend.
 * @property {readonly string[]} strata - Stratum names.
 * @property {string} pointsNote - Lead of the points note.
 * @property {Record<BudgetMode, string>} budgetWhy - Reason behind each budget.
 * @property {string} total - Total label.
 * @property {string} ownPath - Own-path label.
 * @property {string} buildsWithPoints - Heading of the build counts.
 * @property {string} anyTree - Any-tree label.
 * @property {readonly string[]} tiers - Talent tier names.
 * @property {string} level - Level label.
 * @property {string} nerfed - Lead of the nerfed trees.
 * @property {string} nerfedTail - Tail of the nerfed trees.
 * @property {string} prices - Heading of the price list.
 * @property {string} pricesNote - Note under the price list heading.
 * @property {string} changedTail - Tail of the changed-cost count.
 * @property {string} copyChanges - Copy button.
 * @property {string} resetCosts - Cost reset button.
 * @property {readonly string[]} priceHeads - Price list column heads.
 * @property {string} yours - Label of a changed cost.
 * @property {string} draftWas - Lead of the draft cost.
 * @property {string} claudeSays - Lead of the draft reason.
 * @property {string} costOf - Lead of a cost input's name.
 */
export interface VocationCopy {
  claude: string;
  mode: readonly Choice<TreeMode>[];
  modeLabel: string;
  pricing: readonly Choice<Pricing>[];
  pricingLabel: string;
  budget: string;
  budgets: readonly Choice<BudgetMode>[];
  spec: string;
  everyOpen: string;
  reset: string;
  picksHint: string;
  pointsHint: string;
  undo: string;
  granted: string;
  legendLines: readonly Choice[];
  strata: readonly string[];
  pointsNote: string;
  budgetWhy: Record<BudgetMode, string>;
  total: string;
  ownPath: string;
  buildsWithPoints: string;
  anyTree: string;
  tiers: readonly string[];
  level: string;
  nerfed: string;
  nerfedTail: string;
  prices: string;
  pricesNote: string;
  changedTail: string;
  copyChanges: string;
  resetCosts: string;
  priceHeads: readonly string[];
  yours: string;
  draftWas: string;
  claudeSays: string;
  costOf: string;
}

/**
 * Text of the points table on the Findings page.
 *
 * @interface PointsCopy
 * @property {string} budget - Name of the budget switch.
 * @property {readonly Choice<BudgetMode>[]} budgets - Budget choices.
 * @property {readonly string[]} heads - Column heads.
 * @property {string} none - Text of an empty cell.
 */
export interface PointsCopy {
  budget: string;
  budgets: readonly Choice<BudgetMode>[];
  heads: readonly string[];
  none: string;
}

/**
 * Text of the spell summary cards.
 *
 * @interface SpellCardCopy
 * @property {string} spells - Spell count label.
 * @property {string} cantrips - Cantrip note.
 * @property {string} plus - Joiner before the cantrip note.
 * @property {string} fit - Damage fit label.
 * @property {string} side - Side-effect label.
 * @property {string} sideCount - Unit of the side-effect count.
 * @property {string} fewer - Fewer-casts label.
 * @property {string} more - More-casts label.
 * @property {string} dropped - Dropped-tier label.
 * @property {string} switchHint - Hint to change placement.
 * @property {string} capped - Capped-casts label.
 * @property {string} up - Read-higher label.
 * @property {string} down - Read-lower label.
 * @property {string} big - Large-move label.
 * @property {string} high - High-tier label.
 * @property {string} lists - List-doubt label.
 */
export interface SpellCardCopy {
  spells: string;
  cantrips: string;
  plus: string;
  fit: string;
  side: string;
  sideCount: string;
  fewer: string;
  more: string;
  dropped: string;
  switchHint: string;
  capped: string;
  up: string;
  down: string;
  big: string;
  high: string;
  lists: string;
}

/**
 * Text of the spell-tier workbench.
 *
 * @interface SpellsCopy
 * @property {string} placement - Name of the placement switch.
 * @property {readonly Choice<SpellPlace>[]} places - Placement choices.
 * @property {string} side - Name of the side-effect switch.
 * @property {readonly Choice<'true' | 'false'>[]} sides - Side-effect choices.
 * @property {readonly KnobCopy[]} knobs - Numeric knobs.
 * @property {string} base - Base casts label.
 * @property {string} perTier - Heading of the per-tier counts.
 * @property {string} tier - Tier label.
 * @property {string} readAgainst - Heading of the comparison cards.
 * @property {SpellCardCopy} card - Text of the summary cards.
 * @property {string} migration - Heading of the migration tags.
 * @property {string} triage - Note on the migration tags.
 * @property {string} show - Name of the show filter.
 * @property {readonly Choice<SpellShow>[]} shows - Show filter choices.
 * @property {string} everyList - Unfiltered list option.
 * @property {string} listLabel - Name of the list select.
 * @property {string} everyRole - Unfiltered role option.
 * @property {string} roleLabel - Name of the role select.
 * @property {string} sortLabel - Name of the sort select.
 * @property {readonly Choice<SpellSort>[]} sorts - Sort choices.
 * @property {string} byLevel - Default sort option.
 * @property {string} find - Name of the search box.
 * @property {string} shown - Tail of the shown count.
 * @property {string} with - Joiner before the active tag.
 * @property {string} clear - Clear button of the active tag.
 * @property {readonly string[]} heads - Table column heads.
 * @property {string} low - Mark of a low-confidence read.
 * @property {string} dropped - Mark of a dropped spell.
 */
export interface SpellsCopy {
  placement: string;
  places: readonly Choice<SpellPlace>[];
  side: string;
  sides: readonly Choice<'true' | 'false'>[];
  knobs: readonly KnobCopy[];
  base: string;
  perTier: string;
  tier: string;
  readAgainst: string;
  card: SpellCardCopy;
  migration: string;
  triage: string;
  show: string;
  shows: readonly Choice<SpellShow>[];
  everyList: string;
  listLabel: string;
  everyRole: string;
  roleLabel: string;
  sortLabel: string;
  sorts: readonly Choice<SpellSort>[];
  byLevel: string;
  find: string;
  shown: string;
  with: string;
  clear: string;
  heads: readonly string[];
  low: string;
  dropped: string;
}

/**
 * Interface text of every labs trees widget.
 *
 * @interface TreesCopy
 * @property {VocationCopy} vocation - Vocation workbench.
 * @property {PointsCopy} points - Points table.
 * @property {SpellsCopy} spells - Spell-tier workbench.
 */
export interface TreesCopy {
  vocation: VocationCopy;
  points: PointsCopy;
  spells: SpellsCopy;
}
