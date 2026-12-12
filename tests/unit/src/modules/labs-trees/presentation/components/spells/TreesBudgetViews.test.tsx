/**
 * @fileoverview TreesBudgetViews tests
 * @description Checks the three ways of sizing a top cast against hand-worked cells.
 *
 * @module tests/unit/src/modules/labs-trees/presentation/components/spells/TreesBudgetViews
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-11
 */

import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import {
  budgetRows,
  TreesBudgetChart,
  TreesBudgetTable,
} from '@/modules/labs-trees/presentation/components/spells/TreesBudgetViews';

const BUDGET = {
  rule: 'tier' as const,
  target: 'Monster:20:0:1',
  perCast: '3.5',
  top: '10',
  pace: '3',
  score: '5',
  add: '1',
  kill: '2',
  share: '0.1',
  fights: '8',
  casts: '3',
  fewer: '1',
};

describe('budgetRows', () => {
  it('sizes the top cast three ways at each spell level', () => {
    const rows = budgetRows(BUDGET);
    expect(rows).toHaveLength(10);
    expect(rows[9].hp).toBe(119);
    expect(rows[9].held).toBe(9);
    expect(rows[9].heldFewer).toBe(3);
    expect(rows[9].weight).toBe(59.5);
    expect(rows[9].byShare).toBeCloseTo((0.1 * 8 * 119) / 9, 6);
    expect(rows[0].held).toBe(9);
  });
});

describe('TreesBudgetChart', () => {
  it('draws the three sizings and the fit', () => {
    const { container } = render(
      <TreesBudgetChart
        {...BUDGET}
        names='Weight;Share;Fit'
        yLabel='y title'
        xLabel='x title'
        ariaLabel='chart name'
      />,
    );
    expect(container.querySelectorAll('polyline')).toHaveLength(3);
    expect(container.querySelectorAll('circle')).toHaveLength(30);
    const text = container.querySelector('svg')?.textContent ?? '';
    expect(text).toContain('Weight');
    expect(text).toContain('Fit');
    expect(text).toContain('x title');
    expect(container.querySelector('svg')?.getAttribute('aria-label')).toBe(
      'chart name',
    );
  });
});

describe('TreesBudgetTable', () => {
  it('shows casts to kill and the share of a Recovery under each sizing', () => {
    const { container } = render(<TreesBudgetTable {...BUDGET} />);
    const rows = [...container.querySelectorAll('tbody tr')].map((tr) =>
      [...tr.querySelectorAll('td')].map((td) => td.textContent ?? ''),
    );
    expect(rows).toHaveLength(10);
    expect(rows[9].slice(0, 3)).toEqual(['10', '28', '119']);
    expect(rows[9].slice(3, 7)).toEqual(['9', '59.5', '2', '56%']);
    expect(rows[9][7]).toBe('10.6');
    expect(rows[9][8]).toMatch(/^11\.[23]$/);
    expect(rows[9][9]).toBe('10%');
    expect(rows[9].slice(10, 14)).toEqual(['3', '59.5', '2', '19%']);
    const heads = [...container.querySelectorAll('thead tr')].map(
      (tr) => tr.querySelectorAll('th').length,
    );
    expect(heads).toEqual([7, 11]);
  });
});
