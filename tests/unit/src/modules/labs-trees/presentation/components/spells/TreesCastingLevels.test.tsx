/**
 * @fileoverview TreesCastingLevels tests
 * @description Checks the per-level table and charts against the model and hand-worked cells, with and without the attunement limit.
 *
 * @module tests/unit/src/modules/labs-trees/presentation/components/spells/TreesCastingLevels
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-11
 */

import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { PAGE_DATA } from '@tests/fixtures/labs-trees/corpus';
import { nativeByLevel } from '@/modules/labs-trees/domain/spells/castingRules';
import { DEFAULT_KNOBS } from '@/modules/labs-trees/domain/spells/model';
import {
  casterKnobs,
  nativeCasts,
  range,
  TreesCastingLevels,
  TreesLevelsChart,
} from '@/modules/labs-trees/presentation/components/spells/TreesCastingLevels';

const CASTER = {
  pace: '2',
  cap: '9',
  score: '5',
  placement: 'Gaps:8,24/12,28',
  perUse: '1',
  add: '1',
  levels: '30',
  casts: '4',
};

const LABELS = {
  yLabel: 'y title',
  xLabel: 'x title',
  ariaLabel: 'chart name',
};

const native = nativeByLevel(PAGE_DATA.spells, DEFAULT_KNOBS);

const round = (n: number): string => String(Math.round(n * 10) / 10);

const table = (limit: string, cantripSteps = '31'): HTMLElement =>
  render(
    <TreesCastingLevels
      {...CASTER}
      limit={limit}
      rounds='3,5'
      fights='8'
      dart='3.5'
      mark='22'
      cantripSteps={cantripSteps}
      cantripGain='1'
    />,
  ).container;

const cells = (container: HTMLElement): string[][] =>
  [...container.querySelectorAll('tbody tr')].map((tr) =>
    [...tr.querySelectorAll('td')].map((td) => td.textContent ?? ''),
  );

const chart = (show: 'turn' | 'empty', limit: string): HTMLElement =>
  render(
    <TreesLevelsChart
      {...CASTER}
      limit={limit}
      dart='3.5'
      show={show}
      names='Top;First;Single'
      {...LABELS}
    />,
  ).container;

const shape = (
  container: HTMLElement,
): { lines: number; dots: number; text: string } => ({
  lines: container.querySelectorAll('polyline').length,
  dots: container.querySelectorAll('circle').length,
  text: container.querySelector('svg')?.textContent ?? '',
});

describe('casterKnobs', () => {
  it('reads the limit steps with the caster', () => {
    const knobs = casterKnobs({ ...CASTER, limit: '8:4' });
    expect(knobs.limit).toEqual([{ from: 8, limit: 4 }]);
    expect(knobs.placement.casting).toEqual([12, 28]);
    expect(knobs.wideCasts).toBe(4);
  });

  it('reads the ruled limit from the caster', () => {
    const knobs = casterKnobs({ ...CASTER, limit: 'zenith:1,1.5' });
    expect(knobs.limit[0]).toEqual({ from: 12, limit: 7 });
    expect(knobs.limit.at(-1)).toEqual({ from: 30, limit: 15 });
  });
});

describe('nativeCasts', () => {
  it('reads the spell read without a peer', () => {
    expect(nativeCasts({ ...CASTER, limit: '' })).toEqual(native);
  });

  it('sizes each spell level at the peer and keeps the cantrip', () => {
    const sized = nativeCasts({ ...CASTER, limit: '', peer: 'Peer:20:0:1' });
    expect(sized[0]).toBe(native[0]);
    expect([sized[1], sized[9]]).toEqual([20, 108]);
  });
});

describe('range', () => {
  it('prints one number when both ends match', () => {
    expect(range(2, 2)).toBe('2');
    expect(range(2, 3.04)).toBe('2–3');
  });
});

describe('TreesCastingLevels', () => {
  it('renders what the attunement buys without a limit and marks one level', () => {
    const container = table('');
    const rows = cells(container);
    expect(rows).toHaveLength(30);
    expect(rows[21]).toEqual([
      '22',
      '27',
      '9',
      '2',
      'none',
      '6',
      '2',
      round(2 * native[9]),
      round(6 * native[9]),
      '3',
      round(3 * native[0]),
      '52',
      '2',
      '7',
      '21–35',
      '26',
      `84–${round(182 + 14 * native[0] - 140)}`,
    ]);
    expect(rows[0][10]).toBe('0');
    expect(container.querySelectorAll('strong')).toHaveLength(1);
    expect(container.querySelector('strong')?.textContent).toBe('22');
  });

  it('holds the top rotes to one cast when two cost more than the limit', () => {
    const rows = cells(table('12:10'));
    expect(rows[21].slice(3, 10)).toEqual([
      '2',
      '10',
      '6',
      '1',
      round(native[9]),
      `${round(3 * native[9])}–${round(5 * native[9])}`,
      '6',
    ]);
    expect(rows[21][10]).toBe('0');
    expect(rows[21].slice(12, 14)).toEqual(['2', '7']);
    expect(rows[10][4]).toBe('none');
  });

  it('sizes the top cast at the peer when one is given', () => {
    const { container } = render(
      <TreesCastingLevels
        {...CASTER}
        limit='zenith:1,1.5'
        peer='Peer:20:0:1'
        rounds='3,5'
        fights='8'
        dart='3.5'
        mark='22'
        cantripSteps='31'
        cantripGain='1'
      />,
    );
    const rows = cells(container);
    expect(rows[21].slice(4, 8)).toEqual(['10', '6', '1', '108']);
    expect(rows[29][4]).toBe('15');
  });

  it('counts the freed turns at the stepped cantrip', () => {
    const rows = cells(table('', '8,16'));
    expect(rows[21][10]).toBe(round(3 * 3 * native[0]));
  });

  it('names both loadouts over their columns', () => {
    const heads = [...table('').querySelectorAll('thead tr')].map((tr) =>
      [...tr.querySelectorAll('th')].map((th) => th.textContent),
    );
    expect(heads[0]).toHaveLength(7);
    expect(heads[0].slice(5, 7)).toEqual([
      'Top-level rotes',
      '1st-level rotes',
    ]);
    expect(heads[1]).toHaveLength(12);
  });
});

describe('TreesLevelsChart', () => {
  it('draws the turn of both loadouts and of one cast', () => {
    const s = shape(chart('turn', ''));
    expect(s).toMatchObject({ lines: 3, dots: 90 });
    expect(s.text).toContain('Single');
    expect(s.text).toContain('y title');
  });

  it('draws the turns to empty without the single cast', () => {
    const s = shape(chart('empty', ''));
    expect(s.dots).toBe(60);
    expect(s.text).toContain('First');
    expect(s.text).not.toContain('Single');
  });

  it('moves the top-rote line under a limit', () => {
    const free = chart('empty', '').querySelectorAll('polyline')[0];
    const held = chart('empty', '12:10').querySelectorAll('polyline')[0];
    expect(held.getAttribute('points')).not.toBe(free.getAttribute('points'));
  });
});
