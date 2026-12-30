/**
 * @fileoverview Input of the chart that places a material on the quality grades.
 * @description Maps grades and words to a ladder chart; it draws nothing itself.
 *
 * @module modules/library/domain/materialChart
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-29
 */

import type { LadderInput } from '@/modules/labs-economy/domain/charts/ladder';
import type { MaterialGrade } from './materialGrades';

/**
 * Words the chart prints.
 *
 * @property {string} title - Accessible name of the chart
 * @property {string} axis - Title of the y axis
 * @property {string} line - Name of the line
 * @property {(grade: MaterialGrade) => string} grade - Name of a grade
 * @property {(grade: MaterialGrade) => string} band - Label of the marked grade
 */
export interface MaterialChartWords {
  title: string;
  axis: string;
  line: string;
  grade: (grade: MaterialGrade) => string;
  band: (grade: MaterialGrade) => string;
}

/**
 * Settings of the chart.
 *
 * @property {readonly MaterialGrade[]} grades - Grades in order
 * @property {number} at - Index of the grade to mark, -1 for none
 * @property {MaterialChartWords} words - Words the chart prints
 * @property {number} [width] - Width in px
 * @property {number} [height] - Height in px
 */
export interface MaterialChartInput {
  grades: readonly MaterialGrade[];
  at: number;
  words: MaterialChartWords;
  width?: number;
  height?: number;
}

/**
 * Builds the ladder input for a material.
 *
 * @param {MaterialChartInput} input - Chart settings
 * @returns {LadderInput} Ladder chart input
 */
export function materialLadder(input: MaterialChartInput): LadderInput {
  const { grades, at, words, width = 620, height = 240 } = input;
  const marked = grades[at];
  return {
    categories: grades.map(words.grade),
    lines: [
      {
        name: words.line,
        colour: 'board',
        values: grades.map((grade) => grade.lethality),
      },
    ],
    bands: marked ? [{ from: at, to: at, label: words.band(marked) }] : [],
    log: false,
    yMin: 0,
    yLabel: words.axis,
    ariaLabel: words.title,
    width,
    height,
  };
}
