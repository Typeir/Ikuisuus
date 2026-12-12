/**
 * @fileoverview TreesEdgeViews tests
 * @description Checks what one cast must do against hand-worked Recovery cells and casts held.
 *
 * @module tests/unit/src/modules/labs-trees/presentation/components/spells/TreesEdgeViews
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-11
 */

import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import {
  edgeRows,
  TreesEdgeChart,
  TreesEdgeTable,
} from '@/modules/labs-trees/presentation/components/spells/TreesEdgeViews';

const EDGE = {
  rule: 'tier' as const,
  target: 'Monster:20:0:1',
  worth: '1',
  size: '4',
  mix: '5x3,10x4',
  offset: '0',
  top: '10',
  pace: '3',
  score: '5',
  add: '1',
  rote: 'top',
  casts: '3',
  fewer: '1',
};

describe('edgeRows', () => {
  it('divides a Recovery of peers by the top casts held', () => {
    const row = edgeRows(EDGE)[3];
    expect(row.level).toBe(10);
    expect(row.lethality).toBe(10);
    expect(row.bodies).toBe(5.5);
    expect(row.hp).toBe(5.5 * 53);
    expect(row.each).toBe(53);
    expect(row.today).toEqual({
      held: 9,
      bodies: 5.5 / 9,
      hp: (5.5 * 53) / 9,
    });
    expect(row.cut).toEqual({ held: 3, bodies: 5.5 / 3, hp: (5.5 * 53) / 3 });
  });

  it('divides a Recovery of fodder by the casts of a named rote', () => {
    const row = edgeRows({
      ...EDGE,
      offset: '-4',
      rote: '1',
      casts: '4',
      fewer: '2',
    })[3];
    expect(row.lethality).toBe(6);
    expect(row.bodies).toBe(18);
    expect(row.today.held).toBe(28);
    expect(row.cut.held).toBe(14);
    expect(row.cut.bodies).toBe(18 / 14);
  });
});

describe('TreesEdgeChart', () => {
  it('draws one monster and the two demands on a cast', () => {
    const { container } = render(
      <TreesEdgeChart
        {...EDGE}
        yLabel='y title'
        xLabel='x title'
        ariaLabel='chart name'
      />,
    );
    expect(container.querySelectorAll('polyline')).toHaveLength(3);
    const text = container.querySelector('svg')?.textContent ?? '';
    expect(text).toContain('one monster');
    expect(text).toContain('a cast must remove, 3 a rote');
    expect(text).toContain('a cast must remove, 1 a rote');
    expect(container.querySelector('svg')?.getAttribute('aria-label')).toBe(
      'chart name',
    );
  });
});

describe('TreesEdgeTable', () => {
  it('sets the demand at both counts beside the Recovery', () => {
    const { container } = render(<TreesEdgeTable {...EDGE} />);
    const rows = [...container.querySelectorAll('tbody tr')].map((tr) =>
      [...tr.querySelectorAll('td')].map((td) => td.textContent),
    );
    expect(rows).toHaveLength(10);
    expect(rows[3]).toEqual([
      '10',
      '10',
      '5.5',
      '291.5',
      '53',
      '9',
      '0.6',
      '32.4',
      '3',
      '1.8',
      '97.2',
    ]);
    expect(container.querySelectorAll('thead th')).toHaveLength(11);
    expect(container.querySelector('thead')?.textContent).toContain(
      'Monsters a cast, 1 a rote',
    );
  });
});
