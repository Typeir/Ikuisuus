/**
 * @fileoverview celerity tests
 * @description Checks casts a turn, the placement grid and what a budget buys.
 *
 * @module tests/unit/src/modules/labs-trees/domain/spells/celerity
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-11
 */

import { describe, expect, it } from 'vitest';

import {
  castsPerTurn,
  levelRows,
  loadout,
  parsePlacements,
  placementGrid,
  stretchDamage,
  topSpellLevel,
} from '@/modules/labs-trees/domain/spells/celerity';

describe('celerity', () => {
  it('parses placements and reads an empty list as never', () => {
    expect(parsePlacements('Gaps: 8,24/12,28;Never:/')).toEqual([
      { name: 'Gaps', celerity: [8, 24], casting: [12, 28] },
      { name: 'Never', celerity: [], casting: [] },
    ]);
  });

  it('pays each use with a Minor the caster holds', () => {
    const [p] = parsePlacements('Gaps:8,24/12,28');
    const at = (level: number): number => castsPerTurn(p, level, 1);
    expect([1, 8, 12, 24, 28].map((l) => at(l))).toEqual([1, 1, 2, 2, 3]);
    expect(castsPerTurn(p, 28, 2)).toBe(5);
    expect(castsPerTurn({ ...p, celerity: [] }, 30, 1)).toBe(2);
    expect(castsPerTurn({ ...p, casting: [] }, 30, 1)).toBe(1);
  });

  it('counts the placement grid by hand for two levels', () => {
    expect(placementGrid(2)).toEqual({ placements: 6, outcomes: 3 });
    expect(placementGrid(30).placements).toBe(103851);
  });

  it('caps the top spell level', () => {
    expect([1, 2, 17, 22].map((l) => topSpellLevel(l, 2, 9))).toEqual([
      1, 1, 9, 9,
    ]);
    expect(topSpellLevel(22, 4, 9)).toBe(6);
  });

  it('buys whole rotes', () => {
    expect(loadout(27, 10, 3)).toEqual({ rotes: 2, casts: 6 });
    expect(loadout(27, 2, 4)).toEqual({ rotes: 13, casts: 52 });
  });

  it('works out what a caster holds at each level', () => {
    const rows = levelRows({
      pace: 2,
      cap: 9,
      score: 5,
      placement: parsePlacements('Gaps:8,24/12,28')[0],
      perUse: 1,
      add: 1,
      levels: 22,
      topCasts: 3,
      wideCasts: 4,
    });
    expect(rows).toHaveLength(22);
    expect(rows[21]).toEqual({
      level: 22,
      budget: 27,
      top: 9,
      perTurn: 2,
      tall: { rotes: 2, casts: 6 },
      wide: { rotes: 13, casts: 52 },
    });
  });

  it('fills the turns left with cantrips', () => {
    expect(stretchDamage(6, 80, 1, 24, 5)).toBe(6 * 80 + 18 * 5);
    expect(stretchDamage(6, 80, 3, 24, 5)).toBe(6 * 80 + 22 * 5);
    expect(stretchDamage(52, 3.5, 1, 24, 5)).toBe(24 * 3.5);
    expect(stretchDamage(52, 3.5, 3, 24, 5)).toBe(52 * 3.5 + 6 * 5);
  });
});
