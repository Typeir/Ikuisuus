/**
 * @fileoverview moves tests
 * @description Checks the review's unit and scores against the figures the review published.
 *
 * @module tests/unit/src/modules/labs-trees/domain/turns/moves
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-14
 */

import { describe, expect, it } from 'vitest';

import { average, parsePool } from '@/modules/labs-trees/domain/turns/dice';
import {
  meanAt,
  MOVES,
  peerTurns,
  plainScore,
  scored,
  TIER_MEDIANS,
  type Move,
} from '@/modules/labs-trees/domain/turns/moves';

/**
 * Finds a move by spell name.
 *
 * @param {string} name - Spell name.
 * @returns {Move} Move.
 */
function named(name: string): Move {
  return MOVES.find((m) => m.name === name) as Move;
}

/**
 * Returns the average of a damage expression.
 *
 * @param {string} text - Expression.
 * @returns {number} Average.
 */
function mean(text: string): number {
  return average(parsePool(text));
}

describe('MOVES', () => {
  it('holds the eleven spells with dice', () => {
    expect(MOVES).toHaveLength(11);
    expect(MOVES.every((m) => mean(m.move) <= mean(m.now))).toBe(true);
    expect(TIER_MEDIANS).toHaveLength(6);
  });
});

describe('peerTurns', () => {
  it('gives the damage the review published', () => {
    expect(peerTurns(14, 3, 20, 0.65)).toBeCloseTo(6.93, 2);
    expect(peerTurns(36, 3, 42, 0.65)).toBeCloseTo(8.49, 2);
    expect(peerTurns(42, 4, 64, 0.65)).toBeCloseTo(8.66, 2);
  });

  it('stops the damage at one peer', () => {
    expect(peerTurns(70, 3, 64, 0.65)).toBeCloseTo(10.1, 2);
  });
});

describe('scored', () => {
  it('gives the scores the review published for its own moves', () => {
    expect(scored(named('Burning Hands'), 7, 20, 0.65)).toBeCloseTo(1.94, 2);
    expect(scored(named('Cone of Cold'), 22.5, 42, 0.65)).toBeCloseTo(2.31, 2);
    expect(scored(named('Hellfire Orb'), 56, 64, 0.65)).toBeCloseTo(2.24, 2);
    expect(scored(named('Sunburst'), 28, 64, 0.65)).toBeCloseTo(2.1, 2);
  });

  it('gives the written score for the written dice', () => {
    for (const m of MOVES)
      expect(scored(m, mean(m.now), 64, 0.65)).toBeCloseTo(m.vs, 10);
  });
});

describe('meanAt', () => {
  it('inverts the score', () => {
    const m = named('Cone of Cold');
    expect(meanAt(m, scored(m, 22.5, 42, 0.65), 42, 0.65)).toBeCloseTo(
      22.5,
      10,
    );
    expect(meanAt(named('Burning Hands'), 1.935, 20, 0.65)).toBeCloseTo(7, 10);
  });
});

describe('plainScore', () => {
  it('divides the peer-turns by the tier median', () => {
    expect(plainScore(5, 3, 20, 1)).toBeCloseTo(3 / 1.79, 10);
    expect(plainScore(16, 1, 64, 5)).toBeCloseTo(1 / 3.86, 10);
  });
});
