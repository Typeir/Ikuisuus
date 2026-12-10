/**
 * @fileoverview findings tests
 * @description Rebuilds the Findings text and points table and compares them with the artifact.
 *
 * @module tests/unit/src/modules/labs-trees/domain/trees/findings
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { describe, expect, it } from 'vitest';

import { readFixture } from '@tests/fixtures/labs-trees/harness';
import { PAGE_DATA } from '@tests/fixtures/labs-trees/corpus';
import {
  type FindingsView,
  findingsView,
  pointsTableRows,
} from '@/modules/labs-trees/domain/trees/findings';
import {
  costLookup,
  draftCostTable,
} from '@/modules/labs-trees/domain/trees/points';
import type {
  BudgetMode,
  PointBuildCount,
  Vocation,
} from '@/modules/labs-trees/domain/types';

/**
 * Findings golden record for one budget mode.
 *
 * @interface FindingsGolden
 * @property {string[]} paras - Paragraph texts.
 * @property {string[]} stuckItems - Stuck list item texts.
 * @property {string[][]} rows - Points table cell texts plus a class string.
 * @property {string[][]} shortSpans - Short tree names per row.
 * @property {string[][]} pressed - Budget buttons and their pressed state.
 */
interface FindingsGolden {
  paras: string[];
  stuckItems: string[];
  rows: string[][];
  shortSpans: string[][];
  pressed: string[][];
}

const pages = readFixture<Record<string, FindingsGolden>>(
  'trees-pages.golden.json',
);
const draft = draftCostTable(PAGE_DATA.vocations);
const cost = costLookup(draft, {});

/**
 * Rebuilds the Findings paragraph texts from a view.
 *
 * @function paragraphs
 * @param {FindingsView} f - Findings view.
 * @returns {string[]} Paragraph texts in page order.
 */
function paragraphs(f: FindingsView): string[] {
  const stuck = f.stuck.map((s) => `${s.name}: ${s.label}`);
  return [
    `With one tree and no free picks, ${f.one.length} specialisations have exactly one possible build: you take everything, and only the order changes. Only ${f.many.length} reach three or more: ${f.many.join(', ')}.`,
    `${stuck.length} trees can't fill their own picks at all, because they hand out fewer features at some level than their siblings do:`,
    stuck.join(''),
    `Switching to "any tree of the vocation" takes the Warrior from 1 build per tree to ${f.cross.warrior}, the Revenant to ${f.cross.revenant}, and the Wizard to ${f.cross.wizard}. The smallest pool is the Strider at ${f.cross.strider}.`,
    `Across all trees, ${f.capsFree} of ${f.capsTotal} last-level talents have no prerequisite, so in the "any tree" model they can be borrowed on their own. The vocations whose capstones are mostly chained are ${f.chained.map((c) => c.name).join(', ')}.`,
    `The multiattack sits inside specialisations in ${f.extendedAssault.map((e) => `${e.name} (${e.label})`).join(', ')}. In the "any tree" model any Bard, Esper or Tinker can take it.`,
    f.excluded.length
      ? f.excluded.join(', ') +
        ' sit above the last specialisation level, so no pick reaches them.'
      : 'None.',
    'Warrior of the Elements (Monk) has only two features, and Evenglome (Revenant) is still being designed. Both are in the trees as they stand.',
  ];
}

describe('findingsView', () => {
  const f = findingsView(PAGE_DATA.vocations);

  it('rebuilds every Findings paragraph', () => {
    expect(paragraphs(f)).toEqual(pages['findings-max'].paras);
    expect(paragraphs(f)).toEqual(pages['findings-median'].paras);
  });

  it('rebuilds the stuck list and its links', () => {
    expect(f.stuck.map((s) => `${s.name}: ${s.label}`)).toEqual(
      pages['findings-max'].stuckItems,
    );
    expect(
      f.stuck.every((s) => PAGE_DATA.vocations.some((v) => v.slug === s.slug)),
    ).toBe(true);
  });

  it('prints None when no feature sits above the pick levels', () => {
    const vocations = PAGE_DATA.vocations.map((v) => ({ ...v, excluded: [] }));
    expect(paragraphs(findingsView(vocations))[6]).toBe('None.');
  });

  it('throws when a vocation the text names is missing', () => {
    const vocations = PAGE_DATA.vocations.filter((v) => v.slug !== 'strider');
    expect(() => findingsView(vocations)).toThrow(TypeError);
  });
});

describe('pointsTableRows', () => {
  for (const mode of ['max', 'median'] as BudgetMode[]) {
    it(`rebuilds every points table row for the ${mode} budget`, () => {
      const golden = pages[`findings-${mode}`];
      const rows = pointsTableRows(PAGE_DATA.vocations, mode, cost, new Map());
      expect(
        rows.map((r) => [
          r.name,
          r.budgetLabel,
          r.short.length
            ? r.short.map((x) => `${x.name} (${x.short} at ${x.at})`).join(', ')
            : 'none',
          String(r.heavy),
          r.own,
          r.anyTree,
          ',,,num,num,num',
        ]),
      ).toEqual(golden.rows);
      expect(rows.map((r) => r.short.map((x) => x.name))).toEqual(
        golden.shortSpans,
      );
      expect(golden.pressed).toEqual([
        ['median', String(mode === 'median')],
        ['max', String(mode === 'max')],
      ]);
    });
  }

  it('skips vocations without trees and sums the budget', () => {
    const cache = new Map<string, PointBuildCount>();
    const rows = pointsTableRows(PAGE_DATA.vocations, 'max', cost, cache);
    expect(rows.map((r) => r.slug)).not.toContain('shaman');
    for (const r of rows)
      expect(
        r.budgetLabel.endsWith(`= ${r.budget.reduce((a, b) => a + b, 0)}`),
      ).toBe(true);
    expect(cache.size).toBeGreaterThan(0);
  });

  it('returns no rows for vocations without trees', () => {
    const bare = PAGE_DATA.vocations.filter((v: Vocation) => !v.specs.length);
    expect(pointsTableRows(bare, 'max', cost, new Map())).toEqual([]);
  });
});
