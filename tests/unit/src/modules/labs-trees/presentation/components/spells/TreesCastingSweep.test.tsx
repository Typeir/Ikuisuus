/**
 * @fileoverview TreesCastingSweep tests
 * @description Checks the rule sweep and the per-level table against the model and hand-worked cells.
 *
 * @module tests/unit/src/modules/labs-trees/presentation/components/spells/TreesCastingSweep
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-11
 */

import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { PAGE_DATA } from '@tests/fixtures/labs-trees/corpus';
import {
  fitGrowth,
  nativeByLevel,
} from '@/modules/labs-trees/domain/spells/castingRules';
import { DEFAULT_KNOBS } from '@/modules/labs-trees/domain/spells/model';
import {
  TreesCastingLevels,
  TreesCastingRules,
  TreesFitGrowth,
  TreesNativeDamage,
} from '@/modules/labs-trees/presentation/components/spells/TreesCastingSweep';

const cells = (container: HTMLElement): string[][] =>
  [...container.querySelectorAll('tbody tr')].map((tr) =>
    [...tr.querySelectorAll('td')].map((td) => td.textContent ?? ''),
  );

describe('TreesCastingRules', () => {
  it('renders one row per variant and gain with its worst builds', () => {
    const { container } = render(
      <TreesCastingRules gains='0,1' top='10' pace='3' />,
    );
    const rows = cells(container);
    expect(rows).toHaveLength(24);
    expect(rows[0].slice(0, 8)).toEqual([
      '1 per level',
      'each cast',
      'level + 1',
      '+0%',
      '0 of 963',
      'none',
      '0 of 963',
      'none',
    ]);
    expect(rows[1][2]).toBe('level');
    expect(rows[12][3]).toBe('+100%');
    expect(rows[12][5]).toMatch(/^.+ \d→\d: [\d.]+ against [\d.]+$/);
    expect(rows[18].slice(0, 2)).toEqual(['none', 'the rote']);
    expect(rows[20][0]).toBe('by price');
    expect(rows[0][9]).toContain('Burning Hands (1)');
  });
});

describe('TreesCastingLevels', () => {
  it('renders what the attunement buys at each level and marks one', () => {
    const { container } = render(
      <TreesCastingLevels
        pace='2'
        cap='9'
        score='5'
        placement='Gaps:8,24/12,28'
        perUse='1'
        add='1'
        rounds='3,5'
        fights='8'
        levels='30'
        casts='4'
        dart='3.5'
        mark='22'
      />,
    );
    const rows = cells(container);
    const native = nativeByLevel(PAGE_DATA.spells, DEFAULT_KNOBS);
    expect(rows).toHaveLength(30);
    expect(rows[21].slice(0, 5)).toEqual(['22', '27', '9', '2', '6']);
    expect(rows[21][7]).toBe('3');
    expect(rows[21].slice(8, 12)).toEqual(['52', '7', '21–35', '26']);
    expect(rows[21][12]).toBe(
      `${Math.round(3 * native[0] * 10) / 10}–${Math.round(3 * native[0] * 10) / 10}`,
    );
    expect(rows[0][12]).toBe('0–0');
    expect(container.querySelectorAll('strong')).toHaveLength(1);
    expect(container.querySelector('strong')?.textContent).toBe('22');
  });
});

describe('TreesNativeDamage', () => {
  it('renders the median damage of a spell level', () => {
    const native = nativeByLevel(PAGE_DATA.spells, DEFAULT_KNOBS);
    expect(render(<TreesNativeDamage level='9' />).container.textContent).toBe(
      String(Math.round(native[9] * 10) / 10),
    );
  });
});

describe('TreesFitGrowth', () => {
  it('renders the growth of the fit to two decimals', () => {
    expect(render(<TreesFitGrowth pace='2' />).container.textContent).toBe(
      fitGrowth(PAGE_DATA.spells, DEFAULT_KNOBS, 2).toFixed(2),
    );
  });
});
