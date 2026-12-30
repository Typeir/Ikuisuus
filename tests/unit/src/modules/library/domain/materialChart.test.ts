/**
 * @fileoverview Tests for the material chart input.
 * @module tests/unit/src/modules/library/domain/materialChart.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-29
 */

import { ladderChart } from '@/modules/labs-economy/domain/charts/ladder';
import {
  materialLadder,
  type MaterialChartWords,
} from '@/modules/library/domain/materialChart';
import { MATERIAL_GRADES } from '@/modules/library/domain/materialGrades';
import { describe, expect, it } from 'vitest';

const words: MaterialChartWords = {
  title: 'title',
  axis: 'axis',
  line: 'line',
  grade: (grade) => grade.name,
  band: (grade) => `${grade.from}-${grade.to}`,
};

describe('materialLadder', () => {
  it('names one category for each grade', () => {
    const input = materialLadder({ grades: MATERIAL_GRADES, at: 2, words });
    expect(input.categories).toEqual([
      'mundane',
      'enhanced',
      'superior',
      'supreme',
      'perfected',
      'true',
    ]);
  });

  it('plots the Lethality of each grade on a linear axis', () => {
    const input = materialLadder({ grades: MATERIAL_GRADES, at: 2, words });
    expect(input.lines[0].values).toEqual([null, 7, 13, 19, 25, 28]);
    expect(input.log).toBe(false);
    expect(input.yMin).toBe(0);
  });

  it('marks the grade of the material with its tiers', () => {
    const input = materialLadder({ grades: MATERIAL_GRADES, at: 2, words });
    expect(input.bands).toEqual([{ from: 2, to: 2, label: '5-6' }]);
  });

  it('marks no grade for an unknown quality', () => {
    const input = materialLadder({ grades: MATERIAL_GRADES, at: -1, words });
    expect(input.bands).toEqual([]);
  });

  it('gives the ladder geometry an input it draws', () => {
    const node = ladderChart(
      materialLadder({ grades: MATERIAL_GRADES, at: 4, words }),
    );
    expect(node.tag).toBe('svg');
    expect(node.attrs['aria-label']).toBe('title');
  });
});
