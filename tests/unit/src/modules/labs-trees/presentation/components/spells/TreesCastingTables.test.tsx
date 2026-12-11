/**
 * @fileoverview TreesCastingTables tests
 * @description Checks the raise, break-even and placement tables against hand-worked rows.
 *
 * @module tests/unit/src/modules/labs-trees/presentation/components/spells/TreesCastingTables
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-11
 */

import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import {
  TreesBreakEvenTable,
  TreesPlacementCount,
  TreesPlacementTable,
  TreesRaiseTable,
} from '@/modules/labs-trees/presentation/components/spells/TreesCastingTables';

const cells = (container: HTMLElement): string[][] =>
  [...container.querySelectorAll('tbody tr')].map((tr) =>
    [...tr.querySelectorAll('td')].map((td) => td.textContent ?? ''),
  );

describe('TreesRaiseTable', () => {
  it('renders the dart dip of the flat loss', () => {
    const { container } = render(
      <TreesRaiseTable
        casts='4'
        perCast='1'
        step='1'
        each='3.5'
        loss='flat'
        stepOn='cast'
        add='1'
        last='5'
      />,
    );
    expect(cells(container)).toEqual([
      ['1', '2', '4', '1', '4', '14', '4'],
      ['2', '3', '3', '2', '6', '21', '6'],
      ['3', '4', '2', '3', '6', '21', '8'],
      ['4', '5', '1', '4', '4', '14', '10'],
      ['5', '6', '1', '5', '5', '17.5', '12'],
    ]);
    expect(container.querySelectorAll('thead th')).toHaveLength(7);
  });
});

describe('TreesBreakEvenTable', () => {
  it('renders the gain each cast count needs', () => {
    const { container } = render(
      <TreesBreakEvenTable casts='1,2,4' steps='1,2' />,
    );
    expect(cells(container)).toEqual([
      ['1', '+0%', '+0%'],
      ['2', '+100%', '+100%'],
      ['4', '+33%', '+100%'],
    ]);
  });
});

describe('TreesPlacementTable', () => {
  it('renders the first level of each count and never for none', () => {
    const { container } = render(
      <TreesPlacementTable
        placements='Gaps:8,24/12,28;Never:/'
        perUse='1'
        levels='30'
      />,
    );
    expect(cells(container)).toEqual([
      ['Gaps', '8, 24', '12, 28', '12', '28'],
      ['Never', 'never', 'never', 'never', 'never'],
    ]);
    expect(container.querySelector('thead')?.textContent).toContain(
      '3 casts from',
    );
  });
});

describe('TreesPlacementCount', () => {
  it('renders the grid size with separators', () => {
    expect(
      render(<TreesPlacementCount levels='30' />).container.textContent,
    ).toBe('103,851');
  });
});
