/**
 * @fileoverview TreesHealthCharts tests
 * @description Checks the hit point chart, the casts-to-kill views and the two-axis table against hand-worked cells.
 *
 * @module tests/unit/src/modules/labs-trees/presentation/components/spells/TreesHealthCharts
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
  share,
  tierHp,
  TreesGridTable,
  TreesHpChart,
  TreesKillChart,
  TreesKillTable,
} from '@/modules/labs-trees/presentation/components/spells/TreesHealthCharts';

const LABELS = {
  yLabel: 'y title',
  xLabel: 'x title',
  ariaLabel: 'chart name',
};

const AGAINST = {
  rule: 'tier' as const,
  target: 'Monster:20:0:1',
  perCast: '3.5',
  top: '10',
  pace: '3',
};

const native = nativeByLevel(PAGE_DATA.spells, DEFAULT_KNOBS);

const round = (n: number): string => String(Math.round(n * 10) / 10);

const cells = (container: HTMLElement): string[][] =>
  [...container.querySelectorAll('tbody tr')].map((tr) =>
    [...tr.querySelectorAll('td')].map((td) => td.textContent ?? ''),
  );

const shape = (
  container: HTMLElement,
): { lines: number; dots: number; text: string } => ({
  lines: container.querySelectorAll('polyline').length,
  dots: container.querySelectorAll('circle').length,
  text: container.querySelector('svg')?.textContent ?? '',
});

describe('tierHp', () => {
  it('lists each spell level with the hit points at its first level', () => {
    const rows = tierHp(AGAINST);
    expect(rows).toHaveLength(10);
    expect(rows[0]).toEqual({ tier: 1, level: 1, hp: 20 });
    expect(rows[9]).toEqual({ tier: 10, level: 28, hp: 119 });
    expect(tierHp({ ...AGAINST, rule: 'flat' })[9].hp).toBe(48);
  });
});

describe('share', () => {
  it('rounds to a whole percentage', () => {
    expect(share(35, 119)).toBe('29%');
    expect(share(140, 119)).toBe('118%');
  });
});

describe('TreesHpChart', () => {
  it('draws one line per target', () => {
    const { container } = render(
      <TreesHpChart
        rule='tier'
        targets='Caster:6:5:1;Monster:20:0:1'
        levels='30'
        {...LABELS}
      />,
    );
    const s = shape(container);
    expect(s).toMatchObject({ lines: 2, dots: 60 });
    expect(s.text).toContain('Caster');
    expect(s.text).toContain('y title');
  });
});

describe('TreesKillChart', () => {
  it('draws the native lines and one line per step', () => {
    const { container } = render(
      <TreesKillChart {...AGAINST} adds='1,3' names='Fit;Median' {...LABELS} />,
    );
    const s = shape(container);
    expect(s).toMatchObject({ lines: 4, dots: 40 });
    expect(s.text).toContain('+3 a level');
    expect(s.text).toContain('Median');
    expect(container.querySelector('svg')?.getAttribute('aria-label')).toBe(
      'chart name',
    );
  });
});

describe('TreesKillTable', () => {
  it('measures native and raised casts against the hit points', () => {
    const { container } = render(
      <TreesKillTable {...AGAINST} casts='4' step='1' />,
    );
    const rows = cells(container);
    expect(rows).toHaveLength(10);
    expect(rows[0]).toEqual([
      '1',
      '1',
      '20',
      round(native[1]),
      round(20 / native[1]),
      '3.5',
      '5.7',
      '4',
      '70%',
      '0',
    ]);
    expect(rows[9].slice(0, 3)).toEqual(['10', '28', '119']);
    expect(rows[9].slice(5)).toEqual(['35', '3.4', '1', '29%', '3.7']);
    expect(container.querySelectorAll('thead th')).toHaveLength(10);
  });
});

describe('TreesGridTable', () => {
  it('shows a cast against hit points on both axes', () => {
    const { container } = render(
      <TreesGridTable
        {...AGAINST}
        storeStep='1'
        levelSteps='8,16,24'
        levelGain='1'
      />,
    );
    const rows = cells(container);
    expect(rows).toHaveLength(10);
    expect(rows[0][0]).toBe('1');
    expect(rows[0][1]).toBe('18%');
    expect(rows[0][10]).toBe(share(3.5 * 4, 119));
    expect(rows[1][1]).toBe('');
    expect(rows[9][10]).toBe('118%');
    expect(rows[9][9]).toBe('');
    expect(container.querySelectorAll('thead th')).toHaveLength(11);
    expect(container.querySelector('thead')?.textContent).toContain(
      'Caster level 28',
    );
  });
});
