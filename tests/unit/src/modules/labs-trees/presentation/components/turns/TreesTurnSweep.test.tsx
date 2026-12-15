/**
 * @fileoverview TreesTurnSweep tests
 * @description Checks the sweep, hit point and old curve views against the domain and hand-worked rows.
 *
 * @module tests/unit/src/modules/labs-trees/presentation/components/turns/TreesTurnSweep
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-14
 */

import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import {
  buildSpace,
  roundsSweep,
} from '@/modules/labs-trees/domain/turns/catalogue';
import {
  curveRows,
  sweepRows,
  TreesHpTable,
  TreesOldCurve,
  TreesRoundsChart,
  TreesRoundsSweep,
} from '@/modules/labs-trees/presentation/components/turns/TreesTurnSweep';

const SWEEP = { levels: '1,7,14', band: '1.5,2.5', p: '0.65' };

/**
 * Returns the body cells of a rendered table.
 *
 * @param {HTMLElement} container - Rendered container.
 * @returns {(string | null)[][]} Cell texts by row.
 */
function cells(container: HTMLElement): (string | null)[][] {
  return [...container.querySelectorAll('tbody tr')].map((tr) =>
    [...tr.querySelectorAll('td')].map((td) => td.textContent),
  );
}

describe('sweepRows', () => {
  it('sweeps the whole space under the props', () => {
    expect(sweepRows(SWEEP)).toEqual(
      roundsSweep(
        buildSpace(),
        [1, 7, 14],
        { p: 0.65, dr: 0, rule: 'steps' },
        [1.5, 2.5],
      ),
    );
  });

  it('keeps the median between the ends at every level', () => {
    for (const r of sweepRows({ ...SWEEP, levels: '1,4,8,12,16,20,24,28' })) {
      expect(r.low).toBeLessThanOrEqual(r.mid);
      expect(r.mid).toBeLessThanOrEqual(r.high);
      expect(r.inside).toBeLessThanOrEqual(r.builds);
    }
  });
});

describe('TreesRoundsSweep', () => {
  it('renders a row per level with the two named builds', () => {
    const { container } = render(<TreesRoundsSweep {...SWEEP} />);
    const rows = cells(container);
    const [first] = sweepRows(SWEEP);
    expect(rows).toHaveLength(3);
    expect(rows[0]).toEqual([
      '1',
      '264',
      first.low.toFixed(2),
      first.mid.toFixed(2),
      first.high.toFixed(2),
      String(first.inside),
      first.fastest,
      first.slowest,
    ]);
    expect(container.querySelectorAll('thead th')).toHaveLength(8);
  });
});

describe('TreesRoundsChart', () => {
  it('draws the three sweeps and the band', () => {
    const { container } = render(
      <TreesRoundsChart
        {...SWEEP}
        yLabel='y title'
        xLabel='x title'
        ariaLabel='chart name'
      />,
    );
    expect(container.querySelectorAll('polyline')).toHaveLength(5);
    const text = container.querySelector('svg')?.textContent ?? '';
    expect(text).toContain('median rounds');
    expect(text).toContain('band, 2.5');
  });
});

describe('TreesHpTable', () => {
  it('sets builds beside the peer and a 5e character', () => {
    const { container } = render(
      <TreesHpTable
        builds='Two-hander|die=8|spread=half|name=d8;Tank'
        levels='1,7,20'
        five='8,2'
      />,
    );
    expect(cells(container)).toEqual([
      ['1', '20', '13', '31', '10', '1.30', '1.20'],
      ['7', '42', '30', '69', '52', '0.58', '0.39'],
      ['20', '86', '66', '147', '143', '0.46', '0.22'],
    ]);
    expect(container.querySelector('thead')?.textContent).toContain(
      'd8 over 5e',
    );
  });
});

describe('curveRows', () => {
  it('sets the raw Assault over the 5e Attack action', () => {
    const [row] = curveRows({
      build: 'Two-hander|spread=half',
      levels: '13',
      five: '8,2',
    });
    expect(row.assault).toBe(49);
    expect(row.five).toBe(24);
    expect(row.swing).toBe(49 / 24);
    expect(row.k).toBe(0.27);
    expect(row.hp).toBe(47 / 94);
  });

  it('counts the attacks of a 5e fighter for a fighter', () => {
    const [row] = curveRows({ build: 'Warrior', levels: '11', five: '8,2' });
    expect(row.five).toBe(36);
  });
});

describe('TreesOldCurve', () => {
  it('renders how far a cut spell falls behind', () => {
    const { container } = render(
      <TreesOldCurve build='Two-hander|spread=half' levels='7,13' five='8,2' />,
    );
    expect(cells(container)[1]).toEqual([
      '13',
      '49',
      '24',
      '2.04',
      '0.50',
      '0.27',
      (49 / 24 / 0.27).toFixed(2),
      (49 / 24 / 0.5).toFixed(2),
    ]);
    expect(container.querySelectorAll('thead th')).toHaveLength(8);
  });
});
