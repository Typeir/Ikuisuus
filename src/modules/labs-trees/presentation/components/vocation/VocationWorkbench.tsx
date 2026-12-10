/**
 * @fileoverview Interactive part of a labs vocation page, from the points box to the price list.
 *
 * @module modules/labs-trees/presentation/components/vocation/VocationWorkbench
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

'use client';

import { useMemo } from 'react';

import {
  Legend,
  LegendItem,
} from '@/modules/labs/presentation/stopgaps/Legend';
import type { TalentOwner } from '../../../domain/trees/model';
import {
  bankLine,
  freeButton,
  nextLevelButton,
  pickSlots,
  pointsSteps,
  specOptions,
} from '../../../domain/trees/picker';
import { budgetOf, costLookup, ptsOf } from '../../../domain/trees/points';
import {
  changedCostIds,
  clickTalent,
  copyChangesText,
  freePick,
  goToLevel,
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
} from '../../../domain/trees/state';
import { treeSections } from '../../../domain/trees/treeView';
import {
  pointsBox,
  priceRows,
  tooltipView,
} from '../../../domain/trees/vocation';
import type {
  BudgetMode,
  DraftCost,
  Pricing,
  TreeMode,
  TreesState,
  Vocation,
} from '../../../domain/types';
import type { VocationCopy } from '../../copy/treesCopy';
import { BUILD_CACHE, useTreesStore } from '../../state/treesStore';
import { stratumColour } from '../../strata';
import { PointsBox } from './PointsBox';
import { PriceList } from './PriceList';
import { TalentTree } from './TalentTree';
import { type PickerActions, VocationPicker } from './VocationPicker';
import styles from './vocation.module.scss';

/**
 * Props of the workbench.
 *
 * @property {Vocation} vocation - Vocation of the page.
 * @property {Readonly<Record<string, DraftCost>>} draft - Draft cost table of every vocation.
 * @property {Readonly<Record<string, TalentOwner>>} owners - Owner of every talent id.
 * @property {VocationCopy} copy - Interface text.
 */
export interface VocationWorkbenchProps {
  vocation: Vocation;
  draft: Readonly<Record<string, DraftCost>>;
  owners: Readonly<Record<string, TalentOwner>>;
  copy: VocationCopy;
}

/**
 * Class names of the legend line sample by edge kind.
 *
 * @constant LINE_CLASS
 * @type {Readonly<Record<string, string>>}
 */
const LINE_CLASS: Readonly<Record<string, string>> = {
  '': styles.line,
  soft: `${styles.line} ${styles.lineSoft}`,
  ruled: `${styles.line} ${styles.lineRuled}`,
  live: `${styles.line} ${styles.lineLive}`,
};

/**
 * Renders the points box, picker, legend, trees and price list from the shared store.
 *
 * @param {VocationWorkbenchProps} props - Vocation, draft costs, owners and text.
 * @returns {React.ReactElement} Workbench.
 */
export const VocationWorkbench = ({
  vocation: v,
  draft,
  owners,
  copy,
}: VocationWorkbenchProps): React.ReactElement => {
  const [store, update] = useTreesStore();
  const s = store.trees;
  const cost = useMemo(() => costLookup(draft, s.costs), [draft, s.costs]);
  const points = s.pricing === 'points';
  const vs = vocStateOf(s, v);
  const budget = budgetOf(v, s.budget, cost);
  const pts = ptsOf(vs);
  const set = (f: (t: TreesState) => TreesState): void =>
    update((x) => ({ ...x, trees: f(x.trees) }));
  const on: PickerActions = {
    mode: (m) => set((t) => setMode(t, m as TreeMode)),
    pricing: (p) => set((t) => setPricing(t, p as Pricing)),
    budget: (b) => set((t) => setBudget(t, b as BudgetMode, true)),
    spec: (slug) => {
      set((t) => selectSpec(t, v, slug));
      requestAnimationFrame(() =>
        document
          .getElementById('tree-' + slug)
          ?.scrollIntoView({ block: 'start', behavior: 'smooth' }),
      );
    },
    free: () => set((t) => freePick(t, v)),
    reset: () => set((t) => resetVocation(t, v)),
    undo: (i) => set((t) => undoFrom(t, v, i)),
    next: () => set((t) => nextLevel(t, v)),
    step: (i) => set((t) => goToLevel(t, v, i)),
  };
  const body = points
    ? {
        bank: bankLine(v, pts, budget, cost).label,
        next: nextLevelButton(v, pts, budget),
        steps: pointsSteps(v, pts, budget),
      }
    : { slots: pickSlots(v, vs, s.mode), free: freeButton(v, vs) };
  return (
    <>
      {points ? (
        <PointsBox
          box={pointsBox(v, budget, s.budget, cost, BUILD_CACHE)}
          copy={copy}
        />
      ) : null}
      <VocationPicker
        copy={copy}
        mode={s.mode}
        pricing={s.pricing}
        budget={s.budget}
        specs={specOptions(v, vs)}
        body={body}
        on={on}
      />
      <Legend>
        {copy.legendLines.map(([cls, label]) => (
          <span key={label}>
            <span className={LINE_CLASS[cls]} />
            {label}
          </span>
        ))}
        {copy.strata.map((st) => (
          <LegendItem key={st} colour={stratumColour(st)}>
            {st}
          </LegendItem>
        ))}
      </Legend>
      {treeSections(v, s, cost, BUILD_CACHE).map((section) => (
        <TalentTree
          key={section.slug}
          section={section}
          tooltip={(id) => tooltipView(v, id, s.pricing, draft, s.costs, cost)}
          onTake={(id) =>
            set((t) => clickTalent(t, v, id, costLookup(draft, t.costs)))
          }
          copy={copy}
        />
      ))}
      {points ? (
        <PriceList
          rows={priceRows(v, draft, s.costs, cost)}
          changed={changedCostIds(s.costs, draft).length}
          copyText={() => copyChangesText(s.costs, draft, owners)}
          onCost={(id, n) => {
            BUILD_CACHE.clear();
            set((t) => setCost(t, v, id, n, draft));
          }}
          onReset={() => {
            BUILD_CACHE.clear();
            set(resetCosts);
          }}
          copy={copy}
        />
      ) : null}
    </>
  );
};
