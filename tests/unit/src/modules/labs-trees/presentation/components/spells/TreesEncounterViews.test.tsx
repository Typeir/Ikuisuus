/**
 * @fileoverview TreesEncounterViews tests
 * @description Checks the fight and Recovery views against the Experience ladder and hand-worked cells.
 *
 * @module tests/unit/src/modules/labs-trees/presentation/components/spells/TreesEncounterViews
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-11
 */

import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import {
  offsetName,
  recoveryRows,
  TreesFightTable,
  TreesRecoveryChart,
  TreesRecoveryTable,
} from '@/modules/labs-trees/presentation/components/spells/TreesEncounterViews';

const ENCOUNTER = {
  rule: 'tier' as const,
  target: 'Monster:20:0:1',
  worth: '1',
  size: '4',
};

const RECOVERY = {
  ...ENCOUNTER,
  mix: '5x3,10x4',
  offsets: '0,-4,6',
  top: '10',
  pace: '3',
};

const cells = (container: HTMLElement): string[][] =>
  [...container.querySelectorAll('tbody tr')].map((tr) =>
    [...tr.querySelectorAll('td')].map((td) => td.textContent ?? ''),
  );

describe('offsetName', () => {
  it('names the gap to the party level', () => {
    expect([0, -4, 6].map(offsetName)).toEqual([
      'at level',
      '4 below',
      '6 above',
    ]);
  });
});

describe('recoveryRows', () => {
  it('gives one character its part of the Recovery at each offset', () => {
    const rows = recoveryRows(RECOVERY);
    expect(rows).toHaveLength(10);
    expect(rows[3].level).toBe(10);
    expect(rows[3].cells[0]).toEqual({
      lethality: 10,
      bodies: 22 / 4,
      hp: (22 / 4) * 53,
    });
    expect(rows[3].cells[1].lethality).toBe(6);
    expect(rows[3].cells[1].bodies).toBe((3 * 8 + 4 * 12) / 4);
    expect(rows[0].cells[1].lethality).toBe(1);
    expect(rows[3].cells[2].bodies).toBe(7 / 4);
  });
});

describe('TreesFightTable', () => {
  it('spends one fight on each Lethality', () => {
    const { container } = render(
      <TreesFightTable
        {...ENCOUNTER}
        level='10'
        multiple='10'
        lethalities='24,10,6,2'
      />,
    );
    const rows = cells(container);
    expect(rows).toEqual([
      ['24', '6200', 'yes', '0', '97', '0', '0'],
      ['10', '590', 'yes', '4', '53', '212', '53'],
      ['6', '230', 'no', '12', '31', '372', '93'],
      ['2', '45', 'no', '30', '20', '600', '150'],
    ]);
    expect(container.querySelectorAll('thead th')).toHaveLength(7);
  });
});

describe('TreesRecoveryChart', () => {
  it('draws one line per offset and skips empty points', () => {
    const { container } = render(
      <TreesRecoveryChart
        {...RECOVERY}
        yLabel='y title'
        xLabel='x title'
        ariaLabel='chart name'
      />,
    );
    expect(container.querySelectorAll('polyline')).toHaveLength(3);
    const text = container.querySelector('svg')?.textContent ?? '';
    expect(text).toContain('at level');
    expect(text).toContain('4 below');
    expect(text).toContain('y title');
    expect(container.querySelector('svg')?.getAttribute('aria-label')).toBe(
      'chart name',
    );
  });
});

describe('TreesRecoveryTable', () => {
  it('sets the casts held beside the monsters of a Recovery', () => {
    const { container } = render(
      <TreesRecoveryTable {...RECOVERY} score='5' add='1' casts='3' wide='4' />,
    );
    const rows = cells(container);
    expect(rows).toHaveLength(10);
    expect(rows[3].slice(0, 5)).toEqual(['10', '9', '28', '5.5', '291.5']);
    expect(rows[3].slice(5, 7)).toEqual(['18', '558']);
    expect(container.querySelectorAll('thead th')).toHaveLength(9);
    expect(container.querySelector('thead')?.textContent).toContain(
      'Monsters a character, 6 above',
    );
  });
});
