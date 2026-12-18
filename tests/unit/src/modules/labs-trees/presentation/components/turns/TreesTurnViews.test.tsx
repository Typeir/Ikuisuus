/**
 * @fileoverview TreesTurnViews tests
 * @description Checks the turn views against the labs martial table and hand-worked figures.
 *
 * @module tests/unit/src/modules/labs-trees/presentation/components/turns/TreesTurnViews
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-14
 */

import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { buildHp } from '@/modules/labs-trees/domain/turns/build';
import { PLAIN } from '@/modules/labs-trees/domain/turns/catalogue';
import { peerHp, turnAt } from '@/modules/labs-trees/domain/turns/turn';
import {
  fightOf,
  share,
  stepCells,
  TreesTurnChart,
  TreesTurnFigure,
  TreesTurnSteps,
  TreesTurnTable,
  turnFigure,
} from '@/modules/labs-trees/presentation/components/turns/TreesTurnViews';

const OPEN = { p: 0.65, dr: 0, rule: 'steps' as const };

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

describe('fightOf and share', () => {
  it('defaults to no damage reduction under the steps rule', () => {
    expect(fightOf({ p: '0.5' })).toEqual({ p: 0.5, dr: 0, rule: 'steps' });
    expect(fightOf({ p: '0.65', dr: '2', rule: 'flat' })).toEqual({
      p: 0.65,
      dr: 2,
      rule: 'flat',
    });
  });

  it('writes two decimals', () => {
    expect(share(0.5)).toBe('0.50');
    expect(share(1.234)).toBe('1.23');
  });
});

describe('turnFigure', () => {
  it('reads each figure off one turn', () => {
    const t = turnAt(PLAIN, 7, OPEN);
    expect(turnFigure(PLAIN, 7, OPEN, 'damage')).toBe(t.turn);
    expect(turnFigure(PLAIN, 7, OPEN, 'turn')).toBe(t.turn / 42);
    expect(turnFigure(PLAIN, 7, OPEN, 'action')).toBe(t.assault / 42);
    expect(turnFigure(PLAIN, 7, OPEN, 'rounds')).toBe(42 / t.turn);
    expect(turnFigure(PLAIN, 7, OPEN, 'self')).toBe(t.turn / buildHp(PLAIN, 7));
  });

  it('multiplies the K of a turn and the rounds to one', () => {
    for (let level = 1; level <= 30; level++)
      expect(
        turnFigure(PLAIN, level, OPEN, 'turn') *
          turnFigure(PLAIN, level, OPEN, 'rounds'),
      ).toBeCloseTo(1, 10);
  });
});

describe('TreesTurnTable', () => {
  it('reproduces the shares of the labs martial table', () => {
    const { container } = render(
      <TreesTurnTable
        builds='Two-hander;Warrior'
        levels='1,4,7,10,12,16,22,28'
        p='0.65'
        show='turn'
      />,
    );
    const rows = cells(container);
    expect(rows.map((r) => r[2])).toEqual([
      '0.46',
      '0.45',
      '0.41',
      '0.46',
      '0.56',
      '0.54',
      '0.60',
      '0.72',
    ]);
    expect(rows[0].slice(0, 2)).toEqual(['1', '20']);
    expect(container.querySelector('thead')?.textContent).toContain('Warrior');
  });

  it('divides by the hit points of another build when one is named', () => {
    const { container } = render(
      <TreesTurnTable
        builds='Two-hander'
        levels='7'
        p='0.65'
        show='self'
        against='Two-hander|die=6'
      />,
    );
    expect(cells(container)[0][2]).toBe((17.225 / 23).toFixed(2));
  });

  it('shows damage to one decimal', () => {
    const { container } = render(
      <TreesTurnTable builds='Two-hander' levels='7' p='0.65' show='damage' />,
    );
    expect(cells(container)[0][2]).toBe('17.2');
  });
});

describe('TreesTurnChart', () => {
  it('draws one line per build', () => {
    const { container } = render(
      <TreesTurnChart
        builds='Two-hander;Warrior;Archer'
        levels='1,4,7,10'
        p='0.5'
        show='turn'
        yLabel='y title'
        xLabel='x title'
        ariaLabel='chart name'
      />,
    );
    expect(container.querySelectorAll('polyline')).toHaveLength(3);
    expect(container.querySelector('svg')?.textContent).toContain('Archer');
    expect(container.querySelector('svg')?.getAttribute('aria-label')).toBe(
      'chart name',
    );
  });
});

describe('TreesTurnSteps', () => {
  it('lists how the turn is made', () => {
    expect(stepCells(turnAt(PLAIN, 12, OPEN))).toEqual([
      12,
      'Enhanced',
      '1d12',
      3,
      2,
      10,
      10,
      '39.5',
      '25.7',
      '29.9',
      share(25.675 / peerHp(12)),
      '0.56',
      '1.77',
    ]);
  });

  it('renders a row per level and a heading per cell', () => {
    const { container } = render(
      <TreesTurnSteps build='Two-hander' levels='1,7,12' p='0.65' />,
    );
    expect(cells(container)).toHaveLength(3);
    expect(container.querySelectorAll('thead th')).toHaveLength(
      cells(container)[0].length,
    );
  });
});

describe('TreesTurnFigure', () => {
  it('writes one figure as text', () => {
    const { container } = render(
      <p>
        <TreesTurnFigure build='Two-hander' level='28' p='0.65' show='turn' />
      </p>,
    );
    expect(container.textContent).toBe('0.72');
  });

  it('writes damage to one decimal', () => {
    const { container } = render(
      <p>
        <TreesTurnFigure
          build='Two-hander|spread=half'
          level='7'
          p='0.65'
          show='damage'
        />
      </p>,
    );
    expect(container.textContent).toBe('16.6');
  });
});
