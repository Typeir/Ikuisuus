/**
 * @fileoverview TreesMoveViews tests
 * @description Checks the move views against the reference Assault and the scores of the review.
 *
 * @module tests/unit/src/modules/labs-trees/presentation/components/turns/TreesMoveViews
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-14
 */

import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { MOVES, type Move } from '@/modules/labs-trees/domain/turns/moves';
import { referenceAt } from '@/modules/labs-trees/presentation/components/turns/TreesAnchorViews';
import {
  moveFigure,
  ratioAt,
  TreesMoveAssaults,
  TreesMoveRatios,
  TreesMultipleTiers,
} from '@/modules/labs-trees/presentation/components/turns/TreesMoveViews';

const AT = { p: '0.65' };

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

/**
 * Finds a move by spell name.
 *
 * @param {string} name - Spell name.
 * @returns {Move} Move.
 */
function named(name: string): Move {
  return MOVES.find((m) => m.name === name) as Move;
}

describe('moveFigure', () => {
  it('measures the written dice in Assaults and keeps the written score', () => {
    const f = moveFigure(named('Burning Hands'), '4d6', AT);
    expect(f.assaults).toBeCloseTo(11.55 / referenceAt(AT, 1), 10);
    expect(f.score).toBeCloseTo(3.87, 10);
  });

  it('halves the score of a spell that is all damage with half the dice', () => {
    expect(moveFigure(named('Burning Hands'), '2d6', AT).score).toBeCloseTo(
      1.935,
      10,
    );
  });
});

describe('ratioAt', () => {
  it('is the ratio of the dice that earn the score', () => {
    const m = named('Jaws of Selkara');
    const f = moveFigure(m, '9d4', AT);
    expect(ratioAt(m, f.score, AT)).toBeCloseTo(f.assaults, 10);
  });
});

describe('TreesMoveAssaults', () => {
  it('lists each move three ways', () => {
    const { container } = render(<TreesMoveAssaults p='0.65' />);
    const rows = cells(container);
    expect(rows).toHaveLength(11);
    expect(rows[0].slice(0, 3)).toEqual(['Burning Hands', '1', '3']);
    expect(rows[0][4]).toBe('4d6');
    expect(rows[0][6]).toBe('3.87');
    expect(rows[0][7]).toBe('2d6');
    expect(rows[0][9]).toBe('1.94');
    expect(rows[0][10]).toBe('4d6');
  });
});

describe('TreesMoveRatios', () => {
  it('gives dice and a score for each ratio and a ratio for each end of the band', () => {
    const { container } = render(
      <TreesMoveRatios p='0.65' ratios='1,1.5' band='2,2.5' />,
    );
    const row = cells(container)[0];
    expect(row).toHaveLength(8);
    expect(row[2]).toBe('2d6');
    expect(row[3]).toBe('1.94');
    expect(Number(row[7])).toBeGreaterThan(Number(row[6]));
  });
});

describe('TreesMultipleTiers', () => {
  it('ends each tier with the cast of one peer', () => {
    const { container } = render(
      <TreesMultipleTiers p='0.65' ratios='1,1.5' wide='3' />,
    );
    const rows = cells(container);
    expect(rows).toHaveLength(18);
    expect(rows[0].slice(0, 3)).toEqual(['1', '1', '20']);
    expect(rows[2][4]).toMatch(/, one peer$/);
    expect(rows[1][4]).toBe('1.50');
    expect(rows[2][5]).toBe('20');
    expect(rows[2][6]).toBe('1.00');
    expect(rows[2][9]).toBe((4 / 1.79).toFixed(2));
    expect(rows[2][10]).toBe((12 / 1.79).toFixed(2));
    expect(rows[14].slice(0, 3)).toEqual(['5', '13', '64']);
  });
});
