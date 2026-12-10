/**
 * @fileoverview spell table tests
 * @description Compares filtering, sorting and summary counts with the artifact table.
 *
 * @module tests/unit/src/modules/labs-trees/domain/spells/table
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { describe, expect, it } from 'vitest';

import { readFixture } from '@tests/fixtures/labs-trees/harness';
import { SPELLS_COPY } from '@tests/fixtures/labs-trees/copy';
import { PAGE_DATA } from '@tests/fixtures/labs-trees/corpus';
import {
  DEFAULT_KNOBS,
  evFit,
  spellRows,
} from '@/modules/labs-trees/domain/spells/model';
import type {
  SpellKnobs,
  SpellShow,
  SpellSort,
} from '@/modules/labs-trees/domain/spells/model';
import {
  TAGS,
  filterRows,
  shownRows,
  spellSummary,
} from '@/modules/labs-trees/domain/spells/table';

const defaults = readFixture<{ tags: Record<string, string> }>(
  'spells-default.golden.json',
);

const table = readFixture<{
  orders: Record<string, { slugs: string[]; label: string }>;
  filters: Record<string, { slugs?: string[]; st?: SpellKnobs }>;
  summaries: Record<
    string,
    {
      perTier: [string, string][];
      card: [string, string, string][];
      tags: [string, string][];
      lists: string[];
      roles: string[];
    }
  >;
}>('spells-table.golden.json');

const spells = PAGE_DATA.spells;

const slugsFor = (st: SpellKnobs): string[] =>
  shownRows(spellRows(spells, st), st).map((x) => x.spell.slug);

describe('TAGS', () => {
  it('matches the artifact labels', () => {
    expect(TAGS).toEqual(defaults.tags);
  });
});

describe('shownRows', () => {
  it('matches every show and sort order', () => {
    for (const [key, want] of Object.entries(table.orders)) {
      const [mode, sort] = key.split('|');
      const [place, show] = mode.startsWith('drop:')
        ? ['drop', mode.slice(5)]
        : ['read', mode];
      const st: SpellKnobs = {
        ...DEFAULT_KNOBS,
        place: place as SpellKnobs['place'],
        show: show as SpellShow,
        sort: sort as SpellSort,
      };
      expect(slugsFor(st), key).toEqual(want.slugs);
    }
  });

  it('matches every list, role, tag and search filter', () => {
    const cases: Record<string, Partial<SpellKnobs>> = {
      'list=wizard': { list: 'wizard' },
      'list=esper/soulblade': { list: 'esper/soulblade' },
      'role=healing': { role: 'healing' },
      'role=damage': { role: 'damage' },
      'tag=slot-wording': { tag: 'slot-wording' },
      'tag=no-list': { tag: 'no-list' },
      'q=fire': { q: 'fire' },
      'q=BOLT': { q: 'BOLT' },
      'q=zzz': { q: 'zzz' },
      combo: table.filters.combo.st,
    };
    for (const [key, patch] of Object.entries(cases))
      expect(slugsFor({ ...DEFAULT_KNOBS, ...patch }), key).toEqual(
        table.filters[key].slugs,
      );
  });

  it('keeps every row for an unknown show filter', () => {
    const rows = spellRows(spells, DEFAULT_KNOBS);
    expect(
      filterRows(rows, { ...DEFAULT_KNOBS, show: 'x' as SpellShow }),
    ).toHaveLength(rows.length);
  });
});

describe('spellSummary', () => {
  const cases: Record<string, Partial<SpellKnobs>> = {
    default: {},
    drop: { place: 'drop' },
    today: { place: 'today', side: false },
    base9: { base: 9, acc: 95 },
  };

  it('matches the tier bars, tag counts, lists and roles of every summary', () => {
    for (const [name, patch] of Object.entries(cases)) {
      const st = { ...DEFAULT_KNOBS, ...patch };
      const sum = spellSummary(
        spellRows(spells, st),
        spells,
        evFit(spells, st),
      );
      const want = table.summaries[name];
      expect(
        sum.perTier.map((b) => [
          `Tier ${b.tier} ${b.levels}${b.n}`,
          `width:${b.width}%`,
        ]),
        name,
      ).toEqual(want.perTier);
      expect(
        sum.tagCount.map(([t, n]) => [t, `${TAGS[t]} ${n}`]),
        name,
      ).toEqual(want.tags);
      expect(['', ...sum.lists], name).toEqual(want.lists);
      expect(['', ...sum.roles.filter(Boolean)], name).toEqual(want.roles);
    }
  });

  it('builds the fit line and counts of the default card', () => {
    const sum = spellSummary(
      spellRows(spells, DEFAULT_KNOBS),
      spells,
      evFit(spells, DEFAULT_KNOBS),
    );
    const card = Object.fromEntries(
      table.summaries.default.card.map(([k, v]) => [k, v]),
    );
    expect(sum.fitLine).toBe(card[SPELLS_COPY.card.fit]);
    expect(
      `${sum.spells}, ${SPELLS_COPY.card.plus} ${sum.cantrips} ${SPELLS_COPY.card.cantrips}`,
    ).toBe(card[SPELLS_COPY.card.spells]);
    expect(String(sum.capped)).toBe(card[SPELLS_COPY.card.capped]);
    expect(String(sum.up)).toBe(card[SPELLS_COPY.card.up]);
    expect(String(sum.down)).toBe(card[SPELLS_COPY.card.down]);
    expect(String(sum.big)).toBe(card[SPELLS_COPY.card.big]);
    expect(sum.highPlaced).toBe(card[SPELLS_COPY.card.high]);
    expect(String(sum.listDoubts)).toBe(card[SPELLS_COPY.card.lists]);
    expect(
      `${sum.sideChanged} ${SPELLS_COPY.card.sideCount} (${sum.sideFewer} ${SPELLS_COPY.card.fewer}, ${sum.sideMore} ${SPELLS_COPY.card.more})`,
    ).toBe(card[SPELLS_COPY.card.side]);
    expect(String(sum.dropped)).toBe(
      card[SPELLS_COPY.card.dropped].split(' ')[0],
    );
  });

  it('returns an empty fit line and zero widths without rows', () => {
    const sum = spellSummary([], [], evFit([], DEFAULT_KNOBS));
    expect(sum.fitLine).toBe('');
    expect(sum.perTier.every((b) => b.width === 0)).toBe(true);
  });
});
