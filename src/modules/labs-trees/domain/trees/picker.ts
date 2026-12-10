/**
 * @fileoverview View models of the pick slots and point steps on a labs vocation page.
 *
 * @module modules/labs-trees/domain/trees/picker
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import type {
  CostFn,
  PointsState,
  Pricing,
  TreeMode,
  TreeTalent,
  Vocation,
  VocState,
} from '../types';
import { byId } from './model';
import { bankAt, ptsOf } from './points';

/**
 * One pick slot in the picks model.
 *
 * @interface SlotView
 * @property {number} index - Slot index.
 * @property {'empty' | 'next' | 'free' | 'talent'} kind - Slot content.
 * @property {string} levelLabel - Small label above the slot text.
 * @property {string} text - Slot text.
 * @property {boolean} borrowed - True when the talent is from another tree than the first pick.
 */
export interface SlotView {
  index: number;
  kind: 'empty' | 'next' | 'free' | 'talent';
  levelLabel: string;
  text: string;
  borrowed: boolean;
}

/**
 * One pick level in the points model.
 *
 * @interface StepView
 * @property {number} index - Pick level index.
 * @property {string} cls - Class string as the artifact sets it.
 * @property {boolean} disabled - True for levels after the current one.
 * @property {string} title - Hover title, empty unless the level is past.
 * @property {string} levelLabel - Small label with the level and its points.
 * @property {string} text - Bought talents, or the step status.
 */
export interface StepView {
  index: number;
  cls: string;
  disabled: boolean;
  title: string;
  levelLabel: string;
  text: string;
}

/**
 * Label and state of a picker button.
 *
 * @interface ButtonView
 * @property {boolean} disabled - True when the button is disabled.
 * @property {string} label - Button text.
 */
export interface ButtonView {
  disabled: boolean;
  label: string;
}

/**
 * Option of the tree select in the one-tree mode.
 *
 * @interface SpecOption
 * @property {string} slug - Tree slug.
 * @property {string} name - Tree name.
 * @property {boolean} selected - True for the selected tree.
 */
export interface SpecOption {
  slug: string;
  name: string;
  selected: boolean;
}

/**
 * Returns the talent ids that count as taken under a pricing.
 *
 * @function takenSet
 * @param {VocState} vs - Vocation selections.
 * @param {Pricing} pricing - Picks or points.
 * @returns {Set<string>} Bought ids in points, picked ids without free picks otherwise.
 */
export function takenSet(vs: VocState, pricing: Pricing): Set<string> {
  return pricing === 'points'
    ? new Set(ptsOf(vs).buys.map((b) => b.id))
    : new Set(vs.picks.filter((p) => p !== 'free'));
}

/**
 * Returns the index of the next empty slot, or -1 when every slot is filled.
 *
 * @function nextSlotIndex
 * @param {Vocation} v - Vocation.
 * @param {VocState} vs - Vocation selections.
 * @returns {number} Slot index or -1.
 */
export function nextSlotIndex(v: Vocation, vs: VocState): number {
  return vs.picks.length < v.slots.length ? vs.picks.length : -1;
}

/**
 * Returns the pick slots of a vocation in the picks model.
 *
 * @function pickSlots
 * @param {Vocation} v - Vocation.
 * @param {VocState} vs - Vocation selections.
 * @param {TreeMode} mode - Trees a talent may be taken from.
 * @returns {SlotView[]} One view per slot.
 */
export function pickSlots(
  v: Vocation,
  vs: VocState,
  mode: TreeMode,
): SlotView[] {
  const nextIdx = nextSlotIndex(v, vs);
  const firstReal = vs.picks.find((x) => x !== 'free');
  return v.slots.map((l, i): SlotView => {
    const p = vs.picks[i];
    if (p === undefined) {
      const next = i === nextIdx;
      return {
        index: i,
        kind: next ? 'next' : 'empty',
        levelLabel: `Level ${l}`,
        text: next ? 'Next pick' : 'Empty',
        borrowed: false,
      };
    }
    if (p === 'free')
      return {
        index: i,
        kind: 'free',
        levelLabel: `Level ${l}`,
        text: 'Free pick',
        borrowed: false,
      };
    const t = byId(v, p) as TreeTalent;
    const borrowed =
      mode === 'any' &&
      Boolean(firstReal) &&
      t.specSlug !== (byId(v, firstReal as string) as TreeTalent).specSlug;
    return {
      index: i,
      kind: 'talent',
      levelLabel: `Level ${l} · ${t.spec}`,
      text: t.name,
      borrowed,
    };
  });
}

/**
 * Returns the free-pick button of the picks model.
 *
 * @function freeButton
 * @param {Vocation} v - Vocation.
 * @param {VocState} vs - Vocation selections.
 * @returns {ButtonView} Disabled when every slot is filled.
 */
export function freeButton(v: Vocation, vs: VocState): ButtonView {
  const nextIdx = nextSlotIndex(v, vs);
  return {
    disabled: nextIdx < 0,
    label: `Free pick${nextIdx >= 0 ? ' at level ' + v.slots[nextIdx] : ''}`,
  };
}

/**
 * Returns the options of the tree select.
 *
 * @function specOptions
 * @param {Vocation} v - Vocation.
 * @param {VocState} vs - Vocation selections.
 * @returns {SpecOption[]} One option per tree.
 */
export function specOptions(v: Vocation, vs: VocState): SpecOption[] {
  return v.specs.map((s) => ({
    slug: s.slug,
    name: s.name,
    selected: s.slug === vs.spec,
  }));
}

/**
 * Returns the pick levels of the points model.
 *
 * @function pointsSteps
 * @param {Vocation} v - Vocation.
 * @param {PointsState} pts - Points state.
 * @param {readonly number[]} budget - Points per pick level.
 * @returns {StepView[]} One view per pick level.
 */
export function pointsSteps(
  v: Vocation,
  pts: PointsState,
  budget: readonly number[],
): StepView[] {
  return v.slotLevels.map((L, i) => {
    const bought = pts.buys
      .filter((b) => b.at === i)
      .map((b) => (byId(v, b.id) as TreeTalent).name);
    const status = i === pts.lvl ? 'Buying now' : i < pts.lvl ? 'Saved' : '–';
    return {
      index: i,
      cls: i === pts.lvl ? 'slot next' : i < pts.lvl ? 'slot' : 'slot empty',
      disabled: i > pts.lvl,
      title: i < pts.lvl ? 'Go back to this level' : '',
      levelLabel: `Level ${L} · +${budget[i]}`,
      text: bought.length ? bought.join(', ') : status,
    };
  });
}

/**
 * Returns the unspent points and their headline in the points model.
 *
 * @function bankLine
 * @param {Vocation} v - Vocation.
 * @param {PointsState} pts - Points state.
 * @param {readonly number[]} budget - Points per pick level.
 * @param {CostFn} cost - Cost per talent id.
 * @returns {{bank: number, label: string}} Points and headline.
 */
export function bankLine(
  v: Vocation,
  pts: PointsState,
  budget: readonly number[],
  cost: CostFn,
): { bank: number; label: string } {
  const bank = bankAt(pts, budget, cost);
  return {
    bank,
    label: `${bank} point${bank === 1 ? '' : 's'} to spend at level ${v.slotLevels[pts.lvl]}`,
  };
}

/**
 * Returns the next-level button of the points model.
 *
 * @function nextLevelButton
 * @param {Vocation} v - Vocation.
 * @param {PointsState} pts - Points state.
 * @param {readonly number[]} budget - Points per pick level.
 * @returns {ButtonView} Disabled on the last pick level.
 */
export function nextLevelButton(
  v: Vocation,
  pts: PointsState,
  budget: readonly number[],
): ButtonView {
  const last = v.slotLevels.length - 1;
  return {
    disabled: pts.lvl >= last,
    label: `Next level${pts.lvl < last ? ' (' + v.slotLevels[pts.lvl + 1] + ', +' + budget[pts.lvl + 1] + ')' : ''}`,
  };
}
