/**
 * @fileoverview spell display tests
 * @description Rebuilds every spell table cell from the display strings and compares the hash with the artifact.
 *
 * @module tests/unit/src/modules/labs-trees/domain/spells/display
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { createHash } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { readFixture } from '@tests/fixtures/labs-trees/harness';
import { PAGE_DATA } from '@tests/fixtures/labs-trees/corpus';
import {
  moveLabel,
  sideView,
  spellRowView,
  sustainedLine,
} from '@/modules/labs-trees/domain/spells/display';
import {
  DEFAULT_KNOBS,
  spellRows,
} from '@/modules/labs-trees/domain/spells/model';
import type {
  SpellKnobs,
  SpellRow,
} from '@/modules/labs-trees/domain/spells/model';
import { shownRows } from '@/modules/labs-trees/domain/spells/table';

interface CellRow {
  slug: string;
  cells: string[];
  zero: number[];
  major: boolean;
}

const table = readFixture<{
  rowText: { sha: string; dropSha: string; sample: CellRow[] };
}>('spells-table.golden.json');

const norm = (s: string): string => s.replace(/\s+/g, ' ').trim();

const cellsOf = (x: SpellRow): CellRow => {
  const v = spellRowView(x);
  const s = x.spell;
  const side = v.side
    ? `${v.side.label}${v.side.change ? ` ${v.side.change}` : ''} ${v.side.note}`
    : '';
  return {
    slug: s.slug,
    cells: [
      s.name + v.lists,
      String(s.level),
      v.today ?? '–',
      `${s.read}${v.lowConf ? ' (low)' : ''}`,
      v.ev ? v.ev + (v.ratio ? v.ratio.text : '') : '–',
      v.move.text,
      `${x.placedT}${x.dropped ? 'dropped' : ''}`,
      `${x.casts}${x.capped ? '*' : ''}`,
      [
        s.why + (v.compared ? ` ${v.compared}` : ''),
        v.sustained ?? '',
        v.roleLine,
        side,
        v.listFit.join(''),
      ].join(' '),
      v.tags.join('') + (v.mnotes ?? ''),
    ].map(norm),
    zero: [
      0,
      0,
      0,
      0,
      v.ratio?.marked ? 1 : 0,
      v.move.marked ? 1 : 0,
      x.dropped ? 1 : 0,
      x.capped ? 1 : 0,
      0,
      0,
    ],
    major: !!v.side?.major,
  };
};

const tableCells = (st: SpellKnobs): CellRow[] =>
  shownRows(spellRows(PAGE_DATA.spells, st), st).map(cellsOf);

const sha = (s: string): string => createHash('sha256').update(s).digest('hex');

describe('spellRowView', () => {
  it('rebuilds the sampled rows of the default table', () => {
    const cells = tableCells(DEFAULT_KNOBS);
    expect(cells.filter((_, i) => i % 9 === 0)).toEqual(table.rowText.sample);
  });

  it('rebuilds every cell of the default table', () => {
    expect(sha(JSON.stringify(tableCells(DEFAULT_KNOBS)))).toBe(
      table.rowText.sha,
    );
  });

  it('rebuilds every cell of the drop table at high accuracy and uptime', () => {
    const st = {
      ...DEFAULT_KNOBS,
      place: 'drop' as const,
      acc: 95,
      upt: 10,
      swings: 6,
    };
    expect(sha(JSON.stringify(tableCells(st)))).toBe(table.rowText.dropSha);
  });

  it('joins each list doubt as list and reason', () => {
    const row = spellRows(PAGE_DATA.spells, DEFAULT_KNOBS)[0];
    const list_fit = [
      { list: 'Test-Arcane', why: 'test reason one' },
      { list: 'Test-Divine', why: 'test reason two' },
    ];
    expect(
      spellRowView({ ...row, spell: { ...row.spell, list_fit } }).listFit,
    ).toEqual(['Test-Arcane: test reason one', 'Test-Divine: test reason two']);
  });

  it('leaves out an absent defence and comparison and keeps an unknown tag', () => {
    const row = spellRows(PAGE_DATA.spells, DEFAULT_KNOBS)[0];
    const spell = {
      ...row.spell,
      defence: '',
      compared: '',
      migration: ['test-unknown-tag'],
    };
    const view = spellRowView({ ...row, spell });
    expect(view.roleLine).toContain(
      ` round${spell.rounds === 1 ? '' : 's'}${spell.dmg ? `; ${spell.dmg} per target` : ''}; ${spell.action}`,
    );
    expect(view.compared).toBeNull();
    expect(view.tags).toEqual(['test-unknown-tag']);
  });
});

describe('moveLabel', () => {
  it('labels new, still, small and big moves', () => {
    expect(moveLabel(null)).toEqual({ text: 'new', marked: false });
    expect(moveLabel(0)).toEqual({ text: '0', marked: false });
    expect(moveLabel(1)).toEqual({ text: '+1', marked: false });
    expect(moveLabel(-2)).toEqual({ text: '−2', marked: true });
  });
});

describe('sustainedLine and sideView', () => {
  it('return null for instant spells and spells without side effects', () => {
    const row = spellRows(PAGE_DATA.spells, DEFAULT_KNOBS)[0];
    expect(
      sustainedLine({ ...row, spell: { ...row.spell, ev: undefined } }),
    ).toBeNull();
    expect(
      sideView({ ...row, spell: { ...row.spell, side: undefined } }),
    ).toBeNull();
  });
});
