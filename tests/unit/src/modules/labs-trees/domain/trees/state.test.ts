/**
 * @fileoverview state tests
 * @description Replays the artifact's scripted interactions and compares state and view after every step.
 *
 * @module tests/unit/src/modules/labs-trees/domain/trees/state
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

import {
  buildVocationView,
  type ExtractedView,
  FIXTURE_DIR,
  readFixture,
  undedupe,
} from '@tests/fixtures/labs-trees/harness';
import {
  PAGE_DATA,
  VOCATIONS_BY_SLUG,
} from '@tests/fixtures/labs-trees/corpus';
import { talentOwners } from '@/modules/labs-trees/domain/trees/model';
import {
  costLookup,
  draftCostTable,
  ptsOf,
} from '@/modules/labs-trees/domain/trees/points';
import {
  changedCostIds,
  clickTalent,
  copyChangesText,
  freePick,
  goToLevel,
  initialTreesState,
  nextLevel,
  resetCosts,
  resetVocation,
  selectSpec,
  setBudget,
  setCost,
  setMode,
  setPricing,
  undoFrom,
  vocStateOf,
} from '@/modules/labs-trees/domain/trees/state';
import type {
  BudgetMode,
  PointBuildCount,
  Pricing,
  TreeMode,
  TreesState,
  Vocation,
  VocState,
} from '@/modules/labs-trees/domain/types';

interface Action {
  a: string;
  v?: string;
  id?: string;
  i?: number;
  n?: number;
}

interface Step {
  action: Action;
  state: {
    mode: TreeMode;
    pricing: Pricing;
    budget: BudgetMode;
    costs: Record<string, number>;
    voc: Record<string, VocState>;
  };
  view: ExtractedView;
  copied?: string;
}

interface Sequence {
  slug: string;
  mode: TreeMode;
  pricing: Pricing;
  steps: Step[];
}

const draft = draftCostTable(PAGE_DATA.vocations);
const bard = VOCATIONS_BY_SLUG.bard;
const shaman = VOCATIONS_BY_SLUG.shaman;

function apply(state: TreesState, v: Vocation, act: Action): TreesState {
  const cost = costLookup(draft, state.costs);
  switch (act.a) {
    case 'mode':
      return setMode(state, act.v as TreeMode);
    case 'pricing':
      return setPricing(state, act.v as Pricing);
    case 'budget':
      return setBudget(state, act.v as BudgetMode, true);
    case 'spec':
      return selectSpec(state, v, act.v as string);
    case 'node':
      return clickTalent(state, v, act.id as string, cost);
    case 'free':
      return freePick(state, v);
    case 'undo':
      return undoFrom(state, v, act.i as number);
    case 'reset':
      return resetVocation(state, v);
    case 'next':
      return nextLevel(state, v);
    case 'lvl':
      return goToLevel(state, v, act.i as number);
    case 'cost':
      return setCost(state, v, act.id as string, act.n as number, draft);
    case 'resetCosts':
      return resetCosts(state);
    default:
      return state;
  }
}

const files = readdirSync(resolve(FIXTURE_DIR, 'sequences')).filter((f) =>
  f.endsWith('.json'),
);

describe('scripted artifact sequences', () => {
  it('cover three vocations in both modes and both pricings', () => {
    expect(files).toHaveLength(12);
  });

  for (const file of files) {
    it(`reproduces every step of ${file}`, () => {
      const seq = readFixture<Sequence>(`sequences/${file}`);
      const v = VOCATIONS_BY_SLUG[seq.slug];
      const views = undedupe(seq.steps.map((s) => s.view));
      const cache = new Map<string, PointBuildCount>();
      let state = initialTreesState();
      seq.steps.forEach((step, i) => {
        state = apply(state, v, step.action);
        const where = `${file} step ${i} ${JSON.stringify(step.action)}`;
        const vs = vocStateOf(state, v);
        expect(
          { mode: state.mode, pricing: state.pricing, budget: state.budget },
          where,
        ).toEqual({
          mode: step.state.mode,
          pricing: step.state.pricing,
          budget: step.state.budget,
        });
        expect(Object.entries(state.costs), where).toEqual(
          Object.entries(step.state.costs),
        );
        expect(
          { spec: vs.spec, picks: vs.picks, pts: ptsOf(vs) },
          where,
        ).toEqual(step.state.voc[seq.slug]);
        if (step.copied !== undefined)
          expect(
            copyChangesText(
              state.costs,
              draft,
              talentOwners(PAGE_DATA.vocations),
            ),
            where,
          ).toBe(step.copied);
        const expected = { ...views[i] };
        delete expected.picker;
        expect(buildVocationView(v, state, draft, cache, false), where).toEqual(
          expected,
        );
      });
    });
  }
});

describe('transition guards', () => {
  const base = initialTreesState();

  it('starts in any-tree picks mode with the max budget', () => {
    expect(base).toEqual({
      mode: 'any',
      pricing: 'picks',
      budget: 'max',
      voc: {},
      costs: {},
    });
    expect(initialTreesState({ a: 1 }).costs).toEqual({ a: 1 });
  });

  it('returns the same state when the mode does not change', () => {
    expect(setMode(base, 'any')).toBe(base);
  });

  it('resets only existing points states when the budget changes on a vocation page', () => {
    const withPts = {
      ...base,
      voc: {
        bard: { spec: 'dance', picks: [], pts: { lvl: 1, buys: [] } },
        x: { spec: 'y', picks: ['z'] },
      },
    };
    const next = setBudget(withPts, 'median', true);
    expect(next.voc.bard.pts).toEqual({ lvl: 0, buys: [] });
    expect(next.voc.x).toBe(withPts.voc.x);
    const elsewhere = setBudget(withPts, 'median', false);
    expect(elsewhere.voc).toBe(withPts.voc);
    expect(elsewhere.budget).toBe('median');
  });

  it('ignores unknown talents, slot actions in points and level actions in picks', () => {
    const cost = costLookup(draft, {});
    expect(clickTalent(base, bard, 'nope', cost)).toBe(base);
    const points = setPricing(base, 'points');
    expect(undoFrom(points, bard, 0)).toBe(points);
    expect(freePick(points, bard)).toBe(points);
    expect(goToLevel(base, bard, 0)).toBe(base);
    expect(nextLevel(base, bard)).toBe(base);
  });

  it('refuses a free pick when every slot is filled and a later level in points', () => {
    const full = {
      ...base,
      voc: { bard: { spec: 'dance', picks: ['free', 'free', 'free', 'free'] } },
    };
    expect(freePick(full, bard)).toBe(full);
    const points = setPricing(base, 'points');
    expect(goToLevel(points, bard, 1)).toBe(points);
  });

  it('stays on the last pick level', () => {
    let s = setPricing(base, 'points');
    for (let i = 0; i < 5; i++) s = nextLevel(s, bard);
    expect(ptsOf(vocStateOf(s, bard)).lvl).toBe(bard.slotLevels.length - 1);
  });

  it('gives a vocation without trees an undefined tree', () => {
    expect(vocStateOf(base, shaman)).toEqual({ spec: undefined, picks: [] });
  });

  it('lists only overrides that differ from the draft', () => {
    const id = bard.specs[0].talents[0].id;
    expect(changedCostIds({ [id]: draft[id].cost, other: 1 }, draft)).toEqual([
      'other',
    ]);
  });

  it('names unknown talents with question marks in the copy text', () => {
    const id = bard.specs[0].talents[0].id;
    const fakeDraft = { ...draft, ghost: { cost: 2, why: 'w' } };
    expect(
      copyChangesText(
        { ghost: 3, [id]: 1 },
        fakeDraft,
        talentOwners(PAGE_DATA.vocations),
      ),
    ).toBe(
      `? / ? / ghost: 3 (draft 2)\nBard / Dance / ${bard.specs[0].talents[0].name}: 1 (draft 2)`,
    );
  });
});
