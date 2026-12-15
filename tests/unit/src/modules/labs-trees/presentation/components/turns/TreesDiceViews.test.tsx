/**
 * @fileoverview TreesDiceViews tests
 * @description Checks the damage reduction, converter and Fold views against hand-worked dice.
 *
 * @module tests/unit/src/modules/labs-trees/presentation/components/turns/TreesDiceViews
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-14
 */

import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import {
  convertRows,
  RULES,
  TreesBraceTable,
  TreesDiceConvert,
  TreesDrTable,
  TreesFoldTable,
} from '@/modules/labs-trees/presentation/components/turns/TreesDiceViews';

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

describe('TreesDrTable', () => {
  it('scales to a share of the average when a scale is given', () => {
    const { container } = render(
      <TreesDrTable pools='4d8;1d10 + 8' dr='1,4' rule='steps' per='20' />,
    );
    expect(cells(container).map((r) => r.slice(2))).toEqual([
      ['16', '3'],
      ['19', '13'],
    ]);
  });

  it('shows expected damage without a scale', () => {
    const { container } = render(
      <TreesDrTable pools='4d8;1d10 + 8' dr='0,4' rule='steps' />,
    );
    expect(cells(container)).toEqual([
      ['4d8', '18', '18', '3'],
      ['1d10 + 8', '13.5', '13.5', '9'],
    ]);
    expect(container.querySelector('thead')?.textContent).toContain('DR 4');
  });
});

describe('convertRows', () => {
  it('gives one dice text per reading', () => {
    const rows = convertRows({
      targets: '28',
      size: '6',
      flat: '0',
      dr: '0,3',
    });
    expect(rows).toHaveLength(2);
    expect(rows[0]).toEqual({
      target: 28,
      dr: 0,
      dice: ['8d6', '8d6'],
      differs: false,
    });
    expect(rows[1].dice).toEqual(['9d6', '29d6']);
    expect(rows[1].differs).toBe(true);
  });

  it('agrees across readings whenever nothing is reduced', () => {
    for (const size of ['4', '6', '8', '10', '12'])
      for (const r of convertRows({
        targets: '10,25,40,70',
        size,
        flat: '0',
        dr: '0',
      }))
        expect(r.differs).toBe(false);
  });
});

describe('TreesDiceConvert', () => {
  it('renders the dice of each reading and flags a difference', () => {
    const { container } = render(
      <TreesDiceConvert targets='28' size='6' flat='0' dr='0,3' />,
    );
    expect(cells(container)).toEqual([
      ['28', '0', '8d6', '8d6', 'no'],
      ['28', '3', '9d6', '29d6', 'yes'],
    ]);
    expect(container.querySelectorAll('thead th')).toHaveLength(
      3 + RULES.length,
    );
  });
});

describe('TreesFoldTable', () => {
  it('reproduces the die factors of the labs table', () => {
    const { container } = render(
      <TreesFoldTable pools='1d4 + 1;1d6;1d8;1d10' />,
    );
    expect(cells(container).map((r) => r[3])).toEqual([
      '1.43',
      '1.71',
      '1.78',
      '1.82',
    ]);
    expect(cells(container)[1]).toEqual(['1d6', '3.5', '6', '1.71']);
  });
});

describe('TreesBraceTable', () => {
  it('counts the swings each point of damage reduction saves', () => {
    const { container } = render(
      <TreesBraceTable build='Two-hander' levels='7' p='0.65' dr='1,2' />,
    );
    expect(cells(container)).toEqual([
      [
        '7',
        '22.1',
        '7.4',
        (3.9 / (22.1 / 3)).toFixed(2),
        (7.8 / (22.1 / 3)).toFixed(2),
      ],
    ]);
    expect(container.querySelector('thead')?.textContent).toContain(
      'Swings saved at DR 2',
    );
  });
});
