/**
 * @fileoverview Tests for the material grades.
 * @module tests/unit/src/modules/library/domain/materialGrades.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-29
 */

import {
  gradeIndex,
  MATERIAL_GRADES,
} from '@/modules/library/domain/materialGrades';
import { describe, expect, it } from 'vitest';

describe('MATERIAL_GRADES', () => {
  it('covers tiers 1 to 10 with no gap', () => {
    const tiers = MATERIAL_GRADES.flatMap((grade) =>
      Array.from(
        { length: grade.to - grade.from + 1 },
        (_, step) => grade.from + step,
      ),
    );
    expect(tiers).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it('drops from Lethality 7, 13, 19, 25 and 28 above Mundane', () => {
    expect(MATERIAL_GRADES.map((grade) => grade.lethality)).toEqual([
      null, 7, 13, 19, 25, 28,
    ]);
  });
});

describe('gradeIndex', () => {
  it('finds a grade by name in any case', () => {
    expect(gradeIndex('Superior')).toBe(2);
    expect(gradeIndex('true')).toBe(5);
  });

  it('finds a grade inside keyword markup', () => {
    expect(gradeIndex('[# kw:quality:supreme #]')).toBe(3);
  });

  it('returns -1 for no grade', () => {
    expect(gradeIndex('fine')).toBe(-1);
    expect(gradeIndex(undefined)).toBe(-1);
    expect(gradeIndex({})).toBe(-1);
  });
});
