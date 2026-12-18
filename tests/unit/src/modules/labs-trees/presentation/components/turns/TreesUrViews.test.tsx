/**
 * @fileoverview TreesUrViews tests
 * @description Checks the Ur views against the prices and the worked spells of the domain.
 *
 * @module tests/unit/src/modules/labs-trees/presentation/components/turns/TreesUrViews
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-18
 */

import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { parseBuild } from '@/modules/labs-trees/domain/turns/catalogue';
import { urPrices } from '@/modules/labs-trees/domain/turns/ur';
import {
  TreesUrSpells,
  TreesUrTable,
} from '@/modules/labs-trees/presentation/components/turns/TreesUrViews';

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

describe('TreesUrTable', () => {
  it('renders one row a priced thing and one column a level', () => {
    const { container } = render(
      <TreesUrTable build='Two-hander|rank=3' levels='7,28' p='0.65' />,
    );
    const rows = cells(container);
    const prices = urPrices(parseBuild('Two-hander|rank=3'), [7, 28], {
      p: 0.65,
      dr: 0,
      rule: 'steps',
    });
    expect(rows).toHaveLength(prices.length);
    expect(rows.map((r) => r[0])).toEqual(prices.map((p) => p.name));
    expect(rows[0]).toEqual(['+1 damage on one swing', 'Ur', '0.7', '0.7']);
    expect(rows[5].slice(0, 2)).toEqual(['+1 accuracy, or +1 Defence', 'AUr']);
    expect(rows[rows.length - 1]).toEqual(['A peer', 'Ur', '42', '119']);
    expect(container.querySelector('thead')?.textContent).toContain('Level 28');
  });
});

describe('TreesUrSpells', () => {
  it('renders each worked spell from its Ur to its score', () => {
    const { container } = render(<TreesUrSpells p='0.65' />);
    const rows = cells(container);
    expect(rows).toHaveLength(5);
    expect(rows[0]).toEqual([
      'Pyroblast',
      '4',
      '6d6',
      '17.3',
      '3',
      '1.74',
      '30.1',
      '24',
      '1.25',
      '',
      '',
      '',
      '1.34',
    ]);
    expect(rows[2].slice(-5)).toEqual(['0.84', '9.8', '1.12', '0.25', '1.07']);
    expect(container.querySelector('thead')?.textContent).toContain(
      'Raw output of the tier',
    );
  });
});
