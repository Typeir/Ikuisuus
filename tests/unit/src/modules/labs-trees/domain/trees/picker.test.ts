/**
 * @fileoverview picker tests
 * @description Checks the pick slots, point steps and picker buttons of a vocation page.
 *
 * @module tests/unit/src/modules/labs-trees/domain/trees/picker
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { describe, expect, it } from 'vitest';

import {
  PAGE_DATA,
  VOCATIONS_BY_SLUG,
} from '@tests/fixtures/labs-trees/corpus';
import {
  bankLine,
  freeButton,
  nextLevelButton,
  nextSlotIndex,
  pickSlots,
  pointsSteps,
  specOptions,
  takenSet,
} from '@/modules/labs-trees/domain/trees/picker';
import {
  budgetOf,
  costLookup,
  draftCostTable,
} from '@/modules/labs-trees/domain/trees/points';
import type { VocState } from '@/modules/labs-trees/domain/types';

const v = VOCATIONS_BY_SLUG.bard;
const draft = draftCostTable(PAGE_DATA.vocations);
const cost = costLookup(draft, {});
const budget = budgetOf(v, 'max', cost);
const [a, b] = [v.specs[0].talents[0], v.specs[1].talents[0]];

describe('pickSlots', () => {
  it('shows the next slot, empties, free picks and borrowed talents', () => {
    const vs: VocState = { spec: undefined, picks: [a.id, 'free', b.id] };
    const slots = pickSlots(v, vs, 'any');
    expect(slots.map((s) => s.kind)).toEqual([
      'talent',
      'free',
      'talent',
      'next',
    ]);
    expect(slots[0]).toMatchObject({
      text: a.name,
      borrowed: false,
      levelLabel: `Level ${v.slots[0]} · ${a.spec}`,
    });
    expect(slots[2].borrowed).toBe(true);
    expect(slots[3].text).toBe('Next pick');
    expect(pickSlots(v, vs, 'own')[2].borrowed).toBe(false);
    expect(
      pickSlots(v, { spec: undefined, picks: [] }, 'any').map((s) => s.text),
    ).toEqual(['Next pick', 'Empty', 'Empty', 'Empty']);
  });
});

describe('freeButton and nextSlotIndex', () => {
  it('names the next level and disables when every slot is filled', () => {
    expect(freeButton(v, { spec: undefined, picks: [] })).toEqual({
      disabled: false,
      label: `Free pick at level ${v.slots[0]}`,
    });
    const full: VocState = {
      spec: undefined,
      picks: v.slots.map(() => 'free'),
    };
    expect(nextSlotIndex(v, full)).toBe(-1);
    expect(freeButton(v, full)).toEqual({ disabled: true, label: 'Free pick' });
  });
});

describe('takenSet and specOptions', () => {
  it('drops free picks, reads point buys and marks the selected tree', () => {
    const vs: VocState = {
      spec: v.specs[1].slug,
      picks: [a.id, 'free'],
      pts: { lvl: 0, buys: [{ id: b.id, at: 0 }] },
    };
    expect([...takenSet(vs, 'picks')]).toEqual([a.id]);
    expect([...takenSet(vs, 'points')]).toEqual([b.id]);
    expect(
      specOptions(v, vs)
        .filter((o) => o.selected)
        .map((o) => o.slug),
    ).toEqual([v.specs[1].slug]);
  });
});

describe('pointsSteps, bankLine and nextLevelButton', () => {
  it('marks past, current and later levels', () => {
    const pts = { lvl: 1, buys: [{ id: a.id, at: 0 }] };
    const steps = pointsSteps(v, pts, budget);
    expect(steps.map((s) => s.cls)).toEqual([
      'slot',
      'slot next',
      'slot empty',
    ]);
    expect(steps[0]).toMatchObject({
      text: a.name,
      title: 'Go back to this level',
      disabled: false,
    });
    expect(steps[1].text).toBe('Buying now');
    expect(steps[2]).toMatchObject({ text: '–', disabled: true, title: '' });
    expect(pointsSteps(v, { lvl: 1, buys: [] }, budget)[0].text).toBe('Saved');
    expect(nextLevelButton(v, pts, budget)).toEqual({
      disabled: false,
      label: `Next level (${v.slotLevels[2]}, +${budget[2]})`,
    });
    expect(
      nextLevelButton(v, { lvl: v.slotLevels.length - 1, buys: [] }, budget),
    ).toEqual({
      disabled: true,
      label: 'Next level',
    });
  });

  it('counts the bank with a singular label for one point', () => {
    const line = bankLine(v, { lvl: 0, buys: [] }, budget, cost);
    expect(line.label).toBe(
      `${line.bank} point${line.bank === 1 ? '' : 's'} to spend at level ${v.slotLevels[0]}`,
    );
    expect(bankLine(v, { lvl: 0, buys: [] }, [1, 0, 0], cost).label).toBe(
      `1 point to spend at level ${v.slotLevels[0]}`,
    );
  });
});
