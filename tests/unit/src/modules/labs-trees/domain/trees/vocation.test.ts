/**
 * @fileoverview vocation view tests
 * @description Compares node tooltips with the artifact and checks the summary view models.
 *
 * @module tests/unit/src/modules/labs-trees/domain/trees/vocation
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { createHash } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { readFixture } from '@tests/fixtures/labs-trees/harness';
import {
  PAGE_DATA,
  VOCATIONS_BY_SLUG,
} from '@tests/fixtures/labs-trees/corpus';
import {
  costLookup,
  draftCostTable,
} from '@/modules/labs-trees/domain/trees/points';
import {
  COST_OPTIONS,
  damageBars,
  formBars,
  priceRows,
  tooltipView,
  vocationHeader,
} from '@/modules/labs-trees/domain/trees/vocation';
import type {
  CostOverrides,
  Pricing,
  Vocation,
} from '@/modules/labs-trees/domain/types';

const pages = readFixture<{
  tooltipSha: string;
  tooltipSample: Record<string, string>;
  tooltipCount: number;
}>('trees-pages.golden.json');

const draft = draftCostTable(PAGE_DATA.vocations);

const esc = (s: string): string =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/ /g, '&nbsp;');

const tipHtml = (
  v: Vocation,
  id: string,
  pricing: Pricing,
  costs: CostOverrides,
): string => {
  const t = tooltipView(v, id, pricing, draft, costs, costLookup(draft, costs));
  if (!t) return '';
  return `<b>${esc(t.name)}</b>${esc(t.detail)}${t.costLine ? `<br>${esc(t.costLine)}` : ''}${t.quote ? `<br><q>${esc(t.quote)}</q>` : ''}`;
};

describe('tooltipView', () => {
  it('rebuilds every tooltip of both pricing models', () => {
    const tips: Record<string, string> = {};
    for (const pricing of ['picks', 'points'] as const)
      for (const v of PAGE_DATA.vocations.filter((x) => x.specs.length))
        for (const t of v.specs.flatMap((sp) => sp.talents))
          tips[`${pricing}:${t.id}`] = tipHtml(v, t.id, pricing, {});
    expect(Object.keys(tips)).toHaveLength(pages.tooltipCount);
    for (const [k, html] of Object.entries(pages.tooltipSample))
      expect(tips[k], k).toBe(html);
    expect(
      createHash('sha256').update(JSON.stringify(tips)).digest('hex'),
    ).toBe(pages.tooltipSha);
  });

  it('names your price for an override and returns null for an unknown id', () => {
    const v = VOCATIONS_BY_SLUG.bard;
    const id = v.specs[0].talents[0].id;
    const other = draft[id].cost === 1 ? 2 : 1;
    expect(tipHtml(v, id, 'points', { [id]: other })).toContain(
      `Costs ${other}: your price`,
    );
    expect(
      tooltipView(v, 'nope', 'picks', draft, {}, costLookup(draft, {})),
    ).toBeNull();
  });

  it('cuts a long first sentence and drops an empty one', () => {
    const v = VOCATIONS_BY_SLUG.bard;
    const talent = v.specs[0].talents[0];
    const withFirst = (first: string): Vocation => ({
      ...v,
      specs: [
        { ...v.specs[0], talents: [{ ...talent, first }] },
        ...v.specs.slice(1),
      ],
    });
    const quoteOf = (first: string): string | null =>
      tooltipView(
        withFirst(first),
        talent.id,
        'picks',
        draft,
        {},
        costLookup(draft, {}),
      )?.quote ?? null;
    expect(quoteOf('a'.repeat(181))).toBe(`${'a'.repeat(177)}…`);
    expect(quoteOf('a'.repeat(180))).toBe('a'.repeat(180));
    expect(quoteOf('')).toBeNull();
  });
});

describe('summary view models', () => {
  it('builds the header, bars and price rows', () => {
    const v = VOCATIONS_BY_SLUG.bard;
    expect(vocationHeader(v).cross).toBe('2,555');
    expect(damageBars(v).every((b) => b.width >= 4)).toBe(true);
    expect(formBars({ ...v, spellCount: 0 })).toBeNull();
    const id = v.specs[0].talents[0].id;
    const rows = priceRows(
      v,
      draft,
      { [id]: 3 },
      costLookup(draft, { [id]: 3 }),
    );
    expect(rows[0].cost).toBe(3);
    expect(rows[0].changed).toBe(draft[id].cost !== 3);
    expect(COST_OPTIONS.map((o) => o.label)).toEqual([
      '1 ribbon',
      '2 feature',
      '3 heavy',
    ]);
  });

  it('gives a single-tree vocation the singular tree word and empty bars a floor total', () => {
    const v = VOCATIONS_BY_SLUG.bard;
    expect(vocationHeader({ ...v, specs: v.specs.slice(0, 1) }).treeWord).toBe(
      'tree',
    );
    expect(damageBars({ ...v, damage: {} })).toEqual([]);
    expect(formBars({ ...v, spellForms: {} })).toEqual([]);
  });
});
